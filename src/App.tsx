import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './styles.css';
import { homeSections, type HomeSection } from './data';
import { ALL_HEART_UNIT_IDS, HEART_DIAGRAM_ID } from './data/heart3dQuiz';
import { workflows } from './data/workflows';
import type {
  Diagram,
  QuizMode,
  RegionGroup,
  RegionStats,
  Workflow as WorkflowData,
  WorkflowStats,
} from './types';
import { GROUP_LABELS } from './types';
import { buildQuiz, type Question } from './quiz';
import { loadStats, loadWorkflowStats, masteryOf, resetProgress, statsFor } from './storage';
import { DiagramView } from './components/DiagramView';
import { Credit } from './components/Credit';
import { Study } from './components/Study';
import { Quiz } from './components/Quiz';
import { Workflow } from './components/Workflow';
import { EchoCard } from './components/EchoCard';

// three.js and the model are several times the size of everything else, and
// most sessions never open the 3D heart — so it is a separate chunk, fetched
// only when that screen opens.
const Heart3D = lazy(() => import('./components/Heart3D'));

type Screen =
  | { kind: 'home' }
  | { kind: 'setup'; diagram: Diagram }
  | { kind: 'study'; diagram: Diagram }
  | { kind: 'quiz'; diagram: Diagram; questions: Question[]; hideLegends: boolean }
  | {
      kind: 'results';
      diagram: Diagram;
      total: number;
      correct: number;
      missed: string[];
      hideLegends: boolean;
    }
  | { kind: 'workflow'; workflow: WorkflowData }
  /** `quiz` is its own history entry, so Back ends a quiz rather than
   *  leaving the heart. The viewer stays mounted across the two. */
  | { kind: 'heart3d'; quiz?: boolean }
  | { kind: 'walkthrough-done'; workflow: WorkflowData; misses: number };

/** Which modes a view can be asked in. Find and name work on anything with
 *  regions; the other two need data only the console views carry, so they
 *  appear on a console and stay hidden on an echo view. */
const MODE_LABELS: Record<QuizMode, { label: string; blurb: string }> = {
  find: { label: 'Find it', blurb: 'Name is given, click the thing' },
  name: { label: 'Name it', blurb: 'It is highlighted, pick the name from four' },
  function: { label: 'Do the job', blurb: 'A job is described, click the control that does it' },
  cross: { label: 'Other machine', blurb: 'Pick the control that does the same job on the other make' },
  does: { label: 'What it does', blurb: 'It is highlighted, pick what it actually does' },
};

function modesFor(diagram: Diagram): QuizMode[] {
  const modes: QuizMode[] = ['find', 'name'];
  // A mode only appears where the data can actually support it: at least four
  // regions need a `does` line before a four-option question can be built.
  if (diagram.regions.filter((r) => r.does).length >= 4) modes.push('does');
  if (diagram.regions.some((r) => r.task)) modes.push('function');
  if (diagram.regions.some((r) => r.equivalent)) modes.push('cross');
  return modes;
}

