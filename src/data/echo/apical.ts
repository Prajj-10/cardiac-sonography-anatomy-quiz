import type { Diagram } from '../../types';
import { art, echoView, type Part, type ViewSpec } from './build';
import { band, circle, ring, smooth, type Pt } from './geom';
import { N } from './notes';
import { tube } from './shared';

export const APICAL = {
  window: 'Apical',
  position: '5th intercostal space, lateral to the breast, over the apex beat — patient in steep left lateral decubitus',
};

export const APEX_UP = { kind: 'cross' as const, up: 'Inferior', down: 'Superior', left: 'Right', right: 'Left' };

/** The four-chamber walls shared by A4C and A5C: the RV on the left of the
 *  screen, LV on the right, apex at the top. */
function ventricles(lvBase: number): Part[] {
  return [
    { id: 'lv-apex', name: 'LV apex', group: 'wall', tone: 'muscle', note: N.lvApex, confusableWith: ['antlat-wall', 'inf-ivs'],
      d: band([[322, 140], [340, 118], [370, 118], [400, 146]], 15) },
    { id: 'antlat-wall', name: 'Anterolateral LV wall', group: 'wall', tone: 'muscle', note: N.antLatLvWall, confusableWith: ['inf-ivs', 'lat-rv-wall'],
      d: band([[400, 148], [425, 215], [434, 285], [424, lvBase]], 15) },
    { id: 'lat-rv-wall', name: 'Lateral RV wall', group: 'wall', tone: 'muscle', note: N.latRvWall, confusableWith: ['antlat-wall', 'inf-ivs'],
      d: band([[318, 168], [285, 182], [250, 232], [236, 296], [240, lvBase]], 9) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['stvl', 'pmvl'],
      d: band([[242, lvBase], [258, lvBase - 24], [268, lvBase - 38]], [6, 3.5]) },
  ];
}

// ================================================================ A4C

/** How much bigger than normal each chamber is drawn: 1 is the normal A4C.
 *  The ventricles widen away from the septum; the atria grow from the middle
 *  of the AV plane. Used for the abnormal-findings views. */
export interface ChamberScale {
  rv?: number;
  lv?: number;
  ra?: number;
  la?: number;
}

/** The A4C parts, with each chamber scaled. At the defaults the numbers come
 *  out exactly as drawn, so the normal view is unchanged. */
