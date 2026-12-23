import type { Diagram } from '../../types';
import { art, echoView, type Part, type ViewSpec } from './build';
import { band, circle, clock, deepen, ellipse, smooth, type Pt } from './geom';
import { N } from './notes';
import { lvRing, rvCrescent, tube } from './shared';
import { PARASTERNAL_SHORT, PLAX_PARTS, PLAX_SPEC, PSAX_GREAT_ORIENT } from './parasternal';
import { A4C_SPEC, fourChamberParts } from './apical';
import { SUB_IVC_PARTS, SUB_IVC_SPEC } from './subcostal';

/** Abnormal findings, drawn the same way as the normal views: each is a
 *  standard view with one thing wrong, so it can be set beside the normal
 *  one. They are schematic, to teach what to look for, not to grade it. */

export interface Finding {
  id: string;
  /** The finding, as it would be reported. */
  name: string;
  /** The normal view it is a variant of. */
  normalId: string;
  /** Findings it is most easily mistaken for. */
  confusableWith: string[];
  /** What to look for, and why it matters. */
  note: string;
  diagram: Diagram;
}

const F = {
  pericardialEffusion:
    'An echo-free space between the heart and the posterior pericardium. In PLAX it stops in front of the descending aorta, because the pericardium is reflected there; that is what separates it from a pleural effusion, which runs on behind the aorta.',
  pleuralEffusion:
    'An echo-free space behind the descending aorta, outside the pericardium. A pericardial effusion would lie in front of the aorta, between it and the heart.',
  dilatedLv:
    'A large, rounded LV that has lost its bullet shape. Seen with dilated cardiomyopathy and after large infarcts, usually with a reduced ejection fraction; the LA often enlarges with it.',
  dilatedRv:
    'An RV as big as or bigger than the LV in A4C. Normally the RV is about two-thirds the size of the LV. Seen with pulmonary hypertension, pulmonary embolism, and volume overload such as an atrial septal defect.',
  laEnlargement:
    'A left atrium larger than the LV beside it. It enlarges with long-standing raised LV filling pressure and with mitral valve disease, and is measured as a volume indexed to body surface area.',
  lvh: 'Thick LV walls all the way round, with a small cavity. Seen with hypertension, aortic stenosis and hypertrophic cardiomyopathy; the wall thickness is measured at end-diastole in PLAX.',
  thrombus:
    'A mass in the LV apex, usually over a wall that does not move after an anterior infarct. A foreshortened view misses the apex, which is how apical thrombus is missed.',
  dilatedIvc:
    'A wide IVC and hepatic vein. With little collapse on a sniff, this means a raised right atrial pressure, as in right heart failure or tamponade.',
};

const findingPart = (id: string, name: string, note: string, d: string, tone: Part['tone'] = 'blood'): Part => ({
  id,
  name,
  group: 'neighbour',
  tone,
  note,
  d,
});

function view(spec: ViewSpec, id: string, name: string, subtitle: string, orientation: string, parts: Part[]): Diagram {
  return { ...echoView({ ...spec, id, name, subtitle, orientation }, parts), section: 'finding' };
}

// ---------------------------------------------------------------- PLAX

const pericardialEffusion = view(
  PLAX_SPEC,
  'finding-pericardial-effusion',
  'Pericardial effusion',
  'PLAX — fluid between the heart and the posterior pericardium',
  'An echo-free band runs under the inferolateral wall, pushing the bright pericardium away from the heart. It tapers out in front of the descending aorta.',
  [
    ...PLAX_PARTS.filter((p) => p.id !== 'post-peri'),
    findingPart('pericardial-effusion', 'Pericardial effusion', F.pericardialEffusion,
      smooth([[100, 462], [190, 466], [280, 462], [344, 446], [372, 456], [356, 476], [324, 494], [270, 508], [190, 504], [100, 494]])),
    { id: 'post-peri', name: 'Posterior pericardium', group: 'neighbour', tone: 'bright', confusableWith: ['pericardial-effusion'],
      note: `${N.postPeri} Here it is pushed away from the heart by the effusion.`,
      d: band([[60, 502], [190, 512], [270, 516], [330, 500], [366, 478], [394, 464], [520, 454], [610, 450]], 6) },
  ],
);

