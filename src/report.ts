import { BUILD } from './update';
import type { Report, ReportContext, ReportKind } from '../worker/report';

/** Sending problem reports. A report made offline waits on the device and
 *  goes when there is a connection again. */

const QUEUE_KEY = 'cardiac-anatomy-quiz.report-queue';
const QUEUE_MAX = 20;

/** "Safari on iPhone, installed". Enough to reproduce a problem, without the
 *  full browser string. */
export function browserSummary(): string {
  const ua = navigator.userAgent;
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const os = /iPhone|iPod/.test(ua)
    ? 'iPhone'
    : iPad
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /CrOS/.test(ua)
          ? 'ChromeOS'
          : /Windows/.test(ua)
            ? 'Windows'
            : /Macintosh/.test(ua)
              ? 'Mac'
              : /Linux/.test(ua)
                ? 'Linux'
                : 'another system';
  const browser = /Edg/.test(ua)
    ? 'Edge'
    : /SamsungBrowser/.test(ua)
      ? 'Samsung Internet'
      : /Firefox|FxiOS/.test(ua)
        ? 'Firefox'
        : /Chrome|CriOS|Chromium/.test(ua)
          ? 'Chrome'
          : /Safari/.test(ua)
            ? 'Safari'
            : 'another browser';
  const installed =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return `${browser} on ${os}${installed ? ', installed' : ''}`;
}

export function makeReport(kind: ReportKind, message: string, context: ReportContext): Report {
  return {
    kind,
    message: message.trim(),
    context,
    path: location.pathname,
    version: BUILD.id,
    browser: browserSummary(),
  };
}

export type SendResult = { status: 'sent' } | { status: 'queued' } | { status: 'error'; message: string };

async function post(report: Report): Promise<Response> {
  return fetch('/api/report', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(report),
  });
}

const readQueue = (): Report[] => {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
    return Array.isArray(q) ? q : [];
  } catch {
    return [];
  }
};
const writeQueue = (q: Report[]) => {
  try {
    if (q.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-QUEUE_MAX)));
    else localStorage.removeItem(QUEUE_KEY);
  } catch {
    // Storage full or blocked: the report is lost, nothing else breaks.
  }
};

export async function sendReport(report: Report): Promise<SendResult> {
  if (!navigator.onLine) {
    writeQueue([...readQueue(), report]);
    return { status: 'queued' };
  }
  try {
    const res = await post(report);
    if (res.ok) {
      void flush(); // The connection works: send anything saved earlier too.
      return { status: 'sent' };
    }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    // The server is there but refused it; keeping it would not help.
    if (res.status >= 400 && res.status < 500) return { status: 'error', message: body.error ?? 'The report was not accepted.' };
    writeQueue([...readQueue(), report]);
    return { status: 'queued' };
  } catch {
    // No connection after all, or the request never arrived.
    writeQueue([...readQueue(), report]);
    return { status: 'queued' };
  }
}

let flushing = false;
async function flush() {
  if (flushing || !navigator.onLine) return;
  const queue = readQueue();
  if (!queue.length) return;
  flushing = true;
  const left: Report[] = [];
  for (const r of queue) {
    try {
      const res = await post(r);
      // Keep only what failed for a reason that may pass later.
      if (!res.ok && (res.status >= 500 || res.status === 429)) left.push(r);
    } catch {
      left.push(r);
    }
  }
  writeQueue(left);
  flushing = false;
}

/** Sends anything saved while offline: now, and whenever the connection
 *  comes back. */
export function reportSetup() {
  window.addEventListener('online', () => void flush());
  setTimeout(() => void flush(), 3000);
}
