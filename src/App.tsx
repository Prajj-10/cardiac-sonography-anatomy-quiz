import { useMemo, useState } from 'react';
import './styles.css';
import { diagrams } from './data';
import type { Diagram, QuizMode, RegionGroup, RegionStats } from './types';
import { GROUP_LABELS } from './types';
import { buildQuiz, type Question } from './quiz';
import { loadStats, masteryOf, resetProgress, statsFor } from './storage';
import { DiagramView } from './components/DiagramView';
import { Credit } from './components/Credit';
import { Study } from './components/Study';
import { Quiz } from './components/Quiz';

type Screen =
  | { kind: 'home' }
  | { kind: 'setup'; diagram: Diagram }
  | { kind: 'study'; diagram: Diagram }
  | { kind: 'quiz'; diagram: Diagram; questions: Question[] }
  | { kind: 'results'; diagram: Diagram; total: number; correct: number; missed: string[] };

const ALL_MODES: { id: QuizMode; label: string; blurb: string }[] = [
  { id: 'find', label: 'Find the Structure', blurb: 'Name will be given, click the structure' },
  { id: 'name', label: 'Name the Structure', blurb: 'Structure is highlighted, pick the name' },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' });
  const [stats, setStats] = useState<Record<string, RegionStats>>(() => loadStats());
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
          onPick={(diagram) => setScreen({ kind: 'setup', diagram })}
          onReset={() => {
            resetProgress();
            setStats({});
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
              modes: ['find', 'name'],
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

function Home({
  stats,
  onPick,
  onReset,
}: {
  stats: Record<string, RegionStats>;
  onPick: (d: Diagram) => void;
  onReset: () => void;
}) {
  return (
    <>
      <p className="lede">
        Every view is a clickable diagram. Pick one, what you want to study, and it will keep
        track of your progress. You can reset everything if you want to start over. I hope this helps ! 
        -Prajj  
      </p>

      {(['illustrated', 'scan'] as const).map((section) => {
        const inSection = diagrams.filter((d) => (d.section ?? 'illustrated') === section);
        if (inSection.length === 0) return null;
        return (
          <div key={section}>
            <div className="section-title">
              {section === 'illustrated' ? 'Illustrated views' : 'Real scans'}
            </div>
            <div className="cards">
              {inSection.map((d) => {
                const mastery = masteryOf(stats, d.id, d.regions.map((r) => r.id));
                return (
                  <button key={d.id} className="card" onClick={() => onPick(d)}>
                    <div className="thumb">
                      <DiagramView diagram={d} />
                    </div>
                    <div className="name">{d.name}</div>
                    <div className="desc">{d.subtitle}</div>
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
          </div>
        );
      })}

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

  const [groups, setGroups] = useState<RegionGroup[]>(available);
  const [modes, setModes] = useState<QuizMode[]>(['find', 'name']);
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
            What structure do you want to study?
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
            {ALL_MODES.map((m) => (
              <button
                key={m.id}
                className="chip"
                aria-pressed={modes.includes(m.id)}
                onClick={() => toggle(modes, m.id, setModes)}
                title={m.blurb}
              >
                {m.label}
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
