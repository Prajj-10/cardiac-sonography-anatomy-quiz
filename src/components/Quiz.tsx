import { useMemo, useState } from 'react';
import type { Question } from '../quiz';
import type { Diagram, Region, RegionStats } from '../types';
import { recordAttempt } from '../storage';
import { DiagramView, type RegionState } from './DiagramView';
import { Credit } from './Credit';

interface Props {
  diagram: Diagram;
  questions: Question[];
  onStatsChange: (stats: Record<string, RegionStats>) => void;
  onFinish: (missed: string[], correctCount: number) => void;
  onQuit: () => void;
}

interface Answered {
  correct: boolean;
  /** What she actually picked, when it was wrong. */
  pickedId?: string;
}

export function Quiz({ diagram, questions, onStatsChange, onFinish, onQuit }: Props) {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<Answered | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [usedHint, setUsedHint] = useState(false);

  const q = questions[index];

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

  const states = useMemo(() => {
    const s: Record<string, RegionState> = {};
    if (q.mode === 'name') {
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
  }, [q, answered, usedHint, diagram]);

  const labelled = answered ? [q.region.id] : [];

  return (
    <div className="quiz">
      <div>
        <div className="prompt-wrap">
          <p className="prompt">
            {q.mode === 'find' ? (
              <>
                Find the <b>{q.region.name}</b>
              </>
            ) : (
              <>What is the highlighted structure?</>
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
            interactive={q.mode === 'find' && !answered}
            onPick={(id) => answer(id === q.region.id, id)}
          />
          <Credit diagram={diagram} />
        </div>
      </div>

      <div className="side">
        {q.mode === 'name' && (
          <div className="choices">
            {q.choices!.map((choice: Region) => {
              const cls = !answered
                ? ''
                : choice.id === q.region.id
                  ? ' correct'
                  : choice.id === answered.pickedId
                    ? ' wrong'
                    : '';
              return (
                <button
                  key={choice.id}
                  className={`choice${cls}`}
                  disabled={!!answered}
                  onClick={() => answer(choice.id === q.region.id, choice.id)}
                >
                  {choice.name}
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
                  : `That was the ${nameOf(diagram, answered.pickedId) ?? 'wrong spot'}.`}
              </span>
              <span className="note">
                <b>{q.region.name}</b> — {q.region.note}
              </span>
            </div>
            <button className="primary" onClick={next} autoFocus>
              {index + 1 >= questions.length ? 'See results' : 'Next'}
            </button>
          </>
        ) : (
          <>
            {q.mode === 'find' && (
              <button className="iconbtn" onClick={() => setUsedHint(true)} disabled={usedHint}>
                {usedHint ? `Hint: it is one of the ${groupWord(q.region.group)}` : 'Give me a hint'}
              </button>
            )}
            <div className="hintline">
              {q.mode === 'find' ? 'Click it on the diagram.' : 'Pick the name.'}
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

function nameOf(diagram: Diagram, id?: string) {
  return diagram.regions.find((r) => r.id === id)?.name;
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
  };
  return words[group];
}