export default function App() {
  // Screens are a stack, not a single value, so the browser's own Back button
  // means something. Without this the app is one history entry: pressing Back
  // mid-quiz on a phone leaves the site entirely instead of stepping back a
  // screen, which is the behaviour every phone user expects.
  const [stack, setStack] = useState<Screen[]>([{ kind: 'home' }]);
  const screen = stack[stack.length - 1];
  const depth = stack.length;

  const [stats, setStats] = useState<Record<string, RegionStats>>(() => loadStats());
  const [flowStats, setFlowStats] = useState<Record<string, WorkflowStats>>(() => loadWorkflowStats());
  // Bumped whenever a new set of questions starts, so the quiz remounts once
  // per run instead of holding the previous run's score.
  const [runId, setRunId] = useState(0);

  // Tracks what the history already holds, so a pop triggered by the browser
  // does not push another entry back on.
  const historyDepth = useRef(1);

  /** Go one screen deeper, adding a history entry to come back through. */
  const push = useCallback((next: Screen) => {
    setStack((s) => [...s, next]);
    historyDepth.current += 1;
    window.history.pushState({ depth: historyDepth.current }, '');
  }, []);

  /** Replace the current screen without deepening the stack — the quiz giving
   *  way to its own results is the same step of the journey, not a new one. */
  const replace = useCallback((next: Screen) => {
    setStack((s) => [...s.slice(0, -1), next]);
  }, []);

  /** Back one screen. Defers to the browser so its history stays in step. */
  const back = useCallback(() => {
    if (historyDepth.current > 1) window.history.back();
    else setStack([{ kind: 'home' }]);
  }, []);

  /** All the way out to the home screen. */
  const home = useCallback(() => {
    const steps = historyDepth.current - 1;
    if (steps > 0) window.history.go(-steps);
    else setStack([{ kind: 'home' }]);
  }, []);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const to = (e.state as { depth?: number } | null)?.depth ?? 1;
      historyDepth.current = to;
      setStack((s) => (to >= s.length ? s : s.slice(0, to)));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          Cardiac anatomy drill{' '}
          {screen.kind !== 'home' && 'diagram' in screen && (
            <span className="sub">· {screen.diagram.name}</span>
          )}
          {screen.kind !== 'home' && 'workflow' in screen && (
            <span className="sub">· {screen.workflow.name}</span>
          )}
          {screen.kind === 'heart3d' && <span className="sub">· 3D heart{screen.quiz ? ' quiz' : ''}</span>}
        </h1>
        {depth > 1 && (
          <>
            <button className="iconbtn" onClick={back}>
              Back
            </button>
            {depth > 2 && (
              <button className="iconbtn" onClick={home}>
                All views
              </button>
            )}
          </>
        )}
      </header>

      {screen.kind === 'home' && (
        <Home
          stats={stats}
          flowStats={flowStats}
          onPick={(diagram) => push({ kind: 'setup', diagram })}
          onWalkthrough={(workflow) => push({ kind: 'workflow', workflow })}
          onHeart={() => push({ kind: 'heart3d' })}
          onReset={() => {
            resetProgress();
            setStats({});
            setFlowStats({});
          }}
        />
      )}

      {screen.kind === 'setup' && (
        <Setup
          diagram={screen.diagram}
          stats={stats}
          onStudy={() => push({ kind: 'study', diagram: screen.diagram })}
          onStart={(questions, hideLegends) => {
            setRunId((n) => n + 1);
            push({ kind: 'quiz', diagram: screen.diagram, questions, hideLegends });
          }}
        />
      )}

      {screen.kind === 'study' && <Study diagram={screen.diagram} />}

      {screen.kind === 'heart3d' && (
        <Suspense fallback={<div className="panel">Loading the 3D heart…</div>}>
          <Heart3D
            quiz={!!screen.quiz}
            onStartQuiz={() => push({ kind: 'heart3d', quiz: true })}
            onEndQuiz={back}
            onStatsChange={setStats}
            onFlowStatsChange={setFlowStats}
          />
        </Suspense>
      )}

      {screen.kind === 'quiz' && (
        <Quiz
          key={runId}
          diagram={screen.diagram}
          questions={screen.questions}
          hideLegends={screen.hideLegends}
          onStatsChange={setStats}
          onFinish={(missed, correct) =>
            replace({
              kind: 'results',
              diagram: screen.diagram,
              total: screen.questions.length,
              correct,
              missed,
              hideLegends: screen.hideLegends,
            })
          }
          onQuit={back}
        />
      )}

      {screen.kind === 'workflow' && (
        <Workflow
          key={screen.workflow.id}
          workflow={screen.workflow}
          onStatsChange={setFlowStats}
          onDone={(misses) => replace({ kind: 'walkthrough-done', workflow: screen.workflow, misses })}
          onQuit={back}
        />
      )}

      {screen.kind === 'walkthrough-done' && (
        <WalkthroughDone
          workflow={screen.workflow}
          misses={screen.misses}
          stats={flowStats}
          onAgain={() => replace({ kind: 'workflow', workflow: screen.workflow })}
          onHome={home}
        />
      )}

      {screen.kind === 'results' && (
        <Results
          diagram={screen.diagram}
          total={screen.total}
          correct={screen.correct}
          missed={screen.missed}
          stats={stats}
          onDrillMissed={() => {
            const questions = buildQuiz({
              diagram: screen.diagram,
              groups: Object.keys(GROUP_LABELS),
              modes: modesFor(screen.diagram),
              length: Math.max(screen.missed.length * 2, 6),
              stats,
              only: screen.missed,
            });
            setRunId((n) => n + 1);
            replace({
              kind: 'quiz',
              diagram: screen.diagram,
              questions,
              hideLegends: screen.hideLegends,
            });
          }}
          onAgain={() => replace({ kind: 'setup', diagram: screen.diagram })}
          onHome={home}
        />
      )}
    </div>
  );
}

