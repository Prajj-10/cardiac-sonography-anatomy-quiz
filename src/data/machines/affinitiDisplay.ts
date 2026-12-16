import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, line, rrect, spread } from './shapes';

/** Philips Affiniti 70 imaging display.
 *
 *  Five regions, which makes it the smallest view in the app — but the layout
 *  is worth knowing because MaxVue hides two of them, and someone who has only
 *  ever seen the screen in MaxVue is surprised when the panes reappear.
 */

const BEZEL = { x: 16, y: 16, w: 968, h: 528 };
const PATIENT_BAR = { x: 44, y: 40, w: 896, h: 50 };
const LEFT = { x: 44, y: 100, w: 172, h: 340 };
const IMAGE = { x: 228, y: 100, w: 540, h: 340 };
const RIGHT = { x: 780, y: 100, w: 160, h: 340 };
const TOOLS = { x: 44, y: 450, w: 896, h: 60 };

const EDGE = 'var(--machine-line)';
const TILE = 'var(--machine-screen-tile)';

const APEX = { x: 498, y: 118 };
const SECTOR = `M ${APEX.x} ${APEX.y} L 358 380 A 296 296 0 0 1 638 380 Z`;

const art: Decoration[] = [
  { d: rrect(BEZEL.x, BEZEL.y, BEZEL.w, BEZEL.h, 14), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 2 },
  { d: rrect(28, 28, 944, 504, 5), fill: 'var(--machine-screen)' },

  { d: rrect(PATIENT_BAR.x, PATIENT_BAR.y, PATIENT_BAR.w, PATIENT_BAR.h, 5), fill: TILE, opacity: 0.4 },

  // Left pane — measurements and worksheet rows.
  { d: rrect(LEFT.x, LEFT.y, LEFT.w, LEFT.h, 5), fill: TILE, opacity: 0.25 },
  ...spread(9, LEFT.y + 24, LEFT.y + LEFT.h - 26).map((y) => ({
    d: line(LEFT.x + 14, y, LEFT.x + LEFT.w - 14, y),
    stroke: EDGE,
    strokeWidth: 1.1,
    opacity: 0.75,
  })),

  // Image area with the sector, grey bar and depth scale.
  { d: SECTOR, fill: TILE, opacity: 0.6 },
  { d: SECTOR, fill: 'none', stroke: EDGE, strokeWidth: 1.2 },
  { d: rrect(IMAGE.x + 12, IMAGE.y + 36, 14, 180, 2), fill: TILE, opacity: 0.85 },
  ...spread(7, IMAGE.y + 36, IMAGE.y + 296).map((y) => ({
    d: line(IMAGE.x + IMAGE.w - 30, y, IMAGE.x + IMAGE.w - 18, y),
    stroke: EDGE,
    strokeWidth: 1.2,
  })),
  // ECG trace along the bottom of the image area.
  {
    d: `M ${IMAGE.x + 40} ${IMAGE.y + 316} h 60 l 8 -22 l 10 44 l 9 -22 h 70 l 8 -22 l 10 44 l 9 -22 h 70 l 8 -22 l 10 44 l 9 -22 h 70`,
    stroke: 'var(--good)',
    strokeWidth: 1.6,
    fill: 'none',
  },

  // Right pane — imaging parameter readouts.
  { d: rrect(RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h, 5), fill: TILE, opacity: 0.25 },
  ...spread(8, RIGHT.y + 26, RIGHT.y + 220).map((y) => ({
    d: line(RIGHT.x + 14, y, RIGHT.x + RIGHT.w - 14, y),
    stroke: EDGE,
    strokeWidth: 1.1,
    opacity: 0.75,
  })),

  // Tools strip with thumbnails and the trackball status.
  { d: rrect(TOOLS.x, TOOLS.y, TOOLS.w, TOOLS.h, 5), fill: TILE, opacity: 0.32 },
  ...spread(6, TOOLS.x + 12, TOOLS.x + 372).map((x) => ({
    d: rrect(x, TOOLS.y + 8, 62, TOOLS.h - 16, 3),
    fill: TILE,
    stroke: EDGE,
    strokeWidth: 1,
  })),
  { d: circle(TOOLS.x + TOOLS.w - 60, TOOLS.y + TOOLS.h / 2, 14), fill: 'var(--machine-ball)', opacity: 0.85 },
];

const txt = (x: number, y: number, text: string, size = 11, anchor: ArtLabel['anchor'] = 'middle'): ArtLabel => ({
  x,
  y,
  text,
  size,
  anchor,
  weight: 600,
  fill: 'var(--machine-ink)',
});

