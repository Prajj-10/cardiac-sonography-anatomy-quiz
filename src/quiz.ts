import type { Diagram, QuizMode, Region, RegionStats } from './types';
import { statsFor } from './storage';
import { diagramById } from './data';

export interface Question {
  region: Region;
  mode: QuizMode;
  /** Populated for 'name' and 'cross': four names, one of them right. */
  choices?: Region[];
  /** Which choice counts as correct. Defaults to the region itself — only
   *  cross-machine questions differ, because there the answer is a control on
   *  the other manufacturer's console rather than the one being pointed at. */
  answerId?: string;
  /** For 'cross', the console the choices are drawn from, so the prompt can
   *  say which machine it is asking about. */
  answerMachine?: string;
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
export function priority(stat: RegionStats, now: number): number {
  if (stat.seen === 0) return -1000 + Math.random() * 10;
  const accuracy = stat.correct / stat.seen;
  const restMinutes = (now - stat.lastSeen) / 60000;
  return stat.streak * 100 + accuracy * 60 - Math.min(restMinutes, 120) / 2 + Math.random() * 25;
}

/** Three plausible wrong names: prefer the ones she is likely to mix up, then
 *  anything else from the same group, then the rest of the pool. */
function buildChoices(answer: Region, pool: Region[]): Region[] {
  const byId = new Map(pool.map((r) => [r.id, r]));
  const picked: Region[] = [];
  const take = (candidates: Region[]) => {
    for (const c of shuffle(candidates)) {
      if (picked.length >= 3) return;
      if (c.id === answer.id || picked.some((p) => p.id === c.id)) continue;
      picked.push(c);
    }
  };
  take((answer.confusableWith ?? []).map((id) => byId.get(id)).filter((r): r is Region => !!r));
  take(pool.filter((r) => r.group === answer.group));
  take(pool);
  return shuffle([answer, ...picked]);
}

/** Where a region's `equivalent` points, resolved to the actual region. */
function resolveEquivalent(region: Region): { diagram: Diagram; region: Region } | undefined {
  if (!region.equivalent) return undefined;
  const [diagramId, regionId] = region.equivalent.split('/');
  const diagram = diagramById(diagramId);
  const target = diagram?.regions.find((r) => r.id === regionId);
  return diagram && target ? { diagram, region: target } : undefined;
}

/** Not every mode can ask about every region: 'function' needs a task written
 *  for it and 'cross' needs a counterpart on the other console. Asking anyway
 *  would produce a question with no prompt or no answer, so modes are filtered
 *  per region rather than per diagram. */
function modesFor(region: Region, wanted: QuizMode[]): QuizMode[] {
  const usable = wanted.filter((mode) => {
    if (mode === 'function') return !!region.task;
    if (mode === 'cross') return !!resolveEquivalent(region);
    if (mode === 'does') return !!region.does;
    return true;
  });
  // A region that supports none of the chosen modes still deserves to come up,
  // so it falls back to the one mode that always works.
  return usable.length > 0 ? usable : ['find'];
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
    const usable = modesFor(region, modes);
    const mode = usable[Math.floor(Math.random() * usable.length)];

    if (mode === 'cross') {
      // The answer is on the other console, so the choices come from that
      // diagram and the region here is only what gets highlighted.
      const target = resolveEquivalent(region)!;
      questions.push({
        region,
        mode,
        choices: buildChoices(target.region, target.diagram.regions),
        answerId: target.region.id,
        answerMachine: target.diagram.machine ?? target.diagram.name,
      });
      continue;
    }

    questions.push({
      region,
      mode,
      // Name and what-it-does questions need distractors drawn from the whole
      // diagram, not just the groups she filtered to, or the answer becomes
      // guessable. What-it-does can only offer regions that have a `does`
      // line, or three of the four options would be blank.
      choices:
        mode === 'name'
          ? buildChoices(region, diagram.regions)
          : mode === 'does'
            ? buildChoices(region, diagram.regions.filter((r) => r.does))
            : undefined,
    });
  }
  return questions;
}

/** What counts as right for a question. */
export function answerIdOf(question: Question): string {
  return question.answerId ?? question.region.id;
}
