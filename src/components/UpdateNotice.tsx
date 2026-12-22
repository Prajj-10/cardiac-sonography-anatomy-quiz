import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { applyUpdate, builtLabel, checkForUpdate, dismissUpdate, undismissUpdate, useUpdate, type CheckResult } from '../update';

/** "A new version is available": a small card at the bottom of the screen.
 *  It waits while a question session is running, so it never covers an
 *  answer or reloads in the middle of one. */
export function UpdateNotice({ hidden }: { hidden: boolean }) {
  const { ready, dismissed } = useUpdate();
  if (!ready || dismissed || hidden) return null;
  return (
    <div className="update-notice" role="status" aria-live="polite">
      <RefreshCw aria-hidden="true" />
      <p>A new version is available.</p>
      <div className="update-actions">
        <button className="btn btn-primary btn-sm" onClick={applyUpdate}>
          Reload
        </button>
        <button className="btn btn-ghost btn-sm" onClick={dismissUpdate}>
          Later
        </button>
      </div>
    </div>
  );
}

const RESULT_TEXT: Record<CheckResult, string> = {
  new: 'A new version is available.',
  latest: 'You have the latest version.',
  offline: "Couldn't check. You may be offline.",
  dev: 'This is a development build.',
};

/** The version line in Settings, with a manual check. */
export function AppVersion() {
  const { ready } = useUpdate();
  const [result, setResult] = useState<CheckResult | 'checking' | null>(null);
  const check = async () => {
    setResult('checking');
    const r = await checkForUpdate();
    if (r === 'new') undismissUpdate();
    setResult(r);
  };
  return (
    <div className="versionrow">
      <div>
        <div>Version from {builtLabel()}</div>
        <div className="faint small" role="status">
          {result === 'checking' ? 'Checking…' : result ? RESULT_TEXT[result] : ready ? RESULT_TEXT.new : ''}
        </div>
      </div>
      {ready ? (
        <button className="btn btn-primary btn-sm" onClick={applyUpdate}>
          <RefreshCw aria-hidden="true" />
          Reload to update
        </button>
      ) : (
        <button className="btn btn-secondary btn-sm" onClick={check} disabled={result === 'checking'}>
          Check for updates
        </button>
      )}
    </div>
  );
}
