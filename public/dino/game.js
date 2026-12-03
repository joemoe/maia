/* Kleiner Dino in großer Welt – Welt, Spielablauf, Steuerung */
'use strict';
(() => {
if (!window.THREE) { $('#err').hidden = false; return; }

/* ------------------------------------------------------------------ */
/* Level                                                               */
/* ------------------------------------------------------------------ */
const FOOD_PER_SIZE = 2;
const WORLD_R = 92;
const LEVELS = [
  { id: 'wald', name: 'Der grüne Urwald', short: 'Urwald', start: 1, goal: 3, seed: 1,
    sky: [0x6fb2e8, 0xd8ecd8], fog: [0xc8dcc4, 45, 200], sun: [0xfff1d0, 1.0], hemi: [0xcfe8ff, 0x4a5a2a, 0.75],
    ground: [0x5b8f3a, 0x3f6e2c, 0x7a6440], rock: 0x6f7268, terrain: { amp: 5, freq: 0.03, rim: 30 },
    foes: { caveman: 2, ptero: 3 }, danger: 2, prey: 9, next: 'Ab ans Meer: Als Nächstes kommt die Palmeninsel.' },
  { id: 'strand', name: 'Die Palmeninsel', short: 'Insel', start: 3, goal: 5, seed: 5,
    sky: [0x3f9ee8, 0xd8f0f4], fog: [0xcfe8ee, 70, 280], sun: [0xfff4d8, 1.15], hemi: [0xe0f4ff, 0xc8b080, 0.75],
    ground: [0xf0dca8, 0xe6cc90, 0xd8bc80], rock: 0xc8a878, terrain: { amp: 2.5, freq: 0.03, rim: -14 },
    foes: { caveman: 2, crab: 4 }, danger: 2, prey: 9, next: 'Jetzt geht es weiter in die heiße Wüste.' },
  { id: 'wueste', name: 'Die heiße Wüste', short: 'Wüste', start: 5, goal: 7, seed: 2,
    sky: [0x4f9fe0, 0xf5e2c0], fog: [0xf0dcb8, 60, 250], sun: [0xffe3b0, 1.2], hemi: [0xfff2dc, 0xc8a36a, 0.7],
    ground: [0xe3c48a, 0xd6ad6c, 0xc99a5a], rock: 0xb2643c, terrain: { amp: 4, freq: 0.025, rim: 26, dunes: 2.2 },
    foes: { cobra: 4, scorpion: 3 }, danger: 3, prey: 9, next: 'Puh, nass! Als Nächstes kommt der Nebelsumpf.' },
  { id: 'sumpf', name: 'Der Nebelsumpf', short: 'Sumpf', start: 7, goal: 9, seed: 6,
    sky: [0x6a8070, 0xb8c4a8], fog: [0x9aa88a, 25, 150], sun: [0xe8f0c8, 0.75], hemi: [0xc8d8b8, 0x2a3018, 0.8],
    ground: [0x4a5a2a, 0x3a4a22, 0x5a4a30], rock: 0x4a4a3a, terrain: { amp: 2, freq: 0.035, rim: 24 },
    foes: { cobra: 3, croc: 3 }, danger: 3, prey: 9, next: 'Brrr! Als Nächstes kommt das Eisland.' },
  { id: 'schnee', name: 'Das Eisland', short: 'Eisland', start: 9, goal: 11, seed: 3,
    sky: [0x9fc4e4, 0xeef4fa], fog: [0xe6eef5, 40, 190], sun: [0xffffff, 0.9], hemi: [0xe8f2ff, 0xa8b8c8, 0.85],
    ground: [0xf2f6fa, 0xdfe8f0, 0xc5d3df], rock: 0x9fb4c6, terrain: { amp: 6, freq: 0.028, rim: 34 },
    foes: { caveman: 2, tiger: 3 }, danger: 3, prey: 9, next: 'Psst, ganz leise: Es geht in die Kristallhöhle.' },
  { id: 'hoehle', name: 'Die Kristallhöhle', short: 'Höhle', start: 11, goal: 13, seed: 7,
    sky: [0x0e0a1a, 0x2a2048], fog: [0x1e1830, 30, 170], sun: [0xb8a8ff, 0.55], hemi: [0x7a6ab0, 0x100818, 0.8],
    ground: [0x3a3448, 0x2a2638, 0x4a3a5a], rock: 0x2a2438, terrain: { amp: 3, freq: 0.04, rim: 70 },
    foes: { caveman: 3, bat: 3 }, danger: 3, prey: 9, next: 'Jetzt wird es heiß: Auf zum Feuerberg!' },
  { id: 'vulkan', name: 'Am Feuerberg', short: 'Feuerberg', start: 13, goal: 15, seed: 4,
    sky: [0x3a2430, 0xb0583a], fog: [0x6a3a30, 40, 240], sun: [0xffb080, 0.95], hemi: [0x907070, 0x301010, 0.65],
    ground: [0x4a3f3a, 0x2e2826, 0x6b3a2a], rock: 0x2b2725, terrain: { amp: 3, freq: 0.03, rim: 30 },
    foes: { caveman: 1, cobra: 2, lizard: 4 }, danger: 3, prey: 9, next: '' },
];

/* ------------------------------------------------------------------ */
/* Renderer, Szene, Licht                                              */
/* ------------------------------------------------------------------ */
const canvas = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('#err').hidden = false; return; }
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 800);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 220 });
sun.shadow.bias = -0.0008; scene.add(sun); scene.add(sun.target);
const SUN_OFF = new THREE.Vector3(40, 70, 25);

const skyMat = new THREE.ShaderMaterial({
  uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(bottom, top, pow(max(h,0.0),0.55)), 1.0); }',
  side: THREE.BackSide, depthWrite: false, fog: false
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), skyMat); sky.renderOrder = -1; scene.add(sky);

const world = new THREE.Group(); scene.add(world);      // Landschaft
const critters = new THREE.Group(); scene.add(critters); // Tiere
const fxGroup = new THREE.Group(); scene.add(fxGroup);

/* ------------------------------------------------------------------ */
/* Gelände                                                             */
/* ------------------------------------------------------------------ */
let LV = LEVELS[0], LVI = 0, SEED = 1;
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7 + SEED * 17.31) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vnoise(x * f, z * f); f *= 2; a *= 0.5; } return s / 0.9375; }
function groundH(x, z) {
  const T = LV.terrain, r = Math.hypot(x, z);
  let h = (fbm(x * T.freq + 50, z * T.freq + 50) - 0.5) * T.amp * 2;
  if (T.dunes) h += Math.sin(x * 0.07 + Math.sin(z * 0.04) * 2.5) * T.dunes;
  h *= 0.25 + 0.75 * smooth(3, 20, r);
  h += smooth(WORLD_R + 6, 150, r) * T.rim * (0.6 + 0.8 * fbm(x * 0.02, z * 0.02));
  return h;
}

let obstacles = [], hazards = [], particles = null, smokes = [], lavaMats = [], waterMesh = null;
let grid = new Map();
function addObstacle(x, z, r) { const o = { x, z, r }; obstacles.push(o); const k = Math.floor(x / 10) + ',' + Math.floor(z / 10); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); }
function nearObstacles(x, z) {
  const out = [], cx = Math.floor(x / 10), cz = Math.floor(z / 10);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = grid.get((cx + i) + ',' + (cz + j)); if (a) out.push(...a); }
  return out;
}
function pushOut(e, rad, ignoreSmall) {
  for (const o of nearObstacles(e.x, e.z)) {
    if (ignoreSmall && o.r < ignoreSmall) continue;
    const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), m = o.r + rad;
    if (d < m && d > 0.0001) { e.x = o.x + dx / d * m; e.z = o.z + dz / d * m; }
  }
  const r = Math.hypot(e.x, e.z);
  if (r > WORLD_R) { e.x *= WORLD_R / r; e.z *= WORLD_R / r; }
}

function mergeParts(parts) {
  const pos = [], nor = [], col = [], idx = []; let off = 0;
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const p of parts) {
    const g = p.geo;
    e.set(...(p.rot || [0, 0, 0])); q.setFromEuler(e);
    m.compose(new THREE.Vector3(...(p.pos || [0, 0, 0])), q, new THREE.Vector3(...(p.scale || [1, 1, 1])));
    nm.getNormalMatrix(m); c.set(p.color);
    const pa = g.attributes.position, na = g.attributes.normal;
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      const j = p.jitter ? 1 + (Math.random() - 0.5) * p.jitter : 1;
      col.push(c.r * j, c.g * j, c.b * j);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    else for (let i = 0; i < pa.count; i++) idx.push(i + off);
    off += pa.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}
function rockGeo(detail = 0) {
  const g = new THREE.DodecahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 0.75 + 0.5 * hash2(Math.round(v.x * 50), Math.round(v.y * 50) + Math.round(v.z * 50) * 7); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y * 0.7, v.z); }
  g.computeVertexNormals(); return g;
}
function scatter(n, rMin, rMax, avoid = 10) {
  const out = [];
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const a = rand(0, TAU), r = Math.sqrt(rand((rMin / rMax) ** 2, 1)) * rMax, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x, z) < avoid) continue;
    if (hazards.some(h => Math.hypot(x - h.x, z - h.z) < h.r + 2)) continue;
    out.push({ x, z });
  }
  return out;
}
function instanced(geo, mat, items, cast = true) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx || 0, it.ry != null ? it.ry : rand(0, TAU), it.rz || 0); q.setFromEuler(e);
    const s = it.s || 1;
    m.compose(new THREE.Vector3(it.x, (it.y != null ? it.y : groundH(it.x, it.z)) - (it.sink || 0) * s, it.z), q, new THREE.Vector3(s * (it.sx || 1), s * (it.sy || 1), s * (it.sz || 1)));
    im.setMatrixAt(i, m);
    c.set(it.color != null ? it.color : 0xffffff); if (it.tint) c.multiplyScalar(it.tint); im.setColorAt(i, c);
  });
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false;
  world.add(im); return im;
}
const VC = () => M(0xffffff, { vertexColors: true });

function buildTerrain() {
  const size = 320, seg = isTouch ? 110 : 150;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = [];
  const c1 = new THREE.Color(LV.ground[0]), c2 = new THREE.Color(LV.ground[1]), c3 = new THREE.Color(LV.ground[2]), rock = new THREE.Color(LV.rock), c = new THREE.Color();
  const snowTop = new THREE.Color(0xf4f7fb);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = groundH(x, z); p.setY(i, h);
    c.copy(c1).lerp(c2, smooth(0.35, 0.65, fbm(x * 0.06, z * 0.06)));
    c.lerp(c3, smooth(0.55, 0.8, fbm(x * 0.11 + 9, z * 0.11 + 3)) * 0.8);
    const rim = smooth(WORLD_R + 4, WORLD_R + 30, Math.hypot(x, z));
    c.lerp(rock, rim * 0.85);
    if (LV.id === 'schnee' || LV.id === 'wald') c.lerp(snowTop, smooth(22, 34, h) * (LV.id === 'schnee' ? 0.3 : 0.9));
    const j = 0.94 + hash2(i, 7) * 0.12; cols.push(c.r * j, c.g * j, c.b * j);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const grainT = canvasTex('ground', 128, 128, (g2, w, h) => { g2.fillStyle = '#e6e6e6'; g2.fillRect(0, 0, w, h); grain(g2, w, h, 60); });
  grainT.repeat.set(70, 70);
  const ground = new THREE.Mesh(g, M(0xffffff, { vertexColors: true, map: grainT, roughness: LV.id === 'schnee' ? 0.6 : 0.95 }));
  ground.receiveShadow = true; world.add(ground);
}

