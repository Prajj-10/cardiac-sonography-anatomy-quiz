#!/usr/bin/env node
// Builds the app icons in public/icons/ from the heart mark (the same path
// as the favicon and the "heart" custom icon). Needs inkscape on the path.
//
//   npm run build:icons
//
// One mark, four shapes, because each platform crops differently:
//   icon.svg / icon-192.png / icon-512.png  "any": a rounded tile with a margin,
//       the way macOS, Windows, Linux and ChromeOS show app icons as-is.
//   maskable-192.png / maskable-512.png     full-bleed, mark inside the safe
//       zone, for Android launchers that cut their own circle or squircle.
//   apple-touch-icon.png (180)              full-bleed and opaque: iOS and
//       iPadOS round the corners themselves and turn transparency black.
//   monochrome-512.png                      white mark on transparent, for
//       Android's themed and notification icons.

const { execFileSync } = require('node:child_process');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'public', 'icons');
const INK = '#f2f3f5';
const TILE = '#000000';

// The mark on a 24-unit grid; its centre is about (11.8, 12.3).
const MARK = [
  'M6.6 9.4C4 10.2 3.2 13 4.2 15.4C5.6 18.6 10 20.4 14.6 20.6L19.8 20.8C20.4 17.4 20.2 13.6 18.4 11.2C16.8 9.2 14.4 8.6 12 8.7C10 8.8 8.2 8.9 6.6 9.4Z',
  'M10.6 8.8C10.4 5.8 11.8 3.8 14 3.8C15.8 3.8 17 5 17.2 6.6',
  'M7 9.2V5.6',
];

/** The mark scaled by `s` and centred on a 512 canvas. */
function mark(s, colour = INK) {
  const tx = (256 - 11.8 * s).toFixed(1);
  const ty = (256 - 12.3 * s).toFixed(1);
  return `<g transform="translate(${tx} ${ty}) scale(${s})" fill="none" stroke="${colour}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${MARK.map((d) => `<path d="${d}"/>`).join('')}</g>`;
}

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>\n`;

const ICONS = {
  // A tile with an 8% margin and a faint edge, so it doesn't vanish on a dark dock.
  any: svg(
    `<rect x="40" y="40" width="432" height="432" rx="100" fill="${TILE}"/>` +
      `<rect x="41" y="41" width="430" height="430" rx="99" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>` +
      mark(13.5),
  ),
  // The safe zone is the central circle of 40% radius; the mark stays well inside.
  maskable: svg(`<rect width="512" height="512" fill="${TILE}"/>` + mark(12)),
  apple: svg(`<rect width="512" height="512" fill="${TILE}"/>` + mark(13)),
  monochrome: svg(mark(12, '#ffffff')),
};

const PNGS = [
  ['any', 'icon-192.png', 192],
  ['any', 'icon-512.png', 512],
  ['maskable', 'maskable-192.png', 192],
  ['maskable', 'maskable-512.png', 512],
  ['apple', 'apple-touch-icon.png', 180],
  ['monochrome', 'monochrome-512.png', 512],
];

mkdirSync(OUT, { recursive: true });
for (const [name, body] of Object.entries(ICONS)) writeFileSync(join(OUT, `${name === 'any' ? 'icon' : name}.svg`), body);
for (const [source, file, size] of PNGS) {
  const from = join(OUT, `${source === 'any' ? 'icon' : source}.svg`);
  execFileSync('inkscape', [from, '-w', String(size), '-h', String(size), '-o', join(OUT, file)], { stdio: 'ignore' });
  console.log('wrote', join('public/icons', file));
}
