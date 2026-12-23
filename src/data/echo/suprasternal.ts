import type { Diagram } from '../../types';
import { art, echoView, type Part } from './build';
import { band, circle, ring, smooth, strip, type Pt } from './geom';
import { N } from './notes';
import { tube } from './shared';

/** The suprasternal window. These two views were not on the worksheets, so
 *  they are drawn from the standard descriptions of the views (the ASE 2019
 *  comprehensive TTE guideline): the arch in its length, then cut across. */

const SUPRASTERNAL = {
  window: 'Suprasternal',
  position: 'In the suprasternal notch, angled down toward the heart — patient supine, a pillow under the shoulders and the chin turned slightly to one side',
};

// ================================================================ long axis of the arch

/** The arch's centre line, from the ascending aorta on the left of the screen
 *  over the top to the descending aorta on the right. Both ends run past the
 *  edge of the sector, so the vessel is cut off there as on the machine.
 *  Points 0–3 are the ascending aorta, 3–6 the arch, 6–9 the descending. */
const AORTA: Pt[] = [
  [150, 580], [170, 450], [200, 340], [244, 262],
  [292, 226], [350, 224], [404, 252],
  [450, 320], [474, 420], [490, 580],
];
const AO_LUMEN = 40;

export const sslaxView: Diagram = echoView(
  {
    id: 'echo-ssn-lax',
    name: 'Suprasternal long axis',
    subtitle: 'The aortic arch in its length, with its three branches',
    orientation:
      'Looking down from the notch, the arch curves over the top of the picture: the ascending aorta comes up on the left of the screen, the descending aorta goes down on the right, and the three head and arm vessels rise from the top of the arch toward the transducer. The right pulmonary artery sits in the curve of the arch, cut across, with the left atrium below it. The view for the arch and for coarctation.',
    orient: { kind: 'cross', up: 'Superior', down: 'Inferior', left: 'Anterior', right: 'Posterior' },
    echo: { ...SUPRASTERNAL, marker: 'About 1 o’clock, toward the patient’s left shoulder, so the plane runs along the arch' },
  },
  [
    // Drawn as one vessel; the three parts are hit regions laid over it, so
    // they join without a seam.
    art(band(AORTA, AO_LUMEN + 10), 'rim'),
    art(band(AORTA, AO_LUMEN), 'vessel'),
    { id: 'asc-ao', name: 'Ascending aorta', abbr: 'Asc Ao', group: 'vessel', tone: 'none',
      note: `${N.ascAo} From the notch it runs toward the transducer, in line with the beam, so it is one of the places CW Doppler for aortic stenosis is taken.`,
      confusableWith: ['arch', 'desc-ao'], d: strip(AORTA, AO_LUMEN, 0, 3) },
    { id: 'arch', name: 'Aortic arch', group: 'vessel', tone: 'none', note: N.arch, confusableWith: ['asc-ao', 'desc-ao'], d: strip(AORTA, AO_LUMEN, 3, 6) },
    { id: 'desc-ao', name: 'Descending aorta', abbr: 'Desc Ao', group: 'vessel', tone: 'none', note: N.descAoArch, confusableWith: ['asc-ao', 'arch'], d: strip(AORTA, AO_LUMEN, 6, 9) },
    ...tube([[276, 222], [266, 180], [258, 146]], 16, { id: 'brachiocephalic', name: 'Brachiocephalic artery', group: 'vessel', note: N.brachiocephalic, confusableWith: ['lcca', 'lsa'] }),
    ...tube([[324, 208], [324, 170], [324, 132]], 14, { id: 'lcca', name: 'Left common carotid artery', abbr: 'LCCA', group: 'vessel', note: N.lcca, confusableWith: ['brachiocephalic', 'lsa'] }),
    ...tube([[374, 220], [384, 186], [392, 152]], 14, { id: 'lsa', name: 'Left subclavian artery', abbr: 'LSA', group: 'vessel', note: N.lsa, confusableWith: ['lcca', 'brachiocephalic'] }),
    art(ring([326, 314], 26, 32), 'rim'),
    { id: 'rpa', name: 'Right pulmonary artery', abbr: 'RPA', group: 'vessel', tone: 'vessel', note: `${N.rpa} Here it is cut across, in the curve of the arch.`, confusableWith: ['la', 'arch'],
      d: circle([326, 314], 26) },
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: `${N.la} In the far field, below the right pulmonary artery.`, confusableWith: ['rpa'],
      d: smooth([[262, 398], [326, 382], [392, 396], [410, 446], [378, 484], [314, 492], [262, 470], [246, 432]]) },
    // The atrial wall: a closed outline under the blood pool, so it shows as
    // an even rim all the way round.
    art(smooth([[256, 390], [326, 373], [399, 388], [419, 446], [384, 494], [314, 501], [255, 478], [237, 432]]), 'rim'),
  ],
);

// ================================================================ short axis

const AO_SAX: Pt = [324, 236];
/** The left brachiocephalic vein over the arch, turning down into the SVC,
 *  which runs on under the right pulmonary artery to the right atrium.
 *  Points 0–3 are the vein, 3–6 the SVC. */
const VEINS: Pt[] = [[440, 162], [372, 158], [304, 168], [262, 194], [244, 236], [236, 290], [234, 330]];
const LA_SAX: Pt = [326, 430];