export function fourChamberParts({ rv = 1, lv = 1, ra = 1, la = 1 }: ChamberScale = {}): Part[] {
  const R = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [330 + (x - 330) * rv, y]);
  const L = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [330 + (x - 330) * lv, y]);
  const RA = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [330 + (x - 330) * ra, 345 + (y - 345) * ra]);
  const LA = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [330 + (x - 330) * la, 345 + (y - 345) * la]);
  const atria = Math.max(ra, la);
  return [
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: N.rv, confusableWith: ['lv', 'ra'],
      d: smooth(R([[322, 175], [296, 185], [262, 232], [246, 292], [250, 336], [290, 342], [322, 336], [324, 250]])) },
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['rv', 'la'],
      d: smooth(L([[338, 150], [362, 138], [392, 160], [414, 215], [422, 280], [414, 330], [380, 340], [340, 338], [336, 250]])) },
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['la', 'rv'],
      d: smooth(RA([[244, 352], [290, 348], [324, 352], [324, 440], [300, 470], [250, 462], [226, 410]])) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['ra', 'lv'],
      d: smooth(LA([[336, 352], [380, 348], [426, 354], [440, 410], [416, 462], [360, 472], [336, 440]])) },
    art(band(RA([[244, 346], [222, 410], [248, 472], [300, 482], [322, 474]]), 8), 'muscle'),
    art(band(LA([[426, 350], [448, 410], [420, 472], [360, 484], [338, 474]]), 8), 'muscle'),
    { id: 'lv-apex', name: 'LV apex', group: 'wall', tone: 'muscle', note: N.lvApex, confusableWith: ['antlat-wall', 'inf-ivs'],
      d: band(L([[322, 140], [340, 118], [370, 118], [400, 146]]), 15) },
    { id: 'antlat-wall', name: 'Anterolateral LV wall', group: 'wall', tone: 'muscle', note: N.antLatLvWall, confusableWith: ['inf-ivs', 'lat-rv-wall'],
      d: band(L([[400, 148], [425, 215], [434, 285], [424, 342]]), 15) },
    { id: 'lat-rv-wall', name: 'Lateral RV wall', group: 'wall', tone: 'muscle', note: N.latRvWall, confusableWith: ['antlat-wall', 'inf-ivs'],
      d: band(R([[318, 168], [285, 182], [250, 232], [236, 296], [240, 342]]), 9) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['stvl', 'pmvl'],
      d: band(R([[242, 342], [258, 318], [268, 304]]), [6, 3.5]) },
    { id: 'inf-ivs', name: 'Inferior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: `${N.infIvs} The septum seen in A4C.`, confusableWith: ['antlat-wall', 'ias'],
      d: band([[330, 132], [330, 230], [330, 338]], 16) },
    { id: 'moderator-band', name: 'Moderator band', group: 'apparatus', tone: 'muscle', note: N.moderatorBand, confusableWith: ['lat-rv-wall', 'inf-ivs'],
      d: band(R([[324, 210], [295, 226], [262, 244]]), 7) },
    { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve', tone: 'valve', note: N.stvl, confusableWith: ['atvl', 'amvl'],
      d: band([[322, 326], [310, 304], [302, 292]], [6, 3.5]) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl', 'stvl'],
      d: band([[338, 340], [350, 314], [357, 300]], [6, 3.5]) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl', 'atvl'],
      d: band(L([[422, 344], [410, 318], [400, 305]]), [6, 3.5]) },
    { id: 'ias', name: 'Interatrial septum', abbr: 'IAS', group: 'septum', tone: 'muscle', note: N.ias, confusableWith: ['inf-ivs'],
      d: band([[330, 350], [330, 345 + 117 * atria]], 8) },
    ...tube(LA([[350, 476], [352, 548]]), 14, { id: 'rspv', name: 'Right superior pulmonary vein', group: 'vessel', note: N.rspv, confusableWith: ['la'] }),
  ];
}

export const A4C_SPEC: ViewSpec = {
  id: 'echo-a4c',
  name: 'A4C',
  subtitle: 'Apical four chamber — all four chambers, both AV valves',
  orientation:
    'Apex at the top, the right heart on the left of the screen and the left heart on the right. The two AV valves sit side by side across the middle, with the tricuspid hinged a little nearer the apex than the mitral — the offset that tells them apart. The atria are in the far field, the interatrial septum between them.',
  orient: APEX_UP,
  echo: { ...APICAL, marker: 'About 3 o’clock, toward the patient’s left' },
};

export const a4cView: Diagram = echoView(A4C_SPEC, fourChamberParts());

// ================================================================ RV-focused A4C

/** Not on the worksheets: drawn from the standard description of the view
 *  (ASE right heart guideline). The LV apex sits in the middle of the sector
 *  and the RV is opened out to its widest, lateral wall and all. */
