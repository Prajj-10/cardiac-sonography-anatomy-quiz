import type { Diagram, QuizMode, RegionGroup, RegionStats } from './types';
import { GROUP_LABELS } from './types';
import { diagramById } from './data';
import { topicUnits, windowOf, windows, type Hue } from './content';
import {
  buildMixed,
  buildQuiz,
  modesForDiagram,
  pickChoices,
  priority,
  shuffle,
  type AnyQuestion,
  type PickQuestion,
} from './quiz';
import { dueKeys, splitKey, statsFor, weakKeys } from './storage';

/** The practice tests. Each one is a source of questions; the question
 *  screen, results and progress tracking are shared, so adding a test means
 *  adding an entry here (and, for a new kind of answer, its screen). */

export interface SessionSpec {
  /** Shown on results and in the session history. */
  title: string;
  /** Builds the questions; `only` restricts to refs missed last time. */
  build: (stats: Record<string, RegionStats>, only?: string[]) => AnyQuestion[];
  /** Seconds, for a timed round. */
  timeLimit?: number;
  hideLegends?: boolean;
}

const echoViews = (): Diagram[] => windows.flatMap((w) => w.diagrams);

// ------------------------------------------------------------------ which view

const WHICH_VIEW = 'test:which-view';

function whichView(d: Diagram): PickQuestion {
  const w = windowOf(d.id);
  const same = w ? w.diagrams : [];
  const choices = pickChoices(d, [same, echoViews()]).map((c) => ({ id: c.id, label: c.name }));
  return {
    kind: 'pick',
    test: 'which-view',
    diagram: d,
    prompt: 'Which view is this?',
    stat: { diagramId: WHICH_VIEW, regionId: d.id },
    choices,
    answerId: d.id,
    explain: { name: d.name, note: d.subtitle },
    clue: w ? `It is taken from the ${w.title.toLowerCase()}.` : undefined,
  };
}

// ------------------------------------------------------------------ which window

const WHICH_WINDOW = 'test:which-window';

function whichWindow(d: Diagram): PickQuestion {
  const w = windowOf(d.id)!;
  return {
    kind: 'pick',
    test: 'which-window',
    diagram: d,
    prompt: 'Which acoustic window is this view taken from?',
    stat: { diagramId: WHICH_WINDOW, regionId: d.id },
    choices: windows.map((x) => ({ id: x.id, label: x.title })),
    answerId: w.id,
    explain: { name: `${d.name} · ${w.title}`, note: d.echo ? d.echo.position : w.blurb },
    clue: d.echo ? `Transducer marker: ${d.echo.marker}` : undefined,
  };
}

function orderByPriority(ids: string[], statDiagram: string, stats: Record<string, RegionStats>): string[] {
  const now = Date.now();
  return [...ids].sort(
    (a, b) => priority(statsFor(stats, statDiagram, a), now) - priority(statsFor(stats, statDiagram, b), now),
  );
}

function pickSession(
  statDiagram: string,
  make: (d: Diagram) => PickQuestion,
  length: number,
): SessionSpec['build'] {
  return (stats, only) => {
    const ids = echoViews().map((d) => d.id);
    if (only?.length) return ids.filter((id) => only.includes(`${statDiagram}/${id}`)).map((id) => make(diagramById(id)!));
    // The most overdue views first, shuffled so the order cannot be learnt;
    // a longer session (a timed round) then cycles through all of them again.
    const ordered = orderByPriority(ids, statDiagram, stats);
    const out = shuffle(ordered.slice(0, Math.min(length, ordered.length)));
    while (out.length < length) out.push(...shuffle(ordered));
    return out.slice(0, length).map((id) => make(diagramById(id)!));
  };
}

// ------------------------------------------------------------------ registry

export type TestKind = 'questions' | 'label-all' | 'match';

export interface PracticeTest {
  id: string;
  title: string;
  blurb: string;
  kind: TestKind;
  /** Icon name from lucide-react, or a custom icon. */
  icon: 'view' | 'window' | 'label' | 'match' | 'review' | 'timer';
  hue: Hue;
}

export const TESTS: PracticeTest[] = [
  {
    id: 'which-view',
    title: 'Which view is this?',
    blurb: 'An unlabelled echo view is shown. Choose its name.',
    kind: 'questions',
    icon: 'view',
    hue: 'indigo',
  },
  {
    id: 'which-window',
    title: 'Identify the window',
    blurb: 'An echo view is shown. Choose the acoustic window it is taken from.',
    kind: 'questions',
    icon: 'window',
    hue: 'teal',
  },
  {
    id: 'label-all',
    title: 'Label the view',
    blurb: 'Place every label on a view, in any order. Scored when all are placed.',
    kind: 'label-all',
    icon: 'label',
    hue: 'violet',
  },
  {
    id: 'match',
    title: 'Match abbreviations',
    blurb: 'Match each abbreviation to the structure it stands for.',
    kind: 'match',
    icon: 'match',
    hue: 'orchid',
  },
];

