import type { Diagram } from '../../types';
import { art, echoView, type Part, type ViewSpec } from './build';
import { arc, band, clock, ellipse, smooth, type Pt } from './geom';
import { N } from './notes';
import { aorticValve, lvRing, rvCrescent, tube } from './shared';

const SUBCOSTAL = {
  window: 'Subcostal',
  position: 'Epigastric, just below the xiphoid — patient supine, knees bent to relax the abdomen',
};

/** The liver, filling the near field — the window every subcostal view is
 *  taken through. */
function liver(pts: Pt[]): Part {
  return { id: 'liver', name: 'Liver', group: 'neighbour', tone: 'liver', note: N.liver, d: smooth(pts) };
}

/** Rotate a point clockwise about a centre, for the quarter-turned views. */
function rot(p: Pt, c: Pt, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
}

// ================================================================ subcostal 4C

export const sub4cView: Diagram = echoView(
  {
    id: 'echo-sub-4c',
    name: 'Subcostal 4C',
    subtitle: 'All four chambers, seen up through the liver',
    orientation:
      'The liver fills the near field and the heart lies beyond it, the apex pointing up to the right. The beam crosses the atrial septum almost at right angles here, which is why this — not A4C — is the view that settles whether there is an atrial septal defect. Also the best view of a pericardial effusion over the RV free wall.',
    orient: { kind: 'x', upLeft: 'Anterior', upRight: 'Inferior', downLeft: 'Superior', downRight: 'Posterior' },
    echo: { ...SUBCOSTAL, marker: 'About 3 o’clock, toward the patient’s left' },
  },
  [
    liver([[100, 330], [150, 250], [230, 170], [300, 112], [340, 100], [392, 122], [362, 152], [300, 192], [250, 240], [212, 300], [182, 360], [150, 400]]),
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: N.rv, confusableWith: ['lv', 'ra'],
      d: smooth([[436, 206], [392, 214], [330, 248], [280, 296], [262, 330], [300, 336], [350, 300], [400, 250]]) },
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['rv', 'la'],
      d: smooth([[452, 214], [460, 262], [446, 320], [410, 366], [370, 384], [340, 364], [366, 316], [410, 264]]) },
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['la', 'rv'],
      d: smooth([[252, 340], [300, 346], [318, 360], [316, 420], [284, 446], [236, 432], [220, 384]]) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['ra', 'lv'],
      d: smooth([[328, 374], [376, 396], [396, 430], [378, 472], [326, 482], [304, 452], [316, 412]]) },
    art(band([[248, 334], [214, 384], [232, 440], [286, 456], [312, 440]], 8), 'muscle'),
    art(band([[380, 392], [406, 432], [384, 482], [324, 494], [300, 462]], 8), 'muscle'),
    { id: 'lat-rv-wall', name: 'Lateral RV wall', group: 'wall', tone: 'muscle', note: `${N.latRvWall} Seen under the liver here, where an effusion over it is easiest to judge.`, confusableWith: ['inf-ivs', 'antlat-wall'],
      d: band([[446, 196], [396, 204], [330, 236], [272, 284], [250, 326]], 9) },
    { id: 'inf-ivs', name: 'Inferior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: N.infIvs, confusableWith: ['lat-rv-wall', 'ias'],
      d: band([[444, 206], [400, 262], [352, 312], [318, 348]], 15) },
    { id: 'antlat-wall', name: 'Anterolateral LV wall', group: 'wall', tone: 'muscle', note: N.antLatLvWall, confusableWith: ['inf-ivs', 'lat-rv-wall'],
      d: band([[452, 200], [474, 262], [462, 330], [420, 382], [376, 402]], 15) },
    { id: 'ias', name: 'Interatrial septum', abbr: 'IAS', group: 'septum', tone: 'muscle', note: `${N.ias} This is the view for it.`, confusableWith: ['inf-ivs'],
      d: band([[320, 358], [312, 420], [306, 462]], 8) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['stvl', 'amvl'],
      d: band([[252, 334], [266, 318], [276, 308]], [6, 3.5]) },
    { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve', tone: 'valve', note: N.stvl, confusableWith: ['atvl', 'amvl'],
      d: band([[316, 350], [302, 334], [296, 324]], [6, 3.5]) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl', 'stvl'],
      d: band([[326, 366], [340, 350], [348, 340]], [6, 3.5]) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl'],
      d: band([[378, 398], [380, 376], [378, 362]], [6, 3.5]) },
  ],
);

// ================================================================ subcostal IVC

