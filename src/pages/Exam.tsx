import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleCheck, CircleX, Flag, ListChecks, RotateCcw, Timer, X } from 'lucide-react';
import type { AppContext } from '../App';
import type { RegionStats } from '../types';
import { linkTo } from '../router';
import { loadSessions, recordAttempt, recordSession } from '../storage';
import { windows, learnPath, hueStyle } from '../content';
import { refOf } from '../quiz';
import { buildExam, EXAM_SECONDS_PER_QUESTION, EXAM_TYPE_LABELS, keysSession, type ExamQuestion, type ExamType } from '../practice';
import { PageHeader, Section } from '../components/Shell';
import { Prompt, Ring } from '../components/session';
import { DiagramView, type RegionState } from '../components/DiagramView';
import { Credit } from '../components/Credit';
import { Sheet } from '../components/Sheet';
import { ReportLink } from '../components/ReportProblem';

/** A mock exam: multiple choice, no feedback until it is submitted, free to
 *  move back and forth, change answers and flag questions, and scored by
 *  window at the end. */

export interface ExamConfig {
  length: number;
  timed: boolean;
}

export const EXAM_TITLE = 'Mock exam';
const LENGTHS = [20, 40, 60];

const minutes = (n: number) => Math.round((n * EXAM_SECONDS_PER_QUESTION) / 60);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ------------------------------------------------------------------ setup

