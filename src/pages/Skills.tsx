import { Play } from 'lucide-react';
import type { AppContext } from '../App';
import { diagramById } from '../data';
import { FINDINGS } from '../data/echo/pathology';
import { PROTOCOL } from '../data/protocol';
import { learnPath, windowById } from '../content';
import { testById, testSession } from '../practice';
import { LinkCard, PageHeader, Section } from '../components/Shell';
import { Thumb } from './shared';

function StartTest({ ctx, id, label }: { ctx: AppContext; id: string; label: string }) {
  const test = testById(id)!;
  return (
    <button
      className="btn btn-primary"
      aria-label={`Test yourself: ${test.title}`}
      onClick={() => ctx.start(testSession(id, 10, false)!, `Back to ${label}`)}
    >
      <Play aria-hidden="true" />
      Test yourself
    </button>
  );
}

/** Each abnormal finding beside the normal view it is drawn from. */
export function FindingsPage({ ctx }: { ctx: AppContext }) {
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/learn', label: 'Learn' }}
        eyebrow="Findings"
        title="Abnormal findings"
        lede="Common findings, each drawn on the standard view it is seen in. They are schematic: they show what to look for, not how to grade it."
        actions={<StartTest ctx={ctx} id="pathology" label="Abnormal findings" />}
      />
      <div className="grid two">
        {FINDINGS.map((f) => {
          const normal = diagramById(f.normalId);
          return (
            <LinkCard
              key={f.id}
              to={learnPath(f.diagram)}
              thumb={<Thumb diagram={f.diagram} />}
              hue="orchid"
              title={f.name}
              meta={
                <>
                  {f.diagram.subtitle}
                  {normal && (
                    <>
                      <br />
                      Compare with the normal {normal.name}
                    </>
                  )}
                </>
              }
            />
          );
        })}
      </div>
    </div>
  );
}

/** The standard order of a study, window by window. */
export function OrderPage({ ctx }: { ctx: AppContext }) {
  // Numbered right through the study, not restarting in each window.
  const first = PROTOCOL.map((_, i) => PROTOCOL.slice(0, i).reduce((sum, w) => sum + w.steps.length, 1));
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/learn', label: 'Learn' }}
        eyebrow="Protocol"
        title="Standard exam order"
        lede="The order of views in a comprehensive adult study, as the ASE 2019 guideline sets it out. Labs adapt it; where your lab’s protocol differs, follow that."
        actions={<StartTest ctx={ctx} id="protocol" label="Exam order" />}
      />
      {PROTOCOL.map((w, wi) => {
        const win = windowById(w.windowId.replace(/^echo-/, ''));
        return (
          <Section key={w.windowId} title={win?.title ?? w.windowId}>
            <ol className="grid two steplist" start={first[wi]}>
              {w.steps.map((s, si) => {
                const d = diagramById(s.viewId);
                if (!d) return null;
                return (
                  <li key={s.viewId}>
                    <LinkCard
                      to={learnPath(d)}
                      thumb={<Thumb diagram={d} />}
                      hue={win?.hue}
                      eyebrow={`Step ${first[wi] + si}`}
                      title={d.name}
                      meta={s.why}
                    />
                  </li>
                );
              })}
            </ol>
          </Section>
        );
      })}
    </div>
  );
}
