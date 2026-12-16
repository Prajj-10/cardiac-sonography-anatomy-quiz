import { useMemo, useState } from 'react';
import type { Question } from '../quiz';
import { answerIdOf } from '../quiz';
import type { Diagram, Region, RegionStats } from '../types';
import { recordAttempt } from '../storage';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';

interface Props {
  diagram: Diagram;
  questions: Question[];
  /** Blank the legends printed on the artwork while a question is open. */
  hideLegends?: boolean;
  onStatsChange: (stats: Record<string, RegionStats>) => void;
  onFinish: (missed: string[], correctCount: number) => void;
  onQuit: () => void;
}

interface Answered {
  correct: boolean;
  /** What she actually picked, when it was wrong. */
  pickedId?: string;
}

export function Quiz({ diagram, questions, hideLegends, onStatsChange, onFinish, onQuit }: Props) {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<Answered | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [usedHint, setUsedHint] = useState(false);

  const q = questions[index];

  const answerId = answerIdOf(q);
  // "the left atrium" but "B-Flow": key legends are proper names.
  const the = diagram.section === 'machine' ? '' : 'the ';

  const answer = (correct: boolean, pickedId?: string) => {
    if (answered) return;
    // A structure she needed a hint for does not count as known.
    const credited = correct && !usedHint;
    setAnswered({ correct, pickedId });
    if (correct) setScore((s) => s + 1);
    if (!credited && !missed.includes(q.region.id)) setMissed((m) => [...m, q.region.id]);
    onStatsChange(
      recordAttempt({
        diagramId: diagram.id,
        regionId: q.region.id,
        mode: q.mode,
        correct: credited,
        at: Date.now(),
      }),
    );
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      onFinish(missed, score);
      return;
    }
    setIndex((i) => i + 1);
    setAnswered(null);
    setUsedHint(false);
  };

  // 'find' and 'function' both end in a click on the diagram; 'name' and
  // 'cross' both highlight the region and answer from a list.
  const isPointing = q.mode === 'find' || q.mode === 'function';

  const states = useMemo(() => {
    const s: Record<string, RegionState> = {};
    if (!isPointing) {
      for (const r of diagram.regions) s[r.id] = r.id === q.region.id ? 'target' : 'muted';
    } else if (answered) {
      s[q.region.id] = 'correct';
      if (answered.pickedId && answered.pickedId !== q.region.id) s[answered.pickedId] = 'wrong';
    } else if (usedHint) {
      // The hint narrows the picture to the right neighbourhood without
      // giving the shape away.
      for (const r of diagram.regions) if (r.group !== q.region.group) s[r.id] = 'muted';
    }
    return s;
  }, [q, answered, usedHint, diagram, isPointing]);

  const labelled = answered ? [q.region.id] : [];

  return (
    <div className="quiz">
      <div>
        <div className="prompt-wrap">
          <p className="prompt">
            {q.mode === 'find' && (
              <>
                Find {the}
                <b>{q.region.name}</b>
              </>
            )}
            {q.mode === 'function' && <>{q.region.task} <b>Which control?</b></>}
            {q.mode === 'name' && <>What is the highlighted structure?</>}
            {q.mode === 'does' && <>What does the highlighted control <b>do</b>?</>}
            {q.mode === 'cross' && (
              <>
                That is <b>{q.region.name}</b>. Which control does the same job on the{' '}
                <b>{q.answerMachine}</b>?
              </>
            )}
          </p>
          <div className="scorebar">
            <span>
              <b>{index + 1}</b> / {questions.length}
            </span>
            <span className="progress">
              <i style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
            </span>
            <span>
              <b>{score}</b> right
            </span>
          </div>
        </div>

        <div className="stage">
          <DiagramView
            diagram={diagram}
            states={states}
            labelled={labelled}
            labelSpace
            zoomable
            hideArtLabels={hideLegends && !answered}
            interactive={isPointing && !answered}
            onPick={(id) => answer(id === answerId, id)}
          />
          <Credit diagram={diagram} />
        </div>
      </div>

      <div className="side">
        {q.choices && (
          <div className="choices">
            {q.choices.map((choice: Region) => {
              const cls = !answered
                ? ''
                : choice.id === answerId
                  ? ' correct'
                  : choice.id === answered.pickedId
                    ? ' wrong'
                    : '';
              return (
                <button
                  key={choice.id}
                  className={`choice${cls}`}
                  disabled={!!answered}
                  onClick={() => answer(choice.id === answerId, choice.id)}
                >
                  {q.mode === 'does' ? choice.does : choice.name}
                </button>
              );
            })}
          </div>
        )}

        {answered ? (
          <>
            <div className={`feedback ${answered.correct ? 'ok' : 'no'}`}>
              <span className="verdict">
                {answered.correct
                  ? usedHint
                    ? 'Right — but it came with a hint, so it will come round again.'
                    : 'Correct'
                  : wrongLabel(q, diagram, answered.pickedId)}
              </span>
              <span className="note">
                <b>{explained(q).name}</b> — {explained(q).note}
              </span>
            </div>
            <button className="primary" onClick={next} autoFocus>
              {index + 1 >= questions.length ? 'See results' : 'Next'}
            </button>
          </>
        ) : (
          <>
            {isPointing && (
              <button className="iconbtn" onClick={() => setUsedHint(true)} disabled={usedHint}>
                {usedHint ? `Hint: it is one of the ${groupWord(q.region.group)}` : 'Give me a hint'}
              </button>
            )}
            <div className="hintline">
              {isPointing ? 'Click it on the diagram.' : 'Pick the name.'}
            </div>
          </>
        )}

        <button className="iconbtn" onClick={onQuit} style={{ marginTop: 'auto' }}>
          End session
        </button>
      </div>
    </div>
  );
}

