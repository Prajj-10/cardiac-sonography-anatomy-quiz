import { useSyncExternalStore } from 'react';

/** Knowing when a newer version has been deployed. Every build writes its id
 *  to /version.json; the running app compares that with its own id when it
 *  starts, when it comes back to the screen and every half hour while open.
 *  An installed app can stay open for days, so without this it would keep
 *  running old code until it happened to be closed. */

export const BUILD = __BUILD__;

/** "23 Dec 2026, 14:05" in the person's own locale and time zone. */
export const builtLabel = () =>
  new Date(BUILD.built).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

let ready = false;
let dismissed = false;
let lastCheck = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export type CheckResult = 'new' | 'latest' | 'offline' | 'dev';

export async function checkForUpdate(): Promise<CheckResult> {
  if (!import.meta.env.PROD) return 'dev';
  lastCheck = Date.now();
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) return 'offline';
    const latest = (await res.json()) as { id?: string };
    // Also lets the browser fetch a changed service worker.
    navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
    if (latest.id && latest.id !== BUILD.id) {
      if (!ready) {
        ready = true;
        notify();
      }
      return 'new';
    }
    return 'latest';
  } catch {
    return 'offline';
  }
}

/** Starts the checks. Called once at startup. */
export function updateSetup() {
  if (!import.meta.env.PROD) return;
  const soon = (minGap: number) => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > minGap) void checkForUpdate();
  };
  // At startup the page itself came from the network when there was one, so
  // this mostly catches an app opened from the cache on a weak connection.
  setTimeout(() => soon(0), 5000);
  document.addEventListener('visibilitychange', () => soon(5 * 60_000));
  window.addEventListener('online', () => soon(0));
  setInterval(() => soon(25 * 60_000), 30 * 60_000);
}

/** Loads the new version. Pages come from the network first, so a reload is
 *  all it takes. */
export function applyUpdate() {
  location.reload();
}

/** "Later": hidden until the app is next opened. */
export function dismissUpdate() {
  dismissed = true;
  notify();
}

/** Lets a manual check in Settings show the notice again. */
export function undismissUpdate() {
  if (!dismissed) return;
  dismissed = false;
  notify();
}

let snapshot = { ready: false, dismissed: false };
const read = () => {
  if (snapshot.ready !== ready || snapshot.dismissed !== dismissed) snapshot = { ready, dismissed };
  return snapshot;
};

export function useUpdate() {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, read);
}