/** A foldable band of the home screen. Sections that start closed keep the
 *  page short — the imported scans run to dozens of near-identical cards and
 *  would otherwise bury every other section under them. */
/** Echo anatomy bands — the illustrated plates and the views by window. */
const isAnatomy = (s: HomeSection) => s.id === 'anatomy' || s.id.startsWith('echo-');

function Section({
  title,
  blurb,
  count,
  startClosed,
  children,
}: {
  title: string;
  blurb?: string;
  count: string;
  startClosed?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(!startClosed);
  return (
    <section className="homesection">
      <button className="sectionhead" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="chev" aria-hidden="true" />
        <span className="title">{title}</span>
        <span className="count">{count}</span>
      </button>
      {open && (
        <div className="sectionbody">
          {blurb && <p className="sectionblurb">{blurb}</p>}
          {children}
        </div>
      )}
    </section>
  );
}

function Home({
  stats,
  flowStats,
  onPick,
  onWalkthrough,
  onHeart,
  onReset,
}: {
  stats: Record<string, RegionStats>;
  flowStats: Record<string, WorkflowStats>;
  onPick: (d: Diagram) => void;
  onWalkthrough: (w: WorkflowData) => void;
  onHeart: () => void;
  onReset: () => void;
}) {
  const heartMastery = masteryOf(stats, HEART_DIAGRAM_ID, ALL_HEART_UNIT_IDS);
  const renderSection = (section: HomeSection) => (
    <Section
      key={section.id}
      title={section.title}
      blurb={section.blurb}
      count={`${section.diagrams.length} view${section.diagrams.length === 1 ? '' : 's'}`}
      startClosed={section.startClosed}
    >
      <div className={section.dense ? 'cards dense' : 'cards'}>
        {section.diagrams.map((d) => {
          const mastery = masteryOf(stats, d.id, d.regions.map((r) => r.id));
          return (
            <button key={d.id} className="card" onClick={() => onPick(d)}>
              <div className="thumb">
                <DiagramView diagram={d} />
              </div>
              <div className="name">{d.name}</div>
              {!section.dense && <div className="desc">{d.subtitle}</div>}
              <div className="meta">
                {d.regions.length} structures · {Math.round(mastery * 100)}% solid
              </div>
              <div className="mastery">
                <i style={{ width: `${mastery * 100}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </Section>
  );

  return (
    <>
      <p className="lede">
        Every view is a clickable diagram. Pick one, what you want to study, and it will keep
        track of your progress. You can reset everything if you want to start over. I hope this helps ! 
        -Prajj  
      </p>

      {/* Anatomy first — the illustrated plates and the views by window — then
          the 3D heart, which ties them together, then the machines. */}
      {homeSections
        .filter((s) => s.placement !== 'tail' && isAnatomy(s))
        .map((section) => renderSection(section))}

      <Section
        title="3D heart"
        blurb="A real heart, segmented structure by structure. Turn it, cut it open along the echo planes, tap anything to name it — then quiz yourself on it."
        count="51 structures"
      >
        <div className="cards">
          <button className="card heart-card" onClick={onHeart}>
            <div className="thumb">
              <img src="/models/heart-thumb.webp" alt="" loading="lazy" />
            </div>
            <div className="name">3D heart</div>
            <div className="desc">Front and back, inside and out — chambers, valves, coronaries and great vessels</div>
            <div className="meta">
              {ALL_HEART_UNIT_IDS.length} questions · {Math.round(heartMastery * 100)}% solid
            </div>
            <div className="mastery">
              <i style={{ width: `${heartMastery * 100}%` }} />
            </div>
          </button>
        </div>
      </Section>

      {homeSections
        .filter((s) => s.placement !== 'tail' && !isAnatomy(s))
        .map((section) => renderSection(section))}

      <Section
        title="Procedures"
        blurb="Perform the whole thing in order on the console, one control at a time. Order is the point — it is what a list of keys cannot teach you."
        count={`${workflows.length} drills`}
      >
        <div className="cards">
        {workflows.map((w) => {
          const s = flowStats[w.id];
          return (
            <button key={w.id} className="card flow" onClick={() => onWalkthrough(w)}>
              <div className="name">{w.name}</div>
              <div className="desc">{w.subtitle}</div>
              <div className="meta">
                {w.steps.length} steps
                {s
                  ? ` · ${s.runs} run${s.runs === 1 ? '' : 's'} · best ${
                      s.bestMisses === 0 ? 'clean' : `${s.bestMisses} wrong`
                    }`
                  : ' · not tried'}
              </div>
            </button>
          );
        })}
        </div>
      </Section>

      {homeSections
        .filter((s) => s.placement === 'tail')
        .map((section) => renderSection(section))}

      <div className="section-title">Progress</div>
      <button className="iconbtn" onClick={onReset}>
        Reset everything
      </button>
    </>
  );
}

function Setup({
  diagram,
  stats,
  onStudy,
  onStart,
}: {
  diagram: Diagram;
  stats: Record<string, RegionStats>;
  onStudy: () => void;
  onStart: (questions: Question[], hideLegends: boolean) => void;
}) {
  const available = useMemo(() => {
    const seen: RegionGroup[] = [];
    for (const r of diagram.regions) if (!seen.includes(r.group)) seen.push(r.group);
    return seen;
  }, [diagram]);

  const offered = useMemo(() => modesFor(diagram), [diagram]);

  const [groups, setGroups] = useState<RegionGroup[]>(available);
  const [modes, setModes] = useState<QuizMode[]>(offered);
  const [length, setLength] = useState(12);
  // Consoles carry their own key legends. Default to covering them, since a
  // console that names its own keys answers half the questions for you — but
  // leave it switchable, because reading the legends is how you learn them in
  // the first place.
  // Only consoles: an echo view's lettering is its orientation compass, which
  // gives nothing away and is needed to read the image.
  const hasLegends = diagram.section === 'machine' && (diagram.artLabels?.length ?? 0) > 0;
  const [hideLegends, setHideLegends] = useState(true);

  const inScope = diagram.regions.filter((r) => groups.includes(r.group));
  const weakest = [...inScope]
    .map((r) => ({ r, s: statsFor(stats, diagram.id, r.id) }))
    .filter(({ s }) => s.seen > 0 && s.correct / s.seen < 0.7)
    .sort((a, b) => a.s.correct / a.s.seen - b.s.correct / b.s.seen)
    .slice(0, 3);

  const toggle = <T,>(list: T[], value: T, set: (v: T[]) => void) => {
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  return (
    <div className="quiz">
      <div className="stage">
        <DiagramView diagram={diagram} />
        <Credit diagram={diagram} />
      </div>

      <div className="side">
        {diagram.echo && (
          <div className="panel">
            <EchoCard echo={diagram.echo} />
          </div>
        )}
        <div className="panel">
          <div className="section-title" style={{ marginTop: 0 }}>
            {diagram.section === 'machine'
              ? 'What do you want to drill?'
              : 'What structure do you want to study?'}
          </div>
          <div className="chiprow">
            {available.map((g) => (
              <button
                key={g}
                className="chip"
                aria-pressed={groups.includes(g)}
                onClick={() => toggle(groups, g, setGroups)}
              >
                {GROUP_LABELS[g]}
              </button>
            ))}
          </div>

          <div className="section-title">How do you want the quiz to behave?</div>
          <div className="chiprow">
            {offered.map((id) => (
              <button
                key={id}
                className="chip"
                aria-pressed={modes.includes(id)}
                onClick={() => toggle(modes, id, setModes)}
                title={MODE_LABELS[id].blurb}
              >
                {MODE_LABELS[id].label}
              </button>
            ))}
          </div>

          {hasLegends && (
            <>
              <div className="section-title">Legends printed on the console</div>
              <div className="chiprow">
                <button
                  className="chip"
                  aria-pressed={hideLegends}
                  onClick={() => setHideLegends((v) => !v)}
                  title="A console names its own keys, which gives the answer away when the question is where something is"
                >
                  {hideLegends ? 'Covered while you answer' : 'Left visible'}
                </button>
              </div>
            </>
          )}

          <div className="section-title">How many questions?</div>
          <div className="chiprow">
            {[8, 12, 20, inScope.length].map((n, i) => (
              <button
                key={i}
                className="chip"
                aria-pressed={length === n}
                onClick={() => setLength(n)}
              >
                {i === 3 ? `All ${n}` : n}
              </button>
            ))}
          </div>
        </div>

        {weakest.length > 0 && (
          <div className="panel" style={{ fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.5 }}>
            <b style={{ color: 'var(--text)' }}>Shakiest so far:</b>{' '}
            {weakest.map(({ r }) => r.name).join(', ')}.
          </div>
        )}

        <button
          className="primary"
          disabled={groups.length === 0 || modes.length === 0}
          onClick={() =>
            onStart(
              buildQuiz({ diagram, groups, modes, length: Math.max(1, length), stats }),
              hasLegends && hideLegends,
            )
          }
        >
          Start · {Math.max(1, length)} questions
        </button>
        <button className="iconbtn" onClick={onStudy}>
          Show me label before I start
        </button>
      </div>
    </div>
  );
}

function WalkthroughDone({
  workflow,
  misses,
  stats,
  onAgain,
  onHome,
}: {
  workflow: WorkflowData;
  misses: number;
  stats: Record<string, WorkflowStats>;
  onAgain: () => void;
  onHome: () => void;
}) {
  const s = stats[workflow.id];
  const conventions = workflow.steps.filter((step) => step.convention);
  return (
    <div className="quiz">
      <div>
        <div className="panel" style={{ marginBottom: 16 }}>
          <div className="bigscore">{misses === 0 ? 'Clean' : misses}</div>
          <div style={{ color: 'var(--text-dim)', fontSize: 14 }}>
            {misses === 0
              ? `All ${workflow.steps.length} steps first time.`
              : `${misses} wrong press${misses === 1 ? '' : 'es'} across ${workflow.steps.length} steps.`}
            {s && s.runs > 1 && ` Best so far: ${s.bestMisses === 0 ? 'clean' : `${s.bestMisses} wrong`}.`}
          </div>
        </div>

        {conventions.length > 0 && (
          <>
            <div className="section-title" style={{ marginTop: 0 }}>
              Check these against your own protocol
            </div>
            <div className="reviewlist">
              {conventions.map((step, i) => (
                <div key={i} className="reviewitem">
                  <div style={{ color: 'var(--text-dim)', fontSize: 13, lineHeight: 1.5 }}>
                    {step.result}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="side">
        <button className="primary" onClick={onAgain}>
          {misses === 0 ? 'Run it again' : 'Try for a clean run'}
        </button>
        <button className="iconbtn" onClick={onHome}>
          All views
        </button>
      </div>
    </div>
  );
}

function Results({
  diagram,
  total,
  correct,
  missed,
  stats,
  onDrillMissed,
  onAgain,
  onHome,
}: {
  diagram: Diagram;
  total: number;
  correct: number;
  missed: string[];
  stats: Record<string, RegionStats>;
  onDrillMissed: () => void;
  onAgain: () => void;
  onHome: () => void;
}) {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  return (
    <div className="quiz">
      <div>
        <div className="panel" style={{ marginBottom: 16 }}>
          <div className="bigscore">{pct}%</div>
          <div style={{ color: 'var(--text-dim)', fontSize: 14 }}>
            {correct} of {total} on the {diagram.name.toLowerCase()} view
          </div>
        </div>

        {missed.length > 0 ? (
          <>
            <div className="section-title" style={{ marginTop: 0 }}>
              Worth another look
            </div>
            <div className="reviewlist">
              {missed.map((id) => {
                const region = diagram.regions.find((r) => r.id === id);
                if (!region) return null;
                const s = statsFor(stats, diagram.id, id);
                return (
                  <div key={id} className="reviewitem">
                    <div>
                      <div style={{ fontWeight: 600 }}>{region.name}</div>
                      <div style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 3 }}>
                        {region.note}
                      </div>
                    </div>
                    <span className="tally">
                      {s.correct}/{s.seen} all time
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="panel" style={{ color: 'var(--text-dim)' }}>
            Nothing missed. Try a longer set, or switch on a view you have not touched yet.
          </div>
        )}
      </div>

      <div className="side">
        {missed.length > 0 && (
          <button className="primary" onClick={onDrillMissed}>
            Drill just those {missed.length}
          </button>
        )}
        <button className="iconbtn" onClick={onAgain}>
          Another round
        </button>
        <button className="iconbtn" onClick={onHome}>
          All views
        </button>
      </div>
    </div>
  );
}
