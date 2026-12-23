import { useMemo } from 'react';
import { BookOpen, Box, Play } from 'lucide-react';
import type { AppContext } from '../App';
import { linkTo } from '../router';
import { weakItems, weakSession, type WeakItem, type WeakKind } from '../practice';
import { PageHeader, Section } from '../components/Shell';

const GROUPS: { kinds: WeakKind[]; title: string }[] = [
  { kinds: ['structure'], title: 'Structures on echo views and plates' },
  { kinds: ['view', 'window'], title: 'Recognising views and windows' },
  { kinds: ['skill'], title: 'Scanning skills' },
  { kinds: ['console'], title: 'Console controls' },
  { kinds: ['heart'], title: '3D heart' },
];

/** How long ago, in words: "today", "yesterday", "5 days ago". */
function ago(at: number) {
  const days = Math.floor((Date.now() - at) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** Everything answered at least twice and mostly wrong, worst first. A
 *  structure leaves the list once it is answered right three times in a row. */
export function WeakSpotsPage({ ctx }: { ctx: AppContext }) {
  const items = useMemo(() => weakItems(ctx.stats), [ctx.stats]);
  const practisable = items.filter((i) => i.kind !== 'heart').length;

  return (
    <div className="page">
      <PageHeader
        back={{ to: '/practice', label: 'Practice' }}
        title="Weak spots"
        lede="What you miss most often, worst first. Anything answered at least twice with less than 70% right is listed here until you answer it right three times in a row."
        actions={
          practisable > 0 && (
            <button className="btn btn-primary" onClick={() => ctx.start(weakSession(20), 'Back to Weak spots')}>
              <Play aria-hidden="true" />
              {practisable > 20 ? 'Practise the worst 20' : `Practise ${practisable === 1 ? 'it' : `all ${practisable}`}`}
            </button>
          )
        }
      />

      {items.length === 0 ? (
        <div className="card empty">
          <h2 className="heading">No weak spots right now</h2>
          <p className="muted">
            Once you have answered a structure at least twice and missed it more often than not, it appears here, so you can practise
            exactly what you find hard.
          </p>
          <a className="btn btn-secondary" {...linkTo('/practice')}>
            Back to Practice
          </a>
        </div>
      ) : (
        GROUPS.map((g) => {
          const rows = items.filter((i) => g.kinds.includes(i.kind));
          if (rows.length === 0) return null;
          return (
            <Section
              key={g.title}
              title={g.title}
              action={
                g.kinds.includes('heart') ? (
                  <a className="textlink" {...linkTo('/learn/3d')}>
                    Practise on the 3D heart
                  </a>
                ) : undefined
              }
            >
              <ul className="list card">
                {rows.map((item) => (
                  <WeakRow key={item.key} item={item} />
                ))}
              </ul>
            </Section>
          );
        })
      )}
    </div>
  );
}

function WeakRow({ item }: { item: WeakItem }) {
  const { stat } = item;
  const pct = Math.round((stat.correct / stat.seen) * 100);
  const Icon = item.kind === 'heart' ? Box : BookOpen;
  return (
    <li>
      <a className="listrow link weakrow" {...linkTo(item.studyPath)} aria-label={`${item.name}, ${item.where}. ${stat.correct} of ${stat.seen} right. Study it.`}>
        <span className="weakname">
          <span className="rowtitle">{item.name}</span>
          <span className="faint small">
            {item.where} · {stat.correct} of {stat.seen} right · last {ago(stat.lastSeen)}
          </span>
        </span>
        <span className="bartrack weakbar" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </span>
        <Icon aria-hidden="true" className="faint" />
      </a>
    </li>
  );
}
