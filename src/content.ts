import type { Diagram, Region, RegionGroup } from './types';
import { GROUP_LABELS } from './types';
import { diagramById, echoWindows, illustrated, machines, scans } from './data';
import type { CSSProperties } from 'react';
import type { CustomIconName } from './icons';

/** Identity colours. The interface is monochrome; these give each window,
 *  topic, test and console a colour of its own, so cards, icons and progress
 *  are told apart at a glance. They are kept clear of the answer colours
 *  (amber, green, red, sky blue, orange), which only ever mean an answer. */
export type Hue = 'indigo' | 'violet' | 'orchid' | 'teal' | 'slate' | 'grey';

/** Scope an element to an identity colour: its icon well, ring and bars
 *  inside pick it up through `--id`. */
export const hueStyle = (hue?: Hue): CSSProperties | undefined =>
  hue ? ({ '--id': `var(--id-${hue})` } as CSSProperties) : undefined;

/** The content map. Every page in Learn and Practice is built from these
 *  tags rather than hand-listed, so a new view, plate or scan shows up in the
 *  right place by being added to its data file. */

export interface EchoWindow {
  id: string;
  title: string;
  short: string;
  blurb: string;
  icon: CustomIconName;
  hue: Hue;
  diagrams: Diagram[];
}

const WINDOW_HUES: Record<string, Hue> = { parasternal: 'indigo', apical: 'violet', subcostal: 'teal', suprasternal: 'slate' };

const WINDOW_ICONS: Record<string, CustomIconName> = {
  parasternal: 'window-parasternal',
  apical: 'window-apical',
  subcostal: 'window-subcostal',
  suprasternal: 'window-suprasternal',
};

export const windows: EchoWindow[] = echoWindows.map((w) => {
  const id = w.id.replace(/^echo-/, '');
  return {
    id,
    title: w.title,
    short: w.title.replace(/ window$/, ''),
    blurb: w.blurb,
    icon: WINDOW_ICONS[id] ?? 'heart',
    hue: WINDOW_HUES[id] ?? 'grey',
    diagrams: w.diagrams,
  };
});

export const windowById = (id: string) => windows.find((w) => w.id === id);

/** Which window an echo view belongs to, for the eyebrow on its page. */
export function windowOf(diagramId: string): EchoWindow | undefined {
  return windows.find((w) => w.diagrams.some((d) => d.id === diagramId));
}

export const plates = illustrated;
export { scans, machines };

/** The echo view an illustrated plate or a real scan shows, so a view page
 *  can offer them side by side: Echo · Illustration · Real scans. */
const PLATE_FOR_VIEW: Record<string, string> = {
  'echo-plax': 'plax',
  'echo-a4c': 'four-chamber',
  'echo-psax-aortic': 'psax-aortic',
};

export function plateFor(viewId: string): Diagram | undefined {
  const id = PLATE_FOR_VIEW[viewId];
  return id ? diagramById(id) : undefined;
}

export function viewForPlate(plateId: string): Diagram | undefined {
  const entry = Object.entries(PLATE_FOR_VIEW).find(([, p]) => p === plateId);
  return entry ? diagramById(entry[0]) : undefined;
}

export function scansFor(viewId: string): Diagram[] {
  if (viewId === 'echo-a4c') return scans.filter((s) => s.id.endsWith('-4ch'));
  if (viewId === 'echo-a2c') return scans.filter((s) => s.id.endsWith('-2ch'));
  return [];
}

export function viewForScan(scanId: string): Diagram | undefined {
  if (scanId.endsWith('-4ch')) return diagramById('echo-a4c');
  if (scanId.endsWith('-2ch')) return diagramById('echo-a2c');
  return undefined;
}

const MACHINE_HUES: Hue[] = ['slate', 'teal', 'violet', 'indigo'];

/** Consoles, one group per machine, in the order the data declares them. */
export function consoles(): { machine: string; hue: Hue; diagrams: Diagram[] }[] {
  const out: { machine: string; hue: Hue; diagrams: Diagram[] }[] = [];
  for (const d of machines) {
    const key = d.machine ?? 'Consoles';
    let group = out.find((g) => g.machine === key);
    if (!group) out.push((group = { machine: key, hue: MACHINE_HUES[out.length % MACHINE_HUES.length], diagrams: [] }));
    group.diagrams.push(d);
  }
  return out;
}

// ------------------------------------------------------------------ topics

/** The anatomy topics, each a region group studied across every view. */
/** Machine colour for a procedure, matching its console group. */
export const machineHue = (machine?: string): Hue =>
  consoles().find((g) => g.machine === machine)?.hue ?? 'grey';

// Valves and the subvalvular apparatus share violet: they are one apparatus.
// Surrounding structures are grey: not the heart itself.
export const TOPICS: { id: RegionGroup; icon: CustomIconName; hue: Hue }[] = [
  { id: 'chamber', icon: 'chamber', hue: 'indigo' },
  { id: 'valve', icon: 'valve', hue: 'violet' },
  { id: 'vessel', icon: 'vessel', hue: 'teal' },
  { id: 'wall', icon: 'coronary', hue: 'orchid' },
  { id: 'septum', icon: 'plane-four-chamber', hue: 'slate' },
  { id: 'apparatus', icon: 'valve', hue: 'violet' },
  { id: 'neighbour', icon: 'heart', hue: 'grey' },
];

export const topicHue = (id: string): Hue => TOPICS.find((t) => t.id === id)?.hue ?? 'grey';

export const topicLabel = (id: RegionGroup) => GROUP_LABELS[id];

/** Diagrams a topic draws on: the drawn echo views and the plates. Scans
 *  carry the same three structures each and consoles are not anatomy. */
const anatomyDiagrams = (): Diagram[] => [...windows.flatMap((w) => w.diagrams), ...plates];

export interface Structure {
  /** Normalised name, used as the key. */
  key: string;
  name: string;
  abbr?: string;
  note: string;
  /** Every diagram it appears in, with its region id there. */
  seenIn: { diagram: Diagram; region: Region }[];
}

const norm = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** One entry per structure in a topic, however many views show it. */
export function structuresIn(topic: RegionGroup): Structure[] {
  const byKey = new Map<string, Structure>();
  for (const diagram of anatomyDiagrams()) {
    for (const region of diagram.regions) {
      if (region.group !== topic) continue;
      const key = norm(region.name);
      let s = byKey.get(key);
      if (!s) byKey.set(key, (s = { key, name: region.name, abbr: region.abbr, note: region.note, seenIn: [] }));
      if (!s.note && region.note) s.note = region.note;
      if (!s.abbr && region.abbr) s.abbr = region.abbr;
      s.seenIn.push({ diagram, region });
    }
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Every region of a topic, across views, as diagram/region pairs. */
export function topicUnits(topic: RegionGroup): { diagram: Diagram; region: Region }[] {
  return structuresIn(topic).flatMap((s) => s.seenIn);
}

/** Where else a structure is seen, by name, for "Seen in" on feedback. */
export function seenInFor(name: string, exceptDiagramId?: string): Diagram[] {
  const key = norm(name);
  return anatomyDiagrams().filter(
    (d) => d.id !== exceptDiagramId && d.regions.some((r) => norm(r.name) === key),
  );
}

/** The Learn route for any diagram. */
export function learnPath(d: Diagram): string {
  return `/learn/view/${d.id}`;
}

/** The practice route for any diagram: consoles live under Scanning. */
export function practicePath(d: Diagram): string {
  return d.section === 'machine' ? `/scanning/console/${d.id}` : `/practice/view/${d.id}`;
}
