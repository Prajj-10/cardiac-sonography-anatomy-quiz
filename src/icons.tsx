/* Custom icons for what Lucide does not cover: the scanning windows, the
   anatomy and the view planes. Drawn on Lucide's 24px grid with a 2px round
   stroke and currentColor, so they sit beside Lucide icons unchanged. They
   share one frontal heart (patient's left on the viewer's right, apex at the
   bottom right); a window icon puts a dot where the probe sits. */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const BODIES = {
  "window-parasternal": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M10.6 8.8C10.4 5.8 11.8 3.8 14 3.8C15.8 3.8 17 5 17.2 6.6\"/><path d=\"M7 9.2V5.6\"/><circle cx=\"11\" cy=\"13.6\" r=\"3.4\" stroke-width=\"1.5\"/><circle cx=\"11\" cy=\"13.6\" r=\"1.7\" fill=\"currentColor\"/>",
  "window-apical": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M10.6 8.8C10.4 5.8 11.8 3.8 14 3.8C15.8 3.8 17 5 17.2 6.6\"/><path d=\"M7 9.2V5.6\"/><circle cx=\"21.6\" cy=\"22.4\" r=\"1.7\" fill=\"currentColor\"/>",
  "window-subcostal": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M10.6 8.8C10.4 5.8 11.8 3.8 14 3.8C15.8 3.8 17 5 17.2 6.6\"/><path d=\"M7 9.2V5.6\"/><circle cx=\"8\" cy=\"22.6\" r=\"1.7\" fill=\"currentColor\"/>",
  "window-suprasternal": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M10.6 8.8C10.4 5.8 11.8 3.8 14 3.8C15.8 3.8 17 5 17.2 6.6\"/><path d=\"M7 9.2V5.6\"/><circle cx=\"14\" cy=\"1.4\" r=\"1.7\" fill=\"currentColor\"/>",
  "heart": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M10.6 8.8C10.4 5.8 11.8 3.8 14 3.8C15.8 3.8 17 5 17.2 6.6\"/><path d=\"M7 9.2V5.6\"/>",
  "valve": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 12V3.2M12 12L4.4 16.4M12 12L19.6 16.4\"/>",
  "chamber": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M12.6 14.2C13.4 17 15.6 19.4 19.3 20.3C19.8 17.8 19.6 15.4 19 13.8Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M11.8 8.8L12.6 14.2L19.2 13.6M12.6 14.2L4 13.6\"/>",
  "vessel": "<path d=\"M6.5 15V10.5C6.5 7.2 9 5.2 12.2 5.2C15.6 5.2 17.8 7.4 17.8 11V21\"/><path d=\"M9 6.4L8 2.8M12.2 5.2V2.4M15.2 6.2L16.4 2.8\"/>",
  "coronary": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M11.6 9C12.4 12.8 14.6 16.6 18.4 19.6M13.2 13.2L17.2 11.8M12.2 11.4L7.2 15.6\"/>",
  "plane-long-axis": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M3 6.4L22.6 22.4\" stroke-dasharray=\"2.4 2.4\"/>",
  "plane-short-axis": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M20.6 7L7.4 22\" stroke-dasharray=\"2.4 2.4\"/>",
  "plane-four-chamber": "<path d=\"M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z\"/><path d=\"M11.8 8.8L12.6 14.2L19.3 20.4M12.6 14.2L19.2 13.6M12.6 14.2L4 13.6\"/>"
} as const;

export type CustomIconName = keyof typeof BODIES;

export function CustomIcon({ name, size = 20, ...rest }: IconProps & { name: CustomIconName }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <g dangerouslySetInnerHTML={{ __html: BODIES[name] }} />
    </svg>
  );
}
