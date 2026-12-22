import { useRef, useState, type RefObject } from 'react';
import { Download, Upload } from 'lucide-react';
import { makeBackup, readBackup, restoreBackup, type Backup, type BackupSummary } from '../storage';
import { Sheet } from './Sheet';

/** Back up and restore progress. There are no accounts, so a file is how
 *  progress moves to a new phone, another browser, or from Safari into the
 *  installed app on an iPhone (which keeps its own, separate storage). */
export function BackupRestore({ onRestored }: { onRestored: () => void }) {
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState<{ backup: Backup; summary: BackupSummary } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const restoreBtn = useRef<HTMLButtonElement>(null);

  const backUp = async () => {
    const text = JSON.stringify(makeBackup());
    const name = `cardiac-anatomy-progress-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([text], name, { type: 'application/json' });
    // On a phone, the share sheet is the way to save a file: Save to Files,
    // AirDrop, a message to yourself. On a computer, a download.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Cardiac anatomy progress' });
        setStatus('Backup ready. Keep the file somewhere you can reach from the other device.');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setStatus("Couldn't share the backup. Try again.");
      }
      return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setStatus(`Saved ${name}.`);
  };

  const picked = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      setStatus('That file is too large to be a progress backup.');
      return;
    }
    const result = readBackup(await f.text());
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    setStatus('');
    setPending({ backup: result.backup, summary: result.summary });
  };

  return (
    <>
      <p className="muted small">
        Progress is stored only on this device. Back it up to move it to another phone, computer or browser. On iPhone and iPad, the
        installed app keeps its own progress, separate from Safari: back up in one and restore in the other.
      </p>
      <div className="btnrow">
        <button type="button" className="btn btn-secondary" onClick={backUp}>
          <Download aria-hidden="true" />
          Back up progress
        </button>
        <button type="button" ref={restoreBtn} className="btn btn-secondary" onClick={() => input.current?.click()}>
          <Upload aria-hidden="true" />
          Restore from a backup
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void picked(e.target.files?.[0]);
            e.target.value = ''; // Picking the same file again still fires.
          }}
        />
      </div>
      <p className="faint small" role="status">
        {status}
      </p>
      {pending && (
        <RestoreSheet
          {...pending}
          origin={restoreBtn}
          onClose={() => setPending(null)}
          onRestore={(mode) => {
            restoreBackup(pending.backup, mode);
            onRestored();
            setStatus(
              mode === 'merge'
                ? 'Restored. The backup was combined with the progress on this device.'
                : "Restored. This device now has the backup's progress.",
            );
          }}
        />
      )}
    </>
  );
}

function RestoreSheet({
  summary,
  origin,
  onClose,
  onRestore,
}: {
  backup: Backup;
  summary: BackupSummary;
  origin: RefObject<HTMLElement | null>;
  onClose: () => void;
  onRestore: (mode: 'merge' | 'replace') => void;
}) {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const when = Number.isNaN(summary.exported.getTime())
    ? 'an unknown date'
    : summary.exported.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const options = [
    {
      id: 'merge' as const,
      label: 'Combine with this device',
      note: 'For each structure, the more recent result is kept. Sessions from both are kept.',
    },
    {
      id: 'replace' as const,
      label: "Replace this device's progress",
      note: 'Everything on this device is replaced by the backup.',
    },
  ];
  return (
    <Sheet title="Restore progress" origin={origin} onClose={onClose}>
      {(close) => (
        <form
          className="sheet-body"
          onSubmit={(e) => {
            e.preventDefault();
            onRestore(mode);
            close();
          }}
        >
          <div className="report-about">
            <div className="eyebrow">Backup from {when}</div>
            <div>
              {count(summary.structures, 'structure')} answered · {count(summary.sessions, 'session')} ·{' '}
              {count(summary.procedures, 'procedure')}
            </div>
          </div>
          <fieldset>
            <legend className="eyebrow">How to restore</legend>
            <div className="optlist">
              {options.map((o) => (
                <label key={o.id} className={`opt tall${mode === o.id ? ' checked' : ''}`}>
                  <input type="radio" name="restore-mode" className="visually-hidden" checked={mode === o.id} onChange={() => setMode(o.id)} />
                  <span className="box round" aria-hidden="true" />
                  <span>
                    {o.label}
                    <span className="optnote">{o.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sheet-actions">
            <button type="submit" className="btn btn-primary">
              Restore
            </button>
            <button type="button" className="btn btn-ghost" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
