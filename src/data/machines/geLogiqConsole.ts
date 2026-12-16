import type { ArtLabel, Decoration, Diagram, Region } from '../../types';
import { circle, line, rrect, spread, union } from './shapes';

/** GE LOGIQ S8 control panel.
 *
 *  Drawn as a schematic rather than traced off a photograph: the zones and the
 *  relative positions are the machine's, but the drawing is ours, so it carries
 *  no manufacturer imagery. Which zone a control lives in is most of what you
 *  are actually learning — your hand goes to the right quadrant long before
 *  your eyes find the legend — so the grouping is the part kept faithful.
 */

// ---------------------------------------------------------------- geometry

// Touch panel assembly, sitting above the deck.
const BEZEL = { x: 230, y: 12, w: 560, h: 220 };
const SCREEN = { x: 244, y: 26, w: 424, h: 192 };
const TGC = { x: 682, y: 30, w: 96, h: 172 };
const TGC_ROWS = spread(8, TGC.y + 14, TGC.y + TGC.h - 14);
const REVERSE = { cx: TGC.x + TGC.w / 2, cy: TGC.y + TGC.h + 16, r: 12 };

// Deck.
const DECK = { x: 30, y: 234, w: 940, h: 500 };

// Zone A — power, backup/transfer keys, soft-menu rotaries, user-defined keys.
const POWER = { cx: 82, cy: 300, r: 17 };
const BT = { x: 126, y: 286, w: 226, h: 30 };
const BT_KEYS = spread(4, BT.x + 8, BT.x + BT.w - 56);
const ROTARY = { y: 272, r: 19, xs: spread(5, 420, 660) };
const UDEF = { y: 272, r: 13, xs: spread(3, 750, 834) };

// Zone B — the mode row. Every one of these is press-to-activate,
// turn-to-set-that-mode's-gain.
const MODE_Y = 374;
const MODE_R = 19;
const MODE_XS = spread(5, 400, 632);
const BMODE = { cx: 690, cy: MODE_Y, r: 21 };
const BFLOW = { x: 730, y: 361, w: 40, h: 26 };

// Zone C — the right hand's cluster.
const JOY = { cx: 842, cy: 442, r: 26 };
const AUTO = { x: 886, y: 424, w: 58, h: 30 };
const LR = { x: 886, y: 466, w: 58, h: 26 };
const PRINT_A = { x: 804, y: 500, w: 50, h: 30 };
const PRINT_B = { x: 862, y: 500, w: 50, h: 30 };
const FREEZE = { x: 828, y: 556, w: 86, h: 40 };

// Zone D — annotation and measurement, left of the trackball.
const SMALL_R = 15;
const MEASURE = { cx: 420, cy: 452, r: 17 };
const ZOOM = { cx: 490, cy: 452, r: 17 };
const BODY = { cx: 420, cy: 504, r: SMALL_R };
const COMMENT = { cx: 490, cy: 504, r: SMALL_R };
const CLEAR = { cx: 420, cy: 552, r: SMALL_R };
const ARROW = { cx: 490, cy: 552, r: SMALL_R };

// Zone E — trackball and its two keys.
const BALL = { cx: 642, cy: 506, r: 44 };
const TB_L = { x: 560, y: 482, w: 36, h: 48 };
const TB_R = { x: 688, y: 482, w: 36, h: 48 };

// Zone F — alphanumeric keyboard. Never quizzed; it is a keyboard.
const KEYS = { x: 62, y: 432, w: 310, h: 170 };

// ---------------------------------------------------------------- artwork

const BODY_FILL = 'var(--machine-body)';
const KEY_FILL = 'var(--machine-key)';
const EDGE = 'var(--machine-line)';

const key = (r: { x: number; y: number; w: number; h: number }, radius = 6): Decoration => ({
  d: rrect(r.x, r.y, r.w, r.h, radius),
  fill: KEY_FILL,
  stroke: EDGE,
  strokeWidth: 1.2,
});

const knob = (c: { cx: number; cy: number; r: number }): Decoration => ({
  d: circle(c.cx, c.cy, c.r),
  fill: 'var(--machine-knob)',
  stroke: EDGE,
  strokeWidth: 1.4,
});