// Pleural fluid lies deep to the descending aorta, which sits at the bottom
// of a standard PLAX; the depth is increased to show it, so the heart is
// drawn smaller and higher up the sector.
const DEEPER = 0.82;

const pleuralEffusion = view(
  PLAX_SPEC,
  'finding-pleural-effusion',
  'Pleural effusion',
  'PLAX — fluid behind the descending aorta',
  'With the depth increased, an echo-free space appears deep to the descending aorta, outside the pericardium. The heart and the pericardium themselves look normal.',
  [
    findingPart('pleural-effusion', 'Pleural effusion', F.pleuralEffusion,
      smooth([[280, 470], [330, 450], [381, 444], [430, 430], [490, 410], [548, 398], [566, 420], [540, 460], [480, 492], [410, 512], [340, 512], [290, 494]])),
    // The lung beyond the fluid, at its deep edge.
    art(band([[272, 476], [292, 500], [340, 518], [410, 518], [482, 498], [544, 464], [572, 420]], 8), 'rim'),
    ...PLAX_PARTS.map((p) => ({ ...p, d: deepen(p.d, DEEPER) })),
  ],
);

// ---------------------------------------------------------------- A4C

const dilatedLv = view(
  A4C_SPEC,
  'finding-dilated-lv',
  'Dilated LV',
  'A4C — a large, rounded left ventricle',
  'The LV fills the right of the picture and has lost its tapering bullet shape. The septum and RV are normal.',
  fourChamberParts({ lv: 1.3, la: 1.12 }),
);

const dilatedRv = view(
  A4C_SPEC,
  'finding-dilated-rv',
  'Dilated RV',
  'A4C — a right ventricle bigger than the left',
  'The RV is wider than the LV beside it, and the right atrium is large too.',
  fourChamberParts({ rv: 1.75, ra: 1.25 }),
);

const laEnlargement = view(
  A4C_SPEC,
  'finding-la-enlargement',
  'Left atrial enlargement',
  'A4C — a left atrium bigger than the ventricle above it',
  'The ventricles are normal; the left atrium in the far field is much larger than the right.',
  fourChamberParts({ la: 1.36 }),
);

const apicalThrombus = view(
  A4C_SPEC,
  'finding-apical-thrombus',
  'LV apical thrombus',
  'A4C — a mass in the LV apex',
  'A rounded mass sits in the apex of the LV, against the wall. The rest of the view is normal.',
  [
    ...fourChamberParts(),
    findingPart('lv-thrombus', 'LV apical thrombus', F.thrombus,
      smooth([[342, 152], [360, 140], [382, 148], [392, 168], [378, 186], [356, 186], [342, 170]]), 'muscle'),
  ],
);

// ---------------------------------------------------------------- PSAX

const LVC: Pt = [330, 320];

const lvh = view(
  { ...PLAX_SPEC, orient: PSAX_GREAT_ORIENT, echo: PARASTERNAL_SHORT },
  'finding-lvh',
  'LV hypertrophy',
  'PSAX at the papillary muscles — thick walls, small cavity',
  'Every segment of the LV ring is thick and the cavity is small. Compare the normal papillary-level view, where the wall is a thin ring round a large cavity.',
  [
    ...rvCrescent(LVC, 92),
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: `${N.lv} The cavity is small here because the walls are thick.`, confusableWith: ['rv'],
      d: circle(LVC, 44) },
    { id: 'al-pap', name: 'Anterolateral papillary muscle', group: 'apparatus', tone: 'muscle', note: N.alPap, confusableWith: ['pm-pap'],
      d: ellipse(clock(LVC, 30, 125), 11, 9, 35) },
    { id: 'pm-pap', name: 'Posteromedial papillary muscle', group: 'apparatus', tone: 'muscle', note: N.pmPap, confusableWith: ['al-pap'],
      d: ellipse(clock(LVC, 30, 232), 11, 9, -35) },
    ...lvRing(LVC, 44, 92).map((p) => ({ ...p, note: `${p.note} Thickened here, as in the rest of the ring.` })),
  ],
);

