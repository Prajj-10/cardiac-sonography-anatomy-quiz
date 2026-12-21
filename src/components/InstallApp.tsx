import { useState, type ReactNode } from 'react';
import { Check, Copy, Download, EllipsisVertical, Share, SquarePlus } from 'lucide-react';
import { promptInstall, useInstall } from '../install';

const NAME = 'Cardiac anatomy drill';

/** An icon set into a step, the way it looks in the browser. */
const Key = ({ children }: { children: ReactNode }) => <span className="stepkey">{children}</span>;

function Steps({ children }: { children: ReactNode }) {
  return <ol className="steps">{children}</ol>;
}

/** The install section of Settings: a button where the browser can install
 *  the app directly, and the browser's own steps where it can't. */
export function InstallApp() {
  const { installed, how } = useInstall();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const android = /Android/.test(navigator.userAgent);

  if (installed) {
    return (
      <p className="installed">
        <Check aria-hidden="true" />
        Installed. The app has its own icon on this device and opens in its own window.
      </p>
    );
  }

  let body: ReactNode;
  if (how === 'prompt') {
    body = (
      <button
        className="btn btn-primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await promptInstall();
          setBusy(false);
        }}
      >
        <Download aria-hidden="true" />
        Install app
      </button>
    );
  } else if (how === 'ios') {
    body = (
      <Steps>
        <li>
          Select <Key><Share aria-hidden="true" /> Share</Key> in the toolbar. In Chrome it is in the address bar.
        </li>
        <li>
          Scroll down and select <Key><SquarePlus aria-hidden="true" /> Add to Home Screen</Key>.
        </li>
        <li>
          Keep <b>Open as Web App</b> on, then select <b>Add</b>.
        </li>
      </Steps>
    );
  } else if (how === 'mac-safari') {
    body = (
      <Steps>
        <li>
          In the menu bar, choose <b>File › Add to Dock</b>, or select <Key><Share aria-hidden="true" /> Share</Key> then{' '}
          <b>Add to Dock</b>.
        </li>
        <li>
          Select <b>Add</b>. The app appears in the Dock and in Launchpad.
        </li>
      </Steps>
    );
  } else if (how === 'android-menu' || (how === 'chromium-menu' && android)) {
    body = (
      <Steps>
        <li>
          Open the browser menu <Key><EllipsisVertical aria-hidden="true" /></Key>.
        </li>
        <li>
          Select <b>Install app</b> or <b>Add to Home screen</b>, then <b>Install</b>.
        </li>
      </Steps>
    );
  } else if (how === 'chromium-menu') {
    body = (
      <Steps>
        <li>
          Select the install icon <Key><Download aria-hidden="true" /></Key> at the right of the address bar, or open the
          browser menu <Key><EllipsisVertical aria-hidden="true" /></Key>.
        </li>
        <li>
          In Chrome, choose <b>Cast, save and share › Install page as app</b>. In Edge, choose{' '}
          <b>Apps › Install this site as an app</b>.
        </li>
      </Steps>
    );
  } else {
    body = (
      <>
        <p className="faint small">
          Firefox can't install web apps on a computer. Open this page in Chrome, Edge or Safari to install it.
        </p>
        <button
          className="btn btn-secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.origin);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              // Clipboard blocked: the address bar still has the link.
            }
          }}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </>
    );
  }

  return (
    <>
      <p className="faint small">
        Add {NAME} to your home screen, dock or Start menu. It opens in its own window, and anything you have opened
        before works offline.
      </p>
      {body}
    </>
  );
}

/** The navigation's install button: only there while the browser can install
 *  the app in one step. */
export function InstallButton() {
  const { installed, how } = useInstall();
  if (installed || how !== 'prompt') return null;
  return (
    <button
      className="iconbtn install-btn"
      onClick={() => promptInstall()}
      aria-label={`Install ${NAME}`}
      title="Install app"
    >
      <Download aria-hidden="true" />
    </button>
  );
}
