import type { Diagram, QuizMode, Region, RegionStats } from './types';
import { statsFor } from './storage';

export interface Question {
  region: Region;
  mode: QuizMode;
  /** Populated for 'name' questions: four region names, one of them right. */
  choices?: Region[];
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Lower score = more overdue. Unseen structures come first, then the ones
 *  she keeps missing, then whatever she has not touched in a while. */
function priority(stat: RegionStats, now: number): number {
  if (stat.seen === 0) return -1000 + Math.random() * 10;
  const accuracy = stat.correct / stat.seen;
  const restMinutes = (now - stat.lastSeen) / 60000;
  return stat.streak * 100 + accuracy * 60 - Math.min(restMinutes, 120) / 2 + Math.random() * 25;
}

/** Three plausible wrong names: prefer the structures she is likely to mix up,
 *  then anything else from the same group, then the rest of the diagram. */
function buildChoices(region: Region, pool: Region[]): Region[] {
  const byId = new Map(pool.map((r) => [r.id, r]));
  const picked: Region[] = [];
  const take = (candidates: Region[]) => {
    for (const c of shuffle(candidates)) {
      if (picked.length >= 3) return;
      if (c.id === region.id || picked.some((p) => p.id === c.id)) continue;
      picked.push(c);
    }
  };
  take((region.confusableWith ?? []).map((id) => byId.get(id)).filter((r): r is Region => !!r));
  take(pool.filter((r) => r.group === region.group));
  take(pool);
  return shuffle([region, ...picked]);
}

export interface BuildOptions {
  diagram: Diagram;
  groups: string[];
  modes: QuizMode[];
  length: number;
  stats: Record<string, RegionStats>;
  /** Restrict to these region ids — used by "drill the ones I missed". */
  only?: string[];
}

export function buildQuiz({ diagram, groups, modes, length, stats, only }: BuildOptions): Question[] {
  const now = Date.now();
  let pool = diagram.regions.filter((r) => groups.includes(r.group));
  if (only?.length) pool = diagram.regions.filter((r) => only.includes(r.id));
  if (pool.length === 0) return [];

  const ordered = [...pool].sort(
    (a, b) =>
      priority(statsFor(stats, diagram.id, a.id), now) -
      priority(statsFor(stats, diagram.id, b.id), now),
  );

  const questions: Question[] = [];
  for (let i = 0; i < length; i++) {
    const region = ordered[i % ordered.length];
    const mode = modes[Math.floor(Math.random() * modes.length)];
    questions.push({
      region,
      mode,
      // Name questions need distractors drawn from the whole diagram, not just
      // the groups she filtered to, or the answer becomes guessable.
      choices: mode === 'name' ? buildChoices(region, diagram.regions) : undefined,
    });
  }
  return questions;
}
