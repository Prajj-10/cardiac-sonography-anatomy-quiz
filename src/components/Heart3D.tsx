import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, Play, Square } from 'lucide-react';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  HEART_ATTRIBUTION,
  HEART_COLOURS,
  HEART_GROUP_LABELS,
  HEART_PARTS,
  HEART_VIEWS,
  MYO_SEGMENTS,
  MYOCARDIUM_COLOUR,
  type HeartGroup,
} from '../data/heart3d';
import { PSAX_LEVELS, segKey, type CutMode } from '../data/heart3dQuiz';
import type { RegionStats, WorkflowStats } from '../types';
import { useHeartQuiz, type Directive, type Tone } from './HeartQuiz';
import { linkTo, useQueryParam } from '../router';
import { diagramById } from '../data';
import { learnPath } from '../content';
import {
  applyOpen,
  centreOf,
  flowPaths,
  flyCamera,
  makeFlow,
  openOffsets,
  tween,
  worldPoints,
  type CameraPose,
  type FlowPath,
} from './heartMotion';
import { reducedMotion } from '../motion';

/** The rotatable heart.
 *
 *  Loaded only when this screen opens — three.js and the model together are
 *  several times the size of the rest of the app, and most sessions never
 *  come here. Everything three.js owns lives in one ref rather than React
 *  state: React drives what should be shown, and the effects below push those
 *  decisions into the scene and ask for a single redraw.
 */

interface Picked {
  id: string;
  /** For the myocardium, which wall segment. */
  segment?: number;
  point: THREE.Vector3;
  /** Everything visible under the finger, as keys, nearest first. */
  alts?: string[];
}

interface Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  meshes: Map<string, THREE.Mesh>;
  plane: THREE.Plane;
  /** Where the heart is and which way it points, measured from the model. */
  frame: {
    centre: THREE.Vector3;
    radius: number;
    lvCentre: THREE.Vector3;
    /** LV long axis, base → apex. */
    axis: THREE.Vector3;
    /** Range along the axis from the aortic valve to just short of the apex. */
    levels: [number, number];
    aortic: THREE.Vector3;
    tricuspid: THREE.Vector3;
    mitral: THREE.Vector3;
    pulmonic: THREE.Vector3;
    apex: THREE.Vector3;
    rv: THREE.Vector3;
  };
  /** Cancels the camera move under way, if any. */
  cameraCancel?: () => void;
  /** How far each part moves when the heart is opened. */
  openOffsets?: Map<string, THREE.Vector3>;
  /** The blood-flow routes, measured with the heart closed. */
  flow?: FlowPath[];
  /** The back face of a slab cut — echo planes keep a slice, not half a heart. */
  backPlane: THREE.Plane;
  render: () => void;
}

const CUT_LABELS: Record<CutMode, string> = {
  none: 'Whole heart',
  toward: 'Cut toward me',
  psax: 'Short axis (PSAX)',
  plax: 'Long axis (PLAX)',
  a4c: 'Four chamber (A4C)',
};

/** The PSAX levels on the slider, as fractions from aortic valve to apex. */
const PSAX_STOPS = [
  { at: PSAX_LEVELS.aortic, label: 'Aortic valve', level: 'aortic valve', view: 'echo-psax-aortic' },
  { at: PSAX_LEVELS.mitral, label: 'Mitral valve', level: 'mitral valve', view: 'echo-psax-mitral' },
  { at: PSAX_LEVELS.papillary, label: 'Papillary', level: 'papillary muscles', view: 'echo-psax-papillary' },
  { at: PSAX_LEVELS.apex, label: 'Apex', level: 'apex', view: 'echo-psax-apex' },
];

/** How far the depth slider moves a long-axis or four-chamber plane, in mm. */
const DEPTH_MM = 25;

type Frame = {
  apex: THREE.Vector3;
  mitral: THREE.Vector3;
  aortic: THREE.Vector3;
  tricuspid: THREE.Vector3;
  pulmonic: THREE.Vector3;
  lvCentre: THREE.Vector3;
};

/** The plane of a long-axis or four-chamber cut at depth 0: its normal and a
 *  point on it, both measured from the model's own valves. */
function cutBasis(cut: 'plax' | 'a4c', f: Frame): { n: THREE.Vector3; mid: THREE.Vector3 } {
  const through3 = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if (cut === 'plax') {
    // Through the apex and both left-sided valves, the plane PLAX is defined by.
    return { n: through3(f.apex, f.mitral, f.aortic), mid: f.mitral.clone().add(f.aortic).multiplyScalar(0.5).lerp(f.lvCentre, 0.4) };
  }
  // Through the apex and both AV valves: four chamber rather than five.
  return { n: through3(f.apex, f.mitral, f.tricuspid), mid: f.mitral.clone().add(f.tricuspid).multiplyScalar(0.5).lerp(f.apex, 0.15) };
}

interface CutStop {
  at: number;
  label: string;
  /** The echo view the slice matches. */
  view: string;
}

/** Where on a cut's slider each standard view is. The tilted views are found
 *  from the model: RV inflow is the plane moved through the tricuspid valve,
 *  A5C through the aortic valve. (RV outflow is not here: it comes from
 *  rotating the plane, which sliding it cannot show.) */
function cutStops(cut: CutMode, f: Frame): CutStop[] {
  if (cut === 'psax') return PSAX_STOPS.map((s) => ({ at: s.at, label: `Short axis at the ${s.level}`, view: s.view }));
  if (cut !== 'plax' && cut !== 'a4c') return [];
  const { n, mid } = cutBasis(cut, f);
  const toward = (p: THREE.Vector3) => Math.max(-1, Math.min(1, n.dot(p.clone().sub(mid)) / DEPTH_MM));
  if (cut === 'plax') {
    return [
      { at: 0, label: 'Parasternal long axis', view: 'echo-plax' },
      { at: toward(f.tricuspid), label: 'Tilted toward the tricuspid valve: RV inflow', view: 'echo-rv-inflow' },
    ];
  }
  return [
    { at: 0, label: 'Apical four chamber', view: 'echo-a4c' },
    { at: toward(f.aortic), label: 'Tilted anterior: the aortic valve comes in (A5C)', view: 'echo-a5c' },
  ];
}

