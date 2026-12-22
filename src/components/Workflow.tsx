import { useMemo, useState } from 'react';
import type { Workflow as WorkflowData, WorkflowStats } from '../types';
import { diagramById } from '../data';
import { recordWorkflowRun } from '../storage';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';
import { CautionNote, ContinueButton, Feedback, Prompt, SessionBar, useSessionKeys, type Outcome } from './session';
import { ReportLink } from './ReportProblem';
import { Eye } from 'lucide-react';

interface Props {
  workflow: WorkflowData;
  onStatsChange: (stats: Record<string, WorkflowStats>) => void;
  onDone: (misses: number) => void;
  onQuit: () => void;
}

/** Perform a procedure on the console, in order.
 *
 *  Deliberately unlike the quiz. A wrong press is not scored and moved past —
 *  it tells you what you actually pressed and leaves you on the same step,
 *  because in a procedure the point is to end up having done the right thing,
 *  not to have had a fair attempt at it. What is recorded is how many wrong
 *  presses it took, so a clean run is something you can work towards.
 */
export function Workflow({ workflow, onStatsChange, onDone, onQuit }: Props) {
  const [index, setIndex] = useState(0);
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  // Whether each finished step was done without a wrong press.
  const [cleanSteps, setCleanSteps] = useState<boolean[]>([]);
  const [stepMissed, setStepMissed] = useState(false);

  const step = workflow.steps[index];
  const diagram = diagramById(step.diagramId);

  const states = useMemo(() => {
    const s: Record<string, RegionState> = {};
    if (done) s[step.regionId] = 'correct';
    else if (revealed) s[step.regionId] = 'target';
    if (wrongId && wrongId !== step.regionId) s[wrongId] = 'wrong';
    return s;
  }, [step, done, wrongId, revealed]);

  useSessionKeys({ onNext: () => done && advance(), onEnd: onQuit });

  if (!diagram) {
    return (
      <div className="page narrow">
        <div className="card">This procedure refers to a view that is not available ({step.diagramId}).</div>
      </div>
    );
  }

  const pick = (regionId: string) => {
    if (done) return;
    if (regionId === step.regionId) {
      setWrongId(null);
      setDone(true);
      setCleanSteps((c) => [...c, !stepMissed && !revealed]);
      return;
    }
    setWrongId(regionId);
    setStepMissed(true);
    setMisses((m) => m + 1);
  };

  function advance() {
    if (index + 1 >= workflow.steps.length) {
      onStatsChange(recordWorkflowRun(workflow.id, misses));
      onDone(misses);
      return;
    }
    setIndex((i) => i + 1);
    setDone(false);
    setWrongId(null);
    setRevealed(false);
    setStepMissed(false);
  }

  const wrongName = wrongId ? diagram.regions.find((r) => r.id === wrongId)?.name : undefined;
  // Key legends are proper names and take no article; anatomy does.
  const article = diagram.section === 'machine' ? '' : 'the ';
  const isLast = index + 1 >= workflow.steps.length;

  const outcomes: Outcome[] = workflow.steps.map((_, i) => (i < cleanSteps.length ? (cleanSteps[i] ? 'ok' : 'no') : null));
  const answerName = diagram.regions.find((r) => r.id === step.regionId)?.name;

  return (
    <div className="session">
      <SessionBar
        outcomes={outcomes}
        current={index}
        total={workflow.steps.length}
        onEnd={onQuit}
        endLabel="Leave procedure"
        counterLabel={`Step ${index + 1} / ${workflow.steps.length}`}
      />
      <div className="session-body">
        <div className="session-stage">
          <div className="stage">
            <div className="stagetag">{diagram.name}</div>
            <DiagramView
              diagram={diagram}
              states={states}
              labelled={done ? [step.regionId] : []}
              labelSpace
              zoomable
              interactive={!done}
              onPick={pick}
            />
          </div>
          <Credit diagram={diagram} />
        </div>

        <div className="session-panel">
          <Prompt meta={`${workflow.name} · ${misses === 0 ? 'No errors so far' : `${misses} incorrect press${misses === 1 ? '' : 'es'}`}`}>
            {step.prompt}
          </Prompt>
          {done ? (
            <>
              <Feedback correct title={answerName ?? 'Correct'}>
                <p>{step.result}</p>
              </Feedback>
              {step.convention && (
                <CautionNote title="Local convention">
                  This step reflects how a department chooses to work, not how the machine behaves. Check it against
                  your own protocol.
                </CautionNote>
              )}
              <ContinueButton last={isLast} label={isLast ? 'Finish' : 'Next step'} onClick={advance} />
              <ReportLink
                block
                label="Report a problem with this step"
                context={{
                  where: `${workflow.name} · step ${index + 1} of ${workflow.steps.length}`,
                  question: step.prompt,
                  answer: answerName,
                  ref: `workflow:${workflow.id}/${index + 1}:${step.regionId}`,
                }}
              />
            </>
          ) : (
            <>
              {wrongId && (
                <Feedback correct={false}>
                  <p>
                    {wrongName ? `That is ${article}${wrongName} (in red).` : 'That is not a labelled control.'} Select the
                    correct control to continue.
                  </p>
                </Feedback>
              )}
              <button className="btn btn-secondary btn-block" onClick={() => setRevealed(true)} disabled={revealed}>
                <Eye aria-hidden="true" />
                {revealed ? 'Outlined in amber on the console' : 'Show the control'}
              </button>
              <p className="faint small keyhint">Select the control on the console.<span className="keysonly"> Press Esc to leave.</span></p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
