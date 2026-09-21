/** Path builders for the console diagrams.
 *
 *  The echo views are traced from illustrations, so their regions are long
 *  literal path strings. A console is not drawn, it is *built* — a knob is a
 *  circle at a coordinate, a key is a rounded rectangle — so these views
 *  generate their geometry instead of storing it. Two things fall out of that:
 *  the artwork and the hit region for a key come from the same numbers and can
 *  never drift apart, and the bundle carries the numbers rather than several
 *  thousand characters of path data per console.
 */

const n = (v: number) => Math.round(v * 100) / 100;

/** Rounded rectangle. Corner radius is clamped so a pill is just a rect with a
 *  radius bigger than half its height. */
export function rrect(x: number, y: number, w: number, h: number, r = 6): string {
  const k = Math.min(r, w / 2, h / 2);
  return [
    `M ${n(x + k)} ${n(y)}`,
    `H ${n(x + w - k)}`,
    `A ${n(k)} ${n(k)} 0 0 1 ${n(x + w)} ${n(y + k)}`,
    `V ${n(y + h - k)}`,
    `A ${n(k)} ${n(k)} 0 0 1 ${n(x + w - k)} ${n(y + h)}`,
    `H ${n(x + k)}`,
    `A ${n(k)} ${n(k)} 0 0 1 ${n(x)} ${n(y + h - k)}`,
    `V ${n(y + k)}`,
    `A ${n(k)} ${n(k)} 0 0 1 ${n(x + k)} ${n(y)}`,
    'Z',
  ].join(' ');
}

export function circle(cx: number, cy: number, r: number): string {
  return `M ${n(cx - r)} ${n(cy)} a ${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0 a ${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0 Z`;
}

/** Annulus. Regions are drawn with fill-rule evenodd, so the inner circle
 *  punches a hole — which is exactly the trackball collar. */
export function ring(cx: number, cy: number, outer: number, inner: number): string {
  return `${circle(cx, cy, outer)} ${circle(cx, cy, inner)}`;
}

export function line(x1: number, y1: number, x2: number, y2: number): string {
  return `M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)}`;
}

/** One path covering several shapes, for a control that is really a bank —
 *  a row of TGC sliders, a pair of print keys. Clicking any of them answers. */
export function union(...paths: string[]): string {
  return paths.join(' ');
}

/** Evenly spaced positions, so a knob row is described by its ends rather than
 *  by every coordinate in it. */
export function spread(count: number, start: number, end: number): number[] {
  if (count < 2) return [start];
  const step = (end - start) / (count - 1);
  return Array.from({ length: count }, (_, i) => n(start + i * step));
}
