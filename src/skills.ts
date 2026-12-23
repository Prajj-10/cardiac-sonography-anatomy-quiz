import type { Diagram } from './types';
import { diagramById } from './data';
import { learnPath } from './content';
import { PLACEMENT_TASKS, placementById, TOOL_LABELS } from './data/doppler';
import { FIXES, KNOB_SCENARIOS } from './data/knobs';
import { NORMAL_VALUES, SOURCE_NAMES } from './data/normals';
import { FINDINGS, NORMAL_FOR_FINDINGS } from './data/echo/pathology';
import { PROTOCOL_STEPS } from './data/protocol';
import { shuffle, type AnyQuestion, type PickQuestion, type PlaceQuestion } from './quiz';

/** The scanning-skill tests: placing the cursor, fixing the image, normal
 *  values, abnormal findings and the order of the study. Each is a pool of
 *  items; a session draws from it like the view tests do. */

export interface SkillPool {
  /** The test id, and `test:<id>` is its progress key. */
  test: string;
  ids: () => string[];
  make: (id: string) => AnyQuestion | undefined;
}

const view = (id: string): Diagram => {
  const d = diagramById(id);
  if (!d) throw new Error(`No view ${id}`);
  return d;
};

const stat = (test: string, id: string) => ({ diagramId: `test:${test}`, regionId: id });

// ------------------------------------------------------------------ placement

function placement(id: string): PlaceQuestion | undefined {
  const task = placementById(id);
  if (!task) return undefined;
  return { kind: 'place', test: 'placement', diagram: view(task.viewId), task, stat: stat('placement', id) };
}

// ------------------------------------------------------------------ image optimisation

function knob(id: string): PickQuestion | undefined {
  const s = KNOB_SCENARIOS.find((k) => k.id === id);
  if (!s) return undefined;
  return {
    kind: 'pick',
    test: 'knobs',
    diagram: view(s.viewId),
    prompt: `${s.problem} What fixes it?`,
    stat: stat('knobs', id),
    choices: shuffle([s.answer, ...s.distractors]).map((f) => ({ id: f, label: FIXES[f] })),
    answerId: s.answer,
    explain: { name: FIXES[s.answer], note: s.note },
    effect: s.effect,
  };
}

// ------------------------------------------------------------------ normal values

function normal(id: string): PickQuestion | undefined {
  const v = NORMAL_VALUES.find((n) => n.id === id);
  if (!v) return undefined;
  const choices = v.choices.map((label, i) => ({ id: String(i), label }));
  return {
    kind: 'pick',
    test: 'normal-values',
    diagram: view(v.viewId),
    prompt: v.question,
    stat: stat('normal-values', id),
    // Graded answers ("mildly", "moderately") read best in their own order.
    choices: /abnormal|enlarged/i.test(v.choices[0]) ? orderGrades(choices) : shuffle(choices),
    answerId: '0',
    explain: { name: v.choices[0], note: `${v.note} Source: ${SOURCE_NAMES[v.source]}.` },
  };
}

const GRADE_ORDER = ['normal', 'mild', 'moderate', 'severe'];
function orderGrades<T extends { label: string }>(choices: T[]): T[] {
  const rank = (l: string) => GRADE_ORDER.findIndex((g) => l.toLowerCase().startsWith(g));
  return [...choices].sort((a, b) => rank(a.label) - rank(b.label));
}

// ------------------------------------------------------------------ abnormal findings

const NO_ABNORMALITY = 'normal';

function finding(id: string): PickQuestion | undefined {
  // Normal views are asked too, as "no abnormality", so the answer is not
  // always that something is wrong.
  const normalId = id.startsWith('normal:') ? id.slice(7) : undefined;
  const f = normalId ? undefined : FINDINGS.find((x) => x.id === id);
  if (!normalId && !f) return undefined;
  const diagram = normalId ? view(normalId) : f!.diagram;
  const answerId = f ? f.id : NO_ABNORMALITY;
  const near = f ? f.confusableWith : FINDINGS.filter((x) => x.normalId === normalId).map((x) => x.id);
  const others = shuffle(FINDINGS.map((x) => x.id).filter((x) => x !== answerId && !near.includes(x)));
  const ids = [answerId, ...near.filter((x) => x !== answerId)];
  if (!ids.includes(NO_ABNORMALITY)) ids.push(NO_ABNORMALITY);
  for (const o of others) if (ids.length < 4) ids.push(o);
  const label = (x: string) => (x === NO_ABNORMALITY ? 'No abnormality' : FINDINGS.find((y) => y.id === x)!.name);
  return {
    kind: 'pick',
    test: 'pathology',
    diagram,
    prompt: `${viewName(diagram)}: what is abnormal, if anything?`,
    stat: stat('pathology', id),
    choices: shuffle(ids.slice(0, 4)).map((x) => ({ id: x, label: label(x) })),
    answerId,
    explain: f
      ? { name: f.name, note: f.note }
      : { name: 'No abnormality', note: `This is a normal ${diagram.name}. ${diagram.orientation}` },
    clue: f ? `Compare it with a normal ${view(f.normalId).name}.` : undefined,
  };
}