const art: Decoration[] = [
  // Deck and handle.
  { d: rrect(DECK.x, DECK.y, DECK.w, DECK.h, 44), fill: BODY_FILL, stroke: EDGE, strokeWidth: 2 },
  { d: rrect(160, 688, 680, 34, 17), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.2 },

  // Touch panel housing.
  { d: rrect(BEZEL.x, BEZEL.y, BEZEL.w, BEZEL.h, 16), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 2 },
  { d: rrect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 6), fill: 'var(--machine-screen)', stroke: EDGE, strokeWidth: 1 },

  // A suggestion of the touch panel's control tiles, so the screen reads as a
  // screen rather than a hole in the drawing.
  ...spread(3, SCREEN.x + 18, SCREEN.x + 300).flatMap((x) =>
    spread(3, SCREEN.y + 30, SCREEN.y + 130).map((y) => ({
      d: rrect(x, y, 104, 34, 5),
      fill: 'var(--machine-screen-tile)',
    })),
  ),

  // TGC: eight sliders, each a track with a thumb part-way along. The staircase
  // is deliberate — a real TGC is almost never left flat.
  ...TGC_ROWS.map((y) => ({ d: line(TGC.x + 6, y, TGC.x + TGC.w - 6, y), stroke: EDGE, strokeWidth: 1.4 })),
  ...TGC_ROWS.map((y, i) => ({
    d: rrect(TGC.x + 8 + [18, 30, 42, 52, 58, 62, 64, 66][i], y - 5, 12, 10, 3),
    fill: 'var(--machine-knob)',
    stroke: EDGE,
    strokeWidth: 1,
  })),

  // Reverse key, sitting under the TGC bank inside the same housing.
  { d: circle(REVERSE.cx, REVERSE.cy, REVERSE.r), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.4 },
  { d: line(REVERSE.cx - 5, REVERSE.cy, REVERSE.cx + 5, REVERSE.cy), stroke: 'var(--machine-ink)', strokeWidth: 1.4 },

  // Zone A.
  { d: circle(POWER.cx, POWER.cy, POWER.r), fill: 'var(--machine-key)', stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(POWER.cx, POWER.cy, POWER.r - 6), fill: 'none', stroke: 'var(--good)', strokeWidth: 1.8 },
  key(BT, 7),
  ...BT_KEYS.map((x) => key({ x, y: BT.y + 5, w: 48, h: 20 }, 4)),
  ...ROTARY.xs.map((cx) => knob({ cx, cy: ROTARY.y, r: ROTARY.r })),
  ...ROTARY.xs.map((cx) => ({ d: circle(cx, ROTARY.y, ROTARY.r - 7), fill: 'var(--machine-body-dark)' })),
  ...UDEF.xs.map((cx) => knob({ cx, cy: UDEF.y, r: UDEF.r })),

  // Zone B — mode row.
  ...MODE_XS.map((cx) => knob({ cx, cy: MODE_Y, r: MODE_R })),
  ...MODE_XS.map((cx) => ({ d: circle(cx, MODE_Y, MODE_R - 7), fill: 'var(--machine-body-dark)' })),
  knob(BMODE),
  { d: circle(BMODE.cx, BMODE.cy, BMODE.r - 7), fill: 'var(--machine-body-dark)' },
  key(BFLOW, 6),

  // Zone C.
  knob(JOY),
  { d: circle(JOY.cx, JOY.cy, JOY.r - 10), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1 },
  { d: line(JOY.cx, JOY.cy - JOY.r - 8, JOY.cx, JOY.cy - JOY.r), stroke: EDGE, strokeWidth: 1.4 },
  { d: line(JOY.cx - JOY.r - 8, JOY.cy, JOY.cx - JOY.r, JOY.cy), stroke: EDGE, strokeWidth: 1.4 },
  { d: line(JOY.cx + JOY.r, JOY.cy, JOY.cx + JOY.r + 8, JOY.cy), stroke: EDGE, strokeWidth: 1.4 },
  key(AUTO, 7),
  key(LR, 6),
  key(PRINT_A, 7),
  key(PRINT_B, 7),
  { d: rrect(FREEZE.x, FREEZE.y, FREEZE.w, FREEZE.h, 10), fill: 'var(--machine-key-live)', stroke: EDGE, strokeWidth: 1.6 },

  // Zone D.
  ...[MEASURE, ZOOM, BODY, COMMENT, CLEAR, ARROW].map(knob),

  // Zone E — collar, ball, and the two keys either side.
  { d: circle(BALL.cx, BALL.cy, BALL.r), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.6 },
  { d: circle(BALL.cx, BALL.cy, BALL.r - 8), fill: 'var(--machine-ball)', stroke: EDGE, strokeWidth: 1.2 },
  key(TB_L, 6),
  key(TB_R, 6),

  // Zone F — keyboard, drawn as a key grid and left unquizzed.
  { d: rrect(KEYS.x, KEYS.y, KEYS.w, KEYS.h, 10), fill: 'var(--machine-body-dark)', stroke: EDGE, strokeWidth: 1.4 },
  ...spread(5, KEYS.y + 12, KEYS.y + KEYS.h - 34).flatMap((y, row) =>
    spread(10, KEYS.x + 10 + row * 4, KEYS.x + KEYS.w - 36 + row * 4).map((x) => ({
      d: rrect(x, y, 22, 20, 3),
      fill: KEY_FILL,
      opacity: 0.85,
    })),
  ),
];

