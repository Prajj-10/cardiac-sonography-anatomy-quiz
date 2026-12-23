import type { Diagram } from './types';
import { GROUP_LABELS } from './types';
import {
  consoles,
  learnPath,
  machineHue,
  plates,
  structuresIn,
  TOPICS,
  topicLabel,
  windows,
  type Hue,
} from './content';
import type { CustomIconName } from './icons';
import { workflows } from './data/workflows';
import { HEART_GROUP_LABELS, HEART_PARTS } from './data/heart3d';
import { TESTS } from './practice';
import { FINDINGS } from './data/echo/pathology';

/** Extra words the scanning-skill tests are found by. */
const TEST_KEYS: Record<string, string> = {
  placement: 'doppler m-mode mmode cursor sample volume pw cw tissue tdi tapse placement',
  knobs: 'knobology gain tgc depth focus sector harmonics aliasing scale baseline optimise optimize image quality',
  'normal-values': 'normal values ranges measurements ejection fraction lvef lavi tapse ivc e/e cut-off ase',
  pathology: 'abnormal findings pathology effusion dilated hypertrophy thrombus',
  protocol: 'exam order protocol sequence next view',
};

/** Search across everything the app teaches: structures, views, windows,
 *  topics, console controls, procedures, the 3D heart's parts, and the pages
 *  and settings themselves. The index is built once, on first use, from the
 *  same data the pages are built from, so new content is searchable by being
 *  added to its data file. */

export type SearchKind = 'structure' | 'view' | 'window' | 'topic' | 'control' | 'console' | 'procedure' | 'heart' | 'page' | 'setting';

export const KIND_LABELS: Record<SearchKind, string> = {
  structure: 'Structure',
  view: 'View',
  window: 'Window',
  topic: 'Topic',
  control: 'Control',
  console: 'Console',
  procedure: 'Procedure',
  heart: '3D heart',
  page: 'Page',
  setting: 'Setting',
};

/** Ties are broken in this order: anatomy before machines before pages. */
const KIND_ORDER: SearchKind[] = ['structure', 'view', 'window', 'topic', 'heart', 'control', 'console', 'procedure', 'page', 'setting'];

export interface SearchEntry {
  /** Stable, for the recent list. */
  id: string;
  kind: SearchKind;
  title: string;
  /** One line under the title. */
  sub: string;
  /** Where it opens. A `#id` part scrolls to that element. */
  to: string;
  hue?: Hue;
  icon?: CustomIconName;
}

interface Indexed extends SearchEntry {
  titleNorm: string;
  titleWords: string[];
  /** Abbreviations and short names: PLAX, LV, A4C. */
  aliasWords: string[];
  aliasNorms: string[];
  /** Group, window, machine and other words it is filed under. */
  keyWords: string[];
  /** The note: matched last, so a word in passing ranks low. */
  bodyWords: Set<string>;
  order: number;
}

// ------------------------------------------------------------------ text

const NUMBER_WORDS: Record<string, string> = { '2': 'two', '3': 'three', '4': 'four', '5': 'five' };
const WORD_NUMBERS: Record<string, string> = Object.fromEntries(Object.entries(NUMBER_WORDS).map(([n, w]) => [w, n]));

/** Lower case, no accents, punctuation as spaces. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Words of a text, with "four" and "4" each standing for the other. */
function words(text: string): string[] {
  const out: string[] = [];
  for (const w of normalise(text).split(' ')) {
    if (!w) continue;
    out.push(w);
    const alt = NUMBER_WORDS[w] ?? WORD_NUMBERS[w];
    if (alt) out.push(alt);
  }
  return out;
}

/** Edit distance with transpositions, given up once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** A typo of the start of `word`: "tricuspd" for tricuspid, "aotric" for aortic. */
function nearly(token: string, word: string): boolean {
  const max = token.length >= 7 ? 2 : 1;
  for (const len of [token.length - 1, token.length, token.length + 1]) {
    if (len < 3 || len > word.length) continue;
    if (distance(token, word.slice(0, len), max) <= max) return true;
  }
  return false;
}

// ------------------------------------------------------------------ index

interface Source extends SearchEntry {
  aliases?: (string | undefined)[];
  keys?: (string | undefined)[];
  body?: string;
  /** Loses ties to its own kind: structures only on an illustrated plate. */
  demote?: boolean;
}

