import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, rrect } from './shapes';

/** GE LOGIQ S8 touch panel.
 *
 *  The panel is mostly a grammar rather than a set of keys: the same six button
 *  behaviours repeat everywhere, and once you can tell a push button from a
 *  variable button from a greyed-out one, an unfamiliar page stops being
 *  unfamiliar. So the control *types* are quizzed here alongside the fixed
 *  workflow keys down the sides.
 */

const BEZEL = { x: 20, y: 16, w: 960, h: 608 };
const SCREEN = { x: 32, y: 28, w: 936, h: 584 };

const COL_W = 100;
const COL_H = 88;
const LEFT_X = 44;
const RIGHT_X = 856;
const COL_YS = [40, 136, 232, 328, 424];

const TAB = { x: 168, y: 40, w: 180, h: 52 };

// The centre grid, where the six control idioms are demonstrated.
const CELL = { w: 196, h: 68 };
const CELL_XS = [170, 400, 630];
const CELL_YS = [130, 232];

const STATUS = { x: 44, y: 536, w: 912, h: 60 };

const EDGE = 'var(--machine-line)';
const TILE = 'var(--machine-screen-tile)';

const cell = (col: number, rowIdx: number) => ({
  x: CELL_XS[col],
  y: CELL_YS[rowIdx],
  w: CELL.w,
  h: CELL.h,
});

const PUSH = cell(0, 0);
const VARIABLE = cell(1, 0);
const PAGE = cell(2, 0);
const PROGRESS = cell(0, 1);
const MENU = cell(1, 1);
const DISABLED = cell(2, 1);

const tile = (r: { x: number; y: number; w: number; h: number }, fill = TILE, opacity = 1): Decoration => ({
  d: rrect(r.x, r.y, r.w, r.h, 6),
  fill,
  opacity,
  stroke: EDGE,
  strokeWidth: 1.2,
});

const art: Decoration[] = [
  { d: rrect(BEZEL.x, BEZEL.y, BEZEL.w, BEZEL.h, 12), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 2 },
  { d: rrect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 6), fill: 'var(--machine-screen)' },

  // Workflow column down the left.
  ...COL_YS.map((y) => tile({ x: LEFT_X, y, w: COL_W, h: COL_H })),
  // Probe and model column down the right. The second slot is the live probe,
  // so it carries the same green the machine uses for "this is active".
  tile({ x: RIGHT_X, y: COL_YS[0], w: COL_W, h: COL_H }),
  { d: rrect(RIGHT_X, COL_YS[1], COL_W, COL_H, 6), fill: 'var(--good)', opacity: 0.55, stroke: EDGE, strokeWidth: 1.2 },
  tile({ x: RIGHT_X, y: COL_YS[2], w: COL_W, h: COL_H }, TILE, 0.4),
  tile({ x: RIGHT_X, y: COL_YS[3], w: COL_W, h: COL_H }),
  { d: circle(RIGHT_X + COL_W / 2, COL_YS[3] + COL_H / 2, 16), fill: 'var(--machine-knob)', stroke: EDGE, strokeWidth: 1.2 },

  tile(TAB),

  // Centre grid — one example of each control idiom.
  { d: rrect(PUSH.x, PUSH.y, PUSH.w, PUSH.h, 6), fill: 'var(--good)', opacity: 0.6, stroke: EDGE, strokeWidth: 1.2 },
  tile(VARIABLE),
  { d: rrect(VARIABLE.x + VARIABLE.w - 40, VARIABLE.y + 8, 32, VARIABLE.h - 16, 4), fill: 'var(--machine-knob)', opacity: 0.8 },
  tile(PAGE),
  { d: rrect(PAGE.x + 14, PAGE.y + 14, 52, PAGE.h - 28, 4), fill: 'var(--machine-knob)', opacity: 0.8 },
  { d: rrect(PAGE.x + PAGE.w - 66, PAGE.y + 14, 52, PAGE.h - 28, 4), fill: 'var(--machine-knob)', opacity: 0.8 },
  tile(PROGRESS),
  { d: rrect(PROGRESS.x + 10, PROGRESS.y + 14, 40, PROGRESS.h - 28, 4), fill: 'var(--machine-knob)', opacity: 0.8 },
  { d: rrect(PROGRESS.x + PROGRESS.w - 50, PROGRESS.y + 14, 40, PROGRESS.h - 28, 4), fill: 'var(--machine-knob)', opacity: 0.8 },
  tile(MENU),
  { d: rrect(DISABLED.x, DISABLED.y, DISABLED.w, DISABLED.h, 6), fill: TILE, opacity: 0.22, stroke: EDGE, strokeWidth: 1 },

  // Status strip along the bottom.
  { d: rrect(STATUS.x, STATUS.y, STATUS.w, STATUS.h, 5), fill: TILE, opacity: 0.3 },
];

