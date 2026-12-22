import { useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import { CircleCheck, CloudOff, Flag } from 'lucide-react';
import { MESSAGE_MAX, NEEDS_MESSAGE, REPORT_KINDS, type ReportContext, type ReportKind } from '../../worker/report';
import { makeReport, sendReport } from '../report';
import { Sheet } from './Sheet';

/** "Report a problem": a quiet link that opens a short form. The report
 *  carries what the screen was showing, so the person only has to say what
 *  is wrong. */

export function ReportLink({
  context,
  label = 'Report a problem',
  block,
}: {
  /** A function is called when the form opens, so it can read the screen. */
  context: ReportContext | (() => ReportContext);
  label?: string;
  /** Full width, for the bottom of a question panel. */
  block?: boolean;
}) {
  // Taken when the form opens, so it describes what was on screen then.
  const [open, setOpen] = useState<ReportContext | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`reportlink${block ? ' block' : ''}`}
        onClick={() => setOpen(typeof context === 'function' ? context() : context)}
      >
        <Flag aria-hidden="true" />
        {label}
      </button>
      {open && (
        <ReportDialog
          context={open}
          origin={btn}
          onClose={() => {
            setOpen(null);
            btn.current?.focus();
          }}
        />
      )}
    </>
  );
}

/** The question as it is shown, from the shared prompt heading. */
export const promptText = () => document.getElementById('question-prompt')?.textContent?.trim() || undefined;

type Phase = 'form' | 'sending' | 'sent' | 'queued';

function ReportDialog({
  context,
  origin,
  onClose,
}: {
  context: ReportContext;
  origin: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const ids = useId();
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [error, setError] = useState<string | null>(null);
  const [website, setWebsite] = useState('');

  const needsMessage = kind !== null && NEEDS_MESSAGE.includes(kind);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!kind) return setError("Choose what's wrong.");
    if (needsMessage && !message.trim()) return setError('Describe the problem in a few words.');
    setError(null);
    setPhase('sending');
    const result = await sendReport({ ...makeReport(kind, message, context), ...(website ? { website } : {}) });
    if (result.status === 'error') {
      setPhase('form');
      setError(result.message);
    } else {
      setPhase(result.status);
    }
  };

  const done = phase === 'sent' || phase === 'queued';

  return (
    <Sheet title={done ? (phase === 'sent' ? 'Report sent' : 'Report saved') : 'Report a problem'} origin={origin} onClose={onClose}>
      {(close) =>
        done ? (
          <div className="sheet-body">
            <p className="report-done">
              {phase === 'sent' ? <CircleCheck aria-hidden="true" className="ok" /> : <CloudOff aria-hidden="true" />}
              {phase === 'sent'
                ? 'Thank you. The report has gone straight to the developer.'
                : "It couldn't be sent just now, so it's saved on this device. It will be sent automatically once there's a connection."}
            </p>
            <button type="button" className="btn btn-primary btn-block" autoFocus onClick={close}>
              Done
            </button>
          </div>
        ) : (
          <form className="sheet-body" onSubmit={submit} noValidate>
            <div className="report-about">
              <div className="eyebrow">About</div>
              <div>{context.where}</div>
              {context.question && <div className="muted">{context.question}</div>}
              {(context.picked || context.answer) && (
                <div className="muted small">
                  {context.picked && <>Your answer: {context.picked}</>}
                  {context.picked && context.answer && ' · '}
                  {context.answer && <>App's answer: {context.answer}</>}
                </div>
              )}
            </div>

            <fieldset>
              <legend className="eyebrow">What's wrong?</legend>
              <div className="optlist">
                {(Object.keys(REPORT_KINDS) as ReportKind[]).map((k) => (
                  <label key={k} className={`opt${kind === k ? ' checked' : ''}`}>
                    <input
                      type="radio"
                      name={`${ids}-kind`}
                      className="visually-hidden"
                      checked={kind === k}
                      onChange={() => {
                        setKind(k);
                        setError(null);
                      }}
                    />
                    <span className="box round" aria-hidden="true" />
                    {REPORT_KINDS[k]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <label className="eyebrow" htmlFor={`${ids}-message`}>
                Details{needsMessage ? '' : ' (optional)'}
              </label>
              <textarea
                id={`${ids}-message`}
                rows={3}
                maxLength={MESSAGE_MAX}
                value={message}
                required={needsMessage}
                placeholder="For example: this outline covers the right ventricle, not the right atrium."
                onChange={(e) => {
                  setMessage(e.target.value);
                  setError(null);
                }}
              />
              {message.length > MESSAGE_MAX - 200 && (
                <div className="faint small">
                  {message.length} / {MESSAGE_MAX}
                </div>
              )}
            </div>

            {/* Never shown to people. A bot that fills it in gets refused. */}
            <input
              className="visually-hidden"
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />

            <p className="faint small">
              Sent with the report: what it's about, the app version, and your browser and type of device. No name or contact details.
            </p>

            <div role="alert" className="form-error">
              {error}
            </div>

            <div className="sheet-actions">
              <button type="submit" className="btn btn-primary" disabled={phase === 'sending'}>
                {phase === 'sending' ? 'Sending…' : 'Send report'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={close}>
                Cancel
              </button>
            </div>
          </form>
        )
      }
    </Sheet>
  );
}
