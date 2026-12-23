import { APEX, ellipse, RADIUS, type Pt } from './echo/geom';

/** Doppler and M-mode placement. Each task is asked on one of the echo views:
 *  tap where the sample volume goes, or a point the cursor should pass
 *  through, and the cursor is drawn from the transducer through that point,
 *  the way the machine draws it.
 *
 *  Positions follow the ASE guidelines: chamber quantification (2015), the
 *  right heart (2010), diastolic function (2016) and the comprehensive TTE
 *  examination (2019). */

export type Tool = 'mmode' | 'pw' | 'cw' | 'tdi';

export const TOOL_LABELS: Record<Tool, string> = {
  mmode: 'M-mode cursor',
  pw: 'PW sample volume',
  cw: 'CW cursor',
  tdi: 'Tissue Doppler sample volume',
};

/** A line tool is judged by where its line runs; a sample-volume tool by
 *  where the gate sits. */
export const LINE_TOOLS: ReadonlySet<Tool> = new Set<Tool>(['mmode', 'cw']);

export interface PlacementTask {
  id: string;
  /** The echo view it is asked on. */
  viewId: string;
  tool: Tool;
  /** What it is for, as a short name. */
  name: string;
  /** The instruction, without the tool: "for LV dimensions". */
  purpose: string;
  /** Where the gate must sit, or the line must pass through. */
  target: string;
  /** A correct placement, drawn with the answer. */
  answer: Pt;
  note: string;
}

export const PLACEMENT_TASKS: PlacementTask[] = [
  // ------------------------------------------------------------- PLAX
  {
    id: 'mmode-lv',
    viewId: 'echo-plax',
    tool: 'mmode',
    name: 'M-mode for LV dimensions',
    purpose: 'to measure the septum, the LV cavity and the inferolateral wall',
    target: ellipse([294, 398], 18, 34),
    answer: [294, 398],
    note: 'Across the LV just beyond the tips of the mitral leaflets, at right angles to the long axis. Any nearer the valve and the leaflets get in the way; any nearer the apex and the cut runs obliquely, overestimating the wall thickness.',
  },
  {
    id: 'mmode-ao-la',
    viewId: 'echo-plax',
    tool: 'mmode',
    name: 'M-mode for the aortic root and LA',
    purpose: 'to measure the aortic root and the left atrium',
    target: ellipse([388, 286], 20, 26),
    answer: [388, 286],
    note: 'Through the aortic valve: the line crosses the RVOT, the aortic root with the cusps opening into a box in systole, and the left atrium behind it.',
  },
  // ------------------------------------------------------------- PSAX
  {
    id: 'cw-pv',
    viewId: 'echo-psax-aortic',
    tool: 'cw',
    name: 'CW through the pulmonic valve',
    purpose: 'to measure flow through the pulmonic valve',
    target: ellipse([378, 260], 16, 14),
    answer: [378, 260],
    note: 'Through the pulmonic valve and down the main pulmonary artery, which runs nearly in line with the beam here. Gives the peak velocity in pulmonic stenosis and the regurgitant jet in pulmonic regurgitation.',
  },
  // ------------------------------------------------------------- A4C
  {
    id: 'pw-mitral',
    viewId: 'echo-a4c',
    tool: 'pw',
    name: 'PW mitral inflow',
    purpose: 'to record mitral inflow (E and A waves)',
    target: ellipse([378, 298], 17, 13),
    answer: [378, 298],
    note: 'Between the tips of the mitral leaflets, on the ventricular side. The E and A waves, E/A ratio and deceleration time all come from here.',
  },
  {
    id: 'tdi-septal',
    viewId: 'echo-a4c',
    tool: 'tdi',
    name: 'Septal e′',
    purpose: 'to record septal mitral annular velocity (septal e′)',
    target: ellipse([336, 340], 11, 11),
    answer: [336, 340],
    note: 'On the septal side of the mitral annulus, where the leaflet hinges. With lateral e′ it gives E/e′, the estimate of LV filling pressure.',
  },
  {
    id: 'tdi-lateral',
    viewId: 'echo-a4c',
    tool: 'tdi',
    name: 'Lateral e′',
    purpose: 'to record lateral mitral annular velocity (lateral e′)',
    target: ellipse([423, 344], 11, 11),
    answer: [423, 344],
    note: 'On the lateral side of the mitral annulus. Normally faster than septal e′; the two are averaged for E/e′.',
  },
  {
    id: 'pw-pulm-vein',
    viewId: 'echo-a4c',
    tool: 'pw',
    name: 'PW pulmonary vein',
    purpose: 'to record pulmonary venous flow',
    target: ellipse([351, 502], 10, 18),
    answer: [351, 502],
    note: 'A centimetre or two into the right superior pulmonary vein, past where it enters the left atrium. The S and D waves and the atrial reversal are part of the diastolic assessment.',
  },
  {
    id: 'cw-tr',
    viewId: 'echo-a4c',
    tool: 'cw',
    name: 'CW tricuspid regurgitation',
    purpose: 'to measure the tricuspid regurgitant jet',
    target: ellipse([284, 324], 18, 12),
    answer: [284, 324],
    note: 'Through the middle of the tricuspid valve into the right atrium. The peak TR velocity gives the RV systolic pressure, and from it the pulmonary artery pressure.',
  },
  // ------------------------------------------------------------- RV-focused
  {
    id: 'mmode-tapse',
    viewId: 'echo-a4c-rv',
    tool: 'mmode',
    name: 'TAPSE',
    purpose: 'to measure TAPSE',
    target: ellipse([200, 350], 13, 13),
    answer: [200, 350],
    note: 'Through the lateral tricuspid annulus, lined up with its movement toward the apex. The distance the annulus travels between end-diastole and end-systole is TAPSE.',
  },
  {
    id: 'tdi-rv',
    viewId: 'echo-a4c-rv',
    tool: 'tdi',
    name: 'RV S′',
    purpose: 'to record the RV systolic annular velocity (S′)',
    target: ellipse([200, 350], 13, 13),
    answer: [200, 350],
    note: 'On the lateral tricuspid annulus, the same spot as TAPSE. The peak systolic velocity there, S′, is a second measure of RV long-axis function.',
  },
  // ------------------------------------------------------------- A5C
  {
    id: 'pw-lvot',
    viewId: 'echo-a5c',
    tool: 'pw',
    name: 'PW LVOT',
    purpose: 'to record LVOT flow for stroke volume',
    target: ellipse([344, 350], 12, 13),
    answer: [344, 350],
    note: 'In the LV outflow tract just below the aortic valve — on the screen, just above it. The VTI here, with the LVOT diameter, gives the stroke volume; it is also the first half of the continuity equation.',
  },
  {
    id: 'cw-av',
    viewId: 'echo-a5c',
    tool: 'cw',
    name: 'CW aortic valve',
    purpose: 'to measure flow through the aortic valve',
    target: ellipse([343, 378], 15, 10),
    answer: [343, 378],
    note: 'Straight through the aortic valve. The peak velocity and mean gradient grade aortic stenosis; the right parasternal and suprasternal windows are tried as well, and the highest velocity counts.',
  },
  // ------------------------------------------------------------- subcostal
  {
    id: 'mmode-ivc',
    viewId: 'echo-sub-ivc',
    tool: 'mmode',
    name: 'M-mode IVC',
    purpose: 'to measure the IVC and its collapse on a sniff',
    target: ellipse([266, 358], 30, 20),
    answer: [270, 360],
    note: 'Across the IVC near the hepatic vein junction, a centimetre or two from the right atrium. The diameter and how much it collapses on a sniff estimate the right atrial pressure.',
  },
  {
    id: 'pw-hepatic',
    viewId: 'echo-sub-ivc',
    tool: 'pw',
    name: 'PW hepatic vein',
    purpose: 'to record hepatic venous flow',
    target: ellipse([270, 282], 11, 36),
    answer: [270, 282],
    note: 'A centimetre or two up the hepatic vein from the IVC. Systolic flow reversal here is a sign of severe tricuspid regurgitation.',
  },
  {
    id: 'pw-abd-ao',
    viewId: 'echo-sub-abd-ao',
    tool: 'pw',
    name: 'PW abdominal aorta',
    purpose: 'to look for diastolic flow reversal in the abdominal aorta',
    target: ellipse([300, 382], 46, 15),
    answer: [300, 382],
    note: 'In the middle of the proximal abdominal aorta. Flow reversal through the whole of diastole here means severe aortic regurgitation.',
  },
  // ------------------------------------------------------------- suprasternal
  {
    id: 'pw-desc-ao',
    viewId: 'echo-ssn-lax',
    tool: 'pw',
    name: 'PW descending aorta',
    purpose: 'to look for diastolic flow reversal in the descending aorta',
    target: ellipse([446, 318], 17, 30, 20),
    answer: [446, 318],
    note: 'In the proximal descending aorta, just past the left subclavian artery. Holodiastolic flow reversal here is a sign of severe aortic regurgitation; a high velocity with flow carrying on into diastole suggests coarctation.',
  },
];

