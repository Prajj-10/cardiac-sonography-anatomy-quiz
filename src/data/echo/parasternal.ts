import type { Diagram } from '../../types';
import { art, echoView, type Part, type ViewSpec } from './build';
import { arc, band, bands, circle, clock, ellipse, ring, ringSeg, smooth, type Pt } from './geom';
import { N } from './notes';
import { aorticValve, lvRing, rvCrescent } from './shared';

const PARASTERNAL_LONG = {
  window: 'Left parasternal',
  position: 'Left sternal edge, 3rd–4th intercostal space, patient in left lateral decubitus',
};
export const PARASTERNAL_SHORT = {
  ...PARASTERNAL_LONG,
  marker: 'Toward the left shoulder, about 1–2 o’clock — rotated 90° clockwise from PLAX',
};

// ================================================================ PLAX

export const PLAX_SPEC: ViewSpec = {
  id: 'echo-plax',
  name: 'PLAX',
  subtitle: 'Parasternal long axis — the opening view of a standard study',
  orientation:
    'Anterior is at the top and the apex is off to the left. Working down from the transducer: the RV and its outflow tract, then the septum running up into the front wall of the aorta, then the LV with the mitral valve opening into it, then the left atrium. Below everything, the bright posterior pericardium and the descending aorta in cross section.',
  orient: { kind: 'cross', up: 'Anterior', down: 'Posterior', left: 'Inferior', right: 'Superior' },
  echo: { ...PARASTERNAL_LONG, marker: 'Toward the right shoulder, about 10–11 o’clock' },
};