export const SUB_IVC_SPEC: ViewSpec = {
  id: 'echo-sub-ivc',
  name: 'Subcostal IVC',
  subtitle: 'IVC and hepatic vein entering the right atrium',
  orientation:
    'The IVC runs in through the liver and opens into the right atrium, with a hepatic vein joining it just before. The RV and tricuspid valve lie beyond — this is also an RV inflow view from below. Measure the IVC just proximal to the hepatic vein, and watch it on a sniff.',
  orient: { kind: 'x', upLeft: 'Inferior', upRight: 'Anterior', downLeft: 'Posterior', downRight: 'Superior' },
  echo: { ...SUBCOSTAL, marker: 'About 12 o’clock, toward the patient’s head', howTo: 'From subcostal 4C, rotate counterclockwise until the IVC lies along the screen' },
};

export const SUB_IVC_PARTS: Part[] = [
  liver([[140, 260], [220, 170], [300, 108], [345, 100], [420, 140], [462, 200], [432, 244], [362, 272], [300, 300], [240, 318], [180, 326], [128, 300]]),
  ...tube([[110, 342], [180, 342], [250, 356], [292, 374]], 34, { id: 'ivc', name: 'Inferior vena cava', abbr: 'IVC', group: 'vessel', note: N.ivc, confusableWith: ['hepatic-vein', 'ra'] }),
  ...tube([[272, 176], [270, 256], [264, 340]], 18, { id: 'hepatic-vein', name: 'Hepatic vein', group: 'vessel', note: N.hepaticVein, confusableWith: ['ivc'] }),
  { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['rv', 'ivc'],
    d: smooth([[288, 352], [330, 352], [372, 382], [372, 440], [330, 470], [276, 460], [258, 410]]) },
  art(band([[372, 440], [334, 482], [272, 472], [248, 410], [262, 380]], 8), 'muscle'),
  { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: `${N.rv} Seen here through its inflow, like the parasternal RV inflow view.`, confusableWith: ['ra'],
    d: smooth([[376, 336], [430, 304], [478, 304], [490, 350], [460, 394], [402, 410], [376, 392]]) },
  { id: 'inf-rv-wall', name: 'Inferior (posterior) RV wall', group: 'wall', tone: 'muscle', note: N.infRvWall, confusableWith: ['ant-rv-wall'],
    d: band([[364, 322], [420, 290], [496, 292]], 10) },
  { id: 'ant-rv-wall', name: 'Anterior RV wall', group: 'wall', tone: 'muscle', note: N.antRvWall, confusableWith: ['inf-rv-wall'],
    d: band([[386, 422], [462, 408], [502, 360]], 10) },
  { id: 'ptvl', name: 'Posterior tricuspid valve leaflet', abbr: 'PTVL', group: 'valve', tone: 'valve', note: N.ptvl, confusableWith: ['atvl'],
    d: band([[368, 336], [386, 348], [396, 356]], [6, 3.5]) },
  { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['ptvl'],
    d: band([[376, 408], [388, 390], [394, 380]], [6, 3.5]) },
];

export const subIvcView: Diagram = echoView(SUB_IVC_SPEC, SUB_IVC_PARTS);

// ================================================================ subcostal short axis, aortic valve

const SAV: Pt = [330, 330];
/** The worksheet draws this view as PSAX turned about 40° — RV upper left,
 *  RVOT over the top, pulmonary artery down the right. */
const SAV_TURN = 40;

