/** What is worth knowing about each structure, written once and reused by
 *  every view it appears in. A view adds a sentence of its own where it is
 *  the view a measurement is made in, or where the structure looks different
 *  there. */

export const N = {
  // ------------------------------------------------------------- chambers
  lv: 'The left ventricle. Thick-walled and bullet-shaped, pumping into the systemic circulation — its size, wall thickness and function are the core of almost every study.',
  rv: 'The right ventricle, the most anterior chamber. Normally smaller than the LV and thin-walled; an RV as big as the LV in an apical view is dilated.',
  la: 'The left atrium, the most posterior chamber. Enlarges with long-standing raised filling pressure and with mitral disease; its volume is part of the diastolic assessment.',
  ra: 'The right atrium, receiving both venae cavae and the coronary sinus.',
  lvot: 'The left ventricular outflow tract, between the septum and the anterior mitral leaflet, leading up to the aortic valve. Its diameter feeds the stroke volume and aortic valve area calculations.',
  rvot: 'The right ventricular outflow tract — the smooth infundibulum leading to the pulmonary valve.',
  lvInflow: 'The LV inflow tract, where blood passes between the open mitral leaflets into the ventricle.',
  rvInflow: 'The RV inflow tract, where blood passes through the tricuspid valve into the RV.',
  mvOrifice: 'The mitral orifice — the opening between the two leaflets. Planimetered in this view to measure the area in mitral stenosis.',

  // ------------------------------------------------------------- walls
  antIvs: 'The anterior (anteroseptal) interventricular septum. LAD territory. Measured at end-diastole in PLAX along with the inferolateral wall.',
  infIvs: 'The inferior (inferoseptal) interventricular septum. Supplied by the posterior descending artery.',
  antLvWall: 'The anterior LV wall. LAD territory.',
  antLatLvWall: 'The anterolateral LV wall — the lateral wall of the apical four-chamber view. LAD and circumflex territory.',
  infLatLvWall: 'The inferolateral LV wall, what older reports call the posterior wall. Circumflex territory; measured at end-diastole in PLAX.',
  infLvWall: 'The inferior LV wall, sitting on the diaphragm. Usually RCA territory via the posterior descending artery.',
  lvApex: 'The LV apex — the thinnest part of the ventricle and LAD territory. A foreshortened view misses it, which is how apical thrombus and apical wall motion abnormalities get missed.',
  antRvWall: 'The anterior RV free wall, directly behind the sternum. Normally under 5 mm thick.',
  infRvWall: 'The inferior RV wall, the diaphragmatic surface of the right ventricle.',
  latRvWall: 'The lateral RV free wall. The base of this wall is where TAPSE is measured with M-mode in A4C.',
  rvotWall: 'The anterior wall of the RV outflow tract.',
  rvWalls: 'The RV free wall, wrapping round the septal side of the LV — crescent-shaped in short axis.',

  // ------------------------------------------------------------- septa & apparatus
  ias: 'The interatrial septum, with the thin fossa ovalis in its middle. Its thinness causes dropout in apical views, so atrial septal defects are confirmed from the subcostal window, where the beam meets it square on.',
  moderatorBand: 'The moderator band, a muscle bundle across the RV apex carrying part of the right bundle branch. It identifies the RV — and is a normal finding, not a mass or thrombus.',
  chordae: 'Chordae tendineae, tethering the mitral leaflets to the papillary muscles so the leaflets cannot prolapse into the atrium in systole.',
  pmPap: 'The posteromedial papillary muscle, on the inferior wall. Single blood supply from the posterior descending artery, so it is the one that ruptures after an inferior infarct.',
  alPap: 'The anterolateral papillary muscle, on the anterolateral wall. Dual supply from the LAD and circumflex, so it rarely ruptures.',

  // ------------------------------------------------------------- valves
  amvl: 'The anterior mitral leaflet — the larger one, in fibrous continuity with the aortic valve, so it forms part of the LV outflow tract.',
  pmvl: 'The posterior mitral leaflet — shorter, with a longer hinge round the annulus. Its three scallops (P1–P3) are where most prolapse happens.',
  atvl: 'The anterior tricuspid leaflet, the largest of the three.',
  stvl: 'The septal tricuspid leaflet. It hinges slightly nearer the apex than the anterior mitral leaflet — the normal apical offset that tells the two AV valves apart.',
  ptvl: 'The posterior tricuspid leaflet, the smallest. The RV inflow view is the way to see it.',
  rcc: 'The right coronary cusp of the aortic valve, the most anterior — the RCA arises from its sinus.',
  lcc: 'The left coronary cusp. The left main coronary artery arises from its sinus.',
  ncc: 'The non-coronary cusp, posterior, beside the interatrial septum. No coronary artery arises from it.',
  antPvCusp: 'The anterior cusp of the pulmonic valve.',
  rightPvCusp: 'The right cusp of the pulmonic valve, the one nearer the aorta.',

  // ------------------------------------------------------------- vessels
  aoRoot: 'The aortic root — the sinuses of Valsalva just above the valve. Measured at end-diastole, leading edge to leading edge.',
  ascAo: 'The ascending aorta, beyond the sinotubular junction. Measured in PLAX; dilatation is followed up over years.',
  descAo: 'The descending thoracic aorta, seen in cross section behind the left atrium. It is the landmark that separates a pericardial effusion (in front of it) from a pleural one (behind it).',
  mpa: 'The main pulmonary artery. PW here, just past the valve, gives the RV outflow acceleration time.',
  rpa: 'The right pulmonary artery, passing behind the ascending aorta.',
  lpa: 'The left pulmonary artery, the more direct continuation of the main pulmonary artery.',
  coronarySinus: 'The coronary sinus, in the posterior AV groove. Seen end-on here; a dilated one suggests a persistent left superior vena cava.',
  rspv: 'The right superior pulmonary vein, entering the LA beside the interatrial septum. PW in this vein gives the pulmonary venous flow pattern used in diastolic assessment.',
  ivc: 'The inferior vena cava, entering the right atrium. Its diameter and how much it collapses with a sniff estimate right atrial pressure.',
  hepaticVein: 'A hepatic vein, draining into the IVC just below the right atrium. PW here shows systolic flow reversal in severe tricuspid regurgitation.',

  // ------------------------------------------------------------- surroundings
  antPeri: 'The anterior pericardium. Fluid between it and the RV free wall is an anterior effusion — though anterior fat pads are a common mimic.',
  postPeri: 'The posterior pericardium, the brightest reflector in the view. A pericardial effusion appears as an echo-free space between it and the inferolateral wall.',
  liver: 'The liver — the acoustic window the subcostal views are taken through. It is why these views work when the lungs block every other window.',
} as const;
