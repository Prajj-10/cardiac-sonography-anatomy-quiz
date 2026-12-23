/** Teaching content for the 3D heart. Geometry lives in public/models/heart.glb,
 *  built by scripts/build-heart.cjs; this file is everything said about it.
 *  Keys are the GLB's node names. */

export type HeartGroup =
  | 'chamber'
  | 'wall'
  | 'valve'
  | 'apparatus'
  | 'artery'
  | 'vein'
  | 'coronary'
  | 'cardiac-vein'
  | 'fibrous';

export const HEART_GROUP_LABELS: Record<HeartGroup, string> = {
  chamber: 'Chambers (blood pools)',
  wall: 'Walls & myocardium',
  valve: 'Valves',
  apparatus: 'Papillary muscles',
  // Grouped by colour, which follows the blood each vessel carries, not by
  // artery or vein: the pulmonary arteries are blue and the pulmonary veins
  // red. The labels say so, so a pulmonary vein is never called an artery.
  artery: 'Great vessels · oxygen-rich',
  vein: 'Great vessels · oxygen-poor',
  coronary: 'Coronary arteries',
  'cardiac-vein': 'Cardiac veins',
  fibrous: 'Ligaments',
};

export interface HeartPart {
  name: string;
  abbr?: string;
  group: HeartGroup;
  note: string;
  /** Echo views where this is seen and named. */
  views?: string;
  /** Not in BodyParts3D — built for this app from the parts around it. */
  derived?: boolean;
}

/** Colour by what the vessel carries, the textbook convention both reference
 *  figures use: oxygenated red, deoxygenated blue. The pulmonary arteries are
 *  blue and the pulmonary veins red, which is the point worth learning. */
export const HEART_COLOURS: Record<HeartGroup, string> = {
  chamber: '#5a1212',
  wall: '#c27f70',
  valve: '#ead9ae',
  apparatus: '#a3564a',
  artery: '#c4463c',
  vein: '#4b6fb3',
  coronary: '#d83a2e',
  'cardiac-vein': '#3e6cb3',
  fibrous: '#e6dfcc',
};

/** Ventricular myocardium colour, slightly deeper than the atrial walls. */
export const MYOCARDIUM_COLOUR = '#b2614f';