export const rvFocusedView: Diagram = echoView(
  {
    id: 'echo-a4c-rv',
    name: 'RV-focused A4C',
    subtitle: 'Apical four chamber centred on the right ventricle',
    orientation:
      'A4C with the transducer moved toward the patient’s left until the right ventricle is at its widest: the LV apex sits in the middle of the sector and the whole RV lateral wall is in view, where a standard A4C often cuts it off. The view for RV size — the basal and mid diameters and the length are measured here — and for TAPSE and tissue Doppler at the lateral tricuspid annulus.',
    orient: APEX_UP,
    echo: { ...APICAL, marker: 'About 3 o’clock, toward the patient’s left', howTo: 'From A4C, slide or rotate the transducer laterally until the RV is at its widest with the LV apex in the middle of the sector' },
  },
  [
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: `${N.rv} Seen at its widest here, so it is the view it is measured in.`, confusableWith: ['lv', 'ra'],
      d: smooth([[326, 156], [290, 166], [242, 208], [212, 268], [204, 330], [246, 344], [300, 346], [336, 342], [334, 250]]) },
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['rv', 'la'],
      d: smooth([[346, 140], [372, 132], [410, 162], [436, 226], [446, 300], [430, 342], [388, 350], [356, 346], [350, 250]]) },
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['la', 'rv'],
      d: smooth([[200, 360], [264, 352], [334, 358], [336, 436], [300, 472], [232, 466], [194, 420]]) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['ra', 'lv'],
      d: smooth([[350, 362], [404, 356], [446, 364], [458, 414], [432, 456], [376, 464], [350, 436]]) },
    art(band([[198, 352], [180, 420], [222, 478], [302, 484], [334, 470]], 8), 'muscle'),
    art(band([[446, 356], [470, 414], [440, 468], [374, 476], [352, 466]], 8), 'muscle'),
    { id: 'lv-apex', name: 'LV apex', group: 'wall', tone: 'muscle', note: N.lvApex, confusableWith: ['inf-ivs', 'lat-rv-wall'],
      d: band([[338, 136], [354, 116], [384, 116], [414, 144]], 15) },
    // Often cut off at the edge of the sector in this view, so drawn but not
    // asked about.
    art(band([[414, 146], [446, 216], [458, 296], [446, 350]], 15), 'muscle'),
    { id: 'lat-rv-wall', name: 'Lateral RV wall', group: 'wall', tone: 'muscle', note: `${N.latRvWall} The whole wall is in view here, base to apex.`, confusableWith: ['inf-ivs', 'moderator-band'],
      d: band([[330, 144], [286, 154], [232, 200], [198, 264], [188, 334], [194, 350]], 10) },
    { id: 'inf-ivs', name: 'Inferior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: N.infIvs, confusableWith: ['lat-rv-wall', 'ias'],
      d: band([[340, 128], [342, 236], [344, 346]], 16) },
    { id: 'moderator-band', name: 'Moderator band', group: 'apparatus', tone: 'muscle', note: N.moderatorBand, confusableWith: ['lat-rv-wall', 'inf-ivs'],
      d: band([[336, 212], [290, 230], [240, 250]], 7) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['stvl', 'pmvl'],
      d: band([[200, 350], [220, 326], [234, 312]], [6, 3.5]) },
    { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve', tone: 'valve', note: N.stvl, confusableWith: ['atvl', 'amvl'],
      d: band([[336, 340], [322, 316], [314, 304]], [6, 3.5]) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl', 'stvl'],
      d: band([[352, 352], [364, 328], [372, 314]], [6, 3.5]) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl', 'atvl'],
      d: band([[442, 354], [430, 330], [420, 318]], [6, 3.5]) },
    { id: 'ias', name: 'Interatrial septum', abbr: 'IAS', group: 'septum', tone: 'muscle', note: N.ias, confusableWith: ['inf-ivs'],
      d: band([[344, 360], [344, 462]], 8) },
  ],
);

// ================================================================ coronary sinus

/** Not on the worksheets: A4C tilted posteriorly, from the standard
 *  description of the view. The left atrium and mitral valve drop out and
 *  the coronary sinus runs across the bottom of the heart into the RA. */
