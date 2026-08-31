#!/usr/bin/env node
// Turn CAMUS echocardiograms into quizzable views.
//
//   node scripts/import-camus.cjs [--patients 3] [--start 1] [--views 4CH,2CH]
//
// CAMUS ships each frame as a NIfTI (.nii.gz) image plus a "_gt" mask drawn by
// a clinical expert, with three labels: 1 the left ventricular cavity, 2 the
// myocardium, 3 the left atrium. Those masks become the hit regions, so the
// answers come from the cardiologist who drew them rather than from us.
//
// The dataset's own Girder server (humanheart-project.creatis.insa-lyon.fr)
// serves the training set's NIfTI files publicly with no login — this script
// downloads directly from there and caches what it fetches in .camus-cache/.
// Comply with the CC BY-NC-SA 4.0 terms — non-commercial use, attribution, and
// the citation named at https://www.creatis.insa-lyon.fr/Challenge/camus.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const patientLimit = Number(arg('--patients', 3));
const startAt = Number(arg('--start', 1));
const views = arg('--views', '4CH,2CH').split(',');
const localRoot = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;

const API = 'https://humanheart-project.creatis.insa-lyon.fr/database/api/v1';
const NIFTI_COLLECTION_FOLDER = '63fde55f73e9f004868fb7ac'; // CAMUS_public / database_nifti
const CACHE_DIR = '.camus-cache';

// ---------- fetching (with a local-file fallback for already-downloaded data) ----------

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

async function fetchToFile(url, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

let patientIndexPromise = null;
/** The collection has 500 patient folders; list them once and cache to disk
 *  so re-running the importer doesn't refetch the same 500-entry index. */
async function patientFolderIndex() {
  const cacheFile = path.join(CACHE_DIR, 'patient-folders.json');
  if (fs.existsSync(cacheFile)) return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  if (!patientIndexPromise) {
    patientIndexPromise = fetchJson(
      `${API}/folder?parentType=folder&parentId=${NIFTI_COLLECTION_FOLDER}&limit=1000&sort=name`,
    ).then((folders) => {
      const map = Object.fromEntries(folders.map((f) => [f.name, f._id]));
      fs.mkdirSync(CACHE_DIR, { recursive: true });
      fs.writeFileSync(cacheFile, JSON.stringify(map));
      return map;
    });
  }
  return patientIndexPromise;
}

/** Downloads (or reuses a cached copy of) the ED frame and its expert mask for
 *  one patient/view, returning local .nii.gz paths. */
async function fetchPatientView(patient, view) {
  const imgCache = path.join(CACHE_DIR, patient, `${view}_ED.nii.gz`);
  const gtCache = path.join(CACHE_DIR, patient, `${view}_ED_gt.nii.gz`);
  if (fs.existsSync(imgCache) && fs.existsSync(gtCache)) return { img: imgCache, gt: gtCache };

  const index = await patientFolderIndex();
  const folderId = index[patient];
  if (!folderId) return null;
  const items = await fetchJson(`${API}/item?folderId=${folderId}&limit=50`);
  const imgItem = items.find((i) => i.name === `${patient}_${view}_ED.nii.gz`);
  const gtItem = items.find((i) => i.name === `${patient}_${view}_ED_gt.nii.gz`);
  if (!imgItem || !gtItem) return null;

  await fetchToFile(`${API}/item/${imgItem._id}/download`, imgCache);
  await fetchToFile(`${API}/item/${gtItem._id}/download`, gtCache);
  return { img: imgCache, gt: gtCache };
}

// ---------- NIfTI-1 (.nii.gz), single volume, uncompressed after gunzip ----------

function readNifti(file) {
  const buf = zlib.gunzipSync(fs.readFileSync(file));
  const dim = [];
  for (let i = 0; i < 8; i++) dim.push(buf.readInt16LE(40 + i * 2));
  const datatype = buf.readInt16LE(70);
  const voxOffset = Math.round(buf.readFloatLE(108));
  const width = dim[1];
  const height = dim[2];
  const n = width * height;

  // CAMUS ships float32 (datatype 16); handle the couple of other types NIfTI
  // commonly carries so the importer doesn't silently misread a differently
  // exported release.
  let data;
  if (datatype === 16) data = new Float32Array(buf.buffer, buf.byteOffset + voxOffset, n);
  else if (datatype === 4) data = new Int16Array(buf.buffer, buf.byteOffset + voxOffset, n);
  else if (datatype === 2) data = buf.subarray(voxOffset, voxOffset + n);
  else throw new Error(`unsupported NIfTI datatype ${datatype} in ${file}`);
  return { width, height, data };
}

// ---------- minimal 8-bit greyscale PNG ----------

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, body) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(body.length);
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), body]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([len, typed, crc]);
}
function writeGreyPng(file, width, height, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 0;   // colour type: greyscale
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    rows[y * (width + 1)] = 0; // filter: none
    for (let x = 0; x < width; x++) rows[y * (width + 1) + 1 + x] = pixels[y * width + x];
  }
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]));
}

