import type { Diagram, QuizMode, Region, RegionStats } from './types';
import { statsFor } from './storage';
import { diagramById } from './data';
import type { PlacementTask } from './data/doppler';

/** A question about one structure (or control) on one diagram. */
export interface Question {
  kind: 'region';
  /** The diagram it is asked on. Sessions can mix diagrams. */
  diagram: Diagram;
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

/** A question answered by choosing from a list, about a whole diagram rather
 *  than one structure on it: which view is this, which window. */
export interface PickQuestion {
  kind: 'pick';
  test: string;
  diagram: Diagram;
  prompt: string;
  /** Where the result is recorded, so these get spaced review too. */
  stat: { diagramId: string; regionId: string };
  choices: { id: string; label: string }[];
  answerId: string;
  explain: { name: string; note: string };
  /** A clue offered as the first hint. */
  clue?: string;
  /** A fault drawn over the image, for an image-optimisation question. */
  effect?: ImageEffect;
}

/** How an image can be shown wrongly set up: too dark, too bright, or dark
 *  or washed out at one depth. */
export type ImageEffect = 'dark' | 'bright' | 'far-dark' | 'near-bright' | 'mid-dark';

/** A question answered by tapping a place on the image — where an M-mode
 *  or Doppler cursor goes — rather than a structure. */
export interface PlaceQuestion {
  kind: 'place';
  test: string;
  diagram: Diagram;
  task: PlacementTask;
  stat: { diagramId: string; regionId: string };
}

export type AnyQuestion = Question | PickQuestion | PlaceQuestion;

/** What a missed question is remembered as, so it can be asked again. */
export function refOf(q: AnyQuestion): string {
  return q.kind === 'region' ? `${q.diagram.id}/${q.region.id}` : `${q.stat.diagramId}/${q.stat.regionId}`;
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
export function buildChoices(answer: Region, pool: Region[]): Region[] {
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

/** Practice modes for a single diagram, with how each is described when
 *  choosing it. */
export const MODE_INFO: Record<QuizMode, { label: string; blurb: string }> = {
  find: { label: 'Find it', blurb: 'A structure is named. Select it on the image.' },
  name: { label: 'Name it', blurb: 'A structure is outlined. Choose its name.' },
  does: { label: 'Function', blurb: 'A control is outlined. Choose what it does.' },
  function: { label: 'Task', blurb: 'A scanning task is described. Select the control that does it.' },
  cross: { label: 'Other console', blurb: 'Choose the control that does the same job on the other console.' },
};

/** Which modes a diagram can be practised in. Find and name work on anything
 *  with regions; the others need data only consoles carry, and a mode only
 *  appears where at least four regions can support a four-choice question. */
export function modesForDiagram(diagram: Diagram): QuizMode[] {
  const modes: QuizMode[] = ['find', 'name'];
  if (diagram.regions.filter((r) => r.does).length >= 4) modes.push('does');
  if (diagram.regions.some((r) => r.task)) modes.push('function');
  if (diagram.regions.some((r) => r.equivalent)) modes.push('cross');
  return modes;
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
  const ask = (region: Region, mode: QuizMode) => askAbout(diagram, region, mode);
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
    questions.push(ask(region, usable[Math.floor(Math.random() * usable.length)]));
  }
  return questions;
}

/** One question about a region, in a mode it supports. */
export function askAbout(diagram: Diagram, region: Region, mode: QuizMode): Question {
  if (mode === 'cross') {
    // The answer is on the other console, so the choices come from that
    // diagram and the region here is only what gets highlighted.
    const target = resolveEquivalent(region)!;
    return {
      kind: 'region',
      diagram,
      region,
      mode,
      choices: buildChoices(target.region, target.diagram.regions),
      answerId: target.region.id,
      answerMachine: target.diagram.machine ?? target.diagram.name,
    };
  }
  return {
    kind: 'region',
    diagram,
    region,
    mode,
    // Name and what-it-does questions need distractors drawn from the whole
    // diagram, not just the groups chosen, or the answer becomes guessable.
    // What-it-does can only offer regions that have a `does` line.
    choices:
      mode === 'name'
        ? buildChoices(region, diagram.regions)
        : mode === 'does'
          ? buildChoices(region, diagram.regions.filter((r) => r.does))
          : undefined,
  };
}

/** A session that mixes diagrams: review, weak spots, a topic across views.
 *  Units are ordered by how overdue they are, as in a single-view session. */
export function buildMixed(
  units: { diagram: Diagram; region: Region }[],
  modes: QuizMode[],
  length: number,
  stats: Record<string, RegionStats>,
): Question[] {
  if (units.length === 0) return [];
  const now = Date.now();
  const ordered = [...units].sort(
    (a, b) =>
      priority(statsFor(stats, a.diagram.id, a.region.id), now) -
      priority(statsFor(stats, b.diagram.id, b.region.id), now),
  );
  return Array.from({ length: Math.max(length, 1) }, (_, i) => {
    const { diagram, region } = ordered[i % ordered.length];
    const usable = modesFor(region, modes);
    return askAbout(diagram, region, usable[Math.floor(Math.random() * usable.length)]);
  });
}

/** Choices for a pick question: the answer and three others, the ones from
 *  the same family first so the question is a real discrimination. */
export function pickChoices<T extends { id: string }>(answer: T, pools: T[][], count = 4): T[] {
  const picked: T[] = [];
  for (const pool of pools) {
    for (const c of shuffle(pool)) {
      if (picked.length >= count - 1) break;
      if (c.id !== answer.id && !picked.some((p) => p.id === c.id)) picked.push(c);
    }
  }
  return shuffle([answer, ...picked]);
}

export { shuffle };

/** What counts as right for a question. */
export function answerIdOf(question: Question): string {
  return question.answerId ?? question.region.id;
}
