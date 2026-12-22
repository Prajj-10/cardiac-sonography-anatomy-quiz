/** A problem report: what the app sends and what the server keeps. Shared by
 *  the app (src/report.ts), the Worker (worker/index.ts) and the dev server
 *  (vite.config.ts), so the three can never disagree on the rules. */

export const REPORT_KINDS = {
  answer: 'The answer is wrong',
  outline: 'An outline or label is in the wrong place',
  wording: 'Unclear wording or a typo',
  broken: "Something isn't working",
  other: 'Something else',
} as const;

export type ReportKind = keyof typeof REPORT_KINDS;

/** Kinds that mean nothing without a description. */
export const NEEDS_MESSAGE: readonly ReportKind[] = ['broken', 'other'];

export const MESSAGE_MAX = 1000;
const FIELD_MAX = 300;
/** Bigger bodies are refused before they are parsed. */
export const BODY_MAX = 8 * 1024;

/** What the report is about. Filled in by the screen it was opened from. */
export interface ReportContext {
  /** Where in the app, in words: "Practice · Parasternal long axis". */
  where: string;
  /** The question as it was asked. */
  question?: string;
  /** The right answer. */
  answer?: string;
  /** What the person chose, if they answered. */
  picked?: string;
  /** Stable ids, so the item can be found in the data: "echo-plax/rv". */
  ref?: string;
}

export interface Report {
  kind: ReportKind;
  message: string;
  context: ReportContext;
  /** The page's path. */
  path: string;
  /** The app's build id. */
  version: string;
  /** Coarse device and browser, such as "Safari on iPhone, installed". */
  browser: string;
}

export type Checked = { ok: true; report: Report } | { ok: false; error: string };

const str = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;

/** Checks a body from the network. Anything unexpected is refused rather than
 *  repaired, apart from trimming over-long text. */
export function checkReport(body: unknown): Checked {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Expected a JSON object.' };
  const b = body as Record<string, unknown>;
  // A field people never see. Bots fill in every field they find.
  if (b.website) return { ok: false, error: 'Rejected.' };
  if (typeof b.kind !== 'string' || !(b.kind in REPORT_KINDS)) return { ok: false, error: 'Unknown kind of problem.' };
  const kind = b.kind as ReportKind;
  const message = str(b.message, MESSAGE_MAX) ?? '';
  if (!message && NEEDS_MESSAGE.includes(kind)) return { ok: false, error: 'Describe the problem.' };
  const c = (b.context && typeof b.context === 'object' ? b.context : {}) as Record<string, unknown>;
  const where = str(c.where, FIELD_MAX);
  if (!where) return { ok: false, error: 'Missing where the problem is.' };
  return {
    ok: true,
    report: {
      kind,
      message,
      context: {
        where,
        question: str(c.question, FIELD_MAX),
        answer: str(c.answer, FIELD_MAX),
        picked: str(c.picked, FIELD_MAX),
        ref: str(c.ref, FIELD_MAX),
      },
      path: str(b.path, FIELD_MAX) ?? '/',
      version: str(b.version, 40) ?? 'unknown',
      browser: str(b.browser, 80) ?? 'unknown',
    },
  };
}

/** The table, created on first use so a fresh deploy needs no setup step. */
export const REPORTS_TABLE = `CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'open',
  kind TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL,
  question TEXT,
  answer TEXT,
  picked TEXT,
  ref TEXT,
  path TEXT,
  version TEXT,
  browser TEXT
)`;

export const INSERT_REPORT = `INSERT INTO reports
  (kind, message, area, question, answer, picked, ref, path, version, browser)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export const insertValues = (r: Report) => [
  r.kind,
  r.message,
  r.context.where,
  r.context.question ?? null,
  r.context.answer ?? null,
  r.context.picked ?? null,
  r.context.ref ?? null,
  r.path,
  r.version,
  r.browser,
];
