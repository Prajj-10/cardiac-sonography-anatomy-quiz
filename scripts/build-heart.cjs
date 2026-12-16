#!/usr/bin/env node
'use strict';
/**
 * Build public/models/heart.glb — the 3D heart — from BodyParts3D.
 *
 *   node scripts/build-heart.cjs                 fetch what is needed, then build
 *   node scripts/build-heart.cjs --from DIR      build from FJ*.obj files already on disk
 *
 * BodyParts3D (© The Database Center for Life Science, CC BY 4.0) is a
 * research-grade segmentation of the whole body, one mesh per structure. Only
 * the 125 heart and great-vessel meshes are needed, so they are pulled out of
 * the 65 MB archive by HTTP byte range — about 2.6 MB on the wire — and cached
 * in .bp3d-cache/, which is gitignored.
 *
 * What BodyParts3D does not have, this script derives, and every derived part
 * is marked as such in the file:
 *
 *   - Ventricular myocardium. The chambers are modelled as cavities (blood
 *     pools); there is no LV wall, RV free wall or septum. The wall is grown
 *     outward from the real cavities, and its thickness is calibrated against
 *     where the real coronary arteries sit — they run on the epicardium, so
 *     the wall should end where they begin.
 *   - The ligamentum arteriosum, a short cord between the left pulmonary
 *     artery and the underside of the aortic arch.
 *
 * Meshes are named by their is-a identity rather than their part-of listing:
 * part-of files a single mesh under several concepts at once (FJ2432 is listed
 * as the inferior LV wall, the posterior mitral leaflet and myocardial zone 4),
 * while is-a gives each mesh exactly one — FJ2432 is the posterior leaflet.
 *
 * Output coordinates are millimetres, centred on the heart, Y up, with the
 * patient facing +Z: so the default camera looks at the anterior surface with
 * the patient's left on the viewer's right, as in an anatomy atlas.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const ARCHIVE =
  'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip';
const CACHE = path.join(ROOT, '.bp3d-cache');
const OUT = path.join(ROOT, 'public', 'models', 'heart.glb');

// ------------------------------------------------------------------ parts
//
// Teaching parts, each made of one or more BodyParts3D meshes. Ids here are
// the node names in the GLB and the keys in src/data/heart3d.ts.

const PARTS = {
  // Chambers, as blood pools.
  'ra-cavity': ['FJ2424'],
  'la-cavity': ['FJ2425'],
  'rv-cavity': ['FJ2423'],
  'lv-cavity': ['FJ2422'],
  // Atrial walls. The left includes the left auricle, which BodyParts3D does
  // not separate.
  'ra-wall': ['FJ2439'],
  'la-wall': ['FJ2438'],

  // Valves.
  'mv-anterior': ['FJ2420'],
  'mv-posterior': ['FJ2432'],
  'tv-anterior': ['FJ2421'],
  'tv-posterior': ['FJ2433'],
  'tv-septal': ['FJ2436'],
  // FMA anterior / left posterior / right posterior cusps sit where the
  // right-coronary, left-coronary and non-coronary cusps do (checked by
  // position against the coronary ostia side).
  'av-rcc': ['FJ2435'],
  'av-lcc': ['FJ2426'],
  'av-ncc': ['FJ2431'],
  // FMA left anterior / right anterior / posterior map by position to the
  // clinical anterior, right and left pulmonary cusps: the anterior is the one
  // not facing the aorta, and of the two that do, the right is the rightward.
  'pv-anterior': ['FJ2417'],
  'pv-right': ['FJ2434'],
  'pv-left': ['FJ2427'],

  // Papillary muscles. BodyParts3D's part-of listing calls FJ2418 the
  // "anterolateral head" of the lateral muscle, but measured in the short-axis
  // plane it sits on the opposite side of the LV from FJ2429, beside the
  // inferior septum — it is the posteromedial muscle. The build checks this.
  'lv-pap-al': ['FJ2429'],
  'lv-pap-pm': ['FJ2418'],
  'rv-pap-anterior': ['FJ2419'],
  'rv-pap-posterior': ['FJ2430'],
  'rv-pap-septal': ['FJ2437'],

  // Great vessels.
  'aorta-ascending': ['FJ3413'],
  'aorta-arch': ['FJ3411'],
  brachiocephalic: ['FJ3417'],
  'l-common-carotid': ['FJ3483'],
  'l-subclavian': ['FJ3479'],
  'pulmonary-trunk': ['FJ2966'],
  rpa: ['FJ3019'],
  lpa: ['FJ2924'],
  svc: ['FJ3645'],
  ivc: ['FJ3441', 'FJ3659'],
  rspv: ['FJ3020'],
  ripv: ['FJ3040'],
  lspv: ['FJ2925', 'FJ2933'],
  lipv: ['FJ2944', 'FJ2950', 'FJ2955'],

  // Coronary arteries.
  rca: [
    'FJ2723', // trunk
    'FJ2670', 'FJ2676', // right conus artery
    'FJ2671', 'FJ2673', 'FJ2677', // first anterior ventricular branch
    'FJ2714', 'FJ2715', 'FJ2716', 'FJ2717', 'FJ2718', 'FJ2719', 'FJ2720', 'FJ2721', 'FJ2722', // posterior ventricular
  ],
  'rca-marginal': ['FJ2667', 'FJ2668', 'FJ2672', 'FJ2674', 'FJ2675'],
  pda: ['FJ2692', 'FJ2693', 'FJ2694', 'FJ2695', 'FJ2696', 'FJ2697', 'FJ2698', 'FJ2699', 'FJ2700'],
  'left-main': ['FJ2737'],
  lad: [
    'FJ2631', // trunk
    'FJ2643', 'FJ2644', // conus branch
    'FJ2632', 'FJ2645', 'FJ2646', 'FJ2641', 'FJ2647', // right anterior (septal-side) branches
  ],
  diagonals: ['FJ2633', 'FJ2634', 'FJ2635', 'FJ2636', 'FJ2637', 'FJ2638', 'FJ2639', 'FJ2640', 'FJ2642', 'FJ2648'],
  lcx: ['FJ2649', 'FJ2650', 'FJ2651', 'FJ2652', 'FJ2653', 'FJ2654'],

  // Cardiac veins.
  'coronary-sinus': ['FJ2655'],
  'great-cardiac-vein': ['FJ2656'],
  'middle-cardiac-vein': [
    'FJ2678', 'FJ2679', 'FJ2680', 'FJ2681', 'FJ2682', 'FJ2683', 'FJ2684',
    'FJ2685', 'FJ2686', 'FJ2687', 'FJ2688', 'FJ2689', 'FJ2690', 'FJ2691',
  ],
  'small-cardiac-vein': ['FJ2724', 'FJ2731'],
  'posterior-lv-vein': ['FJ2701', 'FJ2702', 'FJ2706', 'FJ2707', 'FJ2708', 'FJ2709', 'FJ2710', 'FJ2711', 'FJ2712', 'FJ2713'],
  'right-marginal-vein': ['FJ2727', 'FJ2728', 'FJ2729'],
};

/** Myocardial segments, stored per vertex in the _SEGMENT attribute. The six
 *  LV ring segments are the AHA basal/mid ring, in the order echo reports
 *  walk round it. Keep in step with MYO_SEGMENTS in src/data/heart3d.ts. */
