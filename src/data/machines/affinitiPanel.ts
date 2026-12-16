import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, line, rrect, spread } from './shapes';

/** Philips Affiniti 70 control panel.
 *
 *  Philips groups its keys into pods where GE spreads them across the deck, so
 *  the clusters are the unit worth learning: the four annotation keys travel
 *  together, and so do iSCAN, Acquire and Freeze. The close-up view takes those
 *  two pods apart key by key.
 */

const PANEL = { x: 40, y: 36, w: 920, h: 724 };
const TOUCH = { x: 210, y: 68, w: 580, h: 250 };
const POWER = { cx: 128, cy: 352, r: 22 };
const SLEEP = { cx: 128, cy: 424, r: 22 };

const SOFT = { y: 392, r: 20, xs: spread(7, 250, 730) };
const SOFT_BOX = { x: 220, y: 362, w: 540, h: 60 };

const MODE = { y: 478, w: 62, h: 40, xs: spread(5, 330, 690) };
const MODE_BOX = { x: 292, y: 454, w: 436, h: 48 };

const TGC = { x: 96, y: 518, w: 148, h: 194 };
const TGC_ROWS = spread(8, TGC.y + 18, TGC.y + TGC.h - 18);

const ANNOT = { x: 300, y: 540, w: 112, h: 196 };
const BALL_POD = { x: 424, y: 540, w: 176, h: 196 };
const SCAN_POD = { x: 612, y: 540, w: 112, h: 196 };
const DEPTH_POD = { x: 762, y: 560, w: 192, h: 160 };
const ZOOM = { cx: 800, cy: 500, r: 26 };
const SUPPORT = { x: 856, y: 344, w: 90, h: 52 };

const EDGE = 'var(--machine-line)';
const KEY = 'var(--machine-key)';

const pod = (r: { x: number; y: number; w: number; h: number }): Decoration => ({
  d: rrect(r.x, r.y, r.w, r.h, 14),
  fill: 'var(--machine-body-dark)',
  stroke: EDGE,
  strokeWidth: 1.4,
});

const keyCap = (x: number, y: number, w: number, h: number, r = 7): Decoration => ({
  d: rrect(x, y, w, h, r),
  fill: KEY,
  stroke: EDGE,
  strokeWidth: 1.2,
});

const ANNOT_YS = spread(4, ANNOT.y + 10, ANNOT.y + ANNOT.h - 54);
const SCAN_YS = spread(3, SCAN_POD.y + 12, SCAN_POD.y + SCAN_POD.h - 72);
const DEPTH_CELLS = [
  { x: DEPTH_POD.x + 12, y: DEPTH_POD.y + 12, label: 'Depth' },
  { x: DEPTH_POD.x + 104, y: DEPTH_POD.y + 12, label: 'Focus' },
  { x: DEPTH_POD.x + 12, y: DEPTH_POD.y + 66, label: 'Acquire 2' },
  { x: DEPTH_POD.x + 104, y: DEPTH_POD.y + 66, label: 'Acquire 3' },
  { x: DEPTH_POD.x + 12, y: DEPTH_POD.y + 116, label: 'Dual' },
];

