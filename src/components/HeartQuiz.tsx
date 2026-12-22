import { useMemo, useState, type ReactNode } from 'react';
import { Check, Route } from 'lucide-react';
import {
  ChoiceList,
  ContinueButton,
  Feedback,
  HintButton,
  HintNote,
  Prompt,
  ResultsPanel,
  SessionBar,
  useSessionKeys,
  type Outcome,
} from './session';
import { ReportLink, promptText } from './ReportProblem';
import { recordSession } from '../storage';
import { ProgressButton } from './motion';
import { priority } from '../quiz';
import { loadStats, loadWorkflowStats, masteryOf, recordAttempt, recordWorkflowRun, statsFor } from '../storage';
import type { RegionStats, WorkflowStats } from '../types';
import { MYO_SEGMENTS } from '../data/heart3d';
import {
  ALL_HEART_UNIT_IDS,
  ARTERIES,
  FLOW_ID,
  FLOW_STEPS,
  HEART_DIAGRAM_ID,
  HEART_ITEMS,
  MODE_HINTS,
  MODE_LABELS,
  SLICES,
  TERRITORY,
  TOPIC_LABELS,
  heartUnits,
  itemById,
  keyName,
  segKey,
  unitName,
  type ArteryId,
  type CutMode,
  type HeartItem,
  type HeartMode,
  type Slice,
  type Topic,
} from '../data/heart3dQuiz';

/** How a key is lit: the thing being asked about, or how an answer went. */
export type Tone = 'target' | 'correct' | 'wrong';

/** What the quiz wants the viewer to show. The viewer owns the scene; this is
 *  the whole of what the quiz is allowed to ask of it. */
export interface Directive {
  highlight: Record<string, Tone>;
  /** Turn the walls down so something inside them can be seen. */
  seeThrough?: boolean;
  /** X-ray: everything but the lit keys fades to a ghost, so a small part
   *  deep inside can be seen from any side and still be placed. */
  ghost?: boolean;
  /** An echo cut the quiz has set, which she may not change mid-question. */
  cut?: { mode: CutMode; pos: number };
  /** Changes once per question. `aim` turns the heart to face a key; `reset`
   *  returns to the front view, after a slice has left the camera in close. */
  frame: { token: string; aim?: string; close?: boolean; reset?: boolean };
  /** A floating name pinned to a key. */
  tag?: { key: string; text: string };
  /** Turn every unlit part grey while an answer is shown: arteries are red,
   *  and red also marks a wrong answer. */
  muteRest?: boolean;
}

type Segment = (typeof MYO_SEGMENTS)[number];

type Question =
  | { mode: 'find' | 'name'; unit: string; item: HeartItem; choices?: HeartItem[] }
  | { mode: 'slice'; unit: string; slice: Slice; choices: Slice[] }
  | { mode: 'territory'; unit: string; segment: Segment; artery: ArteryId };

interface Run {
  questions: Question[];
  index: number;
  answered: { correct: boolean; picked?: string } | null;
  score: number;
  outcomes: Outcome[];
  missed: string[];
  usedHint: boolean;
  done: boolean;
}

interface Flow {
  step: number;
  misses: number;
  /** What she tapped for each step done, so the route stays lit. */
  trail: string[];
  wrong?: string;
  hinted: boolean;
  done: boolean;
}

const ALL_MODES = Object.keys(MODE_LABELS) as HeartMode[];
const ALL_TOPICS = Object.keys(TOPIC_LABELS) as Topic[];
const LENGTHS = [10, 20, 30];

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Three wrong options, taken from each pool in turn until there are three. */
function withDistractors<T extends { id: string }>(answer: T, pools: T[][]): T[] {
  const picked: T[] = [];
  for (const pool of pools) {
    for (const c of shuffle(pool)) {
      if (picked.length >= 3) break;
      if (c.id !== answer.id && !picked.some((p) => p.id === c.id)) picked.push(c);
    }
  }
  return shuffle([answer, ...picked]);
}

