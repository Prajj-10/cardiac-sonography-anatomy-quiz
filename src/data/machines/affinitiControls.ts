import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, line, ring, rrect, spread } from './shapes';

/** Philips Affiniti 70 — soft keys and the trackball pod, close up.
 *
 *  The panel view treats these as two clusters. This one takes them apart,
 *  because the individual keys are what the cross-machine questions pair with
 *  a GE control, and because the soft key idea — a knob whose job is named by
 *  the screen above it — is the single most transferable thing on the console.
 */

// Soft key row, with its labels above and the page indicator above that.
const PAGE = { x: 422, y: 24, w: 58, h: 26 };
const LABELS = { x: 80, y: 62, w: 740, h: 56 };
const LABEL_XS = spread(6, LABELS.x + 62, LABELS.x + LABELS.w - 62);
const KNOBS = { y: 162, r: 22, xs: spread(7, 130, 770) };
const KNOB_BOX = { x: 100, y: 130, w: 700, h: 64 };

// Trackball arbitration icon, as it appears on the imaging display.
const ARB = { x: 636, y: 206, w: 244, h: 86 };

// The pod itself.
const POD = { x: 240, y: 300, w: 420, h: 340 };
const BALL = { cx: 450, cy: 470, r: 52 };
const COLLAR = 82;
const ANNOT_X = 266;
const ANNOT_YS = spread(4, 322, 556);
const SCAN_X = 524;
const SCAN_YS = spread(3, 330, 528);
const CAP = { w: 112, h: 72 };
const SCAN_CAP = { w: 112, h: 96 };

const EDGE = 'var(--machine-line)';
const KEY = 'var(--machine-key)';
const TILE = 'var(--machine-screen-tile)';

const keyCap = (x: number, y: number, w: number, h: number): Decoration => ({
  d: rrect(x, y, w, h, 9),
  fill: KEY,
  stroke: EDGE,
  strokeWidth: 1.3,
});

const art: Decoration[] = [
  // Bottom edge of the touch screen: page indicator, then the soft key labels.
  { d: rrect(LABELS.x - 12, 14, LABELS.w + 24, LABELS.h + 116, 10), fill: 'var(--machine-screen)', stroke: EDGE, strokeWidth: 1.6 },
  { d: rrect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, 13), fill: TILE, opacity: 0.6 },
  { d: circle(PAGE.x + 20, PAGE.y + 13, 5), fill: 'var(--machine-ink)' },
  { d: circle(PAGE.x + 38, PAGE.y + 13, 5), fill: 'none', stroke: 'var(--machine-ink)', strokeWidth: 1.4 },
  { d: rrect(LABELS.x, LABELS.y, LABELS.w, LABELS.h, 5), fill: TILE, opacity: 0.45 },
  ...LABEL_XS.slice(1).map((x) => ({
    d: line(x - 62, LABELS.y + 6, x - 62, LABELS.y + LABELS.h - 6),
    stroke: EDGE,
    strokeWidth: 1.1,
  })),

  // The knob row itself, below the screen.
  ...KNOBS.xs.map((cx) => ({ d: circle(cx, KNOBS.y, KNOBS.r), fill: 'var(--machine-knob)', stroke: EDGE, strokeWidth: 1.5 })),
  ...KNOBS.xs.map((cx, i) => ({
    d: circle(cx, KNOBS.y, KNOBS.r - 8),
    fill: i < 2 || i === 5 ? 'var(--hint)' : 'var(--machine-body-dark)',
    opacity: i < 2 || i === 5 ? 0.8 : 1,
  })),

  // Arbitration icon.
  { d: rrect(ARB.x, ARB.y, ARB.w, ARB.h, 6), fill: 'var(--machine-screen)', stroke: EDGE, strokeWidth: 1.4 },
  { d: circle(ARB.x + ARB.w / 2, ARB.y + 34, 15), fill: 'var(--machine-ball)', stroke: EDGE, strokeWidth: 1.2 },
  { d: line(ARB.x + 10, ARB.y + 58, ARB.x + ARB.w - 10, ARB.y + 58), stroke: EDGE, strokeWidth: 1.1 },

  // Pod.
  { d: rrect(POD.x, POD.y, POD.w, POD.h, 56), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.8 },

  // The three button faces around the ball, split by the spokes that separate
  // left, middle and right on the real pod.
  { d: ring(BALL.cx, BALL.cy, COLLAR, BALL.r), fill: KEY, stroke: EDGE, strokeWidth: 1.3 },
  { d: line(BALL.cx - COLLAR, BALL.cy - 34, BALL.cx - BALL.r + 6, BALL.cy - 22), stroke: EDGE, strokeWidth: 1.2 },
  { d: line(BALL.cx + COLLAR, BALL.cy - 34, BALL.cx + BALL.r - 6, BALL.cy - 22), stroke: EDGE, strokeWidth: 1.2 },
  { d: line(BALL.cx, BALL.cy + BALL.r, BALL.cx, BALL.cy + COLLAR), stroke: EDGE, strokeWidth: 1.2 },
  { d: circle(BALL.cx, BALL.cy, BALL.r), fill: 'var(--machine-ball)', stroke: EDGE, strokeWidth: 1.5 },

  ...ANNOT_YS.map((y) => keyCap(ANNOT_X, y, CAP.w, CAP.h)),
  ...SCAN_YS.map((y) => keyCap(SCAN_X, y, SCAN_CAP.w, SCAN_CAP.h)),
];

