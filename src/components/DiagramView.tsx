import { useLayoutEffect, useRef, useState } from 'react';
import type { Diagram } from '../types';

export type RegionState = 'idle' | 'correct' | 'wrong' | 'target' | 'muted';

interface Props {
  diagram: Diagram;
  /** Per-region visual state. Anything absent renders as 'idle'. */
  states?: Record<string, RegionState>;
  /** Ids to draw a name label for. */
  labelled?: string[];
  /** Called with the region id when a shape is clicked, if interactive. */
  onPick?: (regionId: string) => void;
  /** Called with null when the click lands on no region at all. */
  interactive?: boolean;
}

interface Anchor { x: number; y: number; }

export function DiagramView({ diagram, states = {}, labelled = [], onPick, interactive }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [anchors, setAnchors] = useState<Record<string, Anchor>>({});
  const [layout, setLayout] = useState<Record<string, Anchor>>({});
  const layoutKeyRef = useRef('');

  // Labels need to know where each shape actually sits, which only the browser
  // can tell us. A bounding-box centre lands outside anything concave — a wall
  // curved round a cavity puts its centre in the cavity — so instead sample the
  // box and keep the interior point furthest from the edge. Measured once per
  // diagram and reused.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const next: Record<string, Anchor> = {};
    const point = svg.createSVGPoint();

    for (const region of diagram.regions) {
      const el = svg.querySelector<SVGPathElement>(`[data-region="${region.id}"]`);
      if (!el) continue;
      const box = el.getBBox();
      const STEPS = 20;
      const dx = box.width / STEPS;
      const dy = box.height / STEPS;

      // Mark which samples are inside the shape...
      const inside: boolean[] = [];
      for (let j = 0; j <= STEPS; j++) {
        for (let i = 0; i <= STEPS; i++) {
          point.x = box.x + i * dx;
          point.y = box.y + j * dy;
          inside[j * (STEPS + 1) + i] = el.isPointInFill(point);
        }
      }

      // ...then a two-pass chamfer distance transform gives every interior
      // sample its distance to the outside in one sweep each way.
      const N = STEPS + 1;
      const dist = new Float32Array(N * N);
      const BIG = 1e6;
      for (let k = 0; k < N * N; k++) dist[k] = inside[k] ? BIG : 0;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const k = j * N + i;
          if (dist[k] === 0) continue;
          if (i > 0) dist[k] = Math.min(dist[k], dist[k - 1] + 1);
          if (j > 0) dist[k] = Math.min(dist[k], dist[k - N] + 1);
        }
      }
      let best = { x: box.x + box.width / 2, y: box.y + box.height / 2, score: -1 };
      for (let j = N - 1; j >= 0; j--) {
        for (let i = N - 1; i >= 0; i--) {
          const k = j * N + i;
          if (dist[k] === 0) continue;
          if (i < N - 1) dist[k] = Math.min(dist[k], dist[k + 1] + 1);
          if (j < N - 1) dist[k] = Math.min(dist[k], dist[k + N] + 1);
          if (dist[k] > best.score) {
            best = { x: box.x + i * dx, y: box.y + j * dy, score: dist[k] };
          }
        }
      }
      next[region.id] = { x: best.x, y: best.y };
    }
    setAnchors(next);
  }, [diagram]);

  const labelKey = labelled.slice().sort().join(',');

  // With two or more labels up at once, nearby structures can end up with
  // overlapping text (small valve clusters especially). Measure what actually
  // rendered and nudge only the pairs that collide, leaving everything else —
  // including any hand-placed `label` coordinates — exactly where it was.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || labelled.length < 2) {
      setLayout({});
      return;
    }
    const key = `${diagram.id}|${labelKey}`;
    if (layoutKeyRef.current === key) return;
    if (labelled.some((id) => !anchors[id])) return;

    const pad = (diagram.labelSize ?? 15) * 0.35;
    interface Box { id: string; x: number; y: number; w: number; h: number; anchor: Anchor; dir: 1 | -1 }
    const boxes: Box[] = [];
    for (const id of labelled) {
      const region = diagram.regions.find((r) => r.id === id);
      const anchor = anchors[id];
      const el = svg.querySelector<SVGTextElement>(`[data-label-id="${id}"]`);
      if (!region || !anchor || !el) continue;
      const b = el.getBBox();
      const [lx, ly] = region.label ?? [anchor.x, anchor.y];
      boxes.push({ id, x: lx, y: ly, w: b.width, h: b.height, anchor, dir: lx < anchor.x ? -1 : 1 });
    }

    // textAnchor is 'end' (grows left) when the label sits left of its anchor,
    // 'start' (grows right) otherwise — same rule the render below uses.
    const rectOf = (b: Box) => {
      const left = b.dir < 0 ? b.x - b.w : b.x;
      return { left: left - pad, right: left + b.w + pad, top: b.y - b.h / 2 - pad, bottom: b.y + b.h / 2 + pad };
    };

    for (let iter = 0; iter < 40; iter++) {
      let moved = false;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = rectOf(boxes[i]);
          const b = rectOf(boxes[j]);
          const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (overlapX <= 0 || overlapY <= 0) continue;
          moved = true;
          if (overlapY <= overlapX) {
            const push = overlapY / 2 + 0.4;
            if (boxes[i].y <= boxes[j].y) { boxes[i].y -= push; boxes[j].y += push; }
            else { boxes[i].y += push; boxes[j].y -= push; }
          } else {
            // Only ever extend a label further from its own anchor, never
            // flip it across — that would swap which side it reads from.
            const push = overlapX / 2 + 0.4;
            boxes[i].x -= boxes[i].dir * push;
            boxes[j].x += boxes[j].dir * push;
          }
        }
      }
      if (!moved) break;
    }

    const next: Record<string, Anchor> = {};
    for (const b of boxes) next[b.id] = { x: b.x, y: b.y };
    layoutKeyRef.current = key;
    setLayout(next);
  }, [diagram, labelKey, anchors]);

  // A region is a wash of colour over the artwork, so the illustration
  // underneath still reads. Idle regions are invisible hit targets.
  const fillFor = (state: RegionState) => {
    if (state === 'correct') return 'var(--good)';
    if (state === 'wrong') return 'var(--bad)';
    if (state === 'target') return 'var(--accent)';
    return 'transparent';
  };
  const fillOpacityFor = (state: RegionState) =>
    state === 'idle' || state === 'muted' ? 0 : 0.45;

  return (
    <svg
      ref={svgRef}
      className="diagram"
      viewBox={diagram.viewBox}
      role="img"
      aria-label={`${diagram.name} — ${diagram.subtitle}`}
    >
      {diagram.image && (
        <image
          href={diagram.image.href}
          x={diagram.image.x}
          y={diagram.image.y}
          width={diagram.image.width}
          height={diagram.image.height}
          preserveAspectRatio="none"
          pointerEvents="none"
        />
      )}

      {diagram.art?.map((dec, i) => (
        <path
          key={`a${i}`}
          d={dec.d}
          fill={dec.fill ?? 'none'}
          stroke={dec.stroke ?? 'none'}
          strokeWidth={dec.strokeWidth}
          strokeLinejoin="round"
          opacity={dec.opacity}
          pointerEvents="none"
        />
      ))}

      {diagram.underlay?.map((dec, i) => (
        <path
          key={`u${i}`}
          d={dec.d}
          fill={dec.fill ?? 'var(--tissue)'}
          stroke={dec.stroke ?? 'none'}
          strokeWidth={dec.strokeWidth}
          opacity={dec.opacity}
        />
      ))}

      {diagram.regions.map((region) => {
        const state = states[region.id] ?? 'idle';
        return (
          <path
            key={region.id}
            data-region={region.id}
            className={interactive ? 'hit' : undefined}
            d={region.d}
            fill={fillFor(state)}
            fillOpacity={fillOpacityFor(state)}
            fillRule="evenodd"
            stroke={state === 'idle' || state === 'muted' ? 'none' : 'var(--tissue-line)'}
            strokeWidth={state === 'idle' || state === 'muted' ? 2 : 3.5}
            opacity={1}
            style={{ transition: 'fill 0.18s, fill-opacity 0.18s, opacity 0.18s' }}
            onClick={interactive && onPick ? () => onPick(region.id) : undefined}
          />
        );
      })}

      {diagram.overlay?.map((dec, i) => (
        <path
          key={`o${i}`}
          d={dec.d}
          fill={dec.fill ?? 'none'}
          stroke={dec.stroke ?? 'var(--tissue-line)'}
          strokeWidth={dec.strokeWidth}
          opacity={dec.opacity}
          pointerEvents="none"
        />
      ))}

      {labelled.map((id) => {
        const region = diagram.regions.find((r) => r.id === id);
        const anchor = anchors[id];
        if (!region || !anchor) return null;
        const placed = layout[id];
        const [lx, ly] = placed ? [placed.x, placed.y] : (region.label ?? [anchor.x, anchor.y]);
        const outside = Math.hypot(lx - anchor.x, ly - anchor.y) > (diagram.labelSize ?? 15) * 2.2;
        return (
          <g key={`l${id}`} pointerEvents="none">
            {outside && (
              <path
                className="leader"
                strokeWidth={(diagram.labelSize ?? 15) * 0.11}
                d={`M ${lx} ${ly} L ${anchor.x} ${anchor.y}`}
              />
            )}
            {outside && (
              <circle cx={anchor.x} cy={anchor.y} r={(diagram.labelSize ?? 15) * 0.26} fill="var(--tissue-line)" />
            )}
            <text
              className="labeltext"
              data-label-id={id}
              fontSize={diagram.labelSize ?? 15}
              strokeWidth={(diagram.labelSize ?? 15) * 0.28}
              x={lx}
              y={ly}
              textAnchor={lx < anchor.x ? 'end' : 'start'}
              dx={lx < anchor.x ? -6 : 6}
              dominantBaseline="middle"
            >
              {region.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
