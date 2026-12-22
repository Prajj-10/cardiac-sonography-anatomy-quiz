import type { Attempt, RegionStats, WorkflowStats } from './types';

const KEY = 'cardiac-anatomy-quiz.v1';

interface Store {
  stats: Record<string, RegionStats>;
  history: Attempt[];
  /** Keyed by workflow id. Absent in stores written before workflows existed,
   *  which is why every read defaults it. */
  workflows: Record<string, WorkflowStats>;
  /** Finished sessions, newest last, for the Progress page. */
  sessions: SessionRecord[];
  /** The last place a session was started, for "Continue" on Today. */
  resume?: Resume;
}

export interface SessionRecord {
  at: number;
  title: string;
  correct: number;
  total: number;
}

export interface Resume {
  path: string;
  title: string;
  at: number;
}

const empty: Store = { stats: {}, history: [], workflows: {}, sessions: [] };

function statKey(diagramId: string, regionId: string) {
  return `${diagramId}/${regionId}`;
}

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...empty };
    const parsed = JSON.parse(raw) as Store;
    return {
      stats: parsed.stats ?? {},
      history: parsed.history ?? [],
      workflows: parsed.workflows ?? {},
      sessions: parsed.sessions ?? [],
      resume: parsed.resume,
    };
  } catch {
    return { ...empty };
  }
}

function write(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Private browsing or a full quota — the quiz still works, it just forgets.
  }
}

export function loadStats(): Record<string, RegionStats> {
  return read().stats;
}

export function statsFor(
  stats: Record<string, RegionStats>,
  diagramId: string,
  regionId: string,
): RegionStats {
  return stats[statKey(diagramId, regionId)] ?? { seen: 0, correct: 0, streak: 0, lastSeen: 0 };
}

export function recordAttempt(attempt: Attempt): Record<string, RegionStats> {
  const store = read();
  const key = statKey(attempt.diagramId, attempt.regionId);
  const prev = store.stats[key] ?? { seen: 0, correct: 0, streak: 0, lastSeen: 0 };
  store.stats[key] = {
    seen: prev.seen + 1,
    correct: prev.correct + (attempt.correct ? 1 : 0),
    streak: attempt.correct ? prev.streak + 1 : 0,
    lastSeen: attempt.at,
  };
  store.history = [...store.history, attempt].slice(-500);
  write(store);
  return store.stats;
}

/** Fraction of a diagram's regions answered correctly twice in a row or better. */
export function masteryOf(
  stats: Record<string, RegionStats>,
  diagramId: string,
  regionIds: string[],
): number {
  if (regionIds.length === 0) return 0;
  const solid = regionIds.filter((id) => statsFor(stats, diagramId, id).streak >= 2).length;
  return solid / regionIds.length;
}

export function loadWorkflowStats(): Record<string, WorkflowStats> {
  return read().workflows;
}

/** Records a finished run. Best is fewest wrong presses, so repeating a
 *  procedure you already know clean cannot make your record worse. */
export function recordWorkflowRun(workflowId: string, misses: number): Record<string, WorkflowStats> {
  const store = read();
  const prev = store.workflows[workflowId];
  store.workflows[workflowId] = {
    runs: (prev?.runs ?? 0) + 1,
    bestMisses: prev ? Math.min(prev.bestMisses, misses) : misses,
    lastRun: Date.now(),
  };
  write(store);
  return store.workflows;
}

export function resetProgress() {
  write({ ...empty });
}

export function recordSession(record: SessionRecord) {
  const store = read();
  store.sessions = [...store.sessions, record].slice(-200);
  write(store);
}

export function loadSessions(): SessionRecord[] {
  return read().sessions;
}

export function saveResume(resume: Resume) {
  const store = read();
  store.resume = resume;
  write(store);
}

export function loadResume(): Resume | undefined {
  return read().resume;
}

const DAY = 24 * 60 * 60 * 1000;

/** Spaced review. Anything not yet answered right twice in a row is due now;
 *  after that the gap grows with the streak: a day, three days, a week. */
export function isDue(stat: RegionStats, now: number): boolean {
  if (stat.seen === 0) return false;
  if (stat.streak < 2) return true;
  const gap = stat.streak === 2 ? DAY : stat.streak === 3 ? 3 * DAY : 7 * DAY;
  return now - stat.lastSeen >= gap;
}

/** Keys (`diagramId/regionId`) that are due, most overdue first. */
export function dueKeys(stats: Record<string, RegionStats>, now: number): string[] {
  return Object.entries(stats)
    .filter(([, s]) => isDue(s, now))
    .sort(([, a], [, b]) => a.streak - b.streak || a.lastSeen - b.lastSeen)
    .map(([k]) => k);
}

/** Answered often enough to judge, mostly wrong, and not yet put right:
 *  three correct in a row takes a structure off the list. */
export const isWeak = (s: RegionStats) => s.seen >= 2 && s.correct / s.seen < 0.7 && s.streak < 3;