export const HEART_PARTS: Record<string, HeartPart> = {
  // ---------------------------------------------------------------- chambers
  'ra-cavity': {
    name: 'Right atrium',
    group: 'chamber',
    note: 'Receives the systemic venous return from the superior and inferior venae cavae and the coronary sinus. Shown here as its blood pool — the space, not the wall.',
    views: 'A4C, RV-focused A4C, coronary sinus view, PSAX at aortic valve, RV inflow, subcostal 4C and IVC',
  },
  'la-cavity': {
    name: 'Left atrium',
    group: 'chamber',
    note: 'Receives the four pulmonary veins. The most posterior chamber, which is why it sits at the bottom of a parasternal view and at the far field of an apical one.',
    views: 'PLAX, A4C, A2C, A3C, PSAX at aortic valve, suprasternal long and short axis',
  },
  'rv-cavity': {
    name: 'Right ventricle',
    group: 'chamber',
    note: 'The most anterior chamber, directly behind the sternum. Crescent-shaped in short axis because it wraps around the septal side of the LV.',
    views: 'PLAX (as the RVOT), A4C, RV-focused A4C, PSAX, subcostal 4C',
  },
  'lv-cavity': {
    name: 'Left ventricle',
    group: 'chamber',
    note: 'A truncated ellipsoid, round in short axis. Its long axis runs from the mitral annulus to the apex, pointing left, anterior and inferior — which is why the apical window is found where the apex beat is.',
    views: 'PLAX, every apical view, PSAX from the mitral valve to the apex, subcostal 4C and short axis',
  },

  // ---------------------------------------------------------------- walls
  'ra-wall': {
    name: 'Right atrial wall',
    group: 'wall',
    note: 'Thin-walled, with the right auricle (appendage) projecting forward over the root of the aorta. Includes the region where the venae cavae enter.',
  },
  'la-wall': {
    name: 'Left atrial wall',
    group: 'wall',
    note: 'Includes the left auricle (appendage), which curls round the left side of the pulmonary trunk. The appendage is where atrial thrombus forms in atrial fibrillation — it needs a TOE to see well.',
  },
  myocardium: {
    name: 'Ventricular myocardium',
    group: 'wall',
    derived: true,
    note: 'The muscle of both ventricles and the septum between them. Select a region to see which wall segment it is.',
  },

  // ---------------------------------------------------------------- valves
  'mv-anterior': {
    name: 'Anterior mitral leaflet',
    group: 'valve',
    note: 'The larger, longer leaflet, in fibrous continuity with the aortic valve — so it forms part of the LV outflow tract. In PLAX it swings toward the septum in diastole.',
    views: 'PLAX, A4C, A2C, A3C, PSAX at mitral level',
  },
  'mv-posterior': {
    name: 'Posterior mitral leaflet',
    group: 'valve',
    note: 'Shorter but with a longer attachment round the annulus. Divided into three scallops (P1–P3) that are named in reports of prolapse.',
    views: 'PLAX, A4C, A2C, A3C, PSAX at mitral level',
  },
  'tv-anterior': {
    name: 'Anterior tricuspid leaflet',
    group: 'valve',
    note: 'The largest tricuspid leaflet. Seen with the septal leaflet in A4C and with the posterior leaflet in the RV inflow view.',
    views: 'A4C, RV inflow, PSAX at aortic valve',
  },
  'tv-posterior': {
    name: 'Posterior tricuspid leaflet',
    group: 'valve',
    note: 'The smallest leaflet. The RV inflow view is the standard way to see it, since A4C shows the anterior and septal leaflets instead.',
    views: 'RV inflow, subcostal IVC',
  },
  'tv-septal': {
    name: 'Septal tricuspid leaflet',
    group: 'valve',
    note: 'Attached to the septum slightly closer to the apex than the anterior mitral leaflet — the normal apical offset that tells you which AV valve is which in A4C.',
    views: 'A4C, A5C, PSAX at aortic valve, subcostal 4C',
  },
  'av-rcc': {
    name: 'Right coronary cusp',
    abbr: 'RCC',
    group: 'valve',
    note: 'The most anterior aortic cusp; the right coronary artery arises from its sinus. Sits beside the RVOT in short axis.',
    views: 'PLAX, PSAX at aortic valve, A5C, A3C',
  },
  'av-lcc': {
    name: 'Left coronary cusp',
    abbr: 'LCC',
    group: 'valve',
    note: 'The left main coronary artery arises from its sinus. Lies toward the pulmonary artery side in short axis.',
    views: 'PSAX at aortic valve',
  },
  'av-ncc': {
    name: 'Non-coronary cusp',
    abbr: 'NCC',
    group: 'valve',
    note: 'The posterior cusp, beside the interatrial septum — no coronary artery arises from it. Seen in PLAX opposite the right coronary cusp.',
    views: 'PLAX, PSAX at aortic valve, A5C, A3C',
  },
  'pv-anterior': {
    name: 'Anterior pulmonic cusp',
    group: 'valve',
    note: 'The pulmonary cusp that does not face the aorta. Seen with the right cusp in the RV outflow and short axis views.',
    views: 'RV outflow, PSAX at aortic valve',
  },
  'pv-right': {
    name: 'Right pulmonic cusp',
    group: 'valve',
    note: 'One of the two pulmonary cusps facing the aorta. In short axis it is the one nearer the aortic valve.',
    views: 'RV outflow, PSAX at aortic valve',
  },
  'pv-left': {
    name: 'Left pulmonic cusp',
    group: 'valve',
    note: 'The other cusp facing the aorta, posterior and to the left. Rarely separated from the other two on a transthoracic study.',
  },

  // ---------------------------------------------------------------- papillary
  'lv-pap-al': {
    name: 'Anterolateral papillary muscle',
    group: 'apparatus',
    note: 'Arises from the anterolateral wall. Dual blood supply (LAD and circumflex), so it ruptures far less often than the posteromedial muscle after an infarct.',
    views: 'PSAX at papillary level',
  },
  'lv-pap-pm': {
    name: 'Posteromedial papillary muscle',
    group: 'apparatus',
    note: 'Arises from the inferior wall beside the septum. Usually a single blood supply (the posterior descending artery), which makes it the one that ruptures in an inferior infarct.',
    views: 'PLAX, PSAX at papillary level',
  },
  'rv-pap-anterior': {
    name: 'Anterior papillary muscle (RV)',
    group: 'apparatus',
    note: 'The largest RV papillary muscle. The moderator band usually runs from the septum to its base.',
  },
  'rv-pap-posterior': {
    name: 'Posterior papillary muscle (RV)',
    group: 'apparatus',
    note: 'Arises from the inferior wall of the RV.',
  },
  'rv-pap-septal': {
    name: 'Septal papillary muscle (RV)',
    group: 'apparatus',
    note: 'Small and inconsistent. The RV has papillary muscles on its septum and the LV does not — one of the ways to tell the ventricles apart in congenital disease.',
  },

  // ---------------------------------------------------------------- great vessels
  'aorta-ascending': {
    name: 'Ascending aorta',
    group: 'artery',
    note: 'From the aortic valve to the arch. Measured at the sinuses and the sinotubular junction in PLAX.',
    views: 'PLAX, A5C, A3C, apical long axis, suprasternal long axis',
  },
  'aorta-arch': {
    name: 'Aortic arch',
    group: 'artery',
    note: 'Arches posteriorly and to the left over the pulmonary bifurcation, giving off the three head and arm vessels. Seen from the suprasternal notch.',
    views: 'Suprasternal long axis (in its length) and short axis (cut across)',
  },
  brachiocephalic: {
    name: 'Brachiocephalic artery',
    group: 'artery',
    note: 'First branch of the arch, dividing into the right subclavian and right common carotid.',
    views: 'Suprasternal long axis',
  },
  'l-common-carotid': {
    name: 'Left common carotid artery',
    group: 'artery',
    note: 'Second branch of the arch.',
    views: 'Suprasternal long axis',
  },
  'l-subclavian': {
    name: 'Left subclavian artery',
    group: 'artery',
    note: 'Third and last branch of the arch. Coarctation usually sits just beyond it.',
    views: 'Suprasternal long axis',
  },
  'pulmonary-trunk': {
    name: 'Pulmonary trunk',
    abbr: 'MPA',
    group: 'vein',
    note: 'Carries deoxygenated blood from the RV — coloured blue here for that reason, though it is an artery. Wraps round the left of the aortic root before dividing.',
    views: 'RV outflow, PSAX at aortic valve and bifurcation, subcostal SAX',
  },
  rpa: {
    name: 'Right pulmonary artery',
    group: 'vein',
    note: 'Passes behind the ascending aorta and the SVC. In the bifurcation view it heads off to the left of the screen.',
    views: 'PSAX at the bifurcation, suprasternal long axis (cut across) and short axis (in its length)',
  },
  lpa: {
    name: 'Left pulmonary artery',
    group: 'vein',
    note: 'The shorter, more direct continuation of the trunk. Tethered to the underside of the arch by the ligamentum arteriosum.',
    views: 'PSAX at the bifurcation',
  },
  svc: {
    name: 'Superior vena cava',
    group: 'vein',
    note: 'Returns blood from the head and arms to the top of the right atrium.',
    views: 'Suprasternal short axis',
  },
  ivc: {
    name: 'Inferior vena cava',
    group: 'vein',
    note: 'Enters the floor of the right atrium. Its size and how far it collapses on a sniff give the right atrial pressure estimate — measured in the subcostal IVC view.',
    views: 'Subcostal IVC, RV inflow',
  },
  rspv: {
    name: 'Right superior pulmonary vein',
    group: 'artery',
    note: 'Carries oxygenated blood — red, though it is a vein. The pulmonary vein most often seen in A4C, entering the LA beside the interatrial septum; PW here gives the pulmonary vein flow pattern.',
    views: 'A4C, suprasternal short axis',
  },
  ripv: {
    name: 'Right inferior pulmonary vein',
    group: 'artery',
    note: 'Enters the back of the left atrium low on the right.',
    views: 'Suprasternal short axis',
  },
  lspv: {
    name: 'Left superior pulmonary vein',
    group: 'artery',
    note: 'Enters the left atrium just below the left auricle — the ridge between them is a common mimic of thrombus.',
    views: 'Suprasternal short axis',
  },
  lipv: {
    name: 'Left inferior pulmonary vein',
    group: 'artery',
    note: 'Enters the back of the left atrium low on the left.',
    views: 'Suprasternal short axis',
  },
  'lig-arteriosum': {
    name: 'Ligamentum arteriosum',
    group: 'fibrous',
    derived: true,
    note: 'The fibrous remnant of the fetal ductus arteriosus, between the left pulmonary artery and the underside of the arch. A ductus that never closes is a patent ductus arteriosus.',
  },

  // ---------------------------------------------------------------- coronary arteries
  rca: {
    name: 'Right coronary artery',
    abbr: 'RCA',
    group: 'coronary',
    note: 'Arises from the right coronary sinus and runs in the right atrioventricular groove. Supplies the RV, the inferior wall in most people, and usually the AV node.',
  },
  'rca-marginal': {
    name: 'Right marginal artery',
    group: 'coronary',
    note: 'Branch of the RCA running along the acute margin of the heart, over the RV free wall.',
  },
  pda: {
    name: 'Posterior descending artery',
    abbr: 'PDA',
    group: 'coronary',
    note: 'The posterior interventricular artery, in the inferior interventricular groove. From the RCA in about 85% of people (right dominant). Supplies the inferior septum and inferior wall.',
  },
  'left-main': {
    name: 'Left main coronary artery',
    group: 'coronary',
    note: 'Short trunk from the left coronary sinus, dividing into the LAD and the circumflex.',
  },
  lad: {
    name: 'Left anterior descending artery',
    abbr: 'LAD',
    group: 'coronary',
    note: 'The anterior interventricular artery, in the anterior interventricular groove down to the apex. Supplies the anterior wall, anterior septum and apex — anterior and apical wall motion abnormalities point here.',
  },
  diagonals: {
    name: 'Diagonal branches',
    group: 'coronary',
    note: 'Branches of the LAD running over the anterolateral wall.',
  },
  lcx: {
    name: 'Circumflex artery',
    abbr: 'LCx',
    group: 'coronary',
    note: 'Runs in the left atrioventricular groove round to the back of the heart. Supplies the lateral and inferolateral walls.',
  },

  // ---------------------------------------------------------------- cardiac veins
  'coronary-sinus': {
    name: 'Coronary sinus',
    group: 'cardiac-vein',
    note: 'Collects most of the heart’s venous blood and drains into the right atrium. Seen in cross section behind the mitral annulus in PLAX; a dilated one suggests a persistent left SVC.',
    views: 'PLAX, A2C, coronary sinus view (in its length)',
  },
  'great-cardiac-vein': {
    name: 'Great cardiac vein',
    group: 'cardiac-vein',
    note: 'Runs alongside the LAD and then the circumflex, becoming the coronary sinus.',
  },
  'middle-cardiac-vein': {
    name: 'Middle cardiac vein',
    group: 'cardiac-vein',
    note: 'Runs with the posterior descending artery in the inferior interventricular groove.',
  },
  'small-cardiac-vein': {
    name: 'Small cardiac vein',
    group: 'cardiac-vein',
    note: 'Runs with the right marginal artery and the RCA in the right AV groove.',
  },
  'posterior-lv-vein': {
    name: 'Posterior vein of the left ventricle',
    group: 'cardiac-vein',
    note: 'Drains the inferior surface of the LV into the coronary sinus.',
  },
  'right-marginal-vein': {
    name: 'Right marginal vein',
    group: 'cardiac-vein',
    note: 'Runs along the acute margin over the RV free wall.',
  },
};

