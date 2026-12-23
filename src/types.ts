/** A single clickable thing on a diagram — an anatomical structure on an echo
 *  view, or a control on a machine console. Both are "find it, name it, know
 *  what it is for", so both are Regions. */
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
  /** What this control actually does, in one short line. Drives the
   *  "what does it do" mode, where four of these are offered and one is
   *  right — so it has to be specific enough that the other three are
   *  genuinely wrong, not just differently worded. */
  does?: string;
  /** A job to do, phrased the way it comes up mid-scan — "the near field is
   *  washed out and the apex is too dark". Function-mode asks this and expects
   *  the control to be clicked. Only regions that carry one can be asked it. */
  task?: string;
  /** The control on the other manufacturer's console that does this job,
   *  as `diagramId/regionId`. Drives cross-machine questions. */
  equivalent?: string;
}

export type RegionGroup =
  // Anatomy, used by the illustrated views and the real scans.
  | 'chamber'
  | 'valve'
  | 'vessel'
  | 'septum'
  | 'wall'
  | 'apparatus'
  | 'neighbour'
  | 'window'
  // Machine consoles. Grouped by what you are trying to achieve rather than
  // by where the control sits, so filtering to "Gain & TGC" gathers the same
  // job across both manufacturers.
  | 'mode'
  | 'gain'
  | 'measure'
  | 'capture'
  | 'exam'
  | 'transducer'
  | 'screen'
  | 'navigate';

export const GROUP_LABELS: Record<RegionGroup, string> = {
  chamber: 'Chambers',
  valve: 'Valves',
  vessel: 'Great vessels',
  septum: 'Septa',
  wall: 'Walls & myocardium',
  apparatus: 'Subvalvular apparatus',
  neighbour: 'Surrounding structures',
  window: 'Acoustic windows',
  mode: 'Imaging modes',
  gain: 'Gain & TGC',
  measure: 'Measure & annotate',
  capture: 'Capture & storage',
  exam: 'Patient & exam',
  transducer: 'Transducers & ports',
  screen: 'Screen regions',
  navigate: 'Navigation & system',
};

/** A decorative shape that is drawn but never quizzed. */
export interface Decoration {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

/** Lettering that belongs to the artwork rather than to a region — the legend
 *  printed on a key cap, the manufacturer's name on a bezel. Region name labels
 *  are a separate thing, placed by DiagramView when a structure is called out. */
export interface ArtLabel {
  x: number;
  y: number;
  text: string;
  /** In viewBox units, like everything else. Defaults to the diagram's labelSize. */
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  fill?: string;
  weight?: number;
  /** Letter-spacing in viewBox units, for the wide-tracked legends on key caps. */
  tracking?: number;
}

/** How a view is obtained, as a worksheet records it. */
export interface EchoMeta {
  /** Acoustic window — where on the chest the probe sits. */
  window: string;
  /** Where exactly, and with the patient how. */
  position: string;
  /** Where the transducer's orientation marker points. */
  marker: string;
  /** How to get here from a neighbouring view, when that is the usual route. */
  howTo?: string;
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
  section?: 'illustrated' | 'scan' | 'machine' | 'finding';
  /** Which console this belongs to, for the machine views. Groups the home
   *  screen and scopes the cross-machine questions to two different makes. */
  machine?: string;
  /** Lettering drawn as part of the artwork — key legends, screen text. */
  artLabels?: ArtLabel[];
  /** For echo views: the window, probe position and marker. */
  echo?: EchoMeta;
  /** Clip the artwork and regions to this outline — the sector of an echo
   *  view, so anatomy that runs off the edge of the fan is cut there the way
   *  it is on the machine. Overlay and lettering are not clipped. */
  clip?: string;
  /** Drawn beneath the regions. */
  underlay?: Decoration[];
  /** Drawn above the regions (outlines, tick marks, sector mask). */
  overlay?: Decoration[];
  regions: Region[];
}

export type QuizMode =
  /** Name is given, click the thing. */
  | 'find'
  /** Thing is highlighted, pick the name from four. */
  | 'name'
  /** A job is described, click the control that does it. Machine views only. */
  | 'function'
  /** A control is highlighted, pick the control on the other make that does
   *  the same job. Machine views only. */
  | 'cross'
  /** A control is highlighted, pick what it does from four. Needs `does`. */
  | 'does';

export interface Attempt {
  diagramId: string;
  regionId: string;
  mode: QuizMode;
  correct: boolean;
  at: number;
}

/** One move in a procedure: show this diagram, expect this control. */
export interface WorkflowStep {
  diagramId: string;
  regionId: string;
  /** The goal, phrased as the situation you are actually in. */
  prompt: string;
  /** What just happened, shown once the right control is pressed. */
  result: string;
  /** True when the step is how a department chooses to work rather than how
   *  the machine behaves. Flagged in the drill, because these do not transfer
   *  between sites and should be checked against local protocol. */
  convention?: boolean;
}

/** A procedure drilled in order on the consoles themselves. */
export interface Workflow {
  id: string;
  name: string;
  subtitle: string;
  machine: string;
  intro: string;
  steps: WorkflowStep[];
}

export interface WorkflowStats {
  /** Completed runs. */
  runs: number;
  /** Fewest wrong presses in any completed run; a clean run is 0. */
  bestMisses: number;
  lastRun: number;
}

export interface RegionStats {
  seen: number;
  correct: number;
  /** Consecutive correct answers; drives how often it comes back. */
  streak: number;
  lastSeen: number;
}