export const PLAX_PARTS: Part[] = [
  // Chambers.
  { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: N.rv, confusableWith: ['rvot', 'lv'],
    d: smooth([[150, 250], [200, 190], [280, 182], [330, 184], [330, 238], [260, 262], [180, 296], [140, 300]]) },
  { id: 'rvot', name: 'Right ventricular outflow tract', abbr: 'RVOT', group: 'chamber', tone: 'blood', note: N.rvot, confusableWith: ['rv', 'lvot'],
    d: smooth([[330, 184], [420, 186], [470, 200], [500, 240], [470, 252], [400, 250], [330, 240]]) },
  { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['la', 'lvot', 'rv'],
    d: smooth([[92, 372], [178, 322], [252, 288], [300, 278], [340, 322], [345, 412], [285, 432], [190, 436], [100, 428]]) },
  { id: 'lvot', name: 'Left ventricular outflow tract', abbr: 'LVOT', group: 'chamber', tone: 'blood', note: N.lvot, confusableWith: ['lv-inflow', 'aortic-root', 'rvot'],
    d: smooth([[292, 276], [338, 262], [350, 300], [340, 326], [300, 318]]) },
  { id: 'lv-inflow', name: 'Left ventricular inflow tract', group: 'chamber', tone: 'blood', note: N.lvInflow, confusableWith: ['lvot', 'la'],
    d: smooth([[336, 334], [352, 352], [350, 402], [330, 414], [312, 394], [318, 352]]) },
  { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['lv', 'desc-ao', 'aortic-root'],
    d: smooth([[356, 330], [410, 330], [468, 338], [494, 378], [470, 420], [405, 432], [360, 420], [348, 376]]) },

  // Aorta.
  art(band([[322, 250], [380, 246], [440, 248], [540, 234]], 8), 'bright'),
  art(band([[352, 316], [400, 320], [455, 318], [540, 302]], 8), 'bright'),
  { id: 'aortic-root', name: 'Aortic root', group: 'vessel', tone: 'blood', note: N.aoRoot, confusableWith: ['asc-ao', 'lvot', 'la'],
    d: smooth([[340, 262], [380, 253], [430, 254], [458, 262], [458, 308], [430, 314], [380, 316], [350, 306]]) },
  { id: 'asc-ao', name: 'Ascending aorta', group: 'vessel', tone: 'blood', note: N.ascAo, confusableWith: ['aortic-root', 'desc-ao'],
    d: smooth([[460, 258], [540, 244], [545, 298], [460, 310]]) },
  { id: 'rcc', name: 'Right coronary cusp', abbr: 'RCC', group: 'valve', tone: 'valve', confusableWith: ['ncc', 'amvl'],
    note: `${N.rcc} In PLAX it is the anterior cusp, at the top of the root.`, d: band([[372, 252], [386, 270], [392, 282]], [6, 3]) },
  { id: 'ncc', name: 'Non-coronary cusp', abbr: 'NCC', group: 'valve', tone: 'valve', confusableWith: ['rcc', 'pmvl'],
    note: `${N.ncc} In PLAX it is the posterior cusp, at the bottom of the root.`, d: band([[372, 316], [386, 298], [392, 288]], [6, 3]) },

  // Walls and pericardium.
  { id: 'ant-peri', name: 'Anterior pericardium', group: 'neighbour', tone: 'bright', note: N.antPeri, confusableWith: ['post-peri', 'ant-rv-wall'],
    d: band([[200, 158], [320, 150], [440, 158]], 5) },
  { id: 'ant-rv-wall', name: 'Anterior wall of the right ventricle', group: 'wall', tone: 'muscle', confusableWith: ['ant-ivs', 'ant-peri'],
    note: `${N.antRvWall} Measured here or from the subcostal window.`, d: band([[190, 176], [320, 168], [450, 176]], 12) },
  { id: 'ant-ivs', name: 'Anterior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: N.antIvs, confusableWith: ['inferolat-wall', 'ant-rv-wall'],
    d: band([[95, 350], [180, 306], [255, 272], [322, 250]], 18) },
  { id: 'inferolat-wall', name: 'Inferolateral wall of the left ventricle', group: 'wall', tone: 'muscle', note: N.infLatLvWall, confusableWith: ['ant-ivs', 'post-peri'],
    d: band([[80, 446], [190, 454], [280, 450], [344, 434]], 20) },
  art(band([[344, 432], [405, 446], [475, 432], [505, 385], [498, 340]], 8), 'muscle'),
  { id: 'post-peri', name: 'Posterior pericardium', group: 'neighbour', tone: 'bright', note: N.postPeri, confusableWith: ['ant-peri', 'inferolat-wall'],
    d: band([[60, 476], [190, 482], [300, 476], [400, 464], [520, 454], [610, 450]], 6) },

  // Mitral apparatus.
  { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', confusableWith: ['pmvl', 'rcc'],
    note: `${N.amvl} In PLAX its hinge is continuous with the back wall of the aorta.`, d: band([[352, 318], [333, 345], [306, 376]], [6, 3.5]) },
  { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl', 'ncc'],
    d: band([[344, 428], [330, 410], [314, 400]], [6, 3.5]) },
  { id: 'chordae', name: 'Chordae tendineae', group: 'apparatus', tone: 'valve', note: N.chordae, confusableWith: ['pm-pap', 'pmvl'],
    d: bands(band([[306, 376], [266, 396], [238, 410]], 2.5), band([[314, 400], [272, 410], [242, 418]], 2.5)) },
  { id: 'pm-pap', name: 'Posteromedial papillary muscle', group: 'apparatus', tone: 'muscle', note: N.pmPap, confusableWith: ['chordae', 'inferolat-wall'],
    d: smooth([[206, 430], [214, 410], [236, 404], [252, 416], [242, 432], [218, 438]]) },

  // Behind the heart.
  art(ring([346, 447], 9, 13), 'rim'),
  { id: 'coronary-sinus', name: 'Coronary sinus', group: 'vessel', tone: 'vessel', note: N.coronarySinus, confusableWith: ['desc-ao'],
    d: circle([346, 447], 9) },
  art(ring([394, 496], 20, 26), 'rim'),
  { id: 'desc-ao', name: 'Descending thoracic aorta', group: 'vessel', tone: 'vessel', note: N.descAo, confusableWith: ['coronary-sinus', 'la'],
    d: circle([394, 496], 20) },
];

export const plaxView: Diagram = echoView(PLAX_SPEC, PLAX_PARTS);

// ================================================================ RV inflow