function buildDecor() {
  const id = LV.id;
  if (id === 'wald') {
    const tree = mergeParts([
      { geo: new THREE.CylinderGeometry(0.22, 0.35, 3.2, 7), pos: [0, 1.6, 0], color: 0x6b4a2b },
      { geo: new THREE.IcosahedronGeometry(1.6, 0), pos: [0, 3.9, 0], color: 0x2f6b2a, jitter: 0.25 },
      { geo: new THREE.IcosahedronGeometry(1.2, 0), pos: [0.9, 3.3, 0.3], color: 0x3d7d32, jitter: 0.25 },
      { geo: new THREE.IcosahedronGeometry(1.15, 0), pos: [-0.7, 3.5, -0.5], color: 0x295a24, jitter: 0.25 },
      { geo: new THREE.IcosahedronGeometry(1.0, 0), pos: [0, 4.9, 0.2], color: 0x3a7a30, jitter: 0.25 },
    ]);
    const trees = scatter(170, 12, 140).map(p => ({ ...p, s: rand(0.9, 1.9), tint: rand(0.8, 1.15), sink: 0.1 }));
    instanced(tree, VC(), trees);
    trees.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3) addObstacle(t.x, t.z, 0.4 * t.s); });
    const leaves = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; leaves.push({ geo: new THREE.ConeGeometry(0.18, 1.4, 4), pos: [Math.sin(a) * 0.45, 0.45, Math.cos(a) * 0.45], rot: [Math.cos(a) * 1.0, 0, -Math.sin(a) * 1.0], color: 0x4f8f3a, jitter: 0.3 }); }
    instanced(mergeParts(leaves), VC(), scatter(300, 6, 120).map(p => ({ ...p, s: rand(0.7, 1.6), tint: rand(0.8, 1.2) })), false);
    const rocks = scatter(55, 10, 130).map(p => ({ ...p, s: rand(0.5, 2.2), color: 0x7d7f78, tint: rand(0.8, 1.1), sink: 0.3 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), rocks);
    rocks.forEach(r => { if (r.s > 0.8) addObstacle(r.x, r.z, 0.85 * r.s); });
    const flowerCols = [0xf2c230, 0xe85a8a, 0xffffff, 0x9b6ce8, 0xe8862a];
    instanced(new THREE.IcosahedronGeometry(0.12, 0), M(0xffffff), scatter(260, 4, 95).map(p => ({ ...p, y: groundH(p.x, p.z) + 0.15, color: pick(flowerCols) })), false);
    const grass = mergeParts([0, 1, 2].map(i => ({ geo: new THREE.ConeGeometry(0.05, 0.55, 3), pos: [Math.sin(i * 2.1) * 0.08, 0.27, Math.cos(i * 2.1) * 0.08], rot: [Math.cos(i * 2.1) * 0.3, 0, Math.sin(i * 2.1) * 0.3], color: 0x6aa844, jitter: 0.3 })));
    instanced(grass, VC(), scatter(900, 3, 110, 0).map(p => ({ ...p, s: rand(0.8, 1.5), tint: rand(0.8, 1.2) })), false);
  }
  if (id === 'wueste') {
    const cac = mergeParts([
      { geo: new THREE.CylinderGeometry(0.32, 0.36, 3, 8), pos: [0, 1.5, 0], color: 0x4e8a3e },
      { geo: new THREE.SphereGeometry(0.32, 8, 6), pos: [0, 3, 0], color: 0x4e8a3e },
      { geo: new THREE.CylinderGeometry(0.18, 0.18, 0.8, 6), pos: [0.55, 1.4, 0], rot: [0, 0, Math.PI / 2], color: 0x568f44 },
      { geo: new THREE.CylinderGeometry(0.18, 0.18, 1.0, 6), pos: [0.9, 1.9, 0], color: 0x568f44 },
      { geo: new THREE.SphereGeometry(0.18, 6, 5), pos: [0.9, 2.4, 0], color: 0x568f44 },
      { geo: new THREE.CylinderGeometry(0.16, 0.16, 0.6, 6), pos: [-0.45, 1.0, 0], rot: [0, 0, Math.PI / 2], color: 0x568f44 },
      { geo: new THREE.CylinderGeometry(0.16, 0.16, 0.8, 6), pos: [-0.72, 1.4, 0], color: 0x568f44 },
      { geo: new THREE.SphereGeometry(0.16, 6, 5), pos: [-0.72, 1.8, 0], color: 0xe85a8a },
    ]);
    const cacti = scatter(80, 10, 135).map(p => ({ ...p, s: rand(0.7, 1.5), tint: rand(0.85, 1.15) }));
    instanced(cac, VC(), cacti);
    cacti.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3) addObstacle(t.x, t.z, 0.45 * t.s); });
    const mesas = scatter(40, 18, 140).map(p => ({ ...p, s: rand(1.5, 5), sy: rand(1.2, 2.2), color: pick([0xb2643c, 0xc07848, 0x9e5432]), sink: 0.4 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), mesas);
    mesas.forEach(r => addObstacle(r.x, r.z, 0.85 * r.s));
    instanced(new THREE.IcosahedronGeometry(0.5, 0), M(0xffffff, { flatShading: true }), scatter(200, 5, 120).map(p => ({ ...p, s: rand(0.5, 1.2), sy: 0.6, color: pick([0x9c8a55, 0x8a7a48, 0xa89060]) })), false);
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), scatter(300, 3, 120, 0).map(p => ({ ...p, s: rand(0.08, 0.25), color: 0xa08060 })), false);
    const bones = mergeParts([
      { geo: new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), pos: [0, 0.1, 0], rot: [0, 0, Math.PI / 2], color: 0xf0e6d0 },
      { geo: new THREE.SphereGeometry(0.15, 6, 5), pos: [0.8, 0.1, 0.08], color: 0xf0e6d0 }, { geo: new THREE.SphereGeometry(0.15, 6, 5), pos: [0.8, 0.1, -0.08], color: 0xf0e6d0 },
      { geo: new THREE.SphereGeometry(0.15, 6, 5), pos: [-0.8, 0.1, 0.08], color: 0xf0e6d0 }, { geo: new THREE.SphereGeometry(0.15, 6, 5), pos: [-0.8, 0.1, -0.08], color: 0xf0e6d0 },
    ]);
    instanced(bones, VC(), scatter(25, 8, 90).map(p => ({ ...p, s: rand(0.8, 1.4) })), false);
  }
  if (id === 'schnee') {
    const parts = [{ geo: new THREE.CylinderGeometry(0.2, 0.3, 1.4, 6), pos: [0, 0.7, 0], color: 0x5a3e28 }];
    [[1.8, 2.0, 1.4], [1.4, 1.8, 2.5], [1.0, 1.6, 3.5]].forEach(([r, h, y]) => {
      parts.push({ geo: new THREE.ConeGeometry(r, h, 8), pos: [0, y, 0], color: 0x24503a, jitter: 0.15 });
      parts.push({ geo: new THREE.ConeGeometry(r * 0.75, h * 0.45, 8), pos: [0, y + h * 0.28, 0], color: 0xf2f6fa });
    });
    const pines = scatter(180, 10, 140).map(p => ({ ...p, s: rand(0.9, 2.0), tint: rand(0.85, 1.1) }));
    instanced(mergeParts(parts), VC(), pines);
    pines.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3) addObstacle(t.x, t.z, 0.4 * t.s); });
    const rocks = scatter(60, 10, 130).map(p => ({ ...p, s: rand(0.6, 2.6), color: pick([0xb9d3e6, 0xa6c4dc, 0xcfe2f0]), sink: 0.3 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true, roughness: 0.3 }), rocks);
    rocks.forEach(r => { if (r.s > 0.8) addObstacle(r.x, r.z, 0.85 * r.s); });
    instanced(new THREE.IcosahedronGeometry(0.6, 1), M(0xffffff, { roughness: 0.7 }), scatter(150, 5, 120).map(p => ({ ...p, s: rand(0.5, 1.3), sy: 0.55, color: 0xf6f9fc })), false);
    addParticles('snow');
  }
  if (id === 'strand') {
    const water = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2), M(0x2a9ad0, { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 }));
    water.position.y = -1.6; water.receiveShadow = true; world.add(water); waterMesh = water;
    const foam = new THREE.Mesh(new THREE.RingGeometry(WORLD_R + 6, WORLD_R + 9, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
    foam.position.y = -1.5; world.add(foam);
    const parts = [];
    for (let i = 0; i < 6; i++) parts.push({ geo: new THREE.CylinderGeometry(0.2 - i * 0.015, 0.24 - i * 0.015, 0.9, 7), pos: [i * i * 0.04, 0.45 + i * 0.85, 0], rot: [0, 0, -i * 0.06], color: i % 2 ? 0x8a6a40 : 0x7a5a34 });
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; parts.push({ geo: new THREE.ConeGeometry(0.35, 2.6, 4), pos: [1.0 + Math.cos(a) * 1.0, 5.2, Math.sin(a) * 1.0], rot: [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], scale: [1, 1, 0.25], color: 0x3f8a3a, jitter: 0.2 }); }
    for (let k = 0; k < 3; k++) parts.push({ geo: new THREE.SphereGeometry(0.17, 7, 6), pos: [0.85 + k * 0.12, 4.9, (k - 1) * 0.18], color: 0x6a4a2a });
    const palms = scatter(110, 8, WORLD_R + 4).map(p => ({ ...p, s: rand(0.8, 1.5), tint: rand(0.85, 1.1) }));
    instanced(mergeParts(parts), VC(), palms);
    palms.forEach(t => addObstacle(t.x, t.z, 0.35 * t.s));
    const rocks = scatter(40, 10, WORLD_R + 6).map(p => ({ ...p, s: rand(0.6, 2), color: pick([0x9a8a7a, 0x8a7a6a]), sink: 0.3 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), rocks);
    rocks.forEach(r => { if (r.s > 0.8) addObstacle(r.x, r.z, 0.85 * r.s); });
    instanced(new THREE.ConeGeometry(0.18, 0.2, 7), M(0xffffff, { roughness: 0.4 }), scatter(260, 4, WORLD_R + 6).map(p => ({ ...p, y: groundH(p.x, p.z) + 0.05, s: rand(0.6, 1.3), color: pick([0xf8e0e0, 0xf4c8a8, 0xffffff, 0xe8b0c0]) })), false);
    instanced(new THREE.IcosahedronGeometry(0.4, 0), M(0xffffff, { flatShading: true }), scatter(120, 5, 85).map(p => ({ ...p, s: rand(0.6, 1.2), sy: 0.6, color: pick([0x6aa844, 0x5a9a3a]) })), false);
  }
  if (id === 'sumpf') {
    for (let i = 0; i < 14; i++) {
      const a = rand(0, TAU), r = rand(14, 85), x = Math.cos(a) * r, z = Math.sin(a) * r, rr = rand(3, 8);
      const g = new THREE.CircleGeometry(rr, 24); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const lx = p.getX(k), lz = p.getZ(k); const wob = 1 + 0.15 * Math.sin(Math.atan2(lz, lx) * 4 + i); p.setX(k, lx * wob); p.setZ(k, lz * wob); p.setY(k, groundH(x + lx * wob, z + lz * wob) + 0.08); }
      const m = new THREE.Mesh(g, M(0x3a6a5a, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 })); m.position.set(x, 0, z); m.receiveShadow = true; world.add(m);
      instanced(new THREE.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2), M(0x5a9a3a, { side: THREE.DoubleSide }), Array.from({ length: 5 }, () => { const aa = rand(0, TAU), rr2 = rand(0, rr * 0.8); return { x: x + Math.cos(aa) * rr2, z: z + Math.sin(aa) * rr2, y: groundH(x, z) + 0.12, s: rand(0.6, 1.2) }; }), false);
    }
    const tree = mergeParts([
      { geo: new THREE.CylinderGeometry(0.25, 0.4, 3.4, 7), pos: [0, 1.9, 0], color: 0x3a3024 },
      ...[0, 1, 2, 3].map(k => ({ geo: new THREE.CylinderGeometry(0.06, 0.12, 1.4, 5), pos: [Math.cos(k * 1.6) * 0.45, 0.45, Math.sin(k * 1.6) * 0.45], rot: [Math.sin(k * 1.6) * 0.6, 0, -Math.cos(k * 1.6) * 0.6], color: 0x3a3024 })),
      { geo: new THREE.IcosahedronGeometry(1.7, 0), pos: [0, 4.3, 0], scale: [1.2, 0.6, 1.2], color: 0x4a5a2a, jitter: 0.25 },
      { geo: new THREE.IcosahedronGeometry(1.2, 0), pos: [0.9, 3.8, 0.4], scale: [1.1, 0.6, 1.1], color: 0x3e4e24, jitter: 0.25 },
      ...[0, 1, 2, 3, 4].map(k => ({ geo: new THREE.CylinderGeometry(0.03, 0.01, 1.4, 4), pos: [Math.cos(k * 1.3) * 1.3, 3.2, Math.sin(k * 1.3) * 1.3], color: 0x7a8a5a })),
    ]);
    const trees = scatter(120, 10, 140).map(p => ({ ...p, s: rand(0.9, 1.7), tint: rand(0.8, 1.1), sink: 0.2 }));
    instanced(tree, VC(), trees);
    trees.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3) addObstacle(t.x, t.z, 0.45 * t.s); });
    const reed = mergeParts([0, 1, 2, 3].map(k => ({ geo: new THREE.CylinderGeometry(0.025, 0.03, 1.6, 4), pos: [Math.cos(k * 1.7) * 0.15, 0.8, Math.sin(k * 1.7) * 0.15], rot: [Math.sin(k) * 0.15, 0, Math.cos(k) * 0.15], color: 0x6a8a3a })).concat([0, 1].map(k => ({ geo: new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6), pos: [Math.cos(k * 1.7) * 0.15, 1.55, Math.sin(k * 1.7) * 0.15], color: 0x5a3a20 }))));
    instanced(reed, VC(), scatter(420, 4, 120, 0).map(p => ({ ...p, s: rand(0.7, 1.4), tint: rand(0.8, 1.15) })), false);
    const rocks = scatter(40, 10, 130).map(p => ({ ...p, s: rand(0.6, 2), color: 0x5a5a48, sink: 0.4 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), rocks);
    rocks.forEach(r => { if (r.s > 0.8) addObstacle(r.x, r.z, 0.85 * r.s); });
    addParticles('firefly');
  }
  if (id === 'hoehle') {
    const cryCols = [0x6af0ff, 0xc078ff, 0xff70d0, 0x70ffb0];
    const cluster = mergeParts([[0, 0, 0, 1.0], [0.35, 0.2, 0.5, 0.65], [-0.3, -0.4, 0.2, 0.7], [0.1, 0.4, -0.5, 0.55]].map(([x, rz, rx, s]) => ({ geo: new THREE.ConeGeometry(0.35, 2.2, 6), pos: [x, 0.9 * s, rx * 0.5], rot: [rx, 0, rz], scale: [s, s, s], color: 0xffffff })));
    const crys = scatter(130, 8, 135).map(p => ({ ...p, s: rand(0.7, 2.2), color: pick(cryCols), sink: 0.1 }));
    instanced(cluster, new THREE.MeshBasicMaterial({ vertexColors: true }), crys, false);
    crys.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3 && t.s > 1.2) addObstacle(t.x, t.z, 0.4 * t.s); });
    const stal = scatter(120, 8, 140).map(p => ({ ...p, s: rand(0.8, 2.6), sy: rand(1.2, 2.4), color: pick([0x4a4058, 0x3a3448, 0x5a4a68]), sink: 0.2 }));
    instanced(new THREE.ConeGeometry(0.7, 3, 7), M(0xffffff, { flatShading: true }), stal);
    stal.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3) addObstacle(t.x, t.z, 0.55 * t.s); });
    instanced(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial(), scatter(300, 4, 110).map(p => ({ ...p, y: groundH(p.x, p.z) + 0.1, color: pick(cryCols) })), false);
    const rocks = scatter(50, 10, 130).map(p => ({ ...p, s: rand(0.6, 2.2), color: 0x3a3448, sink: 0.3 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), rocks);
    rocks.forEach(r => { if (r.s > 0.8) addObstacle(r.x, r.z, 0.85 * r.s); });
    addParticles('sparkle');
  }
  if (id === 'vulkan') {
    // Lavaseen zuerst, damit nichts darin steht
    for (let i = 0; i < 8; i++) {
      const a = rand(0, TAU), r = rand(22, 82), x = Math.cos(a) * r, z = Math.sin(a) * r, rr = rand(3, 6);
      if (hazards.some(h => Math.hypot(h.x - x, h.z - z) < h.r + rr + 4)) continue;
      hazards.push({ x, z, r: rr });
      const g = new THREE.CircleGeometry(rr, 28); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const lx = p.getX(k), lz = p.getZ(k), d = Math.hypot(lx, lz) / rr; const wob = 1 + 0.12 * Math.sin(Math.atan2(lz, lx) * 5 + i); p.setX(k, lx * wob); p.setZ(k, lz * wob); p.setY(k, groundH(x + lx, z + lz) + 0.12 - d * 0.05); }
      const mat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff4a00, emissiveIntensity: 1, roughness: 0.4 });
      lavaMats.push(mat);
      const m = new THREE.Mesh(g, mat); m.position.set(x, 0, z); world.add(m);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(rr * 1.05, 0.35, 6, 28), M(0x1e1a18, { flatShading: true })); rim.rotation.x = -Math.PI / 2; rim.position.set(x, groundH(x, z) + 0.1, z); world.add(rim);
    }
    const dead = mergeParts([
      { geo: new THREE.CylinderGeometry(0.12, 0.25, 3, 6), pos: [0, 1.5, 0], color: 0x2e2420 },
      { geo: new THREE.CylinderGeometry(0.06, 0.1, 1.4, 5), pos: [0.45, 2.4, 0], rot: [0, 0, -0.8], color: 0x2e2420 },
      { geo: new THREE.CylinderGeometry(0.05, 0.09, 1.1, 5), pos: [-0.35, 2.0, 0.1], rot: [0.2, 0, 0.9], color: 0x2e2420 },
    ]);
    const trees = scatter(70, 10, 135).map(p => ({ ...p, s: rand(0.8, 1.6) }));
    instanced(dead, VC(), trees);
    trees.forEach(t => { if (Math.hypot(t.x, t.z) < WORLD_R + 3) addObstacle(t.x, t.z, 0.3 * t.s); });
    const rocks = scatter(90, 8, 135).map(p => ({ ...p, s: rand(0.6, 3), color: pick([0x2b2725, 0x3b3735, 0x45302a]), sink: 0.3 }));
    instanced(rockGeo(), M(0xffffff, { flatShading: true }), rocks);
    rocks.forEach(r => { if (r.s > 0.8) addObstacle(r.x, r.z, 0.85 * r.s); });
    // der Feuerberg in der Ferne
    const vg = new THREE.CylinderGeometry(14, 80, 85, 28, 6, true); const vp = vg.attributes.position;
    for (let k = 0; k < vp.count; k++) { const x = vp.getX(k), z = vp.getZ(k); const n = 1 + (hash2(Math.round(x), Math.round(z)) - 0.5) * 0.12; vp.setX(k, x * n); vp.setZ(k, z * n); }
    vg.computeVertexNormals();
    const volcano = new THREE.Mesh(vg, M(0x2a2220, { flatShading: true })); volcano.position.set(-50, 30, -175); world.add(volcano);
    const crater = new THREE.Mesh(new THREE.CircleGeometry(13.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a10, fog: false })); crater.position.set(-50, 72, -175); world.add(crater);
    const flows = new THREE.Mesh(new THREE.ConeGeometry(30, 40, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a10, transparent: true, opacity: 0.25, fog: false, side: THREE.DoubleSide }));
    flows.position.set(-50, 52, -175); world.add(flows);
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0x554444, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); s.userData.t = i / 14; world.add(s); smokes.push(s); }
    addParticles('ember');
  }
}

