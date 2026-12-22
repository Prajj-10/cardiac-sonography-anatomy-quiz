import { HEART_PARTS, MYO_SEGMENTS, type HeartGroup } from './heart3d';

/** What the 3D heart can be quizzed on.
 *
 *  A tap on the model lands on a *key*: a part id from the model, or
 *  `seg:<id>` for one segment of the ventricular myocardium, which is a single
 *  mesh. Questions are written against keys, so an answer can accept more than
 *  one — "the right atrium" is right whether she taps its wall from outside or
 *  its blood pool from inside.
 */

export type HeartMode = 'find' | 'name' | 'slice' | 'territory';

export const MODE_LABELS: Record<HeartMode, string> = {
  find: 'Find it',
  name: 'Name it',
  slice: 'Echo plane',
  territory: 'Blood supply',
};

export const MODE_HINTS: Record<HeartMode, string> = {
  find: 'Find it: a structure is named; select it on the heart.',
  name: 'Name it: a structure is highlighted; choose its name.',
  slice: 'Echo plane: the heart is cut along an echo plane; choose the view.',
  territory: 'Blood supply: a wall segment is highlighted; choose the artery that supplies it.',
};

export type Topic = 'chambers' | 'valves' | 'vessels' | 'coronary';

export const TOPIC_LABELS: Record<Topic, string> = {
  chambers: 'Chambers & walls',
  valves: 'Valves & papillary muscles',
  vessels: 'Great vessels',
  coronary: 'Coronary arteries & veins',
};

export const segKey = (id: string) => `seg:${id}`;

export interface HeartItem {
  /** Progress is stored under this. */
  id: string;
  name: string;
  note: string;
  topic: Topic;
  /** Keys a tap may land on and count as right. */
  accept: string[];
  /** Keys lit up when this is the thing being shown. */
  show: string[];
  /** Distractors come from the same family first: the other mitral leaflet
   *  before a coronary artery. */
  family: string;
  /** Hidden by the walls, so they go see-through when it is shown. */
  internal?: boolean;
  /** Whole valves are asked as Find it only — highlighted, they would be a
   *  fair answer to their own leaflets' names. */
  nameable: boolean;
}

const LV_SEGS = ['lv-anterior', 'lv-anterolateral', 'lv-inferolateral', 'lv-inferior', 'lv-apex'];
const RV_SEGS = ['rv-anterior', 'rv-inferior', 'rvot', 'rv-lateral'];

function partName(id: string) {
  const p = HEART_PARTS[id];
  return p.abbr ? `${p.name} (${p.abbr})` : p.name;
}

const TOPIC_OF: Record<HeartGroup, Topic> = {
  chamber: 'chambers',
  wall: 'chambers',
  valve: 'valves',
  apparatus: 'valves',
  artery: 'vessels',
  vein: 'vessels',
  fibrous: 'vessels',
  coronary: 'coronary',
  'cardiac-vein': 'coronary',
};

function familyOf(id: string, group: HeartGroup) {
  if (group === 'valve') return `valve-${id.slice(0, 2)}`;
  if (group === 'apparatus') return id.startsWith('lv-') ? 'pap-lv' : 'pap-rv';
  if (group === 'fibrous') return 'artery';
  return group;
}

function chamber(cavity: string, wall: string[]): HeartItem {
  return {
    id: cavity,
    name: HEART_PARTS[cavity].name,
    note: HEART_PARTS[cavity].note,
    topic: 'chambers',
    accept: [cavity, ...wall],
    show: [cavity],
    family: 'chamber',
    internal: true,
    nameable: true,
  };
}

function wholeValve(prefix: string, name: string, note: string): HeartItem {
  const parts = Object.keys(HEART_PARTS).filter((id) => id.startsWith(`${prefix}-`) && HEART_PARTS[id].group === 'valve');
  return {
    id: `valve:${prefix}`,
    name,
    note,
    topic: 'valves',
    accept: parts,
    show: parts,
    family: 'whole-valve',
    internal: true,
    nameable: false,
  };
}

/** Parts already covered by an item above them. */
const FOLDED = new Set(['ra-wall', 'la-wall', 'myocardium']);