/** The order a sweep visits the stops in, coming back to the standard view. */
function sweepSequence(cut: CutMode, f: Frame): number[] {
  const stops = cutStops(cut, f);
  if (cut === 'psax') return stops.map((s) => s.at);
  return [0, stops[1].at, 0];
}

const SWEEP_HINTS: Partial<Record<CutMode, string>> = {
  psax: 'Steps down from the aortic valve to the apex, the levels you reach by tilting the probe from base to apex.',
  plax: 'Tilts toward the tricuspid valve, where the RV inflow view is, and back to the long axis.',
  a4c: 'Tilts anterior until the aortic valve and LV outflow come in: A5C.',
};

/** Parts inside the heart: selecting one fades the walls so it can be seen. */
const INSIDE = new Set<HeartGroup>(['valve', 'apparatus', 'chamber']);

/** Highlight colours. A lit part takes the colour outright rather than a
 *  tint, so a red coronary still visibly changes when it is picked. A wrong
 *  tap is violet, not red: the model is already red and blue, and a red
 *  coronary marked red would not look marked at all. */
const TONE_COLOURS: Record<Tone, string> = {
  target: '#ffc24d',
  correct: '#7cecaa',
  wrong: '#e5282b',
};

/** How far the walls are turned down when a quiz needs to show inside. */
const SEE_THROUGH = 0.3;

const WALLS = new Set(['myocardium', 'ra-wall', 'la-wall']);

function groupOf(id: string): HeartGroup {
  return HEART_PARTS[id]?.group ?? 'wall';
}


/** Principal axis of a point cloud by power iteration on its covariance. */
function principalAxis(points: THREE.Vector3[]): THREE.Vector3 {
  const c = centreOf(points);
  const m = new THREE.Matrix3();
  const e = m.elements;
  for (const p of points) {
    const d = [p.x - c.x, p.y - c.y, p.z - c.z];
    for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) e[r * 3 + s] += d[r] * d[s];
  }
  const v = new THREE.Vector3(1, 1, 1).normalize();
  for (let k = 0; k < 60; k++) v.applyMatrix3(m).normalize();
  return v;
}

/** Darken back faces, so a cut-open wall reads as solid tissue sliced
 *  through rather than as the inside of a balloon. */
function shadeBackFaces(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.52;',
    );
  };
}

interface Props {
  /** On the quiz screen. A separate history entry, so Back ends the quiz
   *  rather than leaving the heart. */
  quiz?: boolean;
  onStartQuiz?: () => void;
  onEndQuiz?: () => void;
  onStatsChange?: (stats: Record<string, RegionStats>) => void;
  onFlowStatsChange?: (stats: Record<string, WorkflowStats>) => void;
}

/** Which key a tap on a mesh is: the part, or for the myocardium the segment. */
function keyOf(id: string, segment?: number) {
  if (id === 'myocardium' && segment !== undefined && MYO_SEGMENTS[segment]) return segKey(MYO_SEGMENTS[segment].id);
  return id;
}

