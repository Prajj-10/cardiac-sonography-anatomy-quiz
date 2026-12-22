import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, ChartNoAxesColumn, ChevronRight, House, Monitor, Moon, Search, Sun, SunMoon, Target } from 'lucide-react';
import { linkTo } from '../router';
import { useTheme, type ThemePref } from '../theme';
import { CustomIcon } from '../icons';
import { hueStyle, type Hue } from '../content';
import { InstallButton } from './InstallApp';
import { UpdateNotice } from './UpdateNotice';
import { SearchDialog, useSearchShortcut } from './Search';

const TABS = [
  { to: '/', label: 'Today', icon: House },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/practice', label: 'Practice', icon: Target },
  { to: '/scanning', label: 'Scanning', icon: Monitor },
  { to: '/progress', label: 'Progress', icon: ChartNoAxesColumn },
];

function activeTab(path: string): string {
  if (path === '/') return '/';
  if (path.startsWith('/scanning')) return '/scanning';
  if (path.startsWith('/practice') || path === '/session') return '/practice';
  if (path.startsWith('/learn')) return '/learn';
  if (path.startsWith('/progress')) return '/progress';
  return '';
}

const THEME_ORDER: ThemePref[] = ['system', 'dark', 'light'];
const THEME_INFO: Record<ThemePref, { label: string; Icon: typeof Sun }> = {
  system: { label: 'System', Icon: SunMoon },
  dark: { label: 'Scan room (dark)', Icon: Moon },
  light: { label: 'Study (light)', Icon: Sun },
};

/** The highlight behind the current tab. It is one element that glides
 *  from tab to tab, rather than a highlight on each tab that switches. It
 *  sits behind the icon (`--glide-target: pill`) or, on the wide rail,
 *  behind the whole row (`--glide-target: tab`). */
