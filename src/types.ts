/** A single clickable anatomical structure on a diagram. */
export interface Region {
  /** Stable id, unique within its diagram. */
  id: string;
  /** Canonical name shown in prompts and answers. */
  name: string;
  /** Abbreviation a sonographer would actually write on a worksheet. */
  abbr?: string;
  /** SVG path data for the clickable/highlightable shape. */
  d: string;
  /** Where the name should be drawn, in viewBox units. Omit to place it at the
   *  centre of the shape, which is what most regions want. */
  label?: [number, number];
  /** Grouping used for filtering a quiz down to one system. */
  group: RegionGroup;
  /** One or two sentences of why it matters for cardiac sonography. */
  note: string;
  /** Structures that are easy to confuse with this one, by region id.
   *  Used to build genuinely hard multiple-choice distractors. */
  confusableWith?: string[];
}

export type RegionGroup =
  | 'chamber'
  | 'valve'
  | 'vessel'
  | 'septum'
  | 'wall'
  | 'apparatus'
  | 'neighbour'
  | 'window';

export const GROUP_LABELS: Record<RegionGroup, string> = {
  chamber: 'Chambers',
  valve: 'Valves',
  vessel: 'Great vessels',
  septum: 'Septa',
  wall: 'Walls & myocardium',
  apparatus: 'Subvalvular apparatus',
  neighbour: 'Surrounding structures',
  window: 'Acoustic windows',
};

/** A decorative shape that is drawn but never quizzed. */
export interface Decoration {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface Diagram {
  id: string;
  /** Short name for the diagram picker. */
  name: string;
  /** What the view is, in one line. */
  subtitle: string;
  /** Longer orientation help shown in study mode. */
  orientation: string;
  viewBox: string;
  /** Label type size in viewBox units. Diagrams differ hugely in scale, so
   *  this keeps text looking the same size whatever the coordinate space. */
  labelSize?: number;
  /** Source illustration, drawn beneath everything. When a diagram has art,
   *  its regions become invisible hit targets that only show up as a colour
   *  wash once they are highlighted — the artwork stays the thing you look at. */
  art?: Decoration[];
  /** Credit line for the artwork, shown under the diagram and in the README. */
  attribution?: { text: string; href: string; license: string };
  /** Background scan, for views built on a real image rather than a drawing.
   *  Coordinates are in viewBox units, so regions are authored over the pixels. */
  image?: { href: string; x: number; y: number; width: number; height: number };
  /** Home-screen grouping. Defaults to the illustrated set. */
  section?: 'illustrated' | 'scan';
  /** Drawn beneath the regions. */
  underlay?: Decoration[];
  /** Drawn above the regions (outlines, tick marks, sector mask). */
  overlay?: Decoration[];
  regions: Region[];
}

export type QuizMode = 'find' | 'name';

export interface Attempt {
  diagramId: string;
  regionId: string;
  mode: QuizMode;
  correct: boolean;
  at: number;
}

export interface RegionStats {
  seen: number;
  correct: number;
  /** Consecutive correct answers; drives how often it comes back. */
  streak: number;
  lastSeen: number;
}