export const sssaxView: Diagram = echoView(
  {
    id: 'echo-ssn-sax',
    name: 'Suprasternal short axis',
    subtitle: 'The arch cut across, the right pulmonary artery and the left atrium below',
    orientation:
      'The long axis turned a quarter-turn clockwise: the arch is now a circle near the top, with the left brachiocephalic vein crossing above it to the superior vena cava on the left of the screen. The right pulmonary artery runs across the screen beneath the arch, and below it the left atrium with the four pulmonary veins coming in — the "crab" view, the one view that can show all four.',
    orient: { kind: 'cross', up: 'Superior', down: 'Inferior', left: 'Right', right: 'Left' },
    echo: { ...SUPRASTERNAL, marker: 'About 3 o’clock, toward the patient’s left', howTo: 'From the suprasternal long axis, rotate 90° clockwise; tilt further down for the pulmonary veins' },
  },
  [
    art(band(VEINS, 30), 'rim'),
    art(band(VEINS, 20), 'vessel'),
    { id: 'l-brachiocephalic-vein', name: 'Left brachiocephalic vein', group: 'vessel', tone: 'none', note: N.lBrachiocephalicVein, confusableWith: ['svc', 'arch'],
      d: strip(VEINS, 20, 0, 3) },
    { id: 'svc', name: 'Superior vena cava', abbr: 'SVC', group: 'vessel', tone: 'none', note: N.svc, confusableWith: ['l-brachiocephalic-vein', 'rpa'],
      d: strip(VEINS, 20, 3, 5) },
    art(ring(AO_SAX, 34, 41), 'rim'),
    { id: 'arch', name: 'Aortic arch', group: 'vessel', tone: 'vessel', note: `${N.arch} Cut across here, so it is a circle.`, confusableWith: ['rpa', 'svc'], d: circle(AO_SAX, 34) },
    ...tube([[600, 314], [452, 318], [380, 322], [300, 326], [200, 332], [40, 340]], 30, { id: 'rpa', name: 'Right pulmonary artery', abbr: 'RPA', group: 'vessel', note: `${N.rpa} Seen along its length here, passing under the arch toward the right lung.`, confusableWith: ['arch', 'la'] }),
    { id: 'la', name: 'Left atrium', abbr: 'LA', group: 'chamber', tone: 'blood', note: `${N.la} The body of the "crab", with the pulmonary veins as its legs.`, confusableWith: ['rpa'],
      d: smooth([[LA_SAX[0] - 66, LA_SAX[1] - 10], [LA_SAX[0] - 30, LA_SAX[1] - 38], [LA_SAX[0] + 30, LA_SAX[1] - 38], [LA_SAX[0] + 66, LA_SAX[1] - 10],
        [LA_SAX[0] + 62, LA_SAX[1] + 26], [LA_SAX[0] + 24, LA_SAX[1] + 44], [LA_SAX[0] - 24, LA_SAX[1] + 44], [LA_SAX[0] - 62, LA_SAX[1] + 26]]) },
    // Pulmonary veins: the patient's right veins on the left of the screen.
    ...tube([[LA_SAX[0] - 56, LA_SAX[1] - 16], [LA_SAX[0] - 96, LA_SAX[1] - 34], [LA_SAX[0] - 132, LA_SAX[1] - 40]], 14, { id: 'rspv', name: 'Right superior pulmonary vein', abbr: 'RSPV', group: 'vessel', note: N.rspvSsn, confusableWith: ['ripv', 'lspv'] }),
    ...tube([[LA_SAX[0] - 56, LA_SAX[1] + 22], [LA_SAX[0] - 96, LA_SAX[1] + 42], [LA_SAX[0] - 130, LA_SAX[1] + 54]], 14, { id: 'ripv', name: 'Right inferior pulmonary vein', abbr: 'RIPV', group: 'vessel', note: N.ripv, confusableWith: ['rspv', 'lipv'] }),
    ...tube([[LA_SAX[0] + 56, LA_SAX[1] - 16], [LA_SAX[0] + 96, LA_SAX[1] - 34], [LA_SAX[0] + 132, LA_SAX[1] - 40]], 14, { id: 'lspv', name: 'Left superior pulmonary vein', abbr: 'LSPV', group: 'vessel', note: N.lspv, confusableWith: ['lipv', 'rspv'] }),
    ...tube([[LA_SAX[0] + 56, LA_SAX[1] + 22], [LA_SAX[0] + 96, LA_SAX[1] + 42], [LA_SAX[0] + 130, LA_SAX[1] + 54]], 14, { id: 'lipv', name: 'Left inferior pulmonary vein', abbr: 'LIPV', group: 'vessel', note: N.lipv, confusableWith: ['lspv', 'ripv'] }),
    art(band([[LA_SAX[0] - 70, LA_SAX[1] - 14], [LA_SAX[0] - 32, LA_SAX[1] - 46], [LA_SAX[0] + 32, LA_SAX[1] - 46], [LA_SAX[0] + 70, LA_SAX[1] - 14]], 7), 'muscle'),
    art(band([[LA_SAX[0] - 66, LA_SAX[1] + 30], [LA_SAX[0] - 24, LA_SAX[1] + 52], [LA_SAX[0] + 24, LA_SAX[1] + 52], [LA_SAX[0] + 66, LA_SAX[1] + 30]], 7), 'muscle'),
  ] satisfies Part[],
);

export const suprasternalViews: Diagram[] = [sslaxView, sssaxView];