const txt = (x: number, y: number, text: string, size = 11, weight = 600): ArtLabel => ({
  x,
  y,
  text,
  size,
  anchor: 'middle',
  weight,
  fill: 'var(--machine-ink)',
});

const artLabels: ArtLabel[] = [
  ...['Patient', 'Scan', 'Reports', 'End Exam', 'Utility'].map((t, i) =>
    txt(LEFT_X + COL_W / 2, COL_YS[i] + COL_H / 2, t, 11.5),
  ),
  txt(RIGHT_X + COL_W / 2, COL_YS[0] + COL_H / 2, 'Model', 11.5),
  txt(RIGHT_X + COL_W / 2, COL_YS[1] + COL_H / 2, 'M5S', 11.5),
  txt(RIGHT_X + COL_W / 2, COL_YS[2] + COL_H / 2, '— — —', 11.5),
  txt(RIGHT_X + COL_W / 2, COL_YS[3] + COL_H - 8, 'pencil', 9),

  txt(TAB.x + TAB.w / 2, TAB.y + TAB.h / 2, 'B    Video', 11.5),

  txt(PUSH.x + PUSH.w / 2, PUSH.y + PUSH.h / 2, 'CrossXBeam', 11.5),
  txt(VARIABLE.x + VARIABLE.w / 2 - 14, VARIABLE.y + VARIABLE.h / 2, 'SRI HD  3', 11.5),
  txt(PAGE.x + PAGE.w / 2, PAGE.y + PAGE.h / 2, 'Page', 11.5),
  txt(PROGRESS.x + PROGRESS.w / 2, PROGRESS.y + PROGRESS.h / 2, 'Rejection 0', 10.5),
  txt(MENU.x + MENU.w / 2, MENU.y + MENU.h / 2, 'Gray Map F', 11.5),
  txt(DISABLED.x + DISABLED.w / 2, DISABLED.y + DISABLED.h / 2, 'BSteer', 11.5, 400),

  txt(200, STATUS.y + 34, '100 %  Power Output', 10, 400),
  txt(450, STATUS.y + 34, '66 dB  Dynamic Range', 10, 400),
  txt(700, STATUS.y + 34, '12.0 MHz  Frequency', 10, 400),
];

const col = (x: number, i: number) => rrect(x, COL_YS[i], COL_W, COL_H, 6);
const box = (r: { x: number; y: number; w: number; h: number }) => rrect(r.x, r.y, r.w, r.h, 6);