function Glide({ current }: { current: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    const nav = el?.parentElement;
    if (!el || !nav) return;
    const place = (animate: boolean) => {
      const tab = nav.querySelector<HTMLElement>('.tab[aria-current="page"]');
      if (!tab) {
        el.style.opacity = '0';
        return;
      }
      const wide = getComputedStyle(el).getPropertyValue('--glide-target').trim() === 'tab';
      const target = (wide ? tab : tab.querySelector<HTMLElement>('.pill')) ?? tab;
      const n = nav.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      el.classList.toggle('still', !animate);
      el.style.transform = `translate(${t.left - n.left - nav.clientLeft}px, ${t.top - n.top - nav.clientTop}px)`;
      el.style.width = `${t.width}px`;
      el.style.height = `${t.height}px`;
      el.style.opacity = '1';
    };
    // The first placement and any resize jump straight there; a change of
    // tab glides.
    place(placed.current);
    placed.current = true;
    // An observer reports once as soon as it starts; only a real change of
    // size should re-place without the glide.
    let size = `${nav.offsetWidth}x${nav.offsetHeight}`;
    const observer = new ResizeObserver(() => {
      const next = `${nav.offsetWidth}x${nav.offsetHeight}`;
      if (next === size) return;
      size = next;
      place(false);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [current]);
  return <span className="glide" ref={ref} aria-hidden="true" />;
}

/** The frame around every page: a bottom tab bar on phones, a rail on wider
 *  windows. A running session is immersive: the navigation steps aside and
 *  the session's own close button is the way out. */
export function Shell({ path, immersive, children }: { path: string; immersive: boolean; children: ReactNode }) {
  const [theme, setTheme] = useTheme();
  const current = activeTab(path);
  const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
  const ThemeIcon = THEME_INFO[theme].Icon;
  // Search is open when this is not undefined; it holds the button it opened
  // from, if any, for the opening animation.
  const [searchFrom, setSearchFrom] = useState<HTMLElement | null | undefined>(undefined);
  const railSearch = useRef<HTMLButtonElement>(null);
  const openFromKeys = useCallback(() => {
    const rail = railSearch.current;
    setSearchFrom(rail && rail.offsetParent ? rail : null);
  }, []);
  useSearchShortcut(!immersive && searchFrom === undefined, openFromKeys);

  return (
    <div className={`shell${immersive ? ' immersive' : ''}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {!immersive && (
        <nav className="rail" aria-label="Main">
          <a className="brand" {...linkTo('/')} aria-label="Cardiac anatomy drill, Today">
            <CustomIcon name="heart" size={26} />
            <span>Cardiac anatomy drill</span>
          </a>
          <button
            ref={railSearch}
            type="button"
            className="tab railsearch"
            onClick={(e) => setSearchFrom(e.currentTarget)}
            aria-keyshortcuts="/ Control+K Meta+K"
          >
            <span className="pill">
              <Search aria-hidden="true" />
            </span>
            <span className="tablabel">Search</span>
            <kbd className="kbd" aria-hidden="true">
              /
            </kbd>
          </button>
          <Glide current={current} />
          {TABS.map(({ to, label, icon: Icon }) => (
            <a key={to} className="tab" {...linkTo(to)} aria-current={current === to ? 'page' : undefined}>
              <span className="pill">
                <Icon aria-hidden="true" />
              </span>
              <span className="tablabel">{label}</span>
            </a>
          ))}
          <div className="rail-tools">
            <InstallButton />
            <button
              className="iconbtn theme-toggle"
              onClick={(e) => setTheme(nextTheme, e.currentTarget)}
              aria-label={`Theme: ${THEME_INFO[theme].label}. Switch to ${THEME_INFO[nextTheme].label}`}
              title={`Theme: ${THEME_INFO[theme].label}`}
            >
              <ThemeIcon key={theme} className="swap-in" aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}

      <div className="shell-main">
        {!immersive && (
          <header className="mobilebar">
            <a className="brand" {...linkTo('/')}>
              <CustomIcon name="heart" size={24} />
              <span>Cardiac anatomy drill</span>
            </a>
            <div className="bar-tools">
              <button className="iconbtn" onClick={(e) => setSearchFrom(e.currentTarget)} aria-label="Search">
                <Search aria-hidden="true" />
              </button>
              <InstallButton />
              <button
                className="iconbtn theme-toggle"
                onClick={(e) => setTheme(nextTheme, e.currentTarget)}
                aria-label={`Theme: ${THEME_INFO[theme].label}. Switch to ${THEME_INFO[nextTheme].label}`}
              >
                <ThemeIcon key={theme} className="swap-in" aria-hidden="true" />
              </button>
            </div>
          </header>
        )}
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        {!immersive && (
          <footer className="footer">
            <p className="footer-dedication">Made by Prajj, for Deepti ❤️</p>
            <p className="footer-credit">Built with Claude Opus 5.5</p>
          </footer>
        )}
        <UpdateNotice hidden={immersive} />
      </div>

      {searchFrom !== undefined && !immersive && <SearchDialog origin={searchFrom} onClose={() => setSearchFrom(undefined)} />}

      {!immersive && (
        <nav className="tabbar" aria-label="Main">
          <Glide current={current} />
          {TABS.map(({ to, label, icon: Icon }) => (
            <a key={to} className="tab" {...linkTo(to)} aria-current={current === to ? 'page' : undefined}>
              <span className="pill">
                <Icon aria-hidden="true" />
              </span>
              {label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}

/** The heading block of a page: an optional way back, an eyebrow naming the
 *  parent, the title and a line under it. */
export function PageHeader({
  eyebrow,
  title,
  lede,
  back,
  actions,
  icon,
  hue,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  back?: { to: string; label: string };
  actions?: ReactNode;
  /** An identity icon beside the title, in the page's colour. */
  icon?: ReactNode;
  hue?: Hue;
}) {
  const heading = (
    <>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1 className="display">{title}</h1>
    </>
  );
  return (
    <header className="pagehead" style={hueStyle(hue)}>
      {back && (
        <a className="backlink" {...linkTo(back.to)}>
          <ArrowLeft aria-hidden="true" />
          {back.label}
        </a>
      )}
      {icon ? (
        <div className="pagehead-id">
          <span className="idwell lg" aria-hidden="true">
            {icon}
          </span>
          <div>{heading}</div>
        </div>
      ) : (
        heading
      )}
      {lede && <p className="lede">{lede}</p>}
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="section">
      <div className="sectionhead">
        <h2 className="heading">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A link card: thumbnail, eyebrow, title, meta and either a progress ring
 *  or a chevron. The whole card is the link. */
export function LinkCard({
  to,
  onClick,
  thumb,
  eyebrow,
  title,
  meta,
  aside,
  hue,
}: {
  to?: string;
  onClick?: () => void;
  thumb?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
  /** Identity colour: tints the thumbnail well and any ring inside. */
  hue?: Hue;
}) {
  const body = (
    <>
      {thumb && <div className={hue ? 'thumb idwell' : 'thumb'}>{thumb}</div>}
      <div className="cardtext">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h3 className="cardtitle">{title}</h3>
        {meta && <p className="cardmeta">{meta}</p>}
      </div>
      <div className="cardaside">{aside ?? <ChevronRight aria-hidden="true" className="faint" />}</div>
    </>
  );
  if (to) {
    return (
      <a className="card linkcard" style={hueStyle(hue)} {...linkTo(to)}>
        {body}
      </a>
    );
  }
  return (
    <button className="card linkcard" style={hueStyle(hue)} onClick={onClick}>
      {body}
    </button>
  );
}