function addParticles(kind) {
  const n = isTouch ? 700 : 1400, g = new THREE.BufferGeometry(), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = rand(-40, 40); arr[i * 3 + 1] = rand(0, 30); arr[i * 3 + 2] = rand(-40, 40); }
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const look = { snow: [0.35, 0xffffff, false], ember: [0.22, 0xff8a30, true], firefly: [0.3, 0xe8ff6a, true], sparkle: [0.18, 0x9ae8ff, true] }[kind];
  const mat = new THREE.PointsMaterial({ map: puffTex, size: look[0], color: look[1], transparent: true, depthWrite: false, opacity: 0.9, blending: look[2] ? THREE.AdditiveBlending : THREE.NormalBlending });
  particles = new THREE.Points(g, mat); particles.frustumCulled = false; particles.userData.kind = kind; world.add(particles);
}
function updateParticles(dt, cx, cz, t) {
  if (!particles) return;
  const a = particles.geometry.attributes.position.array, snow = particles.userData.kind === 'snow';
  for (let i = 0; i < a.length; i += 3) {
    const kind = particles.userData.kind;
    if (snow) { a[i + 1] -= dt * 2.2; a[i] += Math.sin(t + i) * dt * 0.5; }
    else if (kind === 'ember') { a[i + 1] += dt * 1.5; a[i] += Math.sin(t * 2 + i) * dt * 0.6; }
    else { a[i + 1] += Math.sin(t * 0.7 + i) * dt * 0.4; a[i] += Math.sin(t * 0.5 + i * 1.3) * dt * 0.6; a[i + 2] += Math.cos(t * 0.6 + i) * dt * 0.6; }
    if (a[i + 1] < 0) a[i + 1] += 30; if (a[i + 1] > 30) a[i + 1] -= 30;
  }
  particles.geometry.attributes.position.needsUpdate = true;
  particles.position.set(Math.round(cx / 80) * 80 * 0 + cx, groundH(cx, cz) - 3, cz);
}

function clearGroup(g) {
  for (let i = g.children.length - 1; i >= 0; i--) {
    const o = g.children[i]; g.remove(o);
    o.traverse(n => {
      if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
      if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (!m.userData.shared) m.dispose(); });
    });
  }
}
let builtLevel = -1;
function buildWorld(i) {
  if (builtLevel === i) return;
  builtLevel = i; LVI = i; LV = LEVELS[i]; SEED = LV.seed;
  clearGroup(world); obstacles = []; hazards = []; grid = new Map(); particles = null; smokes = []; lavaMats = []; waterMesh = null;
  skyMat.uniforms.top.value.set(LV.sky[0]); skyMat.uniforms.bottom.value.set(LV.sky[1]);
  scene.fog = new THREE.Fog(LV.fog[0], LV.fog[1], LV.fog[2]);
  sun.color.set(LV.sun[0]); sun.intensity = LV.sun[1];
  hemi.color.set(LV.hemi[0]); hemi.groundColor.set(LV.hemi[1]); hemi.intensity = LV.hemi[2];
  if (LV.id === 'vulkan') buildDecor(); // Lava zuerst platzieren
  buildTerrain();
  if (LV.id !== 'vulkan') buildDecor();
}

/* ------------------------------------------------------------------ */
/* Effekte: Sterne, Wölkchen, Text                                     */
/* ------------------------------------------------------------------ */
const puffTex = canvasTex('puff', 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const starTex = canvasTex('star', 64, 64, (g) => {
  g.translate(32, 32); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 27, a = i / 10 * TAU - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.fill();
});
const raysTex = canvasTex('rays', 256, 256, (g) => {
  g.translate(128, 128); g.strokeStyle = '#f7a21b'; g.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.lineWidth = 9; g.beginPath(); g.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); g.stroke(); }
});
const fx = [];
function burst(pos, n, color, opts = {}) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: opts.puff ? puffTex : starTex, color, transparent: true, depthWrite: false }));
    s.position.copy(pos); fxGroup.add(s);
    const a = rand(0, TAU), sp = rand(0.6, 1) * (opts.speed || 4);
    fx.push({ s, vx: Math.cos(a) * sp, vy: rand(0.5, 1.3) * (opts.up || 4), vz: Math.sin(a) * sp, life: opts.life || 1, max: opts.life || 1, size: opts.size || 0.4, g: opts.g != null ? opts.g : 6 });
  }
}
function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.life -= dt;
    if (f.life <= 0) { fxGroup.remove(f.s); f.s.material.dispose(); fx.splice(i, 1); continue; }
    f.vy -= f.g * dt; f.s.position.x += f.vx * dt; f.s.position.y += f.vy * dt; f.s.position.z += f.vz * dt;
    const k = f.life / f.max; f.s.material.opacity = Math.min(1, k * 1.5); f.s.scale.setScalar(f.size * (0.6 + 0.4 * k));
  }
}
const floaters = $('#floaters'), tmpV = new THREE.Vector3();
function floatText(text, pos, cls = 'y') {
  tmpV.copy(pos).project(camera);
  if (tmpV.z > 1) return;
  const el = document.createElement('div'); el.className = 'fl ' + cls; el.textContent = text;
  el.style.left = ((tmpV.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - tmpV.y) / 2 * innerHeight) + 'px';
  floaters.appendChild(el); setTimeout(() => el.remove(), 1400);
}
let tipTimer = 0;
function tip(text, secs = 4) { const t = $('#tip'); t.textContent = text; t.classList.remove('off'); tipTimer = secs; }

