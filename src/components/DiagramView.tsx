import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  /** Allow pinching, dragging and the zoom buttons. Structures on an echo
   *  plate are small, and on a phone several of them are smaller than a
   *  fingertip — without this they cannot reliably be tapped at all. */
  zoomable?: boolean;
  /** Hide the lettering printed on the artwork — key legends, screen text.
   *  A console has its own names written on it, which hands you the answer
   *  when the question is "find the Freeze key". Screens that ask you to point
   *  at something should turn these off while the question is open. */
  hideArtLabels?: boolean;
  /** Turn the artwork grey, so only the answer colours carry colour —
   *  drawings use red for arteries, and red also means a wrong answer. */
  muteArt?: boolean;
  /** Reserve the side gutters that callout labels live in, even before any
   *  label is showing. Screens that will label something should set this, so
   *  the artwork does not resize underneath the reader the moment a label
   *  appears. Thumbnails leave it off and get the full frame. */
  labelSpace?: boolean;
  /** Called with the point tapped, in the diagram's own coordinates, when
   *  the question is a place on the image rather than a structure — where
   *  a cursor or sample volume goes. */
  onPoint?: (p: { x: number; y: number }) => void;
  /** Drawn over the picture in the diagram's coordinates and clipped to it,
   *  under the callouts: a cursor line, a sample volume. */
  marks?: ReactNode;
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
  hideArtLabels,
  muteArt,
  zoomable,
  onPoint,
  marks,
}: Props) {
  const uid = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const contentRef = useRef<SVGGElement>(null);
  const [anchors, setAnchors] = useState<Record<string, Anchor>>({});
  const [measured, setMeasured] = useState<Box | null>(null);
  // Which scan image has arrived. Until it has, a placeholder pulses in its
  // place and the image fades in over it.
  const [shownImage, setShownImage] = useState<string | null>(null);
  const imageReady = !diagram.image || shownImage === diagram.image.href;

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

  // ------------------------------------------------------------ zoom & pan
  //
  // Held as a scale plus a centre expressed as a *fraction* of the frame
  // rather than absolute coordinates, so that when the frame itself changes —
  // a callout appearing widens it — the view stays pointed at the same place
  // instead of jumping.
  const base = useMemo(() => parseViewBox(viewBox), [viewBox]);
  const [zoom, setZoom] = useState({ s: 1, cx: 0.5, cy: 0.5 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef(0);
  const travelled = useRef(0);
  const suppressClick = useRef(false);

  // Reset the view when the diagram changes. Adjusting during render rather
  // than in an effect — React re-renders immediately without painting the
  // stale zoom, where an effect would flash the old view first.
  const [zoomedDiagram, setZoomedDiagram] = useState(diagram.id);
  if (zoomedDiagram !== diagram.id) {
    setZoomedDiagram(diagram.id);
    setZoom({ s: 1, cx: 0.5, cy: 0.5 });
  }

  const clampZoom = useCallback((z: { s: number; cx: number; cy: number }) => {
    const s = Math.min(6, Math.max(1, z.s));
    // Half the visible width, as a fraction — keeps the window inside the frame.
    const half = 0.5 / s;
    return {
      s,
      cx: Math.min(1 - half, Math.max(half, z.cx)),
      cy: Math.min(1 - half, Math.max(half, z.cy)),
    };
  }, []);

  const port = useMemo(() => {
    const z = clampZoom(zoom);
    const w = base.w / z.s;
    const h = base.h / z.s;
    return { x: base.x + z.cx * base.w - w / 2, y: base.y + z.cy * base.h - h / 2, w, h };
  }, [base, zoom, clampZoom]);

  /** Zoom to a new scale, holding the given point of the frame still. */
  const zoomTo = useCallback(
    (next: number, fx?: number, fy?: number) => {
      setZoom((z) => {
        const c = clampZoom(z);
        const s2 = Math.min(6, Math.max(1, next));
        const ax = fx ?? c.cx;
        const ay = fy ?? c.cy;
        const k = c.s / s2;
        return clampZoom({ s: s2, cx: ax - (ax - c.cx) * k, cy: ay - (ay - c.cy) * k });
      });
    },
    [clampZoom],
  );

  /** Screen coordinates to a fraction of the frame. */
  const clientToFrac = useCallback(
    (clientX: number, clientY: number) => {
      const el = svgRef.current;
      if (!el) return { fx: 0.5, fy: 0.5 };
      const r = el.getBoundingClientRect();
      const vx = port.x + ((clientX - r.left) / r.width) * port.w;
      const vy = port.y + ((clientY - r.top) / r.height) * port.h;
      return { fx: (vx - base.x) / base.w, fy: (vy - base.y) / base.h };
    },
    [port, base],
  );

  // Wheel has to be a native non-passive listener: React routes it through the
  // root as passive, where preventDefault is ignored, and without it the page
  // scrolls while you are trying to zoom.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || !zoomable) return;
    const onWheel = (e: WheelEvent) => {
      // A plain wheel still scrolls the page; only a deliberate ctrl/⌘ wheel
      // (which is also what a trackpad pinch sends) zooms the drawing.
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const p = clientToFrac(e.clientX, e.clientY);
      setZoom((z) => {
        const c = clampZoom(z);
        const s2 = Math.min(6, Math.max(1, c.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18)));
        const k = c.s / s2;
        return clampZoom({ s: s2, cx: p.fx - (p.fx - c.cx) * k, cy: p.fy - (p.fy - c.cy) * k });
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomable, clientToFrac, clampZoom]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!zoomable) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) travelled.current = 0;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!zoomable) return;
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    travelled.current += Math.hypot(next.x - prev.x, next.y - prev.y);

    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist.current > 0 && dist > 0) {
        const mid = clientToFrac((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomTo(zoom.s * (dist / pinchDist.current), mid.fx, mid.fy);
      }
      pinchDist.current = dist;
      return;
    }

    // One finger only pans once there is something to pan around; at rest the
    // gesture belongs to the page so the view still scrolls normally.
    if (zoom.s > 1) {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      setZoom((z) =>
        clampZoom({ ...z, cx: z.cx - dx / (rect.width * z.s), cy: z.cy - dy / (rect.height * z.s) }),
      );
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!zoomable) return;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDist.current = 0;
    // A drag that ends over a region must not count as picking it.
    if (travelled.current > 8) {
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    }
  };

  const zoomed = zoom.s > 1.001;

  // A region is a wash of colour over the artwork so the drawing underneath
  // still reads — but a wash alone leaves the exact boundary vague on a busy
  // console, so the outline is drawn in the state's own colour rather than a
  // neutral one, which makes the edge of the hit area unambiguous.
  const colourFor = (state: RegionState) => {
    if (state === 'correct') return 'var(--correct)';
    if (state === 'wrong') return 'var(--wrong)';
    if (state === 'target') return 'var(--target)';
    return 'transparent';
  };
  const isLit = (state: RegionState) => state !== 'idle' && state !== 'muted';

  const arrowId = `${uid}-arrow`;

  const svg = (
    <svg
      ref={svgRef}
      className="diagram"
      viewBox={zoomable ? `${port.x} ${port.y} ${port.w} ${port.h}` : viewBox}
      role="img"
      aria-label={`${diagram.name} — ${diagram.subtitle}`}
      // At rest the page keeps vertical scrolling; once zoomed in, a drag
      // belongs to the drawing instead.
      style={zoomable ? { touchAction: zoomed ? 'none' : 'pan-y' } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClick={
        onPoint
          ? (e) => {
              const svg = svgRef.current;
              const m = svg?.getScreenCTM();
              if (!svg || !m || suppressClick.current) return;
              const pt = svg.createSVGPoint();
              pt.x = e.clientX;
              pt.y = e.clientY;
              const p = pt.matrixTransform(m.inverse());
              onPoint({ x: p.x, y: p.y });
            }
          : undefined
      }
    >
      <defs>
        {diagram.clip && (
          <clipPath id={`${uid}-clip`}>
            <path d={diagram.clip} />
          </clipPath>
        )}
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
        <g clipPath={diagram.clip ? `url(#${uid}-clip)` : undefined}>
        <g className={muteArt ? 'muted-art' : undefined}>
        {diagram.image && (
          <>
            <rect
              className={`skel-rect${imageReady ? ' out' : ''}`}
              x={diagram.image.x}
              y={diagram.image.y}
              width={diagram.image.width}
              height={diagram.image.height}
              pointerEvents="none"
            />
            <image
              key={diagram.image.href}
              className={imageReady ? 'img-in' : 'img-wait'}
              href={diagram.image.href}
              x={diagram.image.x}
              y={diagram.image.y}
              width={diagram.image.width}
              height={diagram.image.height}
              preserveAspectRatio="none"
              pointerEvents="none"
              onLoad={() => setShownImage(diagram.image!.href)}
              onError={() => setShownImage(diagram.image!.href)}
            />
          </>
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

        </g>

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
              strokeDasharray={state === 'target' ? `${size * 0.6} ${size * 0.35}` : undefined}
              style={{ transition: 'fill 0.18s, fill-opacity 0.18s, stroke-opacity 0.18s' }}
              onClick={
                interactive && onPick
                  ? () => {
                      if (!suppressClick.current) onPick(region.id);
                    }
                  : undefined
              }
            />
          );
        })}

        {marks && <g pointerEvents="none">{marks}</g>}
        </g>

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
        {!hideArtLabels &&
          diagram.artLabels?.map((label, i) => (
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

  if (!zoomable) return svg;

  return (
    <div className="zoomwrap">
      {svg}
      <div className="zoomctl">
        <button type="button" aria-label="Zoom out" disabled={!zoomed} onClick={() => zoomTo(zoom.s / 1.6)}>
          −
        </button>
        <button type="button" aria-label="Zoom in" disabled={zoom.s >= 6} onClick={() => zoomTo(zoom.s * 1.6)}>
          +
        </button>
        {zoomed && (
          <button type="button" className="reset" onClick={() => setZoom({ s: 1, cx: 0.5, cy: 0.5 })}>
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