// ---------------------------------------------------------------- subcostal

const IVC_PTS: Pt[] = [[110, 342], [180, 342], [250, 356], [292, 374]];
const HV_PTS: Pt[] = [[272, 176], [270, 256], [264, 340]];
const oldTubes = new Set([band(IVC_PTS, 44), band(IVC_PTS, 34), band(HV_PTS, 28), band(HV_PTS, 18)]);

const dilatedIvc = view(
  SUB_IVC_SPEC,
  'finding-dilated-ivc',
  'Dilated IVC',
  'Subcostal IVC — a wide IVC and hepatic vein',
  'The IVC and the hepatic vein joining it are both much wider than normal. On a live scan it would barely change on a sniff.',
  [
    ...SUB_IVC_PARTS.filter((p) => !oldTubes.has(p.d)),
    ...tube(IVC_PTS, 58, { id: 'ivc', name: 'Inferior vena cava', abbr: 'IVC', group: 'vessel', note: `${N.ivc} ${F.dilatedIvc}`, confusableWith: ['hepatic-vein', 'ra'] }),
    ...tube(HV_PTS, 30, { id: 'hepatic-vein', name: 'Hepatic vein', group: 'vessel', note: N.hepaticVein, confusableWith: ['ivc'] }),
  ],
);

// ---------------------------------------------------------------- the list

export const FINDINGS: Finding[] = [
  { id: 'pericardial-effusion', name: 'Pericardial effusion', normalId: 'echo-plax', confusableWith: ['pleural-effusion', 'normal'], note: F.pericardialEffusion, diagram: pericardialEffusion },
  { id: 'pleural-effusion', name: 'Pleural effusion', normalId: 'echo-plax', confusableWith: ['pericardial-effusion', 'normal'], note: F.pleuralEffusion, diagram: pleuralEffusion },
  { id: 'dilated-lv', name: 'Dilated LV', normalId: 'echo-a4c', confusableWith: ['la-enlargement', 'dilated-rv', 'lvh'], note: F.dilatedLv, diagram: dilatedLv },
  { id: 'dilated-rv', name: 'Dilated RV', normalId: 'echo-a4c', confusableWith: ['dilated-lv', 'la-enlargement'], note: F.dilatedRv, diagram: dilatedRv },
  { id: 'la-enlargement', name: 'Left atrial enlargement', normalId: 'echo-a4c', confusableWith: ['dilated-lv', 'dilated-rv'], note: F.laEnlargement, diagram: laEnlargement },
  { id: 'apical-thrombus', name: 'LV apical thrombus', normalId: 'echo-a4c', confusableWith: ['normal', 'lvh'], note: F.thrombus, diagram: apicalThrombus },
  { id: 'lvh', name: 'LV hypertrophy', normalId: 'echo-psax-papillary', confusableWith: ['dilated-lv', 'normal'], note: F.lvh, diagram: lvh },
  { id: 'dilated-ivc', name: 'Dilated IVC', normalId: 'echo-sub-ivc', confusableWith: ['normal', 'pericardial-effusion'], note: F.dilatedIvc, diagram: dilatedIvc },
];

export const findingViews: Diagram[] = FINDINGS.map((f) => f.diagram);

/** The normal views the findings are drawn from, asked as "no abnormality". */
export const NORMAL_FOR_FINDINGS = ['echo-plax', 'echo-a4c', 'echo-psax-papillary', 'echo-sub-ivc'];
