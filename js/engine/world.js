// =============================================================================
//  WORLD — terrain, sky, fog, lighting, palisade walls + gate, trees, paths,
//          pond, rocks, bushes, distant hills.
//
//  Ground is flat at y=0 (player eye-height constant; getGroundHeight returns 0).
//  Richness comes from a procedural mottled canvas texture on the plane + a
//  soft darker vignette of grass under the village — NO height change.
//
//  Lighting is physical (r155+ default — no legacy toggles). Shadows use
//  PCFShadowMap (PCFSoft is deprecated r182). ONE shadow-casting sun (warm
//  late-afternoon angle for long dramatic shadows) + hemisphere/ambient fills.
//
//  All repeated vegetation/rocks/bushes/grass-tufts use InstancedMesh (static,
//  no per-frame work). MeshLambertMaterial only.
// =============================================================================

import * as THREE from 'three';
import { PALETTE, VILLAGE } from '../config.js';
import { materials } from '../config.js';
import { addCollider } from './registry.js';

// Seeded PRNG so the village layout is identical every load (no visual jitter
// between reloads, and the manager's screenshots are reproducible).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(scene, opts = {}) {
  const shadowMapSize = opts.shadowMapSize || 2048;
  const MAT = materials();
  const rnd = mulberry32(20260618);
  const HALF = VILLAGE.half;       // 62 — walls span -62..+62
  const WALK = VILLAGE.walkableHalf; // 58 — player clamped inside

  // --- Sky + fog (warm late-afternoon golden-hour medieval haze) -------------
  // Push the base palette toward a richer amber for cinematic depth. The fog
  // matches the background so the village fades seamlessly into warm haze.
  const skyColor = new THREE.Color(PALETTE.sky).lerp(new THREE.Color(0xf0cf8e), 0.34);
  scene.background = skyColor;
  // Slightly denser warm haze gives the village atmosphere and depth.
  scene.fog = new THREE.FogExp2(skyColor.getHex(), 0.0112);

  // --- Lighting --------------------------------------------------------------
  // Sky/ground bounce — warm amber sky over green ground (cheap ambient).
  const hemi = new THREE.HemisphereLight(skyColor.getHex(), PALETTE.grassA, 1.0);
  hemi.position.set(0, 50, 0);
  scene.add(hemi);

  // Soft warm ambient so shadowed sides never go fully black.
  const ambient = new THREE.AmbientLight(0xffd9a8, 0.34);
  scene.add(ambient);

  // THE sun — warm late-afternoon, low angle for long dramatic golden shadows.
  // (This is the single shadow-casting light; returned as `sun`.)
  const sun = new THREE.DirectionalLight(0xffd49a, 3.2);
  sun.position.set(54, 50, 84);   // low golden-hour angle, behind the south hills
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 240;
  const sc = 78;
  sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  // target stays at origin so shadows centre on the village
  sun.target.position.set(0, 0, 0);
  scene.add(sun.target);

  // Cool sky fill from the opposite side — lifts shadow faces, no shadows.
  const fill = new THREE.DirectionalLight(0xc2c8d4, 0.40);
  fill.position.set(-50, 34, -40);
  scene.add(fill);

  // --- Ground: flat plane with a procedural mottled grass+dirt canvas map ----
  const groundTex = makeGroundTexture(rnd);
  const groundMat = new THREE.MeshLambertMaterial({ map: groundTex });
  const groundGeo = new THREE.PlaneGeometry(400, 400, 1, 1);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Soft darker-grass vignette under the village — grounds the settlement and
  // separates "lived-in" ground from wild meadow. Radial gradient on canvas.
  const vignetteTex = makeVignetteTexture(HALF + 16);
  const vignetteMat = new THREE.MeshLambertMaterial({
    map: vignetteTex, transparent: true, depthWrite: false,
  });
  const vignette = new THREE.Mesh(
    new THREE.PlaneGeometry((HALF + 16) * 2, (HALF + 16) * 2),
    vignetteMat,
  );
  vignette.rotation.x = -Math.PI / 2;
  vignette.position.y = 0.02;
  vignette.receiveShadow = true;
  scene.add(vignette);

  // --- Path network: soft rounded dirt paths crossing the plaza --------------
  // A central meeting ring + four arms (N/S/E/W) with gentle width variation,
  // built as a single canvas texture on a plaza-sized plane (cheaper than many
  // mesh strips and gives natural soft edges).
  const pathTex = makePathTexture(HALF, rnd);
  const pathMat = new THREE.MeshLambertMaterial({
    map: pathTex, transparent: true, depthWrite: false,
  });
  const paths = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF * 2, HALF * 2),
    pathMat,
  );
  paths.rotation.x = -Math.PI / 2;
  paths.position.y = 0.04;
  paths.receiveShadow = true;
  scene.add(paths);

  // A small paved meeting circle at the plaza centre (stone, for definition).
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(6, 28),
    MAT.stone,
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.05;
  plaza.receiveShadow = true;
  scene.add(plaza);
  // subtle inner ring of darker stone
  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(5.4, 6.0, 28),
    MAT.stoneDark,
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.055;
  scene.add(plazaRing);

  // --- Distant hills (soft rounded mounds beyond the walls) ------------------
  // Low-segment cones/spheres clustered to read as rolling countryside.
  buildHills(scene, MAT, rnd);

  // --- A pond outside the south wall, off the gate corridor ------------------
  buildPond(scene, MAT);

  // --- Palisade wall (logs) with gates at N and S ----------------------------
  buildWalls(scene, MAT);

  // --- Vegetation: 3 tree types + bushes + grass tufts (all instanced) -------
  buildTrees(scene, MAT, rnd);
  buildBushes(scene, MAT, rnd);
  buildGrassTufts(scene, MAT, rnd);
  buildRocks(scene, MAT, rnd);

  // --- Keep beacon: the SIGNATURE detail. A soft gold glow hovering above the
  //     Master Builder's Keep (the tallest building, dead-center of the village
  //     story). It is the gravitational anchor visible from anywhere — the
  //     "come find me, I am Mehmet" light. One sprite, no light, no per-frame
  //     alloc; safe in software WebGL. Pulsing handled via material.opacity in
  //     the returned update so the loop can tick it.
  const beacon = buildKeepBeacon();
  scene.add(beacon.group);

  // ground height is flat — player locked to eyeHeight over y=0
  const getGroundHeight = () => 0;
  return { getGroundHeight, sun, beacon };
}

