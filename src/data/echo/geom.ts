import type { ArtLabel, Decoration } from '../../types';

/** Geometry for the echo views.
 *
 *  Every view shares one frame: a 640 × 600 box with the transducer at the
 *  top centre and the sector fanning down from it, the way the image sits on
 *  the machine. Structures are drawn as smooth curves through a handful of
 *  points, so each view reads as a schematic echo — dark blood, grey muscle,
 *  bright valves — rather than as a tracing of a hand drawing.
 */

export type Pt = [number, number];

export const VIEWBOX = '0 0 640 600';
export const APEX: Pt = [320, 78];
export const RADIUS = 470;
/** Half the sector angle. 84° in all, a typical phased-array sector. */
export const HALF = 42;

const f = (n: number) => Math.round(n * 10) / 10;
const fp = (p: Pt) => `${f(p[0])} ${f(p[1])}`;

/** A point at a given angle and depth from the transducer: 0° straight down
 *  the middle of the sector, positive to the right of the screen. */
export function polar(deg: number, depth: number): Pt {
  const a = (deg * Math.PI) / 180;
  return [APEX[0] + depth * Math.sin(a), APEX[1] + depth * Math.cos(a)];
}

export function sectorPath(): string {
  const l = polar(-HALF, RADIUS);
  const r = polar(HALF, RADIUS);
  return `M ${fp(APEX)} L ${fp(l)} A ${RADIUS} ${RADIUS} 0 0 0 ${fp(r)} Z`;
}

/** Catmull-Rom through the points, as cubic Béziers — a smooth curve that
 *  passes exactly through every point given. */