function nameChoices(item: HeartItem): HeartItem[] {
  const pool = HEART_ITEMS.filter((i) => i.nameable);
  return withDistractors(item, [
    pool.filter((i) => i.family === item.family),
    pool.filter((i) => i.topic === item.topic),
    pool,
  ]);
}

function questionFor(unit: string, mode: HeartMode): Question {
  if (mode === 'slice') {
    const slice = SLICES.find((s) => `slice:${s.id}` === unit)!;
    return { mode, unit, slice, choices: withDistractors(slice, [SLICES]) };
  }
  if (mode === 'territory') {
    const id = unit.slice('territory:'.length);
    return { mode, unit, segment: MYO_SEGMENTS.find((s) => s.id === id)!, artery: TERRITORY[id] };
  }
  const item = itemById.get(unit)!;
  return { mode, unit, item, choices: mode === 'name' ? nameChoices(item) : undefined };
}

function buildRun(modes: HeartMode[], topics: Topic[], length: number, only?: string[]): Question[] {
  const stats = loadStats();
  const now = Date.now();
  let units = heartUnits(modes, topics);
  if (only?.length) units = units.filter((u) => only.includes(u.id));
  if (units.length === 0) return [];
  const ordered = [...units].sort(
    (a, b) =>
      priority(statsFor(stats, HEART_DIAGRAM_ID, a.id), now) - priority(statsFor(stats, HEART_DIAGRAM_ID, b.id), now),
  );
  const count = only?.length ? units.length : length;
  return Array.from({ length: count }, (_, i) => {
    const unit = ordered[i % ordered.length];
    return questionFor(unit.id, unit.modes[Math.floor(Math.random() * unit.modes.length)]);
  });
}

/** "the left atrium", but "the LAD" reads fine too — every 3D name is a
 *  structure, so it always takes the article. */
function lower(name: string) {
  return /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name;
}

interface Options {
  active: boolean;
  /** Whether the model has loaded, and how much of it has (0–1, or null
   *  when the size is unknown). Starting waits for it. */
  ready: boolean;
  progress: number | null;
  onStart: () => void;
  onExit: () => void;
  onStatsChange?: (stats: Record<string, RegionStats>) => void;
  onFlowStatsChange?: (stats: Record<string, WorkflowStats>) => void;
}

