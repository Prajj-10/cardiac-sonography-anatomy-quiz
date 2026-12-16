import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, rrect, spread } from './shapes';

/** Philips Affiniti 70 — the cart itself.
 *
 *  Everything here is something you touch before you start scanning: where the
 *  probes plug in, where the ECG leads go, which lever stops the machine
 *  rolling. Knowing the cart is what makes setting up quick, and the ports are
 *  the half of it people skip.
 */

const MONITOR = { x: 258, y: 34, w: 244, h: 158 };
const ARM = { x: 364, y: 192, w: 32, h: 50 };
const TOUCH = { x: 298, y: 256, w: 172, h: 96 };
const PANEL = { x: 252, y: 356, w: 262, h: 48 };
const POWER = { cx: 276, cy: 380, r: 13 };
const BODY = { x: 266, y: 406, w: 240, h: 252 };
const PORTS = { x: 350, y: 436, w: 150, h: 86 };
const EKG = { cx: 320, cy: 450, r: 11 };
const DOPPLER = { cx: 320, cy: 492, r: 11 };
const BAY = { x: 278, y: 540, w: 92, h: 102 };
const CABLE = { x: 506, y: 438, w: 28, h: 132 };
const BRAKE = { x: 298, y: 666, w: 58, h: 24 };
const BASE = { x: 230, y: 650, w: 304, h: 44 };

const EDGE = 'var(--machine-line)';
const SHELL = 'var(--machine-body)';

const art: Decoration[] = [
  // Monitor on its arm.
  { d: rrect(MONITOR.x, MONITOR.y, MONITOR.w, MONITOR.h, 8), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.8 },
  { d: rrect(MONITOR.x + 10, MONITOR.y + 10, MONITOR.w - 20, MONITOR.h - 22, 3), fill: 'var(--machine-screen)' },
  { d: rrect(ARM.x, ARM.y, ARM.w, ARM.h, 6), fill: SHELL, stroke: EDGE, strokeWidth: 1.4 },
  { d: rrect(336, 240, 88, 18, 8), fill: SHELL, stroke: EDGE, strokeWidth: 1.4 },

  // Touch screen sitting on the control panel.
  { d: rrect(TOUCH.x, TOUCH.y, TOUCH.w, TOUCH.h, 6), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.6 },
  { d: rrect(TOUCH.x + 8, TOUCH.y + 8, TOUCH.w - 16, TOUCH.h - 16, 3), fill: 'var(--machine-screen)' },

  // Control panel deck, with the power and sleep controls at its left edge.
  { d: rrect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 22), fill: SHELL, stroke: EDGE, strokeWidth: 1.8 },
  ...spread(6, PANEL.x + 60, PANEL.x + PANEL.w - 30).map((cx) => ({
    d: circle(cx, PANEL.y + 24, 8),
    fill: 'var(--machine-knob)',
    stroke: EDGE,
    strokeWidth: 1,
  })),
  { d: circle(POWER.cx, POWER.cy, POWER.r), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.4 },
  { d: circle(POWER.cx, POWER.cy, POWER.r - 5), fill: 'none', stroke: 'var(--good)', strokeWidth: 1.6 },

  // Cart body.
  { d: rrect(BODY.x, BODY.y, BODY.w, BODY.h, 16), fill: SHELL, stroke: EDGE, strokeWidth: 1.8 },

  // Transducer ports — four slots, which is the number that matters when you
  // are deciding whether the probe you want can stay plugged in.
  { d: rrect(PORTS.x, PORTS.y, PORTS.w, PORTS.h, 6), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.4 },
  ...spread(4, PORTS.x + 12, PORTS.x + PORTS.w - 36).map((x) => ({
    d: rrect(x, PORTS.y + 12, 24, PORTS.h - 24, 3),
    fill: 'var(--machine-key)',
    stroke: EDGE,
    strokeWidth: 1,
  })),

  { d: circle(EKG.cx, EKG.cy, EKG.r), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.3 },
  { d: circle(EKG.cx, EKG.cy, EKG.r - 5), fill: 'var(--machine-body-dark)' },
  { d: circle(DOPPLER.cx, DOPPLER.cy, DOPPLER.r), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.3 },
  { d: circle(DOPPLER.cx, DOPPLER.cy, DOPPLER.r - 5), fill: 'var(--machine-body-dark)' },

  { d: rrect(BAY.x, BAY.y, BAY.w, BAY.h, 6), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.4 },
  ...spread(3, BAY.y + 20, BAY.y + BAY.h - 22).map((y) => ({
    d: rrect(BAY.x + 12, y - 8, BAY.w - 24, 16, 2),
    fill: 'var(--machine-key)',
    opacity: 0.8,
  })),

  // Cable hooks down the side.
  { d: rrect(CABLE.x, CABLE.y, CABLE.w, CABLE.h, 13), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.4 },
  ...spread(3, CABLE.y + 22, CABLE.y + CABLE.h - 22).map((cy) => ({
    d: circle(CABLE.x + CABLE.w / 2, cy, 7),
    fill: SHELL,
    stroke: EDGE,
    strokeWidth: 1,
  })),

  // Base, brake and castors.
  { d: rrect(BASE.x, BASE.y, BASE.w, BASE.h, 20), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.8 },
  { d: rrect(BRAKE.x, BRAKE.y, BRAKE.w, BRAKE.h, 6), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.3 },
  { d: circle(266, 706, 26), fill: SHELL, stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(498, 706, 26), fill: SHELL, stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(266, 706, 11), fill: 'var(--machine-body-dark)' },
  { d: circle(498, 706, 11), fill: 'var(--machine-body-dark)' },
];