// A glowing gold orb + soft halo above the Keep. Cheap (2 sprites), no light,
// fog=false so it stays visible through the golden-hour haze. The returned
// { group, update } lets the loop pulse it gently.
function buildKeepBeacon() {
  const group = new THREE.Group();
  group.name = 'keep-beacon';

  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,244,200,1.0)');
  g.addColorStop(0.3, 'rgba(248,214,140,0.85)');
  g.addColorStop(0.7, 'rgba(232,184,75,0.25)');
  g.addColorStop(1.0, 'rgba(232,184,75,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;

  // Keep sits at [0,-34]; its finial spire tops near y≈13.8. Hover the beacon
  // a touch above the ridge so it crowns the silhouette.
  const BEACON_X = 0, BEACON_Y = 15.5, BEACON_Z = -34;

  const coreMat = new THREE.SpriteMaterial({
    map: tex, transparent: true, opacity: 0.9,
    depthWrite: false, depthTest: false, fog: false,
    blending: THREE.AdditiveBlending,
  });
  const core = new THREE.Sprite(coreMat);
  core.scale.set(3.2, 3.2, 1);
  core.position.set(BEACON_X, BEACON_Y, BEACON_Z);
  core.renderOrder = 999;   // draw atop the scene (it is an always-on guide light)
  group.add(core);

  const haloMat = new THREE.SpriteMaterial({
    map: tex, transparent: true, opacity: 0.32,
    depthWrite: false, depthTest: false, fog: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(9, 9, 1);
  halo.position.set(BEACON_X, BEACON_Y, BEACON_Z);
  halo.renderOrder = 998;
  group.add(halo);

  let phase = 0;
  function update(dt) {
    if (!dt) return;
    phase += dt;
    const p = 1 + Math.sin(phase * 1.3) * 0.10;       // gentle breathing scale
    core.scale.set(3.2 * p, 3.2 * p, 1);
    coreMat.opacity = 0.82 + Math.sin(phase * 1.3) * 0.12;
    halo.scale.set(9 * (1 + Math.sin(phase * 0.9) * 0.06), 9 * (1 + Math.sin(phase * 0.9) * 0.06), 1);
    haloMat.opacity = 0.26 + Math.sin(phase * 1.3 + 0.6) * 0.08;
  }

  return { group, update };
}

// =============================================================================
//  Procedural canvas textures
// =============================================================================

// Mottled grass + occasional dirt patches, tileable, applied to the big ground.
function makeGroundTexture(rnd) {
  const SIZE = 512;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d');

  const base = new THREE.Color(PALETTE.grassA);
  const b2 = new THREE.Color(PALETTE.grassB);
  const dirt = new THREE.Color(PALETTE.dirt);

  // base wash: vertical blend between two grass tones for subtle large variation
  const grad = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  grad.addColorStop(0, css(base));
  grad.addColorStop(1, css(b2));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // fine grass speckle (thousands of tiny short strokes)
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * SIZE, y = rnd() * SIZE;
    const t = rnd();
    const col = t < 0.5 ? base : b2;
    const shade = 0.82 + rnd() * 0.36;
    ctx.strokeStyle = css(col.clone().multiplyScalar(shade));
    ctx.lineWidth = 0.8 + rnd() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 2.5, y - 1.5 - rnd() * 2.5);
    ctx.stroke();
  }

  // soft dirt patches (muddy / worn ground)
  for (let i = 0; i < 22; i++) {
    const x = rnd() * SIZE, y = rnd() * SIZE;
    const r = 10 + rnd() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const d = css(dirt.clone().lerp(base, 0.25 + rnd() * 0.3));
    g.addColorStop(0, d.replace('rgb', 'rgba').replace(')', ',0.85)'));
    g.addColorStop(1, d.replace('rgb', 'rgba').replace(')', ',0)'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // a few darker damp spots
  for (let i = 0; i < 8; i++) {
    const x = rnd() * SIZE, y = rnd() * SIZE;
    const r = 6 + rnd() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(40,30,18,0.5)');
    g.addColorStop(1, 'rgba(40,30,18,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 20);          // tile across the 400x400 plane
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// Soft radial darkening of grass centred on the village — grounds the buildings.
function makeVignetteTexture(radius) {
  const SIZE = 256;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);
  const g = ctx.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.12, SIZE / 2, SIZE / 2, SIZE / 2);
  // darker, slightly warmer-grass centre fading out to transparent
  g.addColorStop(0, 'rgba(35,48,20,0.55)');
  g.addColorStop(0.6, 'rgba(40,54,24,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Soft dirt paths: a central ring + four arms with gentle width variation,
// drawn with soft brushed edges so they read as worn ground, not paint.
function makePathTexture(half, rnd) {
  const SIZE = 512;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);

  const cx = SIZE / 2, cy = SIZE / 2;
  // world half = `half` maps to SIZE/2 px
  const px = (worldUnits) => (worldUnits / half) * (SIZE / 2);

  const pathCol = new THREE.Color(PALETTE.path);
  const dirtCol = new THREE.Color(PALETTE.dirt);

  // brush a soft band along a line with variable half-width (px)
  const brushBand = (x1, y1, x2, y2, hwPx) => {
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      // gentle width wobble along the path
      const w = hwPx * (0.82 + Math.sin(t * Math.PI * 3 + 1.7) * 0.12 + (rnd() - 0.5) * 0.08);
      const g = ctx.createRadialGradient(x, y, 0, x, y, w);
      const base = css(pathCol.clone().lerp(dirtCol, 0.15 + rnd() * 0.2));
      g.addColorStop(0, base.replace('rgb', 'rgba').replace(')', ',0.95)'));
      g.addColorStop(0.7, base.replace('rgb', 'rgba').replace(')', ',0.6)'));
      g.addColorStop(1, base.replace('rgb', 'rgba').replace(')', ',0)'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, w, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const armHW = px(2.6);    // path half-width ~2.6 units
  const ringR = px(7);      // central meeting ring radius
  // four arms from centre to each wall
  brushBand(cx, cy + ringR, cx, SIZE, armHW);          // North
  brushBand(cx, cy - ringR, cx, 0, armHW);             // South
  brushBand(cx + ringR, cy, SIZE, cy, armHW);          // East
  brushBand(cx - ringR, cy, 0, cy, armHW);             // West

  // central meeting ring (a soft dirt circle)
  const rg = ctx.createRadialGradient(cx, cy, ringR * 0.3, cx, cy, ringR);
  const rc = css(pathCol.clone().lerp(dirtCol, 0.1));
  rg.addColorStop(0, rc.replace('rgb', 'rgba').replace(')', ',0.95)'));
  rg.addColorStop(1, rc.replace('rgb', 'rgba').replace(')', ',0)'));
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.fill();

  // scatter tiny pebbles/dark speckle along the paths for texture
  for (let i = 0; i < 900; i++) {
    const onRing = rnd() < 0.18;
    let x, y;
    if (onRing) {
      const a = rnd() * Math.PI * 2;
      x = cx + Math.cos(a) * ringR * rnd();
      y = cy + Math.sin(a) * ringR * rnd();
    } else {
      const arm = Math.floor(rnd() * 4);
      const along = rnd();             // 0..1 centre->wall
      const off = (rnd() - 0.5) * armHW * 1.6;
      if (arm === 0) { x = cx + off; y = cy + along * (SIZE / 2); }
      else if (arm === 1) { x = cx + off; y = cy - along * (SIZE / 2); }
      else if (arm === 2) { x = cx + along * (SIZE / 2); y = cy + off; }
      else { x = cx - along * (SIZE / 2); y = cy + off; }
    }
    ctx.fillStyle = `rgba(60,46,28,${0.15 + rnd() * 0.25})`;
    ctx.fillRect(x, y, 1.2, 1.2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// helper: THREE.Color -> css rgb string
function css(color) {
  return `rgb(${(color.r * 255) | 0},${(color.g * 255) | 0},${(color.b * 255) | 0})`;
}

// =============================================================================
//  Distant hills
// =============================================================================
function buildHills(scene, MAT, rnd) {
  const COUNT = 18;
  const geo = new THREE.ConeGeometry(1, 1, 7); // unit cone, scaled per instance
  const inst = new THREE.InstancedMesh(geo, MAT.leavesDark, COUNT);
  const d = new THREE.Object3D();
  for (let i = 0; i < COUNT; i++) {
    const a = (i / COUNT) * Math.PI * 2 + rnd() * 0.2;
    const r = 96 + rnd() * 22;
    const rad = 16 + rnd() * 12;
    const h = 12 + rnd() * 12;
    d.position.set(Math.cos(a) * r, h / 2 - 2.5, Math.sin(a) * r);
    d.scale.set(rad, h, rad);
    d.rotation.set(0, rnd() * Math.PI, 0);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;       // too far to cast meaningful shadows; cheap
  inst.receiveShadow = false;
  scene.add(inst);
}

// =============================================================================
//  Pond outside the south wall (off the gate corridor)
// =============================================================================
function buildPond(scene, MAT) {
  const HALF = VILLAGE.half;
  // place it south of the village, east of the gate so the corridor stays clear
  const px = 26, pz = HALF + 16;

  // sand/mud rim
  const rim = new THREE.Mesh(
    new THREE.CircleGeometry(12, 32),
    MAT.sand,
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(px, 0.03, pz);
  rim.receiveShadow = true;
  scene.add(rim);

  // water surface (slightly transparent, flat at y≈0.06)
  const waterMat = new THREE.MeshLambertMaterial({
    color: PALETTE.water, transparent: true, opacity: 0.88,
  });
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(10, 32),
    waterMat,
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(px, 0.07, pz);
  water.receiveShadow = true;
  scene.add(water);

  // a few reeds/bushes around the rim
  const reedGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.6, 4);
  const reeds = new THREE.InstancedMesh(reedGeo, MAT.moss, 26);
  const d = new THREE.Object3D();
  const rrnd = mulberry32(99);
  for (let i = 0; i < 26; i++) {
    const a = rrnd() * Math.PI * 2;
    const r = 10.2 + rrnd() * 1.6;
    d.position.set(px + Math.cos(a) * r, 0.8, pz + Math.sin(a) * r);
    d.scale.setScalar(0.7 + rrnd() * 0.8);
    d.rotation.set((rrnd() - 0.5) * 0.3, rrnd() * 6, (rrnd() - 0.5) * 0.3);
    d.updateMatrix();
    reeds.setMatrixAt(i, d.matrix);
  }
  reeds.instanceMatrix.needsUpdate = true;
  reeds.castShadow = true;
  scene.add(reeds);
}

// =============================================================================
//  Palisade walls + gate towers (colliders pushed via addCollider)
// =============================================================================
function buildWalls(scene, MAT) {
  const logGeo = new THREE.CylinderGeometry(0.45, 0.45, 5, 6);
  const logMat = MAT.wood;
  const half = VILLAGE.half;
  const step = 1.6;
  const positions = [];
  const push = (x, z) => positions.push([x, z]);

  // East & West walls (x = ±half), skip gate gap at z ∈ [-3.2,3.2]
  for (let z = -half; z <= half; z += step) {
    if (Math.abs(z) < 3.2) continue;
    push(half, z); push(-half, z);
  }
  // North & South walls (z = ±half)
  for (let x = -half; x <= half; x += step) {
    if (Math.abs(x) < 3.2) continue;
    push(x, -half); push(x, half);
  }

  const inst = new THREE.InstancedMesh(logGeo, logMat, positions.length);
  const dummy = new THREE.Object3D();
  positions.forEach((p, i) => {
    dummy.position.set(p[0], 2.5, p[1]);
    dummy.rotation.y = (i % 7) * 0.5;
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  scene.add(inst);

  // colliders: wall segments with gate gaps modelled as separate spans
  const segs = [
    { x: half, z0: -half, z1: -3.2 }, { x: half, z0: 3.2, z1: half },
    { x: -half, z0: -half, z1: -3.2 }, { x: -half, z0: 3.2, z1: half },
    { z: -half, x0: -half, x1: -3.2 }, { z: -half, x0: 3.2, x1: half },
    { z: half, x0: -half, x1: -3.2 }, { z: half, x0: 3.2, x1: half },
  ];
  for (const g of segs) {
    if (g.x !== undefined) {
      addCollider({ minX: g.x - 0.6, maxX: g.x + 0.6, minZ: g.z0, maxZ: g.z1 });
    } else {
      addCollider({ minX: g.x0, maxX: g.x1, minZ: g.z - 0.6, maxZ: g.z + 0.6 });
    }
  }

  // Gate towers at the south entrance (decorative + collide)
  for (const sx of [-3.2, 3.2]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 3), MAT.timber);
    tower.position.set(sx * 1.6, 4, half);
    tower.castShadow = true; tower.receiveShadow = true;
    scene.add(tower);
    addCollider({ minX: sx * 1.6 - 1.5, maxX: sx * 1.6 + 1.5, minZ: half - 1.5, maxZ: half + 1.5 });
  }
}

// =============================================================================
//  Trees — 3 types via separate InstancedMesh sets (round broadleaf, pine, bare)
//  Kept in the outer ring (radius 40–56) and clear of the N/S gate corridors.
// =============================================================================
function buildTrees(scene, MAT, rnd) {
  const N_LEAF = 34;   // round broadleaf
  const N_PINE = 26;   // tall pine
  const N_BARE = 10;   // bare dead tree
  const ringR = (r0, r1) => r0 + rnd() * (r1 - r0);

  const inRing = () => {
    // reject points inside gate corridors (near x≈0 and |z| large) & near walls
    for (let tries = 0; tries < 40; tries++) {
      const a = rnd() * Math.PI * 2;
      const r = ringR(40, 56);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      // keep N/S gate corridors clear (player walks through them)
      if (Math.abs(x) < 6 && (z > 54 || z < -54)) continue;
      // keep a little breathing room from the wall line
      if (Math.abs(x) > 60 || Math.abs(z) > 60) continue;
      return [x, z];
    }
    return [Math.cos(rnd() * 6.28) * 48, Math.sin(rnd() * 6.28) * 48];
  };

  const d = new THREE.Object3D();

  // --- Round broadleaf: trunk + icosahedron canopy ---------------------------
  {
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3.4, 6);
    const leafGeo = new THREE.IcosahedronGeometry(2.1, 0);
    const trunks = new THREE.InstancedMesh(trunkGeo, MAT.trunk, N_LEAF);
    const leaves = new THREE.InstancedMesh(leafGeo, MAT.leaves, N_LEAF);
    for (let i = 0; i < N_LEAF; i++) {
      const [x, z] = inRing();
      const sc = 0.85 + rnd() * 0.6;
      d.position.set(x, 1.7 * sc, z);
      d.scale.set(sc, sc * (0.9 + rnd() * 0.3), sc);
      d.rotation.set(0, rnd() * 6, 0);
      d.updateMatrix();
      trunks.setMatrixAt(i, d.matrix);
      d.position.y = (1.7 + 2.0) * sc;
      d.scale.setScalar(sc * (1.0 + rnd() * 0.25));
      d.updateMatrix();
      leaves.setMatrixAt(i, d.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    trunks.castShadow = leaves.castShadow = true;
    trunks.receiveShadow = leaves.receiveShadow = true;
    scene.add(trunks, leaves);
  }

  // --- Tall pine: trunk + stacked tapering cones -----------------------------
  {
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.42, 2.6, 6);
    const coneGeo = new THREE.ConeGeometry(1.8, 3.0, 7);
    const trunks = new THREE.InstancedMesh(trunkGeo, MAT.trunk, N_PINE);
    const cones = new THREE.InstancedMesh(coneGeo, MAT.leavesDark, N_PINE);
    for (let i = 0; i < N_PINE; i++) {
      const [x, z] = inRing();
      const sc = 0.9 + rnd() * 0.7;
      const h = 2.6 * sc;
      d.position.set(x, h / 2, z);
      d.scale.set(sc, sc, sc);
      d.rotation.set(0, rnd() * 6, 0);
      d.updateMatrix();
      trunks.setMatrixAt(i, d.matrix);
      // single tall tapering foliage cone atop the trunk
      d.position.y = h + 1.4 * sc;
      d.scale.set(sc * 0.9, sc * 1.7, sc * 0.9);
      d.updateMatrix();
      cones.setMatrixAt(i, d.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    cones.instanceMatrix.needsUpdate = true;
    trunks.castShadow = cones.castShadow = true;
    trunks.receiveShadow = cones.receiveShadow = true;
    scene.add(trunks, cones);
  }

  // --- Bare dead tree: just a trunk + a few angled branches (thin cones) -----
  {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.4, 4.2, 5);
    const branchGeo = new THREE.CylinderGeometry(0.06, 0.16, 1.4, 4);
    const trunks = new THREE.InstancedMesh(trunkGeo, MAT.trunk, N_BARE);
    // 3 branches per bare tree
    const branches = new THREE.InstancedMesh(branchGeo, MAT.wood, N_BARE * 3);
    for (let i = 0; i < N_BARE; i++) {
      const [x, z] = inRing();
      const sc = 0.9 + rnd() * 0.6;
      d.position.set(x, 2.1 * sc, z);
      d.scale.set(sc, sc, sc);
      d.rotation.set((rnd() - 0.5) * 0.2, rnd() * 6, (rnd() - 0.5) * 0.2);
      d.updateMatrix();
      trunks.setMatrixAt(i, d.matrix);
      for (let b = 0; b < 3; b++) {
        const by = (2.6 + b * 0.7) * sc;
        d.position.set(x, by, z);
        d.scale.set(sc, sc, sc);
        d.rotation.set((rnd() - 0.5) * 1.4, (i * 3 + b) * 1.3, (rnd() - 0.5) * 1.4);
        d.updateMatrix();
        branches.setMatrixAt(i * 3 + b, d.matrix);
      }
    }
    trunks.instanceMatrix.needsUpdate = true;
    branches.instanceMatrix.needsUpdate = true;
    trunks.castShadow = branches.castShadow = true;
    trunks.receiveShadow = branches.receiveShadow = true;
    scene.add(trunks, branches);
  }
}

// =============================================================================
//  Bushes — low leafy mounds (moss/leaves), instanced, scattered in the ring
// =============================================================================
function buildBushes(scene, MAT, rnd) {
  const COUNT = 60;
  const geo = new THREE.IcosahedronGeometry(0.9, 0);
  const bushMat = MAT.moss;
  const inst = new THREE.InstancedMesh(geo, bushMat, COUNT);
  const d = new THREE.Object3D();
  let i = 0, guard = 0;
  while (i < COUNT && guard < 600) {
    guard++;
    const a = rnd() * Math.PI * 2;
    const r = 38 + rnd() * 20;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 6 && (z > 54 || z < -54)) continue; // clear gate corridors
    if (Math.abs(x) > 60 || Math.abs(z) > 60) continue;
    const sc = 0.6 + rnd() * 0.8;
    d.position.set(x, 0.5 * sc, z);
    d.scale.set(sc * (1.0 + rnd() * 0.3), sc * 0.8, sc * (1.0 + rnd() * 0.3));
    d.rotation.set(0, rnd() * 6, 0);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
    i++;
  }
  inst.count = i;
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  scene.add(inst);
}

// =============================================================================
//  Grass tufts — thin blades (small cones) for meadow detail, instanced
// =============================================================================
function buildGrassTufts(scene, MAT, rnd) {
  const COUNT = 220;
  const geo = new THREE.ConeGeometry(0.18, 0.7, 4);
  const inst = new THREE.InstancedMesh(geo, MAT.leaves, COUNT);
  const d = new THREE.Object3D();
  for (let i = 0; i < COUNT; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 30 + rnd() * 30;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const sc = 0.6 + rnd() * 0.9;
    d.position.set(x, 0.35 * sc, z);
    d.scale.set(sc, sc * (0.8 + rnd() * 0.6), sc);
    d.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;       // tiny — skip shadow casting for perf
  inst.receiveShadow = true;
  scene.add(inst);
}

// =============================================================================
//  Rocks — angular boulders (low-segment icosahedra), instanced
// =============================================================================
function buildRocks(scene, MAT, rnd) {
  const COUNT = 34;
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const inst = new THREE.InstancedMesh(geo, MAT.rock, COUNT);
  const d = new THREE.Object3D();
  let i = 0, guard = 0;
  while (i < COUNT && guard < 400) {
    guard++;
    const a = rnd() * Math.PI * 2;
    const r = 36 + rnd() * 22;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 6 && (z > 54 || z < -54)) continue;
    const sc = 0.5 + rnd() * 1.4;
    d.position.set(x, sc * 0.4, z);
    // squash to look like weathered boulders
    d.scale.set(sc * (1.0 + rnd() * 0.4), sc * (0.6 + rnd() * 0.4), sc * (1.0 + rnd() * 0.4));
    d.rotation.set((rnd() - 0.5) * 0.6, rnd() * 6, (rnd() - 0.5) * 0.6);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
    i++;
  }
  inst.count = i;
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  scene.add(inst);
}