const SEG = {
  'lv-anterior': 0,
  'lv-anterolateral': 1,
  'lv-inferolateral': 2,
  'lv-inferior': 3,
  'ivs-inferior': 4,
  'ivs-anterior': 5,
  'lv-apex': 6,
  'rv-anterior': 7,
  'rv-inferior': 8,
  rvot: 9,
  'rv-lateral': 10,
};

/** Fraction of the triangles to keep for each part after simplification.
 *  Valve leaflets and atrial walls are the densest meshes in the set and lose
 *  nothing visible at 35%; thin coronary segments are already lean. */
function keepRatio(id) {
  if (/^(mv|tv)-/.test(id) || /-wall$/.test(id)) return 0.35;
  if (id === 'myocardium') return 0.3;
  if (/cavity$/.test(id)) return 0.6;
  return 0.75;
}

// ------------------------------------------------------------------ fetch

async function range(url, start, end) {
  const res = await fetch(url, {
    headers: { Range: `bytes=${start}-${end}`, 'User-Agent': 'anatomy-quiz-build/1.0' },
  });
  if (res.status !== 206) throw new Error(`expected a partial response, got HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Pull just the wanted entries out of the archive. The zip's central
 *  directory sits at the end, so read that, then each entry's own bytes. */
async function fetchMeshes(dir, wanted) {
  fs.mkdirSync(dir, { recursive: true });
  const missing = wanted.filter((fj) => !fs.existsSync(path.join(dir, `${fj}.obj`)));
  if (missing.length === 0) return;
  console.log(`fetching ${missing.length} meshes from BodyParts3D by byte range…`);

  const head = await fetch(ARCHIVE, { method: 'HEAD', headers: { 'User-Agent': 'anatomy-quiz-build/1.0' } });
  const size = Number(head.headers.get('content-length'));
  const tail = await range(ARCHIVE, size - 65557, size - 1);
  const eocd = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const cdSize = tail.readUInt32LE(eocd + 12);
  const cdOff = tail.readUInt32LE(eocd + 16);
  const cd = await range(ARCHIVE, cdOff, cdOff + cdSize - 1);

  const entries = new Map();
  for (let p = 0; p + 46 <= cd.length && cd.readUInt32LE(p) === 0x02014b50; ) {
    const nlen = cd.readUInt16LE(p + 28);
    const xlen = cd.readUInt16LE(p + 30);
    const clen = cd.readUInt16LE(p + 32);
    const name = cd.toString('utf8', p + 46, p + 46 + nlen);
    entries.set(path.basename(name).replace(/\.obj$/i, ''), {
      method: cd.readUInt16LE(p + 10),
      csize: cd.readUInt32LE(p + 20),
      usize: cd.readUInt32LE(p + 24),
      off: cd.readUInt32LE(p + 42),
    });
    p += 46 + nlen + xlen + clen;
  }

  let bytes = 0;
  for (const fj of missing) {
    const e = entries.get(fj);
    if (!e) throw new Error(`${fj} is not in the archive`);
    const local = await range(ARCHIVE, e.off, e.off + 29);
    const start = e.off + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
    const raw = await range(ARCHIVE, start, start + e.csize - 1);
    const data = e.method === 8 ? zlib.inflateRawSync(raw) : raw;
    if (data.length !== e.usize) throw new Error(`${fj}: inflated to ${data.length}, expected ${e.usize}`);
    // The file name on disk is ours, never the archive's.
    fs.writeFileSync(path.join(dir, `${fj}.obj`), data);
    bytes += 30 + raw.length;
  }
  console.log(`  ${(bytes / 1e6).toFixed(2)} MB fetched`);
}

// ------------------------------------------------------------------ geometry

function readObj(file) {
  const v = [];
  const f = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('v ')) {
      const t = line.trim().split(/\s+/);
      v.push(+t[1], +t[2], +t[3]);
    } else if (line.startsWith('f ')) {
      const idx = line.trim().split(/\s+/).slice(1).map((t) => parseInt(t, 10) - 1);
      for (let i = 1; i + 1 < idx.length; i++) f.push(idx[0], idx[i], idx[i + 1]);
    }
  }
  return { pos: Float64Array.from(v), idx: Uint32Array.from(f) };
}

function merge(meshes) {
  let nv = 0;
  let ni = 0;
  for (const m of meshes) {
    nv += m.pos.length;
    ni += m.idx.length;
  }
  const pos = new Float64Array(nv);
  const idx = new Uint32Array(ni);
  let vo = 0;
  let io = 0;
  for (const m of meshes) {
    pos.set(m.pos, vo);
    for (let i = 0; i < m.idx.length; i++) idx[io + i] = m.idx[i] + vo / 3;
    vo += m.pos.length;
    io += m.idx.length;
  }
  return { pos, idx };
}

/** Drop every triangle with a vertex the predicate rejects, then compact. */
function clip(mesh, keep) {
  const ok = new Uint8Array(mesh.pos.length / 3);
  for (let i = 0; i < ok.length; i++) ok[i] = keep(mesh.pos[3 * i], mesh.pos[3 * i + 1], mesh.pos[3 * i + 2]) ? 1 : 0;
  const tris = [];
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const a = mesh.idx[t];
    const b = mesh.idx[t + 1];
    const c = mesh.idx[t + 2];
    if (ok[a] && ok[b] && ok[c]) tris.push(a, b, c);
  }
  return compact({ pos: mesh.pos, idx: Uint32Array.from(tris) });
}

/** Remove vertices no triangle uses. */
function compact(mesh) {
  const remap = new Int32Array(mesh.pos.length / 3).fill(-1);
  const pos = [];
  const extra = mesh.seg ? [] : null;
  const idx = new Uint32Array(mesh.idx.length);
  for (let i = 0; i < mesh.idx.length; i++) {
    const v = mesh.idx[i];
    if (remap[v] < 0) {
      remap[v] = pos.length / 3;
      pos.push(mesh.pos[3 * v], mesh.pos[3 * v + 1], mesh.pos[3 * v + 2]);
      if (extra) extra.push(mesh.seg[v]);
    }
    idx[i] = remap[v];
  }
  const out = { pos: Float64Array.from(pos), idx };
  if (extra) out.seg = Uint8Array.from(extra);
  return out;
}

function centroid(mesh) {
  const c = [0, 0, 0];
  const n = mesh.pos.length / 3;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += mesh.pos[3 * i + k];
  return c.map((v) => v / n);
}

function bounds(meshes) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) {
    for (let i = 0; i < m.pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], m.pos[i + k]);
        hi[k] = Math.max(hi[k], m.pos[i + k]);
      }
    }
  }
  return { lo, hi };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const norm = (a) => scale(a, 1 / Math.hypot(a[0], a[1], a[2]));
/** Component of v perpendicular to unit axis a. */
const perp = (v, a) => sub(v, scale(a, dot(v, a)));

/** Principal axis of a point cloud, by power iteration on the covariance. */
function principalAxis(mesh) {
  const c = centroid(mesh);
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < mesh.pos.length; i += 3) {
    const d = [mesh.pos[i] - c[0], mesh.pos[i + 1] - c[1], mesh.pos[i + 2] - c[2]];
    for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) C[3 * r + s] += d[r] * d[s];
  }
  let v = [1, 1, 1];
  for (let k = 0; k < 100; k++) {
    v = norm([dot(C.slice(0, 3), v), dot(C.slice(3, 6), v), dot(C.slice(6, 9), v)]);
  }
  return v;
}

// ------------------------------------------------------------------ voxels

function makeGrid(lo, hi, h) {
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 1);
  return { lo, h, n, size: n[0] * n[1] * n[2] };
}
const at = (g, i, j, k) => i + g.n[0] * (j + g.n[1] * k);

/** Inside test by ray parity along one axis, for every voxel column. */
function parityFill(mesh, g, axis, votes) {
  const u = (axis + 1) % 3;
  const w = (axis + 2) % 3;
  const nu = g.n[u];
  const nw = g.n[w];
  const hits = Array.from({ length: nu * nw }, () => null);
  // Columns are offset by an irrational fraction of a voxel so no ray passes
  // exactly through a vertex or along an edge, which would double-count.
  const jit = 0.000137;
  const P = mesh.pos;
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const a = 3 * mesh.idx[t];
    const b = 3 * mesh.idx[t + 1];
    const c = 3 * mesh.idx[t + 2];
    const au = P[a + u], aw = P[a + w], bu = P[b + u], bw = P[b + w], cu = P[c + u], cw = P[c + w];
    const i0 = Math.max(0, Math.ceil((Math.min(au, bu, cu) - g.lo[u]) / g.h - jit));
    const i1 = Math.min(nu - 1, Math.floor((Math.max(au, bu, cu) - g.lo[u]) / g.h - jit));
    const j0 = Math.max(0, Math.ceil((Math.min(aw, bw, cw) - g.lo[w]) / g.h - jit));
    const j1 = Math.min(nw - 1, Math.floor((Math.max(aw, bw, cw) - g.lo[w]) / g.h - jit));
    const det = (bu - au) * (cw - aw) - (cu - au) * (bw - aw);
    if (Math.abs(det) < 1e-12) continue;
    for (let i = i0; i <= i1; i++) {
      const pu = g.lo[u] + (i + jit) * g.h;
      for (let j = j0; j <= j1; j++) {
        const pw = g.lo[w] + (j + jit) * g.h;
        const l1 = ((pu - au) * (cw - aw) - (cu - au) * (pw - aw)) / det;
        const l2 = ((bu - au) * (pw - aw) - (pu - au) * (bw - aw)) / det;
        if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
        const along = P[a + axis] + l1 * (P[b + axis] - P[a + axis]) + l2 * (P[c + axis] - P[a + axis]);
        const key = i + nu * j;
        (hits[key] ||= []).push(along);
      }
    }
  }
  const idx = [0, 0, 0];
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nw; j++) {
      const list = hits[i + nu * j];
      if (!list || list.length < 2) continue;
      list.sort((x, y) => x - y);
      for (let p = 0; p + 1 < list.length; p += 2) {
        const s0 = Math.max(0, Math.ceil((list[p] - g.lo[axis]) / g.h));
        const s1 = Math.min(g.n[axis] - 1, Math.floor((list[p + 1] - g.lo[axis]) / g.h));
        for (let s = s0; s <= s1; s++) {
          idx[axis] = s;
          idx[u] = i;
          idx[w] = j;
          votes[at(g, idx[0], idx[1], idx[2])]++;
        }
      }
    }
  }
}

/** Solid voxelisation. A mesh with a small hole fools a single parity ray,
 *  so cast along all three axes and keep a voxel only if two agree. */
function voxelize(mesh, g) {
  const votes = new Uint8Array(g.size);
  for (const axis of [0, 1, 2]) parityFill(mesh, g, axis, votes);
  const out = new Uint8Array(g.size);
  for (let i = 0; i < g.size; i++) out[i] = votes[i] >= 2 ? 1 : 0;
  return out;
}

/** Chamfer distance transform (3-4-5 weights, 26-neighbourhood), in mm, from
 *  the set voxels outward. Within a few percent of true Euclidean distance,
 *  which is plenty for growing a wall a centimetre thick. */
function distance(mask, g) {
  const INF = 1e9;
  const d = new Float32Array(g.size);
  for (let i = 0; i < g.size; i++) d[i] = mask[i] ? 0 : INF;
  const [nx, ny, nz] = g.n;
  const offs = [];
  for (let dz = -1; dz <= 1; dz++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const m = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
        if (m === 0) continue;
        offs.push([dx, dy, dz, m === 1 ? 3 : m === 2 ? 4 : 5]);
      }
  const before = offs.filter(([dx, dy, dz]) => dz < 0 || (dz === 0 && (dy < 0 || (dy === 0 && dx < 0))));
  const after = offs.filter((o) => !before.includes(o));
  const pass = (list, forward) => {
    for (let k0 = 0; k0 < nz; k0++) {
      const k = forward ? k0 : nz - 1 - k0;
      for (let j0 = 0; j0 < ny; j0++) {
        const j = forward ? j0 : ny - 1 - j0;
        for (let i0 = 0; i0 < nx; i0++) {
          const i = forward ? i0 : nx - 1 - i0;
          const c = at(g, i, j, k);
          let best = d[c];
          if (best === 0) continue;
          for (const [dx, dy, dz, wgt] of list) {
            const x = i + dx, y = j + dy, z = k + dz;
            if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue;
            const v = d[at(g, x, y, z)] + wgt;
            if (v < best) best = v;
          }
          d[c] = best;
        }
      }
    }
  };
  pass(before, true);
  pass(after, false);
  for (let i = 0; i < g.size; i++) d[i] = (d[i] / 3) * g.h;
  return d;
}

function sample(field, g, p) {
  const i = Math.round((p[0] - g.lo[0]) / g.h);
  const j = Math.round((p[1] - g.lo[1]) / g.h);
  const k = Math.round((p[2] - g.lo[2]) / g.h);
  if (i < 0 || j < 0 || k < 0 || i >= g.n[0] || j >= g.n[1] || k >= g.n[2]) return Infinity;
  return field[at(g, i, j, k)];
}

/** Separable box blur, so the extracted surface comes out smooth rather than
 *  stepped at the voxel size. */
function blur(src, g, passes) {
  let a = Float32Array.from(src);
  let b = new Float32Array(g.size);
  for (let p = 0; p < passes; p++) {
    for (const axis of [0, 1, 2]) {
      const step = axis === 0 ? 1 : axis === 1 ? g.n[0] : g.n[0] * g.n[1];
      const len = g.n[axis];
      for (let c = 0; c < g.size; c++) {
        const coord = Math.floor(c / step) % len;
        const l = coord > 0 ? a[c - step] : a[c];
        const r = coord < len - 1 ? a[c + step] : a[c];
        b[c] = (l + a[c] + r) / 3;
      }
      [a, b] = [b, a];
    }
  }
  return a;
}

/** Naive surface nets: one vertex per surface cell at the mean of its edge
 *  crossings, one quad per crossing edge. Smoother than marching cubes at the
 *  same resolution and has no lookup tables. */
function surfaceNets(F, g, iso) {
  const [nx, ny, nz] = g.n;
  const cx = nx - 1, cy = ny - 1;
  const cellId = (i, j, k) => i + cx * (j + cy * k);
  const vert = new Int32Array(cx * cy * (nz - 1)).fill(-1);
  const pos = [];
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const val = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let q = 0; q < 8; q++) {
          val[q] = F[at(g, i + corner[q][0], j + corner[q][1], k + corner[q][2])] - iso;
          if (val[q] > 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of edges) {
          if (val[a] > 0 === val[b] > 0) continue;
          const t = val[a] / (val[a] - val[b]);
          sx += corner[a][0] + t * (corner[b][0] - corner[a][0]);
          sy += corner[a][1] + t * (corner[b][1] - corner[a][1]);
          sz += corner[a][2] + t * (corner[b][2] - corner[a][2]);
          n++;
        }
        vert[cellId(i, j, k)] = pos.length / 3;
        pos.push(g.lo[0] + (i + sx / n) * g.h, g.lo[1] + (j + sy / n) * g.h, g.lo[2] + (k + sz / n) * g.h);
      }

  const idx = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = F[at(g, i, j, k)] > iso;
        // Edge along x to (i+1, j, k): the four cells sharing it.
        if (i < nx - 1 && here !== F[at(g, i + 1, j, k)] > iso)
          quad(vert[cellId(i, j - 1, k - 1)], vert[cellId(i, j, k - 1)], vert[cellId(i, j, k)], vert[cellId(i, j - 1, k)], here);
        if (j < ny - 1 && here !== F[at(g, i, j + 1, k)] > iso)
          quad(vert[cellId(i - 1, j, k - 1)], vert[cellId(i - 1, j, k)], vert[cellId(i, j, k)], vert[cellId(i, j, k - 1)], here);
        if (k < nz - 1 && here !== F[at(g, i, j, k + 1)] > iso)
          quad(vert[cellId(i - 1, j - 1, k)], vert[cellId(i, j - 1, k)], vert[cellId(i, j, k)], vert[cellId(i - 1, j, k)], here);
      }
  return { pos: Float64Array.from(pos), idx: Uint32Array.from(idx) };
}

/** Signed volume; positive when triangles wind outward. */
function signedVolume(mesh) {
  let v = 0;
  const P = mesh.pos;
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const a = 3 * mesh.idx[t], b = 3 * mesh.idx[t + 1], c = 3 * mesh.idx[t + 2];
    v += dot([P[a], P[a + 1], P[a + 2]], cross([P[b], P[b + 1], P[b + 2]], [P[c], P[c + 1], P[c + 2]])) / 6;
  }
  return v;
}

/** Taubin smoothing — shrink-free Laplacian, to take the last of the voxel
 *  terracing off a derived surface. */
function taubin(mesh, iterations) {
  const n = mesh.pos.length / 3;
  const nbrs = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const a = mesh.idx[t], b = mesh.idx[t + 1], c = mesh.idx[t + 2];
    nbrs[a].add(b).add(c);
    nbrs[b].add(a).add(c);
    nbrs[c].add(a).add(b);
  }
  const P = mesh.pos;
  const tmp = new Float64Array(P.length);
  const step = (f) => {
    for (let v = 0; v < n; v++) {
      const s = nbrs[v];
      if (s.size === 0) {
        tmp.set([P[3 * v], P[3 * v + 1], P[3 * v + 2]], 3 * v);
        continue;
      }
      let x = 0, y = 0, z = 0;
      for (const u of s) {
        x += P[3 * u];
        y += P[3 * u + 1];
        z += P[3 * u + 2];
      }
      tmp[3 * v] = P[3 * v] + f * (x / s.size - P[3 * v]);
      tmp[3 * v + 1] = P[3 * v + 1] + f * (y / s.size - P[3 * v + 1]);
      tmp[3 * v + 2] = P[3 * v + 2] + f * (z / s.size - P[3 * v + 2]);
    }
    P.set(tmp);
  };
  for (let i = 0; i < iterations; i++) {
    step(0.5);
    step(-0.53);
  }
}

/** Keep only the largest connected piece — voxel growth can leave a few
 *  stray islands at the edges of the region. */
function largestComponent(mesh) {
  const n = mesh.pos.length / 3;
  const parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  };
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const a = find(mesh.idx[t]), b = find(mesh.idx[t + 1]), c = find(mesh.idx[t + 2]);
    parent[b] = a;
    parent[find(c)] = a;
  }
  const count = new Map();
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const r = find(mesh.idx[t]);
    count.set(r, (count.get(r) || 0) + 1);
  }
  let best = -1, bestN = -1;
  for (const [r, c] of count) if (c > bestN) [best, bestN] = [r, c];
  const tris = [];
  for (let t = 0; t < mesh.idx.length; t += 3) if (find(mesh.idx[t]) === best) tris.push(mesh.idx[t], mesh.idx[t + 1], mesh.idx[t + 2]);
  return compact({ pos: mesh.pos, idx: Uint32Array.from(tris), seg: mesh.seg });
}

/** A capped tube between two points. */
function tube(p, q, radius, sides) {
  const axis = norm(sub(q, p));
  const ref = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const u = norm(cross(axis, ref));
  const v = cross(axis, u);
  const pos = [];
  const idx = [];
  for (const end of [p, q]) {
    for (let s = 0; s < sides; s++) {
      const a = (2 * Math.PI * s) / sides;
      const off = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)];
      pos.push(end[0] + off[0] * radius, end[1] + off[1] * radius, end[2] + off[2] * radius);
    }
  }
  pos.push(...p, ...q);
  const cp = 2 * sides, cq = 2 * sides + 1;
  for (let s = 0; s < sides; s++) {
    const a = s, b = (s + 1) % sides;
    idx.push(a, b, sides + b, a, sides + b, sides + a);
    idx.push(cp, b, a);
    idx.push(cq, sides + a, sides + b);
  }
  return { pos: Float64Array.from(pos), idx: Uint32Array.from(idx) };
}

// ------------------------------------------------------------------ derived parts

/** Grow the ventricular myocardium out of the real cavities. */
function deriveMyocardium(meshes) {
  const lv = meshes['lv-cavity'];
  const rv = meshes['rv-cavity'];
  // Anything the wall must not grow into: the atria and the two great artery
  // roots. A voxel only becomes myocardium if a ventricle is its nearest
  // chamber, which also stops the wall at the atrioventricular groove.
  const other = merge([meshes['la-cavity'], meshes['ra-cavity'], meshes['aorta-ascending'], meshes['pulmonary-trunk']]);

  const b = bounds([lv, rv]);
  const g = makeGrid(b.lo.map((v) => v - 18), b.hi.map((v) => v + 18), 1.0);
  console.log(`  voxel grid ${g.n.join('×')} at ${g.h} mm`);

  const mLV = voxelize(lv, g);
  const mRV = voxelize(rv, g);
  const mOther = voxelize(other, g);
  const dLV = distance(mLV, g);
  const dRV = distance(mRV, g);
  const dOther = distance(mOther, g);

  // Calibrate wall thickness against the real coronaries, which run on the
  // epicardium: the LAD, diagonals and circumflex sit on the LV, the RCA's
  // marginal branch on the RV free wall. A vessel vertex lies on the wall's
  // outer surface plus up to one vessel diameter, so the median distance less
  // about one radius is where the epicardium is.
  const median = (xs) => xs.sort((x, y) => x - y)[Math.floor(xs.length / 2)];
  const onLV = [];
  for (const id of ['lad', 'diagonals', 'lcx']) {
    const m = meshes[id];
    for (let i = 0; i < m.pos.length; i += 3) {
      const p = [m.pos[i], m.pos[i + 1], m.pos[i + 2]];
      const d = sample(dLV, g, p);
      if (d < 30 && d < sample(dRV, g, p)) onLV.push(d);
    }
  }
  const onRV = [];
  for (const id of ['rca-marginal']) {
    const m = meshes[id];
    for (let i = 0; i < m.pos.length; i += 3) {
      const p = [m.pos[i], m.pos[i + 1], m.pos[i + 2]];
      const d = sample(dRV, g, p);
      if (d < 20 && d < sample(dLV, g, p)) onRV.push(d);
    }
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const tLV = clamp(median(onLV) - 1.2, 6, 13);
  // The RV floor is 3 mm: the marginal branch puts this model's free wall at
  // 2.5–3.7 mm, and anything thinner pinholes once the mesh is simplified.
  const tRV = clamp(median(onRV) - 1.2, 3, 7);
  console.log(
    `  wall thickness from coronaries: LV ${tLV.toFixed(1)} mm (median of ${onLV.length} vessel points), ` +
      `RV ${tRV.toFixed(1)} mm (median of ${onRV.length})`,
  );

  const solid = new Uint8Array(g.size);
  let septumGap = Infinity;
  for (let c = 0; c < g.size; c++) {
    if (mLV[c] || mRV[c] || mOther[c]) continue;
    const near = Math.min(dLV[c], dRV[c]);
    if (dOther[c] < near) continue;
    if (dLV[c] <= tLV || dRV[c] <= tRV) solid[c] = 1;
    if (dLV[c] + dRV[c] < septumGap) septumGap = dLV[c] + dRV[c];
  }

  const F = blur(solid, g, 2);
  let myo = surfaceNets(F, g, 0.5);
  if (signedVolume(myo) < 0) {
    for (let t = 0; t < myo.idx.length; t += 3) [myo.idx[t + 1], myo.idx[t + 2]] = [myo.idx[t + 2], myo.idx[t + 1]];
  }
  myo = largestComponent(myo);
  taubin(myo, 8);

  // Segment labels, per vertex.
  const lvC = centroid(lv);
  let axis = principalAxis(lv);
  // Point the axis base → apex: the apex is the end far from the left atrium.
  if (dot(axis, sub(centroid(meshes['la-cavity']), lvC)) > 0) axis = scale(axis, -1);
  const toward = (v) => norm(perp(v, axis));
  // The short-axis frame is anchored the way a sonographer reads PSAX: the
  // septum faces the right ventricle, and the inferior wall faces the
  // diaphragm. "Anterior" is not usable as a reference here — the RV lies in
  // front of the LV, so once projected onto the short-axis plane, anterior and
  // septal point almost the same way and the frame collapses.
  const septal = toward(sub(centroid(rv), lvC));
  const inferior = toward([0, 0, -1]);
  // Angles start at the middle of the septum and run toward the inferior wall.
  let turnAxis = norm(cross(septal, inferior));
  if (dot(turnAxis, axis) < 0) turnAxis = scale(turnAxis, -1);
  const across = cross(turnAxis, septal);
  const angleOf = (p) => {
    const v = perp(sub(p, lvC), axis);
    const a = Math.atan2(dot(v, across), dot(v, septal));
    return a < 0 ? a + 2 * Math.PI : a;
  };
  console.log(
    `  septum→inferior wall spans ${((angleOf(sub(lvC, scale(inferior, -10))) * 180) / Math.PI).toFixed(0)}° ` +
      '(about 90° expected)',
  );
  // How far along the long axis each vertex sits, 0 at the base, 1 at apex.
  let tMin = Infinity, tMax = -Infinity;
  for (let i = 0; i < lv.pos.length; i += 3) {
    const t = dot(sub([lv.pos[i], lv.pos[i + 1], lv.pos[i + 2]], lvC), axis);
    tMin = Math.min(tMin, t);
    tMax = Math.max(tMax, t);
  }
  const pvC = centroid(merge([meshes['pv-anterior'], meshes['pv-right'], meshes['pv-left']]));
  const rvC = centroid(rv);

  // Six 60° sectors round the ring, from the middle of the septum: the AHA
  // basal and mid-cavity segments, in the order an echo report walks them.
  const ring = ['ivs-inferior', 'lv-inferior', 'lv-inferolateral', 'lv-anterolateral', 'lv-anterior', 'ivs-anterior'];
  const sectorOf = (p) => ring[Math.floor(((angleOf(p) * 180) / Math.PI) / 60) % 6];
  const seg = new Uint8Array(myo.pos.length / 3);
  const counts = {};
  for (let v = 0; v < seg.length; v++) {
    const p = [myo.pos[3 * v], myo.pos[3 * v + 1], myo.pos[3 * v + 2]];
    const a = sample(dLV, g, p);
    const r = sample(dRV, g, p);
    let label;
    if (a <= tLV + 3 && r <= tRV + 3) {
      // Between the two cavities: the septum, split anterior / inferior by
      // which half of the ring it falls in.
      label = angleOf(p) < Math.PI ? 'ivs-inferior' : 'ivs-anterior';
    } else if (r - tRV < a - tLV) {
      // RV free wall: the outflow near the pulmonary valve, else whichever
      // way this part of the wall faces — forward (anterior wall, under the
      // sternum), down (inferior wall, on the diaphragm) or out to the right
      // (lateral wall, the acute margin). Those are the three names echo
      // uses: PLAX shows the anterior wall, RV inflow the anterior and
      // inferior, A4C and subcostal 4C the lateral.
      const d = norm(sub(p, rvC));
      if (Math.hypot(...sub(p, pvC)) < 26) label = 'rvot';
      else {
        const facing = { 'rv-anterior': -d[1], 'rv-inferior': -d[2], 'rv-lateral': -d[0] };
        label = Object.entries(facing).sort((x, y) => y[1] - x[1])[0][0];
      }
    } else {
      const t = (dot(sub(p, lvC), axis) - tMin) / (tMax - tMin);
      label = t > 0.86 ? 'lv-apex' : sectorOf(p);
    }
    seg[v] = SEG[label];
    counts[label] = (counts[label] || 0) + 1;
  }
  myo.seg = seg;
  console.log(`  myocardium ${myo.idx.length / 3} triangles, narrowest LV–RV gap ${septumGap.toFixed(1)} mm`);
  console.log('  segments:', Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', '));

  return { myo, frame: { lvC, axis, angleOf } };
}

/** Confirm the two LV papillary muscles sit where their names say: the
 *  posteromedial in the inferior / inferoseptal sector (0–120° in this frame,
 *  measured from mid-septum toward the inferior wall), the anterolateral
 *  across the cavity from it (150–240°). A swap here would mislabel both. */
function checkPapillary(meshes, frame) {
  const deg = (m) => (frame.angleOf(centroid(m)) * 180) / Math.PI;
  const pm = deg(meshes['lv-pap-pm']);
  const al = deg(meshes['lv-pap-al']);
  console.log(`  papillary muscles: posteromedial at ${pm.toFixed(0)}°, anterolateral at ${al.toFixed(0)}°`);
  if (!(pm < 120 || pm > 345) || !(al > 150 && al < 240)) {
    throw new Error('LV papillary muscles are not where their labels say — check the PARTS assignment');
  }
}

/** The ligamentum arteriosum: from the top of the left pulmonary artery near
 *  its origin to the underside of the arch — the remnant of the ductus. */
function deriveLigamentum(meshes) {
  const lpa = meshes.lpa;
  const arch = meshes['aorta-arch'];
  const trunkTop = (() => {
    const m = meshes['pulmonary-trunk'];
    let best = null;
    for (let i = 0; i < m.pos.length; i += 3) if (!best || m.pos[i + 2] > best[2]) best = [m.pos[i], m.pos[i + 1], m.pos[i + 2]];
    return best;
  })();
  const archZ = centroid(arch)[2];
  // Anchor at the LPA's origin — the point on it nearest the top of the
  // pulmonary trunk — rather than wherever the two vessels happen to pass
  // closest, which in this model is a near-touch with no room for a cord.
  let origin = null;
  for (let i = 0; i < lpa.pos.length; i += 3) {
    const p = [lpa.pos[i], lpa.pos[i + 1], lpa.pos[i + 2]];
    if (p[2] < trunkTop[2] - 4) continue;
    const d = Math.hypot(...sub(p, trunkTop));
    if (!origin || d < origin.d) origin = { p, d };
  }
  let best = null;
  for (let j = 0; origin && j < arch.pos.length; j += 3) {
    const q = [arch.pos[j], arch.pos[j + 1], arch.pos[j + 2]];
    if (q[2] > archZ) continue;
    const d = Math.hypot(...sub(origin.p, q));
    if (!best || d < best.d) best = { p: origin.p, q, d };
  }
  if (!best || best.d > 25 || best.d < 3) {
    console.log('  ligamentum arteriosum: no plausible attachment points, skipped');
    return null;
  }
  // Sink both ends a millimetre into the vessels so the cord reads as
  // attached rather than touching.
  const dir = norm(sub(best.q, best.p));
  const p = sub(best.p, scale(dir, 1));
  const q = [best.q[0] + dir[0], best.q[1] + dir[1], best.q[2] + dir[2]];
  console.log(`  ligamentum arteriosum ${best.d.toFixed(1)} mm long`);
  return tube(p, q, 2.2, 10);
}

// ------------------------------------------------------------------ main

async function main() {
  const fromIdx = process.argv.indexOf('--from');
  const dir = fromIdx > 0 ? path.resolve(process.argv[fromIdx + 1]) : CACHE;
  const wanted = Object.values(PARTS).flat();
  if (new Set(wanted).size !== wanted.length) throw new Error('a mesh is assigned to two parts');
  if (fromIdx < 0) await fetchMeshes(dir, wanted);

  console.log('reading meshes…');
  const meshes = {};
  for (const [id, fjs] of Object.entries(PARTS)) meshes[id] = merge(fjs.map((fj) => readObj(path.join(dir, `${fj}.obj`))));

  // Trim vessels that run far from the heart.
  const ra = bounds([meshes['ra-cavity']]);
  const archTop = bounds([meshes['aorta-arch']]).hi[2];
  meshes.ivc = clip(meshes.ivc, (x, y, z) => z > ra.lo[2] - 28);
  for (const id of ['brachiocephalic', 'l-common-carotid', 'l-subclavian']) {
    meshes[id] = clip(meshes[id], (x, y, z) => z < archTop + 32);
  }

  console.log('deriving myocardium…');
  const { myo, frame } = deriveMyocardium(meshes);
  meshes.myocardium = myo;
  checkPapillary(meshes, frame);
  const lig = deriveLigamentum(meshes);
  if (lig) meshes['lig-arteriosum'] = lig;

  // Centre on the heart and turn into Y-up with the patient facing +Z:
  // body (x left, y posterior, z superior) → scene (x, z, −y). A proper
  // rotation, so nothing is mirrored.
  const heartC = centroid(merge([meshes['lv-cavity'], meshes['rv-cavity'], meshes['la-cavity'], meshes['ra-cavity']]));
  for (const m of Object.values(meshes)) {
    for (let i = 0; i < m.pos.length; i += 3) {
      const x = m.pos[i] - heartC[0], y = m.pos[i + 1] - heartC[1], z = m.pos[i + 2] - heartC[2];
      m.pos[i] = x;
      m.pos[i + 1] = z;
      m.pos[i + 2] = -y;
    }
  }

  console.log('simplifying…');
  const { MeshoptSimplifier, MeshoptEncoder } = await import('meshoptimizer');
  await MeshoptSimplifier.ready;
  await MeshoptEncoder.ready;
  const out = {};
  let before = 0, after = 0;
  for (const [id, m] of Object.entries(meshes)) {
    const pos32 = Float32Array.from(m.pos);
    const target = Math.max(36, Math.floor((m.idx.length * keepRatio(id)) / 3) * 3);
    const [idx] = MeshoptSimplifier.simplify(m.idx, pos32, 3, target, 0.004, ['LockBorder']);
    out[id] = compact({ pos: m.pos, idx, seg: m.seg });
    before += m.idx.length / 3;
    after += idx.length / 3;
  }
  console.log(`  ${before} → ${after} triangles`);

  console.log('writing GLB…');
  const { Document, NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS, EXTMeshoptCompression } = await import('@gltf-transform/extensions');
  const { quantize, reorder } = await import('@gltf-transform/functions');

  const doc = new Document();
  doc.getRoot().getAsset().generator = 'anatomy-quiz scripts/build-heart.cjs';
  const buffer = doc.createBuffer();
  const scene = doc.createScene('heart');
  const derived = new Set(['myocardium', 'lig-arteriosum']);
  for (const [id, m] of Object.entries(out)) {
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(m.pos)).setBuffer(buffer))
      .setIndices(
        doc
          .createAccessor()
          .setType('SCALAR')
          .setArray(m.pos.length / 3 < 65536 ? Uint16Array.from(m.idx) : Uint32Array.from(m.idx))
          .setBuffer(buffer),
      );
    if (m.seg) {
      // Float rather than byte: meshopt attribute streams need a 4-byte
      // stride, and a run of identical floats compresses to almost nothing.
      prim.setAttribute('_SEGMENT', doc.createAccessor().setType('SCALAR').setArray(Float32Array.from(m.seg)).setBuffer(buffer));
    }
    const mesh = doc.createMesh(id).addPrimitive(prim);
    const node = doc.createNode(id).setMesh(mesh);
    node.setExtras({ source: derived.has(id) ? 'derived' : 'BodyParts3D', fma: PARTS[id] ?? [] });
    scene.addChild(node);
  }

  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^POSITION$/, quantizePosition: 14 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({
    method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
  });

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await io.write(OUT, doc);
  console.log(`wrote ${path.relative(ROOT, OUT)} — ${(fs.statSync(OUT).size / 1e6).toFixed(2)} MB, ${Object.keys(out).length} parts`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
