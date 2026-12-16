import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, line, rrect, spread } from './shapes';

/** GE LOGIQ S8 monitor — what is on the main display and where.
 *
 *  Worth drilling separately from the console, because a stored image is only
 *  as good as its header. A study that reaches the reporting cardiologist with
 *  the wrong patient in the top bar, or with no orientation marker, is a
 *  problem no amount of good scanning fixes.
 */

const BEZEL = { x: 20, y: 16, w: 960, h: 588 };
const SCREEN = { x: 38, y: 34, w: 924, h: 552 };

const HEADER_Y = 40;
const HEADER_H = 26;
const HEADER = {
  institution: { x: 200, w: 290 },
  patient: { x: 500, w: 236 },
  power: { x: 744, w: 110 },
  probe: { x: 860, w: 96 },
};

const LEFT_PANE = { x: 46, y: 92, w: 150, h: 356 };
const IMAGE = { x: 206, y: 92, w: 596, h: 352 };
const MARKER = { x: 218, y: 98, w: 56, h: 22 };
const PREVIEW = { x: 46, y: 462, w: 150, h: 96 };
const CLIPBOARD = { x: 206, y: 462, w: 596, h: 96 };
const ICONS = { x: 878, y: 120, w: 76, h: 210 };
const TB_STATUS = { x: 812, y: 466, w: 142, h: 60 };

const FIELD = 'var(--machine-screen-tile)';
const EDGE = 'var(--machine-line)';

// The sector, drawn from an apex a third of the way across the image area.
const APEX = { x: 504, y: 112 };
const SECTOR = `M ${APEX.x} ${APEX.y} L 344 389 A 320 320 0 0 1 664 389 Z`;

const art: Decoration[] = [
  { d: rrect(BEZEL.x, BEZEL.y, BEZEL.w, BEZEL.h, 14), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 2 },
  { d: rrect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 4), fill: 'var(--machine-screen)' },

  // Header strip.
  { d: rrect(SCREEN.x + 4, HEADER_Y - 4, SCREEN.w - 8, HEADER_H + 8, 3), fill: 'var(--machine-screen-tile)', opacity: 0.35 },
  ...Object.values(HEADER).map((h) => ({ d: rrect(h.x, HEADER_Y, h.w, HEADER_H, 3), fill: FIELD, opacity: 0.55 })),

  // Left worksheet pane and its rows.
  { d: rrect(LEFT_PANE.x, LEFT_PANE.y, LEFT_PANE.w, LEFT_PANE.h, 4), fill: FIELD, opacity: 0.35 },
  ...spread(9, LEFT_PANE.y + 22, LEFT_PANE.y + LEFT_PANE.h - 24).map((y) => ({
    d: line(LEFT_PANE.x + 12, y, LEFT_PANE.x + LEFT_PANE.w - 12, y),
    stroke: EDGE,
    strokeWidth: 1.1,
    opacity: 0.7,
  })),

  // Sector, with a grey-scale bar down the left of the image area and a depth
  // scale down the right, both of which are always on a real display.
  { d: SECTOR, fill: 'var(--machine-screen-tile)', opacity: 0.55 },
  { d: SECTOR, fill: 'none', stroke: EDGE, strokeWidth: 1.2 },
  { d: rrect(IMAGE.x + 10, IMAGE.y + 40, 14, 190, 2), fill: FIELD, opacity: 0.8 },
  ...spread(7, IMAGE.y + 40, IMAGE.y + 300).map((y) => ({
    d: line(IMAGE.x + IMAGE.w - 34, y, IMAGE.x + IMAGE.w - 22, y),
    stroke: EDGE,
    strokeWidth: 1.2,
  })),

  // Orientation marker.
  { d: rrect(MARKER.x, MARKER.y, MARKER.w, MARKER.h, 3), fill: FIELD, opacity: 0.9 },

  // Preview, clipboard thumbnails and the icon rail.
  { d: rrect(PREVIEW.x, PREVIEW.y, PREVIEW.w, PREVIEW.h, 4), fill: FIELD, opacity: 0.45 },
  { d: rrect(CLIPBOARD.x, CLIPBOARD.y, CLIPBOARD.w, CLIPBOARD.h, 4), fill: FIELD, opacity: 0.28 },
  ...spread(6, CLIPBOARD.x + 12, CLIPBOARD.x + CLIPBOARD.w - 104).map((x) => ({
    d: rrect(x, CLIPBOARD.y + 12, 92, 72, 3),
    fill: FIELD,
    stroke: EDGE,
    strokeWidth: 1,
  })),
  ...spread(5, ICONS.y + 18, ICONS.y + ICONS.h - 18).map((y) => ({
    d: rrect(ICONS.x + 22, y - 13, 32, 26, 4),
    fill: FIELD,
    stroke: EDGE,
    strokeWidth: 1,
  })),

  // Trackball status readout.
  { d: rrect(TB_STATUS.x, TB_STATUS.y, TB_STATUS.w, TB_STATUS.h, 5), fill: FIELD, opacity: 0.6, stroke: EDGE, strokeWidth: 1 },
  { d: circle(TB_STATUS.x + TB_STATUS.w / 2, TB_STATUS.y + TB_STATUS.h / 2, 13), fill: 'var(--machine-ball)', opacity: 0.8 },
];

