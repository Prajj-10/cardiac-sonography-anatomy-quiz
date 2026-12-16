import { useMemo, useState, type ReactNode } from 'react';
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

function unitName(unit: string): string {
  if (unit.startsWith('slice:')) return SLICES.find((s) => `slice:${s.id}` === unit)?.name ?? unit;
  if (unit.startsWith('territory:')) return `Blood supply · ${keyName(segKey(unit.slice('territory:'.length)))}`;
  return itemById.get(unit)?.name ?? unit;
}

/** "the left atrium", but "the LAD" reads fine too — every 3D name is a
 *  structure, so it always takes the article. */
function lower(name: string) {
  return /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name;
}

interface Options {
  active: boolean;
  onStart: () => void;
  onExit: () => void;
  onStatsChange?: (stats: Record<string, RegionStats>) => void;
  onFlowStatsChange?: (stats: Record<string, WorkflowStats>) => void;
}

export function useHeartQuiz({ active, onStart, onExit, onStatsChange, onFlowStatsChange }: Options) {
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
    setRun({ questions, index: 0, answered: null, score: 0, missed: [], usedHint: false, done: false });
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
      score: run.score + (correct ? 1 : 0),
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
    if (run.index + 1 >= run.questions.length) setRun({ ...run, done: true });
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
      <div className="prompt-wrap">
        <p className="prompt">{flow.done ? <>The blood is on its way to the body.</> : FLOW_STEPS[flow.step].ask}</p>
        <div className="scorebar">
          <span>
            Step <b>{Math.min(flow.step + 1, FLOW_STEPS.length)}</b> / {FLOW_STEPS.length}
          </span>
          <span className="progress">
            <i style={{ width: `${(flow.step / FLOW_STEPS.length) * 100}%` }} />
          </span>
          <span>
            <b>{flow.misses}</b> wrong
          </span>
        </div>
      </div>
    );
  } else if (active && run && q) {
    prompt = (
      <div className="prompt-wrap">
        <p className="prompt">
          {q.mode === 'find' && (
            <>
              Tap the <b>{lower(q.item.name)}</b>
            </>
          )}
          {q.mode === 'name' && <>What is the highlighted structure?</>}
          {q.mode === 'slice' && <>Which echo view is this slice?</>}
          {q.mode === 'territory' && (
            <>
              Which artery usually supplies the <b>highlighted wall</b>?
            </>
          )}
        </p>
        <div className="scorebar">
          <span>
            <b>{run.index + 1}</b> / {run.questions.length}
          </span>
          <span className="progress">
            <i style={{ width: `${((run.index + (run.answered ? 1 : 0)) / run.questions.length) * 100}%` }} />
          </span>
          <span>
            <b>{run.score}</b> right
          </span>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- the side panel
  const best = flowStats[FLOW_ID];

  const launcher = (
    <div className="panel heart3d-controls">
      <div className="section-title" style={{ marginTop: 0 }}>
        Test yourself
      </div>
      <div className="chiprow">
        {ALL_MODES.map((m) => (
          <button
            key={m}
            className="chip"
            aria-pressed={modes.includes(m)}
            title={MODE_HINTS[m]}
            onClick={() => setModes((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]))}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>
      <div className="heart3d-modehint">{modes.map((m) => MODE_HINTS[m]).join(' ') || 'Pick at least one kind of question.'}</div>

      {usesTopics && (
        <>
          <div className="section-title">Structures</div>
          <div className="chiprow">
            {ALL_TOPICS.map((t) => (
              <button
                key={t}
                className="chip"
                aria-pressed={topics.includes(t)}
                onClick={() => setTopics((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))}
              >
                {TOPIC_LABELS[t]}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-title">Questions</div>
      <div className="chiprow">
        {LENGTHS.map((n) => (
          <button key={n} className="chip" aria-pressed={length === n} onClick={() => setLength(n)}>
            {n}
          </button>
        ))}
      </div>

      <button className="primary" style={{ marginTop: 14, width: '100%' }} disabled={pool === 0} onClick={() => startQuiz()}>
        Start quiz
      </button>
      <div className="heart3d-modehint">
        {pool} to draw from · {Math.round(mastery * 100)}% of the heart solid
      </div>

      <button className="iconbtn" style={{ marginTop: 12, width: '100%' }} onClick={startFlow}>
        Trace the blood flow
        {best ? ` · best ${best.bestMisses} wrong` : ''}
      </button>
    </div>
  );

  let panel: ReactNode = null;
  if (active && flow) {
    panel = (
      <>
        <div className="panel">
          <ol className="flowtrail">
            {FLOW_STEPS.slice(0, flow.step).map((s) => (
              <li key={s.label}>{s.label}</li>
            ))}
            {!flow.done && <li className="next">{flow.hinted ? FLOW_STEPS[flow.step].label : '?'}</li>}
          </ol>
        </div>
        {flow.done ? (
          <>
            <div className={`feedback ${flow.misses === 0 ? 'ok' : 'no'}`}>
              <span className="verdict">
                {flow.misses === 0 ? 'A clean run — every step first time.' : `Done, with ${flow.misses} wrong tap${flow.misses === 1 ? '' : 's'}.`}
              </span>
              <span className="note">
                Right heart to lungs, lungs to left heart, left heart to body. Best so far:{' '}
                {best?.bestMisses ?? flow.misses} wrong.
              </span>
            </div>
            <button className="primary" onClick={startFlow}>
              Again
            </button>
          </>
        ) : (
          <>
            {flow.wrong && (
              <div className="feedback no">
                <span className="verdict">That is the {lower(keyName(flow.wrong))}, in violet — not where it goes next.</span>
              </div>
            )}
            <button
              className="iconbtn"
              disabled={flow.hinted}
              onClick={() => setFlow({ ...flow, hinted: true, misses: flow.misses + 1 })}
            >
              {flow.hinted ? 'Named above — counted as a wrong tap' : 'Name it for me (counts as a wrong tap)'}
            </button>
            <div className="hintline">
              {FLOW_STEPS[flow.step].internal
                ? 'Valves are inside — turn the walls down or cut the heart open to reach them.'
                : 'Turn the heart to find it, then tap.'}
            </div>
          </>
        )}
        <button className="iconbtn" onClick={onExit}>
          {flow.done ? 'Back to the heart' : 'End drill'}
        </button>
      </>
    );
  } else if (active && run?.done) {
    panel = (
      <div className="panel">
        <div className="bigscore">{Math.round((run.score / run.questions.length) * 100)}%</div>
        <div style={{ color: 'var(--text-dim)', fontSize: 14 }}>
          {run.score} of {run.questions.length} on the 3D heart
        </div>
        <div style={{ color: 'var(--text-dim)', fontSize: 14, margin: '4px 0 12px' }}>
          {run.missed.length === 0
            ? 'Nothing missed. The ones you know will come round less often.'
            : 'Missed, or answered with a hint — these come back first next time:'}
        </div>
        {run.missed.length > 0 && (
          <ul className="missedlist">
            {run.missed.map((u) => (
              <li key={u}>{unitName(u)}</li>
            ))}
          </ul>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          {run.missed.length > 0 && (
            <button className="primary" onClick={() => startQuiz(run.missed)}>
              Drill the {run.missed.length} I missed
            </button>
          )}
          <button className={run.missed.length ? 'iconbtn' : 'primary'} onClick={() => startQuiz()}>
            Another {length}
          </button>
          <button className="iconbtn" onClick={onExit}>
            Back to the heart
          </button>
        </div>
      </div>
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
        return a?.picked ? `That was the ${lower(keyName(a.picked))} (in violet). The answer is in green.` : 'Not that one.';
      }
      const picked = choiceList.find((c) => c.id === a?.picked);
      if (q.mode === 'territory') return `Not the ${picked?.name ?? 'one picked'}.`;
      return picked ? `Not the ${lower(picked.name)}.` : 'Not that one.';
    };

    panel = (
      <>
        {choiceList.length > 0 && (
          <div className="choices">
            {choiceList.map((c) => {
              const cls = !a ? '' : c.id === rightId ? ' correct' : c.id === a.picked ? ' wrong' : '';
              return (
                <button key={c.id} className={`choice${cls}`} disabled={!!a} onClick={() => answer(c.id === rightId, c.id)}>
                  {c.name}
                </button>
              );
            })}
          </div>
        )}
        {a ? (
          <>
            <div className={`feedback ${a.correct ? 'ok' : 'no'}`}>
              <span className="verdict">
                {a.correct
                  ? run.usedHint
                    ? 'Right — but it came with a hint, so it will come round again.'
                    : 'Correct'
                  : wrongText()}
              </span>
              <span className="note">
                <b>{explained.name}</b> — {explained.note}
              </span>
            </div>
            <button className="primary" onClick={next} autoFocus>
              {run.index + 1 >= run.questions.length ? 'See results' : 'Next'}
            </button>
          </>
        ) : (
          <>
            {q.mode === 'find' && (
              <button className="iconbtn" disabled={run.usedHint} onClick={() => setRun({ ...run, usedHint: true })}>
                {run.usedHint
                  ? `Hint: it is one of the ${TOPIC_LABELS[q.item.topic].toLowerCase()}${q.item.internal ? ', inside — walls turned down' : ''}`
                  : 'Give me a hint'}
              </button>
            )}
            <div className="hintline">
              {q.mode === 'find'
                ? 'Turn it, cut it or see through it — then tap.'
                : q.mode === 'slice'
                  ? 'You can turn it, but the cut stays put.'
                  : 'Pick one.'}
            </div>
          </>
        )}
        <button className="iconbtn" onClick={onExit}>
          End session
        </button>
      </>
    );
  }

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