/* ------------------------------------------------------------------ */
/* Spieler                                                             */
/* ------------------------------------------------------------------ */
const player = { species: 'lang', model: null, x: 0, z: 0, y: 0, heading: 0, vel: 0, size: 1, food: 0, scale: sizeScale(1),
  invuln: 0, kbx: 0, kbz: 0, spin: 0, clubAt: 0, cd: 0, look: 0, turbo: 0, chomp: 0, hotCd: 0 };
const ACTION_CD = { lang: 7, anky: 1.1, steg: 6 };
let dustTrail = []; // Rennspur des Stegosaurus: Punkte, an denen Räuber nichts mehr sehen
function makePlayerModel(sp) { return sp === 'lang' ? buildLanghals() : sp === 'steg' ? buildStego() : buildAnky(); }
function setPlayerSpecies(sp) {
  player.species = sp;
  if (player.model) scene.remove(player.model);
  player.model = makePlayerModel(sp); scene.add(player.model);
  $('#actLabel').textContent = { lang: 'Umschauen', anky: 'Keule!', steg: 'Wirbel!' }[sp];
  $('#actIcon').innerHTML = sp === 'lang'
    ? '<path d="M4 24 Q24 6 44 24 Q24 42 4 24Z" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="24" r="7" fill="currentColor"/>'
    : sp === 'steg' ? '<path d="M6 36 L12 20 L18 32 L24 12 L30 32 L36 20 L42 36 Z" fill="currentColor"/><path d="M4 42 Q24 34 44 42" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : '<path d="M8 40 L26 22" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="31" cy="17" r="10" fill="currentColor"/><circle cx="38" cy="10" r="3.5" fill="currentColor"/><circle cx="24" cy="9" r="3.5" fill="currentColor"/><circle cx="39" cy="24" r="3.5" fill="currentColor"/>';
}
const pRadius = () => (player.species === 'lang' ? 0.55 : 0.62) * player.scale;
// Grundtempo für alle (danach richten sich die anderen Tiere); der Stegosaurus ist schneller
const pSpeed = () => 5.2 * (0.75 + 0.25 * player.scale);
// Der Stegosaurus läuft immer mit Turbo (Wunsch von Maia)
const isTurbo = () => player.species === 'steg';
const myTopSpeed = () => pSpeed() * (isTurbo() ? 1.9 : 1);

/* ------------------------------------------------------------------ */
/* Tiere                                                               */
/* ------------------------------------------------------------------ */
const creatures = [];
const PREY_LOOKS = [
  () => buildThero({ base: 0x7a5cc4, stripe: 0x4b3690 }), () => buildThero({ base: 0xd0603a, stripe: 0x8c3a20 }),
  () => buildThero({ base: 0x4aa0c8, stripe: 0x2a6a8c }), () => buildLanghals({ base: 0x8fb0c8, spot: 0x5a7a94, horns: false }),
  () => buildLanghals({ base: 0xc9a07a, spot: 0x8a6440, horns: false }), () => buildAnky({ base: 0x9a7a5a, knob: 0x5a3a2a, club: 0xc8b090 }), () => buildStego({ base: 0x8a8f9a, plate: 0x5a6a8a }),
];
// Bösewichte: Maias drei Räuber plus je einer pro Welt
const FOES = {
  caveman: { build: buildCaveman, rad: 0.4, scale: 1, speed: 0.62, sight: 22, sound: 'uga', emoji: '🧔', name: 'Höhlenmenschen' },
  cobra: { build: buildCobra, rad: 0.35, scale: 1.2, emoji: '🐍', name: 'Kobras' },
  ptero: { build: buildPtero, rad: 0.7, scale: 1, speed: 0.8, sight: 30, sound: 'screech', emoji: '🦅', name: 'Flugsaurier', fly: true },
  scorpion: { build: buildScorpion, rad: 0.55, scale: 1, speed: 0.6, sight: 18, sound: 'clack', emoji: '🦂', name: 'Riesenskorpione' },
  tiger: { build: buildTiger, rad: 0.55, scale: 1, speed: 0.5, sight: 24, sound: 'growl', emoji: '🐯', name: 'Säbelzahntiger' },
  crab: { build: buildCrab, rad: 0.6, scale: 1, speed: 0.62, sight: 18, sound: 'clack', emoji: '🦀', name: 'Riesenkrabben' },
  croc: { build: buildCroc, rad: 0.6, scale: 1, speed: 0.55, sight: 16, sound: 'snap', emoji: '🐊', name: 'Krokodile' },
  bat: { build: buildBat, rad: 0.6, scale: 1, speed: 0.78, sight: 28, sound: 'squeak', emoji: '🦇', name: 'Riesenfledermäuse', fly: true },
  lizard: { build: buildLizard, rad: 0.45, scale: 1, speed: 0.66, sight: 20, sound: 'sizzle', emoji: '🦎', name: 'Feuerechsen' },
};
const flies = c => !!(FOES[c.kind] && FOES[c.kind].fly);
function makeCreature(kind, size, x, z) {
  let model, rad = 0.55, scale = 1;
  if (kind === 'dino') {
    const big = size > player.size;
    model = big && Math.random() < 0.85 ? buildThero() : pick(PREY_LOOKS)();
    scale = sizeScale(size);
  } else {
    // Bösewichte wachsen mit den Leveln mit, damit sie auch für einen großen Dino gefährlich bleiben
    const F = FOES[kind]; model = F.build(); rad = F.rad; scale = F.scale * Math.max(1, sizeScale(LV.start) * 0.85);
  }
  model.scale.setScalar(scale);
  const ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
  ring.renderOrder = 2;
  critters.add(model, ring);
  const c = { kind, size, model, ring, x, z, y: 0, heading: rand(0, TAU), scale, rad: rad * scale, state: 'wander', wt: 0, rest: 0, stun: 0, chaseT: 0,
    cd: 0, strike: 0, raise: 0, kbx: 0, kbz: 0, t: rand(0, 10), hx: x, hz: z, stars: null, beacon: null, ugaT: rand(2, 5), speedVar: rand(0.9, 1.1) };
  creatures.push(c); return c;
}
function removeCreature(c) {
  const i = creatures.indexOf(c); if (i >= 0) creatures.splice(i, 1);
  critters.remove(c.model, c.ring);
  c.model.traverse(n => { if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose(); if (n.material && !n.material.userData.shared) n.material.dispose(); });
  c.ring.material.dispose();
}
function clearCreatures() { while (creatures.length) removeCreature(creatures[0]); }
function freeSpot(minDist = 30) {
  for (let i = 0; i < 40; i++) {
    const a = rand(0, TAU), r = rand(12, WORLD_R - 4), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - player.x, z - player.z) < minDist) continue;
    if (hazards.some(h => Math.hypot(x - h.x, z - h.z) < h.r + 3)) continue;
    if (nearObstacles(x, z).some(o => Math.hypot(x - o.x, z - o.z) < o.r + 1.5)) continue;
    return [x, z];
  }
  return [rand(-60, 60), rand(-60, 60)];
}
function spawnPrey() { const s = Math.max(0.3, player.size - rand(0.6, 2.2)); const [x, z] = freeSpot(); makeCreature('dino', s, x, z); }
function spawnDanger() { const s = player.size + rand(1.6, 3.6); const [x, z] = freeSpot(38); makeCreature('dino', s, x, z); }
function populate() {
  clearCreatures();
  for (let i = 0; i < LV.prey; i++) spawnPrey();
  for (let i = 0; i < LV.danger; i++) spawnDanger();
  for (const [kind, n] of Object.entries(LV.foes)) for (let i = 0; i < n; i++) { const [x, z] = freeSpot(kind === 'cobra' ? 28 : 35); const c = makeCreature(kind, 1, x, z); if (flies(c)) c.alt = 8 * c.scale; }
}
let manageT = 0;
function manageCreatures(dt) {
  manageT -= dt; if (manageT > 0) return; manageT = 1.5;
  const dinos = creatures.filter(c => c.kind === 'dino');
  const prey = dinos.filter(c => c.size < player.size - 0.25).length;
  const danger = dinos.filter(c => c.size > player.size + 0.25).length;
  if (prey < LV.prey - 2) spawnPrey();
  if (danger < LV.danger) spawnDanger();
  if (dinos.length > LV.prey + LV.danger + 5) {
    // zu viele Dinos: den entferntesten, der nicht gefährlich ist, leise verschwinden lassen
    let far = null, fd = 0;
    for (const c of dinos) { const d = Math.hypot(c.x - player.x, c.z - player.z); if (d > fd && d > 45) { fd = d; far = c; } }
    if (far) removeCreature(far);
  }
}
const isThreat = c => c.kind !== 'dino' || c.size > player.size + 0.25;
const ringColor = new THREE.Color();
function setStun(c, secs) {
  c.stun = secs;
  if (!c.stars) {
    c.stars = new THREE.Group();
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: 0xffe066, depthWrite: false })); s.scale.setScalar(0.35); c.stars.add(s); }
    critters.add(c.stars);
  }
}
function dropStars(c) { if (c.stars) { critters.remove(c.stars); c.stars.children.forEach(s => s.material.dispose()); c.stars = null; } }
const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, depthTest: false });
beaconMat.userData.shared = true;
const beaconGeo = new THREE.ConeGeometry(0.5, 1.1, 4); beaconGeo.rotateX(Math.PI); beaconGeo.userData.shared = true;