const art: Decoration[] = [
  { d: rrect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 60), fill: 'var(--machine-body)', stroke: EDGE, strokeWidth: 2 },

  // Touch screen.
  { d: rrect(TOUCH.x - 10, TOUCH.y - 10, TOUCH.w + 20, TOUCH.h + 20, 18), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.6 },
  { d: rrect(TOUCH.x, TOUCH.y, TOUCH.w, TOUCH.h, 8), fill: 'var(--machine-screen)' },
  ...spread(4, TOUCH.x + 24, TOUCH.x + TOUCH.w - 140).flatMap((x) =>
    spread(2, TOUCH.y + 60, TOUCH.y + 140).map((y) => ({
      d: rrect(x, y, 116, 44, 5),
      fill: 'var(--machine-screen-tile)',
    })),
  ),
  { d: rrect(TOUCH.x + 10, TOUCH.y + 10, TOUCH.w - 20, 34, 4), fill: 'var(--machine-screen-tile)', opacity: 0.6 },

  // Power and sleep.
  { d: circle(POWER.cx, POWER.cy, POWER.r), fill: KEY, stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(POWER.cx, POWER.cy, POWER.r - 8), fill: 'none', stroke: 'var(--good)', strokeWidth: 2 },
  { d: circle(SLEEP.cx, SLEEP.cy, SLEEP.r), fill: KEY, stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(SLEEP.cx, SLEEP.cy, SLEEP.r - 8), fill: 'none', stroke: EDGE, strokeWidth: 2 },

  // Soft key knob row.
  ...SOFT.xs.map((cx) => ({ d: circle(cx, SOFT.y, SOFT.r), fill: 'var(--machine-knob)', stroke: EDGE, strokeWidth: 1.4 })),
  ...SOFT.xs.map((cx, i) => ({
    d: circle(cx, SOFT.y, SOFT.r - 7),
    fill: i < 2 || i === 5 ? 'var(--hint)' : 'var(--machine-body-dark)',
    opacity: i < 2 || i === 5 ? 0.75 : 1,
  })),

  // Imaging mode key row.
  ...MODE.xs.map((cx) => keyCap(cx - MODE.w / 2, MODE.y - MODE.h / 2, MODE.w, MODE.h, 9)),

  // TGC sliders.
  { d: rrect(TGC.x, TGC.y, TGC.w, TGC.h, 10), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.4 },
  ...TGC_ROWS.map((y) => ({ d: line(TGC.x + 14, y, TGC.x + TGC.w - 14, y), stroke: EDGE, strokeWidth: 1.4 })),
  ...TGC_ROWS.map((y, i) => ({
    d: circle(TGC.x + 24 + [12, 30, 48, 62, 74, 82, 88, 92][i], y, 7),
    fill: 'var(--machine-knob)',
    stroke: EDGE,
    strokeWidth: 1,
  })),

  // Pods.
  pod(ANNOT),
  ...ANNOT_YS.map((y) => keyCap(ANNOT.x + 10, y, ANNOT.w - 20, 40)),
  pod(BALL_POD),
  { d: circle(BALL_POD.x + BALL_POD.w / 2, BALL_POD.y + BALL_POD.h / 2, 62), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.4 },
  { d: circle(BALL_POD.x + BALL_POD.w / 2, BALL_POD.y + BALL_POD.h / 2, 40), fill: 'var(--machine-ball)', stroke: EDGE, strokeWidth: 1.2 },
  pod(SCAN_POD),
  ...SCAN_YS.map((y) => keyCap(SCAN_POD.x + 10, y, SCAN_POD.w - 20, 58)),
  pod(DEPTH_POD),
  ...DEPTH_CELLS.map((c) => keyCap(c.x, c.y, 76, 40)),

  { d: circle(ZOOM.cx, ZOOM.cy, ZOOM.r), fill: 'var(--machine-knob)', stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(ZOOM.cx, ZOOM.cy, ZOOM.r - 9), fill: 'var(--machine-body-dark)' },
  keyCap(SUPPORT.x, SUPPORT.y, SUPPORT.w, SUPPORT.h, 10),
];

const txt = (x: number, y: number, text: string, size = 10.5, weight = 600): ArtLabel => ({
  x,
  y,
  text,
  size,
  anchor: 'middle',
  weight,
  fill: 'var(--machine-ink)',
});

const artLabels: ArtLabel[] = [
  txt(POWER.cx, POWER.cy + POWER.r + 13, 'On / Off', 9.5),
  txt(SLEEP.cx, SLEEP.cy + SLEEP.r + 13, 'Sleep', 9.5),
  txt((SOFT.xs[0] + SOFT.xs[6]) / 2, SOFT.y - SOFT.r - 12, 'Soft key controls', 10),
  ...['CPA', 'PW', '2D', 'Color', '3D'].map((t, i) => txt(MODE.xs[i], MODE.y + 4, t, 11.5)),
  txt(TGC.x + TGC.w / 2, TGC.y - 8, 'TGC', 10),
  ...['Measure', 'Label', 'Erase', 'Pointer'].map((t, i) => txt(ANNOT.x + ANNOT.w / 2, ANNOT_YS[i] + 24, t, 9.5)),
  ...['iSCAN', 'Acquire 1', 'Freeze'].map((t, i) => txt(SCAN_POD.x + SCAN_POD.w / 2, SCAN_YS[i] + 33, t, 9.5)),
  ...DEPTH_CELLS.map((c) => txt(c.x + 38, c.y + 24, c.label, 9)),
  txt(ZOOM.cx, ZOOM.cy + ZOOM.r + 13, 'Zoom', 9.5),
  txt(SUPPORT.x + SUPPORT.w / 2, SUPPORT.y + 31, 'Support', 10),
];

