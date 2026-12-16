import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { rrect, spread } from './shapes';

/** Philips Affiniti 70 touch screen.
 *
 *  Regions here genuinely nest — the transducer strip sits inside the workflow
 *  area, the page indicator inside the controls area. DiagramView hit-tests in
 *  declaration order with the last match winning, so every container is
 *  declared before the things that sit inside it.
 */

const BEZEL = { x: 16, y: 16, w: 1068, h: 528 };
const WORKFLOW = { x: 30, y: 30, w: 1040, h: 80 };
const TABS = { x: 30, y: 118, w: 1040, h: 56 };
const CONTROLS = { x: 30, y: 182, w: 1040, h: 254 };
const SOFTKEYS = { x: 30, y: 444, w: 1040, h: 86 };

// Inside the workflow strip.
const TRANSDUCERS = { x: 236, y: 34, w: 330, h: 72 };
const TOOLS = { x: 700, y: 34, w: 250, h: 72 };

// Inside the controls area.
const SUBMODE = { x: 48, y: 196, w: 186, h: 186 };
const PAGE = { x: 556, y: 394, w: 72, h: 30 };

// Inside the soft key strip.
const GENERAL = { x: 40, y: 450, w: 206, h: 74 };
const DYNAMIC = { x: 430, y: 450, w: 296, h: 74 };

const EDGE = 'var(--machine-line)';
const TILE = 'var(--machine-screen-tile)';

const WORKFLOW_CELLS = spread(9, WORKFLOW.x + 8, WORKFLOW.x + WORKFLOW.w - 116);
const WORKFLOW_TEXT = ['Patient', 'X7-2t', '—', 'X5-1', 'C5-1', '', 'Review', 'Report', 'End Exam'];
const SOFT_CELLS = spread(7, SOFTKEYS.x + 8, SOFTKEYS.x + SOFTKEYS.w - 150);
const SOFT_TEXT = ['2D Opt', 'Dyn Range', 'Elasto', 'M-mode', 'CPA', 'Loop Length', ''];

const art: Decoration[] = [
  { d: rrect(BEZEL.x, BEZEL.y, BEZEL.w, BEZEL.h, 12), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 2 },
  { d: rrect(24, 24, 1052, 512, 6), fill: 'var(--machine-screen)' },

  // Workflow strip, drawn as nine cells with the live preset picked out.
  { d: rrect(WORKFLOW.x, WORKFLOW.y, WORKFLOW.w, WORKFLOW.h, 5), fill: TILE, opacity: 0.28 },
  ...WORKFLOW_CELLS.map((x, i) => ({
    d: rrect(x, WORKFLOW.y + 6, 108, WORKFLOW.h - 12, 4),
    fill: i === 4 ? 'var(--hint)' : TILE,
    opacity: i === 4 ? 0.5 : 0.8,
    stroke: EDGE,
    strokeWidth: 1,
  })),

  // Tab row.
  { d: rrect(TABS.x, TABS.y, TABS.w, TABS.h, 5), fill: TILE, opacity: 0.22 },
  { d: rrect(TABS.x + 8, TABS.y + 6, 180, TABS.h - 12, 5), fill: TILE, stroke: EDGE, strokeWidth: 1.2 },
  { d: rrect(TABS.x + 540, TABS.y + 6, 180, TABS.h - 12, 5), fill: TILE, opacity: 0.6 },
  { d: rrect(TABS.x + TABS.w - 188, TABS.y + 6, 180, TABS.h - 12, 5), fill: TILE, opacity: 0.6 },

  // Controls area, with the sub-mode column and a couple of control groups.
  { d: rrect(CONTROLS.x, CONTROLS.y, CONTROLS.w, CONTROLS.h, 5), fill: TILE, opacity: 0.16 },
  ...spread(3, SUBMODE.y + 10, SUBMODE.y + 118).map((y) => ({
    d: rrect(SUBMODE.x + 10, y, SUBMODE.w - 20, 52, 6),
    fill: TILE,
    stroke: EDGE,
    strokeWidth: 1.1,
  })),
  ...spread(4, CONTROLS.y + 30, CONTROLS.y + 192).map((y, i) => ({
    d: rrect(300, y, 150, 48, 6),
    fill: TILE,
    stroke: i === 0 || i === 2 ? 'var(--hint)' : EDGE,
    strokeWidth: i === 0 || i === 2 ? 1.6 : 1.1,
  })),
  ...spread(3, CONTROLS.y + 30, CONTROLS.y + 146).map((y) => ({
    d: rrect(790, y, 150, 60, 6),
    fill: TILE,
    stroke: EDGE,
    strokeWidth: 1.1,
  })),
  { d: rrect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, 14), fill: TILE, opacity: 0.7 },

  // Soft key strip.
  { d: rrect(SOFTKEYS.x, SOFTKEYS.y, SOFTKEYS.w, SOFTKEYS.h, 5), fill: TILE, opacity: 0.3 },
  ...SOFT_CELLS.map((x) => ({
    d: rrect(x, SOFTKEYS.y + 6, 142, SOFTKEYS.h - 12, 4),
    fill: TILE,
    opacity: 0.6,
    stroke: EDGE,
    strokeWidth: 1,
  })),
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

