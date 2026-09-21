import type { Workflow } from '../types';

/** Procedures, drilled in order on the consoles themselves.
 *
 *  A quiz can tell you what Freeze does. It cannot tell you that Freeze comes
 *  after you have the view and before you scroll the cine buffer, or that the
 *  exam is not finished until End Exam is pressed — and those are ordering
 *  facts, which is exactly the kind of thing people get wrong under pressure.
 *
 *  Steps flagged `convention` are how a department chooses to work rather than
 *  how the machine behaves. They are worth learning because you will be
 *  expected to follow them, and worth flagging because they do not transfer:
 *  check your own protocol rather than assuming the value here.
 */

export const workflows: Workflow[] = [
  {
    id: 'ge-basic-exam',
    name: 'GE LOGIQ S8 · a full exam',
    subtitle: 'Register the patient, scan, store, end the exam',
    machine: 'GE LOGIQ S8',
    intro:
      'From an idle machine to a closed study. The view changes as you move between the touch panel and the control panel, exactly as your eyes would.',
    steps: [
      {
        diagramId: 'ge-logiq-touch-panel',
        regionId: 'patient',
        prompt: 'A new patient has arrived. Open the screen where the study is registered.',
        result:
          'The patient screen appears on the monitor. New Patient is what you press there — starting a study without it means your images join whoever was scanned last.',
      },
      {
        diagramId: 'ge-logiq-touch-panel',
        regionId: 'probe-connected',
        prompt:
          'Demographics are entered and saved. Now pick the transducer — you are doing an adult transthoracic echo.',
        result:
          'The cardiac probe is live. A phased array with a small footprint, so it fits in an intercostal space. If it had not been listed, the cable would not have been seated in an active port.',
      },
      {
        diagramId: 'ge-logiq-touch-panel',
        regionId: 'model',
        prompt: 'The probe is selected. Now set the machine up for the kind of exam you are doing.',
        result:
          'The preset menu opens: exam category first, then the preset inside it. Adult echo means the cardiac category. Which preset within it is a departmental choice.',
        convention: true,
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'b-mode',
        prompt: 'You are at the patient with the probe on the chest and no image yet. Start two-dimensional imaging.',
        result:
          'Live grey scale. The same knob turns to set overall gain, which is where you start before touching anything else.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'joystick',
        prompt: 'The left ventricle fills only the top third of the sector. Fix the field of view.',
        result:
          'Depth reduced, so the ventricle fills the sector and the frame rate goes up. Crop to what you are looking at rather than scanning at maximum depth.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'auto-optimize',
        prompt: 'The image is usable but flat. Let the machine take one pass at the gain and grey map.',
        result:
          'Gain and grey map set from the image in front of it. A starting point, not a finish — it cannot know which band of the image you care about.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'tgc',
        prompt: 'The near field is now too bright and the apex is still dark. Correct the brightness at depth.',
        result:
          'Each slider brightens one horizontal band. This is the control for "wrong at one depth"; overall gain is the control for "wrong everywhere".',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'color-flow',
        prompt: 'The image is good. Now check whether the mitral valve leaks.',
        result:
          'A colour box you steer and size. Turn the same knob for colour gain — up until just before speckle appears in the tissue.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'print-keys',
        prompt:
          'You want a moving loop of this view, not a single frame. Capture it — the image is still live.',
        result:
          'Pressed during live scanning, this stores a cine loop of a preconfigured length. Freezing first would have given you a still instead. Loop length itself is a setup choice.',
        convention: true,
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'freeze',
        prompt: 'Now you want a still for a measurement. Stop the image.',
        result:
          'The key lights green and the cine buffer is still there — the trackball scrolls back through the last few seconds so you can land on the frame you actually wanted.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'measure',
        prompt: 'You have the right frame. Take a distance measurement on it.',
        result:
          'A caliper appears. Trackball to the first point, trackball key to anchor, trackball to the second, key again — the result window gives you the distance.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'comment',
        prompt: 'This was taken from an off-axis window. Record that on the image before you store it.',
        result:
          'The trackball becomes a text cursor and the comment library appears on the touch panel. An unlabelled non-standard view is one a reviewer has to guess at.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'print-keys',
        prompt: 'Measured and labelled. Store this frame to the study.',
        result: 'Stored. It appears as a thumbnail on the clipboard along with everything else in this exam.',
      },
      {
        diagramId: 'ge-logiq-touch-panel',
        regionId: 'end-exam',
        prompt: 'Scanning is finished and everything is stored. One thing left — and it is the one people forget.',
        result:
          'The study is closed and committed. Skip this and the images are stored but the exam stays open, so the next patient\'s images join it and the study never reaches the archive as a finished thing.',
      },
    ],
  },

  {
    id: 'ge-shutdown',
    name: 'GE LOGIQ S8 · proper shutdown',
    subtitle: 'Three steps, in this order',
    machine: 'GE LOGIQ S8',
    intro: 'Short, and worth drilling because the wrong version of it risks the image database.',
    steps: [
      {
        diagramId: 'ge-logiq-touch-panel',
        regionId: 'end-exam',
        prompt: 'The list is finished and you are shutting down. Do the thing that has to happen first.',
        result: 'Exam closed. Never shut down with a study still open.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'power',
        prompt: 'The exam is closed. Begin the shutdown.',
        result:
          'A light press — the System Exit window appears on the monitor. Holding it down to force a power-off is what you are avoiding.',
      },
      {
        diagramId: 'ge-logiq-console',
        regionId: 'trackball',
        prompt: 'The System Exit window is on screen, offering Logoff, Sleep, Shutdown and Cancel. Choose Shutdown.',
        result: 'Trackball to Shutdown, then set. The system closes down cleanly.',
      },
    ],
  },

  {
    id: 'affiniti-exam',
    name: 'Philips Affiniti 70 · a full exam',
    subtitle: 'Start the study, optimise, acquire, end it',
    machine: 'Philips Affiniti 70',
    intro:
      'The same shape of exam on the other console. Notice how much moves onto the touch screen compared with the GE, and how much of the rest lives in two pods either side of the trackball.',
    steps: [
      {
        diagramId: 'affiniti-touchscreen',
        regionId: 'workflow-area',
        prompt: 'A new patient. Start the study — the key you want is at one end of the top strip.',
        result:
          'The patient screen opens. Last name and first name are the minimum; tab moves between the fields.',
      },
      {
        diagramId: 'affiniti-touchscreen',
        regionId: 'transducers-presets',
        prompt: 'Patient entered. Choose the transducer and load the preset for an adult echo.',
        result:
          'Touch the cardiac probe, then the cardiac preset beneath it. Exactly which preset is a departmental choice — check yours.',
        convention: true,
      },
      {
        diagramId: 'affiniti-panel',
        regionId: 'mode-controls',
        prompt: 'Probe on the chest, nothing on screen yet. Start two-dimensional imaging.',
        result:
          '2D is also the way back: whatever stack of colour and spectral you build later, this key returns you to plain grey scale.',
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'iscan',
        prompt: 'A difficult body habitus and a dull image. Let the machine set the brightness first.',
        result: 'Brightness set automatically — the quickest first move before you fine-tune by hand.',
      },
      {
        diagramId: 'affiniti-panel',
        regionId: 'tgc',
        prompt: 'Better overall, but the far field is still too dark. Correct brightness at that depth only.',
        result:
          'Eight sliders, top one nearest the probe. Because depth costs signal, the lower ones usually end up further across.',
      },
      {
        diagramId: 'affiniti-panel',
        regionId: 'depth-focus',
        prompt: 'You are interrogating the mitral valve and want the beam at its narrowest right at that depth.',
        result:
          'The focal indicator moves beside the image. Lateral resolution is best at the focus and worse everywhere else, so put it on the structure that matters.',
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'soft-keys',
        prompt: 'Before capturing a loop, set how long that loop should be. The control is a knob — which row?',
        result:
          'Loop Length is one of the soft keys; turn its knob to set the duration. How many beats is a departmental choice — three is common.',
        convention: true,
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'acquire1',
        prompt: 'The view is good and the image is live. Capture the loop.',
        result:
          'Pressed live, this stores a loop of the length you just set. Freezing first would have given you a still.',
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'freeze',
        prompt: 'Now you want a single frame to measure on. Stop the image.',
        result: 'Imaging stops and the trackball is handed the cine buffer.',
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'trackball',
        prompt: 'Frozen. Get to the exact frame you want.',
        result: 'The ball scrolls the buffer frame by frame. This is why you freeze rather than trying to time the press.',
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'measure',
        prompt: 'You are on the right frame. Take the measurement.',
        result:
          'Calipers appear. The trackball moves them; its buttons anchor and complete — and the arbitration icon on the display tells you which button is which.',
      },
      {
        diagramId: 'affiniti-controls',
        regionId: 'acquire1',
        prompt: 'Measured. Store this frame.',
        result: 'The still is acquired to the study and appears in the thumbnails along the bottom of the display.',
      },
      {
        diagramId: 'affiniti-touchscreen',
        regionId: 'workflow-area',
        prompt: 'Everything is captured. Close the study.',
        result:
          'End Exam saves the study data. As on any system, the exam is not finished until you press it.',
      },
    ],
  },
];

export function workflowById(id: string): Workflow | undefined {
  return workflows.find((w) => w.id === id);
}