export const subSaxAorticView: Diagram = echoView(
  {
    id: 'echo-sub-sax-aortic',
    name: 'Subcostal SAX · aortic valve',
    subtitle: 'Short axis at the great vessels, from below',
    orientation:
      'The parasternal great-vessel short axis seen from below instead: the aortic valve in the middle, the RV and RVOT wrapping round it into the pulmonary artery, the right atrium with the IVC coming in, and the left atrium behind. The view to fall back on when the parasternal window is poor.',
    orient: { kind: 'cross', up: 'Right', down: 'Left', left: 'Posterior', right: 'Anterior' },
    echo: { ...SUBCOSTAL, marker: 'About 12 o’clock, toward the patient’s head', howTo: 'From subcostal 4C, rotate 90° counterclockwise and tilt toward the base' },
  },
  (() => {
    const t = SAV_TURN;
    const pv = clock(SAV, 82, 62 + t);
    const bif: Pt = [470, 440];
    return [
      liver([[110, 350], [150, 260], [230, 170], [300, 110], [340, 102], [360, 140], [300, 190], [240, 250], [200, 330], [180, 400], [140, 420]]),
      { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber' as const, tone: 'blood' as const, note: N.rv, confusableWith: ['rvot', 'ra'],
        d: smooth([...arc(SAV, 108, 282 + t, 360 + t - 30, 6), ...arc(SAV, 50, 360 + t - 30, 282 + t, 6)]) },
      { id: 'rvot', name: 'Right ventricular outflow tract', abbr: 'RVOT', group: 'chamber' as const, tone: 'blood' as const, note: N.rvot, confusableWith: ['rv', 'mpa'],
        d: smooth([...arc(SAV, 108, 360 + t - 30, 410 + t, 6), ...arc(SAV, 50, 410 + t, 360 + t - 30, 6)]) },
      art(band(arc(SAV, 116, 276 + t, 414 + t, 12), 12), 'muscle'),
      { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber' as const, tone: 'blood' as const, note: N.ra, confusableWith: ['la', 'rv'],
        d: smooth([[214, 300], [258, 300], [290, 330], [290, 384], [258, 404], [216, 396], [198, 352]]) },
      { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber' as const, tone: 'blood' as const, note: N.la, confusableWith: ['ra'],
        d: smooth([[292, 380], [340, 372], [384, 392], [384, 442], [342, 466], [296, 452]]) },
      art(band([[196, 300], [190, 360], [214, 410], [296, 466], [350, 478], [398, 444], [394, 390]], 8), 'muscle'),
      ...tube([[126, 414], [176, 396], [212, 372]], 26, { id: 'ivc', name: 'Inferior vena cava', abbr: 'IVC', group: 'vessel' as const, note: N.ivc, confusableWith: ['ra'] }),
      { id: 'ias', name: 'Interatrial septum', abbr: 'IAS', group: 'septum' as const, tone: 'muscle' as const, note: N.ias, confusableWith: [],
        d: band([[290, 370], [296, 444]], 8) },
      { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve' as const, tone: 'valve' as const, note: N.atvl, confusableWith: ['stvl'],
        d: band([rot([176, 266], SAV, t), rot([196, 280], SAV, t), rot([208, 290], SAV, t)], [6, 3.5]) },
      { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve' as const, tone: 'valve' as const, note: N.stvl, confusableWith: ['atvl'],
        d: band([rot([240, 270], SAV, t), rot([228, 282], SAV, t), rot([218, 292], SAV, t)], [6, 3.5]) },
      ...aorticValve(SAV, 34, t),
      ...tube([pv, [452, 380], bif], 40, { id: 'mpa', name: 'Main pulmonary artery', abbr: 'MPA', group: 'vessel' as const, note: N.mpa, confusableWith: ['rvot', 'lpa', 'rpa'] }),
      ...tube([bif, [500, 476], [522, 512]], 28, { id: 'lpa', name: 'Left pulmonary artery', abbr: 'LPA', group: 'vessel' as const, note: N.lpa, confusableWith: ['rpa', 'mpa'] }),
      ...tube([bif, [446, 484], [420, 512]], 28, { id: 'rpa', name: 'Right pulmonary artery', abbr: 'RPA', group: 'vessel' as const, note: N.rpa, confusableWith: ['lpa', 'mpa'] }),
      { id: 'ant-pv', name: 'Anterior pulmonic valve cusp', group: 'valve' as const, tone: 'valve' as const, note: N.antPvCusp, confusableWith: ['right-pv'],
        d: band([[pv[0] + 18, pv[1] - 8], [pv[0] + 8, pv[1] + 2], [pv[0] + 3, pv[1] + 6]], [5, 3]) },
      { id: 'right-pv', name: 'Right pulmonic valve cusp', group: 'valve' as const, tone: 'valve' as const, note: N.rightPvCusp, confusableWith: ['ant-pv'],
        d: band([[pv[0] - 16, pv[1] + 12], [pv[0] - 6, pv[1] + 9], [pv[0] - 1, pv[1] + 8]], [5, 3]) },
    ];
  })(),
);

// ================================================================ subcostal short axis, mitral valve

const SMV: Pt = [330, 372];
/** This sheet follows its own compass exactly: PSAX turned a quarter-turn
 *  clockwise, so the septum is at the top and the RV upper right. */
const SMV_TURN = 90;
const mvPt = (p: Pt): Pt => rot([SMV[0] + (p[0] - 330), SMV[1] + (p[1] - 320)], SMV, SMV_TURN);

