import { useMemo } from 'react';
import { ArrowRight, BookOpen, CalendarCheck, Play, Shuffle, TrendingDown } from 'lucide-react';
import type { AppContext } from '../App';
import { linkTo } from '../router';
import { loadResume, loadSessions } from '../storage';
import { dueUnitCount, quickSession, reviewSession, weakItems, weakSession } from '../practice';
import { hueStyle, windows } from '../content';
import { CustomIcon } from '../icons';
import { LinkCard, PageHeader, Section } from '../components/Shell';
import { mastery } from './shared';
import { Ring } from '../components/session';

export function Today({ ctx }: { ctx: AppContext }) {
  const { stats } = ctx;
  const due = useMemo(() => dueUnitCount(stats), [stats]);
  // The 3D heart has its own practice screen, so it is left out here.
  const weak = useMemo(() => weakItems(stats).filter((w) => w.kind !== 'heart'), [stats]);
  // A session started from Today needs no way back to Today.
  const resume = [loadResume()].find((r) => r && r.path !== '/');
  const recent = loadSessions().slice(-3).reverse();
  const started = Object.keys(stats).length > 0;

  return (
    <div className="page">
      <PageHeader
        title="Today"
        lede={
          started
            ? 'Pick up where you left off, review what is due, or start a short practice session.'
            : 'Learn the anatomy of every standard echo view, then test yourself. Progress is saved on this device.'
        }
      />

      <div className="grid two">
        {resume && (
          <a className="card action" {...linkTo(resume.path)}>
            <Play aria-hidden="true" className="action-icon" />
            <div>
              <div className="eyebrow">Continue</div>
              <h2 className="cardtitle">{resume.title}</h2>
              <p className="cardmeta">Return to where you started your last session.</p>
            </div>
            <ArrowRight aria-hidden="true" className="faint" />
          </a>
        )}

        <button className="card action" style={hueStyle('indigo')} disabled={due === 0} onClick={() => ctx.start(reviewSession(), 'Back to Today')}>
          <CalendarCheck aria-hidden="true" className="action-icon" />
          <div>
            <div className="eyebrow">Due for review</div>
            <h2 className="cardtitle">{due === 0 ? 'Nothing due' : `${due} structure${due === 1 ? '' : 's'}`}</h2>
            <p className="cardmeta">
              {due === 0
                ? 'Structures you answer come back for review on a schedule.'
                : 'Structures not yet answered correctly twice in a row, and older ones due again.'}
            </p>
          </div>
          {due > 0 && <ArrowRight aria-hidden="true" className="faint" />}
        </button>

        {weak.length > 0 && (
          <button className="card action" style={hueStyle('orchid')} onClick={() => ctx.start(weakSession(), 'Back to Today')}>
            <TrendingDown aria-hidden="true" className="action-icon" />
            <div>
              <div className="eyebrow">Needs practice</div>
              <h2 className="cardtitle">{weak.map((w) => w.name).slice(0, 3).join(', ')}</h2>
              <p className="cardmeta">
                What you miss most often. Practise {weak.length > 10 ? 'the worst 10' : weak.length === 1 ? 'it' : `these ${weak.length}`}.
              </p>
            </div>
            <ArrowRight aria-hidden="true" className="faint" />
          </button>
        )}

        <button className="card action" style={hueStyle('teal')} onClick={() => ctx.start(quickSession(), 'Back to Today')}>
          <Shuffle aria-hidden="true" className="action-icon" />
          <div>
            <div className="eyebrow">Quick practice</div>
            <h2 className="cardtitle">10 mixed questions</h2>
            <p className="cardmeta">From the views you have practised, or from every view if you are just starting.</p>
          </div>
          <ArrowRight aria-hidden="true" className="faint" />
        </button>
      </div>

      <Section title="Echo windows" action={<a className="textlink" {...linkTo('/learn')}>All of Learn</a>}>
        <div className="grid three">
          {windows.map((w) => {
            const value = mastery(stats, w.diagrams);
            return (
              <LinkCard
                key={w.id}
                to={`/learn/window/${w.id}`}
                thumb={<CustomIcon name={w.icon} size={40} />}
                hue={w.hue}
                eyebrow="Window"
                title={w.short}
                meta={`${w.diagrams.length} views`}
                aside={value > 0 ? <Ring value={value} /> : undefined}
              />
            );
          })}
        </div>
      </Section>

      {recent.length > 0 && (
        <Section title="Recent sessions" action={<a className="textlink" {...linkTo('/progress')}>All progress</a>}>
          <ul className="list card">
            {recent.map((s) => (
              <li key={s.at} className="listrow">
                <span>{s.title}</span>
                <span className="figure">
                  {s.correct} / {s.total}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!started && (
        <Section title="New here?">
          <a className="card action" style={hueStyle('indigo')} {...linkTo('/learn/window/parasternal')}>
            <BookOpen aria-hidden="true" className="action-icon" />
            <div>
              <h2 className="cardtitle">Start with the parasternal long axis</h2>
              <p className="cardmeta">
                Study the labelled view, then practise finding and naming each structure.
              </p>
            </div>
            <ArrowRight aria-hidden="true" className="faint" />
          </a>
        </Section>
      )}
    </div>
  );
}