export const placementById = (id: string) => PLACEMENT_TASKS.find((t) => t.id === id);

/** Where a line from the transducer through `p` leaves the sector. */
export function lineEnd(p: Pt): Pt {
  const dx = p[0] - APEX[0];
  const dy = p[1] - APEX[1];
  const len = Math.hypot(dx, dy) || 1;
  return [APEX[0] + (dx / len) * RADIUS, APEX[1] + (dy / len) * RADIUS];
}

let ctx: CanvasRenderingContext2D | null = null;
const pathCache = new Map<string, Path2D>();

function inside(d: string, p: Pt): boolean {
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return false;
  let path = pathCache.get(d);
  if (!path) {
    path = new Path2D(d);
    pathCache.set(d, path);
  }
  return ctx.isPointInPath(path, p[0], p[1]);
}

/** Is this placement right? A gate has to sit in the target (with a few
 *  units' grace for a fingertip); a line has to pass through it. */
export function placementCorrect(task: PlacementTask, p: Pt): boolean {
  if (LINE_TOOLS.has(task.tool)) {
    const end = lineEnd(p);
    for (let t = 0; t <= 1; t += 0.004) {
      if (inside(task.target, [APEX[0] + (end[0] - APEX[0]) * t, APEX[1] + (end[1] - APEX[1]) * t])) return true;
    }
    return false;
  }
  const GRACE = 5;
  for (const [dx, dy] of [[0, 0], [GRACE, 0], [-GRACE, 0], [0, GRACE], [0, -GRACE]]) {
    if (inside(task.target, [p[0] + dx, p[1] + dy])) return true;
  }
  return false;
}