const regions: Region[] = [
  {
    id: 'touch-screen',
    name: 'Touch screen',
    group: 'screen',
    d: rrect(TOUCH.x, TOUCH.y, TOUCH.w, TOUCH.h, 8),
    does: 'Shows the workflow keys, connected probes and current mode controls',
    note: 'Carries the workflow keys, the connected probes with their presets, and the controls for whatever mode is live. The soft key labels along its bottom edge belong to the row of knobs directly below the screen.',
    equivalent: 'ge-logiq-console/touch-panel',
    confusableWith: ['soft-key-controls', 'mode-controls'],
  },
  {
    id: 'power',
    name: 'On/Off control',
    group: 'navigate',
    d: circle(POWER.cx, POWER.cy, POWER.r + 6),
    does: 'Powers the system up and down',
    note: 'Powers the system up and down. For a gap between patients use sleep instead — a full boot is slow, and the machine is perfectly happy left asleep.',
    equivalent: 'ge-logiq-console/power',
    confusableWith: ['sleep', 'support', 'zoom'],
  },
  {
    id: 'sleep',
    name: 'Sleep mode control',
    group: 'navigate',
    d: circle(SLEEP.cx, SLEEP.cy, SLEEP.r + 6),
    does: 'Drops the system into standby with the exam intact',
    note: 'Drops the system into standby with the exam intact and wakes it in seconds. The right key between patients on a busy list.',
    task: 'You are leaving the machine for twenty minutes and want it to wake up instantly.',
    confusableWith: ['power', 'support', 'zoom'],
  },
  {
    id: 'soft-key-controls',
    name: 'Soft key controls',
    group: 'navigate',
    d: rrect(SOFT_BOX.x, SOFT_BOX.y, SOFT_BOX.w, SOFT_BOX.h, 30),
    does: 'Drives whichever function the screen names directly above each knob',
    note: 'Seven knobs under the touch screen, each belonging to the label printed directly above it. Touch the label or press the knob to select the function; turn the knob to change its value. Which seven functions they are depends entirely on the mode you are in.',
    equivalent: 'ge-logiq-console/rotaries',
    confusableWith: ['mode-controls', 'tgc', 'touch-screen'],
  },
  {
    id: 'mode-controls',
    name: 'Imaging mode controls',
    group: 'mode',
    d: rrect(MODE_BOX.x, MODE_BOX.y, MODE_BOX.w, MODE_BOX.h, 24),
    does: 'Switches imaging mode — CPA, PW, 2D, Colour',
    note: 'CPA, PW, 2D, Color and 3D in one row. 2D is the way back from anywhere — whatever combination of colour and spectral you have built up, pressing 2D returns you to a plain grey-scale image. On these systems 3D is not enabled.',
    task: 'You are in colour and PW and want to get back to a plain two-dimensional image.',
    equivalent: 'ge-logiq-console/b-mode',
    confusableWith: ['soft-key-controls', 'scan-controls', 'tgc'],
  },
  {
    id: 'tgc',
    name: 'TGC slide controls',
    abbr: 'TGC',
    group: 'gain',
    d: rrect(TGC.x, TGC.y, TGC.w, TGC.h, 10),
    does: 'Brightens or darkens one horizontal band of the image at a time',
    note: 'Eight sliders, each brightening one horizontal band of the image, top slider nearest the probe. Use these when brightness is wrong at one depth. When the whole image is wrong, turn the gain knob for that mode instead — or let iSCAN take the first pass.',
    task: 'The near field is washed out but the apex is too dark to see the endocardium.',
    equivalent: 'ge-logiq-console/tgc',
    confusableWith: ['soft-key-controls', 'mode-controls', 'annotation'],
  },
  {
    id: 'annotation',
    name: 'Measure, label, erase and pointer controls',
    group: 'measure',
    d: rrect(ANNOT.x, ANNOT.y, ANNOT.w, ANNOT.h, 14),
    does: 'Holds the four keys for calipers, text, erasing and the pointer',
    note: 'The four annotation keys, stacked to the left of the trackball: Measure for calipers, Label for text, Erase to clear what you have added, Pointer for an arrow. They travel as a pod, which is why your hand learns the group before the individual keys.',
    equivalent: 'ge-logiq-console/measure',
    confusableWith: ['scan-controls', 'trackball', 'depth-focus'],
  },
  {
    id: 'trackball',
    name: 'Trackball and trackball buttons',
    group: 'navigate',
    d: rrect(BALL_POD.x, BALL_POD.y, BALL_POD.w, BALL_POD.h, 14),
    does: 'Moves the pointer, caliper, colour box or region of interest',
    note: 'The pointing device, with three buttons whose jobs change with the task. During measurement the defaults are left to switch anchor points, middle to complete the measurement, and right to switch anchors or start a new one. The arbitration icon on the display always names what they are doing now.',
    equivalent: 'ge-logiq-console/trackball',
    confusableWith: ['annotation', 'scan-controls', 'depth-focus'],
  },
  {
    id: 'scan-controls',
    name: 'iSCAN, Acquire 1 and Freeze controls',
    group: 'capture',
    d: rrect(SCAN_POD.x, SCAN_POD.y, SCAN_POD.w, SCAN_POD.h, 14),
    does: 'Holds the three keys for optimising, storing and freezing',
    note: 'The pod to the right of the trackball: optimise, store, stop. Three keys that between them cover most of what your right hand does once you have found the view.',
    equivalent: 'ge-logiq-console/freeze',
    confusableWith: ['annotation', 'trackball', 'depth-focus'],
  },
  {
    id: 'depth-focus',
    name: 'Dual, Depth and Focus controls',
    group: 'screen',
    d: rrect(DEPTH_POD.x, DEPTH_POD.y, DEPTH_POD.w, DEPTH_POD.h, 14),
    does: 'Sets the field of view, the focal depth, and side-by-side display',
    note: 'Depth sets the field of view; Focus sets the depth at which the beam is narrowest, marked on screen by an indicator beside the image; Dual puts two images side by side. Put the focus at the structure you are interrogating — lateral resolution is best there and worse everywhere else.',
    task: 'The mitral valve looks soft and you want the beam at its narrowest right at that depth.',
    equivalent: 'ge-logiq-console/joystick',
    confusableWith: ['zoom', 'scan-controls', 'annotation'],
  },
  {
    id: 'zoom',
    name: 'Zoom control',
    group: 'screen',
    d: circle(ZOOM.cx, ZOOM.cy, ZOOM.r + 7),
    does: 'Magnifies a region of interest you position with the trackball',
    note: 'Turn it and a region-of-interest box appears; position it with the trackball, press the middle button to magnify, then turn again to magnify further. Setting it before you freeze gives you a genuine re-scan of the smaller box rather than enlarged pixels.',
    equivalent: 'ge-logiq-console/zoom',
    confusableWith: ['depth-focus', 'support', 'sleep'],
  },
  {
    id: 'support',
    name: 'Support control',
    group: 'navigate',
    d: rrect(SUPPORT.x, SUPPORT.y, SUPPORT.w, SUPPORT.h, 10),
    does: 'Opens a link to the manufacturer customer support',
    note: 'Opens a link to the manufacturer\'s customer support from the machine. Nothing to do with imaging — worth recognising so you do not press it looking for something else.',
    confusableWith: ['power', 'sleep', 'zoom'],
  },
];

export const affinitiPanel: Diagram = {
  id: 'affiniti-panel',
  name: 'Philips Affiniti 70 · control panel',
  subtitle: 'The deck, grouped into the pods your hand learns',
  orientation:
    'The control panel from above. The touch screen sits at the top with the seven soft key knobs in a row directly beneath it, each knob belonging to the label printed above it on screen. Below that runs the imaging mode row — CPA, PW, 2D, Color, 3D. The bottom half is pods: TGC sliders on the far left, then the four annotation keys, the trackball, and the iSCAN / Acquire / Freeze pod, with depth, focus and the spare acquire keys out to the right. Learn the pods, not the individual keys — that is how your hand finds them without looking.',
  viewBox: '0 0 1000 800',
  labelSize: 22,
  section: 'machine',
  machine: 'Philips Affiniti 70',
  art,
  artLabels,
  regions,
};