const cap = (x: number, y: number, text: string, size = 11): ArtLabel => ({
  x,
  y,
  text,
  size,
  anchor: 'middle',
  weight: 600,
});

/** Legend under a round key, where the cap itself is too small to letter. */
const under = (c: { cx: number; cy: number; r: number }, text: string): ArtLabel =>
  cap(c.cx, c.cy + c.r + 11, text, 9.5);

const artLabels: ArtLabel[] = [
  { x: BEZEL.x + 16, y: 226, text: 'LOGIQ S8', size: 13, anchor: 'start', weight: 700, tracking: 1.2 },
  cap(TGC.x + TGC.w / 2, TGC.y - 6, 'TGC', 10),
  cap(REVERSE.cx - REVERSE.r - 22, REVERSE.cy, 'Reverse', 9),

  cap(POWER.cx, POWER.cy + POWER.r + 12, 'Power', 9.5),
  cap(BT.x + BT.w / 2, BT.y - 6, 'Backup / Transfer', 9.5),
  cap((ROTARY.xs[0] + ROTARY.xs[4]) / 2, ROTARY.y - ROTARY.r - 8, 'Soft menu rotaries', 9.5),
  cap((UDEF.xs[0] + UDEF.xs[2]) / 2, UDEF.y - UDEF.r - 8, 'User defined', 9.5),

  cap(MODE_XS[0], MODE_Y + 4, 'M'),
  cap(MODE_XS[1], MODE_Y + 4, 'CW'),
  cap(MODE_XS[2], MODE_Y + 4, 'PW'),
  cap(MODE_XS[3], MODE_Y + 4, 'PDI'),
  cap(MODE_XS[4], MODE_Y + 4, 'CF'),
  cap(BMODE.cx, BMODE.cy + 4, 'B', 13),
  cap(BFLOW.x + BFLOW.w / 2, BFLOW.y + 17, 'B-Flow', 8.5),

  cap(JOY.cx, JOY.cy + JOY.r + 12, 'Depth / Steer / Width', 9),
  cap(AUTO.x + AUTO.w / 2, AUTO.y + 19, 'AO'),
  cap(LR.x + LR.w / 2, LR.y + 17, 'L / R', 10),
  cap(PRINT_A.x + PRINT_A.w / 2, PRINT_A.y + 19, 'P1'),
  cap(PRINT_B.x + PRINT_B.w / 2, PRINT_B.y + 19, 'P2'),
  cap(FREEZE.x + FREEZE.w / 2, FREEZE.y + 24, 'Freeze', 12),

  under(MEASURE, 'Measure'),
  under(ZOOM, 'Zoom'),
  under(BODY, 'Body pattern'),
  under(COMMENT, 'Comment'),
  under(CLEAR, 'Clear'),
  under(ARROW, 'Arrow'),

  cap(BALL.cx, BALL.cy + BALL.r + 14, 'Trackball', 9.5),
];

// ---------------------------------------------------------------- regions

