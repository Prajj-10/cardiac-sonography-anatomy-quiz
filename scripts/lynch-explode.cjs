// Render each <path> of a source illustration in isolation, numbered and
// colour-coded, so you can see which path is which anatomical structure
// before writing region data for it.
//
//   node scripts/lynch-explode.cjs <src.svg> <out.png> [--only 3,5,7]
//
// Requires inkscape on the path.
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [src, out] = process.argv.slice(2);
const onlyArg = process.argv.indexOf('--only');
const only = onlyArg > -1 ? process.argv[onlyArg + 1].split(',').map(Number) : null;
const grid = process.argv.includes('--grid');

const svg = fs.readFileSync(src, 'utf8');
const vbArg = process.argv.indexOf('--vb');
const vb = vbArg > -1 ? process.argv[vbArg + 1] : /viewBox="([^"]+)"/.exec(svg)[1];
const [vx, vy, vw, vh] = vb.split(/[\s,]+/).map(Number);

const paths = [];
for (const m of svg.matchAll(/<path\b([^>]*?)\/?>/g)) {
  const d = /(?<![a-zA-Z])d="([^"]+)"/.exec(m[1]);
  if (!d) continue;
  const fill = /(?<![a-zA-Z-])fill="([^"]+)"/.exec(m[1]);
  paths.push({ d: d[1], fill: fill ? fill[1] : '#000000' });
}

const HUES = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#42d4f4',
              '#f032e6', '#bfef45', '#fabed4', '#469990', '#dcbeff', '#9a6324',
              '#800000', '#808000', '#000075', '#a9a9a9'];

const out_ = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${Math.round(Math.min(1100, vw * 3))}">`,
  `<rect x="-9999" y="-9999" width="99999" height="99999" fill="#fff"/>`];
paths.forEach((p, i) => {
  if (only && !only.includes(i)) return;
  out_.push(`<path d="${p.d}" fill="${HUES[i % HUES.length]}" fill-opacity="0.55" stroke="${HUES[i % HUES.length]}" stroke-width="1.5"/>`);
});
// number each path at its own centroid-ish point
paths.forEach((p, i) => {
  if (only && !only.includes(i)) return;
  const nums = p.d.match(/-?\d+\.?\d*/g).map(Number);
  const xs = nums.filter((_, k) => k % 2 === 0), ys = nums.filter((_, k) => k % 2 === 1);
  // relative commands make raw numbers useless for anything but the first point
  const x = xs[0], y = ys[0];
  out_.push(`<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${HUES[i % HUES.length]}" stroke-width="2"/>`);
  out_.push(`<text x="${x}" y="${y + 4}" font-size="11" font-family="sans-serif" text-anchor="middle" fill="#111">${i}</text>`);
});
if (grid) {
  const step = vw > 600 ? 50 : vw > 300 ? 25 : 10;
  const fs_ = Math.max(5, step / 3.2);
  for (let x = Math.ceil(vx / step) * step; x < vx + vw; x += step) {
    out_.push(`<line x1="${x}" y1="${vy}" x2="${x}" y2="${vy + vh}" stroke="#0af" stroke-width="0.5" opacity="0.55"/>`);
    out_.push(`<text x="${x + 1}" y="${vy + fs_ + 1}" font-size="${fs_}" font-family="monospace" fill="#06c">${x}</text>`);
  }
  for (let y = Math.ceil(vy / step) * step; y < vy + vh; y += step) {
    out_.push(`<line x1="${vx}" y1="${y}" x2="${vx + vw}" y2="${y}" stroke="#0af" stroke-width="0.5" opacity="0.55"/>`);
    out_.push(`<text x="${vx + 1}" y="${y - 1}" font-size="${fs_}" font-family="monospace" fill="#06c">${y}</text>`);
  }
}
out_.push('</svg>');

const tmp = path.join(os.tmpdir(), `explode-${process.pid}.svg`);
fs.writeFileSync(tmp, out_.join('\n'));
execSync(`inkscape ${tmp} -o ${out} -w ${Math.round(Math.min(1100, vw * 3))} 2>/dev/null`);
fs.unlinkSync(tmp);
console.log(`${paths.length} paths →`, out);
