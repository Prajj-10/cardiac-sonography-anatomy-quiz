import { useState } from 'react';
import { ListChecks } from 'lucide-react';
import type { AppContext } from '../App';
import { workflows } from '../data/workflows';
import { goBack } from '../router';
import { consoles, machineHue } from '../content';
import { LinkCard, PageHeader, Section } from '../components/Shell';
import { Ring, ResultsPanel } from '../components/session';
import { Workflow } from '../components/Workflow';
import { diagramMastery, Thumb } from './shared';
import { NotFound } from './NotFound';

export function ScanningHome({ ctx }: { ctx: AppContext }) {
  return (
    <div className="page">
      <PageHeader
        title="Scanning"
        lede="Learn the ultrasound consoles: where each control is, what it does, and the order of common procedures."
      />
      {consoles().map((group) => (
        <Section key={group.machine} title={group.machine}>
          <div className="grid two">
            {group.diagrams.map((d) => {
              const value = diagramMastery(ctx.stats, d);
              return (
                <LinkCard
                  key={d.id}
                  to={`/scanning/console/${d.id}`}
                  thumb={<Thumb diagram={d} />}
                  hue={group.hue}
                  title={sentenceCase(d.name.replace(`${group.machine} · `, ''))}
                  meta={`${d.subtitle} · ${d.regions.length} controls`}
                  aside={value > 0 ? <Ring value={value} /> : undefined}
                />
              );
            })}
          </div>
        </Section>
      ))}

      <Section title="Procedures">
        <p className="muted sectionlede">
          Perform each procedure in order on the console, one control at a time. The order is what a list of keys
          cannot teach.
        </p>
        <div className="grid two">
          {workflows.map((w) => {
            const s = ctx.flowStats[w.id];
            return (
              <LinkCard
                key={w.id}
                to={`/scanning/procedure/${w.id}`}
                thumb={<ListChecks aria-hidden="true" />}
                hue={machineHue(w.machine)}
                eyebrow={w.machine}
                title={w.name}
                meta={`${w.subtitle} · ${w.steps.length} steps${
                  s ? ` · best: ${s.bestMisses === 0 ? 'no errors' : `${s.bestMisses} incorrect`}` : ' · not started'
                }`}
              />
            );
          })}
        </div>
      </Section>
    </div>
  );
}

/** A procedure run, then its result. */
export function ProcedurePage({ ctx, id }: { ctx: AppContext; id: string }) {
  const workflow = workflows.find((w) => w.id === id);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  if (!workflow) return <NotFound />;

  if (result !== null) {
    const best = ctx.flowStats[workflow.id]?.bestMisses;
    const conventions = workflow.steps.filter((s) => s.convention);
    const total = workflow.steps.length;
    return (
      <div className="page narrow">
        <ResultsPanel
          correct={Math.max(0, total - result)}
          total={total}
          subtitle={`${workflow.name} · ${result === 0 ? 'no incorrect presses' : `${result} incorrect press${result === 1 ? '' : 'es'}`}${
            best !== undefined ? ` · best: ${best === 0 ? 'no errors' : `${best} incorrect`}` : ''
          }`}
          missed={conventions.map((s, i) => ({ key: String(i), name: 'Check against your protocol', detail: s.result }))}
          onAgain={() => {
            setResult(null);
            setRun((r) => r + 1);
          }}
          againLabel={result === 0 ? 'Run it again' : 'Try again'}
          onBack={() => goBack('/scanning')}
          backLabel="Back to Scanning"
        />
      </div>
    );
  }

  return (
    <Workflow
      key={run}
      workflow={workflow}
      onStatsChange={ctx.setFlowStats}
      onDone={setResult}
      onQuit={() => goBack('/scanning')}
    />
  );
}

function sentenceCase(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
