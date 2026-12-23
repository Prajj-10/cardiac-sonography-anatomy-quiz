import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  ClipboardCheck,
  Crosshair,
  Eye,
  Link2,
  ListOrdered,
  PenLine,
  Play,
  Ruler,
  ScanSearch,
  Shuffle,
  SlidersHorizontal,
  Timer,
  TrendingDown,
} from 'lucide-react';
import type { AppContext } from '../App';
import type { QuizMode, RegionGroup } from '../types';
import { GROUP_LABELS } from '../types';
import { diagramById } from '../data';
import { linkTo } from '../router';
import { statsFor } from '../storage';
import { hueStyle, learnPath, structuresIn, TOPICS, topicLabel, windowOf, windows } from '../content';
import { MODE_INFO, modesForDiagram } from '../quiz';
import {
  dueUnitCount,
  quickSession,
  reviewSession,
  testById,
  testPoolSize,
  testSession,
  TESTS,
  topicSession,
  weakItems,
  viewSession,
  type PracticeTest,
} from '../practice';
import { CustomIcon } from '../icons';
import { LinkCard, PageHeader, Section } from '../components/Shell';
import { Ring } from '../components/session';
import { DiagramView } from '../components/DiagramView';
import { EchoCard } from '../components/EchoCard';
import { diagramMastery } from './shared';
import { NotFound } from './NotFound';

const TEST_ICONS: Record<PracticeTest['icon'], React.ReactNode> = {
  view: <Eye aria-hidden="true" />,
  window: <CustomIcon name="window-apical" size={32} />,
  label: <PenLine aria-hidden="true" />,
  match: <Link2 aria-hidden="true" />,
  review: <CalendarCheck aria-hidden="true" />,
  timer: <Timer aria-hidden="true" />,
  placement: <Crosshair aria-hidden="true" />,
  knobs: <SlidersHorizontal aria-hidden="true" />,
  values: <Ruler aria-hidden="true" />,
  findings: <ScanSearch aria-hidden="true" />,
  order: <ListOrdered aria-hidden="true" />,
};