export const rvInflowView: Diagram = echoView(
  {
    id: 'echo-rv-inflow',
    name: 'RV inflow',
    subtitle: 'The right heart from the parasternal window',
    orientation:
      'The RV at the top and the RA below, with the tricuspid valve between them and the IVC running into the atrium from the lower left. The one view that shows the posterior tricuspid leaflet — A4C shows the septal and anterior leaflets instead.',
    orient: { kind: 'x', upLeft: 'Inferior', upRight: 'Anterior', downLeft: 'Posterior', downRight: 'Superior' },
    echo: {
      ...PARASTERNAL_LONG,
      marker: 'Toward the right shoulder, about 10–11 o’clock',
      howTo: 'From PLAX, angle the transducer inferiorly and medially, toward the right hip',
    },
  },
  [
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: N.rv, confusableWith: ['ra', 'rv-inflow'],
      d: smooth([[300, 160], [350, 166], [384, 214], [378, 284], [360, 306], [280, 306], [262, 262], [270, 196]]) },
    { id: 'rv-inflow', name: 'Right ventricular inflow tract', group: 'chamber', tone: 'blood', note: N.rvInflow, confusableWith: ['rv', 'ra'],
      d: smooth([[276, 300], [364, 300], [350, 334], [292, 334]]) },
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['rv', 'ivc'],
      d: smooth([[262, 336], [300, 326], [372, 332], [400, 372], [372, 428], [300, 438], [250, 412], [240, 366]]) },
    art(band([[372, 326], [404, 372], [376, 436], [300, 448], [244, 420]], 9), 'muscle'),
    { id: 'ant-rv-wall', name: 'Anterior RV wall', group: 'wall', tone: 'muscle', note: N.antRvWall, confusableWith: ['inf-rv-wall'],
      d: band([[300, 144], [352, 150], [398, 212], [392, 282], [372, 316]], 12) },
    { id: 'inf-rv-wall', name: 'Inferior RV wall', group: 'wall', tone: 'muscle', note: N.infRvWall, confusableWith: ['ant-rv-wall'],
      d: band([[300, 144], [262, 196], [250, 262], [268, 316]], 12) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['ptvl'],
      d: band([[372, 316], [352, 330], [334, 338]], [6, 3.5]) },
    { id: 'ptvl', name: 'Posterior tricuspid valve leaflet', abbr: 'PTVL', group: 'valve', tone: 'valve', note: N.ptvl, confusableWith: ['atvl'],
      d: band([[268, 316], [288, 330], [304, 338]], [6, 3.5]) },
    art(bands(band([[166, 470], [244, 398]], 7), band([[212, 504], [280, 428]], 7)), 'rim'),
    { id: 'ivc', name: 'Inferior vena cava', abbr: 'IVC', group: 'vessel', tone: 'vessel', note: N.ivc, confusableWith: ['ra'],
      d: smooth([[172, 480], [206, 500], [272, 426], [248, 404]]) },
  ],
);

// ================================================================ RV outflow

