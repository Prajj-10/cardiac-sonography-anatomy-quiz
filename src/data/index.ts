import type { Diagram } from '../types';
import { chestSection } from './chestSection';
import { fourChamber } from './fourChamber';
import { plax } from './plax';
import { psaxAortic } from './psaxAortic';
import { machines } from './machines';
import { parasternalViews } from './echo/parasternal';
import { apicalViews } from './echo/apical';
import { subcostalViews } from './echo/subcostal';
import { findingViews } from './echo/pathology';
import { suprasternalViews } from './echo/suprasternal';

export const illustrated: Diagram[] = [chestSection, fourChamber, plax, psaxAortic];

// Views imported from the CAMUS dataset register themselves by being present.
// The folder is empty until you run scripts/import-camus.cjs, and an empty
// glob is not an error, so nothing here needs to change either way.
const scanModules = import.meta.glob('./scans/scan-*.ts', { eager: true }) as Record<
  string,
  Record<string, unknown>
>;

export const scans: Diagram[] = Object.keys(scanModules)
  .sort()
  .flatMap((file) => Object.values(scanModules[file]))
  .filter((value): value is Diagram =>
    !!value && typeof value === 'object' && 'regions' in value && 'viewBox' in value,
  );

/** Standard views by acoustic window, each drawn as a schematic echo with
 *  its window, transducer marker and screen orientation. */
export const echoWindows: { id: string; title: string; blurb: string; diagrams: Diagram[] }[] = [
  {
    id: 'echo-parasternal',
    title: 'Parasternal window',
    blurb: 'Long axis, the two RV views, and short axis from the great vessels down to the apex.',
    diagrams: parasternalViews,
  },
  {
    id: 'echo-apical',
    title: 'Apical window',
    blurb: 'Four, five, three and two chamber, the apical long axis, and the RV-focused and coronary sinus views.',
    diagrams: apicalViews,
  },
  {
    id: 'echo-subcostal',
    title: 'Subcostal window',
    blurb: 'Through the liver: four chamber, IVC, abdominal aorta, and short axis at the aortic and mitral valves.',
    diagrams: subcostalViews,
  },
  {
    id: 'echo-suprasternal',
    title: 'Suprasternal window',
    blurb: 'From the notch: the aortic arch in its length and cut across, with the pulmonary veins below.',
    diagrams: suprasternalViews,
  },
];

export const diagrams: Diagram[] = [
  ...illustrated,
  ...echoWindows.flatMap((w) => w.diagrams),
  ...findingViews,
  ...scans,
  ...machines,
];

export { machines };

export function diagramById(id: string): Diagram | undefined {
  return diagrams.find((d) => d.id === id);
}

/** One band of the home screen. */
export interface HomeSection {
  id: string;
  title: string;
  blurb?: string;
  diagrams: Diagram[];
  /** Starts folded away. The imported scans are dozens of near-identical
   *  cards, and left open they bury everything else on the page. */
  startClosed?: boolean;
  /** Smaller cards, no subtitle — for a long list whose entries differ only
   *  by which patient they came from. */
  dense?: boolean;
  /** 'tail' sections render below the procedures band rather than above it,
   *  which is how the imported scans stay at the very bottom of the page. */
  placement?: 'main' | 'tail';
}

/** Machine views, split into one section per console, in the order the
 *  machines array declares them. */
function byMachine(): HomeSection[] {
  const order: string[] = [];
  const grouped = new Map<string, Diagram[]>();
  for (const diagram of machines) {
    const key = diagram.machine ?? 'Machines';
    if (!grouped.has(key)) {
      grouped.set(key, []);
      order.push(key);
    }
    grouped.get(key)!.push(diagram);
  }
  return order.map((name) => ({
    id: `machine-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: name,
    blurb: 'Console, screens and the controls you drive them with.',
    diagrams: grouped.get(name)!,
  }));
}

/** The home screen, top to bottom. Anatomy first because that is what most
 *  sessions are for, then a section per machine, and the imported scans last
 *  and folded away — there can be a hundred of them and they are the least
 *  likely thing to be looking for. */
const allSections: HomeSection[] = [
  {
    id: 'anatomy',
    title: 'Echo anatomy',
    blurb: 'Illustrated views — the layout, before speckle and dropout get in the way.',
    diagrams: illustrated,
  },
  ...echoWindows,
  ...byMachine(),
  {
    id: 'scans',
    title: 'Real scans',
    blurb:
      'Real echocardiograms with a clinical expert’s own segmentation as the answer key. Same three structures on every one, on a different heart each time.',
    diagrams: scans,
    startClosed: true,
    dense: true,
    placement: 'tail',
  },
];

/** Empty sections are dropped — the scan folder is empty until the importer
 *  has been run, and an empty band with a zero count is just noise. */
export const homeSections: HomeSection[] = allSections.filter((s) => s.diagrams.length > 0);
