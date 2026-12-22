import { useEffect, useId, useState, type ReactNode, type RefObject } from 'react';
import { X } from 'lucide-react';
import { reducedMotion } from '../motion';

/** A modal dialog: a sheet that rises from the bottom on a phone, a card that
 *  grows out of the control that opened it elsewhere. Esc, the close button
 *  and a click on the backdrop all close it. */
export function Sheet({
  title,
  origin,
  onClose,
  children,
}: {
  title: ReactNode;
  /** The control that opened it, for the grow animation. */
  origin?: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Gets `close`, which animates nothing and simply closes. */
  children: (close: () => void) => ReactNode;
}) {
  // Held in state, not a ref, because `close` is handed to the children
  // while rendering.
  const [d, setD] = useState<HTMLDialogElement | null>(null);
  const id = useId();
  const close = () => d?.close();

  useEffect(() => {
    if (!d) return;
    d.showModal();
    if (reducedMotion()) return;
    if (window.matchMedia('(max-width: 599px)').matches) {
      d.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
    } else {
      const o = origin?.current?.getBoundingClientRect();
      const r = d.getBoundingClientRect();
      const transformOrigin = o ? `${o.left + o.width / 2 - r.left}px ${o.top + o.height / 2 - r.top}px` : 'center';
      d.animate(
        [
          { opacity: 0, transform: 'scale(0.9)', transformOrigin },
          { opacity: 1, transform: 'none', transformOrigin },
        ],
        { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
    }
  }, [d, origin]);

  return (
    <dialog
      ref={setD}
      className="sheet"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={(e) => {
        // A click on the dimmed backdrop lands on the dialog element itself.
        if (e.target === d) close();
      }}
    >
      <div className="sheet-head">
        <h2 className="heading" id={`${id}-title`}>
          {title}
        </h2>
        <button type="button" className="iconbtn" onClick={close} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>
      {children(close)}
    </dialog>
  );
}