export const coronarySinusView: Diagram = echoView(
  {
    id: 'echo-a4c-cs',
    name: 'Coronary sinus view',
    subtitle: 'Apical coronary sinus view — A4C tilted back, the coronary sinus in its length',
    orientation:
      'A4C with the beam tilted back, behind the mitral valve: the left atrium drops out and the coronary sinus appears in its length, running along the back of the heart in the AV groove from the right of the screen and opening into the right atrium near the tricuspid valve.',
    orient: APEX_UP,
    echo: { ...APICAL, marker: 'About 3 o’clock, toward the patient’s left', howTo: 'From A4C, tilt the beam posteriorly (the tail of the transducer up toward the ceiling) until the left atrium disappears' },
  },
  [
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: N.rv, confusableWith: ['lv', 'ra'],
      d: smooth([[322, 175], [296, 185], [262, 232], [246, 292], [250, 336], [290, 342], [322, 336], [324, 250]]) },
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: `${N.lv} Cut behind the mitral valve here, so no leaflets show.`, confusableWith: ['rv', 'ra'],
      d: smooth([[338, 150], [362, 138], [392, 160], [414, 215], [422, 280], [418, 330], [380, 346], [340, 346], [336, 250]]) },
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['rv', 'coronary-sinus'],
      d: smooth([[244, 352], [290, 348], [324, 354], [328, 420], [300, 466], [250, 462], [226, 410]]) },
    art(band([[244, 346], [222, 410], [248, 472], [300, 478], [330, 440]], 8), 'muscle'),
    // The LV's outer wall is the inferolateral side here rather than the
    // anterolateral, so it is drawn but not asked about.
    art(band([[322, 140], [340, 118], [370, 118], [400, 146], [425, 215], [434, 285], [424, 342]], 15), 'muscle'),
    { id: 'lat-rv-wall', name: 'Lateral RV wall', group: 'wall', tone: 'muscle', note: N.latRvWall, confusableWith: ['inf-ivs'],
      d: band([[318, 168], [285, 182], [250, 232], [236, 296], [240, 342]], 9) },
    { id: 'atvl', name: 'Anterior tricuspid valve leaflet', abbr: 'ATVL', group: 'valve', tone: 'valve', note: N.atvl, confusableWith: ['stvl'],
      d: band([[242, 342], [258, 318], [268, 304]], [6, 3.5]) },
    { id: 'inf-ivs', name: 'Inferior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: N.infIvs, confusableWith: ['antlat-wall'],
      d: band([[330, 132], [330, 230], [330, 344]], 16) },
    { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve', tone: 'valve', note: N.stvl, confusableWith: ['atvl'],
      d: band([[322, 334], [310, 312], [302, 300]], [6, 3.5]) },
    art(band([[338, 354], [380, 356], [420, 348], [432, 334]], 8), 'muscle'),
    ...tube([[478, 366], [440, 382], [392, 392], [348, 398], [314, 404]], 20, {
      id: 'coronary-sinus', name: 'Coronary sinus', abbr: 'CS', group: 'vessel',
      note: `${N.coronarySinus.replace('Seen end-on here; a', 'A')} Seen here in its length, running into the right atrium.`,
      confusableWith: ['ra'],
    }),
  ],
);

// ================================================================ A5C