export function smooth(pts: Pt[], closed = true): string {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${fp(pts[0])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${fp(c1)} ${fp(c2)} ${fp(p2)}`;
  }
  return closed ? `${d} Z` : d;
}

/** The same Catmull-Rom curve, sampled into points. */
function sample(pts: Pt[], perSeg = 12): Pt[] {
  if (pts.length < 2) return pts.slice();
  const out: Pt[] = [];
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < perSeg; s++) {
      const t = s / perSeg, t2 = t * t, t3 = t2 * t;
      const q = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([q(p0[0], p1[0], p2[0], p3[0]), q(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A band of tissue along a curve — a wall, a septum, a leaflet. Width can
 *  taper from start to end, which is what makes a leaflet read as hinged at
 *  one end and free at the other. Ends are rounded. */
export function band(pts: Pt[], width: number | [number, number]): string {
  const s = sample(pts);
  const [w0, w1] = typeof width === 'number' ? [width, width] : width;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[Math.max(0, i - 1)];
    const b = s[Math.min(s.length - 1, i + 1)];
    let nx = -(b[1] - a[1]);
    let ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const w = (w0 + ((w1 - w0) * i) / (s.length - 1)) / 2;
    left.push([s[i][0] + nx * w, s[i][1] + ny * w]);
    right.push([s[i][0] - nx * w, s[i][1] - ny * w]);
  }
  const rEnd = w1 / 2;
  const rStart = w0 / 2;
  let d = `M ${fp(left[0])}`;
  for (const p of left.slice(1)) d += ` L ${fp(p)}`;
  d += ` A ${f(rEnd)} ${f(rEnd)} 0 0 1 ${fp(right[right.length - 1])}`;
  for (const p of right.slice(0, -1).reverse()) d += ` L ${fp(p)}`;
  d += ` A ${f(rStart)} ${f(rStart)} 0 0 1 ${fp(left[0])} Z`;
  return d;
}

/** One stretch of a band, square-ended, from control point `from` to control
 *  point `to` of the same curve. Neighbouring stretches meet edge to edge, so
 *  one long vessel can be split into parts (ascending aorta, arch,
 *  descending aorta) with no gap or overlap where they join. */
export function strip(pts: Pt[], width: number, from: number, to: number): string {
  const perSeg = 12;
  const s = sample(pts, perSeg);
  const a = from * perSeg;
  const b = Math.min(s.length - 1, to * perSeg);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = a; i <= b; i++) {
    const p = s[Math.max(0, i - 1)];
    const q = s[Math.min(s.length - 1, i + 1)];
    let nx = -(q[1] - p[1]);
    let ny = q[0] - p[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    left.push([s[i][0] + (nx * width) / 2, s[i][1] + (ny * width) / 2]);
    right.push([s[i][0] - (nx * width) / 2, s[i][1] - (ny * width) / 2]);
  }
  return `M ${[...left, ...right.reverse()].map(fp).join(' L ')} Z`;
}

/** Several bands as one shape — chordae, or a vessel's two walls. */
export function bands(...ds: string[]): string {
  return ds.join(' ');
}

export function circle(c: Pt, r: number): string {
  return `M ${f(c[0] - r)} ${f(c[1])} a ${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0 a ${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0 Z`;
}

/** An annulus: outer circle one way round, inner the other, so it fills as
 *  a ring under the default fill rule — a vessel wall seen end-on. */
export function ring(c: Pt, r0: number, r1: number): string {
  return [
    `M ${f(c[0] - r1)} ${f(c[1])} a ${f(r1)} ${f(r1)} 0 1 0 ${f(2 * r1)} 0 a ${f(r1)} ${f(r1)} 0 1 0 ${f(-2 * r1)} 0 Z`,
    `M ${f(c[0] - r0)} ${f(c[1])} a ${f(r0)} ${f(r0)} 0 1 1 ${f(2 * r0)} 0 a ${f(r0)} ${f(r0)} 0 1 1 ${f(-2 * r0)} 0 Z`,
  ].join(' ');
}

export function ellipse(c: Pt, rx: number, ry: number, rotDeg = 0): string {
  const a = (rotDeg * Math.PI) / 180;
  const p = (dx: number): Pt => [c[0] + dx * Math.cos(a), c[1] + dx * Math.sin(a)];
  return `M ${fp(p(-rx))} A ${f(rx)} ${f(ry)} ${f(rotDeg)} 1 0 ${fp(p(rx))} A ${f(rx)} ${f(ry)} ${f(rotDeg)} 1 0 ${fp(p(-rx))} Z`;
}

/** A point on a circle at a clock angle: 0° is 12 o'clock, clockwise. */
export function clock(c: Pt, r: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  return [c[0] + r * Math.sin(a), c[1] - r * Math.cos(a)];
}

/** One segment of a ring, clockwise from a0 to a1 — a short-axis wall
 *  segment. */
export function ringSeg(c: Pt, r0: number, r1: number, a0: number, a1: number): string {
  const large = ((a1 - a0 + 360) % 360) > 180 ? 1 : 0;
  return [
    `M ${fp(clock(c, r1, a0))}`,
    `A ${f(r1)} ${f(r1)} 0 ${large} 1 ${fp(clock(c, r1, a1))}`,
    `L ${fp(clock(c, r0, a1))}`,
    `A ${f(r0)} ${f(r0)} 0 ${large} 0 ${fp(clock(c, r0, a0))}`,
    'Z',
  ].join(' ');
}

/** An arc as a list of points, for building crescents. */
export function arc(c: Pt, r: number, a0: number, a1: number, steps = 10): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) out.push(clock(c, r, a0 + ((a1 - a0) * i) / steps));
  return out;
}

// ------------------------------------------------------------- furniture

/** Screen orientation, as drawn in the corner of each worksheet. */
export type Orientation =
  | { kind: 'cross'; up: string; down: string; left: string; right: string }
  | { kind: 'x'; upLeft: string; upRight: string; downLeft: string; downRight: string };

const INK = '#c9ced6';

/** The orientation compass, and the transducer with its marker dot at the
 *  top of the sector. The worksheets put the compass top left; here it sits
 *  bottom left, outside the fan, because the top corners are where callouts
 *  for the apex and near-field structures run, and a leader line crossing
 *  the compass makes both hard to read. */
export function furniture(o: Orientation): { art: Decoration[]; labels: ArtLabel[] } {
  const c: Pt = [78, 530];
  const L = 22;
  const art: Decoration[] = [];
  const labels: ArtLabel[] = [];
  const arrow = (from: Pt, to: Pt) => {
    art.push({ d: `M ${fp(from)} L ${fp(to)}`, stroke: INK, strokeWidth: 1.4 });
    const ang = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const h = 6;
    const a1: Pt = [to[0] - h * Math.cos(ang - 0.45), to[1] - h * Math.sin(ang - 0.45)];
    const a2: Pt = [to[0] - h * Math.cos(ang + 0.45), to[1] - h * Math.sin(ang + 0.45)];
    art.push({ d: `M ${fp(a1)} L ${fp(to)} L ${fp(a2)}`, stroke: INK, strokeWidth: 1.4 });
  };
  const text = (p: Pt, t: string, anchor: ArtLabel['anchor']) =>
    labels.push({ x: p[0], y: p[1], text: t, size: 11, anchor, weight: 600, fill: INK });

  if (o.kind === 'cross') {
    arrow(c, [c[0], c[1] - L]);
    arrow(c, [c[0], c[1] + L]);
    arrow(c, [c[0] - L, c[1]]);
    arrow(c, [c[0] + L, c[1]]);
    text([c[0], c[1] - L - 9], o.up, 'middle');
    text([c[0], c[1] + L + 11], o.down, 'middle');
    text([c[0] - L - 5, c[1]], o.left, 'end');
    text([c[0] + L + 5, c[1]], o.right, 'start');
  } else {
    const k = L * 0.75;
    arrow(c, [c[0] - k, c[1] - k]);
    arrow(c, [c[0] + k, c[1] - k]);
    arrow(c, [c[0] - k, c[1] + k]);
    arrow(c, [c[0] + k, c[1] + k]);
    text([c[0] - k - 3, c[1] - k - 7], o.upLeft, 'end');
    text([c[0] + k + 3, c[1] - k - 7], o.upRight, 'start');
    text([c[0] - k - 3, c[1] + k + 9], o.downLeft, 'end');
    text([c[0] + k + 3, c[1] + k + 9], o.downRight, 'start');
  }

  // Transducer, with the orientation marker on its right — the dot on every
  // sheet.
  art.push({
    d: `M ${APEX[0] - 15} 14 Q ${APEX[0] - 15} 8 ${APEX[0] - 9} 8 L ${APEX[0] + 9} 8 Q ${APEX[0] + 15} 8 ${APEX[0] + 15} 14 L ${APEX[0] + 15} ${APEX[1] - 8} Q ${APEX[0] + 15} ${APEX[1] - 2} ${APEX[0] + 9} ${APEX[1] - 2} L ${APEX[0] - 9} ${APEX[1] - 2} Q ${APEX[0] - 15} ${APEX[1] - 2} ${APEX[0] - 15} ${APEX[1] - 8} Z`,
    fill: '#2a2f37',
    stroke: INK,
    strokeWidth: 1.4,
  });
  art.push({ d: circle([APEX[0] + 24, APEX[1] - 4], 4), fill: 'none', stroke: INK, strokeWidth: 1.6 });
  return { art, labels };
}

/** A path shrunk toward the transducer by `k`, as when the depth is
 *  increased: everything moves up the sector and gets smaller. Handles the
 *  commands the builders here produce (M, L, C, A, their relative forms, Z). */
export function deepen(d: string, k: number): string {
  const tokens = d.match(/[MLCAZmlcaz]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const out: string[] = [];
  let cmd = '';
  let args: number[] = [];
  const size: Record<string, number> = { m: 2, l: 2, c: 6, a: 7, z: 0 };
  const flush = () => {
    const lower = cmd.toLowerCase();
    const n = size[lower];
    if (n === undefined) return;
    const rel = cmd === lower;
    if (n === 0) {
      out.push(cmd);
      return;
    }
    for (let i = 0; i < args.length; i += n) {
      const g = args.slice(i, i + n);
      const pt = (x: number, y: number) => (rel ? [f(x * k), f(y * k)] : [f(APEX[0] + (x - APEX[0]) * k), f(APEX[1] + (y - APEX[1]) * k)]);
      let mapped: number[];
      if (lower === 'a') mapped = [f(g[0] * k), f(g[1] * k), g[2], g[3], g[4], ...pt(g[5], g[6])];
      else mapped = g.flatMap((_, j) => (j % 2 ? [] : pt(g[j], g[j + 1])));
      out.push(`${i === 0 ? cmd : ''} ${mapped.join(' ')}`.trim());
    }
  };
  for (const t of tokens) {
    if (/[A-Za-z]/.test(t)) {
      flush();
      cmd = t;
      args = [];
    } else args.push(Number(t));
  }
  flush();
  return out.join(' ');
}