const txt = (x: number, y: number, text: string, size = 11, weight = 600, fill?: string): ArtLabel => ({
  x,
  y,
  text,
  size,
  anchor: 'middle',
  weight,
  fill: fill ?? 'var(--machine-ink)',
});

const SOFT_LABELS = ['2D Opt', 'Dyn Range', 'Elasto', 'M-mode', 'CPA', 'Loop Length'];
const SOFT_VALUES = ['Gen', '55', '', '', '', '3 sec'];

const artLabels: ArtLabel[] = [
  ...SOFT_LABELS.map((t, i) => txt(LABEL_XS[i], LABELS.y + 22, t, 10)),
  ...SOFT_VALUES.map((t, i) => (t ? txt(LABEL_XS[i], LABELS.y + 40, t, 10, 700, 'var(--hint)') : null)).filter(
    (v): v is ArtLabel => v !== null,
  ),
  txt(450, ARB.y - 10, 'on the imaging display', 9.5, 400),
  txt(ARB.x + ARB.w / 2, ARB.y + 16, 'Update', 9.5),
  txt(ARB.x + 44, ARB.y + 36, 'Prev.', 9.5, 400),
  txt(ARB.x + ARB.w - 44, ARB.y + 36, 'Next', 9.5, 400),
  txt(ARB.x + 62, ARB.y + 72, 'Pan', 9, 400),
  txt(ARB.x + 158, ARB.y + 72, 'Color Box Size', 9, 700, 'var(--hint)'),

  ...['Measure', 'Label', 'Erase', 'Pointer'].map((t, i) => txt(ANNOT_X + CAP.w / 2, ANNOT_YS[i] + 42, t, 10)),
  ...['iSCAN', 'Acquire 1', 'Freeze'].map((t, i) => txt(SCAN_X + SCAN_CAP.w / 2, SCAN_YS[i] + 54, t, 10)),
];

