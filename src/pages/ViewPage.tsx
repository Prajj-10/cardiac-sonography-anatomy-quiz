import { PenLine, Play } from 'lucide-react';
import type { AppContext } from '../App';
import type { Diagram } from '../types';
import { diagramById } from '../data';
import { FINDINGS } from '../data/echo/pathology';
import { linkTo, useQueryParam } from '../router';
import { learnPath, plateFor, practicePath, scansFor, viewForPlate, viewForScan, windowOf } from '../content';
import { CustomIcon } from '../icons';
import { PageHeader } from '../components/Shell';
import { Study } from '../components/Study';
import { NotFound } from './NotFound';

/** Where a diagram sits, for the eyebrow and the way back. */
function parentOf(d: Diagram): { eyebrow: string; back: { to: string; label: string } } {
  const w = windowOf(d.id);
  if (w) return { eyebrow: w.title, back: { to: `/learn/window/${w.id}`, label: w.short } };
  if (d.section === 'machine') return { eyebrow: d.machine ?? 'Console', back: { to: '/scanning', label: 'Scanning' } };
  if (d.section === 'finding') return { eyebrow: 'Abnormal finding', back: { to: '/learn/findings', label: 'Findings' } };
  if (d.section === 'scan') return { eyebrow: 'Real scan', back: { to: '/learn/scans', label: 'Real scans' } };
  return { eyebrow: 'Illustrated plate', back: { to: '/learn/plates', label: 'Plates' } };
}

/** The same view drawn three ways, offered as tabs: the echo view, the
 *  illustrated plate and the real scans. */
function relatedTabs(d: Diagram): { label: string; to: string; current: boolean }[] {
  // An abnormal finding pairs with the normal view it is drawn from.
  const finding = FINDINGS.find((f) => f.diagram.id === d.id);
  if (finding) {
    const normal = diagramById(finding.normalId);
    return [
      ...(normal ? [{ label: `Normal ${normal.name}`, to: learnPath(normal), current: false }] : []),
      { label: finding.name, to: learnPath(d), current: true },
    ];
  }
  const echo = d.echo ? d : d.section === 'scan' ? viewForScan(d.id) : viewForPlate(d.id);
  if (!echo) return [];
  const plate = plateFor(echo.id);
  const scans = scansFor(echo.id);
  if (!plate && scans.length === 0) return [];
  const tabs = [{ label: 'Echo view', to: learnPath(echo), current: d.id === echo.id }];
  if (plate) tabs.push({ label: 'Illustration', to: learnPath(plate), current: d.id === plate.id });
  if (scans.length) {
    const here = scans.find((s) => s.id === d.id);
    tabs.push({ label: `Real scans (${scans.length})`, to: learnPath(here ?? scans[0]), current: !!here });
  }
  return tabs;
}

export function ViewPage({ ctx, id }: { ctx: AppContext; id: string }) {
  void ctx;
  // A new `?s=` (from search, say) opens the view afresh with it selected.
  const selectParam = useQueryParam('s');
  const d = diagramById(id);
  if (!d) return <NotFound />;
  const { eyebrow, back } = parentOf(d);
  const tabs = relatedTabs(d);

  return (
    <div className="page wide">
      <PageHeader
        back={back}
        eyebrow={eyebrow}
        hue={windowOf(d.id)?.hue}
        icon={windowOf(d.id) && <CustomIcon name={windowOf(d.id)!.icon} size={32} />}
        title={d.name}
        lede={d.subtitle}
      />
      {tabs.length > 0 && (
        <nav className="tabs" aria-label="Other versions of this view">
          {tabs.map((t) => (
            <a key={t.label} className="tabitem" {...linkTo(t.to)} aria-current={t.current ? 'page' : undefined}>
              {t.label}
            </a>
          ))}
        </nav>
      )}
      <Study
        key={`${d.id}?${selectParam ?? ''}`}
        diagram={d}
        actions={
          <>
            <a className="btn btn-primary btn-block" {...linkTo(practicePath(d))}>
              <Play aria-hidden="true" />
              Practise this view
            </a>
            <a className="btn btn-secondary btn-block" {...linkTo(`/practice/label/${d.id}`)}>
              <PenLine aria-hidden="true" />
              Label the view
            </a>
          </>
        }
      />
    </div>
  );
}