const txt = (x: number, y: number, text: string, size = 11, anchor: ArtLabel['anchor'] = 'middle'): ArtLabel => ({
  x,
  y,
  text,
  size,
  anchor,
  weight: 500,
  fill: 'var(--machine-ink)',
});

const artLabels: ArtLabel[] = [
  txt(HEADER.institution.x + 10, HEADER_Y + 13, 'Hospital · 12/29 02:16PM · ADM', 10, 'start'),
  txt(HEADER.patient.x + 10, HEADER_Y + 13, 'Last, First   1234567', 10, 'start'),
  txt(HEADER.power.x + HEADER.power.w / 2, HEADER_Y + 13, 'MI 1.2  TIs 0.5', 9.5),
  txt(HEADER.probe.x + HEADER.probe.w / 2, HEADER_Y + 13, 'M5S · Card', 9.5),
  txt(MARKER.x + MARKER.w / 2, MARKER.y + 11, 'orient', 9),
  txt(TB_STATUS.x + TB_STATUS.w / 2, TB_STATUS.y - 8, 'Trackball', 9),
];

const regions: Region[] = [
  {
    id: 'institution',
    name: 'Institution, date, time and operator',
    group: 'screen',
    d: rrect(HEADER.institution.x, HEADER_Y, HEADER.institution.w, HEADER_H, 3),
    does: 'Names the site, the date and time, and who is scanning',
    note: 'Burned into every image you store. The operator field is the reason a study can be traced back to whoever scanned it, so logging in as yourself rather than leaving the last user in place matters more than it looks.',
    confusableWith: ['patient-id', 'power-output', 'probe-preset'],
  },
  {
    id: 'patient-id',
    name: 'Patient name and ID',
    group: 'exam',
    d: rrect(HEADER.patient.x, HEADER_Y, HEADER.patient.w, HEADER_H, 3),
    does: 'Names who the study belongs to',
    note: 'The single most important thing on the screen. Check it before you store anything — an image acquired under the previous patient is a wrong-patient record, and correcting it after the study is archived is painful.',
    task: 'Before storing your first image you want to confirm the study is filed under the right person.',
    equivalent: 'affiniti-display/patient-bar',
    confusableWith: ['institution', 'probe-preset', 'power-output'],
  },
  {
    id: 'power-output',
    name: 'Power output readout',
    abbr: 'MI / TI',
    group: 'screen',
    d: rrect(HEADER.power.x, HEADER_Y, HEADER.power.w, HEADER_H, 3),
    does: 'Reports the acoustic output going into the patient, as MI and TI',
    note: 'Mechanical index and thermal index — the acoustic output you are putting into the patient. ALARA lives here: if turning the gain up gets you the image, do that rather than raising output.',
    confusableWith: ['institution', 'probe-preset', 'patient-id'],
  },
  {
    id: 'probe-preset',
    name: 'Probe identifier and exam preset',
    group: 'transducer',
    d: rrect(HEADER.probe.x, HEADER_Y, HEADER.probe.w, HEADER_H, 3),
    does: 'Reports which transducer is live and which preset it is running',
    note: 'Which transducer is live and which preset it is running. Worth a glance when the image looks wrong for no reason — a cardiac probe running an abdominal preset gives you the wrong frame rate, the wrong dynamic range and the wrong sweep speed.',
    confusableWith: ['power-output', 'institution', 'patient-id'],
  },
  {
    id: 'image',
    name: 'Image area',
    group: 'screen',
    d: rrect(IMAGE.x, IMAGE.y, IMAGE.w, IMAGE.h, 4),
    does: 'Carries the live sector, with the grey bar and depth scale beside it',
    note: 'The live sector, with the grey bar down one side and the depth scale down the other. Everything else on the display is metadata about this.',
    equivalent: 'affiniti-display/image-area',
    confusableWith: ['clipboard', 'image-preview'],
  },
  {
    id: 'orientation-marker',
    name: 'Probe orientation marker',
    group: 'screen',
    d: rrect(MARKER.x, MARKER.y, MARKER.w, MARKER.h, 3),
    does: 'Marks which edge of the sector matches the notch on the probe',
    note: 'Marks which edge of the sector corresponds to the notch on the transducer. It is how a reviewer knows the image is not mirrored — and it moves when you press Reverse or L/R, which is exactly what you check after pressing either.',
    confusableWith: ['image', 'power-output', 'trackball-status'],
  },
  {
    id: 'image-preview',
    name: 'Image preview',
    group: 'capture',
    d: rrect(PREVIEW.x, PREVIEW.y, PREVIEW.w, PREVIEW.h, 4),
    does: 'Shows the frame you are about to commit',
    note: 'Shows the frame you are about to commit. A glance here before pressing store is cheaper than finding out at review that you saved the frame after the one you wanted.',
    confusableWith: ['clipboard', 'management-icons', 'image'],
  },
  {
    id: 'clipboard',
    name: 'Image clipboard',
    group: 'capture',
    d: rrect(CLIPBOARD.x, CLIPBOARD.y, CLIPBOARD.w, CLIPBOARD.h, 4),
    does: 'Holds thumbnails of everything stored in this exam so far',
    note: 'Thumbnails of everything stored in this exam so far. It is your running worksheet — glancing along it tells you which views you still owe before you end the exam.',
    task: 'You want to check which of the standard views you have already captured in this study.',
    confusableWith: ['image-preview', 'management-icons', 'image'],
  },
  {
    id: 'management-icons',
    name: 'Image management icons',
    group: 'capture',
    d: rrect(ICONS.x, ICONS.y, ICONS.w, ICONS.h, 4),
    does: 'Deletes, sends, prints or archives whatever is currently selected',
    note: 'The rail down the right of the display — delete, send, print, active images and the archive shortcuts, applied to whatever is currently selected.',
    confusableWith: ['clipboard', 'image-preview', 'trackball-status'],
  },
  {
    id: 'trackball-status',
    name: 'Trackball functionality status',
    group: 'navigate',
    d: rrect(TB_STATUS.x, TB_STATUS.y, TB_STATUS.w, TB_STATUS.h, 5),
    does: 'Names what the trackball and its keys are doing right now',
    note: 'Names what the trackball and its keys are doing right now — scroll, set, caliper one, caliper two. The trackball is heavily overloaded, and this readout is how you know which of its jobs is live before you press anything.',
    task: 'You have lost track of what the trackball keys will do if you press them.',
    equivalent: 'affiniti-controls/arbitration',
    confusableWith: ['management-icons', 'orientation-marker', 'image-preview'],
  },
];

export const geLogiqMonitor: Diagram = {
  id: 'ge-logiq-monitor',
  name: 'GE LOGIQ S8 · monitor',
  subtitle: 'The main display, from header bar to trackball readout',
  orientation:
    'The main monitor during a live scan. Read it as three bands: a header strip across the top carrying who, where, which probe and how much acoustic output; the working area in the middle with the worksheet pane on the left, the sector in the centre and the icon rail on the right; and a strip along the bottom with the preview, the clipboard of everything stored so far, and the readout telling you what the trackball is currently doing.',
  viewBox: '0 0 1000 620',
  labelSize: 22,
  section: 'machine',
  machine: 'GE LOGIQ S8',
  art,
  artLabels,
  regions,
};
