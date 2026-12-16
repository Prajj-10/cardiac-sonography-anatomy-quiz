import type { Decoration, Diagram, EchoMeta, Region, RegionGroup } from '../../types';
import { VIEWBOX, furniture, sectorPath, type Orientation } from './geom';

/** How a structure is painted. Fixed colours rather than theme tokens: an
 *  echo image is dark in a light room too, and the scan views already look
 *  this way. */
export type Tone = 'blood' | 'muscle' | 'bright' | 'valve' | 'liver' | 'vessel' | 'rim' | 'none';

const TONES: Record<Exclude<Tone, 'none'>, string> = {
  blood: '#050608',
  liver: '#484b50',
  vessel: '#050608',
  rim: '#a3a5a2',
  muscle: '#80858b',
  bright: '#c9cac4',
  valve: '#e4e3da',
};

/** Painting order: what sits underneath first. */
const LAYER: Record<Tone, number> = { liver: 0, rim: 0.5, blood: 1, vessel: 1, none: 2, muscle: 3, bright: 4, valve: 5 };

export interface Part {
  id: string;
  name: string;
  abbr?: string;
  group: RegionGroup;
  d: string;
  tone: Tone;
  note: string;
  confusableWith?: string[];
  /** Drawn, never asked about — a vessel wall, an unlabelled outline. */
  quiz?: false;
}

/** A wall or outline that is part of the picture but not a question. */
export function art(d: string, tone: Tone): Part {
  return { id: '', name: '', group: 'wall', d, tone, note: '', quiz: false };
}

export interface ViewSpec {
  id: string;
  name: string;
  subtitle: string;
  orientation: string;
  orient: Orientation;
  echo: EchoMeta;
}

export function echoView(spec: ViewSpec, parts: Part[]): Diagram {
  const furn = furniture(spec.orient);

  const layered = parts
    .map((p, i) => ({ p, i }))
    .sort((a, b) => LAYER[a.p.tone] - LAYER[b.p.tone] || a.i - b.i)
    .map(({ p }) => p);

  const sector = sectorPath();
  const picture: Decoration[] = [
    { d: sector, fill: '#0c0e11' },
    ...layered
      .filter((p) => p.tone !== 'none')
      .map((p) => ({ d: p.d, fill: TONES[p.tone as Exclude<Tone, 'none'>] })),
  ];

  // Hit regions in the same painting order, so a valve drawn over a chamber
  // is also the thing a tap on it lands on.
  const regions: Region[] = layered
    .filter((p) => p.quiz !== false)
    .map((p) => ({
      id: p.id,
      name: p.name,
      abbr: p.abbr,
      group: p.group,
      d: p.d,
      note: p.note,
      confusableWith: p.confusableWith,
    }));

  const ids = new Set<string>();
  for (const r of regions) {
    if (ids.has(r.id)) throw new Error(`${spec.id}: region id ${r.id} used twice`);
    ids.add(r.id);
  }

  return {
    id: spec.id,
    name: spec.name,
    subtitle: spec.subtitle,
    orientation: spec.orientation,
    viewBox: VIEWBOX,
    labelSize: 15,
    section: 'illustrated',
    echo: spec.echo,
    art: picture,
    // The sector edge and the furniture sit outside the clip, so the outline
    // stays crisp over anything cut off at the edge of the fan.
    overlay: [{ d: sector, fill: 'none', stroke: '#3a3f47', strokeWidth: 1.4 }, ...furn.art],
    clip: sector,
    artLabels: furn.labels,
    regions,
  };
}