export default function Heart3D({ quiz = false, onStartQuiz, onEndQuiz, onStatsChange, onFlowStatsChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  // Share of the model downloaded, or null while its size is unknown.
  const [loaded, setLoaded] = useState<number | null>(0);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [cut, setCut] = useState<CutMode>('none');
  // Slider: depth for long-axis and toward-me cuts (−1…1), level for PSAX (0…1).
  const [cutPos, setCutPos] = useState(0);
  const [wallOpacity, setWallOpacity] = useState(1);
  const [showPools, setShowPools] = useState(false);
  const [hidden, setHidden] = useState<Set<HeartGroup>>(() => new Set());
  // The model's measured frame, once loaded: the sweep stops come from it.
  const [frame, setFrame] = useState<Engine['frame'] | null>(null);
  const [open, setOpen] = useState(false);
  const [flowing, setFlowing] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  // 0 → 1 as the walls fade for something inside, or for the blood flow.
  const [fade, setFade] = useState(0);
  const fadeRef = useRef(0);
  const openRef = useRef(0);
  const sweepCancel = useRef<(() => void) | null>(null);

  const q = useHeartQuiz({
    active: quiz,
    ready: status === 'ready',
    progress: loaded,
    onStart: () => onStartQuiz?.(),
    onExit: () => onEndQuiz?.(),
    onStatsChange,
    onFlowStatsChange,
  });
  const directive: Directive | null = quiz ? q.directive : null;
  // The pick listener is attached once; it reads whoever should hear the tap
  // through this ref, so it never holds a stale quiz.
  const onPickRef = useRef<(p: Picked | null) => void>(() => {});
  onPickRef.current = (p) => {
    if (quiz) {
      if (p) q.onPick(keyOf(p.id, p.segment), p.alts ?? []);
    } else setPicked(p);
  };
  const baseOpacity = directive?.seeThrough ? Math.min(wallOpacity, SEE_THROUGH) : wallOpacity;
  const effOpacity = baseOpacity + (Math.min(baseOpacity, SEE_THROUGH) - baseOpacity) * fade;
  const effCut: CutMode = directive?.cut?.mode ?? cut;
  const effPos = directive?.cut?.pos ?? cutPos;

  // ---------------------------------------------------------- set up once
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 1, 3000);
    camera.position.set(0, 0, 420);
    scene.add(camera);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a2a, 1.25));
    // A key light carried by the camera, so whichever side is turned toward
    // you is the lit one.
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(120, 180, 260);
    camera.add(key);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.minDistance = 90;
    controls.maxDistance = 900;

    const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    const meshes = new Map<string, THREE.Mesh>();

    const engine: Engine = {
      renderer,
      scene,
      camera,
      controls,
      meshes,
      plane,
      frame: {
        centre: new THREE.Vector3(),
        radius: 100,
        lvCentre: new THREE.Vector3(),
        axis: new THREE.Vector3(0, -1, 0),
        levels: [-40, 40],
        aortic: new THREE.Vector3(),
        tricuspid: new THREE.Vector3(),
        mitral: new THREE.Vector3(),
        pulmonic: new THREE.Vector3(),
        apex: new THREE.Vector3(),
        rv: new THREE.Vector3(),
      },
      backPlane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      render: () => {
        renderer.render(scene, camera);
        placeTag();
      },
    };
    engineRef.current = engine;

    // Keep the name tag pinned to the picked point as the view turns.
    const tagPoint = { current: null as THREE.Vector3 | null };
    (engine as Engine & { tagPoint?: typeof tagPoint }).tagPoint = tagPoint;
    function placeTag() {
      const tag = tagRef.current;
      if (!tag) return;
      const p = tagPoint.current;
      if (!p) {
        tag.style.display = 'none';
        return;
      }
      const v = p.clone().project(camera);
      if (v.z > 1) {
        tag.style.display = 'none';
        return;
      }
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      tag.style.display = 'block';
      tag.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    }

    controls.addEventListener('change', engine.render);
    // Taking hold of the heart stops any camera move under way.
    controls.addEventListener('start', () => engine.cameraCancel?.());

    const fit = () => {
      const w = host.clientWidth;
      const h = Math.max(360, Math.min(720, Math.round(w * 0.78)));
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      engine.render();
    };
    const observer = new ResizeObserver(fit);
    observer.observe(host);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      '/models/heart.glb',
      (gltf) => {
        scene.add(gltf.scene);
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const id = HEART_PARTS[mesh.name] ? mesh.name : mesh.parent?.name ?? mesh.name;
          if (!HEART_PARTS[id]) return;
          mesh.name = id;
          mesh.geometry.computeVertexNormals();
          const group = groupOf(id);
          const material = new THREE.MeshStandardMaterial({
            color: id === 'myocardium' ? 0xffffff : HEART_COLOURS[group],
            roughness: group === 'valve' ? 0.7 : 0.55,
            metalness: 0,
            side: THREE.DoubleSide,
          });
          if (group === 'chamber') {
            material.transparent = true;
            material.opacity = 0.5;
            material.depthWrite = false;
            mesh.visible = false;
          }
          shadeBackFaces(material);
          mesh.userData.base = material.color.clone();
          if (id === 'myocardium') {
            material.vertexColors = true;
            const segAttr = mesh.geometry.getAttribute('_segment');
            mesh.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(segAttr.count * 3), 3));
          }
          mesh.material = material;
          meshes.set(id, mesh);
        });

        // Measure the heart's own axes, so cuts land through real structures
        // rather than through guessed coordinates.
        const all = [...meshes.values()].flatMap((m) => worldPoints(m, 6));
        const box = new THREE.Box3().setFromPoints(all);
        const centre = box.getCenter(new THREE.Vector3());
        const lv = worldPoints(meshes.get('lv-cavity')!);
        const lvCentre = centreOf(lv);
        const axis = principalAxis(lv);
        const la = centreOf(worldPoints(meshes.get('la-cavity')!));
        if (axis.dot(la.clone().sub(lvCentre)) > 0) axis.negate();
        const aortic = centreOf(['av-rcc', 'av-lcc', 'av-ncc'].flatMap((id) => worldPoints(meshes.get(id)!)));
        const tricuspid = centreOf(['tv-anterior', 'tv-posterior', 'tv-septal'].flatMap((id) => worldPoints(meshes.get(id)!)));
        const rv = centreOf(worldPoints(meshes.get('rv-cavity')!));
        const mitral = centreOf(['mv-anterior', 'mv-posterior'].flatMap((id) => worldPoints(meshes.get(id)!)));
        const pulmonic = centreOf(['pv-anterior', 'pv-right', 'pv-left'].flatMap((id) => worldPoints(meshes.get(id)!)));
        let apexT = -Infinity;
        let apex = lvCentre.clone();
        for (const p of lv) {
          const t = p.clone().sub(lvCentre).dot(axis);
          if (t > apexT) [apexT, apex] = [t, p];
        }
        const aorticT = aortic.clone().sub(lvCentre).dot(axis);

        engine.frame = {
          centre,
          radius: box.getSize(new THREE.Vector3()).length() / 2,
          lvCentre,
          axis,
          levels: [aorticT, apexT - 4],
          aortic,
          tricuspid,
          mitral,
          pulmonic,
          apex,
          rv,
        };
        engine.openOffsets = openOffsets(meshes, engine.frame);
        engine.flow = flowPaths(meshes, engine.frame);
        setFrame(engine.frame);
        controls.target.copy(centre);
        camera.position.copy(centre).add(new THREE.Vector3(0, 0, engine.frame.radius * 3.1));
        controls.update();
        setStatus('ready');
        fit();
      },
      (e) => {
        // A compressed response may not say its size; then the bar sweeps.
        const share = e.total > 0 && Number.isFinite(e.total) ? Math.min(0.99, e.loaded / e.total) : null;
        setLoaded((cur) => (share === null ? null : Math.max(cur ?? 0, Math.floor(share * 100) / 100)));
      },
      () => setStatus('error'),
    );

    return () => {
      engine.cameraCancel?.();
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
        }
      });
      engineRef.current = null;
    };
  }, []);

  // ---------------------------------------------------------- picking
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || status !== 'ready') return;
    const canvas = engine.renderer.domElement;
    const raycaster = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;

    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      // A drag is turning the heart, not choosing something.
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
        down = null;
        return;
      }
      down = null;
      const r = canvas.getBoundingClientRect();
      const targets = [...engine.meshes.values()].filter((m) => m.visible);
      const planes = (targets[0]?.material as THREE.Material | undefined)?.clippingPlanes ?? [];
      const cast = (dx: number, dy: number) => {
        raycaster.setFromCamera(
          new THREE.Vector2(
            ((e.clientX + dx - r.left) / r.width) * 2 - 1,
            -((e.clientY + dy - r.top) / r.height) * 2 + 1,
          ),
          engine.camera,
        );
        // The raycaster ignores clipping planes, so drop hits on the part of
        // the heart that has been cut away — otherwise a tap on the open face
        // would pick the wall you can no longer see.
        return raycaster
          .intersectObjects(targets, false)
          .filter((h) => planes.every((pl) => pl.distanceToPoint(h.point) >= 0));
      };
      /** How opaque a surface is drawn: blood pools always half-clear, walls
       *  as the slider says, and anything ghosted by the quiz faint. */
      const alpha = (h: THREE.Intersection) => {
        const m = (h.object as THREE.Mesh).material as THREE.Material;
        return m.transparent ? m.opacity : 1;
      };
      const keyOfHit = (h: THREE.Intersection) => {
        const mesh = h.object as THREE.Mesh;
        const seg =
          mesh.name === 'myocardium' && h.face
            ? Math.round(mesh.geometry.getAttribute('_segment').getX(h.face.a))
            : undefined;
        return { id: mesh.name, segment: seg };
      };

      // Pick what the eye sees most of at that pixel: each surface counts for
      // its own opacity times the light still getting through to it. A valve
      // behind a turned-down wall outweighs the wall; a blood pool outweighs
      // the wall behind it. Everything up to the first opaque surface is
      // visible under the finger, so it is all a fair answer to a question.
      const hits = cast(0, 0);
      const seen: THREE.Intersection[] = [];
      let best: THREE.Intersection | undefined;
      let bestWeight = 0;
      let light = 1;
      for (const h of hits) {
        const a = alpha(h);
        seen.push(h);
        if (a * light > bestWeight + 1e-6) [best, bestWeight] = [h, a * light];
        light *= 1 - a;
        if (light < 0.05) break;
      }
      // Nothing solid under the finger: a leaflet seen edge-on or a chord is
      // thinner than a fingertip, so look a fingertip round the tap.
      if (!seen.some((h) => alpha(h) >= 1)) {
        search: for (const radius of [7, 14]) {
          for (let k = 0; k < 8; k++) {
            const t = (k / 8) * Math.PI * 2;
            const near = cast(Math.cos(t) * radius, Math.sin(t) * radius).find((h) => alpha(h) >= 1);
            if (near) {
              seen.push(near);
              // Only stands in for the tap when the tap itself met nothing.
              best ??= near;
              break search;
            }
          }
        }
      }
      if (!best) {
        onPickRef.current(null);
        return;
      }
      const main = keyOfHit(best);
      const alts = [
        ...new Set(
          seen.map((h) => {
            const k = keyOfHit(h);
            return keyOf(k.id, k.segment);
          }),
        ),
      ];
      onPickRef.current({ ...main, point: best.point.clone(), alts });
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
    };
  }, [status]);

  // ---------------------------------------------------------- push state into the scene
  /** A point on the surface of whatever a key names — the vertex nearest its
   *  centre, so a pinned name lands on the structure rather than in the
   *  cavity a curved wall wraps round. */
  const pointOf = useCallback((key: string): THREE.Vector3 | null => {
    const engine = engineRef.current;
    if (!engine) return null;
    const holder = engine as Engine & { points?: Map<string, THREE.Vector3> };
    holder.points ??= new Map();
    const cached = holder.points.get(key);
    if (cached) return cached;
    const isSeg = key.startsWith('seg:');
    const mesh = engine.meshes.get(isSeg ? 'myocardium' : key);
    if (!mesh) return null;
    let pts: THREE.Vector3[];
    if (isSeg) {
      const index = MYO_SEGMENTS.findIndex((m) => segKey(m.id) === key);
      const seg = mesh.geometry.getAttribute('_segment');
      const pos = mesh.geometry.getAttribute('position');
      pts = [];
      for (let i = 0; i < seg.count; i += 2) {
        if (Math.round(seg.getX(i)) === index) {
          pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld));
        }
      }
    } else pts = worldPoints(mesh, 2);
    if (pts.length === 0) return null;
    const c = centreOf(pts);
    let best = pts[0];
    for (const p of pts) if (p.distanceToSquared(c) < best.distanceToSquared(c)) best = p;
    // Only the closed heart's points are kept: opened, the parts have moved.
    if (openRef.current === 0) holder.points.set(key, best);
    return best;
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || status !== 'ready') return;
    const myoColour = new THREE.Color(MYOCARDIUM_COLOUR);

    // Exploring lights the one thing tapped; a quiz lights what it asks about.
    const lit: Record<string, Tone> = directive
      ? directive.highlight
      : picked
        ? { [keyOf(picked.id, picked.segment)]: 'target' }
        : {};
    const toneColour = (t: Tone) => new THREE.Color(TONE_COLOURS[t]);
    // While an answer is shown, unlit parts go grey so a red artery is never
    // read as a wrong answer.
    const mute = !!directive?.muteRest;
    const greyOf = (c: THREE.Color) => {
      const l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
      return new THREE.Color(l, l, l);
    };
    const restMyo = mute ? greyOf(myoColour) : myoColour;
    const hasLitSegment = Object.keys(lit).some((k) => k.startsWith('seg:'));

    for (const [id, mesh] of engine.meshes) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      const group = groupOf(id);
      const tone = lit[id];
      // In a quiz nothing is hidden: hiding groups would rule out answers.
      const shown = directive ? true : !hidden.has(group);
      // A lit blood pool shows even with the pools off — it is the answer.
      mesh.visible = group === 'chamber' ? (showPools && shown) || !!tone : shown;

      if (id === 'myocardium') {
        // One mesh for every ventricular wall, so segments light through
        // their vertex colours.
        const seg = mesh.geometry.getAttribute('_segment');
        const colour = mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
        const bySeg = MYO_SEGMENTS.map((m) => {
          const t = lit[segKey(m.id)];
          return t ? toneColour(t) : restMyo;
        });
        for (let i = 0; i < seg.count; i++) {
          const c = bySeg[Math.round(seg.getX(i))] ?? restMyo;
          colour.setXYZ(i, c.r, c.g, c.b);
        }
        colour.needsUpdate = true;
      } else {
        const base = mesh.userData.base as THREE.Color;
        material.color.copy(tone ? toneColour(tone) : mute ? greyOf(base) : base);
        material.emissive.set(tone ? TONE_COLOURS[tone] : '#000000');
        material.emissiveIntensity = tone ? 0.28 : 1;
      }

      // Blood pools are always half-clear, walls as the slider says; in
      // x-ray everything unlit fades further, the other valves least, so
      // what is lit can be seen and still be placed among its neighbours.
      let opacity = group === 'chamber' ? 0.5 : WALLS.has(id) ? effOpacity : 1;
      if (directive?.ghost && !tone && !(id === 'myocardium' && hasLitSegment)) {
        opacity = Math.min(opacity, group === 'valve' ? 0.5 : WALLS.has(id) ? 0.1 : 0.2);
      }
      material.transparent = opacity < 1;
      material.opacity = opacity;
      material.depthWrite = opacity >= 1;
    }

    const tag = (engine as Engine & { tagPoint?: { current: THREE.Vector3 | null } }).tagPoint;
    if (tag) {
      tag.current = directive ? (directive.tag ? pointOf(directive.tag.key) : null) : picked ? picked.point : null;
    }
    engine.render();
  }, [status, picked, effOpacity, showPools, hidden, directive, pointOf]);

  // ---------------------------------------------------------- opening, fading, blood flow
  // Opening the heart. In a quiz it closes at once, so questions are framed
  // on the closed heart.
  useEffect(() => {
    const engine = engineRef.current;
    const offsets = engine?.openOffsets;
    if (!engine || !offsets || status !== 'ready') return;
    const from = openRef.current;
    const to = open && !quiz ? 1 : 0;
    if (from === to) return;
    return tween(quiz ? 0 : 900, (k) => {
      openRef.current = from + (to - from) * k;
      applyOpen(engine.meshes, offsets, openRef.current);
      engine.render();
    });
  }, [open, quiz, status]);

  // The walls fade while something inside is selected or the blood is shown,
  // and come back afterwards.
  const wantFade = !quiz && (flowing || (!!picked && INSIDE.has(groupOf(picked.id))));
  useEffect(() => {
    const from = fadeRef.current;
    const to = wantFade ? 1 : 0;
    if (from === to) return;
    return tween(450, (k) => {
      fadeRef.current = from + (to - from) * k;
      setFade(fadeRef.current);
    });
  }, [wantFade]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine?.flow || status !== 'ready' || !flowing || quiz) return;
    // The planes are moved in place as the cut changes; only which ones apply
    // depends on the kind of cut.
    const planes = effCut === 'none' ? [] : effCut === 'toward' ? [engine.plane] : [engine.plane, engine.backPlane];
    const flow = makeFlow(engine.scene, engine.flow, planes);
    let raf = 0;
    if (reducedMotion()) {
      // Still shows the route, without the movement.
      flow.update(0);
      engine.render();
    } else {
      const start = performance.now();
      const loop = (now: number) => {
        flow.update((now - start) / 1000);
        engine.render();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      flow.dispose();
      engine.render();
    };
  }, [flowing, quiz, status, effCut]);

  // ---------------------------------------------------------- cuts
  /** Move the camera, smoothly over `ms` or at once. */
  const moveCamera = useCallback((pose: CameraPose, ms: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.cameraCancel?.();
    engine.cameraCancel = flyCamera(engine.camera, engine.controls, pose, ms);
  }, []);

  /** Point the camera at the cut face, with the given screen-up direction,
   *  choosing the side of the plane that puts `wantRight` on the right of the
   *  screen — so a cut comes out oriented the way the echo view is drawn. */
  const orient = useCallback(
    (
      through: THREE.Vector3,
      normal: THREE.Vector3,
      up: THREE.Vector3,
      wantRight?: THREE.Vector3,
      fixedSide?: number,
      // A slice is thin, so it is framed closer than the whole heart.
      distance = 2.25,
      ms = 0,
    ) => {
      const engine = engineRef.current;
      if (!engine) return;
      const n = normal.clone().normalize();
      let side = fixedSide ?? 1;
      if (fixedSide === undefined && wantRight) {
        const forward = n.clone().negate();
        const u = up.clone().sub(n.clone().multiplyScalar(up.dot(n))).normalize();
        const right = forward.clone().cross(u);
        if (right.dot(wantRight.clone().sub(through)) < 0) side = -1;
      }
      const camDir = n.multiplyScalar(side);
      const u = up.clone().sub(camDir.clone().multiplyScalar(up.dot(camDir))).normalize();
      moveCamera(
        { position: through.clone().add(camDir.clone().multiplyScalar(engine.frame.radius * distance)), target: through.clone(), up: u },
        ms,
      );
      return camDir;
    },
    [moveCamera],
  );

  const lastCut = useRef<CutMode>('none');
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || status !== 'ready') return;
    const f = engine.frame;
    // Echo cuts keep a slab behind the cut face, the way an echo image is a
    // slice; cutting toward yourself keeps everything behind the face.
    const cut = effCut;
    const cutPos = effPos;
    const slab = cut === 'psax' ? 14 : cut === 'plax' || cut === 'a4c' ? 24 : 0;
    const planes = cut === 'none' ? [] : slab ? [engine.plane, engine.backPlane] : [engine.plane];
    for (const mesh of engine.meshes.values()) {
      const material = mesh.material as THREE.Material;
      material.clippingPlanes = planes;
      material.needsUpdate = true;
    }
    // A new cut swings the camera round to face it; moving the plane within
    // a cut follows it at once.
    const ms = lastCut.current !== cut ? 750 : 0;
    lastCut.current = cut;
    if (cut === 'none') {
      engine.render();
      return;
    }

    // Model frame: Y up, patient facing +Z, patient's left at +X.
    const anterior = new THREE.Vector3(0, 0, 1);
    let through: THREE.Vector3;
    let camDir: THREE.Vector3 | undefined;
    if (cut === 'psax') {
      // Perpendicular to the LV long axis, looked at from the apex — the
      // short-axis convention, which puts the RV on the left of the screen.
      const [t0, t1] = f.levels;
      through = f.lvCentre.clone().add(f.axis.clone().multiplyScalar(t0 + cutPos * (t1 - t0)));
      camDir = orient(through, f.axis, anterior, undefined, 1, 1.35, ms);
    } else if (cut === 'plax') {
      // Through the apex and both left-sided valves — mitral and aortic — the
      // plane PLAX is defined by. Anterior up, base to the right.
      const { n, mid } = cutBasis('plax', f);
      through = mid.add(n.clone().multiplyScalar(cutPos * DEPTH_MM));
      camDir = orient(through, n, anterior, f.aortic, undefined, 2.25, ms);
    } else if (cut === 'a4c') {
      // Through the apex and both AV valves — what makes it four-chamber
      // rather than five. Apex at the top, LV on the right.
      const { n, mid } = cutBasis('a4c', f);
      through = mid.add(n.clone().multiplyScalar(cutPos * DEPTH_MM));
      const lateral = f.lvCentre.clone().add(f.lvCentre.clone().sub(f.rv));
      camDir = orient(through, n, f.axis, lateral, undefined, 2.25, ms);
    } else {
      // Toward me: a plane facing the current camera, slid through the heart.
      const toCam = engine.camera.position.clone().sub(engine.controls.target).normalize();
      through = f.centre.clone().add(toCam.clone().multiplyScalar(cutPos * f.radius * 0.8));
      camDir = toCam;
    }
    if (camDir) {
      // Keep the side away from the camera; discard the side facing it. For
      // a slab, also discard anything more than `slab` mm behind the face.
      engine.plane.setFromNormalAndCoplanarPoint(camDir.clone().negate(), through);
      if (slab) {
        engine.backPlane.setFromNormalAndCoplanarPoint(
          camDir.clone(),
          through.clone().sub(camDir.clone().multiplyScalar(slab)),
        );
      }
    }
    engine.render();
    // Orientation is chosen when the cut mode changes; the slider only moves
    // the plane, so it is deliberately not a dependency of the camera move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, effCut, effPos, orient]);

  const stopSweep = () => {
    sweepCancel.current?.();
    sweepCancel.current = null;
    setSweeping(false);
  };

  const goTo = (dir: [number, number, number]) => {
    const engine = engineRef.current;
    if (!engine) return;
    stopSweep();
    setCut('none');
    setPicked(null);
    const d = new THREE.Vector3(...dir).normalize();
    const up = Math.abs(d.y) > 0.95 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const centre = engine.frame.centre.clone();
    moveCamera({ position: centre.clone().add(d.multiplyScalar(engine.frame.radius * 3.1)), target: centre, up }, 700);
  };

  /** Step the plane through the cut's stops, pausing at each, the way
   *  tilting the probe moves from one view to the next. */
  const playSweep = () => {
    if (!frame || cut === 'none' || cut === 'toward') return;
    stopSweep();
    const seq = sweepSequence(cut, frame);
    let cancelled = false;
    let cancelStep = () => {};
    let timer = 0;
    sweepCancel.current = () => {
      cancelled = true;
      cancelStep();
      window.clearTimeout(timer);
    };
    setSweeping(true);
    setPicked(null);
    let pos = cutPos;
    const next = (i: number) => {
      if (cancelled) return;
      if (i >= seq.length) {
        sweepCancel.current = null;
        setSweeping(false);
        return;
      }
      const from = pos;
      const to = seq[i];
      cancelStep = tween(Math.max(500, Math.abs(to - from) * 2200), (k) => {
        pos = from + (to - from) * k;
        setCutPos(pos);
      }, () => {
        timer = window.setTimeout(() => next(i + 1), i === seq.length - 1 ? 0 : 1500);
      });
    };
    next(0);
  };

  useEffect(() => () => sweepCancel.current?.(), []);

  // ---------------------------------------------------------- framing a question
  /** Turn the heart so a key faces the camera. Something near the middle —
   *  a valve, a papillary muscle — has no outside to face, so the current
   *  direction is kept and the walls go see-through instead. */
  const aimAtPoint = useCallback(
    (p: THREE.Vector3, close = false) => {
      const engine = engineRef.current;
      if (!engine) return;
      const f = engine.frame;
      const off = p.clone().sub(f.centre);
      const current = engine.camera.position.clone().sub(engine.controls.target).normalize();
      const dir = off.length() > f.radius * (close ? 0.1 : 0.22) ? off.normalize() : current;
      // Never straight down the vertical, where "up" stops meaning anything.
      dir.y = Math.max(-0.75, Math.min(0.75, dir.y));
      dir.normalize();
      // Close framing turns about the part itself, so it stays centred as
      // she looks round it.
      const centre = (close ? p : f.centre).clone();
      moveCamera(
        { position: centre.clone().add(dir.multiplyScalar(f.radius * (close ? 1.7 : 3.1))), target: centre, up: new THREE.Vector3(0, 1, 0) },
        650,
      );
    },
    [moveCamera],
  );
  const aimAt = useCallback(
    (key: string, close = false) => {
      const p = pointOf(key);
      if (p) aimAtPoint(p, close);
    },
    [pointOf, aimAtPoint],
  );

  const frameToken = directive?.frame.token;
  useEffect(() => {
    if (status !== 'ready' || !directive) return;
    const { aim, close, reset } = directive.frame;
    if (aim) aimAt(aim, close);
    else if (reset) goTo(HEART_VIEWS[0].dir);
    // Only a new question re-frames; answering one must leave the view alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, frameToken]);

  // Into and out of the quiz: the whole heart, nothing picked, nothing
  // hidden, and no cut left over from exploring.
  useEffect(() => {
    setPicked(null);
    setCut('none');
    setHidden(new Set());
    setOpen(false);
    setFlowing(false);
    sweepCancel.current?.();
    sweepCancel.current = null;
    setSweeping(false);
  }, [quiz]);

  // ---------------------------------------------------------- what to say about the pick
  const info = useMemo(() => {
    if (!picked) return null;
    const part = HEART_PARTS[picked.id];
    if (picked.id === 'myocardium' && picked.segment !== undefined) {
      const seg = MYO_SEGMENTS[picked.segment];
      if (seg) return { name: seg.name, group: 'Walls & myocardium', note: seg.note, views: seg.views, derived: true };
    }
    if (!part) return null;
    return {
      name: part.abbr ? `${part.name} (${part.abbr})` : part.name,
      group: HEART_GROUP_LABELS[part.group],
      note: part.note,
      views: part.views,
      derived: part.derived,
    };
  }, [picked]);

  const groups = Object.keys(HEART_GROUP_LABELS) as HeartGroup[];
  const sortedParts = useMemo(
    () => Object.entries(HEART_PARTS).sort((a, b) => a[1].name.localeCompare(b[1].name)),
    [],
  );

  const jumpTo = (id: string) => {
    const engine = engineRef.current;
    const mesh = engine?.meshes.get(id);
    if (!engine || !mesh) return;
    const group = groupOf(id);
    if (group === 'chamber') setShowPools(true);
    setHidden((h) => {
      const next = new Set(h);
      next.delete(group);
      return next;
    });
    stopSweep();
    setCut('none');
    const p = centreOf(worldPoints(mesh, 4));
    setPicked({ id, point: p });
    // Turn to face it; the walls fade on their own if it is inside, and
    // something inside is framed close, so it is not lost in the middle.
    aimAtPoint(p, INSIDE.has(group));
  };

  // `?part=<id>` (from search) opens the model with that part selected.
  const partParam = useQueryParam('part');
  useEffect(() => {
    if (quiz || status !== 'ready' || !partParam || !HEART_PARTS[partParam]) return;
    jumpTo(partParam);
    // jumpTo is rebuilt each render; this should run only when the part asked
    // for changes or the model becomes ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz, status, partParam]);

  const stops = useMemo(() => (frame ? cutStops(cut, frame) : []), [cut, frame]);
  const atStop = cut === 'none' ? undefined : stops.find((s) => Math.abs(s.at - cutPos) < 0.04);
  const stopView = atStop ? diagramById(atStop.view) : undefined;
  const caption = !quiz && cut !== 'none' ? (atStop?.label ?? CUT_LABELS[cut]) : null;
  const canSweep = !quiz && (cut === 'psax' || cut === 'plax' || cut === 'a4c');

  return (
    <div className="heart3d-layout">
      <div className="heart3d-main">
        {quiz && q.prompt}
        <div className="stage scan heart3d-stage">
          <div className={`heart3d-canvas${status === 'ready' ? ' ready' : ''}`} ref={hostRef}>
            <div className="heart-tag" ref={tagRef} aria-hidden="true">
              {directive ? directive.tag?.text : info?.name}
            </div>
            {caption && (
              <div className="heart-caption" aria-live="polite">
                {caption}
              </div>
            )}
            {!quiz && flowing && (
              <div className="heart-legend" aria-hidden="true">
                <span>
                  <i className="dot blue" /> Oxygen-poor
                </span>
                <span>
                  <i className="dot red" /> Oxygen-rich
                </span>
                <small>Not Doppler colours</small>
              </div>
            )}
            {status !== 'error' && (
              <div className={`stage-skel${status === 'ready' ? ' out' : ''}`} aria-hidden={status === 'ready'}>
                <span className="skel dark fill" />
                <span
                  className={`stage-progress${loaded === null ? ' sweep' : ''}`}
                  role="progressbar"
                  aria-label="Loading the 3D heart"
                  aria-valuenow={loaded === null ? undefined : Math.round(loaded * 100)}
                >
                  <i style={loaded === null ? undefined : { transform: `scaleX(${status === 'ready' ? 1 : loaded})` }} />
                </span>
              </div>
            )}
            {status === 'error' && <div className="heart3d-status">The 3D model could not be loaded.</div>}
          </div>
          <div className="credit">
            {HEART_ATTRIBUTION.text} ·{' '}
            <a href={HEART_ATTRIBUTION.href} target="_blank" rel="noreferrer noopener">
              source
            </a>
          </div>
        </div>
        <div className="heart3d-hint">
          Drag to rotate · pinch or scroll to zoom · right-drag or two fingers to pan ·{' '}
          {quiz ? 'select a structure to answer' : 'select a structure to see its name'}
        </div>
      </div>

      <div className="side">
        {quiz && q.panel}
        {!quiz && (
          <div className="card">
            {info ? (
              <>
                <h2 className="heading">{info.name}</h2>
                <div className="faint small">
                  {info.group}
                  {info.derived ? ' · derived for this app' : ''}
                </div>
                <p className="muted">{info.note}</p>
                {info.views && (
                  <p className="faint small">
                    <b>Seen in:</b> {info.views}
                  </p>
                )}
              </>
            ) : flowing ? (
              <>
                <h2 className="heading">Blood flow</h2>
                <p className="muted">
                  Blue, oxygen-poor: blood returning from the body through the venae cavae, across the right atrium, tricuspid valve, right
                  ventricle and pulmonic valve, out to the lungs.
                </p>
                <p className="muted">
                  Red, oxygen-rich: blood back from the lungs through the pulmonary veins, across the left atrium, mitral valve, left ventricle
                  and aortic valve, out through the aorta.
                </p>
                <p className="muted">
                  The dots speed up through each valve and slow in the chambers, as blood does through a narrowing. The
                  speeds only show the idea; they are not measured.
                </p>
                <p className="faint small">
                  These colours show oxygen, not direction. On colour Doppler, red is flow toward the probe and blue is flow
                  away from it, on either side of the heart.
                </p>
              </>
            ) : cut !== 'none' && cut !== 'toward' ? (
              <>
                <h2 className="heading">{atStop?.label ?? CUT_LABELS[cut]}</h2>
                <p className="muted">
                  {atStop
                    ? 'This slice is the plane of the standard echo view, turned the way the view is drawn on the screen.'
                    : 'Between the standard views. Play the sweep, or choose a level, to see where each view lies.'}
                </p>
                {stopView && (
                  <a className="textlink" {...linkTo(learnPath(stopView))}>
                    Study the echo view: {stopView.name}
                  </a>
                )}
              </>
            ) : (
              <>
                <h2 className="heading">3D heart</h2>
                <p className="muted">
                  A real heart, segmented structure by structure. Rotate it to see every surface, cut it open to see
                  inside, and select any structure to see its name.
                </p>
                <p className="faint small">The echo cuts slice and orient the heart the way the standard views are drawn.</p>
              </>
            )}
          </div>
        )}
        {!quiz && q.launcher}

        <div className="card heart3d-controls">
          <div className="eyebrow">View from</div>
          <div className="optrow">
            {HEART_VIEWS.map((v) => (
              <button key={v.id} className="btn btn-secondary btn-sm" onClick={() => goTo(v.dir)}>
                {v.label}
              </button>
            ))}
          </div>

          {!quiz && (
            <>
              <div className="eyebrow">Animate</div>
              <div className="optrow">
                <button
                  className="btn btn-secondary btn-sm"
                  aria-pressed={open}
                  onClick={() => {
                    if (!open) {
                      stopSweep();
                      setCut('none');
                      setFlowing(false);
                    }
                    setPicked(null);
                    setOpen(!open);
                  }}
                >
                  {open ? 'Close the heart' : 'Open the heart'}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  aria-pressed={flowing}
                  onClick={() => {
                    if (!flowing) setOpen(false);
                    setPicked(null);
                    setFlowing(!flowing);
                  }}
                >
                  {flowing ? 'Stop the blood flow' : 'Show the blood flow'}
                </button>
              </div>
              {open && <p className="faint small">Opened at the valves: the atria and great vessels lift away, the ventricles drop toward the apex.</p>}
            </>
          )}

          {/* A slice question's cut is the question — its controls would
              give the answer away. */}
          {!(quiz && q.locksCut) && (
            <>
              <div className="eyebrow">Cut open</div>
              <div className="optrow" role="radiogroup" aria-label="Cut">
                {(Object.keys(CUT_LABELS) as CutMode[]).map((m) => (
                  <button
                    key={m}
                    className="opt"
                    role="radio"
                    aria-checked={cut === m}
                    onClick={() => {
                      stopSweep();
                      setOpen(false);
                      setCutPos(m === 'psax' ? PSAX_STOPS[2].at : 0);
                      setCut(m);
                      setPicked(null);
                    }}
                  >
                    <span className="box round" aria-hidden="true" />
                    {CUT_LABELS[m]}
                  </button>
                ))}
              </div>
              {cut !== 'none' && (
                <label className="heart3d-slider">
                  <span>{cut === 'psax' ? 'Level' : 'Depth'}</span>
                  <input
                    type="range"
                    min={cut === 'psax' ? 0 : -1}
                    max={1}
                    step={0.01}
                    value={cutPos}
                    onChange={(e) => {
                      stopSweep();
                      setCutPos(Number(e.target.value));
                    }}
                  />
                </label>
              )}
              {canSweep && (
                <div className="heart3d-sweep">
                  <button className="btn btn-secondary btn-sm" onClick={sweeping ? stopSweep : playSweep}>
                    {sweeping ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
                    {sweeping ? 'Stop the sweep' : 'Play the sweep'}
                  </button>
                  <p className="faint small">{SWEEP_HINTS[cut]}</p>
                </div>
              )}
              {cut === 'psax' && (
                <div className="optrow" role="radiogroup" aria-label="Short-axis level">
                  {PSAX_STOPS.map((s) => (
                    <button
                      key={s.label}
                      className="opt"
                      role="radio"
                      aria-checked={Math.abs(cutPos - s.at) < 0.02}
                      onClick={() => {
                        stopSweep();
                        setCutPos(s.at);
                      }}
                    >
                      <span className="box round" aria-hidden="true" />
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="eyebrow">Walls</div>
          <label className="heart3d-slider">
            <span>Wall opacity</span>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={wallOpacity}
              onChange={(e) => setWallOpacity(Number(e.target.value))}
            />
          </label>
          <div className="optrow">
            <button className="opt" role="checkbox" aria-checked={showPools} onClick={() => setShowPools((v) => !v)}>
              <span className="box" aria-hidden="true"><Check /></span>
              Blood pools
            </button>
          </div>

          {/* Hiding groups, or picking from a list, would answer the quiz. */}
          {!quiz && (
            <>
              <div className="eyebrow">Show</div>
              <div className="optrow">
                {groups
                  .filter((g) => g !== 'chamber')
                  .map((g) => (
                    <button
                      key={g}
                      className="opt"
                      role="checkbox"
                      aria-checked={!hidden.has(g)}
                      onClick={() =>
                        setHidden((h) => {
                          const next = new Set(h);
                          if (next.has(g)) next.delete(g);
                          else next.add(g);
                          return next;
                        })
                      }
                    >
                      <span className="box" aria-hidden="true"><Check /></span>
                      {HEART_GROUP_LABELS[g]}
                    </button>
                  ))}
              </div>

              <label className="eyebrow" htmlFor="heart-find">Find a structure</label>
              <select
                id="heart-find"
                className="heart3d-select"
                value={picked?.id && picked.id !== 'myocardium' ? picked.id : ''}
                onChange={(e) => e.target.value && jumpTo(e.target.value)}
              >
                <option value="">Choose a structure</option>
                {groups.map((g) => (
                  <optgroup key={g} label={HEART_GROUP_LABELS[g]}>
                    {sortedParts
                      .filter(([id, p]) => p.group === g && id !== 'myocardium')
                      .map(([id, p]) => (
                        <option key={id} value={id}>
                          {p.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
