/** Small motion helpers shared by the whole app. Every one of them steps
 *  aside when the device asks for reduced motion. */

export function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The squash a toggle gives when it changes: pressed flat, a small
 *  rebound, then still. Run from a click, so nothing bounces on load. */
export function squash(el: Element) {
  if (reducedMotion() || !(el instanceof HTMLElement)) return;
  el.animate(
    [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.04, 0.9)', offset: 0.3 },
      { transform: 'scale(0.98, 1.03)', offset: 0.65 },
      { transform: 'scale(1, 1)' },
    ],
    { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
  );
}

/** Toggles everywhere squash when chosen: option buttons, segmented
 *  controls and the theme switch. One listener covers every page. */
const TOGGLES = '.opt, .seg button, .theme-toggle';
export function installToggleSquash() {
  document.addEventListener('click', (e) => {
    // A click on a label also clicks its input; squash once, for the label.
    if ((e.target as Element | null)?.tagName === 'INPUT') return;
    const el = (e.target as Element | null)?.closest?.(TOGGLES);
    if (el && !(el as HTMLButtonElement).disabled) squash(el);
  });
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

/** Run a change to the whole page as a circle that grows from `origin`
 *  (the control that asked for it). Without View Transitions support, or
 *  with reduced motion, the change is simply made. */
export function revealFrom(origin: Element | null | undefined, update: () => void) {
  const doc = document as ViewTransitionDoc;
  if (!doc.startViewTransition || reducedMotion()) {
    update();
    return;
  }
  const box = origin?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
  const y = box ? box.top + box.height / 2 : 0;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const t = doc.startViewTransition(update);
  t.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(0.2, 0, 0, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {
      // A skipped transition still applies the change.
    });
}