/** Weak keys, worst first: lowest accuracy, then most often seen. */
export function weakKeys(stats: Record<string, RegionStats>, limit = 5): string[] {
  return Object.entries(stats)
    .filter(([, s]) => isWeak(s))
    .sort(([, a], [, b]) => a.correct / a.seen - b.correct / b.seen || b.seen - a.seen)
    .slice(0, limit)
    .map(([k]) => k);
}

export function splitKey(key: string): { diagramId: string; regionId: string } {
  const i = key.indexOf('/');
  return { diagramId: key.slice(0, i), regionId: key.slice(i + 1) };
}

// ------------------------------------------------------------------ backup

/** A backup file. `format` changes only if the shape of `progress` does. */
export interface Backup {
  app: 'cardiac-anatomy-quiz';
  format: 1;
  exported: string;
  progress: Store;
}

export interface BackupSummary {
  exported: Date;
  structures: number;
  sessions: number;
  procedures: number;
}

export function makeBackup(): Backup {
  return { app: 'cardiac-anatomy-quiz', format: 1, exported: new Date().toISOString(), progress: read() };
}

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Checks a file someone picked. Anything that is not a backup from this app,
 *  or that has been damaged, is refused as a whole rather than half applied. */
export function readBackup(text: string): { ok: true; backup: Backup; summary: BackupSummary } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not a progress backup.' };
  }
  if (!isObj(data) || data.app !== 'cardiac-anatomy-quiz' || !isObj(data.progress)) {
    return { ok: false, error: 'This file is not a progress backup from this app.' };
  }
  if (data.format !== 1) return { ok: false, error: 'This backup was made by a newer version. Update the app, then try again.' };
  const p = data.progress;
  const stats = isObj(p.stats) ? p.stats : {};
  for (const v of Object.values(stats)) {
    if (!isObj(v) || !isNum(v.seen) || !isNum(v.correct) || !isNum(v.streak) || !isNum(v.lastSeen)) {
      return { ok: false, error: 'This backup is damaged and cannot be restored.' };
    }
  }
  const workflows = isObj(p.workflows) ? p.workflows : {};
  for (const v of Object.values(workflows)) {
    if (!isObj(v) || !isNum(v.runs) || !isNum(v.bestMisses) || !isNum(v.lastRun)) {
      return { ok: false, error: 'This backup is damaged and cannot be restored.' };
    }
  }
  const sessions = Array.isArray(p.sessions) ? p.sessions.filter((x) => isObj(x) && isNum(x.at) && isNum(x.correct) && isNum(x.total) && typeof x.title === 'string') : [];
  const history = Array.isArray(p.history) ? p.history.filter((x) => isObj(x) && isNum(x.at) && typeof x.diagramId === 'string' && typeof x.regionId === 'string') : [];
  const resume = isObj(p.resume) && typeof p.resume.path === 'string' && typeof p.resume.title === 'string' && isNum(p.resume.at) ? p.resume : undefined;
  const progress = { stats, workflows, sessions, history, resume } as unknown as Store;
  const exported = new Date(typeof data.exported === 'string' ? data.exported : 0);
  return {
    ok: true,
    backup: { app: 'cardiac-anatomy-quiz', format: 1, exported: data.exported as string, progress },
    summary: {
      exported,
      structures: Object.keys(stats).length,
      sessions: sessions.length,
      procedures: Object.keys(workflows).length,
    },
  };
}

/** Replace: this device becomes exactly the backup. Merge: for each
 *  structure keep whichever record is more recent, and keep every session
 *  from both, so nothing done on either device is lost. */
export function restoreBackup(backup: Backup, mode: 'merge' | 'replace') {
  const incoming = backup.progress;
  if (mode === 'replace') {
    write({ ...empty, ...incoming });
    return;
  }
  const mine = read();
  const stats = { ...mine.stats };
  for (const [k, v] of Object.entries(incoming.stats)) {
    if (!stats[k] || v.lastSeen > stats[k].lastSeen) stats[k] = v;
  }
  const workflows = { ...mine.workflows };
  for (const [k, v] of Object.entries(incoming.workflows)) {
    const m = workflows[k];
    workflows[k] = m
      ? { runs: Math.max(m.runs, v.runs), bestMisses: Math.min(m.bestMisses, v.bestMisses), lastRun: Math.max(m.lastRun, v.lastRun) }
      : v;
  }
  const byTime = <T extends { at: number }>(a: T[], b: T[], key: (x: T) => string, max: number) => {
    const seen = new Map<string, T>();
    for (const x of [...a, ...b]) seen.set(key(x), x);
    return [...seen.values()].sort((x, y) => x.at - y.at).slice(-max);
  };
  write({
    stats,
    workflows,
    sessions: byTime(mine.sessions, incoming.sessions, (x) => `${x.at}|${x.title}`, 200),
    history: byTime(mine.history, incoming.history, (x) => `${x.at}|${x.diagramId}/${x.regionId}`, 500),
    resume: !mine.resume || (incoming.resume && incoming.resume.at > mine.resume.at) ? incoming.resume : mine.resume,
  });
}