// The outflow tract runs diagonally down the sector; build it round a centre
// line so the walls, lumen and valve stay in register.
const OUT0: Pt = [285, 165];
const OUT1: Pt = [355, 262]; // pulmonic valve
const OUT3: Pt = [468, 440];
const OUTN: Pt = [0.833, -0.554]; // normal, toward the anterior wall
const off = (p: Pt, k: number): Pt => [p[0] + OUTN[0] * k, p[1] + OUTN[1] * k];
const mid = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const rvOutflowView: Diagram = echoView(
  {
    id: 'echo-rv-outflow',
    name: 'RV outflow',
    subtitle: 'RVOT, pulmonic valve and main pulmonary artery',
    orientation:
      'The outflow tract runs diagonally down the sector to the pulmonic valve, and the main pulmonary artery continues beyond it. The anterior RVOT wall is the upper edge. This is the view for pulmonic valve Doppler from the parasternal window.',
    orient: { kind: 'x', upLeft: 'Inferior', upRight: 'Anterior', downLeft: 'Posterior', downRight: 'Superior' },
    echo: {
      ...PARASTERNAL_LONG,
      marker: 'Toward the right shoulder, about 10–11 o’clock',
      howTo: 'From PLAX, angle the transducer superiorly and laterally, toward the left shoulder',
    },
  },
  [
    // Aortic root and LV, behind the outflow tract — context only.
    art(band([[200, 260], [235, 318], [290, 340], [325, 318]], 9), 'muscle'),
    { id: 'rvot', name: 'Right ventricular outflow tract', abbr: 'RVOT', group: 'chamber', tone: 'blood', note: N.rvot, confusableWith: ['mpa'],
      d: smooth([off(OUT0, 28), off(mid(OUT0, OUT1, 0.5), 28), off(OUT1, 28), off(OUT1, -28), off(mid(OUT0, OUT1, 0.5), -28), off(OUT0, -28)]) },
    art(band([off(OUT1, 32), off(mid(OUT1, OUT3, 0.5), 32), off(OUT3, 32)], 8), 'rim'),
    art(band([off(OUT1, -32), off(mid(OUT1, OUT3, 0.5), -32), off(OUT3, -32)], 8), 'rim'),
    { id: 'mpa', name: 'Main pulmonary artery', abbr: 'MPA', group: 'vessel', tone: 'vessel', note: N.mpa, confusableWith: ['rvot'],
      d: smooth([off(OUT1, 26), off(mid(OUT1, OUT3, 0.5), 26), off(OUT3, 26), off(OUT3, -26), off(mid(OUT1, OUT3, 0.5), -26), off(OUT1, -26)]) },
    { id: 'rvot-wall', name: 'Anterior RVOT wall', group: 'wall', tone: 'muscle', note: N.rvotWall,
      d: band([off(OUT0, 34), off(mid(OUT0, OUT1, 0.5), 34), off(OUT1, 34)], 10) },
    art(band([off(OUT0, -34), off(mid(OUT0, OUT1, 0.5), -34), off(OUT1, -34)], 10), 'muscle'),
    { id: 'ant-pv', name: 'Anterior pulmonic valve cusp', group: 'valve', tone: 'valve', note: N.antPvCusp, confusableWith: ['right-pv'],
      d: band([off(OUT1, 26), off(mid(OUT1, OUT3, 0.06), 12), off(mid(OUT1, OUT3, 0.09), 3)], [5, 3]) },
    { id: 'right-pv', name: 'Right pulmonic valve cusp', group: 'valve', tone: 'valve', note: N.rightPvCusp, confusableWith: ['ant-pv'],
      d: band([off(OUT1, -26), off(mid(OUT1, OUT3, 0.06), -12), off(mid(OUT1, OUT3, 0.09), -3)], [5, 3]) },
  ],
);

// ================================================================ PSAX at the great-vessel level

const AV: Pt = [300, 300];

function psaxGreatVessels(bifurcation: boolean) {
  const pv = clock(AV, 88, 62);
  const bif: Pt = [452, 352];
  return [
    { id: 'rvot', name: 'Right ventricular outflow tract', abbr: 'RVOT', group: 'chamber' as const, tone: 'blood' as const, note: N.rvot, confusableWith: ['ra', 'mpa'],
      d: smooth([...arc(AV, 118, 282, 410, 9), ...arc(AV, 56, 412, 280, 9)]) },
    art(band(arc(AV, 126, 276, 414, 12), 12), 'muscle'),
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber' as const, tone: 'blood' as const, note: N.ra, confusableWith: ['la', 'rvot'],
      d: smooth([[184, 300], [226, 322], [258, 348], [258, 412], [220, 432], [168, 408], [158, 348]]) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber' as const, tone: 'blood' as const, note: N.la, confusableWith: ['ra', 'mpa'],
      d: smooth([[266, 348], [300, 346], [352, 354], [384, 388], [352, 432], [292, 442], [266, 412]]) },
    art(band([[156, 352], [172, 418], [230, 444], [300, 452], [362, 440], [394, 386], [370, 352]], 9), 'muscle'),
    { id: 'ias', name: 'Interatrial septum', abbr: 'IAS', group: 'septum' as const, tone: 'muscle' as const, note: N.ias,
      d: band([[262, 344], [262, 434]], 8) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve' as const, tone: 'valve' as const, note: N.atvl, confusableWith: ['stvl'],
      d: band([[176, 266], [196, 280], [208, 290]], [6, 3.5]) },
    { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve' as const, tone: 'valve' as const, note: N.stvl, confusableWith: ['atvl'],
      d: band([[240, 270], [228, 282], [218, 292]], [6, 3.5]) },
    ...aorticValve(AV, 40),
    // Main pulmonary artery, continuing past the valve down the right of the screen.
    art(band([pv, [432, 304], bif, ...(bifurcation ? [] : [[470, 410] as Pt])], 54), 'rim'),
    { id: 'mpa', name: 'Main pulmonary artery', abbr: 'MPA', group: 'vessel' as const, tone: 'vessel' as const, note: N.mpa, confusableWith: ['rvot', 'lpa', 'rpa'],
      d: band([pv, [432, 304], bif, ...(bifurcation ? [] : [[470, 410] as Pt])], 44) },
    { id: 'ant-pv', name: 'Anterior pulmonic valve cusp', group: 'valve' as const, tone: 'valve' as const, note: N.antPvCusp, confusableWith: ['right-pv'],
      d: band([[392, 242], [384, 254], [380, 260]], [5, 3]) },
    { id: 'right-pv', name: 'Right pulmonic valve cusp', group: 'valve' as const, tone: 'valve' as const, note: N.rightPvCusp, confusableWith: ['ant-pv'],
      d: band([[364, 276], [372, 266], [376, 262]], [5, 3]) },
    ...(bifurcation
      ? [
          art(band([bif, [498, 392], [536, 436]], 42), 'rim'),
          { id: 'lpa', name: 'Left pulmonary artery', abbr: 'LPA', group: 'vessel' as const, tone: 'vessel' as const, note: N.lpa, confusableWith: ['rpa', 'mpa'],
            d: band([bif, [498, 392], [536, 436]], 32) },
          art(band([bif, [440, 412], [404, 452]], 42), 'rim'),
          { id: 'rpa', name: 'Right pulmonary artery', abbr: 'RPA', group: 'vessel' as const, tone: 'vessel' as const, note: N.rpa, confusableWith: ['lpa', 'mpa'],
            d: band([bif, [440, 412], [404, 452]], 32) },
        ]
      : []),
  ];
}

