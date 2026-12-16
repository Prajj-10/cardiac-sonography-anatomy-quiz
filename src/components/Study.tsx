import { useState } from 'react';
import type { Diagram, Region } from '../types';
import { GROUP_LABELS } from '../types';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';
import { EchoCard } from './EchoCard';

export function Study({ diagram }: { diagram: Diagram }) {
  const [selected, setSelected] = useState<Region | null>(null);
  const [showAll, setShowAll] = useState(false);

  const states: Record<string, RegionState> = {};
  if (selected && !showAll) {
    for (const r of diagram.regions) states[r.id] = r.id === selected.id ? 'target' : 'muted';
  }

  const labelled = showAll
    ? diagram.regions.map((r) => r.id)
    : selected
      ? [selected.id]
      : [];

  return (
    <div className="quiz">
      <div className="stage">
        <DiagramView
          diagram={diagram}
          states={states}
          labelled={labelled}
          labelSpace
          zoomable
          interactive
          onPick={(id) => setSelected(diagram.regions.find((r) => r.id === id) ?? null)}
        />
        <Credit diagram={diagram} />
      </div>

      <div className="side">
        <button className="iconbtn" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Hide all labels' : 'Label everything'}
        </button>

        <div className="panel">
          {selected ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 650, marginBottom: 2 }}>{selected.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', marginBottom: 10 }}>
                {GROUP_LABELS[selected.group]}
                {selected.abbr ? ` · ${selected.abbr}` : ''}
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-dim)' }}>
                {selected.note}
              </div>
            </>
          ) : (
            <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-dim)' }}>
              {diagram.echo && <EchoCard echo={diagram.echo} />}
              {diagram.orientation}
              <div style={{ marginTop: 12, color: 'var(--text-faint)' }}>
                Tap any structure to name it and read why it matters.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