/** The name of the standard view a question is shown on. */
function viewName(d: Diagram): string {
  if (d.section !== 'finding') return d.name;
  const f = FINDINGS.find((x) => x.diagram.id === d.id);
  return f ? view(f.normalId).name : d.name;
}

// ------------------------------------------------------------------ exam order

function protocolNext(id: string): PickQuestion | undefined {
  const i = PROTOCOL_STEPS.findIndex((s) => s.viewId === id);
  if (i < 0 || i === PROTOCOL_STEPS.length - 1) return undefined;
  const next = PROTOCOL_STEPS[i + 1];
  // The near misses: the steps just before and after, and one further on.
  const near = [i - 1, i + 2, i + 3, i - 2, i + 4, i - 3]
    .map((k) => PROTOCOL_STEPS[k])
    .filter((s) => s && s.viewId !== next.viewId)
    .map((s) => s.viewId);
  const ids = [next.viewId, ...near.slice(0, 3)];
  return {
    kind: 'pick',
    test: 'protocol',
    diagram: view(id),
    prompt: `In a standard study, which view comes after the ${view(id).name}?`,
    stat: stat('protocol', id),
    choices: shuffle(ids).map((v) => ({ id: v, label: view(v).name })),
    answerId: next.viewId,
    explain: {
      name: view(next.viewId).name,
      note: `${next.why} This is the ASE 2019 order; labs adapt it, so follow your own protocol where it differs.`,
    },
  };
}

// ------------------------------------------------------------------ the pools

export const SKILL_POOLS: Record<string, SkillPool> = {
  placement: { test: 'placement', ids: () => PLACEMENT_TASKS.map((t) => t.id), make: placement },
  knobs: { test: 'knobs', ids: () => KNOB_SCENARIOS.map((k) => k.id), make: knob },
  'normal-values': { test: 'normal-values', ids: () => NORMAL_VALUES.map((n) => n.id), make: normal },
  pathology: {
    test: 'pathology',
    ids: () => [...FINDINGS.map((f) => f.id), ...NORMAL_FOR_FINDINGS.map((n) => `normal:${n}`)],
    make: finding,
  },
  protocol: { test: 'protocol', ids: () => PROTOCOL_STEPS.slice(0, -1).map((s) => s.viewId), make: protocolNext },
};

/** The pool a progress key belongs to, if it is a skill-test key. */
export function skillPoolOf(diagramId: string): SkillPool | undefined {
  return diagramId.startsWith('test:') ? SKILL_POOLS[diagramId.slice(5)] : undefined;
}

/** A short name for a skill-test item, for weak spots and results. */
export function skillItemName(test: string, id: string): string | undefined {
  if (test === 'placement') {
    const t = placementById(id);
    return t && `${TOOL_LABELS[t.tool]}: ${t.name}`;
  }
  if (test === 'knobs') return KNOB_SCENARIOS.find((k) => k.id === id)?.problem;
  if (test === 'normal-values') return NORMAL_VALUES.find((n) => n.id === id)?.question;
  if (test === 'pathology') {
    if (id.startsWith('normal:')) return `Normal ${diagramById(id.slice(7))?.name ?? ''}`.trim();
    return FINDINGS.find((f) => f.id === id)?.name;
  }
  if (test === 'protocol') return `The view after the ${diagramById(id)?.name ?? id}`;
  return undefined;
}

/** Where to read up on a skill-test item: the view it is asked on, the
 *  finding itself, or the exam order. */
export function skillStudyPath(test: string, id: string): string {
  if (test === 'protocol') return '/learn/order';
  const q = SKILL_POOLS[test]?.make(id);
  return q ? learnPath(q.diagram) : '/learn';
}

export const SKILL_TEST_WHERE: Record<string, string> = {
  placement: 'Doppler and M-mode placement',
  knobs: 'Image optimisation',
  'normal-values': 'Normal values',
  pathology: 'Abnormal findings',
  protocol: 'Exam order',
};