function updateCreatures(dt, t, playing) {
  const ps = pSpeed(), pr = pRadius();
  for (let i = creatures.length - 1; i >= 0; i--) {
    const c = creatures[i]; c.t += dt;
    const dx = player.x - c.x, dz = player.z - c.z, dist = Math.hypot(dx, dz);
    const toP = Math.atan2(dx, dz);
    c.stun -= dt; c.rest -= dt; c.cd -= dt; c.scared = (c.scared || 0) - dt;
    if (playing && c.chasing && dustTrail.length && isThreat(c) && dustTrail.some(p => Math.hypot(p.x - c.x, p.z - c.z) < p.r + c.rad)) {
      c.chasing = false; c.rest = Math.max(c.rest, 3.5); c.strike = 0;
      floatText('?', new THREE.Vector3(c.x, c.y + (c.kind === 'dino' ? 2.2 * c.scale : 2), c.z), 'w');
    }
    let desired = null, spd = 0, move = 0;
    const rel = c.kind === 'dino' ? c.size - player.size : 1;
    if (c.stun > 0) {
      spd = 0;
    } else if (!playing) {
      // im Menü nur herumspazieren
    } else if (c.scared > 0 && c.kind !== 'cobra') {
      desired = toP + Math.PI; spd = ps * 0.75; c.chasing = false;
    } else if (c.kind === 'dino') {
      if (rel < -0.25 && dist < 13 + player.scale * 2.5) {
        desired = toP + Math.PI + Math.sin(c.t * 1.7) * 0.6; spd = ps * 0.78 * c.speedVar; c.chasing = false;
      } else if (rel > 0.25 && c.rest <= 0 && dist < 20 + c.scale * 2) {
        desired = toP; spd = ps * 0.8 * c.speedVar; c.chaseT += dt;
        if (!c.chasing) { c.chasing = true; Snd.play('roar', clamp(1 - dist / 40, 0.2, 1)); dangerAlert(); }
        if (c.chaseT > 9) { c.rest = 4; c.chaseT = 0; }
      } else { c.chasing = false; c.chaseT = 0; }
    } else if (flies(c)) {
      // kreist oben, stürzt sich herab, wenn der Dino nah ist
      const F = FOES[c.kind];
      if (c.rest <= 0 && dist < F.sight * Math.max(1, c.scale * 0.6)) {
        desired = toP; spd = ps * F.speed; c.chaseT += dt;
        if (!c.chasing) { c.chasing = true; Snd.play(F.sound, clamp(1 - dist / 40, 0.3, 1)); dangerAlert(); }
        if (c.chaseT > 10) { c.rest = 5; c.chaseT = 0; }
      } else { c.chasing = false; desired = c.heading + 0.5; spd = 3 * c.scale; }
      const want = c.chasing && dist < 10 * c.scale ? 0.5 * c.scale : 8 * c.scale;
      c.alt = lerp(c.alt || want, want, clamp(dt * (want < c.alt ? 1.2 : 0.6), 0, 1));
    } else if (c.kind !== 'cobra') {
      // Höhlenmensch, Skorpion, Säbelzahntiger, Feuerechse: laufen dem Dino hinterher
      const F = FOES[c.kind];
      c.tired = (c.tired || 0) - dt; c.pounce = (c.pounce || 0) - dt;
      if (c.rest <= 0 && dist < F.sight * Math.max(1, c.scale * 0.6)) {
        desired = toP; spd = ps * F.speed; c.chaseT += dt;
        if (c.kind === 'tiger') {
          // schleicht sich an, springt dann plötzlich los und ist danach müde
          if (c.tired > 0) spd = ps * 0.2;
          else if (c.pounce > 0) spd = ps * 1.05;
          else if (dist < 12 * Math.max(1, c.scale * 0.5) && c.cd <= 0) { c.pounce = 1.3; c.pounced = true; c.cd = 4.5; Snd.play('growl', 0.8); }
          if (c.pounced && c.pounce <= 0) { c.pounced = false; c.tired = 1.8; }
        }
        if (!c.chasing) { c.chasing = true; dangerAlert(); }
        c.ugaT -= dt; if (c.ugaT <= 0) { c.ugaT = rand(2.5, 4.5); Snd.play(F.sound, clamp(1 - dist / 30, 0.2, 1)); }
        if (c.chaseT > 12) { c.rest = 5; c.chaseT = 0; }
      } else if (c.rest > 0) { desired = toP + Math.PI; spd = ps * 0.5; c.chasing = false; }
      else c.chasing = false;
      if (c.kind === 'lizard' && Math.random() < dt * 3) burst(new THREE.Vector3(c.x, c.y + 0.5 * c.scale, c.z), 1, 0xff8a30, { speed: 0.5, up: 1.5, size: 0.25 * c.scale, g: 0, life: 0.8 });
    } else if (c.kind === 'cobra') {
      const reach = 1.4 * c.scale / 1.2 + pr;
      const alert = dist < 9 * Math.max(1, c.scale * 0.5) && c.rest <= 0;
      c.raise = lerp(c.raise, alert ? 1 : 0, dt * 4);
      if (alert) {
        desired = toP;
        if (!c.chasing) { c.chasing = true; Snd.play('hiss'); dangerAlert(); }
        if (dist > reach) spd = ps * 0.32;
        if (dist < reach + 0.6 && c.cd <= 0 && c.strike <= 0) { c.strike = 0.45; c.cd = 2.2; c.hit = false; }
      } else {
        c.chasing = false;
        const hd = Math.hypot(c.x - c.hx, c.z - c.hz); if (hd > 6) desired = Math.atan2(c.hx - c.x, c.hz - c.z);
      }
      if (c.strike > 0) {
        c.strike -= dt;
        const k = Math.sin((1 - c.strike / 0.45) * Math.PI);
        if (!c.hit && k > 0.8 && dist < reach + 0.7 && playing) { c.hit = true; hurt(c, 'cobra'); }
        c.strikeK = k;
      } else c.strikeK = 0;
    }
    // Herumspazieren
    if (desired == null && c.stun <= 0) {
      c.wt -= dt;
      if (c.wt <= 0) { c.wt = rand(2, 5); c.wanderH = rand(0, TAU); c.wanderS = Math.random() < 0.3 ? 0 : rand(0.25, 0.5); }
      desired = c.wanderH; spd = (c.kind === 'cobra' ? 0.5 : 1.3 * (0.75 + 0.25 * c.scale)) * c.wanderS;
      if (Math.hypot(c.x, c.z) > WORLD_R - 6) desired = Math.atan2(-c.x, -c.z);
    }
    if (desired != null) c.heading += clamp(angDiff(c.heading, desired), -3.5 * dt, 3.5 * dt);
    c.x += (Math.sin(c.heading) * spd + c.kbx) * dt; c.z += (Math.cos(c.heading) * spd + c.kbz) * dt;
    c.kbx *= Math.pow(0.04, dt); c.kbz *= Math.pow(0.04, dt);
    pushOut(c, c.rad * 0.8, c.scale > 3 ? 0.6 : 0);
    for (const h of hazards) { const hx = c.x - h.x, hz = c.z - h.z, hd = Math.hypot(hx, hz); if (hd < h.r + c.rad) { c.x = h.x + hx / hd * (h.r + c.rad); c.z = h.z + hz / hd * (h.r + c.rad); c.wanderH += Math.PI; } }
    c.y = groundH(c.x, c.z) + (flies(c) ? c.alt || 0 : 0);
    move = clamp(spd / (2.5 * (0.75 + 0.25 * c.scale)), 0, 1.3);
    c.model.position.set(c.x, c.y, c.z);
    c.model.rotation.y = c.heading;
    if (c.stun > 0) c.model.rotation.z = Math.sin(c.t * 8) * 0.12; else c.model.rotation.z = 0;
    if (c.kind === 'cobra') animateCobra(c.model, c.t, spd > 0.1 ? 1 : 0.2, c.raise, c.strikeK || 0);
    else if (flies(c)) animatePtero(c.model, c.t, 9, c.chasing && dist < 14 * c.scale ? 0.8 : 0);
    else { const P = c.model.userData.parts; if (P.jaw) P.bite = c.chasing && dist < 6 ? (Math.sin(c.t * 10) * 0.5 + 0.5) : 0; animateModel(c.model, dt, move, c.t); }
    // Ring: grün = fressbar, rot = Gefahr, gelb = gleich groß
    const threat = isThreat(c);
    ringColor.set(c.kind !== 'dino' ? 0xff5a44 : rel < -0.25 ? 0x6fdc5a : rel > 0.25 ? 0xff5a44 : 0xf2c230);
    c.ring.material.color.copy(ringColor);
    c.ring.position.set(c.x, c.y - (flies(c) ? c.alt || 0 : 0) + 0.08, c.z); c.ring.scale.setScalar(c.rad * 1.5 + 0.25);
    c.ring.visible = playing;
    if (c.stars) {
      if (c.stun <= 0) dropStars(c);
      else { const top = c.y + (c.kind === 'cobra' ? 1.4 : 1.9 * c.scale); c.stars.children.forEach((s, k) => { const a = c.t * 4 + k * TAU / 3; s.position.set(c.x + Math.cos(a) * 0.5 * Math.max(1, c.scale * 0.6), top, c.z + Math.sin(a) * 0.5 * Math.max(1, c.scale * 0.6)); }); }
    }
    // Langhals-Ausschau: rote Markierung über Gefahren
    const showBeacon = playing && player.look > 0 && threat;
    if (showBeacon && !c.beacon) { c.beacon = new THREE.Mesh(beaconGeo, beaconMat); c.beacon.renderOrder = 5; critters.add(c.beacon); }
    if (c.beacon) {
      c.beacon.visible = showBeacon;
      if (showBeacon) { const top = c.y + (c.kind === 'dino' ? 2.6 : 2.2) * c.scale + 1 + Math.sin(c.t * 5) * 0.3; c.beacon.position.set(c.x, top, c.z); c.beacon.scale.setScalar(Math.max(1.4, c.scale)); c.beacon.rotation.y = c.t * 2; }
    }
    // Berührung mit dem Spieler
    if (!playing || c.stun > 0) continue;
    const touch = dist < (pr + c.rad) * 0.95;
    if (!touch) continue;
    if (c.kind === 'dino') {
      if (rel < -0.25) { eat(c); continue; }
      if (rel > 0.25) { if (c.rest <= 0) hurt(c, 'dino'); }
      else { const k = (pr + c.rad) / Math.max(dist, 0.01); c.x = player.x - dx * k; c.z = player.z - dz * k; }
    } else if (c.kind !== 'cobra' && c.rest <= 0 && (!flies(c) || c.alt < 2 * c.scale)) hurt(c, c.kind);
  }
}

function eat(c) {
  const pos = new THREE.Vector3(c.x, c.y + c.scale * 0.8, c.z);
  burst(pos, 14, 0xffe066, { speed: 4, up: 4, size: 0.5 });
  burst(pos, 6, 0xffffff, { puff: true, speed: 2, up: 2, size: 1.2, g: 0 });
  removeCreature(c);
  Snd.play('chomp'); player.chomp = 0.35;
  player.food++;
  if (player.food >= FOOD_PER_SIZE) {
    player.food = 0; player.size++;
    Snd.play('grow');
    floatText('Größer!', new THREE.Vector3(player.x, player.y + player.scale * 2.6, player.z), 'g');
    burst(new THREE.Vector3(player.x, player.y + player.scale, player.z), 24, 0x6fdc5a, { speed: 6, up: 6, size: 0.6 });
    if (player.size >= LV.goal) { setTimeout(levelComplete, 700); }
  } else floatText('Mampf!', pos, 'y');
  updateHud();
}
function hurt(src, type) {
  if (player.invuln > 0 || game.mode !== 'play') return;
  const floor = type === 'dino' ? 1 : LV.start;
  player.invuln = 2.5;
  const dx = player.x - src.x, dz = player.z - src.z, d = Math.max(0.01, Math.hypot(dx, dz));
  player.kbx = dx / d * 14; player.kbz = dz / d * 14;
  src.rest = type === 'cobra' ? 3 : 6; src.chasing = false;
  if (src.model.userData.parts && src.model.userData.parts.jaw) src.model.userData.parts.bite = 1;
  shake = 0.5;
  const pos = new THREE.Vector3(player.x, player.y + player.scale * 2.2, player.z);
  if (player.size > floor) {
    player.size--; player.food = 0;
    Snd.play('ouch'); setTimeout(() => Snd.play('shrink'), 150);
    floatText('Aua! Kleiner!', pos, 'r');
    $('#growth').classList.remove('hurt'); void $('#growth').offsetWidth; $('#growth').classList.add('hurt');
  } else { Snd.play('ouch'); floatText('Aua!', pos, 'r'); }
  burst(pos, 8, 0xff8a7a, { speed: 3, up: 3, size: 0.4 });
  updateHud();
}
let lastAlert = 0;
function dangerAlert() {
  if (player.species !== 'lang' || game.mode !== 'play') return;
  if (performance.now() - lastAlert < 1500) return;
  lastAlert = performance.now(); Snd.play('ping');
  const v = $('#vignette'); v.classList.add('on'); setTimeout(() => v.classList.remove('on'), 350);
}

