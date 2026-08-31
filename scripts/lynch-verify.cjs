// Overlay computed regions on the source illustration so you can confirm each
// one covers the structure it claims to.
//
//   node scripts/lynch-verify.cjs <src.svg> <regions.json> <out.png> [--skip a,b]
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [src, regionsFile, out] = process.argv.slice(2);
const skipArg = process.argv.indexOf('--skip');
const skip = skipArg > -1 ? process.argv[skipArg + 1].split(',') : [];

const svg = fs.readFileSync(src, 'utf8');
const { viewBox, regions } = JSON.parse(fs.readFileSync(regionsFile, 'utf8'));
const [, , vw] = viewBox.split(/[\s,]+/).map(Number);
const W = Math.round(Math.min(1200, Math.max(700, vw * 2.4)));

// the artwork itself, minus its baked-in labels
const art = [];
for (const m of svg.matchAll(/<path\b([^>]*?)\/?>/g)) {
  const d = /(?<![a-zA-Z])d="([^"]+)"/.exec(m[1]);
  if (!d) continue;
  const fill = /(?<![a-zA-Z-])fill="([^"]+)"/.exec(m[1]);
  const stroke = /(?<![a-zA-Z-])stroke="([^"]+)"/.exec(m[1]);
  const sw = /stroke-width="([^"]+)"/.exec(m[1]);
  art.push(`<path d="${d[1]}" fill="${fill ? fill[1] : '#000'}" stroke="${stroke ? stroke[1] : 'none'}" stroke-width="${sw ? sw[1] : 0}"/>`);
}

const HUES = ['#e6194b','#3cb44b','#4363d8','#f58231','#911eb4','#00b8c4','#f032e6','#7fa30a',
              '#d98cae','#469990','#8a6ddb','#9a6324','#b02020','#707000','#000075'];
const body = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${W}">`,
  `<rect x="-9999" y="-9999" width="99999" height="99999" fill="#fff"/>`, ...art];

let i = 0;
const legend = [];
for (const [id, d] of Object.entries(regions)) {
  if (!d || skip.includes(id)) continue;
  const c = HUES[i % HUES.length];
  body.push(`<path d="${d}" fill="${c}" fill-opacity="0.5" stroke="${c}" stroke-width="1.2"/>`);
  legend.push([id, c]);
  i++;
}
legend.forEach(([id, c], k) => {
  const y = 12 + k * 13;
  body.push(`<rect x="4" y="${y - 8}" width="10" height="10" fill="${c}" fill-opacity="0.75"/>`);
  body.push(`<text x="18" y="${y}" font-size="10" font-family="sans-serif" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="2.5">${id}</text>`);
});
body.push('</svg>');

const tmp = path.join(os.tmpdir(), `verify-${process.pid}.svg`);
fs.writeFileSync(tmp, body.join('\n'));
execSync(`inkscape ${tmp} -o ${out} -w ${W} 2>/dev/null`);
fs.unlinkSync(tmp);
console.log(`${legend.length} regions →`, out);