const regions: Region[] = [
  {
    id: 'soft-keys',
    name: 'Soft key controls',
    group: 'navigate',
    d: rrect(KNOB_BOX.x, KNOB_BOX.y, KNOB_BOX.w, KNOB_BOX.h, 32),
    does: 'Selects and sets whichever function is named above each knob',
    note: 'Seven knobs along the top of the control panel. Press to select the function named above it, turn to change that function\'s value. They are generic hardware — what they do is decided by the screen, not by the knob.',
    equivalent: 'ge-logiq-console/rotaries',
    confusableWith: ['soft-key-labels', 'page-indicator', 'trackball'],
  },
  {
    id: 'soft-key-labels',
    name: 'Soft key labels',
    group: 'screen',
    d: rrect(LABELS.x, LABELS.y, LABELS.w, LABELS.h, 5),
    does: 'Names what each of the seven knobs below the screen currently does',
    note: 'The strip along the bottom of the touch screen naming what each knob below it currently does. Touching a label selects that function, exactly as pressing its knob would — the label and the knob are two ways into the same control. Which labels appear depends on the mode, preset, application and probe.',
    task: 'You want to know what the third knob from the left does in this mode.',
    confusableWith: ['soft-keys', 'page-indicator', 'arbitration'],
  },
  {
    id: 'page-indicator',
    name: 'Touch screen page indicator',
    group: 'navigate',
    d: rrect(PAGE.x - 6, PAGE.y - 6, PAGE.w + 12, PAGE.h + 12, 16),
    does: 'Moves to the next page of controls for this mode',
    note: 'The dots showing there is more than one page of controls for this mode, and which page you are on. Touch it to move to the next page. A control you cannot find is usually on the page you have not looked at.',
    task: 'The control you need is not among the ones currently shown on the touch screen.',
    equivalent: 'ge-logiq-touch-panel/page',
    confusableWith: ['soft-key-labels', 'soft-keys', 'arbitration'],
  },
  {
    id: 'trackball-buttons',
    name: 'Trackball buttons',
    group: 'navigate',
    d: ring(BALL.cx, BALL.cy, COLLAR + 6, BALL.r),
    does: 'Anchors, completes or restarts whatever the current task needs',
    note: 'Three buttons around the ball. In menus, either the left or the right selects what the pointer is on. During measurement the defaults are left to switch between anchor points, middle to complete the measurement, and right to switch anchors or start a new one depending on the preset.',
    equivalent: 'ge-logiq-console/trackball',
    confusableWith: ['trackball', 'arbitration', 'soft-keys'],
  },
  {
    id: 'trackball',
    name: 'Trackball',
    group: 'navigate',
    d: circle(BALL.cx, BALL.cy, BALL.r),
    does: 'Moves the pointer, caliper, colour box or region of interest',
    note: 'Moves the pointer, the caliper, the colour box, the region of interest — whatever the current task has handed it. Massively overloaded, which is exactly why the arbitration icon exists.',
    equivalent: 'ge-logiq-console/trackball',
    confusableWith: ['trackball-buttons', 'arbitration', 'measure'],
  },
  {
    id: 'arbitration',
    name: 'Trackball arbitration icon',
    group: 'screen',
    d: rrect(ARB.x, ARB.y, ARB.w, ARB.h, 6),
    does: 'Names what the trackball and each of its buttons will do right now',
    note: 'The readout on the imaging display naming what the trackball and each of its buttons will do right now, updating as your task changes. The highlighted entry is the live one. Check it before pressing rather than after — it is the difference between resizing the colour box and starting a new measurement.',
    task: 'You are not sure what the trackball buttons are set to do at this moment.',
    equivalent: 'ge-logiq-monitor/trackball-status',
    confusableWith: ['soft-key-labels', 'trackball-buttons', 'page-indicator'],
  },
  {
    id: 'measure',
    name: 'Measure',
    group: 'measure',
    d: rrect(ANNOT_X, ANNOT_YS[0], CAP.w, CAP.h, 9),
    does: 'Puts calipers on the image',
    note: 'Puts calipers on the image. The trackball moves them and the trackball buttons anchor and complete — which button does which is in the arbitration icon, and is configurable in the analysis setups.',
    task: 'You need the distance between two points on a frozen image.',
    equivalent: 'ge-logiq-console/measure',
    confusableWith: ['label', 'erase', 'pointer'],
  },
  {
    id: 'label',
    name: 'Label',
    group: 'measure',
    d: rrect(ANNOT_X, ANNOT_YS[1], CAP.w, CAP.h, 9),
    does: 'Adds text to the image, typed or from the stored library',
    note: 'Adds text to the image, either typed or from the stored library. Annotating a non-standard view is what stops a reviewer from having to guess where it was taken from.',
    task: 'You want to write "off-axis" on this image before storing it.',
    equivalent: 'ge-logiq-console/comment',
    confusableWith: ['measure', 'erase', 'pointer'],
  },
  {
    id: 'erase',
    name: 'Erase',
    group: 'measure',
    d: rrect(ANNOT_X, ANNOT_YS[2], CAP.w, CAP.h, 9),
    does: 'Removes the annotation and measurements from the current image',
    note: 'Removes the annotation and measurements you have added to the current image. It clears the overlay, not the image itself and not anything already acquired.',
    task: 'The image is cluttered with calipers and text from a previous attempt.',
    equivalent: 'ge-logiq-console/clear',
    confusableWith: ['label', 'measure', 'pointer'],
  },
  {
    id: 'pointer',
    name: 'Pointer',
    group: 'measure',
    d: rrect(ANNOT_X, ANNOT_YS[3], CAP.w, CAP.h, 9),
    does: 'Places an arrow, and acts as the general pointer in menus',
    note: 'Gives you an arrow to place with the trackball, and the general-purpose pointer for menus. For drawing attention to one structure without covering the image in text.',
    equivalent: 'ge-logiq-console/arrow',
    confusableWith: ['label', 'erase', 'measure'],
  },
  {
    id: 'iscan',
    name: 'iSCAN',
    group: 'gain',
    d: rrect(SCAN_X, SCAN_YS[0], SCAN_CAP.w, SCAN_CAP.h, 9),
    does: 'Sets image brightness automatically in one press',
    note: 'One press and the system sets image brightness for you. A good first move on a difficult patient — then fix what it could not know about with the TGC sliders, which is usually the far field.',
    task: 'You want the system to take one automatic pass at the brightness before you adjust anything by hand.',
    equivalent: 'ge-logiq-console/auto-optimize',
    confusableWith: ['freeze', 'acquire1', 'measure'],
  },
  {
    id: 'acquire1',
    name: 'Acquire 1',
    group: 'capture',
    d: rrect(SCAN_X, SCAN_YS[1], SCAN_CAP.w, SCAN_CAP.h, 9),
    does: 'Stores the current frame, or a loop if pressed while still live',
    note: 'Stores to the study. For a still: freeze, scroll the trackball to the frame you want, then Acquire. For a loop: set the loop length on its soft key and press Acquire while still scanning live, without freezing first.',
    task: 'You want a three-beat loop of this apical four chamber rather than one frame.',
    equivalent: 'ge-logiq-console/print-keys',
    confusableWith: ['freeze', 'iscan', 'pointer'],
  },
  {
    id: 'freeze',
    name: 'Freeze',
    group: 'capture',
    d: rrect(SCAN_X, SCAN_YS[2], SCAN_CAP.w, SCAN_CAP.h, 9),
    does: 'Stops live imaging and hands the cine buffer to the trackball',
    note: 'Stops live imaging, and the trackball then scrolls the cine buffer so you can pick the exact frame. It also stops a loop playing during review. Press again to return to live.',
    task: 'You have the view you want and need to stop the image to pick the best frame.',
    equivalent: 'ge-logiq-console/freeze',
    confusableWith: ['acquire1', 'iscan', 'trackball'],
  },
];

export const affinitiControls: Diagram = {
  id: 'affiniti-controls',
  name: 'Philips Affiniti 70 · soft keys & trackball',
  subtitle: 'The two clusters your hands live on, key by key',
  orientation:
    'Two close-ups. At the top, the bottom edge of the touch screen with the soft key labels on it and the row of knobs underneath — each knob does whatever the label directly above it says, so the same seven knobs are different controls in every mode. Below, the trackball pod: annotation keys stacked on the left, the ball with its three buttons in the middle, and iSCAN, Acquire and Freeze on the right. The small panel between them is the arbitration icon as it appears on the imaging display, which always names what the trackball buttons are currently doing.',
  viewBox: '0 0 900 680',
  labelSize: 20,
  section: 'machine',
  machine: 'Philips Affiniti 70',
  art,
  artLabels,
  regions,
};
