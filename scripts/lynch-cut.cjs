// Derive quiz hit-regions from an illustration's own paths using exact boolean
// operations, so a highlighted region lines up with the artwork pixel for pixel.
//
//   node scripts/lynch-cut.cjs <src.svg> <spec.json> <out.json>
//
// A spec entry names a starting shape and a list of operations applied in
// order. `path: N` refers to the Nth <path> of the source; `ref: "id"` reuses
// an earlier result from this same spec; `shape` is literal path data.
//
//   { "id": "myocardium", "from": { "path": 1 },
//     "ops": [ { "op": "difference", "path": 4 }, { "op": "difference", "path": 5 } ] }
//
// Note on `difference`: Inkscape subtracts the topmost object from the one
// below it, so the operand is always written after the base in the document.
//
// Requires inkscape on the path.
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [srcFile, specFile, outFile] = process.argv.slice(2);
const svg = fs.readFileSync(srcFile, 'utf8');
const viewBox = /viewBox="([^"]+)"/.exec(svg)[1];

const srcPaths = [];
for (const m of svg.matchAll(/<path\b([^>]*?)\/?>/g)) {
  const d = /(?<![a-zA-Z])d="([^"]+)"/.exec(m[1]);
  if (d) srcPaths.push(d[1]);
}

const results = {};
const resolve = (operand) => {
  if (operand.path !== undefined) return srcPaths[operand.path];
  if (operand.ref !== undefined) return results[operand.ref];
  if (operand.shape !== undefined) return operand.shape;
  throw new Error('operand needs one of: path, ref, shape');
};

const tmp = path.join(os.tmpdir(), `cut-${process.pid}`);
fs.mkdirSync(tmp, { recursive: true });

function boolOp(baseD, operandD, op) {
  const action = { intersection: 'path-intersection', difference: 'path-difference', union: 'path-union' }[op];
  if (!action) throw new Error(`unknown op ${op}`);
  const inFile = path.join(tmp, 'in.svg');
  const outSvg = path.join(tmp, 'out.svg');
  fs.writeFileSync(inFile,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">` +
    `<path id="a" d="${baseD}" fill="#ccc"/><path id="b" d="${operandD}" fill="#f00"/></svg>`);
  execSync(`inkscape ${inFile} --actions="select-by-id:a,b;${action};export-filename:${outSvg};export-plain-svg;export-do" 2>/dev/null`);
  const res = fs.readFileSync(outSvg, 'utf8');
  const got = [...res.matchAll(/<path\b[^>]*?(?<![a-zA-Z])d="([^"]+)"[^>]*>/g)].map((m) => m[1]);
  if (got.length === 0) return null;              // empty intersection
  return got.join(' ');
}

const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
for (const entry of spec) {
  let d = resolve(entry.from);
  for (const op of entry.ops || []) {
    const next = boolOp(d, resolve(op), op.op);
    if (next === null) { console.warn(`  ! ${entry.id}: ${op.op} produced nothing`); d = null; break; }
    d = next;
  }
  results[entry.id] = d;
  console.log(`  ${d ? '✓' : '✗'} ${entry.id.padEnd(28)} ${d ? d.length + ' chars' : 'EMPTY'}`);
}

fs.writeFileSync(outFile, JSON.stringify({ viewBox, regions: results }, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log('→', outFile);