export function ExamSetup({ onStart }: { onStart: (c: ExamConfig) => void }) {
  const [length, setLength] = useState(40);
  const [timed, setTimed] = useState(true);
  const past = loadSessions()
    .filter((s) => s.title === EXAM_TITLE)
    .slice(-5)
    .reverse();

  return (
    <div className="page narrow">
      <PageHeader
        back={{ to: '/practice', label: 'Practice' }}
        title="Mock exam"
        lede="Answer every question, then submit. Nothing is marked until the end, and you can go back, change answers and flag questions to come back to, as in a real exam."
      />
      <div className="card setup">
        <p className="muted">
          Multiple choice, drawn at random from every echo view: about 70% name an outlined structure, 15% name the view and 15% name
          the window. Scored overall, by window and by question type.
        </p>
        <fieldset>
          <legend className="eyebrow">Questions</legend>
          <div className="optrow" role="radiogroup" aria-label="Number of questions">
            {LENGTHS.map((n) => (
              <button key={n} className="opt" role="radio" aria-checked={length === n} onClick={() => setLength(n)}>
                <span className="box round" aria-hidden="true" />
                {n}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow">Time</legend>
          <button className="opt" role="checkbox" aria-checked={timed} onClick={() => setTimed((t) => !t)}>
            <span className="box" aria-hidden="true">
              <Check />
            </span>
            Timed: {minutes(length)} minutes ({EXAM_SECONDS_PER_QUESTION} seconds a question)
          </button>
          <p className="faint small">When time runs out, the exam is submitted with the answers given so far.</p>
        </fieldset>
        <button className="btn btn-primary btn-lg btn-block" onClick={() => onStart({ length, timed })}>
          Start the exam
          <ArrowRight aria-hidden="true" />
        </button>
      </div>

      {past.length > 0 && (
        <Section title="Recent results">
          <ul className="list card">
            {past.map((s) => (
              <li key={s.at} className="listrow">
                <span>
                  {new Date(s.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                  <span className="faint small"> · {s.total} questions</span>
                </span>
                <span className="figure">{Math.round((s.correct / s.total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ the exam

type Phase = 'answering' | 'review' | 'results';

export function ExamRun({
  config,
  ctx,
  onExit,
  onAgain,
}: {
  config: ExamConfig;
  ctx: AppContext;
  onExit: () => void;
  onAgain: () => void;
}) {
  const [questions] = useState(() => buildExam(config.length));
  const [answers, setAnswers] = useState<(string | undefined)[]>(() => questions.map(() => undefined));
  const [flags, setFlags] = useState<boolean[]>(() => questions.map(() => false));
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('answering');
  const total = config.timed ? config.length * EXAM_SECONDS_PER_QUESTION : undefined;
  const [secondsLeft, setSecondsLeft] = useState(total);
  const [startedAt] = useState(() => Date.now());
  const [result, setResult] = useState<{ timeUp: boolean; seconds: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const submit = (timeUp = false) => {
    if (result) return;
    let stats: Record<string, RegionStats> = ctx.stats;
    const at = Date.now();
    questions.forEach((x, i) => {
      if (answers[i] === undefined) return; // Unanswered says nothing about what is known.
      const stat = x.q.kind === 'pick' ? x.q.stat : { diagramId: x.q.diagram.id, regionId: x.q.region.id };
      stats = recordAttempt({ ...stat, mode: 'name', correct: answers[i] === x.rightId, at });
    });
    ctx.setStats(stats);
    const correct = questions.filter((x, i) => answers[i] === x.rightId).length;
    recordSession({ at, title: EXAM_TITLE, correct, total: questions.length });
    setResult({ timeUp, seconds: Math.round((at - startedAt) / 1000) });
    setPhase('results');
    window.scrollTo(0, 0);
  };

  // The clock. At zero the exam is submitted as it stands.
  useEffect(() => {
    if (total === undefined || phase === 'results') return;
    const t = setInterval(() => setSecondsLeft((s) => (s === undefined ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [total, phase]);
  useEffect(() => {
    if (secondsLeft === 0 && phase !== 'results') submit(true);
    // Only the clock reaching zero should submit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const x = questions[index];
  const choose = (id: string) => setAnswers((a) => a.map((v, i) => (i === index ? id : v)));
  const toggleFlag = () => setFlags((f) => f.map((v, i) => (i === index ? !v : v)));
  const go = (i: number) => {
    setIndex(Math.max(0, Math.min(questions.length - 1, i)));
    setPhase('answering');
  };
  const next = () => (index + 1 >= questions.length ? setPhase('review') : go(index + 1));

  // 1–4 answer, arrows move, F flags, Esc offers to leave.
  useEffect(() => {
    if (phase === 'results') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (phase === 'answering' && /^[1-9]$/.test(e.key) && x.choices[Number(e.key) - 1]) {
        choose(x.choices[Number(e.key) - 1].id);
      } else if (phase === 'answering' && e.key === 'ArrowRight') next();
      else if (phase === 'answering' && e.key === 'ArrowLeft') go(index - 1);
      else if (phase === 'answering' && (e.key === 'f' || e.key === 'F')) toggleFlag();
      else if (e.key === 'Escape') setLeaving(true);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'results' && result) {
    return <ExamResults questions={questions} answers={answers} result={result} ctx={ctx} onExit={onExit} onAgain={onAgain} />;
  }

  const answeredCount = answers.filter((a) => a !== undefined).length;
  const flaggedCount = flags.filter(Boolean).length;

  const bar = (
    <div className="sessionbar">
      <button ref={closeBtn} className="iconbtn" onClick={() => setLeaving(true)} aria-label="Leave the exam" title="Leave the exam">
        <X aria-hidden="true" />
      </button>
      <div className="segtrack exam" aria-hidden="true">
        {questions.map((_, i) => (
          <i
            key={i}
            className={[answers[i] !== undefined ? 'done' : '', flags[i] ? 'flag' : '', phase === 'answering' && i === index ? 'now' : '']
              .filter(Boolean)
              .join(' ')}
          />
        ))}
      </div>
      {secondsLeft !== undefined && (
        <span className={`timer${secondsLeft <= 60 ? ' low' : ''}`} role="timer" aria-label={`${Math.ceil(secondsLeft / 60)} minutes left`}>
          <Timer aria-hidden="true" />
          {clock(secondsLeft)}
        </span>
      )}
      <span className="counter" aria-label={`${answeredCount} of ${questions.length} answered`} title="Answered">
        {answeredCount} / {questions.length}
      </span>
    </div>
  );

  const leaveSheet = leaving && (
    <Sheet title="Leave the exam?" origin={closeBtn} onClose={() => setLeaving(false)}>
      {(close) => (
        <div className="sheet-body">
          <p>Your answers so far won't be marked or saved.</p>
          <div className="sheet-actions">
            <button className="btn btn-primary" onClick={onExit}>
              Leave the exam
            </button>
            <button className="btn btn-ghost" autoFocus onClick={close}>
              Keep going
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );

  if (phase === 'review') {
    const unanswered = questions.length - answeredCount;
    return (
      <div className="session">
        {bar}
        <div className="page narrow">
          <Prompt meta={`${answeredCount} answered · ${unanswered} unanswered · ${flaggedCount} flagged`}>Review your answers</Prompt>
          <p className="muted">Select a question to go back to it. Flagged questions are marked with a flag.</p>
          <div className="examgrid" role="list">
            {questions.map((_, i) => (
              <button
                key={i}
                role="listitem"
                className={`examcell${answers[i] !== undefined ? ' done' : ''}${flags[i] ? ' flag' : ''}`}
                onClick={() => go(i)}
                aria-label={`Question ${i + 1}: ${answers[i] !== undefined ? 'answered' : 'not answered'}${flags[i] ? ', flagged' : ''}`}
              >
                {i + 1}
                {flags[i] && <Flag aria-hidden="true" />}
              </button>
            ))}
          </div>
          {unanswered > 0 && (
            <p className="caution-line">
              {unanswered} question{unanswered === 1 ? ' is' : 's are'} not answered and will count as wrong.
            </p>
          )}
          <div className="actions">
            <button className="btn btn-primary btn-lg" onClick={() => submit()}>
              <ListChecks aria-hidden="true" />
              Submit the exam
            </button>
            <button className="btn btn-secondary btn-lg" onClick={() => {
                // Back to the first question still needing attention.
                const first = questions.findIndex((_, i) => answers[i] === undefined || flags[i]);
                go(first >= 0 ? first : 0);
              }}>
              Back to the questions
            </button>
          </div>
        </div>
        {leaveSheet}
      </div>
    );
  }

  return (
    <div className="session">
      {bar}
      <div className="session-body">
        <div className="session-stage">
          <div className={`stage${x.q.diagram.echo || x.q.diagram.image ? ' scan' : ''}`}>
            <ExamImage x={x} />
          </div>
          <Credit diagram={x.q.diagram} />
        </div>
        <div className="session-panel">
          <Prompt meta={`Question ${index + 1} of ${questions.length}${flags[index] ? ' · flagged' : ''}`}>
            {x.q.kind === 'pick' ? x.q.prompt : 'Name the outlined structure.'}
          </Prompt>
          <div className="choices" role="radiogroup" aria-labelledby="question-prompt">
            {x.choices.map((c, i) => {
              const on = answers[index] === c.id;
              return (
                <button key={c.id} className={`choice${on ? ' is-picked' : ''}`} role="radio" aria-checked={on} onClick={() => choose(c.id)}>
                  <span className="kbd" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="label">{c.label}</span>
                  {on && <Check aria-hidden="true" className="pickmark" />}
                </button>
              );
            })}
          </div>
          <div className="examnav">
            <button className="btn btn-secondary" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous question">
              <ArrowLeft aria-hidden="true" />
            </button>
            <button className={`btn btn-secondary${flags[index] ? ' is-flagged' : ''}`} aria-pressed={flags[index]} onClick={toggleFlag}>
              <Flag aria-hidden="true" />
              {flags[index] ? 'Flagged' : 'Flag'}
            </button>
            <button className="btn btn-primary" onClick={next}>
              {index + 1 >= questions.length ? 'Review answers' : 'Next'}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {index + 1 < questions.length && (
            <button className="btn btn-ghost btn-block" onClick={() => setPhase('review')}>
              <ListChecks aria-hidden="true" />
              Review all answers
            </button>
          )}
          <p className="faint small keyhint">
            Choose an answer. You can change it until you submit.
            <span className="keysonly"> Press 1 to 4 to answer, arrows to move, F to flag, Esc to leave.</span>
          </p>
        </div>
      </div>
      {leaveSheet}
    </div>
  );
}

/** The view, with the asked structure outlined and nothing named. */
function ExamImage({ x, picked }: { x: ExamQuestion; picked?: string }) {
  const states = useMemo(() => {
    const s: Record<string, RegionState> = {};
    if (x.q.kind === 'pick') return s;
    const q = x.q;
    for (const r of q.diagram.regions) s[r.id] = r.id === q.region.id ? (picked === undefined ? 'target' : 'correct') : 'muted';
    return s;
  }, [x, picked]);
  return (
    <DiagramView
      diagram={x.q.diagram}
      states={states}
      labelled={picked !== undefined && x.q.kind === 'region' ? [x.q.region.id] : []}
      labelSpace
      zoomable
      hideArtLabels
      muteArt={picked !== undefined}
    />
  );
}

// ------------------------------------------------------------------ results

function ExamResults({
  questions,
  answers,
  result,
  ctx,
  onExit,
  onAgain,
}: {
  questions: ExamQuestion[];
  answers: (string | undefined)[];
  result: { timeUp: boolean; seconds: number };
  ctx: AppContext;
  onExit: () => void;
  onAgain: () => void;
}) {
  const [onlyWrong, setOnlyWrong] = useState(true);
  const [open, setOpen] = useState<number | null>(null);
  const right = (i: number) => answers[i] === questions[i].rightId;
  const correct = questions.filter((_, i) => right(i)).length;
  const pct = Math.round((correct / questions.length) * 100);
  const missedRefs = [...new Set(questions.filter((_, i) => !right(i)).map((x) => refOf(x.q)))];

  const breakdown = <K extends string>(key: (x: ExamQuestion) => K) => {
    const m = new Map<K, { n: number; ok: number }>();
    questions.forEach((x, i) => {
      const k = key(x);
      const v = m.get(k) ?? { n: 0, ok: 0 };
      v.n++;
      if (right(i)) v.ok++;
      m.set(k, v);
    });
    return m;
  };
  const byWindow = breakdown((x) => x.windowId);
  const byType = breakdown((x) => x.type);
  const labelOf = (x: ExamQuestion, id?: string) => x.choices.find((c) => c.id === id)?.label;
  const shown = questions.map((x, i) => ({ x, i })).filter(({ i }) => !onlyWrong || !right(i));

  return (
    <div className="session">
      <div className="page narrow">
        <section className="results card" aria-labelledby="exam-results-title">
          <div className="results-head">
            <Ring value={correct / questions.length} size={96} label={`${pct}%`} />
            <div>
              <h2 className="title" id="exam-results-title">
                {correct} / {questions.length}
              </h2>
              <div className="muted">
                Mock exam · {Math.floor(result.seconds / 60)} min {result.seconds % 60} s{result.timeUp ? ' · time ran out' : ''}
              </div>
            </div>
          </div>

          <div className="grid two">
            <div>
              <div className="eyebrow">By window</div>
              <div className="bars">
                {windows.map((w) => {
                  const v = byWindow.get(w.id);
                  return v ? <ScoreBar key={w.id} label={w.short} ok={v.ok} n={v.n} hue={w.hue} /> : null;
                })}
              </div>
            </div>
            <div>
              <div className="eyebrow">By question type</div>
              <div className="bars">
                {(Object.keys(EXAM_TYPE_LABELS) as ExamType[]).map((t) => {
                  const v = byType.get(t);
                  return v ? <ScoreBar key={t} label={EXAM_TYPE_LABELS[t]} ok={v.ok} n={v.n} /> : null;
                })}
              </div>
            </div>
          </div>

          <div className="actions">
            {missedRefs.length > 0 && (
              <button className="btn btn-primary" onClick={() => ctx.start(keysSession('Missed in the mock exam', missedRefs), 'Back to Practice')}>
                <RotateCcw aria-hidden="true" />
                Practise the {missedRefs.length} missed
              </button>
            )}
            <button className={`btn ${missedRefs.length ? 'btn-secondary' : 'btn-primary'}`} onClick={onAgain}>
              New exam
            </button>
            <button className="btn btn-ghost" onClick={onExit}>
              Back to Practice
            </button>
          </div>
        </section>

        <Section
          title="Answers"
          action={
            <button className="opt" role="checkbox" aria-checked={onlyWrong} onClick={() => setOnlyWrong((v) => !v)}>
              <span className="box" aria-hidden="true">
                <Check />
              </span>
              Only incorrect
            </button>
          }
        >
          {shown.length === 0 ? (
            <p className="muted">Every question answered correctly.</p>
          ) : (
            <ul className="list card examreview">
              {shown.map(({ x, i }) => {
                const ok = right(i);
                const mine = labelOf(x, answers[i]);
                return (
                  <li key={i}>
                    <button className="examrow" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                      <span className={`examverdict ${ok ? 'ok' : 'no'}`}>
                        {ok ? <CircleCheck aria-label="Correct" /> : <CircleX aria-label="Incorrect" />}
                      </span>
                      <span className="examq">
                        <span className="rowtitle">
                          {i + 1}. {x.q.kind === 'pick' ? x.q.prompt : 'Name the outlined structure'}
                        </span>
                        <span className="faint small">
                          {x.q.diagram.name} · {ok ? `${mine}` : `Your answer: ${mine ?? 'not answered'} · Answer: ${labelOf(x, x.rightId)}`}
                        </span>
                      </span>
                    </button>
                    {open === i && (
                      <div className="examdetail">
                        <div className={`stage${x.q.diagram.echo || x.q.diagram.image ? ' scan' : ''}`}>
                          <ExamImage x={x} picked={answers[i] ?? ''} />
                        </div>
                        <p className="muted">
                          <b>{x.q.kind === 'pick' ? x.q.explain.name : x.q.region.name}.</b> {x.q.kind === 'pick' ? x.q.explain.note : x.q.region.note}
                        </p>
                        <div className="actions">
                          <a className="btn btn-secondary btn-sm" {...linkTo(x.q.kind === 'pick' ? learnPath(x.q.diagram) : `${learnPath(x.q.diagram)}?s=${encodeURIComponent(x.q.region.id)}`)}>
                            <BookOpen aria-hidden="true" />
                            Study this view
                          </a>
                          <ReportLink
                            label="Report a problem with this question"
                            context={{
                              where: `Mock exam · ${x.q.diagram.name}`,
                              question: x.q.kind === 'pick' ? x.q.prompt : `Name the outlined structure (${x.q.region.name})`,
                              answer: labelOf(x, x.rightId),
                              picked: mine,
                              ref: `exam:${refOf(x.q)}`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

function ScoreBar({ label, ok, n, hue }: { label: string; ok: number; n: number; hue?: Parameters<typeof hueStyle>[0] }) {
  const pct = Math.round((ok / n) * 100);
  return (
    <div className="barrow" style={hueStyle(hue)} aria-label={`${label}: ${ok} of ${n} correct`}>
      <span className="barlabel">
        {hue && <i className="dot" aria-hidden="true" />}
        {label}
      </span>
      <span className="bartrack" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </span>
      <span className="figure">
        {ok}/{n}
      </span>
    </div>
  );
}
