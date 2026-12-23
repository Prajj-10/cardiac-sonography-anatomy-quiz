import type { Diagram, QuizMode, RegionGroup, RegionStats } from './types';
import { GROUP_LABELS } from './types';
import { diagramById } from './data';
import { learnPath, topicUnits, windowOf, windows, type Hue } from './content';
import { HEART_DIAGRAM_ID, unitName } from './data/heart3dQuiz';
import {
  askAbout,
  buildMixed,
  buildQuiz,
  modesForDiagram,
  pickChoices,
  priority,
  shuffle,
  type AnyQuestion,
  type PickQuestion,
  type Question,
} from './quiz';
import { dueKeys, splitKey, statsFor, weakKeys } from './storage';
import { SKILL_POOLS, skillItemName, skillPoolOf, skillStudyPath, SKILL_TEST_WHERE } from './skills';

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

export function whichView(d: Diagram): PickQuestion {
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

export function whichWindow(d: Diagram): PickQuestion {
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

function poolSession(
  statDiagram: string,
  ids: () => string[],
  make: (id: string) => AnyQuestion | undefined,
  length: number,
): SessionSpec['build'] {
  const all = (list: string[]) => list.flatMap((id) => make(id) ?? []);
  return (stats, only) => {
    const pool = ids();
    if (only?.length) return all(pool.filter((id) => only.includes(`${statDiagram}/${id}`)));
    // The most overdue first, shuffled so the order cannot be learnt; a
    // longer session (a timed round) then cycles through all of them again.
    const ordered = orderByPriority(pool, statDiagram, stats);
    const out = shuffle(ordered.slice(0, Math.min(length, ordered.length)));
    while (out.length < length) out.push(...shuffle(ordered));
    return all(out.slice(0, length));
  };
}

function pickSession(statDiagram: string, make: (d: Diagram) => PickQuestion, length: number): SessionSpec['build'] {
  return poolSession(statDiagram, () => echoViews().map((d) => d.id), (id) => make(diagramById(id)!), length);
}

// ------------------------------------------------------------------ registry

export type TestKind = 'questions' | 'label-all' | 'match';

export interface PracticeTest {
  id: string;
  title: string;
  blurb: string;
  kind: TestKind;
  /** Icon name from lucide-react, or a custom icon. */
  icon: 'view' | 'window' | 'label' | 'match' | 'review' | 'timer' | 'placement' | 'knobs' | 'values' | 'findings' | 'order';
  hue: Hue;
  /** Scanning skills are listed apart from the recognition tests. */
  skill?: boolean;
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
  {
    id: 'placement',
    title: 'Doppler and M-mode placement',
    blurb: 'Place the M-mode cursor, CW line or PW sample volume on the view, as you would on the scanner.',
    kind: 'questions',
    icon: 'placement',
    hue: 'indigo',
    skill: true,
  },
  {
    id: 'knobs',
    title: 'Image optimisation',
    blurb: 'A problem with the image or the Doppler trace. Choose the control that fixes it.',
    kind: 'questions',
    icon: 'knobs',
    hue: 'teal',
    skill: true,
  },
  {
    id: 'normal-values',
    title: 'Normal values',
    blurb: 'Normal ranges and cut-offs for the chambers, the right heart and diastolic function, from the ASE guidelines.',
    kind: 'questions',
    icon: 'values',
    hue: 'violet',
    skill: true,
  },
  {
    id: 'pathology',
    title: 'Abnormal findings',
    blurb: 'A standard view, sometimes with something wrong. Name the finding, or say it is normal.',
    kind: 'questions',
    icon: 'findings',
    hue: 'orchid',
    skill: true,
  },
  {
    id: 'protocol',
    title: 'Exam order',
    blurb: 'Which view comes next in a standard study, window by window.',
    kind: 'questions',
    icon: 'order',
    hue: 'slate',
    skill: true,
  },
];

/** How many different questions a test has, for its length options. */
export function testPoolSize(id: string): number {
  const pool = SKILL_POOLS[id];
  return pool ? pool.ids().length : echoViews().length;
}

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
  const pool = SKILL_POOLS[id];
  const test = testById(id);
  if (pool && test) return { title: test.title, build: poolSession(`test:${id}`, pool.ids, pool.make, n), timeLimit };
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

/** View, window and skill-test questions named by their progress keys. */
function picksFromKeys(keys: string[]): AnyQuestion[] {
  return keys.flatMap((k): AnyQuestion[] => {
    const { diagramId, regionId } = splitKey(k);
    const pool = skillPoolOf(diagramId);
    if (pool) {
      const q = pool.make(regionId);
      return q ? [q] : [];
    }
    const d = diagramById(regionId);
    if (!d) return [];
    if (diagramId === WHICH_VIEW) return [whichView(d)];
    if (diagramId === WHICH_WINDOW && windowOf(d.id)) return [whichWindow(d)];
    return [];
  });
}

/** Questions for a list of progress keys: structures (asked twice, as find
 *  and name) and view or window recognition, mixed together. */
function fromKeys(keys: string[], stats: Record<string, RegionStats>, repeat: boolean): AnyQuestion[] {
  const units = unitsFromKeys(keys);
  const structures = units.length ? buildMixed(units, REVIEW_MODES, repeat ? Math.max(units.length * 2, 6) : units.length, stats) : [];
  return shuffle([...structures, ...picksFromKeys(keys)]);
}

/** The structures and views missed most often (up to `limit`). */
export function weakSession(limit = 10): SessionSpec {
  return {
    title: 'Weak spots',
    build: (stats, only) => fromKeys(only?.length ? only : weakKeys(stats, limit), stats, !only?.length),
  };
}

/** Practice on a fixed set of progress keys, such as the questions missed in
 *  a mock exam. */
export function keysSession(title: string, keys: string[]): SessionSpec {
  return { title, build: (stats, only) => fromKeys(only?.length ? only : keys, stats, false) };
}

// ------------------------------------------------------------------ weak spots

export type WeakKind = 'structure' | 'console' | 'view' | 'window' | 'heart' | 'skill';

export interface WeakItem {
  key: string;
  stat: RegionStats;
  kind: WeakKind;
  name: string;
  /** Where it is asked: a view, a console, "Naming the view". */
  where: string;
  /** Where to study it. */
  studyPath: string;
}

/** Everything currently weak, worst first, with names fit to show. */
export function weakItems(stats: Record<string, RegionStats>): WeakItem[] {
  return weakKeys(stats, 500).flatMap((key): WeakItem[] => {
    const stat = stats[key];
    const { diagramId, regionId } = splitKey(key);
    if (diagramId === WHICH_VIEW || diagramId === WHICH_WINDOW) {
      const d = diagramById(regionId);
      if (!d) return [];
      const view = diagramId === WHICH_VIEW;
      return [{ key, stat, kind: view ? 'view' : 'window', name: d.name, where: view ? 'Naming the view' : 'Naming its window', studyPath: learnPath(d) }];
    }
    const pool = skillPoolOf(diagramId);
    if (pool) {
      const name = skillItemName(pool.test, regionId);
      if (!name) return [];
      return [{ key, stat, kind: 'skill', name, where: SKILL_TEST_WHERE[pool.test], studyPath: skillStudyPath(pool.test, regionId) }];
    }
    if (diagramId === HEART_DIAGRAM_ID) {
      const name = unitName(regionId);
      // A key the current heart no longer has (renamed or removed) is skipped.
      if (name === regionId) return [];
      return [{ key, stat, kind: 'heart', name, where: '3D heart', studyPath: '/learn/3d' }];
    }
    const d = diagramById(diagramId);
    const r = d?.regions.find((x) => x.id === regionId);
    if (!d || !r) return [];
    const machine = d.section === 'machine';
    return [
      {
        key,
        stat,
        kind: machine ? 'console' : 'structure',
        name: r.name,
        where: d.name,
        studyPath: `${machine ? `/scanning/study/${d.id}` : learnPath(d)}?s=${encodeURIComponent(r.id)}`,
      },
    ];
  });
}

// ------------------------------------------------------------------ mock exam

export type ExamType = 'structure' | 'view' | 'window';

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  structure: 'Structures',
  view: 'Views',
  window: 'Windows',
};

export interface ExamQuestion {
  q: Question | PickQuestion;
  type: ExamType;
  /** The echo window the view belongs to, for the score by window. */
  windowId: string;
  choices: { id: string; label: string }[];
  rightId: string;
}

/** Seconds allowed per question in a timed exam. */
export const EXAM_SECONDS_PER_QUESTION = 45;

/** A mock exam: multiple choice only, spread evenly over the windows.
 *  About 70% name an outlined structure, 15% name the view and 15% name the
 *  window. Drawn at random, not from progress, so it samples everything. */
export function buildExam(length: number): ExamQuestion[] {
  const nView = Math.round(length * 0.15);
  const nWindow = Math.round(length * 0.15);
  const nStructure = length - nView - nWindow;
  const out: ExamQuestion[] = [];

  // Structures, taking each window in turn and avoiding repeated names.
  const pools = windows.map((w) => shuffle(w.diagrams.flatMap((diagram) => diagram.regions.map((region) => ({ diagram, region, w })))));
  const usedNames = new Set<string>();
  for (let i = 0, misses = 0; out.length < nStructure && misses < 1000; i++) {
    const pool = pools[i % pools.length];
    const at = pool.findIndex((u) => !usedNames.has(u.region.name));
    const unit = at >= 0 ? pool.splice(at, 1)[0] : pool.shift();
    if (!unit) {
      misses++;
      continue;
    }
    usedNames.add(unit.region.name);
    const q = askAbout(unit.diagram, unit.region, 'name');
    out.push({
      q,
      type: 'structure',
      windowId: unit.w.id,
      choices: (q.choices ?? []).map((r) => ({ id: r.id, label: r.name })),
      rightId: unit.region.id,
    });
  }

  const views = echoViews();
  for (const d of shuffle(views).slice(0, nView)) {
    const q = whichView(d);
    out.push({ q, type: 'view', windowId: windowOf(d.id)!.id, choices: q.choices, rightId: q.answerId });
  }
  for (const d of shuffle(views).slice(0, nWindow)) {
    const q = whichWindow(d);
    out.push({ q, type: 'window', windowId: windowOf(d.id)!.id, choices: q.choices, rightId: q.answerId });
  }
  return shuffle(out);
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