/* ------------------------------------------------------------------ */
/* Superkräfte                                                         */
/* ------------------------------------------------------------------ */
function doAction() {
  if (game.mode !== 'play' || player.cd > 0) return;
  if (player.species === 'steg') {
    // Stachel-Wirbel + Rennspur (Maias Wahl). Turbo ist sowieso immer an.
    player.cd = ACTION_CD.steg; player.wirbel = 0.8; player.trail = 5; Snd.play('rattle');
    floatText('Wirbel!', new THREE.Vector3(player.x, player.y + player.scale * 2, player.z), 'b');
    const R = 4 + 2.2 * player.scale; let n = 0;
    for (const c of creatures) {
      if (!isThreat(c)) continue;
      const d = Math.hypot(c.x - player.x, c.z - player.z); if (d > R + c.rad) continue;
      c.scared = 5; c.rest = Math.max(c.rest, 6); c.chasing = false; c.strike = 0; n++;
      floatText('Huch!', new THREE.Vector3(c.x, c.y + (c.kind === 'dino' ? 2.2 * c.scale : 2), c.z), 'w');
    }
    burst(new THREE.Vector3(player.x, player.y + player.scale, player.z), 16, 0xe8862a, { speed: 5, up: 3, size: 0.45 });
    if (n) shake = 0.25;
    return;
  }
  if (player.species === 'anky') {
    player.cd = 1.1; player.spin = 0.5; player.clubAt = 0.2; Snd.play('whoosh');
  } else {
    player.cd = 7; player.look = 3.5; Snd.play('look');
    const n = creatures.filter(c => isThreat(c) && Math.hypot(c.x - player.x, c.z - player.z) < 60).length;
    tip(n ? (n === 1 ? 'Da ist 1 Räuber in der Nähe!' : 'Da sind ' + n + ' Räuber in der Nähe!') : 'Alles ruhig, keine Räuber in der Nähe.', 3);
  }
}
function clubHit() {
  const R = 1.6 + 1.7 * player.scale; let hits = 0;
  for (const c of creatures) {
    const dx = c.x - player.x, dz = c.z - player.z, d = Math.hypot(dx, dz);
    if (d > R + c.rad) continue;
    hits++;
    setStun(c, isThreat(c) ? 4 : 2.5); c.rest = 8; c.chasing = false; c.strike = 0;
    const k = 12 / Math.max(1, c.scale / player.scale) / Math.max(d, 0.5);
    c.kbx = dx * k; c.kbz = dz * k;
    burst(new THREE.Vector3(c.x, c.y + c.scale, c.z), 8, 0xffe066, { speed: 3, up: 3, size: 0.4 });
  }
  if (hits) { Snd.play('bonk'); shake = 0.35; floatText('Bong!', new THREE.Vector3(player.x, player.y + player.scale * 2, player.z), 'w'); }
}

/* ------------------------------------------------------------------ */
/* Eingabe: Tastatur, Touch, Gamepad                                   */
/* ------------------------------------------------------------------ */
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (game.mode === 'play' && (e.code === 'Space' || e.code === 'KeyE') && !e.repeat) doAction();
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (game.mode === 'play') pause(); else if (game.mode === 'pause') resume(); }
  if (game.mode === 'intro' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) skipIntro();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (game.mode === 'play') pause(); });

const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
const joyZone = $('#joyZone'), joyBase = $('#joyBase'), joyKnob = $('#joyKnob');
function showTouch() { joyZone.hidden = false; $('#actKey').hidden = true; }
if (isTouch) showTouch();
addEventListener('touchstart', showTouch, { once: true, passive: true });
joyZone.addEventListener('pointerdown', e => {
  if (joy.id !== null) return;
  joy.id = e.pointerId; joyZone.setPointerCapture(e.pointerId);
  const r = joyZone.getBoundingClientRect();
  joy.cx = e.clientX; joy.cy = e.clientY;
  joyBase.style.left = (e.clientX - r.left) + 'px'; joyBase.style.top = (e.clientY - r.top) + 'px'; joyBase.style.opacity = 1;
  e.preventDefault();
});
joyZone.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const R = 55, d = Math.hypot(dx, dy);
  if (d > R) { dx *= R / d; dy *= R / d; }
  joy.x = dx / R; joy.y = -dy / R;
  joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
});
const joyEnd = e => {
  if (e.pointerId !== joy.id) return;
  joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; joyBase.style.opacity = '';
  joyBase.style.left = ''; joyBase.style.top = '';
};
joyZone.addEventListener('pointerup', joyEnd); joyZone.addEventListener('pointercancel', joyEnd);
$('#btnAction').addEventListener('pointerdown', e => { e.preventDefault(); doAction(); });

// PlayStation- und andere Controller
const gp = { x: 0, y: 0, prev: [], connected: false };
addEventListener('gamepadconnected', () => { gp.connected = true; });
function pollGamepad() {
  let pads = [];
  try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return; }
  const p = pads && Array.from(pads).find(x => x && x.connected);
  if (!p) { gp.x = gp.y = 0; return; }
  const dz = v => Math.abs(v) < 0.2 ? 0 : v;
  const b = i => !!(p.buttons[i] && p.buttons[i].pressed);
  gp.x = dz(p.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
  gp.y = -dz(p.axes[1] || 0) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
  const pressed = i => b(i) && !gp.prev[i];
  if (game.mode === 'play') {
    if (pressed(0) || pressed(1) || pressed(2) || pressed(3)) doAction();
    if (pressed(9)) pause();
  } else if (game.mode === 'intro') {
    if (pressed(0) || pressed(9)) skipIntro();
  } else {
    const navX = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0) + (gp.x > 0.6 && !gp.sx ? 1 : 0) - (gp.x < -0.6 && !gp.sx ? 1 : 0);
    const navY = (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0) + (gp.y < -0.6 && !gp.sy ? 1 : 0) - (gp.y > 0.6 && !gp.sy ? 1 : 0);
    if (navX || navY) menuNav(navX + navY);
    if (pressed(0)) menuPress();
    if (pressed(9) && game.mode === 'pause') resume();
    if (pressed(1) && game.mode === 'pause') resume();
  }
  gp.sx = Math.abs(gp.x) > 0.6; gp.sy = Math.abs(gp.y) > 0.6;
  gp.prev = p.buttons.map(x => x.pressed);
}
let menuIdx = 0;
function menuItems() {
  const ov = document.querySelector('.ov:not([hidden])'); if (!ov) return [];
  return Array.from(ov.querySelectorAll('button:not([disabled])')).filter(b => b.offsetParent !== null);
}
function menuNav(d) {
  const items = menuItems(); if (!items.length) return;
  menuIdx = (menuIdx + d + items.length) % items.length;
  items.forEach((b, i) => b.classList.toggle('gp', i === menuIdx)); items[menuIdx].focus({ preventScroll: true });
  if (game.mode === 'select') hoverSpecies(items[menuIdx].dataset.sp);
}
function menuPress() {
  const items = menuItems(); if (!items.length) return;
  const b = items.find(x => x.classList.contains('gp')) || items[0]; b.click();
}
function input() {
  let x = gp.x + joy.x, y = gp.y + joy.y;
  if (keys.ArrowLeft || keys.KeyA) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) y += 1; if (keys.ArrowDown || keys.KeyS) y -= 1;
  return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
}

/* ------------------------------------------------------------------ */
/* Spielzustand, Bildschirme                                           */
/* ------------------------------------------------------------------ */
const game = { mode: 'boot', t: 0 };
let shake = 0, camYaw = 0, camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const OVS = ['#ovTitle', '#ovSelect', '#ovIntro', '#ovLevel', '#ovDone', '#ovWin', '#ovPause'];
function show(id) { OVS.forEach(s => $(s).hidden = s !== id); menuIdx = 0; document.querySelectorAll('.gp').forEach(e => e.classList.remove('gp')); }
function fade(fn) { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { fn(); f.classList.remove('on'); }, 480); }
function startAudio() { Snd.init(); }

function toTitle() {
  if (window.__dinoUpdate) { location.reload(); return; }
  game.mode = 'title'; $('#hud').hidden = true;
  buildWorld(0); clearCreatures();
  if (player.model) player.model.visible = false;
  for (let i = 0; i < 7; i++) { const a = rand(0, TAU), r = rand(10, 45); makeCreature('dino', rand(0.5, 4), Math.cos(a) * r, Math.sin(a) * r); }
  show('#ovTitle'); Snd.setTheme('title'); Snd.setAmbient('wald');
  const unlocked = Save.get().unlocked || 0;
  $('#levelPick').hidden = unlocked < 1;
  $('#levelChips').innerHTML = '';
  LEVELS.forEach((L, i) => {
    const b = document.createElement('button'); b.className = 'lvchip'; b.textContent = (i + 1) + ' · ' + L.short; b.disabled = i > unlocked;
    b.onclick = () => { startAudio(); Snd.play('click'); game.startLevel = i; toSelect(); };
    $('#levelChips').appendChild(b);
  });
}
let selModels = {}, selHover = null;
function toSelect() {
  fade(() => {
    game.mode = 'select'; clearCreatures(); buildWorld(game.startLevel || 0);
    Object.values(selModels).forEach(m => scene.remove(m));
    selModels = { lang: buildLanghals(), anky: buildAnky(), steg: buildStego() };
    [['lang', -2.3, 0.35], ['anky', 0, 0], ['steg', 2.3, -0.35]].forEach(([k, x, ry]) => {
      const md = selModels[k]; md.position.set(x, groundH(x, 0), 0); md.rotation.y = ry; md.scale.setScalar(1.9); scene.add(md);
    });
    show('#ovSelect'); Snd.setTheme('title');
  });
}
function hoverSpecies(sp) { selHover = sp; document.querySelectorAll('#ovSelect .card').forEach(c => c.classList.toggle('gp', c.dataset.sp === sp)); }
function chooseSpecies(sp) {
  startAudio(); Snd.play('grow');
  setPlayerSpecies(sp);
  fade(() => {
    Object.values(selModels).forEach(m => scene.remove(m)); selModels = {};
    const lvl = game.startLevel || 0;
    if (lvl === 0) startIntro(); else showLevelCard(lvl);
  });
}

