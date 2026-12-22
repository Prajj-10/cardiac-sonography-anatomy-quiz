import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowRight, CircleCheck, CircleX, Lightbulb, RotateCcw, Timer, TriangleAlert, X } from 'lucide-react';

/** The pieces every question screen is built from, whatever is being asked
 *  and whatever the image is: the session bar, the prompt, the answer
 *  choices, the feedback and the results. One look and one set of keys for
 *  the 2D views, the 3D heart, the procedures and every practice test. */

export type Outcome = 'ok' | 'no' | null;

// ------------------------------------------------------------------ session bar

export function SessionBar({
  outcomes,
  current,
  total,
  onEnd,
  endLabel = 'End session',
  secondsLeft,
  counterLabel,
}: {
  /** One per question so far: right, wrong, or not yet answered. */
  outcomes: Outcome[];
  current: number;
  total: number;
  onEnd: () => void;
  endLabel?: string;
  /** Shown for a timed round. */
  secondsLeft?: number;
  counterLabel?: string;
}) {
  // Past about 40 questions the segments are too thin to read as segments,
  // so the track becomes one continuous bar.
  const segmented = total <= 40;
  const done = outcomes.filter((o) => o !== null).length;
  return (
    <div className="sessionbar">
      <button className="iconbtn" onClick={onEnd} aria-label={endLabel} title={endLabel}>
        <X aria-hidden="true" />
      </button>
      {segmented ? (
        <div className="segtrack" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <i
              key={i}
              className={outcomes[i] === 'ok' ? 'ok' : outcomes[i] === 'no' ? 'no' : i === current ? 'now' : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="bartrack" aria-hidden="true">
          <i style={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}
      {secondsLeft !== undefined && (
        <span className={`timer${secondsLeft <= 10 ? ' low' : ''}`} role="timer" aria-label={`${secondsLeft} seconds left`}>
          <Timer aria-hidden="true" />
          {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
        </span>
      )}
      <span className="counter" aria-label={`Question ${Math.min(current + 1, total)} of ${total}`}>
        {counterLabel ?? `${Math.min(current + 1, total)} / ${total}`}
      </span>
    </div>
  );
}

// ------------------------------------------------------------------ prompt

export function Prompt({ children, meta }: { children: ReactNode; meta?: ReactNode }) {
  return (
    <div className="promptblock">
      <h2 className="prompt" id="question-prompt">
        {children}
      </h2>
      {meta && <div className="promptmeta">{meta}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ choices

export interface Choice {
  id: string;
  label: string;
}

export function ChoiceList({
  choices,
  rightId,
  picked,
  answered,
  removed = [],
  onPick,
}: {
  choices: Choice[];
  rightId: string;
  picked?: string;
  answered: boolean;
  /** Ruled out by a hint. */
  removed?: string[];
  onPick: (id: string) => void;
}) {
  return (
    <div className="choices" role="group" aria-labelledby="question-prompt">
      {choices.map((c, i) => {
        const isRight = answered && c.id === rightId;
        const isWrong = answered && c.id === picked && c.id !== rightId;
        const out = removed.includes(c.id);
        const cls = isRight ? ' is-correct' : isWrong ? ' is-wrong' : answered || out ? ' is-dim' : '';
        return (
          <button
            key={c.id}
            className={`choice${cls}`}
            disabled={answered || out}
            onClick={() => onPick(c.id)}
            aria-label={`${c.label}${isRight ? ', correct answer' : isWrong ? ', your answer, incorrect' : ''}`}
          >
            <span className="kbd" aria-hidden="true">
              {i + 1}
            </span>
            <span className="label">{c.label}</span>
            {isRight && (
              <span className="state">
                <CircleCheck aria-hidden="true" />
                Correct
              </span>
            )}
            {isWrong && (
              <span className="state">
                <CircleX aria-hidden="true" />
                Your answer
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ feedback

export function Feedback({
  correct,
  title,
  children,
  seenIn,
}: {
  correct: boolean;
  /** Overrides "Correct" / "Incorrect". */
  title?: string;
  children?: ReactNode;
  seenIn?: ReactNode;
}) {
  return (
    <div className={`feedback ${correct ? 'ok' : 'no'}`} role="status" aria-live="polite">
      <div className="verdict">
        {correct ? <CircleCheck aria-hidden="true" /> : <CircleX aria-hidden="true" />}
        {title ?? (correct ? 'Correct' : 'Incorrect')}
      </div>
      {children}
      {seenIn && <div className="seen">{seenIn}</div>}
    </div>
  );
}

export function HintNote({ step, of, children }: { step?: number; of?: number; children: ReactNode }) {
  return (
    <div className="feedback hint" role="status" aria-live="polite">
      <div className="verdict">
        <Lightbulb aria-hidden="true" />
        {step && of ? `Hint ${step} of ${of}` : 'Hint'}
      </div>
      <p>{children}</p>
    </div>
  );
}

export function CautionNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="feedback caution">
      <div className="verdict">
        <TriangleAlert aria-hidden="true" />
        {title}
      </div>
      <p>{children}</p>
    </div>
  );
}

export function ContinueButton({ last, onClick, label }: { last: boolean; onClick: () => void; label?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  // Focus moves to Continue once an answer is in, so Enter moves on and a
  // screen reader lands on the next action after hearing the verdict.
  useEffect(() => ref.current?.focus(), []);
  return (
    <button ref={ref} className="btn btn-primary btn-lg btn-block" onClick={onClick}>
      {label ?? (last ? 'See results' : 'Continue')}
      <ArrowRight aria-hidden="true" />
    </button>
  );
}

export function HintButton({ left, total, onClick }: { left: number; total: number; onClick: () => void }) {
  return (
    <button className="btn btn-secondary btn-block" onClick={onClick} disabled={left <= 0}>
      <Lightbulb aria-hidden="true" />
      {left <= 0 ? 'No hints left' : `Show hint (${left} of ${total} left)`}
    </button>
  );
}

// ------------------------------------------------------------------ results

export interface MissedItem {
  key: string;
  name: string;
  detail?: string;
}

export function ResultsPanel({
  correct,
  total,
  subtitle,
  missed,
  onDrillMissed,
  onAgain,
  onBack,
  backLabel,
  againLabel = 'New session',
}: {
  correct: number;
  total: number;
  subtitle: string;
  missed: MissedItem[];
  onDrillMissed?: () => void;
  onAgain: () => void;
  onBack: () => void;
  backLabel: string;
  againLabel?: string;
}) {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  return (
    <section className="results card" aria-labelledby="results-title">
      <div className="results-head">
        <Ring value={total ? correct / total : 0} size={96} label={`${pct}%`} />
        <div>
          <h2 className="title" id="results-title">
            {correct} / {total}
          </h2>
          <div className="muted">{subtitle}</div>
        </div>
      </div>

      {missed.length > 0 ? (
        <div>
          <div className="eyebrow">Review ({missed.length})</div>
          <ul className="missedlist">
            {missed.map((m) => (
              <li key={m.key}>
                <span className="name">{m.name}</span>
                {m.detail && <span className="detail">{m.detail}</span>}
              </li>
            ))}
          </ul>
          <p className="faint small">Missed questions and questions answered with a hint come back first next time.</p>
        </div>
      ) : (
        <p className="muted">No questions missed. Structures you know well will appear less often.</p>
      )}

      <div className="actions">
        {missed.length > 0 && onDrillMissed && (
          <button className="btn btn-primary" onClick={onDrillMissed}>
            <RotateCcw aria-hidden="true" />
            Review {missed.length} missed
          </button>
        )}
        <button className={`btn ${missed.length > 0 && onDrillMissed ? 'btn-secondary' : 'btn-primary'}`} onClick={onAgain}>
          {againLabel}
        </button>
        <button className="btn btn-ghost" onClick={onBack}>
          {backLabel}
        </button>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ ring

export function Ring({ value, size = 48, label }: { value: number; size?: number; label?: string }) {
  const pct = Math.round(value * 100);
  return (
    <span className="ring" style={{ width: size, height: size }} role="img" aria-label={`${pct}% mastered`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle className="track" cx="18" cy="18" r="15" />
        {pct > 0 && <circle className="fill" cx="18" cy="18" r="15" pathLength={100} strokeDasharray={`${pct} 100`} />}
      </svg>
      <span style={{ fontSize: size >= 80 ? 18 : 12 }}>{label ?? pct}</span>
    </span>
  );
}

// ------------------------------------------------------------------ keys

/** 1–4 pick a choice, Enter continues, H shows a hint, Esc ends the
 *  session. Ignored while typing in a field. */
export function useSessionKeys(handlers: {
  onChoice?: (index: number) => void;
  onNext?: () => void;
  onHint?: () => void;
  onEnd?: () => void;
}) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A dialog over the session (such as a problem report) has the keys.
      if (document.querySelector('dialog[open]')) return;
      const h = ref.current;
      if (/^[1-9]$/.test(e.key) && h.onChoice) {
        h.onChoice(Number(e.key) - 1);
        e.preventDefault();
      } else if (e.key === 'Enter' && h.onNext && !(t && t.tagName === 'BUTTON')) {
        h.onNext();
        e.preventDefault();
      } else if ((e.key === 'h' || e.key === 'H') && h.onHint) {
        h.onHint();
      } else if (e.key === 'Escape' && h.onEnd) {
        h.onEnd();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