const artLabels: ArtLabel[] = [
  txt(PATIENT_BAR.x + 16, PATIENT_BAR.y + 26, 'Last, First   1234567', 12, 'start'),
  txt(PATIENT_BAR.x + PATIENT_BAR.w - 16, PATIENT_BAR.y + 26, 'X5-1 · Cardiac    MI 1.1  TIs 0.4', 10.5, 'end'),
  txt(LEFT.x + LEFT.w / 2, LEFT.y + 14, 'Measurements', 10),
  txt(RIGHT.x + RIGHT.w / 2, RIGHT.y + 14, 'Imaging parameters', 9.5),
  txt(TOOLS.x + TOOLS.w - 60, TOOLS.y - 8, 'Trackball', 9),
];

const regions: Region[] = [
  {
    id: 'patient-bar',
    name: 'Patient bar',
    group: 'exam',
    d: rrect(PATIENT_BAR.x, PATIENT_BAR.y, PATIENT_BAR.w, PATIENT_BAR.h, 5),
    does: 'Names who the study belongs to, the probe, preset and acoustic output',
    note: 'Who the study belongs to, plus the probe, preset and acoustic output. Check the name here before you acquire anything — this is the identity that travels with every stored image.',
    task: 'Before acquiring your first image you want to confirm the study is under the right patient.',
    equivalent: 'ge-logiq-monitor/patient-id',
    confusableWith: ['tools-status', 'right-pane', 'left-pane'],
  },
  {
    id: 'left-pane',
    name: 'Left pane',
    group: 'screen',
    d: rrect(LEFT.x, LEFT.y, LEFT.w, LEFT.h, 5),
    does: 'Carries the measurements and worksheet as you take them',
    note: 'Carries the measurements and worksheet for the study as you take them. Hidden in MaxVue, which is why measurements can appear to have vanished when all that changed was the display mode.',
    confusableWith: ['right-pane', 'image-area', 'tools-status'],
  },
  {
    id: 'image-area',
    name: 'Image area',
    group: 'screen',
    d: rrect(IMAGE.x, IMAGE.y, IMAGE.w, IMAGE.h, 5),
    does: 'Carries the live sector, with the ECG trace along the bottom',
    note: 'The live sector, with the grey bar down one side, the depth scale down the other, and the ECG trace along the bottom once the leads are connected. In MaxVue this takes the full width of the display.',
    equivalent: 'ge-logiq-monitor/image',
    confusableWith: ['left-pane', 'right-pane', 'tools-status'],
  },
  {
    id: 'right-pane',
    name: 'Right pane',
    group: 'screen',
    d: rrect(RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h, 5),
    does: 'Reports the imaging parameters currently in force',
    note: 'The imaging parameters in force right now — frequency, gain, dynamic range, frame rate and the rest. Worth a glance when an image looks unlike the last one you took on the same patient. Hidden in MaxVue along with the left pane.',
    task: 'The image looks different from the last one and you want to see what the machine is actually set to.',
    equivalent: 'ge-logiq-monitor/probe-preset',
    confusableWith: ['left-pane', 'image-area', 'patient-bar'],
  },
  {
    id: 'tools-status',
    name: 'Tools, trackball status and icons',
    group: 'navigate',
    d: rrect(TOOLS.x, TOOLS.y, TOOLS.w, TOOLS.h, 5),
    does: 'Holds the acquired thumbnails, the tool icons and the trackball status',
    note: 'The bottom strip: acquired thumbnails, the tool icons, and the trackball status. The status is minimised rather than removed in MaxVue, so it is still there when the panes are not.',
    equivalent: 'ge-logiq-monitor/trackball-status',
    confusableWith: ['patient-bar', 'left-pane', 'image-area'],
  },
];

export const affinitiDisplay: Diagram = {
  id: 'affiniti-display',
  name: 'Philips Affiniti 70 · image display',
  subtitle: 'Patient bar, panes, image and status strip',
  orientation:
    'The imaging display. A patient bar across the top, three columns beneath it — measurements on the left, the sector in the middle, imaging parameters on the right — and a strip along the bottom with the acquired thumbnails and the trackball status. One thing to hold on to: MaxVue hides the left and right panes and minimises the trackball status to give the image the whole screen, so a pane that has "disappeared" is usually just MaxVue being on.',
  viewBox: '0 0 1000 560',
  labelSize: 21,
  section: 'machine',
  machine: 'Philips Affiniti 70',
  art,
  artLabels,
  regions,
};
