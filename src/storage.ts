import type { Attempt, RegionStats, WorkflowStats } from './types';

const KEY = 'cardiac-anatomy-quiz.v1';

interface Store {
  stats: Record<string, RegionStats>;
  history: Attempt[];
  /** Keyed by workflow id. Absent in stores written before workflows existed,
   *  which is why every read defaults it. */
  workflows: Record<string, WorkflowStats>;
}

const empty: Store = { stats: {}, history: [], workflows: {} };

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
  write({ stats: {}, history: [], workflows: {} });
}