export const subSaxMitralView: Diagram = echoView(
  {
    id: 'echo-sub-sax-mitral',
    name: 'Subcostal SAX · mitral valve',
    subtitle: 'Short axis of the LV at the mitral valve, from below',
    orientation:
      'The parasternal mitral-level short axis seen through the liver and turned a quarter-turn: the septum is at the top of the ring and the RV wraps round the upper right. Same six basal segments, same fish-mouth valve — only where they sit on the screen has changed.',
    orient: { kind: 'cross', up: 'Right', down: 'Left', left: 'Posterior', right: 'Anterior' },
    echo: { ...SUBCOSTAL, marker: 'About 12 o’clock, toward the patient’s head', howTo: 'From subcostal SAX at the aortic valve, tilt toward the apex' },
  },
  [
    liver([[130, 330], [180, 230], [260, 140], [320, 98], [380, 110], [420, 150], [400, 200], [340, 250], [280, 268], [232, 300], [196, 360], [154, 404]]),
    ...rvCrescent(SMV, 88, SMV_TURN),
    art(ellipse(SMV, 66, 66), 'blood'),
    { id: 'lvot', name: 'Left ventricular outflow tract', abbr: 'LVOT', group: 'chamber', tone: 'blood', note: N.lvot, confusableWith: ['mv-orifice', 'rv'],
      d: smooth([clock(SMV, 62, 280 + SMV_TURN), clock(SMV, 62, 320 + SMV_TURN), clock(SMV, 62, SMV_TURN), clock(SMV, 62, 40 + SMV_TURN), clock(SMV, 62, 75 + SMV_TURN),
        mvPt([372, 306]), mvPt([338, 294]), mvPt([306, 300]), mvPt([284, 320])]) },
    { id: 'mv-orifice', name: 'Mitral valve orifice', group: 'chamber', tone: 'none', note: N.mvOrifice, confusableWith: ['lvot'],
      d: ellipse(mvPt([329, 322]), 36, 12, -12 + SMV_TURN) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl'],
      d: band([mvPt([288, 324]), mvPt([306, 306]), mvPt([338, 300]), mvPt([370, 310])], 6) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl'],
      d: band([mvPt([290, 332]), mvPt([318, 344]), mvPt([350, 342]), mvPt([372, 320])], 6) },
    ...lvRing(SMV, 66, 88, SMV_TURN),
  ],
);

// ================================================================ subcostal abdominal aorta

/** Not on the worksheets: drawn from the standard description of the view.
 *  The aorta lies along the screen behind the liver, head end to the right
 *  as in the IVC view, with the celiac trunk and SMA rising off its front. */
export const subAbdAortaView: Diagram = echoView(
  {
    id: 'echo-sub-abd-ao',
    name: 'Subcostal abdominal aorta',
    subtitle: 'The proximal abdominal aorta in its length, with the celiac trunk and SMA',
    orientation:
      'From the IVC view, aim a little to the patient’s left: the aorta runs across the screen behind the liver, deeper than the IVC and with a thicker, brighter wall, the head end to the right. The celiac trunk and then the superior mesenteric artery leave its front, toward the transducer. Doppler here backs up findings from higher up — aortic regurgitation and coarctation.',
    orient: { kind: 'cross', up: 'Anterior', down: 'Posterior', left: 'Inferior', right: 'Superior' },
    echo: { ...SUBCOSTAL, marker: 'About 12 o’clock, toward the patient’s head', howTo: 'From the subcostal IVC view, angle toward the patient’s left until the aorta lies along the screen' },
  },
  [
    liver([[132, 300], [190, 220], [262, 156], [320, 110], [372, 116], [450, 170], [500, 236], [478, 280], [400, 288], [320, 282], [240, 290], [170, 318]]),
    ...tube([[0, 404], [120, 396], [250, 386], [390, 378], [530, 370], [640, 364]], 36, { id: 'abd-ao', name: 'Abdominal aorta', abbr: 'Abd Ao', group: 'vessel', note: N.abdAo, confusableWith: ['sma', 'celiac'] }),
    ...tube([[430, 362], [440, 334], [462, 310]], 12, { id: 'celiac', name: 'Celiac trunk', group: 'vessel', note: N.celiac, confusableWith: ['sma'] }),
    ...tube([[388, 362], [372, 334], [336, 318], [250, 314], [170, 318], [60, 326]], 11, { id: 'sma', name: 'Superior mesenteric artery', abbr: 'SMA', group: 'vessel', note: N.sma, confusableWith: ['celiac', 'abd-ao'] }),
  ],
);

export const subcostalViews: Diagram[] = [sub4cView, subIvcView, subAbdAortaView, subSaxAorticView, subSaxMitralView];
