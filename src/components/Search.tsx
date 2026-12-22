import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, ListOrdered, Monitor, PanelsTopLeft, Search as SearchIcon, Settings, SlidersHorizontal, X } from 'lucide-react';
import { hueStyle } from '../content';
import { CustomIcon } from '../icons';
import { reducedMotion } from '../motion';
import { navigateTo } from '../router';
import {
  clearRecent,
  highlight,
  KIND_LABELS,
  recentEntries,
  rememberEntry,
  search,
  type SearchEntry,
  type SearchKind,
} from '../search';

const KIND_ICONS: Partial<Record<SearchKind, typeof Monitor>> = {
  control: SlidersHorizontal,
  console: Monitor,
  procedure: ListOrdered,
  page: PanelsTopLeft,
  setting: Settings,
};

const SUGGESTIONS = ['mitral valve', 'PLAX', 'Freeze', 'back up'];

const phone = () => window.matchMedia('(max-width: 599px)').matches;

function EntryIcon({ entry }: { entry: SearchEntry }) {
  const Icon = KIND_ICONS[entry.kind];
  return (
    <span className="idwell search-well" style={hueStyle(entry.hue)} aria-hidden="true">
      {entry.icon ? <CustomIcon name={entry.icon} size={20} /> : Icon ? <Icon /> : <CustomIcon name="heart" size={20} />}
    </span>
  );
}

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlight(text, query).map((run, i) => (run.hit ? <mark key={i}>{run.text}</mark> : <span key={i}>{run.text}</span>))}
    </>
  );
}

/** Search everything. On a phone it opens full screen, spreading out of the
 *  search button in the top bar; elsewhere it is a panel near the top of the
 *  window. Arrow keys move through the results and Enter opens one. */
export function SearchDialog({ origin, onClose }: { origin: HTMLElement | null; onClose: () => void }) {
  const [d, setD] = useState<HTMLDialogElement | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState(recentEntries);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;

  const results = useMemo(() => search(query), [query]);
  const typed = query.trim().length > 0;
  const list: SearchEntry[] = typed ? results : recent;

  // A layout effect, so this happens within the tap that opened it: iOS only
  // raises the keyboard for a focus made during the tap.
  useLayoutEffect(() => {
    if (!d) return;
    d.showModal();
    // showModal focuses the first button (the back arrow on a phone).
    input.current?.focus();
    if (reducedMotion()) return;
    const o = origin?.getBoundingClientRect();
    if (phone()) {
      // Spread out from the button that was tapped.
      const at = o ? `${o.left + o.width / 2}px ${o.top + o.height / 2}px` : '100% 0';
      d.animate([{ clipPath: `circle(20px at ${at})` }, { clipPath: `circle(150vmax at ${at})` }], {
        duration: 320,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    } else {
      const r = d.getBoundingClientRect();
      const transformOrigin = o ? `${o.left + o.width / 2 - r.left}px ${o.top + o.height / 2 - r.top}px` : '50% 0';
      d.animate(
        [
          { opacity: 0, transform: 'scale(0.96)', transformOrigin },
          { opacity: 1, transform: 'none', transformOrigin },
        ],
        { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
    }
  }, [d, origin]);

  // Keep the highlighted result in view as the arrow keys move it.
  useEffect(() => {
    document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
    // optionId only joins strings.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const open = (entry: SearchEntry) => {
    rememberEntry(entry.id);
    d?.close();
    navigateTo(entry.to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!list.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (a + step + list.length) % list.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const entry = list[active] ?? list[0];
      if (entry) open(entry);
    }
  };

  const setText = (text: string) => {
    setQuery(text);
    setActive(0);
  };

  let body: ReactNode;
  if (list.length) {
    body = (
      <>
        {!typed && (
          <div className="search-sectionhead">
            <h2 className="eyebrow">Recent</h2>
            <button
              type="button"
              className="linkbtn small"
              onClick={() => {
                clearRecent();
                setRecent([]);
              }}
            >
              Clear
            </button>
          </div>
        )}
        <ul className="search-list" id={listId} role="listbox" aria-label={typed ? 'Results' : 'Recent'}>
          {list.map((entry, i) => (
            <li
              key={entry.id}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              className="search-opt"
              onMouseMove={() => i !== active && setActive(i)}
              onClick={() => open(entry)}
            >
              <EntryIcon entry={entry} />
              <span className="search-text">
                <span className="search-title">{typed ? <Marked text={entry.title} query={query} /> : entry.title}</span>
                <span className="search-sub">
                  <span className="search-kind">{KIND_LABELS[entry.kind]}</span> · {entry.sub}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </>
    );
  } else if (typed) {
    body = (
      <p className="search-empty muted">
        Nothing matches “{query.trim()}”. Try a structure, an abbreviation such as PLAX or LV, or a control such as Freeze.
      </p>
    );
  } else {
    body = (
      <div className="search-empty">
        <p className="muted">Search structures, views, console controls, procedures, the 3D heart and settings.</p>
        <p className="muted">
          Try{' '}
          {SUGGESTIONS.map((s, i) => (
            <span key={s}>
              <button type="button" className="linkbtn" onClick={() => setText(s)}>
                {s}
              </button>
              {i < SUGGESTIONS.length - 2 ? ', ' : i === SUGGESTIONS.length - 2 ? ' or ' : '.'}
            </span>
          ))}
        </p>
      </div>
    );
  }

  return (
    <dialog
      ref={setD}
      className="searchdlg"
      aria-label="Search"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === d) d?.close();
      }}
    >
      <div className="search-head">
        <button type="button" className="search-back iconbtn ghost" onClick={() => d?.close()} aria-label="Close search">
          <ArrowLeft aria-hidden="true" />
        </button>
        <SearchIcon className="search-glass" aria-hidden="true" />
        <input
          ref={input}
          className="search-input"
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Search"
          aria-label="Search"
          role="combobox"
          aria-expanded={list.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={list.length ? optionId(active) : undefined}
          value={query}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button type="button" className="iconbtn ghost" onClick={() => setText('')} aria-label="Clear the search">
            <X aria-hidden="true" />
          </button>
        )}
        <button type="button" className="search-esc" onClick={() => d?.close()}>
          Esc
        </button>
      </div>
      <div className="search-body">{body}</div>
      <p className="visually-hidden" role="status">
        {typed ? (results.length ? `${results.length}${results.length === 40 ? ' or more' : ''} results` : 'No results') : ''}
      </p>
      <div className="search-foot" aria-hidden="true">
        <span>
          <kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> to move
        </span>
        <span>
          <kbd className="kbd">Enter</kbd> to open
        </span>
        <span>
          <kbd className="kbd">Esc</kbd> to close
        </span>
      </div>
    </dialog>
  );
}

/** "/" or Ctrl/⌘ K opens search, unless something is being typed. */
export function useSearchShortcut(enabled: boolean, open: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      const slash = e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing;
      const modK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      if (!slash && !modK) return;
      e.preventDefault();
      open();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, open]);
}
