import { useMemo, useState } from 'react';
import type { Workflow as WorkflowData, WorkflowStats } from '../types';
import { diagramById } from '../data';
import { recordWorkflowRun } from '../storage';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';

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

  const step = workflow.steps[index];
  const diagram = diagramById(step.diagramId);

  const states = useMemo(() => {
    const s: Record<string, RegionState> = {};
    if (done) s[step.regionId] = 'correct';
    else if (revealed) s[step.regionId] = 'target';
    if (wrongId && wrongId !== step.regionId) s[wrongId] = 'wrong';
    return s;
  }, [step, done, wrongId, revealed]);

  if (!diagram) {
    return (
      <div className="panel">
        This procedure refers to a view that is not loaded ({step.diagramId}).
      </div>
    );
  }

  const pick = (regionId: string) => {
    if (done) return;
    if (regionId === step.regionId) {
      setWrongId(null);
      setDone(true);
      return;
    }
    setWrongId(regionId);
    setMisses((m) => m + 1);
  };

  const advance = () => {
    if (index + 1 >= workflow.steps.length) {
      onStatsChange(recordWorkflowRun(workflow.id, misses));
      onDone(misses);
      return;
    }
    setIndex((i) => i + 1);
    setDone(false);
    setWrongId(null);
    setRevealed(false);
  };

  const wrongName = wrongId ? diagram.regions.find((r) => r.id === wrongId)?.name : undefined;
  // Key legends are proper names and take no article; anatomy does.
  const article = diagram.section === 'machine' ? '' : 'the ';
  const isLast = index + 1 >= workflow.steps.length;

  return (
    <div className="quiz">
      <div>
        <div className="prompt-wrap">
          <p className="prompt">{step.prompt}</p>
          <div className="scorebar">
            <span>
              Step <b>{index + 1}</b> / {workflow.steps.length}
            </span>
            <span className="progress">
              <i style={{ width: `${((index + (done ? 1 : 0)) / workflow.steps.length) * 100}%` }} />
            </span>
            <span>{misses === 0 ? 'clean so far' : `${misses} wrong`}</span>
          </div>
        </div>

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
          <Credit diagram={diagram} />
        </div>
      </div>

      <div className="side">
        {done ? (
          <>
            <div className="feedback ok">
              <span className="verdict">
                {workflow.steps[index].regionId && diagram.regions.find((r) => r.id === step.regionId)?.name}
              </span>
              <span className="note">{step.result}</span>
            </div>
            {step.convention && (
              <div className="convention">
                <b>Local convention.</b> This step is how a department chooses to work, not how the
                machine behaves. Check it against your own protocol rather than carrying this value
                to another site.
              </div>
            )}
            <button className="primary" onClick={advance} autoFocus>
              {isLast ? 'Finish' : 'Next step'}
            </button>
          </>
        ) : (
          <>
            {wrongId && (
              <div className="feedback no">
                <span className="verdict">
                  {wrongName ? `That is ${article}${wrongName}.` : 'Not that one.'}
                </span>
                <span className="note">Still on the same step — press the right control to move on.</span>
              </div>
            )}
            <button className="iconbtn" onClick={() => setRevealed(true)} disabled={revealed}>
              {revealed ? 'Highlighted on the console' : 'Show me which one'}
            </button>
            <div className="hintline">Click the control on the console.</div>
          </>
        )}

        <button className="iconbtn" onClick={onQuit} style={{ marginTop: 'auto' }}>
          Leave procedure
        </button>
      </div>
    </div>
  );
}