const artLabels: ArtLabel[] = [
  { x: MONITOR.x + MONITOR.w / 2, y: MONITOR.y + MONITOR.h - 8, text: 'PHILIPS', size: 10, anchor: 'middle', weight: 700, tracking: 1.4 },
];

const regions: Region[] = [
  {
    id: 'monitor',
    name: 'Monitor',
    group: 'screen',
    d: rrect(MONITOR.x, MONITOR.y, MONITOR.w, MONITOR.h, 8),
    does: 'Displays the image, set to your eye height rather than you leaning to it',
    note: 'The main imaging display. Set its height and angle to you rather than leaning to it — a whole scanning career of craning at a badly placed monitor is how sonographers end up with neck and shoulder injuries.',
    equivalent: 'ge-logiq-monitor/image',
    confusableWith: ['touch-screen', 'control-panel', 'arm'],
  },
  {
    id: 'arm',
    name: 'Articulating arm',
    group: 'navigate',
    d: rrect(ARM.x, ARM.y - 6, ARM.w + 60, ARM.h + 24, 8),
    does: 'Sets the height, reach and angle of the monitor',
    note: 'Carries the monitor and lets you set its height, reach and angle independently of the control panel. Adjust it for every patient position — a left lateral decubitus and a bedside sit-up do not want the same monitor place.',
    confusableWith: ['monitor', 'control-panel', 'cable-management'],
  },
  {
    id: 'power-sleep',
    name: 'On/Off and sleep controls',
    group: 'navigate',
    d: circle(POWER.cx, POWER.cy, POWER.r + 6),
    does: 'Powers the system up and down, or drops it into standby',
    note: 'On the control panel at the left. Sleep keeps the system ready and wakes it in seconds; a full shutdown is for the end of the day. Between patients, sleep rather than power cycling.',
    task: 'The next patient is not for two hours and you want the system ready without leaving it running an exam.',
    equivalent: 'ge-logiq-console/power',
    confusableWith: ['control-panel', 'brake', 'touch-screen'],
  },
  {
    id: 'ekg-port',
    name: 'ECG / physio port',
    group: 'exam',
    d: circle(EKG.cx, EKG.cy, EKG.r + 6),
    does: 'Takes the ECG leads, which is what times a frame to the cardiac cycle',
    note: 'Where the ECG leads plug in. On an echo the trace is not decoration — it is what tells you which frame is end-diastole, times your Doppler tracings to the cycle and makes a measurement reproducible. Connect it before you start, not after.',
    task: 'You need a cardiac cycle reference on screen so you can identify end-diastole.',
    confusableWith: ['doppler-port', 'transducer-ports', 'peripheral-bay'],
  },
  {
    id: 'peripheral-bay',
    name: 'Peripheral bay',
    group: 'capture',
    d: rrect(BAY.x, BAY.y, BAY.w, BAY.h, 6),
    does: 'Houses the optional printer, recorder and extra drives',
    note: 'Houses the optional hardware — printer, recorder, extra drives. Nothing here changes the image; it is where output devices live.',
    confusableWith: ['transducer-ports', 'cable-management', 'ekg-port'],
  },
  {
    id: 'doppler-port',
    name: 'Doppler probe port',
    group: 'transducer',
    d: circle(DOPPLER.cx, DOPPLER.cy, DOPPLER.r + 6),
    does: 'Takes the non-imaging continuous-wave pencil probe',
    note: 'A separate socket for the non-imaging continuous-wave pencil probe, which does not use a normal transducer port. Its job is catching high-velocity jets from windows an imaging probe cannot line up with.',
    confusableWith: ['ekg-port', 'transducer-ports', 'peripheral-bay'],
  },
  {
    id: 'cable-management',
    name: 'Transducer cable management',
    group: 'transducer',
    d: rrect(CABLE.x - 6, CABLE.y - 6, CABLE.w + 12, CABLE.h + 12, 14),
    does: 'Keeps probe cables off the floor and out from under the castors',
    note: 'The hooks that keep probe cables off the floor. Mundane and genuinely important: a cable under a castor is the usual way an expensive transducer gets damaged, and a taut cable pulls the probe out of your hand mid-view.',
    confusableWith: ['transducer-ports', 'peripheral-bay', 'arm'],
  },
  {
    id: 'brake',
    name: 'Wheel lock and brake',
    group: 'navigate',
    d: rrect(BRAKE.x - 6, BRAKE.y - 6, BRAKE.w + 12, BRAKE.h + 12, 8),
    does: 'Locks the castors so the cart does not drift as you lean into a view',
    note: 'Locks the castors. Set it before you scan — on a hard floor the cart drifts away as you lean into a subcostal view, and you end up chasing the machine instead of holding the window.',
    confusableWith: ['peripheral-bay', 'power-sleep', 'cable-management'],
  },
  {
    id: 'transducer-ports',
    name: 'Transducer ports',
    group: 'transducer',
    d: rrect(PORTS.x, PORTS.y, PORTS.w, PORTS.h, 6),
    does: 'Takes the imaging probes — one not seated here does not appear on screen',
    note: 'The slots the imaging probes lock into. A probe that is not in an active port does not appear on the touch screen at all, so "the cardiac probe is missing" is nearly always a seating problem rather than a software one.',
    task: 'The cardiac transducer is not listed on the touch screen.',
    equivalent: 'ge-logiq-touch-panel/probe-connected',
    confusableWith: ['doppler-port', 'ekg-port', 'peripheral-bay'],
  },
  {
    id: 'control-panel',
    name: 'Control panel',
    group: 'navigate',
    d: rrect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 22),
    does: 'Carries the hard keys, soft key knobs, TGC sliders and trackball',
    note: 'The deck carrying the hard keys, the soft key knobs, the TGC sliders and the trackball. It moves independently of the monitor, so set it to your elbow height and keep your scanning arm supported.',
    equivalent: 'ge-logiq-console/trackball',
    confusableWith: ['touch-screen', 'monitor', 'power-sleep'],
  },
  {
    id: 'touch-screen',
    name: 'Touch screen',
    group: 'screen',
    d: rrect(TOUCH.x, TOUCH.y, TOUCH.w, TOUCH.h, 6),
    does: 'Shows the workflow keys, connected probes and current mode controls',
    note: 'The panel mounted on the control deck, carrying the workflow keys, the connected probes and their presets, and the controls for the current mode. Where an exam is started and ended.',
    equivalent: 'ge-logiq-console/touch-panel',
    confusableWith: ['monitor', 'control-panel', 'arm'],
  },
];

export const affinitiSystem: Diagram = {
  id: 'affiniti-system',
  name: 'Philips Affiniti 70 · system',
  subtitle: 'The cart — monitor, panel, ports, brake',
  orientation:
    'The cart seen from the front. Read it top to bottom: monitor on its articulating arm, then the control panel with the touch screen on it and the power and sleep controls at its left edge, then the body of the cart carrying the transducer ports with the ECG and pencil-probe sockets beside them and the peripheral bay below, cable hooks down the side, and the brake on the base. The ports and the brake are the parts to know cold — they are what you touch before a single image exists.',
  viewBox: '0 0 760 760',
  labelSize: 17,
  section: 'machine',
  machine: 'Philips Affiniti 70',
  art,
  artLabels,
  regions,
};