/** Ventricular wall segments, indexed by the _SEGMENT value the build stores
 *  on each myocardium vertex. Keep in step with SEG in the build script. */
export const MYO_SEGMENTS: { id: string; name: string; note: string; views: string }[] = [
  {
    id: 'lv-anterior',
    name: 'Left ventricle — anterior wall',
    note: 'LAD territory. Faces the anterior chest wall, above the anterior septum.',
    views: 'A2C, PSAX',
  },
  {
    id: 'lv-anterolateral',
    name: 'Left ventricle — anterolateral wall',
    note: 'LAD (diagonals) and circumflex territory. The lateral wall in A4C. Anchors the anterolateral papillary muscle.',
    views: 'A4C, PSAX',
  },
  {
    id: 'lv-inferolateral',
    name: 'Left ventricle — inferolateral wall',
    note: 'Circumflex territory. What older reports call the posterior wall — the wall at the bottom of a PLAX.',
    views: 'PLAX, A3C, PSAX',
  },
  {
    id: 'lv-inferior',
    name: 'Left ventricle — inferior wall',
    note: 'Sits on the diaphragm. RCA territory in most people (via the PDA). Anchors the posteromedial papillary muscle.',
    views: 'A2C, PSAX',
  },
  {
    id: 'ivs-inferior',
    name: 'Interventricular septum — inferior',
    note: 'The inferoseptal segment, supplied by the PDA. The septum seen in A4C.',
    views: 'A4C, PSAX, subcostal 4C',
  },
  {
    id: 'ivs-anterior',
    name: 'Interventricular septum — anterior',
    note: 'The anteroseptal segment, supplied by the LAD’s septal perforators. The septum seen in PLAX and A3C.',
    views: 'PLAX, A3C, PSAX',
  },
  {
    id: 'lv-apex',
    name: 'Left ventricle — apex',
    note: 'The thinnest part of the LV, and LAD territory. Where apical thrombus forms after an anterior infarct; foreshortened apical views cut it off.',
    views: 'All apical views',
  },
  {
    id: 'rv-anterior',
    name: 'Right ventricle — anterior free wall',
    note: 'Directly behind the sternum. Normally under 5 mm thick; a thicker wall suggests pressure overload. Measured in PLAX or subcostal.',
    views: 'PLAX, RV inflow',
  },
  {
    id: 'rv-inferior',
    name: 'Right ventricle — inferior wall',
    note: 'The diaphragmatic surface of the RV, resting on the diaphragm. The lower wall in the RV inflow view.',
    views: 'RV inflow, subcostal IVC',
  },
  {
    id: 'rvot',
    name: 'Right ventricular outflow tract',
    note: 'The smooth-walled infundibulum leading up to the pulmonary valve. Seen in the RV outflow and PSAX views.',
    views: 'RV outflow, PSAX at aortic valve',
  },
  {
    id: 'rv-lateral',
    name: 'Right ventricle — lateral wall',
    note: 'The free wall at the acute margin of the heart, out to the patient\u2019s right. The RV wall farthest from the septum in A4C — where TAPSE and RV free wall strain are measured.',
    views: 'A4C, RV-focused A4C (the whole wall), A5C, subcostal 4C',
  },
];

/** Camera presets. Directions are where the camera sits, in the model's frame
 *  (Y up, patient facing +Z). Front and back match the two textbook figures
 *  this view replaces. */
export const HEART_VIEWS: { id: string; label: string; dir: [number, number, number] }[] = [
  { id: 'front', label: 'Front', dir: [0, 0, 1] },
  { id: 'back', label: 'Back', dir: [0, 0, -1] },
  { id: 'left', label: 'Left side', dir: [1, 0, 0] },
  { id: 'right', label: 'Right side', dir: [-1, 0, 0] },
  { id: 'apex', label: 'From the apex', dir: [0.6, -0.55, 0.58] },
  { id: 'base', label: 'From above', dir: [0, 1, 0.15] },
];

export const HEART_ATTRIBUTION = {
  text: 'BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International. Ventricular myocardium and ligamentum arteriosum derived for this app.',
  href: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/',
  license: 'CC BY 4.0',
};