export const PSAX_GREAT_ORIENT = { kind: 'cross' as const, up: 'Anterior', down: 'Posterior', left: 'Right', right: 'Left' };

export const psaxBifurcationView: Diagram = echoView(
  {
    id: 'echo-psax-bifurcation',
    name: 'PSAX · bifurcation',
    subtitle: 'Short axis at the great vessels, main PA dividing',
    orientation:
      'The aortic valve in cross section in the middle, with the RVOT arching over it from the tricuspid valve on the left to the pulmonic valve on the right. The main pulmonary artery runs down the right of the screen and divides. The atria sit beneath the aorta, the interatrial septum between them.',
    orient: PSAX_GREAT_ORIENT,
    echo: { ...PARASTERNAL_SHORT, howTo: 'From PSAX at the aortic valve, tilt slightly superior until the main PA divides' },
  },
  psaxGreatVessels(true),
);

export const psaxAorticView: Diagram = echoView(
  {
    id: 'echo-psax-aortic',
    name: 'PSAX · aortic valve',
    subtitle: 'Short axis at the aortic valve — the "Mercedes sign"',
    orientation:
      'The aortic valve in the centre, its three closed cusps forming a Y. Everything is named by where it sits round the aorta: RVOT over the top, pulmonic valve at about 2 o’clock, the left atrium below, the right atrium and tricuspid valve to the left. This is where a bicuspid valve is identified.',
    orient: PSAX_GREAT_ORIENT,
    echo: PARASTERNAL_SHORT,
  },
  psaxGreatVessels(false),
);

// ================================================================ PSAX through the LV

const LVC: Pt = [330, 320];

export const psaxMitralView: Diagram = echoView(
  {
    id: 'echo-psax-mitral',
    name: 'PSAX · mitral valve',
    subtitle: 'Short axis of the LV at the mitral valve — the "fish mouth"',
    orientation:
      'The LV as a ring, with the mitral leaflets opening and closing across it like a fish’s mouth — anterior leaflet above, posterior below. The RV wraps round the upper left. The six wall segments are the basal ring of the 17-segment model, named the same way at every short-axis level.',
    orient: PSAX_GREAT_ORIENT,
    echo: PARASTERNAL_SHORT,
  },
  [
    ...rvCrescent(LVC, 92),
    art(circle(LVC, 70), 'blood'),
    { id: 'lvot', name: 'Left ventricular outflow tract', abbr: 'LVOT', group: 'chamber', tone: 'blood', note: N.lvot, confusableWith: ['mv-orifice', 'rv'],
      d: smooth([clock(LVC, 66, 280), clock(LVC, 66, 320), clock(LVC, 66, 0), clock(LVC, 66, 40), clock(LVC, 66, 75), [372, 306], [338, 294], [306, 300], [284, 320]]) },
    { id: 'mv-orifice', name: 'Mitral valve orifice', group: 'chamber', tone: 'none', note: N.mvOrifice, confusableWith: ['lvot'],
      d: ellipse([329, 322], 38, 13, -12) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl'],
      d: band([[288, 324], [306, 306], [338, 300], [370, 310]], 6) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl'],
      d: band([[290, 332], [318, 344], [350, 342], [372, 320]], 6) },
    ...lvRing(LVC, 70, 92),
  ],
);