export const a5cView: Diagram = echoView(
  {
    id: 'echo-a5c',
    name: 'A5C',
    subtitle: 'Apical five chamber — the four chambers plus the LV outflow',
    orientation:
      'A4C tilted forward until the LV outflow tract and aortic valve swing into the middle of the picture — the "fifth chamber". It lines the beam up with LV outflow, which is why it is the view for LVOT and aortic valve Doppler.',
    orient: APEX_UP,
    echo: { ...APICAL, marker: 'About 3 o’clock, with the transducer tilted superiorly (anteriorly)', howTo: 'From A4C, tilt the tail of the transducer down so the beam angles up toward the aortic valve' },
  },
  [
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber', tone: 'blood', note: N.rv, confusableWith: ['lv', 'ra'],
      d: smooth([[322, 175], [296, 185], [262, 232], [246, 292], [250, 330], [290, 334], [320, 320], [324, 250]]) },
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['rv', 'lvot'],
      d: smooth([[340, 150], [362, 138], [392, 160], [414, 215], [420, 280], [408, 332], [370, 342], [350, 330], [338, 250]]) },
    { id: 'lvot', name: 'Left ventricular outflow tract', abbr: 'LVOT', group: 'chamber', tone: 'blood', note: `${N.lvot} The beam is parallel to it here, so this is where LVOT PW Doppler is taken.`, confusableWith: ['asc-ao', 'lv'],
      d: smooth([[330, 316], [358, 320], [358, 368], [330, 368]]) },
    { id: 'ra', name: 'Right atrium', abbr: 'RA', group: 'chamber', tone: 'blood', note: N.ra, confusableWith: ['la', 'rv'],
      d: smooth([[238, 340], [290, 336], [316, 348], [318, 400], [334, 446], [334, 510], [290, 520], [240, 488], [222, 410]]) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['ra', 'asc-ao'],
      d: smooth([[366, 350], [418, 344], [442, 396], [430, 470], [380, 512], [346, 510], [346, 446], [362, 400]]) },
    art(band([[238, 334], [218, 410], [238, 490], [290, 530], [334, 524]], 8), 'muscle'),
    art(band([[420, 338], [450, 396], [438, 474], [384, 524], [346, 524]], 8), 'muscle'),
    art(band([[322, 378], [318, 420], [330, 446], [352, 446], [364, 420], [362, 378]], 9), 'rim'),
    { id: 'asc-ao', name: 'Ascending aorta', abbr: 'Asc Ao', group: 'vessel', tone: 'vessel', note: N.ascAo, confusableWith: ['lvot', 'la'],
      d: smooth([[328, 378], [358, 378], [360, 420], [350, 440], [332, 440], [322, 420]]) },
    ...ventricles(336),
    { id: 'inf-ivs', name: 'Inferior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: N.infIvs, confusableWith: ['antlat-wall', 'ias'],
      d: band([[330, 132], [330, 230], [326, 312]], 16) },
    { id: 'stvl', name: 'Septal tricuspid valve leaflet', abbr: 'STVL', group: 'valve', tone: 'valve', note: N.stvl, confusableWith: ['atvl', 'rcc'],
      d: band([[318, 320], [304, 300], [298, 288]], [6, 3.5]) },
    { id: 'rcc', name: 'Right coronary cusp', abbr: 'RCC', group: 'valve', tone: 'valve', note: `${N.rcc} On the septal side of the valve in A5C.`, confusableWith: ['ncc'],
      d: band([[328, 372], [338, 380], [342, 384]], [5, 3]) },
    { id: 'ncc', name: 'Non-coronary cusp', abbr: 'NCC', group: 'valve', tone: 'valve', note: `${N.ncc} On the mitral side of the valve in A5C.`, confusableWith: ['rcc'],
      d: band([[358, 372], [348, 380], [344, 384]], [5, 3]) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl', 'ncc'],
      d: band([[360, 338], [372, 316], [380, 302]], [6, 3.5]) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl'],
      d: band([[420, 342], [408, 318], [398, 306]], [6, 3.5]) },
    { id: 'ias', name: 'Interatrial septum', abbr: 'IAS', group: 'septum', tone: 'muscle', note: N.ias, confusableWith: ['inf-ivs'],
      d: band([[340, 450], [340, 516]], 8) },
  ],
);

// ================================================================ three-chamber plane

/** The apical long-axis plane. The A3C and apical long axis worksheets are
 *  the same plane with the transducer marker pointed opposite ways (4 o'clock
 *  and 11 o'clock), so one is the mirror image of the other. Drawn once,
 *  mirrored for the second. */