export const testById = (id: string) => TESTS.find((t) => t.id === id);

/** A session for a question-type test, optionally timed. */
export function testSession(id: string, length: number, timed: boolean): SessionSpec | undefined {
  const timeLimit = timed ? 90 : undefined;
  // A timed round asks until the clock runs out, so it needs enough questions.
  const n = timed ? 60 : length;
  if (id === 'which-view')
    return { title: 'Which view is this?', build: pickSession(WHICH_VIEW, whichView, n), timeLimit };
  if (id === 'which-window')
    return { title: 'Identify the window', build: pickSession(WHICH_WINDOW, whichWindow, n), timeLimit };
  return undefined;
}

/** A practice session on one diagram. */
export function viewSession(
  diagram: Diagram,
  opts: { groups: string[]; modes: QuizMode[]; length: number; timed?: boolean; hideLegends?: boolean },
): SessionSpec {
  return {
    title: diagram.name,
    hideLegends: opts.hideLegends,
    timeLimit: opts.timed ? 90 : undefined,
    build: (stats, only) =>
      buildQuiz({
        diagram,
        groups: opts.groups,
        modes: opts.modes,
        length: only?.length ? Math.max(only.length * 2, 6) : opts.timed ? 60 : opts.length,
        stats,
        only: only?.map((ref) => splitKey(ref).regionId),
      }),
  };
}

/** Questions on diagram regions named by `diagramId/regionId` keys. Keys
 *  that do not resolve (the 3D heart, the view tests) are skipped. */
function unitsFromKeys(keys: string[]) {
  return keys.flatMap((k) => {
    const { diagramId, regionId } = splitKey(k);
    const diagram = diagramById(diagramId);
    const region = diagram?.regions.find((r) => r.id === regionId);
    return diagram && region ? [{ diagram, region }] : [];
  });
}

const REVIEW_MODES: QuizMode[] = ['find', 'name'];

export function dueUnitCount(stats: Record<string, RegionStats>): number {
  return unitsFromKeys(dueKeys(stats, Date.now())).length;
}

export function weakUnits(stats: Record<string, RegionStats>) {
  return unitsFromKeys(weakKeys(stats, 5));
}

/** Everything due, most overdue first. */
export function reviewSession(length = 20): SessionSpec {
  return {
    title: 'Review',
    build: (stats, only) => {
      const keys = only?.length ? only : dueKeys(stats, Date.now());
      const units = unitsFromKeys(keys);
      return buildMixed(units, REVIEW_MODES, only?.length ? units.length : Math.min(length, Math.max(units.length, 1)), stats);
    },
  };
}

/** The structures missed most often. */
export function weakSession(): SessionSpec {
  return {
    title: 'Weak spots',
    build: (stats, only) => {
      const units = only?.length ? unitsFromKeys(only) : weakUnits(stats);
      return buildMixed(units, REVIEW_MODES, Math.max(units.length * 2, 6), stats);
    },
  };
}

/** Ten questions across everything already practised, or everything if
 *  nothing has been yet. */
export function quickSession(): SessionSpec {
  return {
    title: 'Quick practice',
    build: (stats, only) => {
      if (only?.length) return buildMixed(unitsFromKeys(only), REVIEW_MODES, only.length, stats);
      const all = echoViews();
      const practised = all.filter((d) => d.regions.some((r) => statsFor(stats, d.id, r.id).seen > 0));
      const from = practised.length >= 2 ? practised : all;
      const units = from.flatMap((diagram) => diagram.regions.map((region) => ({ diagram, region })));
      return buildMixed(units, REVIEW_MODES, 10, stats);
    },
  };
}

/** One topic across every view that shows it. */
export function topicSession(topic: RegionGroup, length = 15): SessionSpec {
  return {
    title: GROUP_LABELS[topic],
    build: (stats, only) => {
      const units = only?.length ? unitsFromKeys(only) : topicUnits(topic);
      return buildMixed(units, REVIEW_MODES, only?.length ? units.length : length, stats);
    },
  };
}

/** A whole window, every view in it. */
export function windowSession(windowId: string, length = 15): SessionSpec | undefined {
  const w = windows.find((x) => x.id === windowId);
  if (!w) return undefined;
  return {
    title: w.title,
    build: (stats, only) => {
      const units = only?.length
        ? unitsFromKeys(only)
        : w.diagrams.flatMap((diagram) => diagram.regions.map((region) => ({ diagram, region })));
      return buildMixed(units, REVIEW_MODES, only?.length ? units.length : length, stats);
    },
  };
}

export { modesForDiagram };
