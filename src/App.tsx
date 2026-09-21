import { useMemo, useState } from 'react';
import './styles.css';
import { homeSections, type HomeSection } from './data';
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

type Screen =
  | { kind: 'home' }
  | { kind: 'setup'; diagram: Diagram }
  | { kind: 'study'; diagram: Diagram }
  | { kind: 'quiz'; diagram: Diagram; questions: Question[] }
  | { kind: 'results'; diagram: Diagram; total: number; correct: number; missed: string[] }
  | { kind: 'workflow'; workflow: WorkflowData }
  | { kind: 'walkthrough-done'; workflow: WorkflowData; misses: number };

/** Which modes a view can be asked in. Find and name work on anything with
 *  regions; the other two need data only the console views carry, so they
 *  appear on a console and stay hidden on an echo view. */
const MODE_LABELS: Record<QuizMode, { label: string; blurb: string }> = {
  find: { label: 'Find it', blurb: 'Name is given, click the thing' },
  name: { label: 'Name it', blurb: 'It is highlighted, pick the name from four' },
  function: { label: 'Do the job', blurb: 'A job is described, click the control that does it' },
  cross: { label: 'Other machine', blurb: 'Pick the control that does the same job on the other make' },
};

function modesFor(diagram: Diagram): QuizMode[] {
  const modes: QuizMode[] = ['find', 'name'];
  if (diagram.regions.some((r) => r.task)) modes.push('function');
  if (diagram.regions.some((r) => r.equivalent)) modes.push('cross');
  return modes;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' });
  const [stats, setStats] = useState<Record<string, RegionStats>>(() => loadStats());
  const [flowStats, setFlowStats] = useState<Record<string, WorkflowStats>>(() => loadWorkflowStats());
  // Bumped whenever a new set of questions starts, so the quiz remounts once
  // per run instead of holding the previous run's score.
  const [runId, setRunId] = useState(0);

  const back = () => setScreen({ kind: 'home' });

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
        </h1>
        {screen.kind !== 'home' && (
          <button className="iconbtn" onClick={back}>
            All views
          </button>
        )}
      </header>

      {screen.kind === 'home' && (
        <Home
          stats={stats}
          flowStats={flowStats}
          onPick={(diagram) => setScreen({ kind: 'setup', diagram })}
          onWalkthrough={(workflow) => setScreen({ kind: 'workflow', workflow })}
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
          onStudy={() => setScreen({ kind: 'study', diagram: screen.diagram })}
          onStart={(questions) => {
            setRunId((n) => n + 1);
            setScreen({ kind: 'quiz', diagram: screen.diagram, questions });
          }}
        />
      )}

      {screen.kind === 'study' && <Study diagram={screen.diagram} />}

      {screen.kind === 'quiz' && (
        <Quiz
          key={runId}
          diagram={screen.diagram}
          questions={screen.questions}
          onStatsChange={setStats}
          onFinish={(missed, correct) =>
            setScreen({
              kind: 'results',
              diagram: screen.diagram,
              total: screen.questions.length,
              correct,
              missed,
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
          onDone={(misses) =>
            setScreen({ kind: 'walkthrough-done', workflow: screen.workflow, misses })
          }
          onQuit={back}
        />
      )}

      {screen.kind === 'walkthrough-done' && (
        <WalkthroughDone
          workflow={screen.workflow}
          misses={screen.misses}
          stats={flowStats}
          onAgain={() => setScreen({ kind: 'workflow', workflow: screen.workflow })}
          onHome={back}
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
            setScreen({ kind: 'quiz', diagram: screen.diagram, questions });
          }}
          onAgain={() => setScreen({ kind: 'setup', diagram: screen.diagram })}
          onHome={back}
        />
      )}
    </div>
  );
}

/** A foldable band of the home screen. Sections that start closed keep the
 *  page short — the imported scans run to dozens of near-identical cards and
 *  would otherwise bury every other section under them. */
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
  onReset,
}: {
  stats: Record<string, RegionStats>;
  flowStats: Record<string, WorkflowStats>;
  onPick: (d: Diagram) => void;
  onWalkthrough: (w: WorkflowData) => void;
  onReset: () => void;
}) {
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

      {homeSections
        .filter((s) => s.placement !== 'tail')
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
  onStart: (questions: Question[]) => void;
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
            onStart(buildQuiz({ diagram, groups, modes, length: Math.max(1, length), stats }))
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
