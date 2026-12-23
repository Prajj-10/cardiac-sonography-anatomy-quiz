import { useEffect, useMemo, useState } from 'react';
import { List } from 'lucide-react';
import { answerIdOf, buildChoices, refOf, type AnyQuestion, type Question } from '../quiz';
import { placementCorrect, TOOL_LABELS } from '../data/doppler';
import type { Pt } from '../data/echo/geom';
import { EffectMarks, PlacementMarks } from './marks';
import type { Diagram, Region, RegionStats } from '../types';
import { GROUP_LABELS } from '../types';
import { recordAttempt, recordSession } from '../storage';
import { seenInFor } from '../content';
import type { SessionSpec } from '../practice';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';
import { ReportLink, promptText } from './ReportProblem';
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
  type Choice,
  type MissedItem,
  type Outcome,
} from './session';
import { MODE_INFO } from '../quiz';

interface Props {
  spec: SessionSpec;
  stats: Record<string, RegionStats>;
  onStatsChange: (stats: Record<string, RegionStats>) => void;
  onExit: () => void;
  exitLabel: string;
}

/** Runs a session of questions, then shows its results. "Review missed" and
 *  "New session" rebuild from the same spec, so every kind of session gets
 *  both for free. */
export function QuestionSession({ spec, stats, onStatsChange, onExit, exitLabel }: Props) {
  const [run, setRun] = useState(() => ({ id: 0, questions: spec.build(stats) }));
  const [result, setResult] = useState<{ correct: number; total: number; missed: MissedItem[]; refs: string[] } | null>(
    null,
  );

  const restart = (only?: string[]) => {
    setResult(null);
    setRun((r) => ({ id: r.id + 1, questions: spec.build(stats, only) }));
  };

  if (result) {
    return (
      <div className="page narrow">
        <ResultsPanel
          correct={result.correct}
          total={result.total}
          subtitle={spec.title}
          missed={result.missed}
          onDrillMissed={result.refs.length ? () => restart(result.refs) : undefined}
          onAgain={() => restart()}
          onBack={onExit}
          backLabel={exitLabel}
        />
      </div>
    );
  }

  if (run.questions.length === 0) {
    return (
      <div className="page narrow">
        <div className="card empty">
          <h2 className="heading">Nothing to practise yet</h2>
          <p className="muted">There are no questions for this selection. Answer a few questions elsewhere first, or choose a different set.</p>
          <button className="btn btn-primary" onClick={onExit}>
            {exitLabel}
          </button>
        </div>
      </div>
    );
  }

  return (
    <Runner
      key={run.id}
      spec={spec}
      questions={run.questions}
      onStatsChange={onStatsChange}
      onEnd={onExit}
      onFinish={(r) => {
        recordSession({ at: Date.now(), title: spec.title, correct: r.correct, total: r.total });
        setResult(r);
      }}
    />
  );
}

interface Answered {
  correct: boolean;
  picked?: string;
}

const HINTS = 3;

