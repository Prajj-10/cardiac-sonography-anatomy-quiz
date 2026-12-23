/** The order of views in a standard adult transthoracic study, following
 *  the ASE 2019 guideline (Mitchell et al., Guidelines for performing a
 *  comprehensive transthoracic echocardiographic examination in adults,
 *  JASE 2019). Labs adapt the order, so this is the guideline's sequence,
 *  not the only right one. */

export interface ProtocolStep {
  viewId: string;
  /** What this step adds to the study. */
  why: string;
}

export interface ProtocolWindow {
  windowId: string;
  steps: ProtocolStep[];
}

export const PROTOCOL: ProtocolWindow[] = [
  {
    windowId: 'echo-parasternal',
    steps: [
      { viewId: 'echo-plax', why: 'The first view: LV size and wall thickness, the aortic root, the mitral and aortic valves.' },
      { viewId: 'echo-rv-inflow', why: 'Tilt toward the right hip: the tricuspid valve and the right atrium.' },
      { viewId: 'echo-rv-outflow', why: 'Tilt toward the left shoulder: the RV outflow tract and pulmonary valve.' },
      { viewId: 'echo-psax-aortic', why: 'Rotate clockwise to short axis: the aortic valve leaflets, with the tricuspid and pulmonary valves round it.' },
      { viewId: 'echo-psax-bifurcation', why: 'Tilt up from the aortic valve: the main pulmonary artery and its branches.' },
      { viewId: 'echo-psax-mitral', why: 'Tilt down toward the apex: the mitral leaflets and the basal LV segments.' },
      { viewId: 'echo-psax-papillary', why: 'Further toward the apex: the mid LV segments and both papillary muscles.' },
      { viewId: 'echo-psax-apex', why: 'The last short-axis level: the apical segments.' },
    ],
  },
  {
    windowId: 'echo-apical',
    steps: [
      { viewId: 'echo-a4c', why: 'All four chambers: size, function and both AV valves, with Doppler of mitral inflow and tissue Doppler.' },
      { viewId: 'echo-a4c-rv', why: 'The same view centred on the RV, for RV size, TAPSE and S′.' },
      { viewId: 'echo-a4c-cs', why: 'Tilt back: the coronary sinus along its length.' },
      { viewId: 'echo-a5c', why: 'Tilt forward: the LVOT and aortic valve, for PW and CW Doppler.' },
      { viewId: 'echo-a2c', why: 'Rotate counter-clockwise from A4C: the anterior and inferior walls.' },
      { viewId: 'echo-a3c', why: 'Rotate further: the anteroseptal and inferolateral walls, with the LVOT.' },
    ],
  },
  {
    windowId: 'echo-subcostal',
    steps: [
      { viewId: 'echo-sub-4c', why: 'The interatrial septum, the RV free wall and any pericardial fluid.' },
      { viewId: 'echo-sub-sax-aortic', why: 'Rotate to short axis at the base, when the parasternal views are poor.' },
      { viewId: 'echo-sub-sax-mitral', why: 'Tilt toward the apex: the mitral valve and LV in short axis.' },
      { viewId: 'echo-sub-ivc', why: 'The IVC and its collapse on a sniff, to estimate RA pressure.' },
      { viewId: 'echo-sub-abd-ao', why: 'Slide left: the abdominal aorta, for flow reversal in aortic regurgitation.' },
    ],
  },
  {
    windowId: 'echo-suprasternal',
    steps: [
      { viewId: 'echo-ssn-lax', why: 'The aortic arch and its branches, for coarctation and the descending aorta.' },
      { viewId: 'echo-ssn-sax', why: 'Rotate: the arch in cross section over the right pulmonary artery and left atrium.' },
    ],
  },
];

/** Every step, in order. */
export const PROTOCOL_STEPS: ProtocolStep[] = PROTOCOL.flatMap((w) => w.steps);
