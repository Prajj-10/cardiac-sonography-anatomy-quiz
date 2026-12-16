import { art, type Part } from './build';
import { band, bands, circle, clock, ring, ringSeg, smooth, type Pt } from './geom';
import { N } from './notes';

/** Builders shared between windows. The subcostal short-axis views are the
 *  parasternal ones turned a quarter-turn — the worksheets put the patient's
 *  right at the top of the screen there instead of anterior — so each builder
 *  takes a `turn`, in degrees clockwise, added to every clock angle. */

/** A thick-walled tube: a bright rim, and the lumen as the quizzable part. */
export function tube(pts: Pt[], lumen: number, part: Omit<Part, 'd' | 'tone'>): Part[] {
  return [art(band(pts, lumen + 10), 'rim'), { ...part, tone: 'vessel', d: band(pts, lumen) }];
}

/** Aortic valve in cross section: the three cusps as wedges you can tap,
 *  drawn as the bright Y of a closed valve inside the aortic wall. RCC is at
 *  the top (anterior), LCC to the right of the screen (patient's left), NCC
 *  lower left beside the interatrial septum. */
export function aorticValve(c: Pt, r: number, turn = 0): Part[] {
  const t = turn;
  return [
    art(ring(c, r, r + 6), 'rim'),
    art(circle(c, r), 'blood'),
    art(bands(band([c, clock(c, r, 60 + t)], 4), band([c, clock(c, r, 180 + t)], 4), band([c, clock(c, r, 300 + t)], 4)), 'valve'),
    { id: 'rcc', name: 'Right coronary cusp', abbr: 'RCC', group: 'valve' as const, tone: 'none' as const, note: N.rcc, confusableWith: ['lcc', 'ncc'],
      d: ringSeg(c, 0.01, r, 302 + t, 418 + t) },
    { id: 'lcc', name: 'Left coronary cusp', abbr: 'LCC', group: 'valve' as const, tone: 'none' as const, note: N.lcc, confusableWith: ['rcc', 'ncc'],
      d: ringSeg(c, 0.01, r, 62 + t, 178 + t) },
    { id: 'ncc', name: 'Non-coronary cusp', abbr: 'NCC', group: 'valve' as const, tone: 'none' as const, note: N.ncc, confusableWith: ['rcc', 'lcc'],
      d: ringSeg(c, 0.01, r, 182 + t, 298 + t) },
  ];
}

/** The six AHA segments of a basal or mid ring, as they sit on a PSAX
 *  screen: anterior at 12 o'clock, the septum toward the RV on the left. */
export function lvRing(c: Pt, r0: number, r1: number, turn = 0): Part[] {
  const seg = (id: string, name: string, a0: number, a1: number, note: string, confusableWith: string[]) => ({
    id, name, group: 'wall' as const, tone: 'muscle' as const, note, confusableWith,
    d: ringSeg(c, r0, r1, a0 + 0.6 + turn, a1 - 0.6 + turn),
  });
  return [
    seg('ant-wall', 'Anterior LV wall', 0, 60, N.antLvWall, ['antlat-wall', 'ant-ivs']),
    seg('antlat-wall', 'Anterolateral LV wall', 60, 120, N.antLatLvWall, ['ant-wall', 'inflat-wall']),
    seg('inflat-wall', 'Inferolateral LV wall', 120, 180, N.infLatLvWall, ['antlat-wall', 'inf-wall']),
    seg('inf-wall', 'Inferior LV wall', 180, 240, N.infLvWall, ['inflat-wall', 'inf-ivs']),
    { ...seg('inf-ivs', 'Inferior interventricular septum', 240, 300, N.infIvs, ['ant-ivs', 'inf-wall']), group: 'septum' as const },
    { ...seg('ant-ivs', 'Anterior interventricular septum', 300, 360, N.antIvs, ['inf-ivs', 'ant-wall']), group: 'septum' as const },
  ];
}

/** The RV crescent hugging the septal side of the LV, and its free wall. */
export function rvCrescent(c: Pt, r: number, turn = 0): Part[] {
  const inner = r + 4;
  const at = (rr: number, deg: number) => clock(c, rr, deg + turn);
  return [
    { id: 'rv', name: 'Right ventricle', abbr: 'RV', group: 'chamber' as const, tone: 'blood' as const, note: N.rv, confusableWith: ['lv'],
      d: smooth([at(inner + 4, 214), at(r + 42, 236), at(r + 68, 276), at(r + 68, 316), at(r + 46, 356), at(inner + 4, 16), at(inner, 350), at(inner, 300), at(inner, 250)]) },
    { id: 'rv-walls', name: 'RV walls', group: 'wall' as const, tone: 'muscle' as const, note: N.rvWalls, confusableWith: ['ant-ivs', 'inf-ivs'],
      d: band([at(r + 10, 210), at(r + 52, 234), at(r + 78, 276), at(r + 78, 316), at(r + 56, 356), at(r + 12, 20)], 11) },
  ];
}