function indexed(s: Source): Indexed {
  const aliases = (s.aliases ?? []).filter((a): a is string => !!a);
  return {
    id: s.id,
    kind: s.kind,
    title: s.title,
    sub: s.sub,
    to: s.to,
    hue: s.hue,
    icon: s.icon,
    titleNorm: normalise(s.title),
    titleWords: words(s.title),
    aliasWords: aliases.flatMap(words),
    aliasNorms: aliases.map(normalise),
    keyWords: (s.keys ?? []).filter((k): k is string => !!k).flatMap(words),
    bodyWords: new Set(words(s.body ?? '')),
    order: KIND_ORDER.indexOf(s.kind) + (s.demote ? 0.5 : 0),
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Short view names, listed after a structure: "PLAX, A4C and 3 more". */
function viewList(ds: Diagram[]): string {
  const names = [...new Set(ds.map((d) => d.name))];
  if (names.length <= 3) return names.join(', ');
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

function build(): Indexed[] {
  const out: Source[] = [];

  // Structures: each once, however many views show it. It opens on an echo
  // view where it is outlined, falling back to a plate.
  for (const topic of TOPICS) {
    for (const s of structuresIn(topic.id)) {
      // An echo view named after it (IVC → Subcostal IVC), then any echo view.
      const named = (x: (typeof s.seenIn)[number]) =>
        [s.abbr, s.name].some((n) => n && normalise(`${x.diagram.name} ${x.diagram.subtitle}`).includes(normalise(n)));
      const home =
        s.seenIn.find((x) => x.diagram.echo && named(x)) ?? s.seenIn.find((x) => x.diagram.echo) ?? s.seenIn[0];
      const ds = s.seenIn.map((x) => x.diagram);
      out.push({
        id: `structure:${s.key}`,
        kind: 'structure',
        title: s.name,
        sub: `${topicLabel(topic.id)} · ${viewList(ds)}`,
        to: `${learnPath(home.diagram)}?s=${encodeURIComponent(home.region.id)}`,
        hue: topic.hue,
        icon: topic.icon,
        aliases: [s.abbr],
        keys: [topicLabel(topic.id)],
        body: s.note,
        demote: !home.diagram.echo,
      });
    }
  }

  // Echo views and plates.
  for (const w of windows) {
    for (const d of w.diagrams) {
      // "Parasternal long axis — the opening view…" gives its own title;
      // otherwise the short name is the title and the line says what it is.
      const [full, rest] = d.subtitle.split(' — ');
      out.push({
        id: `view:${d.id}`,
        kind: 'view',
        title: rest ? full : d.name,
        sub: rest ? `${d.name} · ${w.title}` : `${w.short} · ${d.subtitle}`,
        to: learnPath(d),
        hue: w.hue,
        icon: w.icon,
        aliases: [d.name],
        keys: [w.title, 'view', rest ? '' : d.subtitle],
        body: d.orientation,
      });
    }
  }
  for (const d of plates) {
    out.push({
      id: `view:${d.id}`,
      kind: 'view',
      title: d.name,
      sub: `Illustrated plate · ${d.subtitle}`,
      to: learnPath(d),
      icon: 'heart',
      keys: ['illustrated plate illustration drawing', d.subtitle],
      body: d.orientation,
    });
  }

  // Abnormal findings, each a view of its own.
  for (const f of FINDINGS) {
    out.push({
      id: `view:${f.diagram.id}`,
      kind: 'view',
      title: f.name,
      sub: `Abnormal finding · ${f.diagram.subtitle}`,
      to: learnPath(f.diagram),
      icon: 'heart',
      keys: ['abnormal finding pathology disease', f.diagram.subtitle],
      body: f.note,
    });
  }

  for (const w of windows) {
    out.push({
      id: `window:${w.id}`,
      kind: 'window',
      title: w.title,
      sub: `${plural(w.diagrams.length, 'view')} · ${w.blurb}`,
      to: `/learn/window/${w.id}`,
      hue: w.hue,
      icon: w.icon,
      keys: ['acoustic window'],
    });
  }

  for (const t of TOPICS) {
    const n = structuresIn(t.id).length;
    out.push({
      id: `topic:${t.id}`,
      kind: 'topic',
      title: topicLabel(t.id),
      sub: `Topic · ${plural(n, 'structure')} across every view`,
      to: `/learn/topic/${t.id}`,
      hue: t.hue,
      icon: t.icon,
      keys: ['topic'],
    });
  }

  // The 3D heart: each part opens selected.
  for (const [id, part] of Object.entries(HEART_PARTS)) {
    out.push({
      id: `heart:${id}`,
      kind: 'heart',
      title: part.name,
      sub: HEART_GROUP_LABELS[part.group],
      to: `/learn/3d?part=${encodeURIComponent(id)}`,
      icon: 'heart',
      aliases: [part.abbr],
      keys: ['3d heart model', HEART_GROUP_LABELS[part.group]],
      body: part.note,
    });
  }

  // Consoles and their controls.
  for (const group of consoles()) {
    for (const d of group.diagrams) {
      const short = d.name.replace(`${group.machine} · `, '');
      out.push({
        id: `console:${d.id}`,
        kind: 'console',
        title: d.name,
        sub: d.subtitle,
        to: `/scanning/study/${d.id}`,
        hue: group.hue,
        keys: [group.machine, 'console machine'],
      });
      for (const r of d.regions) {
        out.push({
          id: `control:${d.id}/${r.id}`,
          kind: 'control',
          title: r.name,
          sub: `${group.machine} · ${short}${r.does ? ` · ${r.does}` : ''}`,
          to: `/scanning/study/${d.id}?s=${encodeURIComponent(r.id)}`,
          hue: group.hue,
          aliases: [r.abbr],
          keys: [group.machine, short, GROUP_LABELS[r.group]],
          body: [r.does, r.task, r.note].filter(Boolean).join(' '),
        });
      }
    }
  }

  for (const w of workflows) {
    out.push({
      id: `procedure:${w.id}`,
      kind: 'procedure',
      title: w.name,
      sub: `${plural(w.steps.length, 'step')} · ${w.subtitle}`,
      to: `/scanning/procedure/${w.id}`,
      hue: machineHue(w.machine),
      keys: [w.machine, w.subtitle, 'procedure workflow steps'],
      body: w.intro,
    });
  }

  // Pages, tests and settings.
  const page = (id: string, title: string, sub: string, to: string, keys: string, kind: SearchKind = 'page') =>
    out.push({ id: `${kind}:${id}`, kind, title, sub, to, keys: [keys] });
  page('today', 'Today', 'Due for review, quick practice, what to do next', '/', 'home start review due');
  page('learn', 'Learn', 'Study by window, topic, plate, scan or 3D heart', '/learn', 'study browse');
  page('practice', 'Practice', 'Practise by view or topic, tests and exams', '/practice', 'quiz questions');
  page('scanning', 'Scanning', 'Consoles, controls and procedures', '/scanning', 'machine console knobology');
  page('progress', 'Progress', 'Mastery, session history and settings', '/progress', 'statistics stats history mastery score');
  page('exam', 'Mock exam', '20 to 60 timed questions, marked at the end', '/practice/exam', 'test timed assessment mock exam');
  page('weak', 'Weak spots', 'What you miss most often, worst first', '/practice/weak', 'mistakes missed wrong errors struggle weak');
  page('topics', 'Topics', 'Each structure once, with every view it appears in', '/learn/topics', 'anatomy groups');
  page('plates', 'Illustrated plates', 'Labelled illustrations of the heart', '/learn/plates', 'drawings illustrations');
  page('scans', 'Real scans', 'Real echocardiograms with expert outlines', '/learn/scans', 'camus dataset patient images echocardiogram');
  page('findings', 'Abnormal findings', 'Common findings drawn beside the normal views', '/learn/findings', 'pathology disease abnormal effusion dilated hypertrophy thrombus');
  page('order', 'Standard exam order', 'The views of a full study, in order', '/learn/order', 'protocol sequence order steps ase guideline comprehensive');
  page('heart3d', '3D heart', 'Rotate, cut and explore a model of the heart', '/learn/3d', 'model three dimensional anatomy');
  page('heart3d-quiz', '3D heart quiz', 'Find and name parts, planes and coronary territories', '/learn/3d/quiz', 'model test blood flow territories');
  for (const t of TESTS) {
    if (t.kind === 'label-all') continue;
    page(`test-${t.id}`, t.title, `Test · ${t.blurb}`, `/practice/test/${t.id}`, `test ${TEST_KEYS[t.id] ?? ''}`);
  }
  const setting = (id: string, title: string, sub: string, keys: string) =>
    page(id, title, sub, `/progress#settings-${id.split('-')[0]}`, `settings ${keys}`, 'setting');
  setting('theme', 'Theme', 'Scan room (dark), study (light) or follow the system', 'dark light mode appearance colour color');
  setting('app-install', 'Install the app', 'Add it to your home screen, dock or Start menu', 'install home screen pwa download');
  setting('app-update', 'Check for updates', 'See which version you have', 'version update new');
  setting('app-offline', 'Offline use', 'Save everything to use with no connection', 'offline download save cache internet');
  setting('feedback', 'Report a problem', 'Send a note about something wrong', 'feedback bug report problem error contact');
  setting('progress-backup', 'Back up progress', 'Save your progress to a file', 'backup export save file transfer move device');
  setting('progress-restore', 'Restore from a backup', 'Bring progress over from another device', 'restore import load file transfer device');
  setting('reset', 'Reset all progress', 'Clear every score and session on this device', 'reset clear delete erase');

  return out.map(indexed);
}

let cache: Indexed[] | null = null;
const index = () => (cache ??= build());

export const entryById = (id: string): SearchEntry | undefined => index().find((e) => e.id === id);

// ------------------------------------------------------------------ query

function tokenScore(t: string, e: Indexed, fuzzy: boolean): number {
  let best = 0;
  for (const w of e.titleWords) {
    if (w === t) return 10;
    if (w.startsWith(t)) best = Math.max(best, 8);
    else if (t.length >= 3 && w.includes(t)) best = Math.max(best, 4);
  }
  for (const w of e.aliasWords) {
    if (w === t) best = Math.max(best, 9);
    else if (w.startsWith(t)) best = Math.max(best, 6);
  }
  if (best >= 6) return best;
  for (const w of e.keyWords) {
    if (w === t) best = Math.max(best, 5);
    else if (w.startsWith(t)) best = Math.max(best, 4);
    else if (t.length >= 4 && w.includes(t)) best = Math.max(best, 2);
  }
  if (best) return best;
  if (t.length >= 3 && (e.bodyWords.has(t) || (t.length >= 4 && [...e.bodyWords].some((w) => w.startsWith(t))))) return 1;
  if (fuzzy && t.length >= 4 && e.titleWords.some((w) => nearly(t, w))) return 3;
  return 0;
}

export interface SearchResult extends SearchEntry {
  score: number;
}

/** Every token of the query has to match somewhere; the best places to match
 *  are the title and the abbreviation. */
export function search(query: string, limit = 40): SearchResult[] {
  const q = normalise(query);
  if (!q) return [];
  const exact = rank(q, false);
  // Typos are only tried when the exact search finds little, so "plax"
  // doesn't bring in "plates".
  return (exact.length >= 5 ? exact : rank(q, true)).slice(0, limit);
}

function rank(q: string, fuzzy: boolean): SearchResult[] {
  const tokens = q.split(' ');
  const scored: (SearchResult & { order: number })[] = [];
  for (const e of index()) {
    let score = 0;
    for (const t of tokens) {
      const s = tokenScore(t, e, fuzzy);
      if (!s) {
        score = 0;
        break;
      }
      score += s;
    }
    if (!score) continue;
    if (e.titleNorm === q) score += 30;
    else if (e.aliasNorms.includes(q)) score += 25;
    else if (e.titleNorm.startsWith(q)) score += 10;
    const { id, kind, title, sub, to, hue, icon, order } = e;
    scored.push({ id, kind, title, sub, to, hue, icon, score, order });
  }
  scored.sort((a, b) => b.score - a.score || a.order - b.order || a.title.length - b.title.length || a.title.localeCompare(b.title));
  return scored.map(({ order: _order, ...r }) => r);
}

/** The title split into plain and matched runs, for marking the match. */
export function highlight(title: string, query: string): { text: string; hit: boolean }[] {
  const lower = title.toLowerCase();
  const hit = new Array<boolean>(title.length).fill(false);
  for (const t of normalise(query).split(' ')) {
    if (!t) continue;
    let from = 0;
    for (;;) {
      const i = lower.indexOf(t, from);
      if (i < 0) break;
      const atStart = i === 0 || !/[a-z0-9]/.test(lower[i - 1]);
      if (atStart || t.length >= 3) for (let k = i; k < i + t.length; k++) hit[k] = true;
      from = i + 1;
    }
  }
  const runs: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < title.length; i++) {
    const last = runs[runs.length - 1];
    if (last && last.hit === hit[i]) last.text += title[i];
    else runs.push({ text: title[i], hit: hit[i] });
  }
  return runs;
}

// ------------------------------------------------------------------ recent

const RECENT = 'cardiac-anatomy-quiz.search-recent';

export function recentEntries(): SearchEntry[] {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT) ?? '[]');
    if (!Array.isArray(ids)) return [];
    return ids.map((id) => (typeof id === 'string' ? entryById(id) : undefined)).filter((e): e is SearchEntry => !!e);
  } catch {
    return [];
  }
}

export function rememberEntry(id: string) {
  try {
    const ids = recentEntries().map((e) => e.id).filter((x) => x !== id);
    localStorage.setItem(RECENT, JSON.stringify([id, ...ids].slice(0, 6)));
  } catch {
    // Only the recent list is lost.
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(RECENT);
  } catch {
    // Nothing to clear.
  }
}
