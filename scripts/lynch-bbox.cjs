// Report the bounding box of every <path> in an illustration, in viewBox units.
// Useful when writing cutter shapes for lynch-cut.cjs.
//
//   node scripts/lynch-bbox.cjs <src.svg> [indices]
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [src, list] = process.argv.slice(2);
const want = list ? list.split(',').map(Number) : null;
const svg = fs.readFileSync(src, 'utf8');
const viewBox = /viewBox="([^"]+)"/.exec(svg)[1];

const paths = [];
for (const m of svg.matchAll(/<path\b([^>]*?)\/?>/g)) {
  const d = /(?<![a-zA-Z])d="([^"]+)"/.exec(m[1]);
  const fill = /(?<![a-zA-Z-])fill="([^"]+)"/.exec(m[1]);
  if (d) paths.push({ d: d[1], fill: fill ? fill[1] : '#000000' });
}

const tmp = path.join(os.tmpdir(), `bbox-${process.pid}.svg`);
fs.writeFileSync(tmp,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">` +
  paths.map((p, i) => `<path id="p${i}" d="${p.d}" fill="#ccc"/>`).join('') + '</svg>');

const ids = paths.map((_, i) => `p${i}`).filter((_, i) => !want || want.includes(i));
const out = execSync(`inkscape ${tmp} --query-all 2>/dev/null`, { encoding: 'utf8' });
const byId = {};
for (const line of out.trim().split('\n')) {
  const [id, x, y, w, h] = line.split(',');
  byId[id] = [x, y, w, h].map(Number);
}
console.log(`viewBox ${viewBox}`);
for (const id of ids) {
  const b = byId[id];
  if (!b) continue;
  const i = Number(id.slice(1));
  const r = (n) => Math.round(n);
  console.log(`  [${String(i).padStart(2)}] fill=${paths[i].fill.padEnd(9)} x ${r(b[0])}..${r(b[0] + b[2])}   y ${r(b[1])}..${r(b[1] + b[3])}   centre (${r(b[0] + b[2] / 2)}, ${r(b[1] + b[3] / 2)})`);
}
fs.unlinkSync(tmp);