function threeChamber(mirror: boolean): Part[] {
  const m = (p: Pt): Pt => (mirror ? [640 - p[0], p[1]] : p);
  const M = (pts: Pt[]) => pts.map(m);
  return [
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['la', 'lvot'],
      d: smooth(M([[330, 140], [365, 140], [400, 175], [420, 240], [420, 310], [400, 350], [360, 360], [330, 340], [316, 270], [318, 190]])) },
    { id: 'lvot', name: 'Left ventricular outflow tract', abbr: 'LVOT', group: 'chamber', tone: 'blood', note: N.lvot, confusableWith: ['rvot', 'asc-ao'],
      d: smooth(M([[306, 330], [334, 340], [324, 374], [296, 364]])) },
    { id: 'rvot', name: 'Right ventricular outflow tract', abbr: 'RVOT', group: 'chamber', tone: 'blood', note: N.rvot, confusableWith: ['lvot'],
      d: smooth(M([[284, 236], [294, 240], [286, 330], [268, 362], [254, 352], [266, 300]])) },
    art(band(M([[278, 228], [258, 300], [250, 352], [266, 372]]), 8), 'muscle'),
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['lv', 'asc-ao'],
      d: smooth(M([[336, 378], [380, 372], [414, 384], [426, 430], [400, 472], [350, 478], [322, 452], [322, 404]])) },
    art(band(M([[412, 372], [436, 430], [404, 484], [348, 490], [318, 460]]), 8), 'muscle'),
    ...tube(M([[296, 372], [278, 410], [252, 444]]), 34, { id: 'asc-ao', name: 'Ascending aorta', abbr: 'Asc Ao', group: 'vessel', note: N.ascAo, confusableWith: ['lvot', 'la'] }),
    { id: 'lv-apex', name: 'LV apex', group: 'wall', tone: 'muscle', note: N.lvApex, confusableWith: ['ant-ivs', 'inflat-wall'],
      d: band(M([[312, 150], [330, 124], [365, 124], [392, 142]]), 15) },
    { id: 'ant-ivs', name: 'Anterior interventricular septum', abbr: 'IVS', group: 'septum', tone: 'muscle', note: `${N.antIvs} The septum seen in this plane is the anterior one, the same as in PLAX.`, confusableWith: ['inflat-wall', 'lv-apex'],
      d: band(M([[316, 150], [302, 210], [296, 280], [302, 330]]), 16) },
    { id: 'inflat-wall', name: 'Inferolateral LV wall', group: 'wall', tone: 'muscle', note: N.infLatLvWall, confusableWith: ['ant-ivs', 'lv-apex'],
      d: band(M([[376, 132], [414, 170], [434, 240], [434, 320], [414, 366]]), 16) },
    { id: 'rcc', name: 'Right coronary cusp', abbr: 'RCC', group: 'valve', tone: 'valve', note: N.rcc, confusableWith: ['ncc'],
      d: band(M([[290, 360], [298, 370], [302, 376]]), [5, 3]) },
    { id: 'ncc', name: 'Non-coronary cusp', abbr: 'NCC', group: 'valve', tone: 'valve', note: N.ncc, confusableWith: ['rcc', 'amvl'],
      d: band(M([[320, 386], [310, 380], [305, 377]]), [5, 3]) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl', 'ncc'],
      d: band(M([[330, 370], [344, 344], [350, 328]]), [6, 3.5]) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl'],
      d: band(M([[412, 368], [400, 340], [390, 328]]), [6, 3.5]) },
  ];
}

export const a3cView: Diagram = echoView(
  {
    id: 'echo-a3c',
    name: 'A3C',
    subtitle: 'Apical three chamber — LV, LA and the outflow to the aorta',
    orientation:
      'The same plane as PLAX, seen from the apex: LV, left atrium and the outflow into the aorta, with both mitral leaflets and two aortic cusps in view. The septum here is the anterior septum and the opposite wall the inferolateral — the two walls PLAX shows too.',
    orient: APEX_UP,
    echo: { ...APICAL, marker: 'About 4 o’clock — rotated clockwise from A5C, as your worksheet gives it' },
  },
  threeChamber(false),
);

