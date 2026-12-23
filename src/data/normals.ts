/** Normal values and cut-offs, each from a named ASE guideline. The
 *  numbers are the guidelines' own; nothing is rounded except where the
 *  guideline's limit is given to a decimal place and the choices say so.
 *
 *  - ASE 2015: Lang et al., Recommendations for cardiac chamber
 *    quantification by echocardiography in adults (JASE 2015).
 *  - ASE 2010: Rudski et al., Guidelines for the echocardiographic
 *    assessment of the right heart in adults (JASE 2010).
 *  - ASE 2016: Nagueh et al., Recommendations for the evaluation of left
 *    ventricular diastolic function (JASE 2016). */

export type Source = 'ASE 2015' | 'ASE 2010' | 'ASE 2016';

export const SOURCE_NAMES: Record<Source, string> = {
  'ASE 2015': 'ASE/EACVI chamber quantification guideline, 2015',
  'ASE 2010': 'ASE right heart guideline, 2010',
  'ASE 2016': 'ASE/EACVI diastolic function guideline, 2016',
};

export interface NormalValue {
  id: string;
  /** The view the measurement is made in, shown with the question. */
  viewId: string;
  question: string;
  /** The right answer first; the rest are wrong. */
  choices: [string, string, string, string];
  note: string;
  source: Source;
}

