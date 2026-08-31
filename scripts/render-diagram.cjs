// Rasterise a diagram module to PNG so the drawing can be eyeballed without
// running the app. Colours here mirror the light theme in src/styles.css.
//
//   node scripts/render-diagram.cjs src/data/plax.ts plax /tmp/plax.png
//
// Requires inkscape on the path.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const SP = process.env.SP || require('os').tmpdir();
const modPath = process.argv[2];
const exportName = process.argv[3];
const out = process.argv[4];
// --highlight <id> shows a single region the way the app does after an answer;
// --regions washes every region so you can check the hit layer covers the art.
const hiArg = process.argv.indexOf('--highlight');
const highlight = hiArg > -1 ? process.argv[hiArg + 1] : null;
const showAll = process.argv.includes('--regions');

execSync(`npx esbuild ${modPath} --bundle --format=cjs --outfile=${SP}/mod.cjs --log-level=error`, { stdio: 'inherit' });
const d = require(`${SP}/mod.cjs`)[exportName];

const VARS = { '--stage-bg': '#ffffff', '--art-ink': '#1a1a1a', '--art-muscle-dark': '#b3b3b3',
  '--art-muscle': '#cccccc', '--art-muscle-light': '#e6e6e6', '--art-lumen': '#ffffff',
  '--art-lung': '#f7abad', '--art-lung-light': '#fbd4d2', '--art-vessel': '#95b5df',
  '--tissue': '#eccccc', '--tissue-line': '#a87f7f', '--bg-raised': '#f2ebe6', '--tissue-mid': '#d2a3a3', '--tissue-light': '#f5e4e4', '--blood-blue': '#5b86ad', '--blood-red': '#c4707f', '--bg-panel': '#ffffff', '--text': '#111111' };
const cv = (v) => (v && v.startsWith('var(') ? VARS[v.slice(4, -1)] || '#000' : v);
const TINT = { venous: '#5b86ad', arterial: '#c4707f', muscle: '#eccccc', valve: '#d2a3a3', other: '#f5e4e4', window: '#f3c3ce', organ: '#e0c3a6', air: '#dfe7ee', bone: '#ded7cc' };

const parts = [];
parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${d.viewBox}" width="1000" style="background:#fff">`);
parts.push(`<rect x="-9999" y="-9999" width="99999" height="99999" fill="#ffffff"/>`);
if (d.image) {
  const href = path.join('public', d.image.href);
  const data = fs.readFileSync(href).toString('base64');
  parts.push(`<image href="data:image/png;base64,${data}" x="${d.image.x}" y="${d.image.y}" width="${d.image.width}" height="${d.image.height}" preserveAspectRatio="none"/>`);
}
for (const dec of d.art || [])
  parts.push(`<path d="${dec.d}" fill="${cv(dec.fill) || 'none'}" stroke="${cv(dec.stroke) || 'none'}" stroke-width="${dec.strokeWidth || 0}" stroke-linejoin="round"/>`);
for (const dec of d.underlay || [])
  parts.push(`<path d="${dec.d}" fill="${cv(dec.fill) || 'none'}" stroke="${cv(dec.stroke) || 'none'}" stroke-width="${dec.strokeWidth || 1}"/>`);
const hasArt = (d.art || []).length > 0 || !!d.image;
for (const r of d.regions) {
  if (!hasArt) {
    parts.push(`<path d="${r.d}" fill="${TINT[r.tint || 'other']}" fill-rule="evenodd" stroke="#7a5f5f" stroke-width="2"/>`);
  } else if (r.id === highlight) {
    parts.push(`<path d="${r.d}" fill="#c2274d" fill-opacity="0.45" fill-rule="evenodd" stroke="#c2274d" stroke-width="${(d.labelSize || 15) * 0.16}"/>`);
  } else if (showAll) {
    parts.push(`<path d="${r.d}" fill="#c2274d" fill-opacity="0.16" fill-rule="evenodd" stroke="#c2274d" stroke-width="0.6" stroke-opacity="0.6"/>`);
  }
}
for (const dec of d.overlay || [])
  parts.push(`<path d="${dec.d}" fill="${cv(dec.fill) || 'none'}" stroke="${cv(dec.stroke) || '#7a5f5f'}" stroke-width="${dec.strokeWidth || 1}"/>`);
const fs_ = d.labelSize || 15;
for (const r of d.regions) {
  if (highlight && r.id !== highlight) continue;
  const [x, y] = r.label || [null, null];
  if (x === null) continue;
  parts.push(`<circle cx="${x}" cy="${y}" r="${fs_ * 0.25}" fill="#0b6"/>`);
  parts.push(`<text x="${x + fs_ * 0.5}" y="${y + fs_ * 0.35}" font-family="sans-serif" font-size="${fs_}" fill="#111" stroke="#fff" stroke-width="${fs_ * 0.28}" paint-order="stroke">${r.name}</text>`);
}
parts.push('</svg>');
fs.writeFileSync(`${SP}/out.svg`, parts.join('\n'));
execSync(`inkscape ${SP}/out.svg -o ${out} -w 1000 2>/dev/null`);
console.log('wrote', out);