const artLabels: ArtLabel[] = [
  ...WORKFLOW_TEXT.map((t, i) => (t ? txt(WORKFLOW_CELLS[i] + 54, WORKFLOW.y + 46, t, 11) : null)).filter(
    (v): v is ArtLabel => v !== null,
  ),
  txt(TABS.x + 98, TABS.y + 28, '2D', 12),
  txt(TABS.x + 630, TABS.y + 28, 'Protocol', 12, 400),
  txt(TABS.x + TABS.w - 98, TABS.y + 28, 'Utilities', 12, 400),
  ...['Contrast', 'Panoramic', 'Biopsy'].map((t, i) =>
    txt(SUBMODE.x + SUBMODE.w / 2, SUBMODE.y + 36 + i * 54, t, 10.5, 400),
  ),
  ...['XRES', 'WideScan', 'SonoCT', 'Harmonics'].map((t, i) =>
    txt(375, CONTROLS.y + 54 + i * 54, t, 10.5, 600, i === 0 || i === 2 ? 'var(--hint)' : undefined),
  ),
  ...['Live Compare', 'Top / Bottom', 'Left / Right'].map((t, i) => txt(865, CONTROLS.y + 60 + i * 58, t, 10.5, 400)),
  ...SOFT_TEXT.map((t, i) => (t ? txt(SOFT_CELLS[i] + 71, SOFTKEYS.y + 50, t, 10.5) : null)).filter(
    (v): v is ArtLabel => v !== null,
  ),
];

