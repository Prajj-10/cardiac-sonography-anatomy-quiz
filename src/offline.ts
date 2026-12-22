import { BUILD } from './update';

/** "Save everything for offline use". Normally only what has been opened is
 *  kept offline. This fetches every file the app uses (pages, the 3D model,
 *  every scan) into the same caches the service worker reads from, so the
 *  whole app works without a connection, for example on a clinical
 *  placement with no signal. */

// Must match the cache names in public/sw.js.
const PAGES = 'pages-v1';
const ASSETS = 'assets-v1';
const FILES = 'files-v1';
const FLAG = 'cardiac-anatomy-quiz.offline';
/** The last file list seen, so the status can be shown while offline. */
const LIST = 'cardiac-anatomy-quiz.offline-list';

interface ManifestFile {
  url: string;
  bytes: number;
}

export interface OfflineStatus {
  /** False in development or where the browser has no Cache API. */
  available: boolean;
  /** False when offline and the file list has never been fetched. */
  known: boolean;
  /** The person asked for everything to be kept. */
  wanted: boolean;
  total: number;
  saved: number;
  totalBytes: number;
}

const cacheFor = (url: string) => (url === '/' ? PAGES : url.startsWith('/assets/') ? ASSETS : FILES);

const supported = () => import.meta.env.PROD && 'caches' in window;

/** The current file list, or the last one seen when offline. */
async function manifest(): Promise<ManifestFile[] | null> {
  if (!supported()) return null;
  try {
    const res = await fetch('/offline-manifest.json', { cache: 'no-store' });
    if (res.ok) {
      const m = (await res.json()) as { files?: ManifestFile[] };
      if (Array.isArray(m.files)) {
        try {
          localStorage.setItem(LIST, JSON.stringify(m.files));
        } catch {
          // Only the offline status display needs it.
        }
        return m.files;
      }
    }
  } catch {
    // Offline: fall through to the saved list.
  }
  try {
    const saved = JSON.parse(localStorage.getItem(LIST) ?? 'null');
    return Array.isArray(saved) ? saved : null;
  } catch {
    return null;
  }
}

const isWanted = () => {
  try {
    return localStorage.getItem(FLAG) !== null;
  } catch {
    return false;
  }
};

async function savedCount(files: ManifestFile[]): Promise<number> {
  const open = { [PAGES]: await caches.open(PAGES), [ASSETS]: await caches.open(ASSETS), [FILES]: await caches.open(FILES) };
  const hits = await Promise.all(files.map((f) => open[cacheFor(f.url)].match(f.url)));
  return hits.filter(Boolean).length;
}

export async function offlineStatus(): Promise<OfflineStatus> {
  if (!supported()) return { available: false, known: false, wanted: isWanted(), total: 0, saved: 0, totalBytes: 0 };
  const files = await manifest();
  if (!files) return { available: true, known: false, wanted: isWanted(), total: 0, saved: 0, totalBytes: 0 };
  return {
    available: true,
    known: true,
    wanted: isWanted(),
    total: files.length,
    saved: await savedCount(files),
    totalBytes: files.reduce((n, f) => n + f.bytes, 0),
  };
}

/** Fetches whatever is missing, four at a time. Resolves to how many files
 *  could not be fetched (0 when everything is saved). */
export async function saveOffline(onProgress?: (done: number, total: number) => void): Promise<number> {
  const files = await manifest();
  if (!files) throw new Error('unavailable');
  try {
    localStorage.setItem(FLAG, BUILD.id);
  } catch {
    // Without the flag it simply won't refresh itself after an update.
  }
  // Ask the browser not to clear this storage when space runs low.
  await navigator.storage?.persist?.().catch(() => false);

  let done = 0;
  let failed = 0;
  const queue = [...files];
  const worker = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const cache = await caches.open(cacheFor(f.url));
      if (!(await cache.match(f.url))) {
        try {
          const res = await fetch(f.url, { cache: 'no-cache' });
          if (res.ok) await cache.put(f.url, res);
          else failed++;
        } catch {
          failed++;
        }
      }
      onProgress?.(++done, files.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return failed;
}

/** Back to keeping only what has been opened. The page itself stays, so the
 *  app still opens offline. */
export async function removeOffline() {
  try {
    localStorage.removeItem(FLAG);
  } catch {
    // Nothing to undo.
  }
  await caches.delete(ASSETS);
  await caches.delete(FILES);
}

/** After an update, fetch the new version's files too, quietly, so "saved
 *  for offline use" stays true. */
export function offlineSetup() {
  if (!import.meta.env.PROD) return;
  setTimeout(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(FLAG);
    } catch {
      return;
    }
    if (saved && saved !== BUILD.id && navigator.onLine) void saveOffline().catch(() => {});
  }, 10_000);
}

export const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(bytes < 10_000_000 ? 1 : 0)} MB`;