const regions: Region[] = [
  {
    id: 'patient',
    name: 'Patient',
    group: 'exam',
    d: col(LEFT_X, 0),
    does: 'Opens the patient screen where a new study is registered',
    note: 'Opens the patient screen, where a study is registered and the demographics are entered. This is step one of every exam — pressing New Patient here is what stops your images landing in the previous person\'s study.',
    task: 'You are about to start a new study and need to register the patient.',
    equivalent: 'affiniti-touchscreen/workflow-area',
    confusableWith: ['reports', 'end-exam', 'scan', 'utility'],
  },
  {
    id: 'scan',
    name: 'Scan',
    group: 'navigate',
    d: col(LEFT_X, 1),
    does: 'Returns you to live scanning from anywhere else in the system',
    note: 'Returns you to live scanning from wherever you are — patient entry, reports, image management. The way back to the image.',
    confusableWith: ['patient', 'reports', 'utility', 'end-exam'],
  },
  {
    id: 'reports',
    name: 'Reports',
    group: 'exam',
    d: col(LEFT_X, 2),
    does: 'Brings up the worksheet and report with your measurements already in it',
    note: 'Brings up the worksheet and report for the current study, with the measurements you have taken already populated into it.',
    confusableWith: ['patient', 'end-exam', 'utility', 'scan'],
  },
  {
    id: 'end-exam',
    name: 'End Exam',
    group: 'exam',
    d: col(LEFT_X, 3),
    does: 'Closes the study and commits it to the archive',
    note: 'Closes the study and commits it. Skipping it is the classic error — the images are stored but the exam stays open, the next patient\'s images join it, and the study never reaches the archive as a finished thing. Press it every time, even if you scanned nothing.',
    task: 'You have finished scanning and stored everything you need for this patient.',
    equivalent: 'affiniti-touchscreen/workflow-area',
    confusableWith: ['patient', 'reports', 'utility', 'scan'],
  },
  {
    id: 'utility',
    name: 'Utility',
    group: 'navigate',
    d: col(LEFT_X, 4),
    does: 'Opens system setup — presets, annotation libraries, key assignments',
    note: 'System setup — presets, annotation libraries, connectivity, user-defined key assignments. Rarely touched mid-scan, and the place where anything that behaves oddly across machines was configured.',
    confusableWith: ['reports', 'scan', 'patient', 'model'],
  },
  {
    id: 'tab',
    name: 'Tab',
    group: 'navigate',
    d: box(TAB),
    does: 'Switches between parallel sets of controls for the current mode',
    note: 'Switches between the parallel sets of controls for the current mode — the B controls and the Video controls, for instance. Different from Page, which moves through more of the same set.',
    confusableWith: ['page', 'model', 'menu-push'],
  },
  {
    id: 'model',
    name: 'Model',
    group: 'exam',
    d: col(RIGHT_X, 0),
    does: 'Opens the preset menu, exam category first and then the preset inside it',
    note: 'Opens the preset menu — first the exam category across the top (CARD, VAS, ABD and the rest), then the presets inside it. Adult echo means the cardiac category. The preset sets frequency, dynamic range, sweep speed and the measurement package all at once.',
    task: 'You have picked the cardiac probe and now need the machine set up for an adult echo.',
    equivalent: 'affiniti-touchscreen/transducers-presets',
    confusableWith: ['utility', 'probe-connected', 'tab'],
  },
  {
    id: 'probe-connected',
    name: 'Connected probe',
    group: 'transducer',
    d: col(RIGHT_X, 1),
    does: 'Makes that transducer the live one',
    note: 'A populated probe slot, green when it is the live one. The cardiac transducer on this system is the M5S — a phased array with a small footprint that fits between ribs. If it is not listed, it is not plugged into an active port.',
    task: 'You need to switch to the phased-array cardiac transducer.',
    equivalent: 'affiniti-touchscreen/transducers-presets',
    confusableWith: ['no-probe', 'pencil-port', 'model'],
  },
  {
    id: 'no-probe',
    name: 'Empty probe slot',
    group: 'transducer',
    d: col(RIGHT_X, 2),
    does: 'Nothing — the port is empty',
    note: 'A port with nothing in it. When the probe you want is missing from this column, the answer is almost always the cable rather than the software — check it is seated in an active port before going looking in setup.',
    confusableWith: ['probe-connected', 'pencil-port', 'disabled'],
  },
  {
    id: 'pencil-port',
    name: 'Pencil probe port',
    group: 'transducer',
    d: col(RIGHT_X, 3),
    does: 'Takes the non-imaging continuous-wave pencil probe',
    note: 'The dedicated socket for the non-imaging continuous-wave pencil probe. It has no 2D image of its own — you use it blind, off the imaging window, to catch a jet a phased array cannot line up with.',
    confusableWith: ['probe-connected', 'no-probe', 'model'],
  },
  {
    id: 'push-button',
    name: 'Push button',
    group: 'navigate',
    d: box(PUSH),
    does: 'Toggles one function on or off, green when it is running',
    note: 'A plain on/off toggle. Green means the function is running, pale blue means it is not — that colour rule holds across the whole panel, so you can read the state of a page you have never seen before.',
    confusableWith: ['variable-button', 'menu-push', 'disabled', 'progress-select'],
  },
  {
    id: 'variable-button',
    name: 'Variable button',
    group: 'navigate',
    d: box(VARIABLE),
    does: 'Holds a continuous value, set with the rotary underneath it',
    note: 'A control with a continuous value rather than an on/off state, adjusted with the rotary underneath it. The number currently set is printed in the button.',
    confusableWith: ['push-button', 'progress-select', 'menu-push', 'disabled'],
  },
  {
    id: 'progress-select',
    name: 'Progress / Select keys',
    group: 'navigate',
    d: box(PROGRESS),
    does: 'Steps through a control that has three or more discrete settings',
    note: 'The left and right arrows either side of a value, for a control with three or more discrete settings. You step through the options rather than dialling a number.',
    confusableWith: ['variable-button', 'page', 'menu-push', 'push-button'],
  },
  {
    id: 'menu-push',
    name: 'Menu push button',
    group: 'navigate',
    d: box(MENU),
    does: 'Opens a menu on the main monitor, chosen with the trackball and Set',
    note: 'Opens a menu on the main monitor, chosen with the trackball and the Set key. Whatever is currently selected is printed back inside the button, so you can read the setting without opening it again.',
    confusableWith: ['push-button', 'variable-button', 'progress-select', 'tab'],
  },
  {
    id: 'page',
    name: 'Page keys',
    group: 'navigate',
    d: box(PAGE),
    does: 'Moves to the next page of touch panel controls',
    note: 'Moves to the next page of touch panel controls. A mode\'s controls rarely fit on one page, so a control you cannot find is usually one page away rather than absent.',
    task: 'The control you want is not on this touch panel page.',
    equivalent: 'affiniti-controls/page-indicator',
    confusableWith: ['tab', 'progress-select', 'menu-push'],
  },
  {
    id: 'disabled',
    name: 'Disabled key',
    group: 'navigate',
    d: box(DISABLED),
    does: 'Nothing here — it does not apply to the current mode, probe or preset',
    note: 'Greyed out because it does not apply to the current mode, probe or preset — not broken. Steering, for instance, greys out on a phased array, which has nothing to steer in the way a linear probe does.',
    confusableWith: ['push-button', 'no-probe', 'variable-button', 'menu-push'],
  },
];

export const geLogiqTouchPanel: Diagram = {
  id: 'ge-logiq-touch-panel',
  name: 'GE LOGIQ S8 · touch panel',
  subtitle: 'Workflow keys, probe slots, and the six control types',
  orientation:
    'The touch panel above the keyboard. Its edges are fixed and its middle is not: the workflow column down the left (Patient, Scan, Reports, End Exam, Utility) and the probe and Model column down the right are always there, while everything between them changes with the mode, preset and probe. The middle is worth learning as a grammar rather than a list — a green button is on, a pale one is off, a greyed one does not apply here, arrows step through settings, and a value printed in a button is set by the rotary beneath it.',
  viewBox: '0 0 1000 640',
  labelSize: 22,
  section: 'machine',
  machine: 'GE LOGIQ S8',
  art,
  artLabels,
  regions,
};