export function useHeartQuiz({ active, ready, progress, onStart, onExit, onStatsChange, onFlowStatsChange }: Options) {
  const [modes, setModes] = useState<HeartMode[]>(['find', 'name']);
  const [topics, setTopics] = useState<Topic[]>(ALL_TOPICS);
  const [length, setLength] = useState(10);
  const [run, setRun] = useState<Run | null>(null);
  const [flow, setFlow] = useState<Flow | null>(null);
  // Bumped per start, so the first question of a new run always re-frames.
  const [runId, setRunId] = useState(0);
  const [flowStats, setFlowStats] = useState(() => loadWorkflowStats());
  const [mastery, setMastery] = useState(() => masteryOf(loadStats(), HEART_DIAGRAM_ID, ALL_HEART_UNIT_IDS));

  const pool = useMemo(() => heartUnits(modes, topics).length, [modes, topics]);
  const usesTopics = modes.includes('find') || modes.includes('name');

  const startQuiz = (only?: string[]) => {
    const questions = buildRun(modes, topics, length, only);
    if (questions.length === 0) return;
    setRun({ questions, index: 0, answered: null, score: 0, outcomes: questions.map(() => null), missed: [], usedHint: false, done: false });
    setFlow(null);
    setRunId((n) => n + 1);
    if (!active) onStart();
  };

  const startFlow = () => {
    setFlow({ step: 0, misses: 0, trail: [], hinted: false, done: false });
    setRun(null);
    setRunId((n) => n + 1);
    if (!active) onStart();
  };

  const q = run && !run.done ? run.questions[run.index] : null;

  const answer = (correct: boolean, picked?: string) => {
    if (!run || !q || run.answered) return;
    const credited = correct && !run.usedHint;
    setRun({
      ...run,
      answered: { correct, picked },
      score: run.score + (credited ? 1 : 0),
      outcomes: run.outcomes.map((o, i) => (i === run.index ? (credited ? 'ok' : 'no') : o)),
      missed: !credited && !run.missed.includes(q.unit) ? [...run.missed, q.unit] : run.missed,
    });
    const stats = recordAttempt({
      diagramId: HEART_DIAGRAM_ID,
      regionId: q.unit,
      mode: q.mode === 'find' ? 'find' : 'name',
      correct: credited,
      // Runs from a tap or a click, never during render — the linter cannot
      // see that because the viewer delivers taps through a ref.
      // eslint-disable-next-line react/purity
      at: Date.now(),
    });
    setMastery(masteryOf(stats, HEART_DIAGRAM_ID, ALL_HEART_UNIT_IDS));
    onStatsChange?.(stats);
  };

  const next = () => {
    if (!run) return;
    if (run.index + 1 >= run.questions.length) {
      recordSession({ at: Date.now(), title: '3D heart', correct: run.score, total: run.questions.length });
      setRun({ ...run, done: true });
    }
    else setRun({ ...run, index: run.index + 1, answered: null, usedHint: false });
  };

  /** A tap on the model: the key it is named as, and everything else that
   *  was visible under the finger. Any of them can be the answer — through a
   *  turned-down wall she can see, and so mean, what lies behind it. */
  const onPick = (key: string, alts: string[] = []) => {
    const under = [key, ...alts];
    if (flow && !flow.done) {
      const step = FLOW_STEPS[flow.step];
      const hit = under.find((k) => step.accept.includes(k));
      if (hit) {
        const trail = [...flow.trail, hit];
        const done = flow.step + 1 >= FLOW_STEPS.length;
        setFlow({ ...flow, step: flow.step + 1, trail, wrong: undefined, hinted: false, done });
        if (done) {
          const s = recordWorkflowRun(FLOW_ID, flow.misses);
          setFlowStats(s);
          onFlowStatsChange?.(s);
        }
        return;
      }
      // Tapping the place it has just been is a slip, not a wrong answer.
      if (flow.step > 0 && under.some((k) => FLOW_STEPS[flow.step - 1].accept.includes(k))) return;
      setFlow({ ...flow, misses: flow.misses + 1, wrong: key });
      return;
    }
    if (q?.mode === 'find' && !run?.answered) {
      const hit = under.find((k) => q.item.accept.includes(k));
      answer(!!hit, hit ?? key);
    }
  };

  // ---------------------------------------------------------------- what to show
  const directive = useMemo<Directive | null>(() => {
    if (!active) return null;
    if (flow) {
      const highlight: Record<string, Tone> = {};
      for (const k of flow.trail) highlight[k] = 'correct';
      if (flow.wrong) highlight[flow.wrong] = 'wrong';
      const last = flow.trail[flow.trail.length - 1];
      return {
        highlight,
        muteRest: !!flow.wrong,
        frame: { token: `${runId}:flow`, reset: true },
        tag: flow.wrong
          ? { key: flow.wrong, text: keyName(flow.wrong) }
          : last
            ? { key: last, text: FLOW_STEPS[flow.trail.length - 1].label }
            : undefined,
      };
    }
    if (!run || !q) return { highlight: {}, frame: { token: `${runId}:end`, reset: true } };
    const a = run.answered;
    const token = `${runId}:${run.index}`;

    if (q.mode === 'slice') {
      return { highlight: {}, cut: { mode: q.slice.cut, pos: q.slice.pos }, frame: { token } };
    }
    if (q.mode === 'territory') {
      const key = segKey(q.segment.id);
      return {
        highlight: { [key]: a ? 'correct' : 'target' },
        muteRest: !!a,
        frame: { token, aim: key },
        tag: a ? { key, text: q.segment.name } : undefined,
      };
    }
    const { item } = q;
    const highlight: Record<string, Tone> = {};
    if (q.mode === 'name') {
      for (const k of item.show) highlight[k] = a ? 'correct' : 'target';
      return {
        highlight,
        muteRest: !!a,
        seeThrough: item.internal,
        ghost: item.internal,
        frame: { token, aim: item.show[0], close: item.internal },
        tag: a ? { key: item.show[0], text: item.name } : undefined,
      };
    }
    // Find it.
    if (a) {
      for (const k of item.show) highlight[k] = 'correct';
      if (a.picked && !item.accept.includes(a.picked)) highlight[a.picked] = 'wrong';
    }
    // Every Find it starts from the front, whatever the last question did to
    // the camera — she navigates from a known place.
    return {
      highlight,
      muteRest: !!a,
      seeThrough: item.internal && (!!a || run.usedHint),
      ghost: item.internal && !!a,
      frame: { token, reset: true },
      tag: a ? { key: item.show[0], text: item.name } : undefined,
    };
  }, [active, flow, run, q, runId]);

  // ---------------------------------------------------------------- above the canvas
  let prompt: ReactNode = null;
  if (active && flow) {
    prompt = (
      <div className="heart-session">
        <SessionBar
          outcomes={FLOW_STEPS.map((_, i) => (i < flow.step ? 'ok' : null))}
          current={flow.step}
          total={FLOW_STEPS.length}
          onEnd={onExit}
          endLabel="End blood-flow drill"
          counterLabel={`Step ${Math.min(flow.step + 1, FLOW_STEPS.length)} / ${FLOW_STEPS.length}`}
        />
        <Prompt meta={`Trace the blood flow · ${flow.misses === 0 ? 'No errors so far' : `${flow.misses} incorrect`}`}>
          {flow.done ? 'Blood flow traced from the venae cavae to the aortic arch.' : FLOW_STEPS[flow.step].ask}
        </Prompt>
      </div>
    );
  } else if (active && run && q) {
    prompt = (
      <div className="heart-session">
        <SessionBar outcomes={run.outcomes} current={run.index} total={run.questions.length} onEnd={onExit} />
        <Prompt meta={`${MODE_LABELS[q.mode]} · 3D heart`}>
          {q.mode === 'find' && (
            <>
              Select the <b>{lower(q.item.name)}</b>
            </>
          )}
          {q.mode === 'name' && (
            <>
              Name the structure <b className="amber">highlighted in amber</b>
            </>
          )}
          {q.mode === 'slice' && <>Which echo view does this cut show?</>}
          {q.mode === 'territory' && (
            <>
              Which artery usually supplies the <b className="amber">wall highlighted in amber</b>?
            </>
          )}
        </Prompt>
      </div>
    );
  }

  // ---------------------------------------------------------------- the side panel
  const best = flowStats[FLOW_ID];

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const launcher = (
    <div className="card heart3d-controls">
      <h2 className="heading">Practise on the 3D heart</h2>
      <div className="eyebrow">Question types</div>
      <div className="optrow">
        {ALL_MODES.map((m) => (
          <button
            key={m}
            className="opt"
            role="checkbox"
            aria-checked={modes.includes(m)}
            onClick={() => setModes((cur) => toggle(cur, m))}
          >
            <span className="box" aria-hidden="true">
              <Check />
            </span>
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>
      <p className="faint small">{modes.map((m) => MODE_HINTS[m]).join(' ') || 'Select at least one question type.'}</p>

      {usesTopics && (
        <>
          <div className="eyebrow">Structures</div>
          <div className="optrow">
            {ALL_TOPICS.map((t) => (
              <button
                key={t}
                className="opt"
                role="checkbox"
                aria-checked={topics.includes(t)}
                onClick={() => setTopics((cur) => toggle(cur, t))}
              >
                <span className="box" aria-hidden="true">
                  <Check />
                </span>
                {TOPIC_LABELS[t]}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="eyebrow">Number of questions</div>
      <div className="optrow" role="radiogroup" aria-label="Number of questions">
        {LENGTHS.map((n) => (
          <button key={n} className="opt" role="radio" aria-checked={length === n} onClick={() => setLength(n)}>
            <span className="box round" aria-hidden="true" />
            {n}
          </button>
        ))}
      </div>

      <ProgressButton
        className="btn-primary btn-block"
        loading={!ready}
        progress={progress}
        loadingLabel="Loading the 3D heart"
        disabled={pool === 0}
        onClick={() => startQuiz()}
      >
        Start practice
      </ProgressButton>
      <p className="faint small">
        {pool} questions available · {Math.round(mastery * 100)}% of the heart mastered
      </p>

      <button className="btn btn-secondary btn-block" disabled={!ready} onClick={startFlow}>
        <Route aria-hidden="true" />
        Trace the blood flow
        {best ? ` · best: ${best.bestMisses === 0 ? 'no errors' : `${best.bestMisses} incorrect`}` : ''}
      </button>
    </div>
  );

  let panel: ReactNode = null;
  if (active && flow) {
    panel = (
      <>
        <div className="card">
          <div className="eyebrow">Route so far</div>
          <ol className="flowtrail">
            {FLOW_STEPS.slice(0, flow.step).map((s) => (
              <li key={s.label}>{s.label}</li>
            ))}
            {!flow.done && <li className="next">{flow.hinted ? FLOW_STEPS[flow.step].label : 'Next structure'}</li>}
          </ol>
        </div>
        {flow.done ? (
          <>
            <Feedback correct={flow.misses === 0} title={flow.misses === 0 ? 'Completed with no errors' : 'Completed'}>
              <p>
                {flow.misses === 0
                  ? 'Every step was correct on the first attempt.'
                  : `${flow.misses} incorrect selection${flow.misses === 1 ? '' : 's'}.`}{' '}
                Right heart to the lungs, lungs to the left heart, left heart to the body. Best result:{' '}
                {(best?.bestMisses ?? flow.misses) === 0 ? 'no errors' : `${best?.bestMisses ?? flow.misses} incorrect`}.
              </p>
            </Feedback>
            <button className="btn btn-primary btn-block" onClick={startFlow}>
              Start again
            </button>
            <button className="btn btn-ghost btn-block" onClick={onExit}>
              Back to the heart
            </button>
          </>
        ) : (
          <>
            {flow.wrong && (
              <Feedback correct={false}>
                <p>That is the {lower(keyName(flow.wrong))} (in red). It is not the next step in the route.</p>
              </Feedback>
            )}
            {flow.hinted && <HintNote>The next structure is named in the route above. This step counts as incorrect.</HintNote>}
            <button
              className="btn btn-secondary btn-block"
              disabled={flow.hinted}
              onClick={() => setFlow({ ...flow, hinted: true, misses: flow.misses + 1 })}
            >
              {flow.hinted ? 'Next structure shown' : 'Show the next structure'}
            </button>
            <p className="faint small keyhint">
              {FLOW_STEPS[flow.step].internal
                ? 'Valves are inside the heart. Lower the wall opacity or cut the heart open to reach them.'
                : 'Rotate the heart to find it, then select it.'}
            </p>
          </>
        )}
      </>
    );
  } else if (active && run?.done) {
    panel = (
      <ResultsPanel
        correct={run.score}
        total={run.questions.length}
        subtitle="3D heart"
        missed={run.missed.map((u) => ({ key: u, name: unitName(u) }))}
        onDrillMissed={() => startQuiz(run.missed)}
        onAgain={() => startQuiz()}
        againLabel={`New session (${length})`}
        onBack={onExit}
        backLabel="Back to the heart"
      />
    );
  } else if (active && run && q) {
    const a = run.answered;
    const choiceList: { id: string; name: string }[] =
      q.mode === 'territory' ? ARTERIES : q.mode === 'slice' ? q.choices : q.mode === 'name' ? q.choices! : [];
    const rightId = q.mode === 'territory' ? q.artery : q.mode === 'slice' ? q.slice.id : q.mode === 'name' ? q.item.id : '';
    const explained =
      q.mode === 'slice'
        ? { name: q.slice.name, note: q.slice.note }
        : q.mode === 'territory'
          ? { name: q.segment.name, note: q.segment.note }
          : { name: q.item.name, note: q.item.note };
    const wrongText = () => {
      if (q.mode === 'find') {
        return a?.picked ? `You selected the ${lower(keyName(a.picked))} (in red). The correct answer is in green.` : null;
      }
      const picked = choiceList.find((c) => c.id === a?.picked);
      return picked ? `You chose ${picked.name}.` : null;
    };

    panel = (
      <>
        {choiceList.length > 0 && (
          <ChoiceList
            choices={choiceList.map((c) => ({ id: c.id, label: c.name }))}
            rightId={rightId}
            picked={a?.picked}
            answered={!!a}
            onPick={(id) => answer(id === rightId, id)}
          />
        )}
        {a ? (
          <>
            <Feedback correct={a.correct} title={a.correct ? (run.usedHint ? 'Correct, with a hint' : 'Correct') : 'Incorrect'}>
              {a.correct && run.usedHint && <p>Answered with a hint, so this question will come up again soon.</p>}
              {!a.correct && wrongText() && <p>{wrongText()}</p>}
              <p>
                <b>{explained.name}.</b> {explained.note}
              </p>
            </Feedback>
            <ContinueButton last={run.index + 1 >= run.questions.length} onClick={next} />
            <ReportLink
              block
              label="Report a problem with this question"
              context={() => ({
                where: `3D heart · ${MODE_LABELS[q.mode]}`,
                question: promptText(),
                answer: explained.name,
                picked: a.picked ? (q.mode === 'find' ? keyName(a.picked) : choiceList.find((c) => c.id === a.picked)?.name) : undefined,
                ref: `3d-${q.mode}:${rightId || explained.name}`,
              })}
            />
          </>
        ) : (
          <>
            {q.mode === 'find' && run.usedHint && (
              <HintNote>
                It is one of the {TOPIC_LABELS[q.item.topic].toLowerCase()}
                {q.item.internal ? ', inside the heart. The walls have been made see-through.' : '.'}
              </HintNote>
            )}
            {q.mode === 'find' && (
              <HintButton left={run.usedHint ? 0 : 1} total={1} onClick={() => setRun({ ...run, usedHint: true })} />
            )}
            <p className="faint small keyhint">
              {q.mode === 'find'
                ? 'Rotate, cut or make the walls see-through, then select the structure.'
                : q.mode === 'slice'
                  ? 'You can rotate the heart, but the cut is fixed for this question.'
                  : 'Choose an answer.'}
              <span className="keysonly"> Press 1 to 4 to answer, Esc to end.</span>
            </p>
          </>
        )}
      </>
    );
  }

  // Number keys answer, Enter continues, H takes the hint, Esc ends.
  const choiceIds =
    q && !run?.answered
      ? q.mode === 'territory'
        ? ARTERIES.map((x) => x.id)
        : q.mode === 'slice'
          ? q.choices.map((x) => x.id)
          : q.mode === 'name'
            ? q.choices!.map((x) => x.id)
            : []
      : [];
  const rightKey = q ? (q.mode === 'territory' ? q.artery : q.mode === 'slice' ? q.slice.id : q.item.id) : '';
  useSessionKeys({
    onChoice: (i) => active && choiceIds[i] && answer(choiceIds[i] === rightKey, choiceIds[i]),
    onNext: () => active && run?.answered && next(),
    onHint: () => active && q?.mode === 'find' && run && !run.answered && setRun({ ...run, usedHint: true }),
    onEnd: () => active && (run || flow) && onExit(),
  });

  // On the quiz screen with nothing running — only a reload mid-quiz gets
  // here — offer to start one rather than show an empty panel.
  if (active && !panel) panel = launcher;

  return {
    directive,
    onPick,
    prompt,
    /** Shown in place of the explorer's own panels while a quiz runs. */
    panel,
    /** Shown on the explore screen, to set up and start one. */
    launcher,
    /** Mid-slice-question the cut controls would give the answer away. */
    locksCut: !!directive?.cut,
  };
}