export function PracticeHome({ ctx }: { ctx: AppContext }) {
  const { stats } = ctx;
  const due = useMemo(() => dueUnitCount(stats), [stats]);
  const weak = useMemo(() => weakItems(stats).length, [stats]);
  return (
    <div className="page">
      <PageHeader title="Practice" lede="Choose what to practise. Every answer updates your progress and review schedule." />

      <div className="grid two">
        <button className="card action" disabled={due === 0} onClick={() => ctx.start(reviewSession(), 'Back to Practice')}>
          <CalendarCheck aria-hidden="true" className="action-icon" />
          <div>
            <div className="eyebrow">Review</div>
            <h2 className="cardtitle">{due === 0 ? 'Nothing due for review' : `${due} due for review`}</h2>
            <p className="cardmeta">Structures you have answered come back on a schedule.</p>
          </div>
          {due > 0 && <ArrowRight aria-hidden="true" className="faint" />}
        </button>
        <button className="card action" onClick={() => ctx.start(quickSession(), 'Back to Practice')}>
          <Shuffle aria-hidden="true" className="action-icon" />
          <div>
            <div className="eyebrow">Quick practice</div>
            <h2 className="cardtitle">10 mixed questions</h2>
            <p className="cardmeta">Find and name structures across several views.</p>
          </div>
          <ArrowRight aria-hidden="true" className="faint" />
        </button>
        <a className="card action" style={hueStyle('orchid')} {...linkTo('/practice/weak')}>
          <TrendingDown aria-hidden="true" className="action-icon" />
          <div>
            <div className="eyebrow">Weak spots</div>
            <h2 className="cardtitle">{weak === 0 ? 'No weak spots yet' : `${weak} to work on`}</h2>
            <p className="cardmeta">What you miss most often, worst first, with a link to study each one.</p>
          </div>
          <ArrowRight aria-hidden="true" className="faint" />
        </a>
        <a className="card action" style={hueStyle('indigo')} {...linkTo('/practice/exam')}>
          <ClipboardCheck aria-hidden="true" className="action-icon" />
          <div>
            <div className="eyebrow">Mock exam</div>
            <h2 className="cardtitle">20, 40 or 60 questions</h2>
            <p className="cardmeta">Timed, no marking until you submit, then a score by window.</p>
          </div>
          <ArrowRight aria-hidden="true" className="faint" />
        </a>
      </div>

      <Section title="Tests">
        <div className="grid two">
          {TESTS.filter((t) => !t.skill).map((t) => (
            <LinkCard
              key={t.id}
              to={t.kind === 'label-all' ? '/learn/window/parasternal' : `/practice/test/${t.id}`}
              thumb={TEST_ICONS[t.icon]}
              hue={t.hue}
              title={t.title}
              meta={t.kind === 'label-all' ? `${t.blurb} Open any view and choose Label the view.` : t.blurb}
            />
          ))}
          <LinkCard
            to="/learn/3d"
            thumb={<img src="/models/heart-thumb.webp" alt="" loading="lazy" />}
            title="3D heart"
            meta="Find and name structures, identify echo planes and coronary territories, and trace the blood flow."
          />
        </div>
      </Section>

      <Section title="Scanning skills">
        <div className="grid two">
          {TESTS.filter((t) => t.skill).map((t) => (
            <LinkCard key={t.id} to={`/practice/test/${t.id}`} thumb={TEST_ICONS[t.icon]} hue={t.hue} title={t.title} meta={t.blurb} />
          ))}
        </div>
      </Section>

      <Section title="By view">
        {windows.map((w) => (
          <div key={w.id} className="viewgroup" style={hueStyle(w.hue)}>
            <h3 className="eyebrow">
              <span className="idwell sm" aria-hidden="true">
                <CustomIcon name={w.icon} size={16} />
              </span>
              {w.title}
            </h3>
            <ul className="list card">
              {w.diagrams.map((d) => {
                const value = diagramMastery(stats, d);
                const seen = d.regions.some((r) => statsFor(stats, d.id, r.id).seen > 0);
                return (
                  <li key={d.id}>
                    <a className="listrow link" {...linkTo(`/practice/view/${d.id}`)}>
                      <span>
                        <span className="rowtitle">{d.name}</span>
                        <span className="faint small"> · {d.regions.length} structures</span>
                      </span>
                      {seen ? <Ring value={value} size={36} /> : <span className="faint small">Not started</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </Section>

      <Section title="By topic">
        <div className="grid three">
          {TOPICS.map((t) => (
            <LinkCard
              key={t.id}
              onClick={() => ctx.start(topicSession(t.id as RegionGroup), 'Back to Practice')}
              thumb={<CustomIcon name={t.icon} size={40} />}
              hue={t.hue}
              title={topicLabel(t.id)}
              meta={`${structuresIn(t.id).length} structures across all views`}
              aside={<Play aria-hidden="true" className="faint" />}
            />
          ))}
        </div>
      </Section>
    </div>
  );
}

/** Set up a session on one diagram: which structures, which question types,
 *  how many, and whether it is timed. Also used for the consoles. */
export function ViewSetup({ ctx, id }: { ctx: AppContext; id: string }) {
  const diagram = diagramById(id);
  const available = useMemo(() => {
    const seen: RegionGroup[] = [];
    for (const r of diagram?.regions ?? []) if (!seen.includes(r.group)) seen.push(r.group);
    return seen;
  }, [diagram]);
  const offered = useMemo(() => (diagram ? modesForDiagram(diagram) : []), [diagram]);
  const [groups, setGroups] = useState<RegionGroup[]>(available);
  const [modes, setModes] = useState<QuizMode[]>(offered);
  const [length, setLength] = useState(12);
  const [timed, setTimed] = useState(false);
  const [hideLegends, setHideLegends] = useState(true);

  if (!diagram) return <NotFound />;
  const isConsole = diagram.section === 'machine';
  // A console names its own keys, which answers half the questions, so the
  // legends are covered by default; reading them is how they are first
  // learnt, so it stays switchable. Echo lettering is the orientation compass
  // and gives nothing away.
  const hasLegends = isConsole && (diagram.artLabels?.length ?? 0) > 0;
  const inScope = diagram.regions.filter((r) => groups.includes(r.group));
  const weakest = inScope
    .map((r) => ({ r, s: statsFor(ctx.stats, diagram.id, r.id) }))
    .filter(({ s }) => s.seen > 0 && s.correct / s.seen < 0.7)
    .sort((a, b) => a.s.correct / a.s.seen - b.s.correct / b.s.seen)
    .slice(0, 3);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const back = isConsole ? { to: '/scanning', label: 'Scanning' } : { to: '/practice', label: 'Practice' };
  const lengths = [...new Set([8, 12, 20, inScope.length])].filter((n) => n > 0);

  return (
    <div className="page wide">
      <PageHeader
        back={back}
        eyebrow={isConsole ? diagram.machine : (windowOf(diagram.id)?.title ?? 'Practise a view')}
        hue={windowOf(diagram.id)?.hue}
        icon={windowOf(diagram.id) && <CustomIcon name={windowOf(diagram.id)!.icon} size={32} />}
        title={diagram.name}
        lede={diagram.subtitle}
      />
      <div className="split">
        <div className="split-main">
          <div className={`stage${diagram.echo || diagram.image ? ' scan' : ''}`}>
            <DiagramView diagram={diagram} />
          </div>
        </div>
        <aside className="split-side">
          {diagram.echo && (
            <div className="card">
              <EchoCard echo={diagram.echo} />
            </div>
          )}
          <div className="card setup">
            <fieldset>
              <legend className="eyebrow">{isConsole ? 'Controls' : 'Structures'}</legend>
              <div className="optrow">
                {available.map((g) => (
                  <button key={g} className="opt" role="checkbox" aria-checked={groups.includes(g)} onClick={() => setGroups((c) => toggle(c, g))}>
                    <span className="box" aria-hidden="true">
                      <Check />
                    </span>
                    {GROUP_LABELS[g]}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="eyebrow">Question types</legend>
              <div className="optrow">
                {offered.map((m) => (
                  <button key={m} className="opt" role="checkbox" aria-checked={modes.includes(m)} onClick={() => setModes((c) => toggle(c, m))}>
                    <span className="box" aria-hidden="true">
                      <Check />
                    </span>
                    {MODE_INFO[m].label}
                  </button>
                ))}
              </div>
              <p className="faint small">{modes.map((m) => `${MODE_INFO[m].label}: ${MODE_INFO[m].blurb}`).join(' ') || 'Select at least one question type.'}</p>
            </fieldset>

            <fieldset>
              <legend className="eyebrow">Length</legend>
              <div className="optrow" role="radiogroup" aria-label="Number of questions">
                {lengths.map((n) => (
                  <button key={n} className="opt" role="radio" aria-checked={!timed && length === n} disabled={timed} onClick={() => setLength(n)}>
                    <span className="box round" aria-hidden="true" />
                    {n === inScope.length ? `All ${n}` : n}
                  </button>
                ))}
              </div>
              <button className="opt" role="checkbox" aria-checked={timed} onClick={() => setTimed((v) => !v)}>
                <span className="box" aria-hidden="true">
                  <Check />
                </span>
                Timed round (90 seconds, no hints)
              </button>
            </fieldset>

            {hasLegends && (
              <fieldset>
                <legend className="eyebrow">Console labels</legend>
                <button className="opt" role="checkbox" aria-checked={hideLegends} onClick={() => setHideLegends((v) => !v)}>
                  <span className="box" aria-hidden="true">
                    <Check />
                  </span>
                  Hide printed key labels while answering
                </button>
              </fieldset>
            )}

            {weakest.length > 0 && (
              <p className="small muted">
                <b>Needs practice:</b> {weakest.map(({ r }) => r.name).join(', ')}.
              </p>
            )}

            <button
              className="btn btn-primary btn-lg btn-block"
              disabled={groups.length === 0 || modes.length === 0}
              onClick={() =>
                ctx.start(viewSession(diagram, { groups, modes, length, timed, hideLegends: hasLegends && hideLegends }), `Back to ${diagram.name}`)
              }
            >
              <Play aria-hidden="true" />
              {timed ? 'Start timed round' : `Start · ${length} questions`}
            </button>
            {(groups.length === 0 || modes.length === 0) && (
              <p className="faint small">Select at least one {groups.length === 0 ? (isConsole ? 'control group' : 'structure group') : 'question type'}.</p>
            )}
          </div>
          <a className="btn btn-secondary btn-block" {...linkTo(isConsole ? `/scanning/study/${diagram.id}` : learnPath(diagram))}>
            <BookOpen aria-hidden="true" />
            Study the labels first
          </a>
          {!isConsole && (
            <a className="btn btn-ghost btn-block" {...linkTo(`/practice/label/${diagram.id}`)}>
              <PenLine aria-hidden="true" />
              Label the view instead
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Set up one of the tests that are not tied to a single view. */
export function TestSetup({ ctx, id }: { ctx: AppContext; id: string }) {
  const test = testById(id);
  const [length, setLength] = useState(10);
  const [timed, setTimed] = useState(false);
  if (!test || test.kind !== 'questions') return <NotFound />;
  const poolSize = testPoolSize(test.id);

  return (
    <div className="page narrow">
      <PageHeader back={{ to: '/practice', label: 'Practice' }} eyebrow="Test" title={test.title} lede={test.blurb} />
      <div className="card setup">
        <fieldset>
          <legend className="eyebrow">Length</legend>
          <div className="optrow" role="radiogroup" aria-label="Number of questions">
            {[10, poolSize].filter((n, i) => i === 0 || n > 10).map((n) => (
              <button key={n} className="opt" role="radio" aria-checked={!timed && length === n} disabled={timed} onClick={() => setLength(n)}>
                <span className="box round" aria-hidden="true" />
                {n === poolSize && n > 10 ? `All ${poolSize}${test.skill ? ' questions' : ' views'}` : `${n} questions`}
              </button>
            ))}
          </div>
          <button className="opt" role="checkbox" aria-checked={timed} onClick={() => setTimed((v) => !v)}>
            <span className="box" aria-hidden="true">
              <Check />
            </span>
            Timed round (90 seconds, no hints)
          </button>
        </fieldset>
        <button
          className="btn btn-primary btn-lg btn-block"
          onClick={() => ctx.start(testSession(test.id, length, timed)!, `Back to ${test.title}`)}
        >
          <Play aria-hidden="true" />
          {timed ? 'Start timed round' : 'Start'}
        </button>
      </div>
    </div>
  );
}
