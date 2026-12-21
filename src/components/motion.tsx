import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { Check } from 'lucide-react';

/** A button drawn twice: the plain button underneath, and a filled copy on
 *  top that is uncovered from the left as `fill` goes from 0 to 1. The text
 *  is the same in both, so it stays readable wherever the edge is. */
function Fill({ fill, sweep, children }: { fill: number; sweep?: boolean; children: ReactNode }) {
  return (
    <>
      <span className="fillbtn-label">{children}</span>
      <span
        className={`fillbtn-cover${sweep ? ' sweep' : ''}`}
        style={sweep ? undefined : { clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}
        aria-hidden="true"
      >
        <span className="fillbtn-label">{children}</span>
      </span>
    </>
  );
}

/** A primary button that turns into a progress bar while what it starts is
 *  still loading, then fills up and turns back into the button. `progress`
 *  is 0–1, or null when the size of the download is not known. */
export function ProgressButton({
  loading,
  progress,
  loadingLabel,
  children,
  className = '',
  onClick,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  loading: boolean;
  progress: number | null;
  loadingLabel: string;
}) {
  const pct = progress === null ? null : Math.round(progress * 100);
  return (
    <button
      {...rest}
      className={`btn fillbtn progressbtn ${className}${loading ? ' is-loading' : ''}`}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
    >
      <Fill fill={loading ? (progress ?? 0) : 1} sweep={loading && progress === null}>
        {loading ? (
          <>
            {loadingLabel}
            {pct !== null && <span className="figure">{pct}%</span>}
          </>
        ) : (
          children
        )}
      </Fill>
    </button>
  );
}

/** A destructive action that only happens after a press and hold, so a
 *  stray tap cannot do it. The button fills while held; letting go early
 *  drains it. Space or Enter can be held instead of a pointer. */
export function HoldButton({
  onConfirm,
  children,
  doneLabel,
  hint,
  duration = 1600,
}: {
  onConfirm: () => void;
  children: ReactNode;
  doneLabel: string;
  hint: string;
  duration?: number;
}) {
  const [state, setState] = useState<'idle' | 'holding' | 'done'>('idle');
  const [nudge, setNudge] = useState(false);
  const timers = useRef<number[]>([]);
  const startedAt = useRef(0);
  const hintId = useId();

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const start = () => {
    if (state !== 'idle') return;
    clear();
    setNudge(false);
    startedAt.current = performance.now();
    setState('holding');
    later(() => {
      setState('done');
      onConfirm();
      // A short buzz on phones that allow it (only after a real tap).
      if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) navigator.vibrate?.(30);
      later(() => setState('idle'), 2400);
    }, duration);
  };

  const cancel = () => {
    if (state !== 'holding') return;
    clear();
    setState('idle');
    // A short tap gets told what to do instead.
    if (performance.now() - startedAt.current < 400) {
      setNudge(true);
      later(() => setNudge(false), 2000);
    }
  };

  const isKey = (key: string) => key === ' ' || key === 'Enter';

  let label: ReactNode = children;
  if (state === 'holding') label = 'Keep holding…';
  else if (state === 'done')
    label = (
      <>
        <Check aria-hidden="true" />
        {doneLabel}
      </>
    );
  else if (nudge) label = 'Press and hold to confirm';

  return (
    <div className="holdwrap">
      <button
        type="button"
        className="btn btn-secondary fillbtn holdbtn"
        data-state={state}
        style={{ '--hold': `${duration}ms` } as CSSProperties}
        aria-describedby={hintId}
        onPointerDown={(e) => {
          if (e.button === 0) start();
        }}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!isKey(e.key)) return;
          e.preventDefault();
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => {
          if (!isKey(e.key)) return;
          e.preventDefault();
          cancel();
        }}
        onBlur={cancel}
      >
        <Fill fill={state === 'idle' ? 0 : 1}>
          <span key={`${state}${nudge}`} className="swap-in">
            {label}
          </span>
        </Fill>
      </button>
      <p id={hintId} className="faint small">
        {hint}
      </p>
      <span className="visually-hidden" role="status">
        {state === 'done' ? doneLabel : ''}
      </span>
    </div>
  );
}

/** Grey blocks in the shape of what is coming, shimmering until it arrives. */
export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <span className={`skel ${className}`} style={style} aria-hidden="true" />;
}

/** The 3D heart page while its code downloads: the same layout as the page,
 *  so the real one lands in place. */
export function Heart3DSkeleton() {
  return (
    <div className="heart3d-layout" role="status" aria-label="Loading the 3D heart">
      <div className="heart3d-main">
        <div className="stage scan heart3d-stage">
          <div className="heart3d-canvas skelstage">
            <Skeleton className="dark fill" />
          </div>
        </div>
        <Skeleton className="line" style={{ width: '70%' }} />
      </div>
      <div className="side">
        <div className="card heart3d-controls">
          <Skeleton className="line lg" style={{ width: '60%' }} />
          <Skeleton className="line sm" style={{ width: '30%' }} />
          <div className="optrow">
            <Skeleton className="block" style={{ width: 132 }} />
            <Skeleton className="block" style={{ width: 120 }} />
            <Skeleton className="block" style={{ width: 96 }} />
          </div>
          <Skeleton className="line sm" style={{ width: '30%' }} />
          <div className="optrow">
            <Skeleton className="block" style={{ width: 110 }} />
            <Skeleton className="block" style={{ width: 90 }} />
            <Skeleton className="block" style={{ width: 120 }} />
            <Skeleton className="block" style={{ width: 100 }} />
          </div>
          <Skeleton className="block btnlike" />
        </div>
      </div>
    </div>
  );
}
