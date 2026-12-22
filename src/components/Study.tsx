import { useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { Diagram, Region } from '../types';
import { GROUP_LABELS } from '../types';
import { DiagramView, type RegionState } from './DiagramView';
import { ReportLink } from './ReportProblem';
import { Credit } from './Credit';
import { EchoCard } from './EchoCard';

/** Study a diagram: select any structure on the image, or from the list
 *  beside it, to see its name and why it matters. The list is also the
 *  keyboard and screen-reader route to every structure. */
export function Study({ diagram, actions }: { diagram: Diagram; actions?: ReactNode }) {
  // `?s=<region id>` opens the view with that structure selected, which is
  // how Weak spots links to the thing to study.
  const [selected, setSelected] = useState<Region | null>(() => {
    const id = new URLSearchParams(window.location.search).get('s');
    return diagram.regions.find((r) => r.id === id) ?? null;
  });
  const [showAll, setShowAll] = useState(false);

  const states: Record<string, RegionState> = {};
  if (selected && !showAll) {
    for (const r of diagram.regions) states[r.id] = r.id === selected.id ? 'target' : 'muted';
  }
  const labelled = showAll ? diagram.regions.map((r) => r.id) : selected ? [selected.id] : [];

  return (
    <div className="split">
      <div className="split-main">
        <div className={`stage${diagram.echo || diagram.image ? ' scan' : ''}`}>
          <DiagramView
            diagram={diagram}
            states={states}
            labelled={labelled}
            labelSpace
            zoomable
            interactive
            onPick={(id) => setSelected(diagram.regions.find((r) => r.id === id) ?? null)}
          />
        </div>
        <Credit diagram={diagram} />
      </div>

      <aside className="split-side">
        {actions && <div className="stack">{actions}</div>}

        <div className="card" aria-live="polite">
          {selected ? (
            <>
              <div className="eyebrow">
                {GROUP_LABELS[selected.group]}
                {selected.abbr ? ` · ${selected.abbr}` : ''}
              </div>
              <h2 className="heading">{selected.name}</h2>
              {selected.note && <p className="muted">{selected.note}</p>}
            </>
          ) : (
            <>
              <h2 className="heading">About this view</h2>
              {diagram.echo && <EchoCard echo={diagram.echo} />}
              <p className="muted">{diagram.orientation}</p>
              <p className="faint small">Select any structure on the image or in the list below.</p>
            </>
          )}
        </div>

        <button className="opt" role="checkbox" aria-checked={showAll} onClick={() => setShowAll((v) => !v)}>
          <span className="box" aria-hidden="true">
            <Check />
          </span>
          Show all labels
        </button>

        <div className="card structures">
          <div className="eyebrow">Structures ({diagram.regions.length})</div>
          <ul>
            {diagram.regions.map((r) => (
              <li key={r.id}>
                <button
                  className="structbtn"
                  aria-pressed={selected?.id === r.id}
                  onClick={() => setSelected(selected?.id === r.id ? null : r)}
                >
                  {r.name}
                  {r.abbr && <span className="faint"> {r.abbr}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <ReportLink
          block
          label={selected ? `Report a problem with ${selected.abbr ?? 'this structure'}` : 'Report a problem with this view'}
          context={{
            where: `Learn · ${diagram.name}`,
            question: selected ? `Structure: ${selected.name}` : undefined,
            ref: `learn:${diagram.id}${selected ? `/${selected.id}` : ''}`,
          }}
        />
      </aside>
    </div>
  );
}