/* --- Intro: Ei, Ei bricht, Baby kann noch nicht laufen, Dino kann laufen --- */
const intro = { t: 0, group: null, eggTop: null, eggBot: null, baby: null, rays: null, stage: -1, topVel: null };
function eggProfile(fromY, toY) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24 * Math.PI, y = -0.75 * Math.cos(t), r = 0.55 * Math.sin(t) * (1 - 0.12 * -Math.cos(t));
    if (y >= fromY - 0.001 && y <= toY + 0.001) pts.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  return pts;
}
function startIntro() {
  game.mode = 'intro'; buildWorld(0); clearCreatures(); show('#ovIntro');
  Snd.setTheme('title');
  const g = new THREE.Group(); const h = groundH(0, 0); g.position.set(0, h, 0); scene.add(g); intro.group = g;
  // Nest
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.25, 8, 20), M(0x7a5530, { roughness: 1 })); nest.rotation.x = -Math.PI / 2; nest.position.y = 0.12; nest.receiveShadow = true; g.add(nest);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.add(mesh(GEO.cyl, M(0x8a6238), [Math.cos(a) * 0.78, 0.2 + rand(0, 0.12), Math.sin(a) * 0.78], [0.025, rand(0.6, 0.9), 0.025], [rand(-0.5, 0.5) + Math.PI / 2, a, rand(-0.4, 0.4)])); }
  // Ei (türkis mit dunkelblauen Punkten wie auf der Zeichnung)
  const eggTex = canvasTex('egg', 256, 256, (c, w, hh) => {
    c.fillStyle = '#3cbfb4'; c.fillRect(0, 0, w, hh); c.fillStyle = '#1f3f9a';
    for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(rand(0, w), rand(30, hh - 30), rand(9, 20), 0, TAU); c.fill(); }
    grain(c, w, hh, 10);
  });
  const eggM = M(0xffffff, { map: eggTex, roughness: 0.45, side: THREE.DoubleSide });
  const egg = new THREE.Group(); egg.position.y = 0.78; g.add(egg); intro.egg = egg;
  intro.eggBot = new THREE.Mesh(new THREE.LatheGeometry(eggProfile(-0.75, 0.12), 28), eggM);
  intro.eggTop = new THREE.Mesh(new THREE.LatheGeometry(eggProfile(0.12, 0.75), 28), eggM);
  intro.eggBot.castShadow = intro.eggTop.castShadow = true;
  egg.add(intro.eggBot, intro.eggTop);
  const rimR = 0.55 * Math.sin(Math.acos(-0.12 / 0.75)) * 0.98;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; intro.eggBot.add(mesh(GEO.cone, eggM, [Math.cos(a) * rimR, 0.2, Math.sin(a) * rimR], [0.09, 0.18, 0.03], [0, -a + Math.PI / 2, 0])); }
  // Baby
  intro.baby = makePlayerModel(player.species); intro.babyS = sizeScale(1) * 0.85;
  intro.baby.scale.setScalar(intro.babyS); intro.baby.visible = false; g.add(intro.baby);
  intro.rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTex, transparent: true, depthWrite: false, opacity: 0 }));
  intro.rays.scale.setScalar(3.2); g.add(intro.rays);
  intro.t = 0; intro.stage = -1; intro.topVel = new THREE.Vector3(0.8, 3.5, 0.6);
  if (player.model) player.model.visible = false;
}
function introText(s) { const el = $('#introText'); el.textContent = s; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function updateIntro(dt) {
  const I = intro; I.t += dt; const t = I.t;
  const g = I.group, baby = I.baby;
  const stage = t < 2.8 ? 0 : t < 5 ? 1 : t < 8.4 ? 2 : t < 12 ? 3 : 4;
  if (stage !== I.stage) {
    I.stage = stage;
    if (stage === 0) introText('Ooh!');
    if (stage === 1) {
      introText('Wow!'); Snd.play('bigcrack');
      burst(new THREE.Vector3(0, g.position.y + 1.2, 0), 18, 0xffe066, { speed: 3, up: 3, size: 0.25 });
      baby.visible = true;
      baby.position.set(0, 0, 0); baby.rotation.set(0, 0.4, 0); baby.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(baby);
      I.peekY = (g.position.y + 0.78 + 0.12 + 0.3) - box.max.y; baby.position.y = I.peekY;
    }
    if (stage === 2) { introText('Kann noch nicht laufen …'); Snd.play('plop'); }
    if (stage === 3) { introText('Kann laufen!'); Snd.play('fanfare'); burst(new THREE.Vector3(1.4, g.position.y + 0.6, 0.6), 30, 0xf2c230, { speed: 5, up: 5, size: 0.35 }); }
    if (stage === 4) { endIntro(); return; }
  }
  // Kamera kreist langsam um das Nest
  const ca = 0.25 + t * 0.06, cr = stage >= 3 ? 5.5 : stage === 2 ? 4.2 : 3.4;
  camPos.lerp(new THREE.Vector3(Math.sin(ca) * cr, g.position.y + (stage >= 3 ? 2.4 : 1.7), Math.cos(ca) * cr), stage === 0 && t < 0.1 ? 1 : dt * 2.5);
  camLook.lerp(new THREE.Vector3(stage >= 2 ? 0.7 : 0, g.position.y + 0.7, stage >= 2 ? 0.4 : 0), stage === 0 && t < 0.1 ? 1 : dt * 3);
  if (stage === 0) {
    const k = clamp(t / 2.5, 0, 1);
    I.egg.rotation.z = Math.sin(t * 18) * 0.14 * k; I.egg.rotation.x = Math.cos(t * 13) * 0.06 * k;
    if (Math.floor(t * 3) !== Math.floor((t - dt) * 3) && t > 0.5) Snd.play('crack');
  } else {
    I.egg.rotation.z *= 0.9; I.egg.rotation.x *= 0.9;
    // Eischale fliegt weg
    if (I.eggTop.visible) {
      I.topVel.y -= 9 * dt; I.eggTop.position.addScaledVector(I.topVel, dt); I.eggTop.rotation.z -= dt * 4; I.eggTop.rotation.x += dt * 2;
      if (I.eggTop.position.y < -0.6) { I.eggTop.position.y = -0.6; I.topVel.set(0, 0, 0); }
    }
  }
  if (stage === 1) {
    baby.position.y = I.peekY + Math.sin(t * 3) * 0.04;
    baby.rotation.y = 0.4 + Math.sin(t * 1.5) * 0.5;
  }
  if (stage === 2) {
    // herausklettern, dann wackeln und umfallen
    const k = clamp((t - 5) / 0.8, 0, 1);
    baby.position.set(lerp(0, 1.3, k), lerp(I.peekY, 0.02, k) + Math.sin(k * Math.PI) * 0.6, lerp(0, 0.6, k));
    baby.rotation.y = lerp(0.4, 0.9, k);
    if (t > 5.8) {
      const u = t - 5.8;
      const fall = (u > 0.6 && u < 1.4) || (u > 2.0 && u < 2.6) ? 1 : 0;
      baby.rotation.z = lerp(baby.rotation.z, fall ? 1.35 : Math.sin(u * 7) * 0.22, dt * (fall ? 10 : 6));
      if ((u > 0.6 && u - dt <= 0.6) || (u > 2.0 && u - dt <= 2.0)) Snd.play('plop');
      animateModel(baby, dt, fall ? 0.9 : 0.35, t);
    }
  }
  if (stage === 3) {
    baby.rotation.z *= 0.85;
    const u = t - 8.4;
    const s = lerp(I.babyS, sizeScale(1), clamp(u / 1, 0, 1)); baby.scale.setScalar(s);
    I.rays.material.opacity = clamp(u * 2, 0, 1) * clamp((3 - u), 0, 1);
    I.rays.position.set(baby.position.x, 0.8, baby.position.z);
    I.rays.material.rotation = u * 0.8;
    if (u > 1.0) {
      const a = (u - 1.0) * 1.6 + 0.4; const r = 1.9;
      baby.position.set(Math.cos(a) * r, groundH(Math.cos(a) * r, Math.sin(a) * r) - g.position.y, Math.sin(a) * r);
      baby.rotation.y = -a; animateModel(baby, dt, 1, t);
      if (Math.random() < dt * 10) burst(new THREE.Vector3(baby.position.x, g.position.y + 0.1, baby.position.z), 1, 0xd8c8a0, { puff: true, speed: 0.5, up: 1, size: 0.6, g: 0, life: 0.7 });
    } else animateModel(baby, dt, 0, t);
  }
}
function skipIntro() { if (game.mode === 'intro') endIntro(); }
function endIntro() {
  if (game.mode !== 'intro') return;
  game.mode = 'introEnd';
  fade(() => {
    if (intro.group) { scene.remove(intro.group); intro.group.traverse(n => { if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose(); }); intro.group = null; }
    showLevelCard(0);
  });
}

/* --- Level --- */
const FOE_INFO = { dino: ['🦖', 'Große Dinos'] }; for (const [k, F] of Object.entries(FOES)) FOE_INFO[k] = [F.emoji, F.name];
function showLevelCard(i) {
  game.mode = 'levelcard'; buildWorld(i); clearCreatures();
  player.size = LV.start; player.food = 0; player.x = 0; player.z = 0; player.heading = 0; player.vel = 0; player.scale = sizeScale(player.size);
  player.kbx = player.kbz = 0; player.invuln = 0; player.cd = 0; player.look = 0; player.spin = 0; player.turbo = 0; player.wirbel = 0; player.trail = 0; dustTrail = []; camera.fov = 55; camera.updateProjectionMatrix();
  if (player.model) { player.model.visible = true; placePlayer(); }
  camYaw = 0; snapCamera();
  $('#lvNo').textContent = 'Level ' + (i + 1) + ' von ' + LEVELS.length;
  $('#lvName').textContent = LV.name; $('#lvGoal').textContent = LV.goal;
  const foes = ['dino', ...Object.keys(LV.foes).filter(k => LV.foes[k] > 0)];
  $('#lvFoes').innerHTML = foes.map(f => `<span class="foe"><span>${FOE_INFO[f][0]}</span>${FOE_INFO[f][1]}</span>`).join('');
  $('#lvPower').innerHTML = '<b>Deine Superkraft:</b> ' + {
    lang: 'Rote Pfeile am Rand zeigen dir, woher Räuber kommen. Mit dem Knopf schaust du von ganz oben.',
    anky: 'Drück den Knopf und hau Räuber mit deiner Keule weg!',
    steg: 'Du läufst immer mit Turbo. Mit dem Knopf schüttelst du deine Stacheln, dann erschrecken Räuber und laufen weg. Hinter dir bleibt eine Staubwolke, in der dich niemand sieht.' }[player.species];
  show('#ovLevel'); Snd.setTheme(LV.id); Snd.setAmbient(LV.id);
}
function startLevel() {
  startAudio(); Snd.play('click');
  populate(); game.mode = 'play'; show(null); $('#hud').hidden = false;
  updateHud();
  tip({ lang: 'Fang die Dinos mit grünem Ring! Pfeile zeigen dir Gefahr.', anky: 'Fang die Dinos mit grünem Ring! Haust du mit der Keule, werden alle schwindelig.', steg: 'Fang die Dinos mit grünem Ring! Der Wirbel-Knopf erschreckt Räuber.' }[player.species], 5);
}
function levelComplete() {
  if (game.mode !== 'play') return;
  game.mode = 'done'; $('#hud').hidden = true;
  const unlocked = Save.get().unlocked || 0; Save.set({ unlocked: Math.max(unlocked, Math.min(LVI + 1, LEVELS.length - 1)) });
  burst(new THREE.Vector3(player.x, player.y + player.scale * 2, player.z), 40, 0xf2c230, { speed: 7, up: 8, size: 0.7, life: 1.6 });
  if (LVI === LEVELS.length - 1) {
    Snd.play('win'); show('#ovWin');
    creatures.forEach(c => { if (c.kind === 'dino') { c.rest = 99; } });
    game.mode = 'win';
  } else {
    Snd.play('fanfare');
    $('#doneTitle').textContent = 'Super, du bist jetzt Größe ' + player.size + '!';
    $('#doneText').textContent = LV.next;
    show('#ovDone');
  }
}
function pause() { if (game.mode !== 'play') return; game.mode = 'pause'; show('#ovPause'); $('#btnSnd2').textContent = Snd.on ? 'Ton aus' : 'Ton an'; }
function resume() { if (game.mode !== 'pause') return; game.mode = 'play'; show(null); }

function updateHud() {
  $('#hudLvlNo').textContent = 'Level ' + (LVI + 1); $('#hudLvlName').textContent = LV.name;
  $('#hudSize').textContent = player.size; $('#hudGoal').textContent = LV.goal;
  const f = clamp((player.size - LV.start + player.food / FOOD_PER_SIZE) / (LV.goal - LV.start), 0, 1);
  $('#hudBar').style.width = (f * 100) + '%';
}
function setSoundIcon() {
  $('#sndPath').setAttribute('d', Snd.on
    ? 'M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z'
    : 'M4 9v6h4l5 4V5L8 9H4zm11.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z');
}

/* --- Spieler bewegen, Kamera --- */
function placePlayer() {
  player.y = groundH(player.x, player.z);
  player.model.position.set(player.x, player.y, player.z);
  player.model.rotation.y = player.heading;
  player.model.scale.setScalar(player.scale);
}
function camTarget(out, look) {
  const s = player.scale, lk = player.look > 0 ? 1 : 0;
  const dist = 5 + 3.1 * s + lk * 8, hgt = 2.8 + 2.1 * s + lk * (12 + 3 * s);
  out.set(player.x - Math.sin(camYaw) * dist, player.y + hgt, player.z - Math.cos(camYaw) * dist);
  const gh = groundH(out.x, out.z) + 1.2; if (out.y < gh) out.y = gh;
  look.set(player.x, player.y + 1.2 * s, player.z);
}
const _ct = new THREE.Vector3(), _cl = new THREE.Vector3();
function snapCamera() { camTarget(camPos, camLook); }
function updatePlayer(dt) {
  const inp = input();
  player.heading -= inp.x * 2.6 * dt * (inp.y < -0.1 ? -1 : 1);
  const fwd = inp.y;
  const target = fwd > 0 ? fwd * myTopSpeed() : fwd * pSpeed() * 0.5;
  player.vel = lerp(player.vel, target, clamp(dt * 8, 0, 1));
  player.x += (Math.sin(player.heading) * player.vel + player.kbx) * dt;
  player.z += (Math.cos(player.heading) * player.vel + player.kbz) * dt;
  player.kbx *= Math.pow(0.03, dt); player.kbz *= Math.pow(0.03, dt);
  pushOut(player, pRadius() * 0.8, player.scale > 2.5 ? player.scale * 0.25 : 0);
  // Lava
  player.hotCd -= dt;
  for (const h of hazards) {
    const dx = player.x - h.x, dz = player.z - h.z, d = Math.hypot(dx, dz);
    if (d < h.r + pRadius() * 0.3) {
      player.x = h.x + dx / d * (h.r + pRadius() * 0.3); player.z = h.z + dz / d * (h.r + pRadius() * 0.3);
      player.kbx = dx / d * 10; player.kbz = dz / d * 10;
      if (player.hotCd <= 0) { player.hotCd = 1; Snd.play('hot'); floatText('Heiß!', new THREE.Vector3(player.x, player.y + player.scale * 2, player.z), 'r'); burst(new THREE.Vector3(player.x, player.y + 0.3, player.z), 10, 0xff7a1a, { speed: 3, up: 4, size: 0.4 }); }
    }
  }
  player.scale = lerp(player.scale, sizeScale(player.size), clamp(dt * 3, 0, 1));
  player.invuln -= dt; player.cd -= dt; player.look -= dt; player.turbo -= dt;
  player.wirbel = (player.wirbel || 0) - dt; player.trail = (player.trail || 0) - dt;
  const PP = player.model.userData.parts;
  if (PP.plates) PP.plates.forEach((pl, i) => { pl.rotation.z = pl.userData.rz + (player.wirbel > 0 ? Math.sin(game.t * 40 + i) * 0.5 * player.wirbel : 0); });
  for (const p of dustTrail) p.t -= dt;
  dustTrail = dustTrail.filter(p => p.t > 0);
  if (player.trail > 0) {
    const last = dustTrail[dustTrail.length - 1];
    if (!last || Math.hypot(last.x - player.x, last.z - player.z) > 1.2) dustTrail.push({ x: player.x, z: player.z, r: 1.5 + player.scale, t: 3 });
    if (Math.random() < dt * 30) burst(new THREE.Vector3(player.x - Math.sin(player.heading) * player.scale * 1.2 + rand(-0.5, 0.5), player.y + 0.4 * player.scale, player.z - Math.cos(player.heading) * player.scale * 1.2 + rand(-0.5, 0.5)), 1, 0xcdbb94, { puff: true, speed: 0.4, up: 0.6, size: 2.2 * player.scale, g: 0, life: 2.5 });
  }
  if (isTurbo() && player.vel > 2 && Math.random() < dt * 25) burst(new THREE.Vector3(player.x - Math.sin(player.heading) * player.scale, player.y + 0.2, player.z - Math.cos(player.heading) * player.scale), 1, 0xd8c8a0, { puff: true, speed: 0.6, up: 1, size: 0.8 * player.scale, g: 0, life: 0.6 });
  const fov = isTurbo() && player.vel > 2 ? 64 : 55; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, clamp(dt * 4, 0, 1)); camera.updateProjectionMatrix(); } player.chomp = Math.max(0, player.chomp - dt);
  placePlayer();
  const P = player.model.userData.parts;
  P.chomp = player.chomp > 0 ? Math.sin(player.chomp / 0.35 * Math.PI) : 0;
  if (player.spin > 0) {
    player.spin -= dt; const k = 1 - Math.max(0, player.spin) / 0.5;
    player.model.rotation.y = player.heading + k * TAU;
    P.tailLock = true; P.tail.rotation.y = Math.sin(k * Math.PI) * 0.8;
    if (player.clubAt > 0) { player.clubAt -= dt; if (player.clubAt <= 0) clubHit(); }
  } else P.tailLock = false;
  animateModel(player.model, dt, clamp(Math.abs(player.vel) / pSpeed(), 0, isTurbo() ? 1.8 : 1.2), game.t);
  player.model.visible = player.invuln > 0 ? Math.floor(player.invuln * 10) % 2 === 0 : true;
  // Kamera
  camYaw += angDiff(camYaw, player.heading) * clamp(dt * 2.5, 0, 1);
  camTarget(_ct, _cl);
  camPos.lerp(_ct, clamp(dt * (isTurbo() ? 9 : 4), 0, 1)); camLook.lerp(_cl, clamp(dt * 6, 0, 1));
  // Aktionsknopf-Abklingzeit
  const max = ACTION_CD[player.species];
  const f = clamp(player.cd / max, 0, 1);
  $('#cdRing').setAttribute('stroke-dashoffset', String(289 * (1 - f)));
  $('#cdRing').style.opacity = f > 0 ? 1 : 0;
  $('#btnAction').classList.toggle('cool', f > 0);
}