const regions: Region[] = [
  {
    id: 'power',
    name: 'Power button',
    group: 'navigate',
    d: circle(POWER.cx, POWER.cy, POWER.r + 4),
    does: 'Raises the System Exit dialog so the system can be shut down cleanly',
    note: 'Front-left of the console. A light press does not cut power — it raises the System Exit dialog, where you choose Shutdown, Logoff or Sleep with the trackball. Holding it down to force a hard power-off risks the image database, which is why the dialog exists.',
    task: 'You have finished for the day and need to shut the system down properly.',
    equivalent: 'affiniti-panel/power',
    confusableWith: ['freeze', 'bt-keys'],
  },
  {
    id: 'touch-panel',
    name: 'Touch panel',
    group: 'screen',
    d: rrect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 6),
    does: 'Shows the controls for whatever mode, preset and probe are active',
    note: 'The secondary screen above the keyboard. Its controls change with the active mode, preset and probe, so the same square is a different control in B-mode than it is in PW. Everything that is not a hard key on the deck lives here.',
    equivalent: 'affiniti-panel/touch-screen',
    confusableWith: ['tgc', 'rotaries'],
  },
  {
    id: 'tgc',
    name: 'TGC sliders',
    abbr: 'TGC',
    group: 'gain',
    d: rrect(TGC.x, TGC.y, TGC.w, TGC.h, 6),
    does: 'Brightens or darkens one horizontal band of the image at a time',
    note: 'Time gain compensation — eight sliders, each brightening one horizontal band of the image. Depth costs you signal, so the lower sliders normally sit further right. Use these when one depth is wrong; use B-gain when the whole image is wrong.',
    task: 'The near field is washed out but the apex is too dark to see the endocardium.',
    equivalent: 'affiniti-panel/tgc',
    confusableWith: ['b-mode', 'auto-optimize', 'rotaries'],
  },
  {
    id: 'reverse',
    name: 'Reverse key',
    group: 'screen',
    d: circle(REVERSE.cx, REVERSE.cy, REVERSE.r + 3),
    does: 'Flips the image left to right about the vertical axis',
    note: 'Flips the image left to right about the vertical axis. The orientation marker on the display moves with it, which is how you check it has done what you meant — a reversed image with an unnoticed marker is a genuine reporting hazard.',
    confusableWith: ['lr-key', 'tgc'],
  },
  {
    id: 'rotaries',
    name: 'Soft menu rotaries',
    group: 'navigate',
    d: rrect(396, 247, 288, 50, 25),
    does: 'Drives whichever five controls the touch panel prints above them',
    note: 'Five knobs under the touch panel, each driving whatever the panel prints above it. Press to select, turn to set the value. They are the reason the same five knobs adjust frequency in B-mode and wall filter in PW.',
    equivalent: 'affiniti-panel/soft-key-controls',
    confusableWith: ['user-define', 'tgc', 'touch-panel'],
  },
  {
    id: 'user-define',
    name: 'User defined keys',
    group: 'navigate',
    d: rrect(730, 254, 124, 36, 18),
    does: 'Runs whatever function the department assigned to them in setup',
    note: 'Assignable keys — whatever your department maps to them in Utility. Handy, and a trap when you move between machines, because the same key does different things on two consoles of the same model.',
    confusableWith: ['rotaries', 'bt-keys', 'print-keys'],
  },
  {
    id: 'bt-keys',
    name: 'Backup / Transfer keys',
    abbr: 'BT',
    group: 'exam',
    d: rrect(BT.x, BT.y, BT.w, BT.h, 7),
    does: 'Moves finished studies off the machine — backup, transfer and archive',
    note: 'The row of flat keys beside the power button, for moving studies off the machine — backup, transfer and the archive shortcuts. Nothing here changes the live image.',
    confusableWith: ['user-define', 'print-keys', 'power'],
  },

  {
    id: 'm-mode',
    name: 'M-Mode',
    abbr: 'M',
    group: 'mode',
    d: circle(MODE_XS[0], MODE_Y, MODE_R + 3),
    does: 'Plots one scan line against time, for measuring at a precise point in the cycle',
    note: 'One scan line plotted against time. Press to activate, turn to set M gain. Its time resolution is far better than 2D, which is why MAPSE, EPSS and chamber dimensions at a named point in the cycle are still measured on it.',
    task: 'You need to measure the septal and posterior wall thickness at a precise point in the cardiac cycle.',
    equivalent: 'affiniti-touchscreen/dynamic-soft-keys',
    confusableWith: ['b-mode', 'pw-doppler', 'cw-doppler', 'color-flow'],
  },
  {
    id: 'cw-doppler',
    name: 'CW Doppler',
    abbr: 'CW',
    group: 'mode',
    d: circle(MODE_XS[1], MODE_Y, MODE_R + 3),
    does: 'Samples velocity along the whole beam, with no ceiling on how fast it reads',
    note: 'Continuous wave. Samples everything along the beam, so it has no depth resolution but no velocity ceiling either. This is the one that survives an aortic stenosis jet or a tricuspid regurgitant envelope without aliasing.',
    task: 'You need to record a peak velocity of about 4.5 m/s across a stenotic aortic valve.',
    equivalent: 'affiniti-panel/mode-controls',
    confusableWith: ['pw-doppler', 'm-mode', 'color-flow', 'pdi-tvi'],
  },
  {
    id: 'pw-doppler',
    name: 'PW Doppler',
    abbr: 'PW',
    group: 'mode',
    d: circle(MODE_XS[2], MODE_Y, MODE_R + 3),
    does: 'Samples velocity at one gate you place, so you know where it came from',
    note: 'Pulsed wave. Samples one gate you place yourself, so you know where the velocity came from — but the pulse repetition frequency caps how fast it can read before aliasing. Mitral inflow, LVOT and pulmonary vein tracings are all PW.',
    task: 'You need the velocity at one specific point — the tips of the mitral leaflets — and nowhere else along the beam.',
    equivalent: 'affiniti-panel/mode-controls',
    confusableWith: ['cw-doppler', 'm-mode', 'color-flow', 'pdi-tvi'],
  },
  {
    id: 'pdi-tvi',
    name: 'PDI / TVI',
    group: 'mode',
    d: circle(MODE_XS[3], MODE_Y, MODE_R + 3),
    does: 'Maps the amount of moving blood, or the velocity of the myocardium itself',
    note: 'Power Doppler and Tissue Velocity Imaging, an option rather than standard fit. Power Doppler maps the amount of moving blood rather than its direction; TVI maps myocardial motion, which is where tissue Doppler e-prime comes from.',
    equivalent: 'affiniti-panel/mode-controls',
    confusableWith: ['color-flow', 'b-flow', 'cw-doppler', 'pw-doppler'],
  },
  {
    id: 'color-flow',
    name: 'Color Flow',
    abbr: 'CF',
    group: 'mode',
    d: circle(MODE_XS[4], MODE_Y, MODE_R + 3),
    does: 'Maps velocity in colour across a box you steer and size',
    note: 'Velocity mapped across a box you steer and size. Press to activate, turn for colour gain — wound up until just before speckle appears in tissue. It is the screening tool for regurgitation and shunts; you then interrogate what it finds with PW or CW.',
    task: 'You want to see whether that mitral valve leaks before you spend time putting a CW beam through it.',
    equivalent: 'affiniti-panel/mode-controls',
    confusableWith: ['pdi-tvi', 'b-flow', 'pw-doppler', 'b-mode'],
  },
  {
    id: 'b-flow',
    name: 'B-Flow',
    group: 'mode',
    d: rrect(BFLOW.x, BFLOW.y, BFLOW.w, BFLOW.h, 6),
    does: 'Shows blood echoes directly in grey scale instead of colour-coding them',
    note: 'An option that shows blood echoes directly in grey scale instead of colour-coding a Doppler estimate. No velocity information, but no colour box and no angle dependence either.',
    confusableWith: ['color-flow', 'pdi-tvi', 'b-mode'],
  },
  {
    id: 'b-mode',
    name: 'B-Mode / B Gain',
    abbr: 'B',
    group: 'mode',
    d: circle(BMODE.cx, BMODE.cy, BMODE.r + 3),
    does: 'Produces the two-dimensional grey scale image, and returns you to it from any mode',
    note: 'Two-dimensional grey scale — the mode everything else is built on top of, and the key that brings you back from any other mode. Turning it sets overall gain: the whole image brighter or darker at every depth at once.',
    task: 'You are in colour and PW and want to get back to a plain two-dimensional image.',
    equivalent: 'affiniti-panel/mode-controls',
    confusableWith: ['m-mode', 'color-flow', 'b-flow', 'tgc'],
  },

  {
    id: 'joystick',
    name: 'Depth / Steer / Width joystick',
    group: 'screen',
    d: circle(JOY.cx, JOY.cy, JOY.r + 4),
    does: 'Sets how deep the sector runs, how wide it opens and which way it leans',
    note: 'Sets how deep the sector runs, how wide it opens and which way it leans. Depth costs frame rate, so you crop to the structure of interest rather than scanning at maximum depth out of habit — a tight sector on the mitral valve reads far better than a full-depth one.',
    task: 'The left ventricle fills only the top third of the sector and the frame rate is poor.',
    equivalent: 'affiniti-panel/depth-focus',
    confusableWith: ['zoom', 'trackball', 'auto-optimize'],
  },
  {
    id: 'auto-optimize',
    name: 'Auto Optimize',
    abbr: 'AO',
    group: 'gain',
    d: rrect(AUTO.x, AUTO.y, AUTO.w, AUTO.h, 7),
    does: 'Sets gain and the grey map automatically from the current image',
    note: 'One press and the system sets gain and the grey map from the image in front of it. A good starting point on a difficult body habitus, not a substitute for TGC — it cannot know which band of the image you actually care about.',
    task: 'You want the system to take one pass at the gain and grey map before you fine-tune it yourself.',
    equivalent: 'affiniti-controls/iscan',
    confusableWith: ['tgc', 'b-mode', 'joystick'],
  },
  {
    id: 'freeze',
    name: 'Freeze key',
    group: 'capture',
    d: rrect(FREEZE.x, FREEZE.y, FREEZE.w, FREEZE.h, 10),
    does: 'Stops live scanning and hands the cine buffer to the trackball',
    note: 'Stops live scanning and lights green. The cine buffer is still there — the trackball scrolls back through the last several seconds, which is how you land on the exact frame you want rather than the one you happened to stop on. Press again to go live.',
    task: 'You just caught the frame you wanted and need to stop before it is gone.',
    equivalent: 'affiniti-controls/freeze',
    confusableWith: ['print-keys', 'auto-optimize', 'power'],
  },

  {
    id: 'measure',
    name: 'Measure',
    group: 'measure',
    d: circle(MEASURE.cx, MEASURE.cy, MEASURE.r + 3),
    does: 'Puts a caliper on screen and reports the distance between two points',
    note: 'Puts a caliper on screen. Trackball to the first point, press a trackball key to anchor it, trackball to the second, press again — the result window gives you the distance. Which measurements are offered depends on the preset you started the exam in.',
    task: 'You need the distance between two points on a frozen image.',
    equivalent: 'affiniti-controls/measure',
    confusableWith: ['comment', 'body-pattern', 'arrow', 'zoom'],
  },
  {
    id: 'zoom',
    name: 'Zoom',
    group: 'screen',
    d: circle(ZOOM.cx, ZOOM.cy, ZOOM.r + 3),
    does: 'Magnifies a region of interest, re-scanning it if set before you freeze',
    note: 'Magnifies a region of interest. Read zoom on a frozen frame just enlarges stored pixels; write zoom, set before you freeze, re-scans the smaller box and genuinely gives you more line density. Reach for it before freezing when detail matters.',
    confusableWith: ['joystick', 'measure', 'trackball'],
  },
  {
    id: 'body-pattern',
    name: 'Body pattern / Ellipse',
    group: 'measure',
    d: circle(BODY.cx, BODY.cy, BODY.r + 3),
    does: 'Drops a pictogram on the image showing the probe position and angle',
    note: 'Drops a pictogram on the image showing the probe position and angle. On an echo it records which window a non-standard view came from, so a reviewer is not left guessing where a foreshortened apical was taken. Doubles as the ellipse tool during measurement.',
    confusableWith: ['comment', 'arrow', 'measure', 'clear'],
  },
  {
    id: 'comment',
    name: 'Comment',
    group: 'measure',
    d: circle(COMMENT.cx, COMMENT.cy, COMMENT.r + 3),
    does: 'Adds text to the image, typed or from the stored comment library',
    note: 'Hands the trackball to a text cursor and puts the comment library on the touch panel. Type freehand or pick a stored term. Annotating the view on the image itself is what makes a stored frame readable months later.',
    task: 'You need to label this frozen image as an off-axis view before you store it.',
    equivalent: 'affiniti-controls/label',
    confusableWith: ['body-pattern', 'arrow', 'clear', 'measure'],
  },
  {
    id: 'clear',
    name: 'Clear',
    group: 'measure',
    d: circle(CLEAR.cx, CLEAR.cy, CLEAR.r + 3),
    does: 'Wipes annotation, arrows and measurements off the current image',
    note: 'Wipes annotation, arrows and measurements off the current image. It clears the overlay, not the image and not anything already stored.',
    task: 'The image is covered in calipers and text from the last attempt and you want a clean frame.',
    equivalent: 'affiniti-controls/erase',
    confusableWith: ['comment', 'arrow', 'body-pattern'],
  },
  {
    id: 'arrow',
    name: 'Arrow',
    group: 'measure',
    d: circle(ARROW.cx, ARROW.cy, ARROW.r + 3),
    does: 'Places a pointer to draw attention to one structure',
    note: 'Places a pointer you steer with the trackball. For drawing the reporting cardiologist to one structure — a vegetation, a thrombus, the jet you want them to look at — without burying the image in text.',
    equivalent: 'affiniti-controls/pointer',
    confusableWith: ['comment', 'clear', 'body-pattern'],
  },

  {
    id: 'trackball',
    name: 'Trackball and trackball keys',
    group: 'navigate',
    d: union(circle(BALL.cx, BALL.cy, BALL.r), rrect(TB_L.x, TB_L.y, TB_L.w, TB_L.h, 6), rrect(TB_R.x, TB_R.y, TB_R.w, TB_R.h, 6)),
    does: 'Moves whatever the current task has handed it — caliper, cine, colour box',
    note: 'The pointing device for everything — moving calipers, scrolling cine, positioning the colour box, picking thumbnails. What its two keys do changes with the task, and the display tells you: the trackball status readout in the lower right always names the current function.',
    equivalent: 'affiniti-controls/trackball',
    confusableWith: ['joystick', 'zoom', 'measure'],
  },
  {
    id: 'lr-key',
    name: 'L / R key',
    group: 'screen',
    d: rrect(LR.x, LR.y, LR.w, LR.h, 6),
    does: 'Swaps left and right on the displayed image',
    note: 'Swaps left and right on the displayed image. In echo the convention for which side of the sector the apex sits on is fixed by the view, so this is a key you should be deliberate about — flipping it to make a view "look right" is how a mirrored study gets reported.',
    confusableWith: ['reverse', 'zoom', 'joystick'],
  },
  {
    id: 'print-keys',
    name: 'Print keys',
    abbr: 'P1 / P2',
    group: 'capture',
    d: union(rrect(PRINT_A.x, PRINT_A.y, PRINT_A.w, PRINT_A.h, 7), rrect(PRINT_B.x, PRINT_B.y, PRINT_B.w, PRINT_B.h, 7)),
    does: 'Stores the current frame, or a cine loop if pressed while still live',
    note: 'Stores to the exam. Pressed on a frozen frame you get that still; pressed while the image is live you get a cine loop of a preconfigured length — so for a loop you press this instead of freezing first, not after. Stored images appear as thumbnails on the clipboard.',
    task: 'You want a moving loop of this apical four chamber, not a single frame.',
    equivalent: 'affiniti-controls/acquire1',
    confusableWith: ['freeze', 'bt-keys', 'user-define'],
  },
];

export const geLogiqConsole: Diagram = {
  id: 'ge-logiq-console',
  name: 'GE LOGIQ S8 · console',
  subtitle: 'Every hard key on the control panel, by the job it does',
  orientation:
    'The control panel, looking down at it as you would sitting at the machine. Work in zones rather than hunting for legends: power and the transfer keys front left, the soft-menu rotaries and user keys under the touch panel, the imaging modes in one row across the middle, annotation and measurement to the left of the trackball, and the right hand\'s cluster — depth joystick, auto optimize, freeze, store — out to the right. Every knob in the mode row does two things: press to turn that mode on, turn to set that mode\'s gain.',
  viewBox: '0 0 1000 770',
  labelSize: 22,
  section: 'machine',
  machine: 'GE LOGIQ S8',
  art,
  artLabels,
  regions,
};
