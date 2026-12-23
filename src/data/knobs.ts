import type { ImageEffect } from '../quiz';

/** Image optimisation: a problem with the picture, and the control that
 *  fixes it. Written for any machine; the consoles under Scanning show
 *  where each control is on the LOGIQ S8 and the Affiniti 70. */

export const FIXES = {
  'gain-up': 'Increase the overall 2D gain',
  'gain-down': 'Decrease the overall 2D gain',
  'tgc-far-up': 'Raise the far-field TGC sliders',
  'tgc-near-down': 'Lower the near-field TGC sliders',
  'tgc-mid-up': 'Raise the TGC slider at that depth',
  'depth-down': 'Reduce the depth',
  'depth-up': 'Increase the depth',
  'sector-narrow': 'Narrow the sector width',
  focus: 'Move the focal zone to the level of interest',
  harmonics: 'Turn on tissue harmonic imaging',
  'freq-down': 'Choose a lower transmit frequency',
  'dynamic-range-up': 'Increase the dynamic range',
  zoom: 'Zoom in on the structure',
  'colour-scale-up': 'Increase the colour scale (Nyquist limit)',
  'colour-scale-down': 'Lower the colour scale',
  'colour-gain-down': 'Reduce the colour gain',
  'colour-box-smaller': 'Make the colour box smaller',
  'wall-filter-down': 'Lower the wall filter',
  'pw-scale-baseline': 'Raise the scale and move the baseline',
  'pw-to-cw': 'Switch from PW to CW Doppler',
  'doppler-scale-down': 'Reduce the Doppler velocity scale',
  'doppler-gain-down': 'Reduce the Doppler gain',
  'sweep-up': 'Increase the sweep speed',
} as const;

export type FixId = keyof typeof FIXES;

export interface KnobScenario {
  id: string;
  /** The view shown with the question, for context. */
  viewId: string;
  /** A fault drawn over the view, for the 2D gain problems. */
  effect?: ImageEffect;
  problem: string;
  answer: FixId;
  /** Wrong answers worth offering: the near misses. */
  distractors: FixId[];
  note: string;
}