// ---------- mask -> outline ----------

/** Walk the cracks between inside and outside pixels, keeping the shape on the
 *  right, so the result is an exact closed outline of one label's blob. */
function traceContour(mask, width, height, label) {
  const inside = (x, y) =>
    x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === label;

  let sx = -1, sy = -1;
  for (let y = 0; y < height && sy < 0; y++) {
    for (let x = 0; x < width; x++) if (inside(x, y)) { sx = x; sy = y; break; }
  }
  if (sy < 0) return null;

  // Corner coordinates, not pixel coordinates: the walk follows pixel edges.
  // 0 = +x, 1 = +y, 2 = -x, 3 = -y.
  const flank = (cx, cy, d) =>
    d === 0 ? [inside(cx, cy - 1), inside(cx, cy)]
    : d === 1 ? [inside(cx, cy), inside(cx - 1, cy)]
    : d === 2 ? [inside(cx - 1, cy), inside(cx - 1, cy - 1)]
    : [inside(cx - 1, cy - 1), inside(cx, cy - 1)];
  const STEP = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  const points = [];
  let cx = sx, cy = sy, dir = 0;
  const limit = width * height * 4;
  for (let i = 0; i < limit; i++) {
    points.push([cx, cy]);
    let moved = false;
    // Prefer turning left, then straight, then right, then back — a fixed order
    // keeps the walk deterministic where a corner touches diagonally.
    for (const cand of [(dir + 3) % 4, dir, (dir + 1) % 4, (dir + 2) % 4]) {
      const [left, right] = flank(cx, cy, cand);
      if (right && !left) {
        cx += STEP[cand][0];
        cy += STEP[cand][1];
        dir = cand;
        moved = true;
        break;
      }
    }
    if (!moved) break;
    if (cx === sx && cy === sy) break;
  }
  return points.length > 8 ? points : null;
}

