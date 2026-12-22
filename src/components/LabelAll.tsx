import { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import type { Diagram, RegionStats } from '../types';
import { recordAttempt, recordSession } from '../storage';
import { shuffle } from '../quiz';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';
import { ReportLink } from './ReportProblem';
import { Prompt, ResultsPanel, SessionBar, type MissedItem, type Outcome } from './session';

/** Place every label on a view, in any order. A label placed first time
 *  counts as known; one that took a wrong placement, or had to be shown,
 *  goes into review. */
export function LabelAll({
  diagram,
  onStatsChange,
  onExit,
  exitLabel,
}: {
  diagram: Diagram;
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
          subtitle={`Label the view · ${diagram.name}`}
          missed={finished.missed}
          onAgain={() => {
            setFinished(null);
            setRound((r) => r + 1);
          }}
          againLabel="Label it again"
          onBack={onExit}
          backLabel={exitLabel}
        />
      </div>
    );
  }
  return (
    <Board
      key={round}
      diagram={diagram}
      onStatsChange={onStatsChange}
      onExit={onExit}
      onDone={(r) => {
        recordSession({ at: Date.now(), title: `Label the view · ${diagram.name}`, correct: r.correct, total: r.total });
        setFinished(r);
      }}
    />
  );
}

function Board({
  diagram,
  onStatsChange,
  onExit,
  onDone,
}: {
  diagram: Diagram;
  onStatsChange: (s: Record<string, RegionStats>) => void;
  onExit: () => void;
  onDone: (r: { correct: number; total: number; missed: MissedItem[] }) => void;
}) {
  const order = useMemo(() => shuffle(diagram.regions), [diagram]);
  const [placed, setPlaced] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<string[]>([]);
  const [wrong, setWrong] = useState<{ id: string; tapped: string } | null>(null);

  const total = order.length;
  const outcomes: Outcome[] = order.map((r) =>
    placed.includes(r.id) ? (misses[r.id] || revealed.includes(r.id) ? 'no' : 'ok') : null,
  );

  const place = (id: string) => {
    if (placed.includes(id)) {
      // Tapping something already labelled just shows its name again.
      return;
    }
    if (!selected) return;
    if (id === selected) {
      const clean = !misses[id] && !revealed.includes(id);
      onStatsChange(recordAttempt({ diagramId: diagram.id, regionId: id, mode: 'find', correct: clean, at: Date.now() }));
      const next = [...placed, id];
      setPlaced(next);
      setSelected(null);
      setWrong(null);
      if (next.length === total) {
        const missed = order.filter((r) => misses[r.id] || revealed.includes(r.id));
        onDone({
          correct: total - missed.length,
          total,
          missed: missed.map((r) => ({ key: r.id, name: r.name, detail: revealed.includes(r.id) ? 'shown' : `${misses[r.id]} wrong placement${misses[r.id] === 1 ? '' : 's'}` })),
        });
      }
      return;
    }
    setMisses((m) => ({ ...m, [selected]: (m[selected] ?? 0) + 1 }));
    setWrong({ id: selected, tapped: id });
  };

  const states: Record<string, RegionState> = {};
  for (const id of placed) states[id] = misses[id] || revealed.includes(id) ? 'target' : 'correct';
  if (wrong) states[wrong.tapped] = 'wrong';
  if (selected && revealed.includes(selected)) states[selected] = 'target';

  const selectedName = order.find((r) => r.id === selected)?.name;
  const tappedName = wrong ? diagram.regions.find((r) => r.id === wrong.tapped)?.name : undefined;

  return (
    <div className="session">
      <SessionBar
        outcomes={outcomes}
        current={-1}
        total={total}
        onEnd={onExit}
        counterLabel={`${placed.length} / ${total} placed`}
      />
      <div className="session-body">
        <div className="session-stage">
          <div className={`stage${diagram.echo || diagram.image ? ' scan' : ''}`}>
            <DiagramView
              diagram={diagram}
              states={states}
              labelled={placed}
              labelSpace
              zoomable
              hideArtLabels
              interactive
              onPick={place}
            />
          </div>
          <Credit diagram={diagram} />
        </div>
        <div className="session-panel">
          <Prompt meta={`Label the view · ${diagram.name}`}>
            {selectedName ? (
              <>
                Select <b>{selectedName}</b> on the image
              </>
            ) : (
              'Choose a label, then select its structure on the image'
            )}
          </Prompt>

          {wrong && tappedName && (
            <div className="feedback no" role="status" aria-live="polite">
              <p>
                That is the {tappedName.toLowerCase()} (in red), not the {selectedName?.toLowerCase()}.
              </p>
            </div>
          )}

          <div className="labelbank" role="group" aria-label="Labels to place">
            {order.map((r) => {
              const done = placed.includes(r.id);
              return (
                <button
                  key={r.id}
                  className="opt"
                  role="radio"
                  aria-checked={selected === r.id}
                  disabled={done}
                  onClick={() => {
                    setSelected(r.id);
                    setWrong(null);
                  }}
                >
                  <span className="box round" aria-hidden="true" />
                  {r.name}
                </button>
              );
            })}
          </div>

          {selected && (
            <button
              className="btn btn-secondary btn-block"
              disabled={revealed.includes(selected)}
              onClick={() => setRevealed((v) => [...v, selected])}
            >
              <Eye aria-hidden="true" />
              {revealed.includes(selected) ? 'Shown in amber. Select it to place it.' : 'Show where it is'}
            </button>
          )}
          <ReportLink
            block
            label="Report a problem with this view"
            context={() => ({
              where: `Label the view · ${diagram.name}`,
              question: selectedName ? `Placing: ${selectedName}` : undefined,
              ref: `label-all:${diagram.id}${selected ? `/${selected}` : ''}`,
            })}
          />
        </div>
      </div>
    </div>
  );
}