export const psaxPapillaryView: Diagram = echoView(
  {
    id: 'echo-psax-papillary',
    name: 'PSAX · papillary muscles',
    subtitle: 'Short axis of the LV at the papillary muscles',
    orientation:
      'The mid-ventricle: a round LV with both papillary muscles inside it — anterolateral at about 4 o’clock, posteromedial at about 8. This is the level used to judge wall motion round the whole ring at once, because all three coronary territories pass through it.',
    orient: PSAX_GREAT_ORIENT,
    echo: PARASTERNAL_SHORT,
  },
  [
    ...rvCrescent(LVC, 86),
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['rv'],
      d: circle(LVC, 62) },
    { id: 'al-pap', name: 'Anterolateral papillary muscle', group: 'apparatus', tone: 'muscle', note: N.alPap, confusableWith: ['pm-pap'],
      d: ellipse(clock(LVC, 44, 125), 14, 11, 35) },
    { id: 'pm-pap', name: 'Posteromedial papillary muscle', group: 'apparatus', tone: 'muscle', note: N.pmPap, confusableWith: ['al-pap'],
      d: ellipse(clock(LVC, 44, 232), 14, 11, -35) },
    ...lvRing(LVC, 62, 86),
  ],
);

export const psaxApexView: Diagram = echoView(
  {
    id: 'echo-psax-apex',
    name: 'PSAX · apex',
    subtitle: 'Short axis at the LV apex',
    orientation:
      'Near the apex the LV is a small ring and the RV has dropped away. The apical ring has four segments rather than six — anterior, septal, inferior and lateral — and they are all LAD territory in most hearts.',
    orient: PSAX_GREAT_ORIENT,
    echo: { ...PARASTERNAL_SHORT, howTo: 'From the papillary level, slide or tilt toward the apex until the RV disappears' },
  },
  [
    { id: 'lv-apex-cavity', name: 'LV cavity at the apex', group: 'chamber', tone: 'blood', note: `${N.lvApex} The cavity is small here — a near-obliterated apical cavity in systole is normal.`,
      d: circle([325, 300], 28) },
    { id: 'apex-ant', name: 'Anterior wall at the apex', group: 'wall', tone: 'muscle', note: 'The apical anterior segment. LAD territory.', confusableWith: ['apex-lat', 'apex-septal'],
      d: ringSeg([325, 300], 28, 50, 315.6, 404.4) },
    { id: 'apex-lat', name: 'Lateral wall at the apex', group: 'wall', tone: 'muscle', note: 'The apical lateral segment. LAD in most hearts, sometimes circumflex.', confusableWith: ['apex-ant', 'apex-inf'],
      d: ringSeg([325, 300], 28, 50, 45.6, 134.4) },
    { id: 'apex-inf', name: 'Inferior wall at the apex', group: 'wall', tone: 'muscle', note: 'The apical inferior segment. LAD if it wraps round the apex, otherwise the posterior descending artery.', confusableWith: ['apex-lat', 'apex-septal'],
      d: ringSeg([325, 300], 28, 50, 135.6, 224.4) },
    { id: 'apex-septal', name: 'Septal wall at the apex', abbr: 'IVS', group: 'septum', tone: 'muscle', note: 'The apical septal segment. LAD territory.', confusableWith: ['apex-ant', 'apex-inf'],
      d: ringSeg([325, 300], 28, 50, 225.6, 314.4) },
  ],
);

export const parasternalViews: Diagram[] = [
  plaxView,
  rvInflowView,
  rvOutflowView,
  psaxBifurcationView,
  psaxAorticView,
  psaxMitralView,
  psaxPapillaryView,
  psaxApexView,
];
