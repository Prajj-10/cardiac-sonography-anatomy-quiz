// Assemble a Diagram module from three inputs: the source illustration (the art
// layer), the regions produced by lynch-cut.cjs (the hit layer), and a meta file
// carrying the names, groups and teaching notes.
//
//   node scripts/lynch-import.cjs <src.svg> <regions.json> <meta.json> <out.ts>
//
// The illustrator's greys are remapped onto CSS variables so the plate follows
// the app's light and dark themes instead of being pinned to white paper.
const fs = require('fs');

const [src, regionsFile, metaFile, outFile] = process.argv.slice(2);
const svg = fs.readFileSync(src, 'utf8');
const { viewBox, regions } = JSON.parse(fs.readFileSync(regionsFile, 'utf8'));
const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));

const COLORS = {
  '#000000': 'var(--art-ink)',
  '#333333': 'var(--art-ink)',
  '#b3b3b3': 'var(--art-muscle-dark)',
  '#cccccc': 'var(--art-muscle)',
  '#d9d9d9': 'var(--art-muscle-light)',
  '#e6e6e6': 'var(--art-muscle-light)',
  '#ffffff': 'var(--art-lumen)',
  '#f7abad': 'var(--art-lung)',
  '#fbd4d2': 'var(--art-lung-light)',
  '#95b5df': 'var(--art-vessel)',
};
const mapColor = (c) => {
  if (!c || c === 'none') return null;
  return COLORS[c.toLowerCase()] ?? c;
};

// The <text> and <line> elements are the illustration's own printed labels;
// this app draws its own on demand, so they are dropped.
// Some plates carry inset diagrams alongside the main one; artPaths keeps only
// the indices that belong to the view being imported.
const keep = meta.artPaths ? new Set(meta.artPaths) : null;
const art = [];
let pathIndex = -1;
for (const m of svg.matchAll(/<path\b([^>]*?)\/?>/g)) {
  const d = /(?<![a-zA-Z])d="([^"]+)"/.exec(m[1]);
  if (!d) continue;
  pathIndex++;
  if (keep && !keep.has(pathIndex)) continue;
  const fill = /(?<![a-zA-Z-])fill="([^"]+)"/.exec(m[1]);
  const stroke = /(?<![a-zA-Z-])stroke="([^"]+)"/.exec(m[1]);
  const sw = /stroke-width="([^"]+)"/.exec(m[1]);
  art.push({
    d: d[1].replace(/\s+/g, ' ').trim(),
    fill: mapColor(fill ? fill[1] : '#000000'),
    stroke: mapColor(stroke ? stroke[1] : null),
    strokeWidth: sw ? Number(sw[1]) : undefined,
  });
}

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const lines = [];
lines.push(`import type { Diagram } from '../types';`, '');
lines.push(`/** ${meta.doc ?? meta.subtitle} */`);
lines.push(`export const ${meta.varName}: Diagram = {`);
lines.push(`  id: '${meta.id}',`);
lines.push(`  name: '${esc(meta.name)}',`);
lines.push(`  subtitle: '${esc(meta.subtitle)}',`);
lines.push(`  orientation:\n    '${esc(meta.orientation)}',`);
lines.push(`  viewBox: '${meta.viewBox ?? viewBox}',`);
if (meta.labelSize) lines.push(`  labelSize: ${meta.labelSize},`);
if (meta.attribution) {
  lines.push(`  attribution: {`);
  lines.push(`    text: '${esc(meta.attribution.text)}',`);
  lines.push(`    href: '${meta.attribution.href}',`);
  lines.push(`    license: '${esc(meta.attribution.license)}',`);
  lines.push(`  },`);
}
lines.push(`  art: [`);
for (const a of art) {
  const bits = [`d: '${a.d}'`];
  if (a.fill) bits.push(`fill: '${a.fill}'`);
  if (a.stroke) bits.push(`stroke: '${a.stroke}'`);
  if (a.strokeWidth) bits.push(`strokeWidth: ${a.strokeWidth}`);
  lines.push(`    { ${bits.join(', ')} },`);
}
lines.push(`  ],`);
lines.push(`  regions: [`);
const order = meta.order ?? Object.keys(meta.regions);
for (const id of order) {
  const r = meta.regions[id];
  if (!r) throw new Error(`meta has no entry for region "${id}"`);
  const d = regions[id];
  if (!d) throw new Error(`regions file has no geometry for "${id}"`);
  lines.push(`    {`);
  lines.push(`      id: '${id}',`);
  lines.push(`      name: '${esc(r.name)}',`);
  if (r.abbr) lines.push(`      abbr: '${esc(r.abbr)}',`);
  lines.push(`      group: '${r.group}',`);
  if (r.label) lines.push(`      label: [${r.label[0]}, ${r.label[1]}],`);
  lines.push(`      note: '${esc(r.note)}',`);
  if (r.confusableWith) lines.push(`      confusableWith: [${r.confusableWith.map((x) => `'${x}'`).join(', ')}],`);
  lines.push(`      d: '${d.replace(/\s+/g, ' ').trim()}',`);
  lines.push(`    },`);
}
lines.push(`  ],`, `};`, '');

fs.writeFileSync(outFile, lines.join('\n'));
console.log(`${art.length} art paths, ${order.length} regions → ${outFile}`);