/** How a wrong answer is named back. Key legends are proper names and take no
 *  article, anatomical structures do. */
function wrongLabel(question: Question, diagram: Diagram, pickedId?: string) {
  if (question.mode === 'does') {
    const picked = question.choices?.find((c) => c.id === pickedId);
    return picked ? `That is what ${picked.name} does.` : 'Not that one.';
  }
  const name = pickedName(question, diagram, pickedId);
  if (!name) return 'That was the wrong spot.';
  const machine = question.mode === 'cross' || diagram.section === 'machine';
  return `That was ${machine ? '' : 'the '}${name}.`;
}

/** What the wrong pick was. For most modes that is a region on this diagram;
 *  for a cross-machine question the choices came from the other console, so
 *  look there instead. */
function pickedName(question: Question, diagram: Diagram, id?: string) {
  if (!id) return undefined;
  const fromChoices = question.choices?.find((c) => c.id === id);
  return (fromChoices ?? diagram.regions.find((r) => r.id === id))?.name;
}

/** Which region the explanation should be about. Cross-machine questions are
 *  asking about the counterpart, so that is the one worth explaining. */
function explained(question: Question): Region {
  if (question.mode === 'cross') {
    const answer = question.choices?.find((c) => c.id === question.answerId);
    if (answer) return answer;
  }
  return question.region;
}

function groupWord(group: Region['group']) {
  const words: Record<Region['group'], string> = {
    chamber: 'chambers',
    valve: 'valves',
    vessel: 'great vessels',
    septum: 'septa',
    wall: 'walls',
    apparatus: 'valve apparatus',
    neighbour: 'surrounding structures',
    window: 'acoustic windows',
    mode: 'imaging mode controls',
    gain: 'gain controls',
    measure: 'measurement and annotation keys',
    capture: 'capture and storage keys',
    exam: 'patient and exam keys',
    transducer: 'transducers and ports',
    screen: 'screen regions',
    navigate: 'navigation and system controls',
  };
  return words[group];
}
