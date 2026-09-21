import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  /** Reserve the side gutters that callout labels live in, even before any
   *  label is showing. Screens that will label something should set this, so
   *  the artwork does not resize underneath the reader the moment a label
   *  appears. Thumbnails leave it off and get the full frame. */
  labelSpace?: boolean;
}

interface Anchor { x: number; y: number; }
interface Box { x: number; y: number; w: number; h: number; }

/** Longest line a callout is allowed before it wraps. Names run two or three
 *  words, so wrapping holds each side gutter to about a sixth of the frame
 *  rather than a quarter. */
const WRAP_AT = 18;

/** Character width as a fraction of type size — estimated, not measured.
 *  Measuring would mean laying the labels out, reading the DOM and laying them
 *  out again; the typeface is ours and this only has to size a gutter. Erring
 *  wide: a name full of m's and g's overruns a 0.55 estimate, and a gutter a
 *  few percent too generous costs nothing while one too tight clips a name. */
const EM = 0.62;

function wrapLabel(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    if (current && `${current} ${word}`.length > maxChars) {
      lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function parseViewBox(viewBox: string): Box {
  const [x, y, w, h] = viewBox.split(/[\s,]+/).map(Number);
  return { x, y, w, h };
}

export function DiagramView({
  diagram,
  states = {},
  labelled = [],
  onPick,
  interactive,
  labelSpace,
}: Props) {
  const uid = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const contentRef = useRef<SVGGElement>(null);
  const [anchors, setAnchors] = useState<Record<string, Anchor>>({});
  const [measured, setMeasured] = useState<Box | null>(null);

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

    // Where the drawing actually sits, which is not the same as the declared
    // viewBox — the scan views were authored with wide empty margins already.
    // Callouts hang off the artwork's real edge so those margins are not
    // doubled up.
    const group = contentRef.current;
    if (group) {
      const b = group.getBBox();
      if (b.width > 0 && b.height > 0) setMeasured({ x: b.x, y: b.y, w: b.width, h: b.height });
    }
  }, [diagram]);

  const size = diagram.labelSize ?? 15;
  const content = measured ?? parseViewBox(diagram.viewBox);
  const showCallouts = !!labelSpace || labelled.length > 0;

  /** Frame width a name needs once wrapped. */
  const widthOf = useMemo(() => {
    return (name: string) => {
      let widest = 0;
      for (const line of wrapLabel(name, WRAP_AT)) widest = Math.max(widest, line.length);
      return widest * size * EM + size * 1.6;
    };
  }, [size]);

  // Gutters are sized from every region the diagram has rather than the ones
  // currently labelled, so they do not breathe in and out as labels come and go
  // during a quiz — and each side is sized independently, so one long name on
  // the left does not also steal width from the right.
  const gutters = useMemo(() => {
    const mid = content.x + content.w / 2;
    let left = 0;
    let right = 0;
    for (const region of diagram.regions) {
      const w = widthOf(region.name);
      const anchor = anchors[region.id];
      if (!anchor) {
        left = Math.max(left, w);
        right = Math.max(right, w);
      } else if (anchor.x < mid) {
        left = Math.max(left, w);
      } else {
        right = Math.max(right, w);
      }
    }
    return { left, right };
  }, [diagram, widthOf, anchors, content]);

  const layout = useMemo(() => {
    if (!showCallouts || labelled.length === 0) return [];
    const lineH = size * 1.2;
    const gap = size * 0.5;

    const items = labelled
      .map((id) => {
        const region = diagram.regions.find((r) => r.id === id);
        const anchor = anchors[id];
        if (!region || !anchor) return null;
        const lines = wrapLabel(region.name, WRAP_AT);
        return {
          id,
          lines,
          anchor,
          h: lines.length * lineH,
          y: anchor.y,
          // Structures on the left of the drawing take left-hand callouts, so
          // a leader never crosses the whole diagram to reach its label.
          side: (anchor.x < content.x + content.w / 2 ? -1 : 1) as 1 | -1,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);

    // A side can end up with more labels than will fit down the edge of the
    // drawing. Spill the excess across — taking whichever are nearest the
    // centre line, since those have the least far to travel — as long as the
    // other side has room for them.
    const mid = content.x + content.w / 2;
    const capacity = (column: typeof items) =>
      column.reduce((sum, i) => sum + i.h + gap, 0) - gap;
    for (const from of [-1, 1] as const) {
      const to = -from as 1 | -1;
      let crowded = items.filter((i) => i.side === from);
      while (capacity(crowded) > content.h && crowded.length > 1) {
        const movable = crowded
          .slice()
          .sort((a, b) => Math.abs(a.anchor.x - mid) - Math.abs(b.anchor.x - mid))[0];
        const other = items.filter((i) => i.side === to);
        if (capacity([...other, movable]) > content.h) break;
        movable.side = to;
        crowded = items.filter((i) => i.side === from);
      }
    }

    // Stack each column so nothing overlaps: start every label level with its
    // own structure, push down through the column to clear collisions, then if
    // that runs past the bottom, push the column back up against the edge.
    for (const side of [-1, 1] as const) {
      const column = items.filter((i) => i.side === side).sort((a, b) => a.anchor.y - b.anchor.y);
      let cursor = content.y;
      for (const item of column) {
        item.y = Math.max(item.anchor.y, cursor + item.h / 2);
        cursor = item.y + item.h / 2 + gap;
      }
      const overflow = cursor - (content.y + content.h);
      if (overflow > 0) {
        let limit = content.y + content.h;
        for (let i = column.length - 1; i >= 0; i--) {
          column[i].y = Math.min(column[i].y, limit - column[i].h / 2);
          limit = column[i].y - column[i].h / 2 - gap;
        }
      }
    }

    return items;
  }, [diagram, labelled, anchors, content, size, showCallouts]);

  // Widen the frame to make room for the columns. A tall column can also push
  // a little past the artwork vertically, so allow for that.
  const viewBox = useMemo(() => {
    if (!showCallouts) return diagram.viewBox;
    let top = content.y;
    let bottom = content.y + content.h;
    for (const item of layout) {
      top = Math.min(top, item.y - item.h / 2);
      bottom = Math.max(bottom, item.y + item.h / 2);
    }
    const padY = size * 0.4;
    return [
      content.x - gutters.left,
      top - padY,
      content.w + gutters.left + gutters.right,
      bottom - top + padY * 2,
    ].join(' ');
  }, [showCallouts, diagram.viewBox, content, gutters, layout, size]);

  // A region is a wash of colour over the artwork so the drawing underneath
  // still reads — but a wash alone leaves the exact boundary vague on a busy
  // console, so the outline is drawn in the state's own colour rather than a
  // neutral one, which makes the edge of the hit area unambiguous.
  const colourFor = (state: RegionState) => {
    if (state === 'correct') return 'var(--good)';
    if (state === 'wrong') return 'var(--bad)';
    if (state === 'target') return 'var(--accent)';
    return 'transparent';
  };
  const isLit = (state: RegionState) => state !== 'idle' && state !== 'muted';

  const arrowId = `${uid}-arrow`;

  return (
    <svg
      ref={svgRef}
      className="diagram"
      viewBox={viewBox}
      role="img"
      aria-label={`${diagram.name} — ${diagram.subtitle}`}
    >
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 10 10"
          refX="10"
          refY="5"
          markerWidth={size * 0.55}
          markerHeight={size * 0.55}
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--tissue-line)" />
        </marker>
      </defs>

      <g ref={contentRef}>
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
          const lit = isLit(state);
          return (
            <path
              key={region.id}
              data-region={region.id}
              className={interactive ? 'hit' : undefined}
              d={region.d}
              fill={colourFor(state)}
              fillOpacity={lit ? 0.42 : 0}
              fillRule="evenodd"
              stroke={lit ? colourFor(state) : 'none'}
              strokeWidth={lit ? size * 0.2 : 0}
              strokeLinejoin="round"
              strokeOpacity={lit ? 0.95 : 0}
              style={{ transition: 'fill 0.18s, fill-opacity 0.18s, stroke-opacity 0.18s' }}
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

        {/* Lettering that belongs to the drawing — key legends, screen text.
            Drawn above the regions so a highlighted key's colour wash passes
            under its legend rather than over it, and never hit-tested. */}
        {diagram.artLabels?.map((label, i) => (
          <text
            key={`t${i}`}
            className="artlabel"
            x={label.x}
            y={label.y}
            fontSize={label.size ?? size}
            fontWeight={label.weight ?? 500}
            textAnchor={label.anchor ?? 'middle'}
            letterSpacing={label.tracking}
            fill={label.fill ?? 'var(--machine-ink)'}
            pointerEvents="none"
          >
            {label.text}
          </text>
        ))}
      </g>

      {/* Callouts. The name sits in the gutter clear of the drawing, joined to
          its structure by a leader that runs horizontally out of the column and
          then straight to the anchor, arrowhead on the anchor end. */}
      {layout.map((item) => {
        const edgeX = item.side < 0 ? content.x : content.x + content.w;
        const textX = edgeX + item.side * size * 0.7;
        const kneeX = item.side < 0 ? content.x + size * 0.2 : content.x + content.w - size * 0.2;
        const firstLineY = item.y - item.h / 2 + size * 0.6;
        const labelX = textX + item.side * size * 0.35;
        return (
          <g key={`l${item.id}`} pointerEvents="none">
            <path
              className="leader"
              strokeWidth={size * 0.1}
              markerEnd={`url(#${arrowId})`}
              d={`M ${textX} ${item.y} L ${kneeX} ${item.y} L ${item.anchor.x} ${item.anchor.y}`}
            />
            <text
              className="labeltext"
              data-label-id={item.id}
              fontSize={size}
              strokeWidth={size * 0.26}
              textAnchor={item.side < 0 ? 'end' : 'start'}
              dominantBaseline="middle"
            >
              {item.lines.map((line, i) => (
                <tspan key={i} x={labelX} y={firstLineY + i * size * 1.2}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
