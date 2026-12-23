import { ListOrdered, Play } from 'lucide-react';
import { FINDINGS } from '../data/echo/pathology';
import { PROTOCOL_STEPS } from '../data/protocol';
import type { AppContext } from '../App';
import type { RegionGroup } from '../types';
import { linkTo } from '../router';
import {
  learnPath,
  plates,
  scans,
  structuresIn,
  topicLabel,
  TOPICS,
  viewForPlate,
  windowById,
  windows,
} from '../content';
import { topicSession, windowSession } from '../practice';
import { CustomIcon } from '../icons';
import { LinkCard, PageHeader, Section } from '../components/Shell';
import { Ring } from '../components/session';
import { diagramMastery, mastery, Thumb } from './shared';
import { NotFound } from './NotFound';

export function LearnHome({ ctx }: { ctx: AppContext }) {
  const { stats } = ctx;
  return (
    <div className="page">
      <PageHeader
        title="Learn"
        lede="Study each view with its labels before practising. Select any structure to read what it is and why it matters."
      />

      <Section title="By window">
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
                title={w.title}
                meta={`${w.diagrams.length} views`}
                aside={value > 0 ? <Ring value={value} /> : undefined}
              />
            );
          })}
        </div>
      </Section>

      <Section title="By topic">
        <div className="grid three">
          {TOPICS.map((t) => (
            <LinkCard
              key={t.id}
              to={`/learn/topic/${t.id}`}
              thumb={<CustomIcon name={t.icon} size={40} />}
              hue={t.hue}
              eyebrow="Topic"
              title={topicLabel(t.id)}
              meta={`${structuresIn(t.id).length} structures`}
            />
          ))}
        </div>
      </Section>

      <Section title="More ways to study">
        <div className="grid three">
          <LinkCard
            to="/learn/3d"
            thumb={<img src="/models/heart-thumb.webp" alt="" loading="lazy" />}
            eyebrow="Model"
            title="3D heart"
            meta="Rotate, cut along echo planes and select any structure"
          />
          <LinkCard
            to="/learn/plates"
            thumb={<Thumb diagram={plates[1] ?? plates[0]} />}
            eyebrow="Illustrations"
            title="Illustrated plates"
            meta={`${plates.length} labelled drawings`}
          />
          <LinkCard
            to="/learn/findings"
            thumb={<Thumb diagram={FINDINGS[0].diagram} />}
            eyebrow="Findings"
            title="Abnormal findings"
            meta={`${FINDINGS.length} common findings, each beside its normal view`}
          />
          <LinkCard
            to="/learn/order"
            thumb={<ListOrdered aria-hidden="true" />}
            eyebrow="Protocol"
            title="Standard exam order"
            meta={`The ${PROTOCOL_STEPS.length} views of a full study, in order`}
          />
          {scans.length > 0 && (
            <LinkCard
              to="/learn/scans"
              thumb={<Thumb diagram={scans[0]} />}
              eyebrow="Images"
              title="Real scans"
              meta={`${scans.length} echocardiograms with expert outlines`}
            />
          )}
        </div>
      </Section>
    </div>
  );
}

