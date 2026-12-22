import { useState } from 'react';
import { Moon, Sun, SunMoon, Trash2 } from 'lucide-react';
import type { AppContext } from '../App';
import { linkTo } from '../router';
import { loadSessions, loadStats, loadWorkflowStats, masteryOf, resetProgress } from '../storage';
import { hueStyle, plates, TOPICS, topicLabel, topicUnits, windows, type Hue } from '../content';
import { ALL_HEART_UNIT_IDS, HEART_DIAGRAM_ID } from '../data/heart3dQuiz';
import { workflows } from '../data/workflows';
import { useTheme, type ThemePref } from '../theme';
import { PageHeader, Section } from '../components/Shell';
import { Ring } from '../components/session';
import { HoldButton } from '../components/motion';
import { InstallApp } from '../components/InstallApp';
import { AppVersion } from '../components/UpdateNotice';
import { BackupRestore } from '../components/Backup';
import { OfflineCopy } from '../components/OfflineCopy';
import { ReportLink } from '../components/ReportProblem';
import { mastery } from './shared';
import type { RegionGroup } from '../types';

const THEMES: { id: ThemePref; label: string; Icon: typeof Sun }[] = [
  { id: 'system', label: 'System', Icon: SunMoon },
  { id: 'dark', label: 'Scan room', Icon: Moon },
  { id: 'light', label: 'Study', Icon: Sun },
];

function Bar({ label, value, to, hue }: { label: string; value: number; to?: string; hue?: Hue }) {
  const pct = Math.round(value * 100);
  const body = (
    <>
      <span className="barlabel">
        {hue && <i className="dot" aria-hidden="true" />}
        {label}
      </span>
      <span className="bartrack" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </span>
      <span className="figure">{pct}%</span>
    </>
  );
  return to ? (
    <a className="barrow link" style={hueStyle(hue)} {...linkTo(to)} aria-label={`${label}: ${pct}% mastered`}>
      {body}
    </a>
  ) : (
    <div className="barrow" style={hueStyle(hue)} aria-label={`${label}: ${pct}% mastered`}>
      {body}
    </div>
  );
}

export function ProgressPage({ ctx }: { ctx: AppContext }) {
  const { stats } = ctx;
  const [theme, setTheme] = useTheme();
  const [sessions, setSessions] = useState(() => loadSessions().slice().reverse());
  const allViews = windows.flatMap((w) => w.diagrams);
  const overall = mastery(stats, [...allViews, ...plates]);
  const heart = masteryOf(stats, HEART_DIAGRAM_ID, ALL_HEART_UNIT_IDS);

  const topicMastery = (t: RegionGroup) => {
    const units = topicUnits(t);
    if (!units.length) return 0;
    return units.filter((u) => (stats[`${u.diagram.id}/${u.region.id}`]?.streak ?? 0) >= 2).length / units.length;
  };

  return (
    <div className="page">
      <PageHeader
        title="Progress"
        lede="A structure counts as mastered once it has been answered correctly twice in a row without a hint."
      />

      <div className="card overview">
        <Ring value={overall} size={96} />
        <div>
          <h2 className="title">{Math.round(overall * 100)}% mastered</h2>
          <p className="muted">Across every echo view and illustrated plate.</p>
        </div>
      </div>

      <div className="grid two">
        <Section title="By window">
          <div className="card bars">
            {windows.map((w) => (
              <Bar key={w.id} label={w.title} value={mastery(stats, w.diagrams)} to={`/learn/window/${w.id}`} hue={w.hue} />
            ))}
            <Bar label="Illustrated plates" value={mastery(stats, plates)} to="/learn/plates" hue="slate" />
            <Bar label="3D heart" value={heart} to="/learn/3d" hue="orchid" />
          </div>
        </Section>
        <Section title="By topic">
          <div className="card bars">
            {TOPICS.map((t) => (
              <Bar key={t.id} label={topicLabel(t.id)} value={topicMastery(t.id)} to={`/learn/topic/${t.id}`} hue={t.hue} />
            ))}
          </div>
        </Section>
      </div>

      <Section title="Procedures">
        <ul className="list card">
          {workflows.map((w) => {
            const s = ctx.flowStats[w.id];
            return (
              <li key={w.id} className="listrow">
                <span>{w.name}</span>
                <span className="faint small">
                  {s
                    ? `${s.runs} run${s.runs === 1 ? '' : 's'} · best: ${s.bestMisses === 0 ? 'no errors' : `${s.bestMisses} incorrect`}`
                    : 'Not started'}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Session history">
        {sessions.length === 0 ? (
          <p className="muted">No sessions yet. Finished sessions are listed here.</p>
        ) : (
          <ul className="list card">
            {sessions.slice(0, 20).map((s) => (
              <li key={s.at} className="listrow">
                <span>
                  {s.title}
                  <span className="faint small"> · {new Date(s.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                </span>
                <span className="figure">
                  {s.correct} / {s.total}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Settings">
        <div className="card setup">
          <fieldset id="settings-theme">
            <legend className="eyebrow">Theme</legend>
            <div className="seg" role="radiogroup" aria-label="Theme">
              {THEMES.map(({ id, label, Icon }) => (
                <button key={id} role="radio" aria-checked={theme === id} onClick={(e) => setTheme(id, e.currentTarget)}>
                  <Icon aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <p className="faint small">Scan room is dark, for dim rooms. Study is light. System follows your device.</p>
          </fieldset>
          <fieldset id="settings-app">
            <legend className="eyebrow">App</legend>
            <InstallApp />
            <AppVersion />
            <OfflineCopy />
          </fieldset>
          <fieldset id="settings-feedback">
            <legend className="eyebrow">Feedback</legend>
            <p className="muted small">
              Found a wrong answer, a misplaced outline or something that doesn't work? Reports go straight to the developer. Every question
              also has its own report link once you've answered it.
            </p>
            <div>
              <ReportLink context={{ where: 'Settings (general report)' }} />
            </div>
          </fieldset>
          <fieldset id="settings-progress">
            <legend className="eyebrow">Your progress</legend>
            <BackupRestore
              onRestored={() => {
                ctx.setStats(loadStats());
                ctx.setFlowStats(loadWorkflowStats());
                setSessions(loadSessions().slice().reverse());
              }}
            />
          </fieldset>
          <fieldset id="settings-reset">
            <legend className="eyebrow">Reset</legend>
            <HoldButton
              doneLabel="Progress reset"
              hint="Press and hold to confirm. This deletes every score and session on this device and cannot be undone."
              onConfirm={() => {
                resetProgress();
                ctx.setStats({});
                ctx.setFlowStats({});
                setSessions([]);
              }}
            >
              <Trash2 aria-hidden="true" />
              Hold to reset all progress
            </HoldButton>
          </fieldset>
        </div>
      </Section>
    </div>
  );
}
