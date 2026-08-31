import type { Diagram } from '../types';

/** CC BY requires the credit to travel with the image, so it sits under every
 *  diagram rather than being tucked away on an about page. */
export function Credit({ diagram }: { diagram: Diagram }) {
  if (!diagram.attribution) return null;
  const { text, href, license } = diagram.attribution;
  return (
    <div className="credit">
      {text} ·{' '}
      <a href={href} target="_blank" rel="noreferrer noopener">
        source
      </a>{' '}
      · {license}
    </div>
  );
}