export const KNOB_SCENARIOS: KnobScenario[] = [
  {
    id: 'too-dark',
    viewId: 'echo-a4c',
    effect: 'dark',
    problem: 'The whole image is too dark, near field and far field alike.',
    answer: 'gain-up',
    distractors: ['tgc-far-up', 'dynamic-range-up', 'depth-down'],
    note: 'Overall gain brightens every depth by the same amount. TGC is for one depth at a time, so it is the wrong tool when the whole picture is dark.',
  },
  {
    id: 'too-bright',
    viewId: 'echo-plax',
    effect: 'bright',
    problem: 'Everything is too bright: the blood pools are grey instead of black.',
    answer: 'gain-down',
    distractors: ['tgc-near-down', 'dynamic-range-up', 'harmonics'],
    note: 'Blood should be close to black. Too much overall gain fills the chambers with noise and hides the endocardial border.',
  },
  {
    id: 'far-dark',
    viewId: 'echo-a4c',
    effect: 'far-dark',
    problem: 'The near field looks right, but the atria in the far field fade to black.',
    answer: 'tgc-far-up',
    distractors: ['gain-up', 'depth-up', 'focus'],
    note: 'Sound weakens with depth. The far-field TGC sliders make up for it at that depth only; overall gain would wash out the near field that already looks right.',
  },
  {
    id: 'near-bright',
    viewId: 'echo-a4c',
    effect: 'near-bright',
    problem: 'The apex in the near field is washed out; the rest of the image is fine.',
    answer: 'tgc-near-down',
    distractors: ['gain-down', 'focus', 'harmonics'],
    note: 'Too much near-field gain hides the apex, where thrombus and apical wall motion are judged. Lower the top TGC sliders and leave the rest alone.',
  },
  {
    id: 'mid-dark',
    viewId: 'echo-plax',
    effect: 'mid-dark',
    problem: 'A dark band runs across the middle of the image at the level of the mitral valve.',
    answer: 'tgc-mid-up',
    distractors: ['gain-up', 'focus', 'sector-narrow'],
    note: 'A band at one depth is one TGC slider set too low. Bring it into line with the sliders above and below it.',
  },
  {
    id: 'too-deep',
    viewId: 'echo-plax',
    problem: 'The heart fills only the top half of the screen, with empty space below the descending aorta.',
    answer: 'depth-down',
    distractors: ['zoom', 'sector-narrow', 'gain-down'],
    note: 'Set the depth so the structures of interest fill the screen; in PLAX, just past the descending aorta. Less depth also raises the frame rate. Zoom only magnifies part of the image; it does not set the depth.',
  },
  {
    id: 'too-shallow',
    viewId: 'echo-a4c',
    problem: 'The atria are cut off at the bottom of the screen.',
    answer: 'depth-up',
    distractors: ['tgc-far-up', 'sector-narrow', 'focus'],
    note: 'Structures beyond the set depth are not imaged at all; no amount of gain brings them back. Increase the depth until the whole of both atria is in view.',
  },
  {
    id: 'frame-rate',
    viewId: 'echo-a4c',
    problem: 'The frame rate is too low to follow the valve leaflets moving.',
    answer: 'sector-narrow',
    distractors: ['gain-down', 'harmonics', 'dynamic-range-up'],
    note: 'Each frame is built line by line; a narrower sector needs fewer lines, so frames come faster. Less depth helps too.',
  },
  {
    id: 'focus',
    viewId: 'echo-plax',
    problem: 'The mitral valve looks smeared from side to side, while structures nearer the transducer are crisp.',
    answer: 'focus',
    distractors: ['gain-down', 'harmonics', 'zoom'],
    note: 'Lateral resolution is best at the focal zone. Put the focus at the level of the structure being studied.',
  },
  {
    id: 'harmonics',
    viewId: 'echo-a4c',
    problem: 'In a large patient the endocardial border is hard to see, with haze filling the cavity.',
    answer: 'harmonics',
    distractors: ['gain-up', 'dynamic-range-up', 'zoom'],
    note: 'Tissue harmonic imaging builds the image from echoes at twice the transmitted frequency, which cuts haze and clutter and sharpens the border. It is on by default for most adult echo.',
  },
  {
    id: 'penetration',
    viewId: 'echo-a4c',
    problem: 'Even with the far-field TGC at maximum, the far field of a large patient stays too faint to see.',
    answer: 'freq-down',
    distractors: ['gain-up', 'sector-narrow', 'dynamic-range-up'],
    note: 'Higher frequencies are absorbed sooner. A lower frequency reaches deeper, at some cost to resolution.',
  },
  {
    id: 'harsh',
    viewId: 'echo-plax',
    problem: 'The image looks harsh, almost black and white, with few shades of grey.',
    answer: 'dynamic-range-up',
    distractors: ['gain-down', 'harmonics', 'tgc-near-down'],
    note: 'Dynamic range (compression) sets how many shades of grey are shown. More range gives a softer image with more grey; less gives more contrast.',
  },
  {
    id: 'colour-aliasing',
    viewId: 'echo-a4c',
    problem: 'Colour Doppler over normal mitral inflow shows a mosaic of reds and blues.',
    answer: 'colour-scale-up',
    distractors: ['colour-gain-down', 'wall-filter-down', 'colour-box-smaller'],
    note: 'Flow faster than the colour scale wraps round into the opposite colour (aliasing). Raising the scale (Nyquist limit) shows normal flow as one colour again.',
  },
  {
    id: 'colour-bleed',
    viewId: 'echo-a4c',
    problem: 'Colour spills out past the walls into the tissue around the chambers.',
    answer: 'colour-gain-down',
    distractors: ['colour-scale-up', 'gain-down', 'wall-filter-down'],
    note: 'Too much colour gain paints noise as flow, outside the blood pool. Turn it up until speckle appears in the tissue, then back down just below that.',
  },
  {
    id: 'colour-slow-flow',
    viewId: 'echo-sub-ivc',
    problem: 'The slow flow in the hepatic vein does not fill with colour.',
    answer: 'colour-scale-down',
    distractors: ['colour-scale-up', 'colour-gain-down', 'colour-box-smaller'],
    note: 'A scale set for fast cardiac flow misses slow venous flow. Lower the colour scale (and the wall filter, which removes the slowest signals).',
  },
  {
    id: 'colour-frame-rate',
    viewId: 'echo-a4c',
    problem: 'With colour on, the frame rate drops so low that the jet flickers.',
    answer: 'colour-box-smaller',
    distractors: ['colour-scale-up', 'colour-gain-down', 'gain-down'],
    note: 'Colour takes several pulses per line, so a big colour box slows the frame rate. Make the box just big enough to cover the flow being studied.',
  },
  {
    id: 'pw-aliasing',
    viewId: 'echo-a4c',
    problem: 'The PW mitral inflow trace wraps round: the tops of the E waves appear below the baseline.',
    answer: 'pw-scale-baseline',
    distractors: ['doppler-gain-down', 'sweep-up', 'wall-filter-down'],
    note: 'PW aliases when the velocity is higher than the scale allows. Raise the scale, and move the baseline to give more room on the side the flow is on.',
  },
  {
    id: 'pw-too-fast',
    viewId: 'echo-a5c',
    problem: 'Through a narrowed aortic valve, the PW signal still aliases with the scale at its maximum.',
    answer: 'pw-to-cw',
    distractors: ['doppler-gain-down', 'sweep-up', 'colour-scale-up'],
    note: 'PW cannot measure velocities above its Nyquist limit at that depth. CW has no such limit, which is why stenotic jets are measured with CW.',
  },
  {
    id: 'trace-small',
    viewId: 'echo-a4c',
    problem: 'The mitral inflow trace is tiny, using only a fifth of the height of the display.',
    answer: 'doppler-scale-down',
    distractors: ['doppler-gain-down', 'sweep-up', 'pw-to-cw'],
    note: 'Set the scale so the trace fills most of the display: measurements on a small trace are less precise.',
  },
  {
    id: 'trace-noisy',
    viewId: 'echo-a4c',
    problem: 'The spectral display is full of speckle above and below the trace.',
    answer: 'doppler-gain-down',
    distractors: ['doppler-scale-down', 'wall-filter-down', 'sweep-up'],
    note: 'Too much Doppler gain fills the background with noise and blurs the edge of the trace, overestimating the peak velocity.',
  },
  {
    id: 'sweep-slow',
    viewId: 'echo-plax',
    problem: 'The M-mode trace is so compressed that the cycles run together and intervals cannot be measured.',
    answer: 'sweep-up',
    distractors: ['doppler-scale-down', 'gain-down', 'depth-down'],
    note: 'Sweep speed sets how fast the trace scrolls. Faster spreads each cycle out for timing and measuring; slower fits more cycles on, for looking at variation with breathing.',
  },
];
