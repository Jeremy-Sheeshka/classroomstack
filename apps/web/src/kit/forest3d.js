// The forest for Grow a tree: every tree the class has grown, in three dimensions, the one on the board at the
// front and the others behind it, each at the stage it reached. Loaded only when it's shown (three.js is large)
// and drawn with WebGL. When the computer can't, createForest throws and the tool shows its flat drawing.
// Two ways to look: the whole wood (the teacher's Forest view), or `focus` on the class's tree (the Tree view on
// the board), close up, the camera easing back as it grows. Either way, when the front tree grows (a pupil
// watered it) it rains on the tree and the tree grows into its new size over a few seconds.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, Mesh, InstancedMesh,
  BufferGeometry, BufferAttribute, PlaneGeometry, CircleGeometry, ConeGeometry, IcosahedronGeometry, SphereGeometry,
  MeshStandardMaterial, MeshLambertMaterial, MeshBasicMaterial, ShaderMaterial, BackSide, DoubleSide, Object3D, Vector3,
  SRGBColorSpace, ACESFilmicToneMapping, PCFSoftShadowMap,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { across, forestPlaces, growTree3d, treeAt3d } from './tree3d.js';

const SKY = '#a8c8dc';
const HAZE = '#e6eadc';
const BARK = '#5e4630';
const SOIL = '#7a5c3f';
const BLOSSOM = '#f3c4cd';
const LEAF_SCALE = 1.45;
const FAR = 8; // trees past the first few draw a third of their leaves, a little larger: quick on an old computer
const GROW_MS = 3800; // how long the tree takes to grow into its new size after a watering
const DROPS = 170;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const ease = (p) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
// how big a tree is at a stage, as a share of its grown size (as treeAt3d works it out)
const sizeAt = (stage) => (stage <= 0 ? 0.09 : 0.34 + 0.66 * Math.min(1, stage / 0.7));

// One leaf, folded a little along its midrib so the light catches its two halves differently.
function leafShape() {
  const tip = [0, 0.36, 0], base = [0, 0, 0], rib = [0, 0.18, -0.014];
  const l1 = [-0.085, 0.08, 0.02], l2 = [-0.1, 0.22, 0.025], r1 = [0.085, 0.08, 0.02], r2 = [0.1, 0.22, 0.025];
  const faces = [base, l1, rib, base, rib, r1, l1, l2, rib, rib, r2, r1, l2, tip, rib, rib, tip, r2];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(faces.flat()), 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Every branch of a tree as one mesh: a six-sided tube from each branch's start to its end, tapering.
function limbs(branches, put) {
  const SIDES = 6;
  const position = new Float32Array(branches.length * SIDES * 2 * 3);
  const normal = new Float32Array(branches.length * SIDES * 2 * 3);
  const index = new Uint32Array(branches.length * SIDES * 6);
  let v = 0, f = 0;
  for (const b of branches) {
    const a = put(b.a), z = put(b.b);
    const d = [z[0] - a[0], z[1] - a[1], z[2] - a[2]];
    const n = Math.hypot(...d) || 1;
    const [u, w] = across([d[0] / n, d[1] / n, d[2] / n]);
    const first = v;
    for (let j = 0; j < SIDES; j++) {
      const t = (j / SIDES) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const out = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
      position.set([a[0] + out[0] * b.r1, a[1] + out[1] * b.r1, a[2] + out[2] * b.r1], v * 3); normal.set(out, v * 3); v++;
      position.set([z[0] + out[0] * b.r2, z[1] + out[1] * b.r2, z[2] + out[2] * b.r2], v * 3); normal.set(out, v * 3); v++;
    }
    for (let j = 0; j < SIDES; j++) {
      const a0 = first + j * 2, b0 = first + ((j + 1) % SIDES) * 2;
      index.set([a0, b0, a0 + 1, a0 + 1, b0, b0 + 1], f); f += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

// Grass that varies a little in colour across the ground, as a meadow does.
function meadow() {
  const geometry = new PlaneGeometry(360, 360, 90, 90);
  geometry.rotateX(-Math.PI / 2);
  const at = geometry.attributes.position;
  const colours = new Float32Array(at.count * 3);
  const dark = new Color('#7a974c'), light = new Color('#a2bb6b'), c = new Color();
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i);
    const n = 0.5 + 0.3 * Math.sin(x * 0.09 + z * 0.05) * Math.cos(z * 0.07 - x * 0.03) + 0.2 * Math.sin(x * 0.023 - z * 0.031 + 1.7);
    c.copy(dark).lerp(light, clamp(n, 0, 1));
    colours.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  const ground = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  return ground;
}

// Far off all round, a wood of cedar and spruce, hazy with distance, and the coast mountains behind it, so even
// a class's first few trees stand in a landscape.
function surroundings() {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const o = new Object3D();
  const count = 300;
  const cone = new ConeGeometry(1, 1, 7);
  cone.translate(0, 0.5, 0);
  const woods = new InstancedMesh(cone, new MeshLambertMaterial({ color: '#35513a', flatShading: true }), count);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = 64 + rnd() * 70;
    const h = 8 + rnd() * 9;
    o.position.set(Math.cos(a) * r, -0.5, Math.sin(a) * r - 16);
    o.scale.set(h * (0.2 + rnd() * 0.07), h, h * (0.2 + rnd() * 0.07));
    o.rotation.set(0, rnd() * Math.PI, 0);
    o.updateMatrix();
    woods.setMatrixAt(i, o.matrix);
  }
  const peak = new ConeGeometry(1, 1, 5);
  peak.translate(0, 0.5, 0);
  const ranges = [];
  for (const [colour, near, n] of [['#c7d3d4', 300, 16], ['#b3c3c1', 230, 13]]) {
    const range = new InstancedMesh(peak, new MeshBasicMaterial({ color: colour, fog: false }), n);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.08 + (i / (n - 1)) * 0.84) + (rnd() - 0.5) * 0.1;
      const h = 34 + rnd() * 46;
      o.position.set(Math.cos(a) * near, -1, Math.sin(a) * near);
      o.scale.set(h * (1.3 + rnd() * 0.6), h, h * 0.9);
      o.rotation.set(0, rnd() * Math.PI, 0);
      o.updateMatrix();
      range.setMatrixAt(i, o.matrix);
    }
    ranges.push(range);
  }
  return [woods, ...ranges];
}