/* --- Gefahrenpfeile (Superkraft Langhals) --- */
const arrows = $('#arrows'), actx = arrows.getContext('2d');
function drawArrows() {
  const w = arrows.width, h = arrows.height; actx.clearRect(0, 0, w, h);
  if (game.mode !== 'play' || player.species !== 'lang') return;
  const cx = w / 2, cy = h * 0.55, rx = w * 0.42, ry = h * 0.36;
  const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
  for (const c of creatures) {
    if (!isThreat(c)) continue;
    const dx = c.x - player.x, dz = c.z - player.z, d = Math.hypot(dx, dz);
    if (d > 45) continue;
    const rxv = dx * -fwdZ + dz * fwdX, fv = dx * fwdX + dz * fwdZ;
    const a = Math.atan2(-rxv, fv);
    const px = cx + Math.sin(a) * rx, py = cy - Math.cos(a) * ry;
    const near = clamp(1 - d / 45, 0, 1), size = 16 + near * 22;
    const pulse = c.chasing ? 0.6 + 0.4 * Math.sin(game.t * 10) : 1;
    actx.save(); actx.translate(px, py); actx.rotate(a);
    actx.globalAlpha = (0.35 + near * 0.65) * pulse;
    actx.fillStyle = c.chasing ? '#ff3a2a' : '#ff9a3a'; actx.strokeStyle = 'rgba(0,0,0,.5)'; actx.lineWidth = 3;
    actx.beginPath(); actx.moveTo(0, -size); actx.lineTo(size * 0.75, size * 0.4); actx.lineTo(0, size * 0.05); actx.lineTo(-size * 0.75, size * 0.4); actx.closePath(); actx.stroke(); actx.fill();
    actx.rotate(-a); actx.globalAlpha = 0.35 + near * 0.65;
    actx.font = Math.round(size * 0.9) + 'px system-ui'; actx.textAlign = 'center'; actx.textBaseline = 'middle';
    actx.fillText(FOE_INFO[c.kind][0], -Math.sin(a) * size * 1.4, Math.cos(a) * size * 1.4);
    actx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Hauptschleife                                                       */
/* ------------------------------------------------------------------ */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  arrows.width = w; arrows.height = h;
}
addEventListener('resize', resize); resize();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  game.t += dt;
  pollGamepad();
  Snd.tickAmbient(dt);
  const m = game.mode;
  if (m === 'play') {
    updatePlayer(dt); updateCreatures(dt, game.t, true); manageCreatures(dt);
  } else if (m === 'pause' || m === 'boot') {
    // eingefroren
  } else {
    updateCreatures(dt, game.t, false);
    if (m === 'title') {
      const a = game.t * 0.05; camPos.set(Math.sin(a) * 30, groundH(0, 0) + 24, Math.cos(a) * 30); camLook.set(0, groundH(0, 0) + 2, 0);
    } else if (m === 'select') {
      const port = camera.aspect < 1; const h0 = groundH(0, 0);
      camPos.lerp(new THREE.Vector3(0, h0 + (port ? 3.4 : 2.1), port ? 11.5 : 6.6), 0.1); camLook.set(0, h0 + (port ? 2.6 : 1.2), 0);
      for (const sp of ['lang', 'anky', 'steg']) {
        const md = selModels[sp]; if (!md) continue;
        const hov = selHover === sp;
        md.position.y = groundH(md.position.x, 0) + (hov ? Math.abs(Math.sin(game.t * 6)) * 0.3 : 0);
        animateModel(md, dt, hov ? 0.4 : 0, game.t);
      }
    } else if (m === 'intro') updateIntro(dt);
    else if (m === 'done' || m === 'win' || m === 'levelcard') {
      if (player.model && player.model.visible) {
        animateModel(player.model, dt, 0, game.t);
        player.scale = lerp(player.scale, sizeScale(player.size), clamp(dt * 3, 0, 1)); player.model.scale.setScalar(player.scale);
        const a = game.t * 0.3, s = player.scale; camLook.set(player.x, player.y + s, player.z);
        camPos.lerp(new THREE.Vector3(player.x + Math.sin(a) * (5 + 3 * s), player.y + 2 + 1.4 * s, player.z + Math.cos(a) * (5 + 3 * s)), clamp(dt * 2, 0, 1));
        if (m === 'win' && Math.random() < dt * 4) burst(new THREE.Vector3(player.x + rand(-4, 4) * s, player.y + rand(2, 5) * s, player.z + rand(-4, 4) * s), 14, pick([0xf2c230, 0x3cbfb4, 0xe85a8a, 0x6fdc5a]), { speed: 4, up: 2, size: 0.5, life: 1.4, g: 2 });
      }
    }
  }
  updateFx(dt);
  if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) $('#tip').classList.add('off'); }
  // Lava glüht, Rauch steigt
  if (waterMesh) waterMesh.position.y = -1.6 + Math.sin(game.t * 0.8) * 0.12;
  for (const lm of lavaMats) lm.emissiveIntensity = 0.8 + Math.sin(game.t * 2) * 0.25;
  for (const s of smokes) { s.userData.t = (s.userData.t + dt * 0.04) % 1; const k = s.userData.t; s.position.set(-50 + Math.sin(k * 7) * 4 + k * 25, 75 + k * 70, -175 + k * 10); s.scale.setScalar(10 + k * 40); s.material.opacity = 0.55 * (1 - k); }
  updateParticles(dt, camPos.x, camPos.z, game.t);
  // Kamera anwenden
  camera.position.copy(camPos);
  if (shake > 0) { shake -= dt; const k = shake * (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.1 : 0.6); camera.position.x += rand(-k, k); camera.position.y += rand(-k, k); }
  camera.lookAt(camLook);
  sky.position.copy(camera.position);
  const fx0 = m === 'play' || m === 'done' || m === 'win' || m === 'levelcard' ? player : { x: camLook.x, z: camLook.z };
  sun.position.set(fx0.x + SUN_OFF.x, SUN_OFF.y, fx0.z + SUN_OFF.z); sun.target.position.set(fx0.x, 0, fx0.z);
  const sc = m === 'play' ? Math.max(30, 18 + player.scale * 6) : 30;
  if (sun.shadow.camera.right !== sc) { Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); sun.shadow.camera.updateProjectionMatrix(); }
  renderer.render(scene, camera);
  drawArrows();
}

/* --- Knöpfe --- */
$('#btnPlay').onclick = () => { startAudio(); Snd.play('click'); game.startLevel = 0; toSelect(); };
document.querySelectorAll('#ovSelect [data-sp]').forEach(el => {
  el.addEventListener('pointerenter', () => hoverSpecies(el.dataset.sp));
  el.addEventListener('click', e => { e.stopPropagation(); chooseSpecies(el.dataset.sp); });
});
$('#btnSkip').onclick = skipIntro;
$('#btnGo').onclick = startLevel;
$('#btnNext').onclick = () => { startAudio(); Snd.play('click'); fade(() => showLevelCard(LVI + 1)); };
$('#btnAgain').onclick = () => { Snd.play('click'); game.startLevel = 0; fade(() => showLevelCard(0)); };
$('#btnWinMenu').onclick = () => { Snd.play('click'); fade(toTitle); };
$('#btnPause').onclick = pause;
$('#btnResume').onclick = resume;
$('#btnMenu').onclick = () => { fade(toTitle); };
const toggleSound = () => { startAudio(); Snd.setOn(!Snd.on); setSoundIcon(); $('#btnSnd2').textContent = Snd.on ? 'Ton aus' : 'Ton an'; };
$('#btnSound').onclick = toggleSound; $('#btnSnd2').onclick = toggleSound;
document.addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'play') pause(); });

Snd.on = Save.get().sound !== false; setSoundIcon();
toTitle(); snapCamera();
requestAnimationFrame(frame);

// zum Testen
window.__dinoBusy = () => !['title', 'boot', 'select'].includes(game.mode);
window.__dino = { game, player, creatures, LEVELS, showLevelCard, startLevel, chooseSpecies, eat, hurt, doAction, get LV() { return LV; } };
})();