export const NORMAL_VALUES: NormalValue[] = [
  // ------------------------------------------------------------- LV size and function
  {
    id: 'lvef-men',
    viewId: 'echo-a4c',
    question: 'Below what LV ejection fraction is a man’s LV function abnormal?',
    choices: ['52%', '45%', '60%', '40%'],
    note: 'Normal is 52–72% in men and 54–74% in women, by the biplane method of discs from A4C and A2C.',
    source: 'ASE 2015',
  },
  {
    id: 'lvef-women',
    viewId: 'echo-a2c',
    question: 'Below what LV ejection fraction is a woman’s LV function abnormal?',
    choices: ['54%', '50%', '60%', '45%'],
    note: 'Normal is 54–74% in women and 52–72% in men.',
    source: 'ASE 2015',
  },
  {
    id: 'lvef-grade',
    viewId: 'echo-a4c',
    question: 'An LV ejection fraction of 35% is…',
    choices: ['Moderately abnormal', 'Mildly abnormal', 'Severely abnormal', 'Normal'],
    note: 'Mildly abnormal is 41–51% in men and 41–53% in women, moderately abnormal 30–40%, and severely abnormal below 30%.',
    source: 'ASE 2015',
  },
  {
    id: 'lvidd-men',
    viewId: 'echo-plax',
    question: 'What is the upper limit of normal LV end-diastolic diameter in a man?',
    choices: ['58 mm', '52 mm', '65 mm', '48 mm'],
    note: 'Normal is 42.0–58.4 mm in men and 37.8–52.2 mm in women, measured in PLAX at end-diastole just beyond the mitral leaflet tips.',
    source: 'ASE 2015',
  },
  {
    id: 'lvidd-women',
    viewId: 'echo-plax',
    question: 'What is the upper limit of normal LV end-diastolic diameter in a woman?',
    choices: ['52 mm', '58 mm', '46 mm', '62 mm'],
    note: 'Normal is 37.8–52.2 mm in women and 42.0–58.4 mm in men.',
    source: 'ASE 2015',
  },
  {
    id: 'lvids-men',
    viewId: 'echo-plax',
    question: 'What is the upper limit of normal LV end-systolic diameter in a man?',
    choices: ['40 mm', '35 mm', '45 mm', '30 mm'],
    note: 'Normal is 25.0–39.8 mm in men and 21.6–34.8 mm in women.',
    source: 'ASE 2015',
  },
  {
    id: 'ivs-men',
    viewId: 'echo-plax',
    question: 'What is the upper limit of normal end-diastolic septal thickness in a man?',
    choices: ['10 mm', '12 mm', '8 mm', '14 mm'],
    note: 'Normal septal and inferolateral wall thickness is 6–10 mm in men and 6–9 mm in women, measured in PLAX at end-diastole.',
    source: 'ASE 2015',
  },
  {
    id: 'ivs-women',
    viewId: 'echo-plax',
    question: 'What is the upper limit of normal end-diastolic septal thickness in a woman?',
    choices: ['9 mm', '11 mm', '7 mm', '13 mm'],
    note: 'Normal is 6–9 mm in women and 6–10 mm in men.',
    source: 'ASE 2015',
  },
  {
    id: 'lv-mass-men',
    viewId: 'echo-plax',
    question: 'Above what LV mass index is a man’s LV mass increased (linear method)?',
    choices: ['115 g/m²', '95 g/m²', '135 g/m²', '75 g/m²'],
    note: 'Normal LV mass index by the linear method is 49–115 g/m² in men and 43–95 g/m² in women.',
    source: 'ASE 2015',
  },
  {
    id: 'rwt',
    viewId: 'echo-plax',
    question: 'Above what relative wall thickness is LV geometry concentric?',
    choices: ['0.42', '0.32', '0.52', '0.62'],
    note: 'Relative wall thickness is twice the inferolateral wall thickness divided by the LV diastolic diameter. Above 0.42 with increased mass is concentric hypertrophy; above 0.42 with normal mass, concentric remodelling.',
    source: 'ASE 2015',
  },
  // ------------------------------------------------------------- left atrium
  {
    id: 'lavi',
    viewId: 'echo-a4c',
    question: 'What is the upper limit of a normal LA volume index?',
    choices: ['34 mL/m²', '28 mL/m²', '40 mL/m²', '48 mL/m²'],
    note: 'Normal is 16–34 mL/m², measured by the biplane method from A4C and A2C at end-systole.',
    source: 'ASE 2015',
  },
  {
    id: 'lavi-grade',
    viewId: 'echo-a4c',
    question: 'An LA volume index of 45 mL/m² is…',
    choices: ['Moderately enlarged', 'Mildly enlarged', 'Severely enlarged', 'Normal'],
    note: 'Mildly enlarged is 35–41 mL/m², moderately 42–48 mL/m², and severely above 48 mL/m².',
    source: 'ASE 2015',
  },
  // ------------------------------------------------------------- right heart
  {
    id: 'rv-basal',
    viewId: 'echo-a4c-rv',
    question: 'Above what basal diameter is the RV dilated?',
    choices: ['41 mm', '35 mm', '50 mm', '30 mm'],
    note: 'Measured in the RV-focused view at end-diastole, across the basal third of the RV. Above 35 mm at mid level and above 83 mm in length also mean dilatation.',
    source: 'ASE 2015',
  },
  {
    id: 'tapse',
    viewId: 'echo-a4c-rv',
    question: 'Below what TAPSE is RV systolic function abnormal?',
    choices: ['17 mm', '10 mm', '22 mm', '25 mm'],
    note: 'TAPSE is measured with M-mode through the lateral tricuspid annulus. Below 17 mm is abnormal.',
    source: 'ASE 2015',
  },
  {
    id: 'rv-fac',
    viewId: 'echo-a4c-rv',
    question: 'Below what fractional area change is RV systolic function abnormal?',
    choices: ['35%', '25%', '45%', '50%'],
    note: 'RV fractional area change is traced in the RV-focused view at end-diastole and end-systole. Below 35% is abnormal.',
    source: 'ASE 2015',
  },
  {
    id: 'rv-s',
    viewId: 'echo-a4c-rv',
    question: 'Below what tissue Doppler S′ at the tricuspid annulus is RV function abnormal?',
    choices: ['9.5 cm/s', '5 cm/s', '15 cm/s', '20 cm/s'],
    note: 'S′ is the peak systolic velocity of the lateral tricuspid annulus. Below 9.5 cm/s is abnormal.',
    source: 'ASE 2015',
  },
  {
    id: 'rv-wall',
    viewId: 'echo-sub-4c',
    question: 'Above what thickness is the RV free wall hypertrophied?',
    choices: ['5 mm', '3 mm', '8 mm', '10 mm'],
    note: 'Measured at end-diastole, from the subcostal or parasternal window. Above 5 mm suggests RV hypertrophy, often from pressure overload.',
    source: 'ASE 2015',
  },
  {
    id: 'ivc-low',
    viewId: 'echo-sub-ivc',
    question: 'The IVC is 1.8 cm and collapses by more than half on a sniff. What is the estimated RA pressure?',
    choices: ['3 mmHg', '8 mmHg', '15 mmHg', '20 mmHg'],
    note: 'An IVC of 2.1 cm or less that collapses by more than 50% gives 3 mmHg (range 0–5). Over 2.1 cm with less than 50% collapse gives 15 mmHg (10–20); anything in between, 8 mmHg (5–10).',
    source: 'ASE 2010',
  },
  {
    id: 'ivc-high',
    viewId: 'echo-sub-ivc',
    question: 'The IVC is 2.5 cm and collapses by less than half on a sniff. What is the estimated RA pressure?',
    choices: ['15 mmHg', '3 mmHg', '8 mmHg', '25 mmHg'],
    note: 'Over 2.1 cm with less than 50% collapse gives 15 mmHg (range 10–20).',
    source: 'ASE 2010',
  },
  // ------------------------------------------------------------- diastolic function
  {
    id: 'e-septal',
    viewId: 'echo-a4c',
    question: 'Below what septal e′ velocity is LV relaxation abnormal?',
    choices: ['7 cm/s', '4 cm/s', '10 cm/s', '14 cm/s'],
    note: 'Septal e′ below 7 cm/s or lateral e′ below 10 cm/s is one of the four criteria of diastolic dysfunction.',
    source: 'ASE 2016',
  },
  {
    id: 'e-lateral',
    viewId: 'echo-a4c',
    question: 'Below what lateral e′ velocity is LV relaxation abnormal?',
    choices: ['10 cm/s', '7 cm/s', '14 cm/s', '5 cm/s'],
    note: 'Lateral e′ below 10 cm/s or septal e′ below 7 cm/s is abnormal.',
    source: 'ASE 2016',
  },
  {
    id: 'e-over-e',
    viewId: 'echo-a4c',
    question: 'Above what average E/e′ ratio are LV filling pressures likely raised?',
    choices: ['14', '8', '20', '30'],
    note: 'Average E/e′ above 14 is one of the four criteria, with e′, a TR velocity above 2.8 m/s and an LA volume index above 34 mL/m².',
    source: 'ASE 2016',
  },
  {
    id: 'tr-velocity',
    viewId: 'echo-a4c',
    question: 'Above what peak TR velocity is it one of the criteria of diastolic dysfunction?',
    choices: ['2.8 m/s', '1.5 m/s', '4.0 m/s', '3.5 m/s'],
    note: 'Peak TR velocity above 2.8 m/s, with e′, E/e′ and the LA volume index, makes up the four criteria.',
    source: 'ASE 2016',
  },
];
