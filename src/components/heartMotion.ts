import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HEART_PARTS } from '../data/heart3d';
import { reducedMotion } from '../motion';

/** Movement for the 3D heart: camera moves, opening the heart out along its
 *  long axis, and blood flow drawn as moving particles. Everything here moves
 *  or fades parts already in the model; nothing is invented, so there is no
 *  beating and no valve motion, which the model has no data for. */

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Calls `step` every frame for `ms` with an eased 0 → 1. With reduced motion
 *  it jumps straight to the end. Returns a cancel function. */
export function tween(ms: number, step: (k: number) => void, done?: () => void): () => void {
  if (ms <= 0 || reducedMotion()) {
    step(1);
    done?.();
    return () => {};
  }
  let cancelled = false;
  let raf = 0;
  const start = performance.now();
  const frame = (now: number) => {
    if (cancelled) return;
    const t = Math.min(1, (now - start) / ms);
    step(ease(t));
    if (t < 1) raf = requestAnimationFrame(frame);
    else done?.();
  };
  raf = requestAnimationFrame(frame);
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
  };
}

// ------------------------------------------------------------------ camera

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  up: THREE.Vector3;
}

/** Swing the camera round to a new pose: it turns about the target rather
 *  than cutting through the heart, and its distance changes smoothly. */
export function flyCamera(camera: THREE.PerspectiveCamera, controls: OrbitControls, to: CameraPose, ms: number): () => void {
  const fromTarget = controls.target.clone();
  const fromOffset = camera.position.clone().sub(fromTarget);
  const fromUp = camera.up.clone();
  const toOffset = to.position.clone().sub(to.target);
  const d0 = fromOffset.clone().normalize();
  const d1 = toOffset.clone().normalize();
  const turn = new THREE.Quaternion().setFromUnitVectors(d0, d1);
  const part = new THREE.Quaternion();
  const l0 = fromOffset.length();
  const l1 = toOffset.length();
  return tween(ms, (k) => {
    part.identity().slerp(turn, k);
    const up = fromUp.clone().applyQuaternion(part).lerp(to.up, k);
    if (up.lengthSq() < 1e-6) up.copy(to.up);
    controls.target.lerpVectors(fromTarget, to.target, k);
    camera.up.copy(up.normalize());
    camera.position.copy(controls.target).add(d0.clone().applyQuaternion(part).multiplyScalar(l0 + (l1 - l0) * k));
    controls.update();
  });
}

// ------------------------------------------------------------------ geometry

/** World-space positions of a mesh, every `step`th vertex. */
export function worldPoints(mesh: THREE.Mesh, step = 1): THREE.Vector3[] {
  const attr = mesh.geometry.getAttribute('position');
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < attr.count; i += step) {
    out.push(new THREE.Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld));
  }
  return out;
}

export function centreOf(points: THREE.Vector3[]): THREE.Vector3 {
  const c = new THREE.Vector3();
  for (const p of points) c.add(p);
  return c.divideScalar(Math.max(1, points.length));
}

export interface HeartFrame {
  centre: THREE.Vector3;
  radius: number;
  lvCentre: THREE.Vector3;
  /** LV long axis, base → apex. */
  axis: THREE.Vector3;
  aortic: THREE.Vector3;
  tricuspid: THREE.Vector3;
  mitral: THREE.Vector3;
  pulmonic: THREE.Vector3;
  apex: THREE.Vector3;
}

// ------------------------------------------------------------------ opening

const ATRIAL = new Set(['ra-wall', 'la-wall', 'ra-cavity', 'la-cavity', 'rspv', 'ripv', 'lspv', 'lipv']);
const VENTRICULAR = new Set(['myocardium', 'lv-cavity', 'rv-cavity']);

/** How far each part moves when the heart is opened, in its parent's space.
 *  The heart comes apart at the valve plane: the valves stay put, the
 *  ventricles drop toward the apex, the atria and the veins entering them
 *  rise, the great arteries rise further, and the coronary vessels lift off
 *  the surface they run over. */
