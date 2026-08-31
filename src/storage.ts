import type { Attempt, RegionStats } from './types';

const KEY = 'cardiac-anatomy-quiz.v1';

interface Store {
  stats: Record<string, RegionStats>;
  history: Attempt[];
}

const empty: Store = { stats: {}, history: [] };

function statKey(diagramId: string, regionId: string) {
  return `${diagramId}/${regionId}`;
}

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...empty };
    const parsed = JSON.parse(raw) as Store;
    return { stats: parsed.stats ?? {}, history: parsed.history ?? [] };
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

export function resetProgress() {
  write({ ...empty, stats: {}, history: [] });
}
