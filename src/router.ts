import { useEffect, useState, type MouseEvent } from 'react';

/** A very small path router. Routes are real URLs, so the back button,
 *  refresh and shared links all work; Cloudflare serves index.html for any
 *  path (single-page-application fallback in wrangler.jsonc). */

const EVENT = 'app:navigate';

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (to === window.location.pathname + window.location.search) return;
  if (opts.replace) window.history.replaceState({ app: true }, '', to);
  else window.history.pushState({ app: true }, '', to);
  window.dispatchEvent(new Event(EVENT));
  window.scrollTo(0, 0);
}

/** Back within the app when there is somewhere to go back to, otherwise to
 *  the given parent route — a page opened from a shared link has no history. */
export function goBack(fallback: string) {
  if (window.history.state?.app) window.history.back();
  else navigate(fallback, { replace: true });
}

/** A value read from the location, kept current as the app navigates. */
function useLocation<T>(read: () => T): T {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const update = () => setValue(read);
    window.addEventListener('popstate', update);
    window.addEventListener(EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(EVENT, update);
    };
    // `read` is a fresh function each render; it only ever reads the location.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}

export function usePath(): string {
  return useLocation(() => window.location.pathname);
}

/** One `?name=` parameter of the current URL. */
export function useQueryParam(name: string): string | null {
  return useLocation(() => new URLSearchParams(window.location.search).get(name));
}

/** Navigate to a path that may end in `#id`, then bring that element into
 *  view once the page has drawn it. */
export function navigateTo(to: string) {
  const [path, hash] = to.split('#');
  navigate(path);
  if (!hash) return;
  let tries = 0;
  const find = () => {
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    else if (++tries < 20) requestAnimationFrame(find);
  };
  requestAnimationFrame(find);
}

/** Click handler for an <a href>: plain clicks route in-app, modified
 *  clicks (new tab, etc.) are left to the browser. */
export function linkTo(to: string) {
  return {
    href: to,
    onClick: (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(to);
    },
  };
}

/** Matches `/a/:b/c` style patterns; returns the params or null. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean);
  const s = path.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) out[p[i].slice(1)] = decodeURIComponent(s[i]);
    else if (p[i] !== s[i]) return null;
  }
  return out;
}
