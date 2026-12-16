import type { EchoMeta } from '../types';

/** How a view is obtained — the header block of the worksheet it came from. */
export function EchoCard({ echo }: { echo: EchoMeta }) {
  return (
    <dl className="echocard">
      <dt>Window</dt>
      <dd>{echo.window}</dd>
      <dt>Probe</dt>
      <dd>{echo.position}</dd>
      <dt>Marker</dt>
      <dd>{echo.marker}</dd>
      {echo.howTo && (
        <>
          <dt>From</dt>
          <dd>{echo.howTo}</dd>
        </>
      )}
    </dl>
  );
}