const regions: Region[] = [
  // Containers first — anything nested inside them is declared afterwards so
  // the inner region wins the hit test.
  {
    id: 'workflow-area',
    name: 'Workflow area',
    group: 'exam',
    d: rrect(WORKFLOW.x, WORKFLOW.y, WORKFLOW.w, WORKFLOW.h, 5),
    does: 'Runs the exam rather than the image — start it, review it, end it',
    note: 'The strip across the top that runs the exam rather than the image: Patient at one end, Review, Report and End Exam at the other, with the connected probes in between. An exam starts at its left edge and finishes at its right.',
    task: 'You have finished scanning and need to close the study so it is saved.',
    equivalent: 'ge-logiq-touch-panel/end-exam',
    confusableWith: ['tabs', 'controls-area', 'soft-key-labels'],
  },
  {
    id: 'tabs',
    name: 'Tabs',
    group: 'navigate',
    d: rrect(TABS.x, TABS.y, TABS.w, TABS.h, 5),
    does: 'Chooses which family of controls fills the area below',
    note: 'Switches between the families of controls available right now — the imaging controls for the live mode, the protocol, and the utilities. Changes which set of controls fills the area below, not the values in it.',
    equivalent: 'ge-logiq-touch-panel/tab',
    confusableWith: ['workflow-area', 'controls-area', 'sub-mode'],
  },
  {
    id: 'controls-area',
    name: 'Controls',
    group: 'navigate',
    d: rrect(CONTROLS.x, CONTROLS.y, CONTROLS.w, CONTROLS.h, 5),
    does: 'Holds the touch controls for whatever tab and mode are active',
    note: 'The main body of the screen, holding the touch controls for whatever tab and mode are active. Outlined in colour when a control is switched on — that is how you read the state of a page at a glance.',
    confusableWith: ['tabs', 'sub-mode', 'soft-key-labels'],
  },
  {
    id: 'soft-key-labels',
    name: 'Soft key labels',
    group: 'screen',
    d: rrect(SOFTKEYS.x, SOFTKEYS.y, SOFTKEYS.w, SOFTKEYS.h, 5),
    does: 'Names what each of the seven knobs below the screen currently does',
    note: 'The bottom strip, naming what each of the seven knobs below the screen currently does. Touch a label or press its knob to select the function; turn the knob to set the value.',
    equivalent: 'ge-logiq-console/rotaries',
    confusableWith: ['controls-area', 'workflow-area', 'general-soft-keys'],
  },

  // Nested regions.
  {
    id: 'transducers-presets',
    name: 'Transducers and presets',
    group: 'transducer',
    d: rrect(TRANSDUCERS.x, TRANSDUCERS.y, TRANSDUCERS.w, TRANSDUCERS.h, 4),
    does: 'Selects the transducer and loads a preset for it',
    note: 'Every connected probe, shown inside the workflow strip. Touch the cardiac transducer — the X5-1 or the S probe on these systems — and the presets for it appear; touch the cardiac preset and the machine is set up for an adult echo. A probe that is missing here is not seated in an active port.',
    task: 'You need to switch to the cardiac transducer and load the echo preset.',
    equivalent: 'ge-logiq-touch-panel/model',
    confusableWith: ['tools', 'workflow-area', 'tabs'],
  },
  {
    id: 'tools',
    name: 'Tools',
    group: 'navigate',
    d: rrect(TOOLS.x, TOOLS.y, TOOLS.w, TOOLS.h, 4),
    does: 'Opens review, the report, the keyboard, or the full-width display',
    note: 'The utility keys at the right of the workflow strip — Review, Report, the on-screen keyboard and MaxVue. MaxVue is the one to recognise: it hides the left and right panes to give the image the full width of the display.',
    confusableWith: ['transducers-presets', 'workflow-area', 'controls-area'],
  },
  {
    id: 'sub-mode',
    name: 'Sub-mode controls',
    group: 'mode',
    d: rrect(SUBMODE.x, SUBMODE.y, SUBMODE.w, SUBMODE.h, 6),
    does: 'Turns on a mode that sits on top of the current one rather than replacing it',
    note: 'The column down the left of the controls area holding the modes that sit on top of the current one rather than replacing it — Contrast, Panoramic, Biopsy. Distinct from the imaging mode keys on the panel, which switch what you are in.',
    confusableWith: ['controls-area', 'dynamic-soft-keys', 'tabs'],
  },
  {
    id: 'page-indicator',
    name: 'Touch screen page indicator',
    group: 'navigate',
    d: rrect(PAGE.x - 8, PAGE.y - 8, PAGE.w + 16, PAGE.h + 16, 16),
    does: 'Moves to the next page of controls for this mode',
    note: 'Dots showing how many pages of controls this mode has and which one you are on. If the control you want is not here, it is on the other page.',
    equivalent: 'ge-logiq-touch-panel/page',
    confusableWith: ['controls-area', 'soft-key-labels', 'tabs'],
  },
  {
    id: 'general-soft-keys',
    name: 'General-purpose soft keys',
    group: 'navigate',
    d: rrect(GENERAL.x, GENERAL.y, GENERAL.w, GENERAL.h, 4),
    does: 'Adjusts the general settings the current mode needs',
    note: 'The soft keys carrying whatever general controls the current mode needs — optimisation, dynamic range and the rest. They change with the mode, unlike the dynamic imaging-mode keys beside them, which offer modes you can turn on.',
    confusableWith: ['dynamic-soft-keys', 'soft-key-labels', 'controls-area'],
  },
  {
    id: 'dynamic-soft-keys',
    name: 'Dynamic imaging-mode soft keys',
    group: 'mode',
    d: rrect(DYNAMIC.x, DYNAMIC.y, DYNAMIC.w, DYNAMIC.h, 4),
    does: 'Starts another imaging mode from where you are',
    note: 'The soft keys that start another imaging mode from where you are — M-mode and CPA among them — rather than adjusting the one you are in. The reason M-mode has no hard key on this panel: it lives here.',
    task: 'You want M-mode, and there is no M-mode key on the control panel.',
    equivalent: 'ge-logiq-console/m-mode',
    confusableWith: ['general-soft-keys', 'sub-mode', 'soft-key-labels'],
  },
];

export const affinitiTouchScreen: Diagram = {
  id: 'affiniti-touchscreen',
  name: 'Philips Affiniti 70 · touch screen',
  subtitle: 'Workflow, tabs, controls and the soft key strip',
  orientation:
    'The touch screen, in four bands. The workflow strip along the top runs the exam — Patient at the left, the connected probes and their presets in the middle, Review, Report and End Exam at the right. Below it the tabs choose which family of controls you are looking at, then the large controls area holds them, with the sub-mode column down its left and the page dots near its bottom. The strip along the very bottom names what the seven knobs under the screen currently do.',
  viewBox: '0 0 1100 560',
  labelSize: 23,
  section: 'machine',
  machine: 'Philips Affiniti 70',
  art,
  artLabels,
  regions,
};
