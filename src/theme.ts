import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { revealFrom } from './motion';

export type ThemePref = 'system' | 'dark' | 'light';

const KEY = 'cardiac-anatomy-quiz.theme';
const EVENT = 'app:theme';
const lightQuery = () => window.matchMedia('(prefers-color-scheme: light)');

function load(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'dark' || v === 'light' ? v : 'system';
  } catch {
    return 'system';
  }
}

const resolved = (pref: ThemePref) => (pref === 'dark' || (pref === 'system' && !lightQuery().matches) ? 'dark' : 'light');

function apply(pref: ThemePref) {
  const dark = resolved(pref) === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#f5f5f3');
}

/** The saved preference, and a setter that saves and applies it. With
 *  "system" the page follows the device, including a change while open.
 *  Pass the control that was used, and the new theme grows from it. */
export function useTheme(): [ThemePref, (p: ThemePref, origin?: Element | null) => void] {
  const [pref, setPref] = useState<ThemePref>(load);

  // Every switch on the page shares one setting.
  useEffect(() => {
    const sync = () => setPref(load());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  useEffect(() => {
    apply(pref);
    if (pref !== 'system') return;
    const q = lightQuery();
    const onChange = () => apply('system');
    q.addEventListener('change', onChange);
    return () => q.removeEventListener('change', onChange);
  }, [pref]);

  const set = (p: ThemePref, origin?: Element | null) => {
    try {
      localStorage.setItem(KEY, p);
    } catch {
      // Private browsing: the choice lasts for this visit only.
    }
    const commit = () => {
      apply(p);
      // Every switch shows the new choice in the same frame as the colours.
      flushSync(() => {
        setPref(p);
        window.dispatchEvent(new Event(EVENT));
      });
    };
    if (resolved(p) === document.documentElement.dataset.theme) commit();
    else revealFrom(origin, commit);
  };
  return [pref, set];
}