export function WindowPage({ ctx, id }: { ctx: AppContext; id: string }) {
  const w = windowById(id);
  if (!w) return <NotFound />;
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/learn', label: 'Learn' }}
        eyebrow="Window"
        icon={<CustomIcon name={w.icon} size={32} />}
        hue={w.hue}
        title={w.title}
        lede={w.blurb}
        actions={
          <button className="btn btn-primary" onClick={() => ctx.start(windowSession(w.id)!, `Back to ${w.short}`)}>
            <Play aria-hidden="true" />
            Practise all {w.diagrams.length} views
          </button>
        }
      />
      <div className="grid two">
        {w.diagrams.map((d) => {
          const value = diagramMastery(ctx.stats, d);
          return (
            <LinkCard
              key={d.id}
              to={learnPath(d)}
              thumb={<Thumb diagram={d} />}
              hue={w.hue}
              title={d.name}
              meta={
                <>
                  {d.subtitle}
                  <br />
                  {d.regions.length} structures
                </>
              }
              aside={value > 0 ? <Ring value={value} /> : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}

export function TopicsPage({ ctx }: { ctx: AppContext }) {
  void ctx;
  return (
    <div className="page">
      <PageHeader back={{ to: '/learn', label: 'Learn' }} title="Topics" lede="Each structure once, with every view it appears in." />
      <div className="grid three">
        {TOPICS.map((t) => (
          <LinkCard
            key={t.id}
            to={`/learn/topic/${t.id}`}
            thumb={<CustomIcon name={t.icon} size={40} />}
            hue={t.hue}
            title={topicLabel(t.id)}
            meta={`${structuresIn(t.id).length} structures`}
          />
        ))}
      </div>
    </div>
  );
}

export function TopicPage({ ctx, id }: { ctx: AppContext; id: string }) {
  const topic = TOPICS.find((t) => t.id === id);
  if (!topic) return <NotFound />;
  const structures = structuresIn(topic.id as RegionGroup);
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/learn', label: 'Learn' }}
        eyebrow="Topic"
        icon={<CustomIcon name={topic.icon} size={32} />}
        hue={topic.hue}
        title={topicLabel(topic.id)}
        lede={`${structures.length} structures, each with the views it appears in.`}
        actions={
          <button className="btn btn-primary" onClick={() => ctx.start(topicSession(topic.id), `Back to ${topicLabel(topic.id)}`)}>
            <Play aria-hidden="true" />
            Practise this topic
          </button>
        }
      />
      <ul className="structlist">
        {structures.map((s) => (
          <li key={s.key} className="card">
            <h2 className="cardtitle">
              {s.name}
              {s.abbr && <span className="abbr"> ({s.abbr})</span>}
            </h2>
            {s.note && <p className="muted">{s.note}</p>}
            <div className="seen">
              <span className="faint small">Seen in:</span>
              {uniqueDiagrams(s.seenIn.map((x) => x.diagram)).map((d) => (
                <a key={d.id} className="btn btn-secondary btn-sm" {...linkTo(learnPath(d))}>
                  {d.name}
                </a>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function uniqueDiagrams<T extends { id: string }>(list: T[]): T[] {
  return list.filter((d, i) => list.findIndex((x) => x.id === d.id) === i);
}

export function PlatesPage({ ctx }: { ctx: AppContext }) {
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/learn', label: 'Learn' }}
        eyebrow="Illustrations"
        title="Illustrated plates"
        lede="Labelled drawings of the main views: the layout of the heart before speckle and dropout make it harder to read."
      />
      <div className="grid two">
        {plates.map((d) => {
          const view = viewForPlate(d.id);
          const value = diagramMastery(ctx.stats, d);
          return (
            <LinkCard
              key={d.id}
              to={learnPath(d)}
              thumb={<Thumb diagram={d} />}
              title={d.name}
              meta={
                <>
                  {d.subtitle}
                  {view && (
                    <>
                      <br />
                      Matches the {view.name} echo view
                    </>
                  )}
                </>
              }
              aside={value > 0 ? <Ring value={value} /> : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}

export function ScansPage({ ctx }: { ctx: AppContext }) {
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/learn', label: 'Learn' }}
        eyebrow="Images"
        title="Real scans"
        lede="Real echocardiograms with a clinical expert's outlines as the answer key. The same three structures on every scan, on a different heart each time."
      />
      <div className="grid dense">
        {scans.map((d) => {
          const value = diagramMastery(ctx.stats, d);
          return (
            <a key={d.id} className="card scancard" {...linkTo(learnPath(d))}>
              <Thumb diagram={d} />
              <span className="cardtitle small">{d.name.replace(/^Real scan · /, '')}</span>
              {value > 0 && <span className="faint small">{Math.round(value * 100)}% mastered</span>}
            </a>
          );
        })}
      </div>
    </div>
  );
}
