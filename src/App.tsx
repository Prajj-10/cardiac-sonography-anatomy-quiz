import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import './styles.css';
import type { RegionStats, WorkflowStats } from './types';
import { loadStats, loadWorkflowStats, saveResume } from './storage';
import { goBack, match, navigate, usePath } from './router';
import type { SessionSpec } from './practice';
import { Shell } from './components/Shell';
import { QuestionSession } from './components/Quiz';
import { LabelAll } from './components/LabelAll';
import { MatchPairs } from './components/MatchPairs';
import { diagramById } from './data';
import { Today } from './pages/Today';
import { LearnHome, PlatesPage, ScansPage, TopicPage, TopicsPage, WindowPage } from './pages/Learn';
import { FindingsPage, OrderPage } from './pages/Skills';
import { ViewPage } from './pages/ViewPage';
import { PracticeHome, TestSetup, ViewSetup } from './pages/Practice';
import { ProcedurePage, ScanningHome } from './pages/Scanning';
import { ProgressPage } from './pages/Progress';
import { WeakSpotsPage } from './pages/WeakSpots';
import { ExamRun, ExamSetup, type ExamConfig } from './pages/Exam';
import { NotFound } from './pages/NotFound';
import { Heart3DSkeleton } from './components/motion';

// three.js and the model are several times the size of everything else, and
// most visits never open the 3D heart, so it is a separate chunk fetched only
// when that page opens.
const Heart3D = lazy(() => import('./components/Heart3D'));

/** A running question session. Held here rather than in the URL: the
 *  questions are generated, so a reload returns to where it was started. */
interface ActiveSession {
  spec: SessionSpec;
  /** Where to return to, and what to call it. */
  from: string;
  fromLabel: string;
}

export interface AppContext {
  stats: Record<string, RegionStats>;
  setStats: (s: Record<string, RegionStats>) => void;
  flowStats: Record<string, WorkflowStats>;
  setFlowStats: (s: Record<string, WorkflowStats>) => void;
  /** Start a question session, returning to the current page afterwards. */
  start: (spec: SessionSpec, fromLabel: string) => void;
}

export default function App() {
  const path = usePath();
  const [stats, setStats] = useState<Record<string, RegionStats>>(() => loadStats());
  const [flowStats, setFlowStats] = useState<Record<string, WorkflowStats>>(() => loadWorkflowStats());
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [exam, setExam] = useState<{ config: ExamConfig; run: number } | null>(null);

  const ctx: AppContext = {
    stats,
    setStats,
    flowStats,
    setFlowStats,
    start: (spec, fromLabel) => {
      const from = window.location.pathname;
      saveResume({ path: from, title: spec.title, at: Date.now() });
      setSession({ spec, from, fromLabel });
      navigate('/session');
    },
  };

  const exitSession = () => goBack(session?.from ?? '/practice');

  // ------------------------------------------------------------------ routes
  let page: ReactNode;
  let immersive = false;
  let m: Record<string, string> | null;

  if (path === '/') page = <Today ctx={ctx} />;
  else if (path === '/session') {
    immersive = true;
    page = session ? (
      <QuestionSession
        spec={session.spec}
        stats={stats}
        onStatsChange={setStats}
        onExit={exitSession}
        exitLabel={session.fromLabel}
      />
    ) : (
      <Redirect to="/practice" />
    );
  } else if (path === '/learn') page = <LearnHome ctx={ctx} />;
  else if (path === '/learn/topics') page = <TopicsPage ctx={ctx} />;
  else if (path === '/learn/plates') page = <PlatesPage ctx={ctx} />;
  else if (path === '/learn/scans') page = <ScansPage ctx={ctx} />;
  else if (path === '/learn/findings') page = <FindingsPage ctx={ctx} />;
  else if (path === '/learn/order') page = <OrderPage ctx={ctx} />;
  else if ((m = match('/learn/window/:id', path))) page = <WindowPage ctx={ctx} id={m.id} />;
  else if ((m = match('/learn/topic/:id', path))) page = <TopicPage ctx={ctx} id={m.id} />;
  else if ((m = match('/learn/view/:id', path))) page = <ViewPage ctx={ctx} id={m.id} />;
  else if ((m = match('/scanning/study/:id', path))) page = <ViewPage ctx={ctx} id={m.id} />;
  else if (path === '/learn/3d' || path === '/learn/3d/quiz') {
    const quiz = path === '/learn/3d/quiz';
    immersive = quiz;
    page = (
      <Suspense fallback={<Heart3DSkeleton />}>
        <Heart3D
          quiz={quiz}
          onStartQuiz={() => navigate('/learn/3d/quiz')}
          onEndQuiz={() => goBack('/learn/3d')}
          onStatsChange={setStats}
          onFlowStatsChange={setFlowStats}
        />
      </Suspense>
    );
  } else if (path === '/practice') page = <PracticeHome ctx={ctx} />;
  else if (path === '/practice/exam') {
    page = (
      <ExamSetup
        onStart={(config) => {
          setExam({ config, run: Date.now() });
          navigate('/practice/exam/run');
        }}
      />
    );
  } else if (path === '/practice/exam/run') {
    immersive = true;
    page = exam ? (
      <ExamRun
        key={exam.run}
        config={exam.config}
        ctx={ctx}
        onExit={() => navigate('/practice', { replace: true })}
        onAgain={() => setExam({ ...exam, run: Date.now() })}
      />
    ) : (
      <Redirect to="/practice/exam" />
    );
  }
  else if ((m = match('/practice/view/:id', path))) page = <ViewSetup ctx={ctx} id={m.id} />;
  else if ((m = match('/scanning/console/:id', path))) page = <ViewSetup ctx={ctx} id={m.id} />;
  else if ((m = match('/practice/label/:id', path))) {
    const d = diagramById(m.id);
    immersive = true;
    page = d ? (
      <LabelAll diagram={d} onStatsChange={setStats} onExit={() => goBack(`/learn/view/${d.id}`)} exitLabel="Back" />
    ) : (
      <NotFound />
    );
  } else if (path === '/practice/test/match') {
    immersive = true;
    page = <MatchPairs stats={stats} onStatsChange={setStats} onExit={() => goBack('/practice')} exitLabel="Back to Practice" />;
  } else if ((m = match('/practice/test/:id', path))) page = <TestSetup ctx={ctx} id={m.id} />;
  else if (path === '/scanning') page = <ScanningHome ctx={ctx} />;
  else if ((m = match('/scanning/procedure/:id', path))) {
    immersive = true;
    page = <ProcedurePage ctx={ctx} id={m.id} />;
  } else if (path === '/progress') page = <ProgressPage ctx={ctx} />;
  else if (path === '/practice/weak') page = <WeakSpotsPage ctx={ctx} />;
  else page = <NotFound />;

  return (
    <Shell path={path} immersive={immersive}>
      {page}
    </Shell>
  );
}

function Redirect({ to }: { to: string }) {
  // After a reload mid-session there is nothing to resume, so go back to
  // where sessions are started.
  useEffect(() => navigate(to, { replace: true }), [to]);
  return null;
}