export function openOffsets(meshes: Map<string, THREE.Mesh>, f: HeartFrame): Map<string, THREE.Vector3> {
  const toBase = f.axis.clone().negate();
  const out = new Map<string, THREE.Vector3>();
  for (const [id, mesh] of meshes) {
    const group = HEART_PARTS[id]?.group;
    const c = centreOf(worldPoints(mesh, 8));
    const move = new THREE.Vector3();
    if (group === 'valve') {
      // Stays: the plane everything opens from.
    } else if (ATRIAL.has(id) || group === 'vein') {
      move.copy(toBase).multiplyScalar(f.radius * 0.2);
    } else if (group === 'artery' || group === 'fibrous') {
      move.copy(toBase).multiplyScalar(f.radius * 0.38);
    } else if (VENTRICULAR.has(id) || group === 'apparatus') {
      move.copy(f.axis).multiplyScalar(f.radius * 0.26);
    } else if (group === 'coronary' || group === 'cardiac-vein') {
      const away = c.clone().sub(f.lvCentre);
      away.sub(f.axis.clone().multiplyScalar(away.dot(f.axis))).normalize();
      move.copy(f.axis).multiplyScalar(f.radius * 0.26).add(away.multiplyScalar(f.radius * 0.14));
    }
    mesh.userData.basePosition ??= mesh.position.clone();
    const parent = mesh.parent;
    const local = parent
      ? parent.worldToLocal(c.clone().add(move)).sub(parent.worldToLocal(c.clone()))
      : move;
    out.set(id, local);
  }
  return out;
}

/** Place every part `t` of the way open (0 closed, 1 open). */
export function applyOpen(meshes: Map<string, THREE.Mesh>, offsets: Map<string, THREE.Vector3>, t: number) {
  for (const [id, mesh] of meshes) {
    const base = mesh.userData.basePosition as THREE.Vector3 | undefined;
    const off = offsets.get(id);
    if (!base || !off) continue;
    mesh.position.copy(base).addScaledVector(off, t);
    mesh.updateMatrixWorld();
  }
}

// ------------------------------------------------------------------ blood flow

export interface FlowPath {
  oxygenated: boolean;
  points: THREE.Vector3[];
  /** Where the blood speeds up: the valves it crosses. */
  valves: THREE.Vector3[];
  /** Where it slows: the chambers it fills. */
  chambers: THREE.Vector3[];
}

/** The routes through the heart, from the model's own parts: each vena cava
 *  through the right heart to a pulmonary artery, and two pulmonary veins
 *  through the left heart to the aortic arch. Measured with the heart closed. */
export function flowPaths(meshes: Map<string, THREE.Mesh>, f: HeartFrame): FlowPath[] {
  const pts = new Map<string, THREE.Vector3[]>();
  const of = (id: string) => {
    let p = pts.get(id);
    if (!p) {
      const mesh = meshes.get(id);
      p = mesh ? worldPoints(mesh, 2) : [];
      pts.set(id, p);
    }
    return p;
  };
  const centre = (id: string) => centreOf(of(id));
  /** The vertex of a part nearest a point: keeps a waypoint on the part. */
  const nearest = (id: string, to: THREE.Vector3) =>
    of(id).reduce((b, p) => (p.distanceToSquared(to) < b.distanceToSquared(to) ? p : b), of(id)[0] ?? to).clone();
  /** The vertex furthest from a point: the open end of a vessel. */
  const furthest = (id: string, from: THREE.Vector3) =>
    of(id).reduce((b, p) => (p.distanceToSquared(from) > b.distanceToSquared(from) ? p : b), of(id)[0] ?? from).clone();
  const has = (id: string) => of(id).length > 0;

  const ra = centre('ra-cavity');
  const la = centre('la-cavity');
  // The right ventricle is a crescent, so its centre can fall in the septum:
  // aim for its own wall partway from the tricuspid valve to the apex.
  const rv = nearest('rv-cavity', f.tricuspid.clone().lerp(f.apex, 0.45));
  // Blood heads for the apex before turning up to the outflow.
  const lv = f.lvCentre.clone().lerp(f.apex, 0.3);
  const trunk = centre('pulmonary-trunk');
  const ascending = centre('aorta-ascending');
  const arch = of('aorta-arch');
  const archTop = arch.reduce((b, p) => (p.y > b.y ? p : b), arch[0] ?? ascending).clone();
  const archEnd = furthest('aorta-arch', ascending);

  const paths: FlowPath[] = [];
  const venous = (cava: string, artery: string) => {
    if (!has(cava) || !has(artery)) return;
    paths.push({
      oxygenated: false,
      points: [furthest(cava, ra), centre(cava), ra, f.tricuspid, rv, f.pulmonic, trunk, centre(artery), furthest(artery, trunk)],
      valves: [f.tricuspid, f.pulmonic],
      chambers: [ra, rv],
    });
  };
  const arterial = (vein: string) => {
    if (!has(vein)) return;
    paths.push({
      oxygenated: true,
      points: [furthest(vein, la), centre(vein), la, f.mitral, lv, f.aortic, ascending, archTop, archEnd],
      valves: [f.mitral, f.aortic],
      chambers: [la, lv],
    });
  };
  venous('svc', 'rpa');
  venous('ivc', 'lpa');
  arterial('rspv');
  arterial('lipv');
  return paths;
}

function dotTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  // A coloured centre with a dark rim, so a red dot still shows over the red
  // aorta it is running through.
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,1)');
  grad.addColorStop(0.62, 'rgba(0,0,0,0.85)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// Blood speeds up through a narrowing and slows where it widens (the
// continuity equation behind Doppler measurements). These speeds only show
// that idea; they are not measured. The model is in millimetres.
const SPEED = 40; // in the vessels, mm a second
const VALVE_GAIN = 1.6; // up to 2.6 times as fast at a valve
const CHAMBER_SLOW = 0.5; // down to half as fast in the middle of a chamber
const VALVE_REACH = 9; // mm
const CHAMBER_REACH = 14; // mm
const GAP = 0.25; // seconds between particles: 10 mm apart in the vessels
const SAMPLES = 400;

/** Speed at a point on a route: a bump at each valve, a dip in each chamber. */
function speedAt(p: THREE.Vector3, path: FlowPath) {
  const bump = (centres: THREE.Vector3[], reach: number) =>
    centres.reduce((m, c) => Math.max(m, Math.exp(-p.distanceToSquared(c) / (reach * reach))), 0);
  return SPEED * (1 + VALVE_GAIN * bump(path.valves, VALVE_REACH)) * (1 - CHAMBER_SLOW * bump(path.chambers, CHAMBER_REACH));
}

/** Particles running along the flow paths over a faint line showing the
 *  whole route, both drawn over the model so they show through the walls,
 *  and cut by the same planes as the model, so a slice shows only the blood
 *  crossing it. Particles leave at even times, so they bunch up where the
 *  blood slows and spread out where it speeds up. `update` takes seconds
 *  since the start. */
export function makeFlow(scene: THREE.Scene, paths: FlowPath[], planes: THREE.Plane[] = []) {
  const texture = dotTexture();
  const runs = paths.map((path) => {
    const curve = new THREE.CatmullRomCurve3(path.points, false, 'centripetal');
    const samples = curve.getSpacedPoints(SAMPLES);
    const step = curve.getLength() / SAMPLES;
    // Time to reach each sample, from the speed over each step.
    const times = [0];
    for (let k = 1; k < samples.length; k++) {
      const mid = samples[k - 1].clone().add(samples[k]).multiplyScalar(0.5);
      times.push(times[k - 1] + step / speedAt(mid, path));
    }
    const period = times[times.length - 1];
    const count = Math.max(8, Math.round(period / GAP));
    const colour = path.oxygenated ? 0xff8a8a : 0x8cc6ff;
    const route = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(samples),
      new THREE.LineBasicMaterial({
        color: colour,
        transparent: true,
        opacity: 0.35,
        depthTest: false,
        depthWrite: false,
        clippingPlanes: planes,
      }),
    );
    route.renderOrder = 9;
    route.frustumCulled = false;
    scene.add(route);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const material = new THREE.PointsMaterial({
      color: colour,
      size: 11,
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      clippingPlanes: planes,
    });
    const points = new THREE.Points(geometry, material);
    points.renderOrder = 10;
    points.frustumCulled = false;
    scene.add(points);
    return { samples, times, count, period, geometry, material, points, route };
  });
  return {
    update(seconds: number) {
      for (const r of runs) {
        const pos = r.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < r.count; i++) {
          // A frame's timestamp can be a little before the recorded start.
          const u = (((i / r.count + Math.max(0, seconds) / r.period) % 1) + 1) % 1;
          // Find the step this time falls in, then how far along it.
          const time = u * r.period;
          let lo = 0;
          let hi = r.times.length - 1;
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (r.times[mid] <= time) lo = mid;
            else hi = mid;
          }
          const a = r.samples[lo];
          const b = r.samples[hi];
          const t = (time - r.times[lo]) / (r.times[hi] - r.times[lo] || 1);
          pos.setXYZ(i, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
        }
        pos.needsUpdate = true;
      }
    },
    dispose() {
      for (const r of runs) {
        scene.remove(r.points, r.route);
        r.geometry.dispose();
        r.material.dispose();
        r.route.geometry.dispose();
        r.route.material.dispose();
      }
      texture.dispose();
    },
  };
}