export const apicalLongAxisView: Diagram = echoView(
  {
    id: 'echo-aplax',
    name: 'Apical long axis',
    subtitle: 'The three-chamber plane with the marker toward 11 o’clock',
    orientation:
      'The same structures as A3C, mirror-imaged: the outflow and aorta come off to the right instead of the left, because the transducer marker points the opposite way. Learning both teaches what any image is really telling you — orientation comes from the marker, not from the picture.',
    orient: { kind: 'x', upLeft: 'Inferior', upRight: 'Anterior', downLeft: 'Posterior', downRight: 'Superior' },
    echo: { ...APICAL, marker: 'About 11 o’clock — rotated counterclockwise from A2C' },
  },
  threeChamber(true),
);

// ================================================================ A2C

export const a2cView: Diagram = echoView(
  {
    id: 'echo-a2c',
    name: 'A2C',
    subtitle: 'Apical two chamber — the LV and LA alone, inferior and anterior walls',
    orientation:
      'Rotated from A4C until the right heart drops out: just the LV and the left atrium. The wall on the left of the screen is the inferior wall and the one on the right is the anterior — the two walls A4C cannot show. With A4C it gives the biplane ejection fraction.',
    orient: APEX_UP,
    echo: { ...APICAL, marker: 'About 1 o’clock — rotated counterclockwise from A4C' },
  },
  [
    { id: 'lv', name: 'Left ventricle', abbr: 'LV', group: 'chamber', tone: 'blood', note: N.lv, confusableWith: ['la'],
      d: smooth([[330, 140], [360, 140], [388, 180], [398, 250], [396, 320], [380, 350], [330, 354], [296, 346], [284, 300], [288, 220], [306, 168]]) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: N.la, confusableWith: ['lv'],
      d: smooth([[290, 368], [336, 362], [392, 370], [402, 420], [380, 470], [330, 478], [290, 456], [282, 410]]) },
    art(band([[282, 364], [270, 420], [292, 470], [336, 490], [386, 480], [412, 420], [398, 364]], 8), 'muscle'),
    { id: 'lv-apex', name: 'LV apex', group: 'wall', tone: 'muscle', note: N.lvApex, confusableWith: ['inf-wall', 'ant-wall'],
      d: band([[300, 150], [322, 124], [350, 124], [375, 142]], 15) },
    { id: 'inf-wall', name: 'Inferior LV wall', group: 'wall', tone: 'muscle', note: `${N.infLvWall} On the left of the screen in A2C.`, confusableWith: ['ant-wall', 'lv-apex'],
      d: band([[300, 152], [280, 210], [272, 290], [280, 354]], 16) },
    { id: 'ant-wall', name: 'Anterior LV wall', group: 'wall', tone: 'muscle', note: `${N.antLvWall} On the right of the screen in A2C.`, confusableWith: ['inf-wall', 'lv-apex'],
      d: band([[372, 140], [402, 190], [412, 260], [408, 330], [394, 360]], 16) },
    { id: 'pmvl', name: 'Posterior mitral valve leaflet', abbr: 'PMVL', group: 'valve', tone: 'valve', note: N.pmvl, confusableWith: ['amvl'],
      d: band([[282, 358], [296, 332], [304, 320]], [6, 3.5]) },
    { id: 'amvl', name: 'Anterior mitral valve leaflet', abbr: 'AMVL', group: 'valve', tone: 'valve', note: N.amvl, confusableWith: ['pmvl'],
      d: band([[394, 362], [380, 336], [370, 324]], [6, 3.5]) },
    art(ring([264, 372], 8, 12), 'rim'),
    { id: 'coronary-sinus', name: 'Coronary sinus', group: 'vessel', tone: 'vessel', note: `${N.coronarySinus} In A2C it sits at the left of the AV groove.`, confusableWith: ['la'],
      d: circle([264, 372], 8) },
  ],
);

export const apicalViews: Diagram[] = [a4cView, rvFocusedView, coronarySinusView, a5cView, a3cView, a2cView, apicalLongAxisView];
