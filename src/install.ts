import { useSyncExternalStore } from 'react';

/** Installing the app. Chrome, Edge, Samsung Internet and other Chromium
 *  browsers (Android, Windows, macOS, Linux, ChromeOS) offer an install
 *  prompt the page can open. Safari (iPhone, iPad, Mac) and Firefox have no
 *  such prompt, so for them the app explains the browser's own steps. */

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallHow =
  /** The browser can install it now; `promptInstall()` opens its dialog. */
  | 'prompt'
  /** Share, then Add to Home Screen (any browser on iPhone or iPad). */
  | 'ios'
  /** File (or Share), then Add to Dock (Safari 17+ on a Mac). */
  | 'mac-safari'
  /** Menu, then Install or Add to Home screen (Firefox on Android). */
  | 'android-menu'
  /** Chromium that hasn't offered a prompt: its address bar or menu. */
  | 'chromium-menu'
  /** Firefox on a computer cannot install web apps. */
  | 'unsupported';

export interface InstallState {
  installed: boolean;
  how: InstallHow;
}

let deferred: InstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: window-controls-overlay)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

function platformHow(): InstallHow {
  const ua = navigator.userAgent;
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (/iPhone|iPod/.test(ua) || iPad) return 'ios';
  const chromium = /Chrome|Chromium|CriOS|Edg\//.test(ua);
  const firefox = /Firefox|FxiOS/.test(ua);
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !chromium && !firefox) return 'mac-safari';
  if (/Android/.test(ua) && !chromium) return 'android-menu';
  if (firefox) return 'unsupported';
  return 'chromium-menu';
}

let snapshot: InstallState = { installed: false, how: 'unsupported' };
function refresh() {
  const next: InstallState = {
    installed: justInstalled || standalone(),
    how: deferred ? 'prompt' : platformHow(),
  };
  if (next.installed !== snapshot.installed || next.how !== snapshot.how) {
    snapshot = next;
    notify();
  }
}

/** Called once at startup, before React renders, so the browser's offer is
 *  never missed. In production it also registers the offline worker. */
export function installSetup() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // Keep it for our own button rather than the mini-bar.
    deferred = e as InstallPromptEvent;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    justInstalled = true;
    refresh();
  });
  window.matchMedia('(display-mode: standalone)').addEventListener('change', refresh);
  refresh();

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline use is a bonus; the site works the same without it.
      });
    });
  }
}

/** Opens the browser's install dialog. Resolves true if the user accepted. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const event = deferred;
  deferred = null; // A prompt can be shown only once.
  await event.prompt();
  const { outcome } = await event.userChoice;
  // Accepted means it is installing; `appinstalled` follows shortly.
  if (outcome === 'accepted') justInstalled = true;
  refresh();
  return outcome === 'accepted';
}

export function useInstall(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snapshot,
  );
}