/** Douglas–Peucker, so a 2000-point trace becomes a path worth shipping. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    let best = -1, bestD = tolerance;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const d = Math.abs((px - ax) * dy - (py - ay) * dx) / len;
      if (d > bestD) { bestD = d; best = i; }
    }
    if (best > -1) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

const toPath = (points) =>
  `M ${points.map(([x, y]) => `${x} ${y}`).join(' L ')} Z`;

// ---------- build ----------

const LABELS = {
  1: {
    id: 'left-ventricle', name: 'Left ventricle', abbr: 'LV', group: 'chamber',
    confusableWith: ['left-atrium', 'myocardium'],
    note: 'The blood pool traced for volumes. On a real scan the border is where speckle stops, not a clean line — which is exactly why endocardial definition is the thing that limits an ejection fraction.',
  },
  2: {
    id: 'myocardium', name: 'LV myocardium', group: 'wall',
    confusableWith: ['left-ventricle', 'left-atrium'],
    note: 'The muscle ring between the endocardial and epicardial borders. Its thickness and how much it thickens in systole is what separates a normal wall from a hypertrophied or scarred one.',
  },
  3: {
    id: 'left-atrium', name: 'Left atrium', abbr: 'LA', group: 'chamber',
    confusableWith: ['left-ventricle', 'myocardium'],
    note: 'Sits beyond the mitral valve, deepest in the sector. Tracing it at end-systole is how atrial volume gets reported.',
  },
};

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

async function resolvePatients() {
  if (localRoot) {
    return fs.readdirSync(localRoot).filter((f) => /^patient\d+$/.test(f)).sort().slice(0, patientLimit);
  }
  return Array.from({ length: patientLimit }, (_, i) => `patient${String(startAt + i).padStart(4, '0')}`);
}

async function loadPatientView(patient, view) {
  if (localRoot) {
    const base = path.join(localRoot, patient, `${patient}_${view}_ED`);
    const niiGz = `${base}.nii.gz`;
    if (fs.existsSync(niiGz)) return { img: niiGz, gt: `${base}_gt.nii.gz` };
    return null; // caller reports the skip
  }
  return fetchPatientView(patient, view);
}

async function main() {
  const patients = await resolvePatients();
  if (patients.length === 0) {
    console.error(localRoot ? `no patientNNNN folders under ${localRoot}` : 'no patients requested');
    process.exit(1);
  }

  fs.mkdirSync('public/scans', { recursive: true });
  fs.mkdirSync('src/data/scans', { recursive: true });
  const built = [];

  for (const patient of patients) {
    for (const view of views) {
      let files;
      try {
        files = await loadPatientView(patient, view);
      } catch (err) {
        console.warn(`  skip ${patient} ${view}: ${err.message}`);
        continue;
      }
      if (!files) {
        console.warn(`  skip ${patient} ${view}: not found`);
        continue;
      }

      const img = readNifti(files.img);
      const gt = readNifti(files.gt);
      const { width, height } = img;

      // normalise to 0..255 for display
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < width * height; i++) { const v = img.data[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      const span = hi - lo || 1;
      const px = new Uint8Array(width * height);
      for (let i = 0; i < width * height; i++) px[i] = Math.round(((img.data[i] - lo) / span) * 255);

      const id = `scan-${patient.replace('patient', '')}-${view.toLowerCase()}`;
      writeGreyPng(path.join('public/scans', `${id}.png`), width, height, px);

      const gtRounded = new Uint8Array(width * height);
      for (let i = 0; i < width * height; i++) gtRounded[i] = Math.round(gt.data[i]);

      const contours = {};
      for (const label of [1, 2, 3]) {
        const c = traceContour(gtRounded, width, height, label);
        contours[label] = c ? simplify(c, 1.2) : null;
      }
      if (!contours[1]) { console.warn(`  skip ${patient} ${view}: no LV in the mask`); continue; }

      const regions = [];
      for (const label of [2, 1, 3]) {          // myocardium first so the cavity sits on top
        if (!contours[label]) continue;
        // CAMUS traces the myocardium as a C open at the mitral annulus rather
        // than a closed ring, and crack-following follows that shape directly,
        // so no hole is needed.
        regions.push({ ...LABELS[label], d: toPath(contours[label]) });
      }

      const margin = Math.round(width * 0.42);
      const lines = [
        `import type { Diagram } from '../../types';`, '',
        `/** ${view} end-diastole, ${patient} of the CAMUS dataset. Regions come from`,
        ` *  the expert segmentation shipped with the dataset, not from us. */`,
        `export const ${id.replace(/-(\w)/g, (_, c) => c.toUpperCase())}: Diagram = {`,
        `  id: '${id}',`,
        `  name: 'Real scan · ${view} (${patient})',`,
        `  subtitle: 'Apical ${view === '4CH' ? 'four' : 'two'} chamber, end-diastole',`,
        `  orientation:\n    'A real end-diastolic frame with the borders an expert drew on it. Speckle, dropout and a border you have to infer are the point — this is what the illustrated views look like once they are actually on a machine.',`,
        `  section: 'scan',`,
        `  viewBox: '${-margin} 0 ${width + margin * 2} ${height}',`,
        `  labelSize: ${Math.max(9, Math.round(width / 26))},`,
        `  image: { href: '/scans/${id}.png', x: 0, y: 0, width: ${width}, height: ${height} },`,
        `  attribution: {`,
        `    text: 'Echocardiogram and expert segmentation: CAMUS dataset, CREATIS, Université de Lyon',`,
        `    href: 'https://www.creatis.insa-lyon.fr/Challenge/camus/',`,
        `    license: 'CC BY-NC-SA 4.0',`,
        `  },`,
        `  regions: [`,
      ];
      for (const r of regions) {
        lines.push(`    {`);
        lines.push(`      id: '${r.id}',`);
        lines.push(`      name: '${esc(r.name)}',`);
        if (r.abbr) lines.push(`      abbr: '${esc(r.abbr)}',`);
        lines.push(`      group: '${r.group}',`);
        lines.push(`      note: '${esc(r.note)}',`);
        lines.push(`      confusableWith: [${r.confusableWith.map((x) => `'${x}'`).join(', ')}],`);
        lines.push(`      d: '${r.d}',`);
        lines.push(`    },`);
      }
      lines.push(`  ],`, `};`, '');
      fs.writeFileSync(path.join('src/data/scans', `${id}.ts`), lines.join('\n'));
      built.push(id);
      console.log(`  ✓ ${patient} ${view}  ${width}×${height}  ${regions.length} regions`);
    }
  }

  console.log(`\n${built.length} scan views written. They appear under "Real scans" on the home screen.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
