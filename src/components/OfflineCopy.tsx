import { useEffect, useState } from 'react';
import { CircleCheck, CloudDownload } from 'lucide-react';
import { megabytes, offlineStatus, removeOffline, saveOffline, type OfflineStatus } from '../offline';
import { ProgressButton } from './motion';

/** The "Offline use" row in Settings. */
export function OfflineCopy() {
  const [status, setStatus] = useState<OfflineStatus | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  const refresh = () => offlineStatus().then(setStatus);
  useEffect(() => {
    void refresh();
  }, []);

  if (!status) return null;
  if (!status.available) {
    return (
      <div className="offlinerow">
        <div className="eyebrow">Offline use</div>
        <p className="faint small">Pages you have opened work offline. Saving everything is available in the deployed app.</p>
      </div>
    );
  }

  if (!status.known) {
    return (
      <div className="offlinerow">
        <div className="eyebrow">Offline use</div>
        <p className="faint small">Pages you have opened work offline. Connect to the internet to save everything.</p>
      </div>
    );
  }

  const complete = status.saved >= status.total;
  const save = async () => {
    setMessage('');
    setProgress(0);
    try {
      const failed = await saveOffline((done, total) => setProgress(done / total));
      setMessage(failed ? `${failed} file${failed === 1 ? '' : 's'} couldn't be saved. Check your connection and try again.` : '');
    } catch {
      setMessage("Couldn't save. Check your connection and try again.");
    }
    setProgress(null);
    await refresh();
  };
  const remove = async () => {
    await removeOffline();
    setMessage('Offline copy removed. Pages you open from now on still work offline.');
    await refresh();
  };

  return (
    <div className="offlinerow">
      <div className="eyebrow">Offline use</div>
      {status.wanted && complete ? (
        <p className="installed">
          <CircleCheck aria-hidden="true" className="ok" />
          Everything is saved on this device ({megabytes(status.totalBytes)}). Updates are saved automatically.
        </p>
      ) : (
        <p className="muted small">
          Pages you have opened already work offline. Save everything, including every scan and the 3D heart, to use the whole app with
          no connection{status.wanted ? '. Part of it is saved; finish saving to get the rest' : ''}. About {megabytes(status.totalBytes)}.
        </p>
      )}
      <div className="btnrow">
        {!(status.wanted && complete) && (
          <ProgressButton
            className="btn-secondary"
            loading={progress !== null}
            progress={progress}
            loadingLabel="Saving"
            onClick={save}
          >
            <CloudDownload aria-hidden="true" />
            {status.wanted ? 'Finish saving' : 'Save everything for offline use'}
          </ProgressButton>
        )}
        {status.wanted && progress === null && (
          <button type="button" className="btn btn-ghost" onClick={remove}>
            Remove offline copy
          </button>
        )}
      </div>
      <p className="faint small" role="status">
        {message}
      </p>
    </div>
  );
}