function skyDome() {
  return new Mesh(new SphereGeometry(450, 32, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new Color(SKY) }, horizon: { value: new Color(HAZE) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vDir;
      void main() { float h = clamp(vDir.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.5)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
}

// Leaves flutter a little and crowns sway, more towards the top. A calm screen keeps them still.
function windy(material, wind) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = 'uniform float uWind;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 seat = instanceMatrix[3].xyz;
          float flutter = sin(uWind * 2.3 + seat.x * 1.7 + seat.y * 2.9 + seat.z * 1.3);
          transformed.x += flutter * 0.06 * position.y;
          transformed.z += flutter * 0.05 * position.y;
        #endif`)
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          float sway = sin(uWind * 0.7 + mvPosition.x * 0.13 + mvPosition.z * 0.11) * 0.07 * max(mvPosition.y - 1.5, 0.0) / 6.0;
          mvPosition.x += sway; mvPosition.z += sway * 0.6;
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
  };
}

/**
 * Draw a forest on a canvas. `place(markers)` is called after each picture with where each tree's marker goes, at
 * its foot: [{ id, x, y, scale, opacity }] in CSS pixels from the canvas's top left, the nearest tree first
 * (opacity 0 when it's out of sight).
 * `ready()` is called once the first picture is drawn. Throws when WebGL isn't available.
 */
export function createForest(canvas, { calm = false, focus = false, place = () => {}, ready = () => {} } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  // Drawn without a graphics chip (software WebGL), the forest manages about a picture a second and slows the
  // whole page: the flat field is better there.
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const chip = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip)) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error('software WebGL: ' + chip);
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));

  const scene = new Scene();
  scene.fog = new Fog(HAZE, 30, 175);
  scene.add(skyDome(), meadow(), ...surroundings());
  scene.add(new HemisphereLight('#eef5ff', '#6f6145', 1.25));
  const sun = new DirectionalLight('#fff2d8', 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const camera = new PerspectiveCamera(38, 1, 0.1, 900);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !calm;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 70;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = 1.45;
  controls.rotateSpeed = 0.6;
  let moved = false; // once the class drags the picture, it stays where they left it
  controls.addEventListener('start', () => { moved = true; touched = performance.now(); });
  controls.addEventListener('end', () => { touched = performance.now(); });
  controls.addEventListener('change', () => { dirty = true; });

  const bark = new MeshStandardMaterial({ color: BARK, roughness: 0.95 });
  const soil = new MeshStandardMaterial({ color: SOIL, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  const wind = { value: 0 };
  const leafMaterial = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, side: DoubleSide });
  windy(leafMaterial, wind);
  const blossomMaterial = new MeshStandardMaterial({ color: BLOSSOM, roughness: 0.55 });
  const leafGeometry = leafShape();
  const blossomGeometry = new IcosahedronGeometry(0.075, 0);
  const plotGeometry = new CircleGeometry(1.4, 28).rotateX(-Math.PI / 2);

  const grown = new Map(); // a tree's whole shape, by seed: worked out once
  const shapeOf = (seed) => { if (!grown.has(seed)) grown.set(seed, growTree3d(seed)); return grown.get(seed); };
  let parts = []; // what setTrees added, to take away next time
  let markers = []; // { id, at: Vector3 }
  let shot = { from: new Vector3(0, 6.4, 18), look: new Vector3(0, 3.4, -6) };
  let width = 1, height = 1, dirty = true, started = 0, shown = false, frame = 0, last = 0, grew = 0, touched = 0;

  function clear() {
    for (const part of parts) {
      scene.remove(part);
      if (part.geometry !== plotGeometry && part.geometry !== leafGeometry && part.geometry !== blossomGeometry) part.geometry.dispose();
      if (part.isInstancedMesh) part.dispose();
    }
    parts = [];
  }

  // The tree at the front has meshes of its own, so it can grow without the wood behind it being drawn again.
  let front = []; // its meshes
  let frontTree = null; // { id, seed, stage, spot }
  let shownStage = 0; // the stage it's drawn at (on its way to frontTree.stage while it grows)
  let growth = null; // { from, to, start }
  let othersKey = '';
  const o = new Object3D(), tint = new Color();
  const putFor = (tree, { x, z }) => {
    const turn = ((tree.seed % 6283) / 1000) || 0;
    const c = Math.cos(turn), s = Math.sin(turn);
    return { turn, put: (p) => [x + p[0] * c - p[2] * s, p[1], z + p[0] * s + p[2] * c] };
  };
  function leafMesh(leaves) {
    const mesh = new InstancedMesh(leafGeometry, leafMaterial, leaves.length);
    leaves.forEach((leaf, i) => {
      o.position.set(...leaf.at);
      o.rotation.set(...leaf.turn);
      o.scale.setScalar(leaf.size * LEAF_SCALE);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, tint.set(leaf.colour).multiplyScalar(leaf.shade));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  function blossomMesh(blossoms) {
    const mesh = new InstancedMesh(blossomGeometry, blossomMaterial, blossoms.length);
    blossoms.forEach((b, i) => {
      o.position.set(...b.at);
      o.rotation.set(b.at[0], b.at[1], b.at[2]);
      o.scale.setScalar(b.size);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    return mesh;
  }
  // One tree's wood and plot, with its leaves and blossoms added to the lists (in the wood's place and turn).
  function treeParts(tree, spot, stage, thin, leaves, blossoms) {
    const { turn, put } = putFor(tree, spot);
    const drawn = treeAt3d(shapeOf(tree.seed), stage, { thin });
    const wood = new Mesh(limbs(drawn.branches, put), bark);
    wood.castShadow = true;
    wood.receiveShadow = true;
    const plot = new Mesh(plotGeometry, soil);
    plot.position.set(spot.x, 0.02, spot.z);
    plot.receiveShadow = true;
    for (const leaf of drawn.leaves) leaves.push({ at: put(leaf.at), size: leaf.size, turn: [leaf.turn[0], leaf.turn[1] + turn, leaf.turn[2]], colour: leaf.colour, shade: leaf.shade });
    for (const b of drawn.blossoms) blossoms.push({ at: put(b.at), size: b.size });
    return [wood, plot];
  }
  function dropAll(list) {
    for (const part of list) {
      scene.remove(part);
      if (part.geometry !== plotGeometry && part.geometry !== leafGeometry && part.geometry !== blossomGeometry) part.geometry.dispose();
      if (part.isInstancedMesh) part.dispose();
    }
  }
  function drawFront(stage) {
    dropAll(front);
    front = [];
    if (!frontTree) return;
    const leaves = [], blossoms = [];
    front.push(...treeParts(frontTree, frontTree.spot, stage, false, leaves, blossoms));
    if (leaves.length) front.push(leafMesh(leaves));
    if (blossoms.length) front.push(blossomMesh(blossoms));
    for (const part of front) scene.add(part);
    shownStage = stage;
    dirty = true;
  }

  /** The trees to show, the first at the front: [{ id, seed, stage }]. When only the front tree has grown, it
   *  rains on it and it grows into its new size; anything else is drawn as it is straight away. */
  function setTrees(trees) {
    const spots = forestPlaces(trees.length).map((p, i) => (focus && i > 0 ? { x: p.x * 1.6, z: p.z * 1.4 - 12 } : p));
    const head = trees[0] || null;
    const sameFront = !!(head && frontTree && head.id === frontTree.id && head.seed === frontTree.seed);
    const key = JSON.stringify(trees.slice(1).map((t) => [t.id, t.seed, t.stage]));
    if (key !== othersKey || trees.length !== markers.length) {
      othersKey = key;
      clear();
      const leaves = [], blossoms = [];
      trees.slice(1).forEach((tree, j) => parts.push(...treeParts(tree, spots[j + 1], tree.stage, j + 1 >= FAR, leaves, blossoms)));
      if (leaves.length) parts.push(leafMesh(leaves));
      if (blossoms.length) parts.push(blossomMesh(blossoms));
      for (const part of parts) scene.add(part);
      markers = trees.map((tree, i) => ({ id: tree.id, at: new Vector3(spots[i].x, 0.02, spots[i].z + 1.5) }));

      // The sun's shadows cover the whole wood; the camera stands back far enough to see into it.
      const reach = Math.max(10, ...spots.map((p) => Math.hypot(p.x, p.z) + 6));
      const back = Math.min(...spots.map((p) => p.z));
      sun.position.set(-reach * 0.9, reach * 1.4, reach * 0.6 + back / 2);
      sun.target.position.set(0, 0, back / 2);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
      sun.shadow.camera.updateProjectionMatrix();
      spread = { half: Math.max(6, ...spots.map((p) => Math.abs(p.x))) + 4.5, back };
    }
    if (!head) { frontTree = null; drawFront(0); }
    else if (sameFront && head.stage > frontTree.stage && !calm) {
      // watered: rain on it, then it grows into its new size
      frontTree.stage = head.stage;
      const duration = head.growthMs || GROW_MS;
      growth = { from: shownStage, to: head.stage, start: performance.now() + Math.min(700, duration * .2), duration };
      water();
    } else {
      frontTree = { id: head.id, seed: head.seed, stage: head.stage, spot: spots[0] };
      growth = null;
      drawFront(head.stage);
    }
    frameShot();
    if (!started || calm) aim(1);
    dirty = true;
  }

  // Rain over the tree when it's watered: drops fall from above its crown and are gone at the ground.
  const dropGeometry = new SphereGeometry(0.075, 8, 5).scale(1, 2.6, 1);
  const dropMaterial = new MeshStandardMaterial({ color: '#4fb0ee', emissive: '#1d6fa8', emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.9 });
  const rain = new InstancedMesh(dropGeometry, dropMaterial, DROPS);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  let drops = [], rainStart = 0;
  function water() {
    if (calm || !frontTree) return;
    const top = shapeOf(frontTree.seed).height * sizeAt(shownStage);
    const reachOut = Math.max(0.5, 2.8 * sizeAt(shownStage));
    const { x, z } = frontTree.spot;
    drops = Array.from({ length: DROPS }, () => {
      const a = Math.random() * Math.PI * 2, r = reachOut * Math.sqrt(Math.random());
      return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y0: top + 1.6 + Math.random() * 1.8, delay: Math.random() * 1.5, speed: 2 + Math.random() * 1.5 };
    });
    rainStart = performance.now();
    rain.visible = true;
  }
  function rainFrame(now) {
    const t = (now - rainStart) / 1000;
    let falling = 0;
    drops.forEach((d, i) => {
      const s = t - d.delay;
      const y = s < 0 ? -1 : d.y0 - d.speed * s - 4.9 * s * s;
      if (y > 0.04) { falling++; o.position.set(d.x, y, d.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
      else { o.position.set(0, -10, 0); o.scale.setScalar(0); if (s < 0) falling++; }
      o.updateMatrix();
      rain.setMatrixAt(i, o.matrix);
    });
    rain.instanceMatrix.needsUpdate = true;
    if (!falling) { rain.visible = false; drops = []; }
  }

  // Where the camera settles: far enough back that the whole wood fits across the picture, looking a little down
  // into it, past the class's tree at the front.
  let spread = { half: 10.5, back: 0 };
  function frameShot() {
    if (focus) {
      // the class's tree, a little from one side and from about a child's eye height, with room round it
      const grown = frontTree ? shapeOf(frontTree.seed).height : 7;
      const tall = Math.max(1.6, grown * sizeAt(shownStage) + 0.6); // the leaves reach a little past their stems
      const look = new Vector3(0, tall * 0.5, 0);
      const half = Math.tan((camera.fov * Math.PI) / 360);
      const away = Math.max(4.6, (tall * 0.86) / half, (tall * 0.78) / (half * camera.aspect));
      shot = { from: new Vector3(Math.sin(0.3) * away, Math.max(1.2, tall * 0.46), Math.cos(0.3) * away), look };
      near.from.copy(shot.from).multiplyScalar(0.82);
      near.look.copy(look);
      return;
    }
    const look = new Vector3(0, 3.1, spread.back * 0.4);
    const tall = Math.tan((camera.fov * Math.PI) / 360);
    const across = tall * camera.aspect;
    const away = Math.max(17, (spread.half / across) * 1.05, (9.5 / tall) * 0.75);
    shot = { from: new Vector3(0, look.y + away * Math.sin(0.29), look.z + away * Math.cos(0.29)), look };
    near.look.set(0, 3, 0);
    near.from.set(0, 2.6, Math.max(10.5, away * 0.45));
  }

  // The opening move: from just in front of the class's tree, back and up until the wood behind it shows.
  const near = { from: new Vector3(0, 2.6, 10.5), look: new Vector3(0, 3, 0) };
  function aim(p) {
    const k = ease(clamp(p, 0, 1));
    camera.position.lerpVectors(near.from, shot.from, k);
    controls.target.lerpVectors(near.look, shot.look, k);
  }

  const v = new Vector3();
  function showMarkers() {
    const out = markers.map((m) => {
      v.copy(m.at).project(camera);
      const away = camera.position.distanceTo(m.at);
      const seen = v.z <= 1 && Math.abs(v.x) <= 1.2 && Math.abs(v.y) <= 1.2;
      return { id: m.id, away, x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, scale: clamp(17 / away, 0.62, 1.1), opacity: seen ? clamp(1.45 - away / 70, 0.55, 1) : 0 };
    });
    place(out.sort((p, q) => p.away - q.away));
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    // about 30 pictures a second is plenty while something happens; 20 while the tree only sways in the wind
    if (document.hidden || now - last < (growth || drops.length || !focus ? 30 : 50)) return;
    last = now;
    if (!started) started = now;
    const t = (now - started) / 1000;
    if (growth && now >= growth.start) {
      const p = Math.min(1, (now - growth.start) / growth.duration);
      // drawn again about fifteen times a second while it grows: plenty to look smooth, light on the computer
      if (p >= 1 || now - grew > 66) { grew = now; drawFront(growth.from + (growth.to - growth.from) * easeInOut(p)); }
      if (p >= 1) growth = null;
      if (focus) frameShot();
    }
    if (drops.length) { rainFrame(now); dirty = true; }
    if (!calm && focus) {
      wind.value = t;
      if (!moved || now - touched > 9000) {
        // follow the tree as it grows, with a slow drift round it
        moved = false;
        const a = Math.sin((t / 46) * Math.PI * 2) * 0.22;
        const off = shot.from.clone().sub(shot.look);
        const goal = shot.look.clone().add(off.set(off.x * Math.cos(a) - off.z * Math.sin(a), off.y, off.x * Math.sin(a) + off.z * Math.cos(a)));
        camera.position.lerp(goal, t < 0.5 ? 1 : 0.035);
        controls.target.lerp(shot.look, t < 0.5 ? 1 : 0.05);
      }
      dirty = true;
    } else if (!calm) {
      wind.value = t;
      if (!moved) {
        if (t < 3.6) aim(t / 3.6);
        else {
          // then a slow look round the wood, a little each way
          const a = Math.sin(((t - 3.6) / 40) * Math.PI * 2) * 0.17;
          const off = shot.from.clone().sub(shot.look);
          camera.position.copy(shot.look).add(off.set(off.x * Math.cos(a) - off.z * Math.sin(a), off.y, off.x * Math.sin(a) + off.z * Math.cos(a)));
          controls.target.copy(shot.look);
        }
      }
      dirty = true;
    }
    controls.update();
    if (!dirty) return;
    dirty = false;
    renderer.render(scene, camera);
    if (!focus) showMarkers();
    if (!shown) { shown = true; ready(); }
  }
  frame = requestAnimationFrame(tick);

  return {
    setTrees,
    water,
    resize(w, h) {
      if (!w || !h) return;
      width = w; height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // a tall, narrow tool steps back a little, so the trees still fit across it
      camera.fov = w / h < 1 ? 38 / Math.max(0.55, w / h) : 38;
      camera.updateProjectionMatrix();
      frameShot();
      if (calm || !moved) aim(calm || !started ? 1 : Math.min(1, (performance.now() - started) / 3600));
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(frame);
      clear();
      dropAll(front);
      front = [];
      rain.dispose();
      controls.dispose();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      for (const thing of [leafGeometry, blossomGeometry, plotGeometry, bark, soil, leafMaterial, blossomMaterial, dropGeometry, dropMaterial]) thing.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