function Runner({
  spec,
  questions,
  onStatsChange,
  onEnd,
  onFinish,
}: {
  spec: SessionSpec;
  questions: AnyQuestion[];
  onStatsChange: (stats: Record<string, RegionStats>) => void;
  onEnd: () => void;
  onFinish: (r: { correct: number; total: number; missed: MissedItem[]; refs: string[] }) => void;
}) {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<Answered | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>(() => questions.map(() => null));
  const [missed, setMissed] = useState<{ item: MissedItem; ref: string }[]>([]);
  const [hints, setHints] = useState(0);
  const [listMode, setListMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(spec.timeLimit);
  // Where the cursor or sample volume has been put, on a placement question.
  const [placed, setPlaced] = useState<Pt | null>(null);
  const timed = spec.timeLimit !== undefined;

  const q = questions[index];
  const score = outcomes.filter((o) => o === 'ok').length;
  const answeredCount = outcomes.filter((o) => o !== null).length;

  const finish = (extraMissed = missed, total = questions.length, correct = score) =>
    onFinish({ correct, total, missed: extraMissed.map((m) => m.item), refs: extraMissed.map((m) => m.ref) });

  // A timed round ends when the clock does; it is scored on what was answered.
  useEffect(() => {
    if (!timed) return;
    const t = setInterval(() => setSecondsLeft((s) => (s === undefined ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [timed]);
  useEffect(() => {
    if (timed && secondsLeft === 0) finish(missed, Math.max(answeredCount, 1), score);
    // Only the clock reaching zero should end the round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  // ------------------------------------------------------------- what is asked
  const isRegion = q.kind === 'region';
  const placing = q.kind === 'place';
  const pointing = isRegion && (q.mode === 'find' || q.mode === 'function') && !listMode;
  const rightId = q.kind === 'pick' ? q.answerId : q.kind === 'place' ? '' : answerIdOf(q);

  const choices: Choice[] = useMemo(() => {
    if (q.kind === 'pick') return q.choices;
    if (q.kind === 'place') return [];
    if (q.mode === 'find' || q.mode === 'function') {
      return listMode ? buildChoices(q.region, q.diagram.regions).map((r) => ({ id: r.id, label: r.name })) : [];
    }
    return (q.choices ?? []).map((r) => ({ id: r.id, label: q.mode === 'does' ? r.does ?? r.name : r.name }));
  }, [q, listMode]);

  // Hints on a choice question rule out wrong answers, one per hint.
  const removed = useMemo(() => {
    if (pointing || placing) return [];
    const wrong = choices.filter((c) => c.id !== rightId).map((c) => c.id);
    const firstIsClue = q.kind === 'pick' && !!q.clue;
    const n = Math.max(0, Math.min(hints - (firstIsClue ? 1 : 0), wrong.length - 1));
    return wrong.slice(0, n);
  }, [choices, hints, rightId, pointing, placing, q]);

  // ------------------------------------------------------------- answering
  const answer = (correct: boolean, picked?: string) => {
    if (answered) return;
    // Anything that needed a hint does not count as known.
    const credited = correct && hints === 0;
    setAnswered({ correct, picked });
    setOutcomes((o) => o.map((x, i) => (i === index ? (credited ? 'ok' : 'no') : x)));
    const ref = refOf(q);
    if (!credited && !missed.some((m) => m.ref === ref)) {
      setMissed((m) => [...m, { ref, item: missedItem(q, picked) }]);
    }
    const stat = q.kind === 'region' ? { diagramId: q.diagram.id, regionId: q.region.id } : q.stat;
    onStatsChange(
      recordAttempt({
        ...stat,
        mode: q.kind === 'region' ? q.mode : 'name',
        correct: credited,
        at: Date.now(),
      }),
    );
  };

  const check = () => {
    if (answered || q.kind !== 'place' || !placed) return;
    answer(placementCorrect(q.task, placed), 'placed');
  };

  const next = () => {
    if (placing && !answered) {
      check();
      return;
    }
    if (!answered) return;
    if (index + 1 >= questions.length) {
      finish();
      return;
    }
    setIndex((i) => i + 1);
    setAnswered(null);
    setHints(0);
    setListMode(false);
    setPlaced(null);
  };

  const hint = () => {
    if (answered || timed || hints >= HINTS) return;
    const h = hints + 1;
    setHints(h);
    // The last hint shows the answer, and the question counts as missed.
    if (h >= HINTS) answer(false);
  };

  useSessionKeys({
    onChoice: (i) => {
      if (!answered && choices[i] && !removed.includes(choices[i].id)) answer(choices[i].id === rightId, choices[i].id);
    },
    onNext: next,
    onHint: hint,
    onEnd,
  });

  // ------------------------------------------------------------- the image
  const diagram = q.diagram;
  const states = useMemo(() => {
    const s: Record<string, RegionState> = {};
    if (q.kind !== 'region') return s;
    if (!pointing && !listMode) {
      for (const r of diagram.regions) s[r.id] = r.id === q.region.id ? (answered ? 'correct' : 'target') : 'muted';
      return s;
    }
    if (answered) {
      s[q.region.id] = 'correct';
      if (answered.picked && answered.picked !== q.region.id) s[answered.picked] = 'wrong';
    } else if (hints >= 2) {
      // Second hint: outline every structure in the same group.
      for (const r of diagram.regions) if (r.group === q.region.group) s[r.id] = 'target';
    }
    return s;
  }, [q, answered, hints, diagram, pointing, listMode]);

  const labelled = answered && q.kind === 'region' ? [q.region.id] : [];
  // A view test shows the view with no lettering, since the names would
  // give the answer away.
  const hideLetters = q.kind !== 'region' || (!!spec.hideLegends && !answered);
  const marks =
    q.kind === 'place' ? (
      <PlacementMarks task={q.task} placed={placed} answered={answered ? { correct: answered.correct } : null} showTarget={hints >= 2} />
    ) : q.kind === 'pick' && q.effect ? (
      <EffectMarks effect={q.effect} />
    ) : undefined;

  return (
    <div className="session">
      <SessionBar
        outcomes={outcomes}
        current={index}
        total={timed ? Math.max(answeredCount + (answered ? 0 : 1), 1) : questions.length}
        onEnd={onEnd}
        secondsLeft={secondsLeft}
        counterLabel={timed ? `${score} correct` : undefined}
      />
      <div className="session-body">
        <div className="session-stage">
          <div className={`stage${diagram.echo || diagram.image ? ' scan' : ''}`}>
            <DiagramView
              diagram={diagram}
              states={states}
              labelled={labelled}
              labelSpace
              zoomable
              hideArtLabels={hideLetters}
              muteArt={!!answered}
              interactive={pointing && !answered}
              onPick={(id) => answer(id === rightId, id)}
              onPoint={placing && !answered ? (p) => setPlaced([p.x, p.y]) : undefined}
              marks={marks}
            />
          </div>
          <Credit diagram={diagram} />
        </div>

        <div className="session-panel">
          <QuestionPrompt q={q} listMode={listMode} />

          {choices.length > 0 && (
            <ChoiceList
              choices={choices}
              rightId={rightId}
              picked={answered?.picked}
              answered={!!answered}
              removed={removed}
              onPick={(id) => answer(id === rightId, id)}
            />
          )}

          {answered ? (
            <>
              <Feedback
                correct={answered.correct}
                title={answered.correct ? (hints > 0 ? 'Correct, with a hint' : 'Correct') : answered.picked ? 'Incorrect' : 'Answer shown'}
                seenIn={seenInLine(q)}
              >
                {wrongLine(q, answered, hints) && <p>{wrongLine(q, answered, hints)}</p>}
                <p>
                  <b>{explained(q).name}.</b> {explained(q).note}
                </p>
              </Feedback>
              <ContinueButton last={index + 1 >= questions.length} onClick={next} />
              <ReportLink
                block
                label="Report a problem with this question"
                context={() => ({
                  where: `${spec.title} · ${q.diagram.name}${q.kind === 'region' ? ` · ${MODE_INFO[q.mode].label}` : ''}`,
                  question: promptText(),
                  answer: explained(q).name,
                  picked: pickedName(q, answered.picked),
                  ref: q.kind === 'region' ? `${q.mode}:${q.diagram.id}/${q.region.id}` : `${q.test}:${q.stat.diagramId}/${q.stat.regionId}`,
                })}
              />
            </>
          ) : (
            <>
              {hints > 0 && hints < HINTS && <HintNote step={hints} of={HINTS}>{hintText(q, hints, pointing)}</HintNote>}
              {placing && (
                <button className="btn btn-primary btn-lg btn-block" disabled={!placed} onClick={check}>
                  Check placement
                </button>
              )}
              {!timed && <HintButton left={HINTS - hints} total={HINTS} onClick={hint} />}
              {pointing && (
                <button className="btn btn-ghost btn-block" onClick={() => setListMode(true)}>
                  <List aria-hidden="true" />
                  Choose from a list instead
                </button>
              )}
              <p className="faint small keyhint">
                {placing
                  ? 'Tap the image to place it, tap again to move it, then check.'
                  : pointing
                    ? 'Select the structure on the image.'
                    : 'Choose an answer.'}
                <span className="keysonly">
                  {' '}
                  {placing ? 'Press Enter to check, H' : pointing ? 'Press H' : 'Press 1 to 4 to answer, H'} for a hint, Esc to end.
                </span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ wording

function article(d: Diagram) {
  // Console controls are proper names ("B-Flow"); anatomy takes "the".
  return d.section === 'machine' ? '' : 'the ';
}

function QuestionPrompt({ q, listMode }: { q: AnyQuestion; listMode: boolean }) {
  if (q.kind === 'pick') {
    return <Prompt meta={testMeta(q.test)}>{q.prompt}</Prompt>;
  }
  if (q.kind === 'place') {
    return (
      <Prompt meta={`${testMeta(q.test)} · ${q.diagram.name}`}>
        Place the <b>{TOOL_LABELS[q.task.tool]}</b> {q.task.purpose}.
      </Prompt>
    );
  }
  const meta = `${MODE_INFO[q.mode].label} · ${q.diagram.name}`;
  const a = article(q.diagram);
  switch (q.mode) {
    case 'find':
      return (
        <Prompt meta={meta}>
          {listMode ? 'Which of these is ' : 'Select '}
          {a}
          <b>{lower(q.region.name, q.diagram)}</b>
          {listMode ? '?' : ''}
        </Prompt>
      );
    case 'function':
      return (
        <Prompt meta={meta}>
          {q.region.task} <b>Which control does this?</b>
        </Prompt>
      );
    case 'name':
      return (
        <Prompt meta={meta}>
          Name the structure <b className="amber">outlined in amber</b>
        </Prompt>
      );
    case 'does':
      return (
        <Prompt meta={meta}>
          What does the control <b className="amber">outlined in amber</b> do?
        </Prompt>
      );
    case 'cross':
      return (
        <Prompt meta={meta}>
          This is <b>{q.region.name}</b>. Which control does the same job on the <b>{q.answerMachine}</b>?
        </Prompt>
      );
  }
}

const TEST_META: Record<string, string> = {
  'which-view': 'Test · Name the echo view',
  'which-window': 'Test · Name the acoustic window',
  placement: 'Doppler and M-mode',
  knobs: 'Image optimisation',
  'normal-values': 'Normal values',
  pathology: 'Abnormal findings',
};

function testMeta(test: string) {
  return TEST_META[test] ?? 'Test';
}

/** Lower-case a structure name mid-sentence, but keep abbreviations. */
function lower(name: string, d: Diagram) {
  if (d.section === 'machine') return name;
  return /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name;
}

function nameOf(q: Question, id?: string): string | undefined {
  if (!id) return undefined;
  const fromChoices = q.choices?.find((c) => c.id === id);
  return (fromChoices ?? q.diagram.regions.find((r) => r.id === id))?.name;
}

function wrongLine(q: AnyQuestion, a: Answered, hints: number): string | null {
  if (a.correct) return hints > 0 ? 'Answered with a hint, so this question will come up again soon.' : null;
  if (!a.picked) return 'The answer is shown.';
  if (q.kind === 'place') return 'Yours is in red; a correct placement is in green, over the area that counts.';
  if (q.kind === 'pick') {
    const picked = q.choices.find((c) => c.id === a.picked);
    return picked ? `You chose ${picked.label}.` : null;
  }
  if (q.mode === 'does') {
    const picked = q.choices?.find((c) => c.id === a.picked);
    return picked ? `That describes ${picked.name}.` : null;
  }
  const name = nameOf(q, a.picked);
  const pointing = q.mode === 'find' || q.mode === 'function';
  if (!name) return 'That selection is not a labelled structure.';
  return pointing
    ? `You selected ${article(q.diagram)}${lower(name, q.diagram)} (in red). The correct answer is in green.`
    : `You chose ${name}.`;
}

function pickedName(q: AnyQuestion, id?: string): string | undefined {
  if (!id) return undefined;
  if (q.kind === 'place') return 'a placement outside the target';
  return q.kind === 'pick' ? q.choices.find((c) => c.id === id)?.label : nameOf(q, id);
}

/** Which item the explanation is about. A cross-console question explains
 *  the counterpart, since that is the answer. */
function explained(q: AnyQuestion): { name: string; note: string } {
  if (q.kind === 'pick') return q.explain;
  if (q.kind === 'place') return { name: q.task.name, note: q.task.note };
  if (q.mode === 'cross') {
    const answer = q.choices?.find((c) => c.id === q.answerId);
    if (answer) return answer;
  }
  return q.region;
}

function seenInLine(q: AnyQuestion) {
  if (q.kind !== 'region' || q.diagram.section === 'machine') return undefined;
  const others = seenInFor(q.region.name, q.diagram.id).slice(0, 5);
  if (others.length === 0) return undefined;
  return <>Also seen in: {others.map((d) => d.name).join(' · ')}</>;
}

function hintText(q: AnyQuestion, step: number, pointing: boolean): string {
  if (q.kind === 'pick') {
    if (step === 1 && q.clue) return q.clue;
    return 'One incorrect answer has been removed.';
  }
  if (q.kind === 'place') {
    if (step === 1)
      return q.task.tool === 'mmode' || q.task.tool === 'cw'
        ? 'The cursor runs from the transducer through the point you tap, so what matters is the line it takes.'
        : 'The sample volume sits exactly where you tap, so what matters is the spot.';
    return 'The area that counts is outlined in amber.';
  }
  const group = groupWord(q.region.group);
  if (pointing) {
    if (step === 1) return `It is one of the ${group}.`;
    return `The ${group} are outlined in amber. The answer is one of them.`;
  }
  return step === 1 ? `It is one of the ${group}. One incorrect answer has been removed.` : 'Another incorrect answer has been removed.';
}

function missedItem(q: AnyQuestion, picked?: string): MissedItem {
  if (q.kind === 'place') return { key: refOf(q), name: q.task.name, detail: q.diagram.name };
  if (q.kind === 'pick') {
    const p = q.choices.find((c) => c.id === picked);
    return { key: refOf(q), name: q.explain.name, detail: p ? `you chose ${p.label}` : undefined };
  }
  const p = nameOf(q, picked);
  return { key: refOf(q), name: q.region.name, detail: p && picked !== q.region.id ? `you chose ${p}` : q.diagram.name };
}

function groupWord(group: Region['group']) {
  return GROUP_LABELS[group].toLowerCase();
}