export const HEART_ITEMS: HeartItem[] = [
  chamber('ra-cavity', ['ra-wall']),
  chamber('la-cavity', ['la-wall']),
  chamber('rv-cavity', RV_SEGS.map(segKey)),
  chamber('lv-cavity', LV_SEGS.map(segKey)),

  ...MYO_SEGMENTS.map(
    (s): HeartItem => ({
      id: segKey(s.id),
      name: s.name,
      note: s.note,
      topic: 'chambers',
      accept: [segKey(s.id)],
      show: [segKey(s.id)],
      family: s.id.startsWith('rv') ? 'rv-wall' : 'lv-wall',
      nameable: true,
    }),
  ),

  wholeValve('mv', 'Mitral valve', 'Two leaflets, between the left atrium and the left ventricle. Seen in PLAX, every apical view, and the PSAX at mitral level.'),
  wholeValve('tv', 'Tricuspid valve', 'Three leaflets, between the right atrium and the right ventricle — set a little nearer the apex than the mitral, which is how A4C tells the two sides apart.'),
  wholeValve('av', 'Aortic valve', 'Three cusps at the root of the aorta, in the centre of the heart. The “Mercedes sign” in the PSAX at aortic valve level.'),
  wholeValve('pv', 'Pulmonic valve', 'Three cusps at the top of the RV outflow tract, anterior and to the left of the aortic valve. Seen in the RV outflow and PSAX views.'),

  ...Object.entries(HEART_PARTS)
    .filter(([id, p]) => p.group !== 'chamber' && !FOLDED.has(id))
    .map(
      ([id, p]): HeartItem => ({
        id,
        name: partName(id),
        note: p.note,
        topic: TOPIC_OF[p.group],
        accept: [id],
        show: [id],
        family: familyOf(id, p.group),
        internal: p.group === 'valve' || p.group === 'apparatus',
        nameable: true,
      }),
    ),
];

export const itemById = new Map(HEART_ITEMS.map((i) => [i.id, i]));

/** What a key is called, for naming back a wrong tap. */
export function keyName(key: string): string {
  if (key.startsWith('seg:')) return MYO_SEGMENTS.find((s) => segKey(s.id) === key)?.name ?? 'Ventricular wall';
  return HEART_PARTS[key]?.name ?? key;
}

// ------------------------------------------------------------------ slices

export type CutMode = 'none' | 'toward' | 'psax' | 'plax' | 'a4c';

export interface Slice {
  id: string;
  name: string;
  cut: CutMode;
  pos: number;
  note: string;
}

/** The PSAX levels as fractions from the aortic valve to the apex. The viewer
 *  uses the same numbers for its level buttons. */
export const PSAX_LEVELS = { aortic: 0, mitral: 0.36, papillary: 0.62, apex: 0.92 };

export const SLICES: Slice[] = [
  {
    id: 'plax',
    name: 'PLAX',
    cut: 'plax',
    pos: 0,
    note: 'Long axis through the mitral and aortic valves together: the LV across the middle with its apex to the left, the mitral leaflets on their chords, and the aortic root running off to the right with the RV outflow above it.',
  },
  {
    id: 'a4c',
    name: 'A4C',
    cut: 'a4c',
    pos: 0,
    note: 'Through the apex and both AV valves: all four chambers, the LV on the right, the septa in a line down the middle.',
  },
  {
    id: 'psax-aortic',
    name: 'PSAX · aortic valve',
    cut: 'psax',
    pos: PSAX_LEVELS.aortic,
    note: 'The aortic valve’s three cusps in the middle with the RV outflow curving over the top — no LV ring yet.',
  },
  {
    id: 'psax-mitral',
    name: 'PSAX · mitral valve',
    cut: 'psax',
    pos: PSAX_LEVELS.mitral,
    note: 'A complete LV ring with the mitral leaflets across it and no papillary muscles. The RV alongside may still show tricuspid leaflets, and the edge of the aortic valve can creep into the top of the slice.',
  },
  {
    id: 'psax-papillary',
    name: 'PSAX · papillary muscles',
    cut: 'psax',
    pos: PSAX_LEVELS.papillary,
    note: 'The LV ring with both papillary muscles bulging into it — posteromedial and anterolateral — and no valve.',
  },
  {
    id: 'psax-apex',
    name: 'PSAX · apex',
    cut: 'psax',
    pos: PSAX_LEVELS.apex,
    note: 'A small ring, past the papillary muscles, with little or no RV beside it.',
  },
];

// ------------------------------------------------------------------ territories

export type ArteryId = 'lad' | 'lcx' | 'rca';

export const ARTERIES: { id: ArteryId; name: string }[] = [
  { id: 'lad', name: 'Left anterior descending (LAD)' },
  { id: 'lcx', name: 'Circumflex (LCx)' },
  { id: 'rca', name: 'Right coronary artery (RCA)' },
];

/** The usual supply, segment by segment, as wall-motion reports assume it.
 *  The anterolateral wall is left out: it is shared between the LAD's
 *  diagonals and the circumflex, so neither answer would be wrong. */
