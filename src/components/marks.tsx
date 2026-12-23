import { useId } from 'react';
import { LINE_TOOLS, lineEnd, type PlacementTask } from '../data/doppler';
import { APEX, RADIUS, type Pt } from '../data/echo/geom';
import type { ImageEffect } from '../quiz';

/** Things drawn over an echo view in its own coordinates: the M-mode and
 *  Doppler cursors of a placement question, and the faults of an
 *  image-optimisation one. */

const INK = '#f2f3f5';

function Cursor({ tool, at, colour, dashed }: { tool: PlacementTask['tool']; at: Pt; colour: string; dashed?: boolean }) {
  const end = lineEnd(at);
  const line = LINE_TOOLS.has(tool);
  // Direction along the beam, and across it, for the gate.
  const len = Math.hypot(at[0] - APEX[0], at[1] - APEX[1]) || 1;
  const ux = (at[0] - APEX[0]) / len;
  const uy = (at[1] - APEX[1]) / len;
  const gate = (k: number) => {
    const cx = at[0] + ux * k;
    const cy = at[1] + uy * k;
    return `M ${cx - uy * 9} ${cy + ux * 9} L ${cx + uy * 9} ${cy - ux * 9}`;
  };
  return (
    <g stroke={colour} fill="none" strokeLinecap="round">
      <path
        d={`M ${APEX[0]} ${APEX[1]} L ${line ? end[0] : at[0]} ${line ? end[1] : at[1]}`}
        strokeWidth={line ? 2.4 : 1.6}
        strokeDasharray={dashed || !line ? '7 6' : tool === 'mmode' ? '2 5' : undefined}
      />
      {!line && (
        <>
          <path d={gate(-5)} strokeWidth={3} />
          <path d={gate(5)} strokeWidth={3} />
        </>
      )}
      {tool === 'cw' && <path d={`M ${at[0]} ${at[1] - 6} L ${at[0] + 6} ${at[1]} L ${at[0]} ${at[1] + 6} L ${at[0] - 6} ${at[1]} Z`} fill={colour} strokeWidth={1} />}
    </g>
  );
}

export function PlacementMarks({
  task,
  placed,
  answered,
  showTarget,
}: {
  task: PlacementTask;
  placed: Pt | null;
  answered: { correct: boolean } | null;
  showTarget: boolean;
}) {
  return (
    <>
      {(answered || showTarget) && (
        <path
          d={task.target}
          fill={answered ? 'var(--correct)' : 'var(--target)'}
          fillOpacity={0.28}
          stroke={answered ? 'var(--correct)' : 'var(--target)'}
          strokeWidth={2}
          strokeDasharray={answered ? undefined : '6 4'}
        />
      )}
      {answered && !(answered.correct && placed) && <Cursor tool={task.tool} at={task.answer} colour="var(--correct)" dashed />}
      {placed && (
        <Cursor tool={task.tool} at={placed} colour={answered ? (answered.correct ? 'var(--correct)' : 'var(--wrong)') : INK} />
      )}
    </>
  );
}

const TOP = APEX[1];
const BOTTOM = APEX[1] + RADIUS;

/** Each fault as gradient stops down the depth of the image: offset, colour
 *  and opacity. */
const EFFECTS: Record<ImageEffect, [number, string, number][]> = {
  dark: [[0, '#000', 0.62], [1, '#000', 0.62]],
  bright: [[0, '#d6d7d2', 0.42], [1, '#d6d7d2', 0.42]],
  'far-dark': [[0, '#000', 0], [0.42, '#000', 0], [0.72, '#000', 0.72], [1, '#000', 0.9]],
  'near-bright': [[0, '#e4e4de', 0.62], [0.3, '#e4e4de', 0.38], [0.5, '#e4e4de', 0], [1, '#e4e4de', 0]],
  'mid-dark': [[0, '#000', 0], [0.36, '#000', 0], [0.5, '#000', 0.8], [0.64, '#000', 0], [1, '#000', 0]],
};

export function EffectMarks({ effect }: { effect: ImageEffect }) {
  const id = useId();
  return (
    <>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={TOP} x2={0} y2={BOTTOM}>
          {EFFECTS[effect].map(([o, c, a], i) => (
            <stop key={i} offset={o} stopColor={c} stopOpacity={a} />
          ))}
        </linearGradient>
      </defs>
      <rect x={0} y={TOP} width={640} height={RADIUS} fill={`url(#${id})`} />
    </>
  );
}
