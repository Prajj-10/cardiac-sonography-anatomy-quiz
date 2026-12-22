import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type { RegionStats } from '../types';
import { recordAttempt, recordSession, statsFor } from '../storage';
import { priority, shuffle } from '../quiz';
import { windows, plates } from '../content';
import { Prompt, ResultsPanel, SessionBar, type MissedItem, type Outcome } from './session';
import { ReportLink } from './ReportProblem';

const STAT = 'test:abbreviation';
const PAIRS = 6;

interface Pair {
  abbr: string;
  name: string;
}

/** Every abbreviation used in the views, once each. */
function allPairs(): Pair[] {
  const seen = new Map<string, Pair>();
  for (const d of [...windows.flatMap((w) => w.diagrams), ...plates]) {
    for (const r of d.regions) if (r.abbr && !seen.has(r.abbr)) seen.set(r.abbr, { abbr: r.abbr, name: r.name });
  }
  return [...seen.values()];
}

function pickRound(stats: Record<string, RegionStats>): Pair[] {
  const now = Date.now();
  const ordered = [...allPairs()].sort(
    (a, b) => priority(statsFor(stats, STAT, a.abbr), now) - priority(statsFor(stats, STAT, b.abbr), now),
  );
  return shuffle(ordered.slice(0, PAIRS));
}

/** Match each abbreviation to the structure it stands for. Select one from
 *  each column; a pair matched on the first try counts as known. */
export function MatchPairs({
  stats,
  onStatsChange,
  onExit,
  exitLabel,
}: {
  stats: Record<string, RegionStats>;
  onStatsChange: (s: Record<string, RegionStats>) => void;
  onExit: () => void;
  exitLabel: string;
}) {
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState<{ correct: number; total: number; missed: MissedItem[] } | null>(null);
  if (finished) {
    return (
      <div className="page narrow">
        <ResultsPanel
          correct={finished.correct}
          total={finished.total}
          subtitle="Match abbreviations"
          missed={finished.missed}
          onAgain={() => {
            setFinished(null);
            setRound((r) => r + 1);
          }}
          againLabel="New round"
          onBack={onExit}
          backLabel={exitLabel}
        />
      </div>
    );
  }
  return (
    <Round
      key={round}
      stats={stats}
      onStatsChange={onStatsChange}
      onExit={onExit}
      onDone={(r) => {
        recordSession({ at: Date.now(), title: 'Match abbreviations', correct: r.correct, total: r.total });
        setFinished(r);
      }}
    />
  );
}

function Round({
  stats,
  onStatsChange,
  onExit,
  onDone,
}: {
  stats: Record<string, RegionStats>;
  onStatsChange: (s: Record<string, RegionStats>) => void;
  onExit: () => void;
  onDone: (r: { correct: number; total: number; missed: MissedItem[] }) => void;
}) {
  // Picked once per round; later stats changes must not reshuffle it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pairs = useMemo(() => pickRound(stats), []);
  const names = useMemo(() => shuffle(pairs.map((p) => p.name)), [pairs]);
  const [left, setLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [wrong, setWrong] = useState<{ abbr: string; name: string } | null>(null);

  const choose = (abbr: string | null, name: string | null) => {
    const a = abbr ?? left;
    if (!a || !name) {
      if (abbr) {
        setLeft(abbr);
        setWrong(null);
      }
      return;
    }
    const pair = pairs.find((p) => p.abbr === a)!;
    if (pair.name === name) {
      const clean = !missed.includes(a);
      onStatsChange(recordAttempt({ diagramId: STAT, regionId: a, mode: 'name', correct: clean, at: Date.now() }));
      const next = [...matched, a];
      setMatched(next);
      setLeft(null);
      setWrong(null);
      if (next.length === pairs.length) {
        const miss = pairs.filter((p) => missed.includes(p.abbr));
        onDone({
          correct: pairs.length - miss.length,
          total: pairs.length,
          missed: miss.map((p) => ({ key: p.abbr, name: `${p.abbr}: ${p.name}` })),
        });
      }
    } else {
      if (!missed.includes(a)) setMissed((m) => [...m, a]);
      setWrong({ abbr: a, name });
    }
  };

  const outcomes: Outcome[] = pairs.map((p) => (matched.includes(p.abbr) ? (missed.includes(p.abbr) ? 'no' : 'ok') : null));
  const matchedNames = pairs.filter((p) => matched.includes(p.abbr)).map((p) => p.name);

  return (
    <div className="session">
      <SessionBar outcomes={outcomes} current={-1} total={pairs.length} onEnd={onExit} counterLabel={`${matched.length} / ${pairs.length} matched`} />
      <div className="page narrow">
        <Prompt meta="Match abbreviations">
          {left ? (
            <>
              Choose the structure <b>{left}</b> stands for
            </>
          ) : (
            'Choose an abbreviation, then the structure it stands for'
          )}
        </Prompt>
        {wrong && (
          <div className="feedback no" role="status" aria-live="polite">
            <p>
              {wrong.abbr} does not stand for {wrong.name.toLowerCase()}.
            </p>
          </div>
        )}
        <div className="matchgrid">
          <div className="matchcol" role="group" aria-label="Abbreviations">
            {pairs.map((p) => {
              const done = matched.includes(p.abbr);
              return (
                <button
                  key={p.abbr}
                  className={`opt match${done ? ' done' : ''}`}
                  role="radio"
                  aria-checked={left === p.abbr}
                  disabled={done}
                  onClick={() => choose(p.abbr, null)}
                >
                  {done ? <Check aria-hidden="true" /> : <span className="box round" aria-hidden="true" />}
                  <span className="mono">{p.abbr}</span>
                </button>
              );
            })}
          </div>
          <div className="matchcol" role="group" aria-label="Structures">
            {names.map((n) => {
              const done = matchedNames.includes(n);
              return (
                <button
                  key={n}
                  className={`opt match${done ? ' done' : ''}`}
                  disabled={done || !left}
                  onClick={() => choose(null, n)}
                >
                  {done && <Check aria-hidden="true" />}
                  {n}
                </button>
              );
            })}
          </div>
        </div>
        <ReportLink
          block
          label="Report a problem with these pairs"
          context={() => ({
            where: 'Match abbreviations',
            question: pairs.map((p) => `${p.abbr} = ${p.name}`).join('; '),
            ref: 'match-pairs',
          })}
        />
      </div>
    </div>
  );
}