export const TERRITORY: Record<string, ArteryId> = {
  'lv-anterior': 'lad',
  'ivs-anterior': 'lad',
  'lv-apex': 'lad',
  'lv-inferolateral': 'lcx',
  'lv-inferior': 'rca',
  'ivs-inferior': 'rca',
};

// ------------------------------------------------------------------ units

/** One thing progress is tracked on. A structure can be asked as Find it or
 *  Name it but is one unit, as on the 2D views. */
export interface Unit {
  id: string;
  modes: HeartMode[];
}

export const HEART_DIAGRAM_ID = 'heart3d';

export function heartUnits(modes: HeartMode[], topics: Topic[]): Unit[] {
  const units: Unit[] = [];
  for (const item of HEART_ITEMS) {
    if (!topics.includes(item.topic)) continue;
    const m = modes.filter((x) => x === 'find' || (x === 'name' && item.nameable));
    if (m.length) units.push({ id: item.id, modes: m });
  }
  if (modes.includes('slice')) for (const s of SLICES) units.push({ id: `slice:${s.id}`, modes: ['slice'] });
  if (modes.includes('territory'))
    for (const seg of Object.keys(TERRITORY)) units.push({ id: `territory:${seg}`, modes: ['territory'] });
  return units;
}

/** Every unit there is, for the percentage on the home screen. */
export const ALL_HEART_UNIT_IDS = heartUnits(['find', 'name', 'slice', 'territory'], Object.keys(TOPIC_LABELS) as Topic[]).map(
  (u) => u.id,
);

// ------------------------------------------------------------------ blood flow

export interface FlowStep {
  /** Asked without naming the answer — knowing the order is the point. */
  ask: string;
  /** Named once it is done. */
  label: string;
  accept: string[];
  internal?: boolean;
}

const parts = (prefix: string) => Object.keys(HEART_PARTS).filter((id) => id.startsWith(prefix));

export const FLOW_ID = 'heart3d-blood-flow';

export const FLOW_STEPS: FlowStep[] = [
  { ask: 'Deoxygenated blood comes back from the body. Select a vessel that brings it into the heart.', label: 'Superior or inferior vena cava', accept: ['svc', 'ivc'] },
  { ask: 'Which chamber does it empty into?', label: 'Right atrium', accept: ['ra-cavity', 'ra-wall'] },
  { ask: 'Which valve does it cross next?', label: 'Tricuspid valve', accept: parts('tv-'), internal: true },
  { ask: 'Which chamber does that valve open into?', label: 'Right ventricle', accept: ['rv-cavity', ...RV_SEGS.map(segKey)] },
  { ask: 'Which valve does it leave through?', label: 'Pulmonic valve', accept: parts('pv-'), internal: true },
  { ask: 'Which vessel carries it toward the lungs?', label: 'Pulmonary trunk', accept: ['pulmonary-trunk'] },
  { ask: 'Where does that vessel divide? Select either branch.', label: 'Right or left pulmonary artery', accept: ['rpa', 'lpa'] },
  { ask: 'Oxygenated in the lungs, it comes back. Select a vessel that returns it.', label: 'A pulmonary vein', accept: ['rspv', 'ripv', 'lspv', 'lipv'] },
  { ask: 'Which chamber do those vessels drain into?', label: 'Left atrium', accept: ['la-cavity', 'la-wall'] },
  { ask: 'Which valve does it cross?', label: 'Mitral valve', accept: parts('mv-'), internal: true },
  { ask: 'Into which chamber?', label: 'Left ventricle', accept: ['lv-cavity', ...LV_SEGS.map(segKey)] },
  { ask: 'Which valve does it leave through?', label: 'Aortic valve', accept: parts('av-'), internal: true },
  { ask: 'Which vessel does it enter?', label: 'Ascending aorta', accept: ['aorta-ascending'] },
  {
    ask: 'Where does it go from there, on its way to the head and arms?',
    label: 'Aortic arch and its branches',
    accept: ['aorta-arch', 'brachiocephalic', 'l-common-carotid', 'l-subclavian'],
  },
];

/** What a 3D heart progress key is called: a structure, a cut, or a
 *  coronary territory. */
export function unitName(unit: string): string {
  if (unit.startsWith('slice:')) return SLICES.find((s) => `slice:${s.id}` === unit)?.name ?? unit;
  if (unit.startsWith('territory:')) return `Blood supply · ${keyName(segKey(unit.slice('territory:'.length)))}`;
  return itemById.get(unit)?.name ?? unit;
}
