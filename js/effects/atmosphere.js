// =============================================================================
//  MEHMET'İN KÖYÜ — Atmosphere effects (torches, smoke, banners, ground props)
//
//  An additive module: it builds a single THREE.Group of medieval atmosphere
//  details and animates them each frame via the returned update(dt, t).
//  It touches NO existing file — the lead wires create() into main.js.
//
//  Hard rules respected (r184 linter):
//    • No THREE.Clock — uses dt/t from update().
//    • No PCFSoftShadowMap, no MeshStandardMaterial (except provided MAT.goldGlow).
//    • PointLights cast NO shadow (cap = 6). Solid props cast shadow.
//    • InstancedMesh for repeated props; total added meshes kept low.
// =============================================================================

import * as THREE from 'three';
import { materials, VILLAGE } from '../config.js';

// --- Tunables ---------------------------------------------------------------
const TORCH_COLOR   = 0xffb050;   // warm flame light
const SMOKE_COLOR   = 0x9a9a9a;   // soft grey haze

// Torches: [x, z] at building entrances / key spots (keep gate, tavern door,
// market stall, watchtower base, scriptorium entrance, town hall).
const TORCH_SPOTS = [
  [0, -26],     // keep gate (just south of the keep at [0,-34])
  [26, 16],     // tavern door (tavern at [30,16])
  [28, -6],     // market edge (market at [32,-6])
  [29, -23],    // watchtower base (watchtower at [32,-28])
  [-25, -12],   // scriptorium entrance (scriptorium at [-30,-12])
  [22, 34],     // town hall (town hall at [26,34])
];

// Chimneys that emit smoke [x, z, topY].
const CHIMNEYS = [
  [30, 16, 12],    // tavern
  [-30, -28, 11],  // washhouse
  [12, 34, 12],    // workshop
];

// Banner poles around the plaza edge.
const BANNER_SPOTS = [
  { x: 10, z: 0, color: 0x8a3b2e },   // terracotta red (tile)
  { x: -10, z: 0, color: 0x6e2c22 },  // dark red (tileDark)
  { x: 0, z: 10, color: 0xe8b84b },   // gold accent
];

// ---------------------------------------------------------------------------
export function create(scene) {
  const MAT = materials();
  const group = new THREE.Group();
  group.name = 'atmosphere';

  const updateables = [];   // update closures (dt, t) queued for update()
  let meshCount = 0;
  let lightCount = 0;

  // Reusable dummy for instanced matrix writes.
  const dummy = new THREE.Object3D();

  // =========================================================================
  //  1. FLICKERING TORCHES  (6 total — exactly the PointLight cap)
  // =========================================================================
  const torchLights = [];
  const TORCH_COUNT = Math.min(TORCH_SPOTS.length, 6);

  // Shared geometries (created once, reused across all torches).
  const postGeo  = new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6);
  const flameGeo = new THREE.ConeGeometry(0.18, 0.5, 6);

  for (let i = 0; i < TORCH_COUNT; i++) {
    const [x, z] = TORCH_SPOTS[i];
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);

    // Wood post (lit, casts shadow).
    const post = new THREE.Mesh(postGeo, MAT.wood);
    post.position.y = 0.8;
    post.castShadow = true;
    post.receiveShadow = true;
    tg.add(post);
    meshCount++;

    // Flame — bright unlit cone (MAT.fire is MeshBasicMaterial).
    const flame = new THREE.Mesh(flameGeo, MAT.fire);
    flame.position.y = 1.75;
    flame.castShadow = false;       // flames never cast shadow
    tg.add(flame);
    meshCount++;

    // Warm ember glow tip (small basic sphere).
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 6, 5), MAT.ember,
    );
    ember.position.y = 1.7;
    ember.castShadow = false;
    tg.add(ember);
    meshCount++;

    // Warm point light — NO shadow (cap held at 6).
    const light = new THREE.PointLight(TORCH_COLOR, 1.8, 10, 2);
    light.position.set(0, 1.8, 0);
    light.castShadow = false;
    tg.add(light);
    lightCount++;

    group.add(tg);
    torchLights.push({ light, flame, ember, seed: i * 2.399 });
  }

  // Per-frame torch flicker: intensity + flame scale wobble on independent sines.
  updateables.push((dt, t) => {
    for (const T of torchLights) {
      const s = T.seed;
      const flick = 0.35 * Math.sin(t * 11 + s)
                  + 0.18 * Math.sin(t * 23 + s * 1.7)
                  + 0.10 * Math.sin(t * 41 + s * 0.6);
      T.light.intensity = 1.8 + flick;
      const sc = 1 + 0.18 * Math.sin(t * 14 + s);
      T.flame.scale.set(sc, 1 + 0.22 * Math.sin(t * 17 + s * 1.3), sc);
      T.ember.scale.setScalar(0.9 + 0.25 * Math.sin(t * 19 + s));
    }
  });

  // =========================================================================
  //  2. CHIMNEY SMOKE  (recycled rising puffs, no extra lights)
  // =========================================================================
  // A soft grey Lambert clone — transparent + fog-aware so it melts into haze.
  const smokeMat = MAT.stone.clone();
  smokeMat.transparent = true;
  smokeMat.opacity = 0.25;
  smokeMat.color = new THREE.Color(SMOKE_COLOR);
  smokeMat.fog = true;
  smokeMat.depthWrite = false;

  const smokeGeo = new THREE.SphereGeometry(0.45, 7, 6);
  const PUFFS_PER_CHIMNEY = 5;
  const puffs = [];

  for (const [cx, cz, topY] of CHIMNEYS) {
    for (let i = 0; i < PUFFS_PER_CHIMNEY; i++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
      meshCount++;
      puffs.push({
        mesh: m,
        base: new THREE.Vector3(cx, topY, cz),
        // stagger each puff along its lifecycle so the column looks continuous
        age: (i / PUFFS_PER_CHIMNEY) * 4.0,
        life: 4.0 + (i % 3) * 0.6,
        drift: (i % 2 === 0 ? 1 : -1) * (0.2 + (i % 3) * 0.1),
        seed: i * 1.7,
      });
    }
  }

  updateables.push((dt) => {
    for (const p of puffs) {
      p.age += dt;
      if (p.age >= p.life) {
        p.age = 0;                 // recycle to the chimney mouth
      }
      const k = p.age / p.life;    // 0..1 rise progress
      const rise = k * 5.0;
      // gentle horizontal sway + drift
      const sway = Math.sin(p.age * 1.3 + p.seed) * 0.25;
      p.mesh.position.set(
        p.base.x + p.drift * k + sway,
        p.base.y + rise,
        p.base.z + sway * 0.5,
      );
      // grow as it rises, fade out near the end
      const scl = 0.6 + k * 1.6;
      p.mesh.scale.setScalar(scl);
      p.mesh.material.opacity = 0.28 * (1 - k) * (k < 0.1 ? k / 0.1 : 1);
    }
  });

  // =========================================================================
  //  3. BANNER FLAGS  (tall wood poles + waving cloth)
  // =========================================================================
  const banners = [];
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.14, 6, 6);

  for (const b of BANNER_SPOTS) {
    const bg = new THREE.Group();
    bg.position.set(b.x, 0, b.z);

    const pole = new THREE.Mesh(poleGeo, MAT.wood);
    pole.position.y = 3;
    pole.castShadow = true;
    pole.receiveShadow = true;
    bg.add(pole);
    meshCount++;

    // Flag cloth: a few stacked planes that we skew each frame for a wave.
    const flagMat = new THREE.MeshLambertMaterial({
      color: b.color, side: THREE.DoubleSide,
    });
    flagMat.fog = true;
    const SEGMENTS = 4;
    const flagParts = [];
    for (let s = 0; s < SEGMENTS; s++) {
      const seg = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 1.4), flagMat,
      );
      seg.position.set(0.3 + s * 0.5, 5.0, 0);
      seg.castShadow = false;
      bg.add(seg);
      flagParts.push(seg);
      meshCount++;
    }

    group.add(bg);
    banners.push({ parts: flagParts, seed: b.x * 0.7 + b.z * 0.3 });
  }

  // Flag wave: per-segment rotation wobble on a travelling sine.
  updateables.push((dt, t) => {
    for (const b of banners) {
      for (let i = 0; i < b.parts.length; i++) {
        const phase = t * 3.0 - i * 0.9 + b.seed;
        b.parts[i].rotation.z = 0.12 * Math.sin(phase);
        b.parts[i].rotation.y = 0.10 * Math.sin(phase * 0.7 + i);
      }
    }
  });

  // =========================================================================
  //  4. GROUND PROPS  (instanced hay, barrels, crates, flower tufts)
  //     ~30 details scattered along paths / near buildings.
  //     Avoid the center plaza (|x|<6 && |z|<6) and stay inside the walls.
  // =========================================================================
  const half = VILLAGE.walkableHalf - 3;

  // Deterministic PRNG so the scatter is stable across reloads.
  let _seed = 1337;
  const rand = () => {
    _seed = (_seed * 1103515245 + 12345) & 0x7fffffff;
    return _seed / 0x7fffffff;
  };

  const placeOK = (x, z) =>
    !(Math.abs(x) < 6 && Math.abs(z) < 6) &&  // not in center plaza
    Math.abs(x) < half && Math.abs(z) < half; // inside walls

  // --- Hay bales (thatch boxes), instanced ---
  const HAY = 8;
  const hayInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.1, 0.8, 0.7), MAT.thatch, HAY,
  );
  hayInst.castShadow = true;
  hayInst.receiveShadow = true;
  let placed = 0, guard = 0;
  while (placed < HAY && guard++ < 200) {
    const x = (rand() * 2 - 1) * half;
    const z = (rand() * 2 - 1) * half;
    if (!placeOK(x, z)) continue;
    dummy.position.set(x, 0.4, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.8 + rand() * 0.4);
    dummy.updateMatrix();
    hayInst.setMatrixAt(placed++, dummy.matrix);
  }
  hayInst.count = placed;
  hayInst.instanceMatrix.needsUpdate = true;
  group.add(hayInst);
  meshCount++;

  // --- Barrels (small cylinders), instanced ---
  const BARREL = 8;
  const barrelInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.9, 8), MAT.woodLite, BARREL,
  );
  barrelInst.castShadow = true;
  barrelInst.receiveShadow = true;
  placed = 0; guard = 0;
  while (placed < BARREL && guard++ < 200) {
    const x = (rand() * 2 - 1) * half;
    const z = (rand() * 2 - 1) * half;
    if (!placeOK(x, z)) continue;
    dummy.position.set(x, 0.45, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.9 + rand() * 0.3);
    dummy.updateMatrix();
    barrelInst.setMatrixAt(placed++, dummy.matrix);
  }
  barrelInst.count = placed;
  barrelInst.instanceMatrix.needsUpdate = true;
  group.add(barrelInst);
  meshCount++;

  // --- Crates (timber boxes), instanced ---
  const CRATE = 7;
  const crateInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.8, 0.8, 0.8), MAT.timber, CRATE,
  );
  crateInst.castShadow = true;
  crateInst.receiveShadow = true;
  placed = 0; guard = 0;
  while (placed < CRATE && guard++ < 200) {
    const x = (rand() * 2 - 1) * half;
    const z = (rand() * 2 - 1) * half;
    if (!placeOK(x, z)) continue;
    dummy.position.set(x, 0.4, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.85 + rand() * 0.35);
    dummy.updateMatrix();
    crateInst.setMatrixAt(placed++, dummy.matrix);
  }
  crateInst.count = placed;
  crateInst.instanceMatrix.needsUpdate = true;
  group.add(crateInst);
  meshCount++;

  // --- Flower tufts (tiny colored boxes on grass), instanced per color ---
  // A single merged-color set would lose the gold/red/white variety, so we use
  // three small InstancedMeshes (cheap — basic unlit material).
  const FLOWER_COLORS = [0xe8b84b, 0xb46a4a, 0xd8d2c4]; // gold, red, white
  const FLOWERS_PER_COLOR = 3;                            // 9 tufts total
  const flowerGeo = new THREE.BoxGeometry(0.18, 0.3, 0.18);
  for (const col of FLOWER_COLORS) {
    const fmat = new THREE.MeshLambertMaterial({ color: col });
    fmat.fog = true;
    const finst = new THREE.InstancedMesh(flowerGeo, fmat, FLOWERS_PER_COLOR);
    finst.castShadow = false;
    finst.receiveShadow = true;
    placed = 0; guard = 0;
    while (placed < FLOWERS_PER_COLOR && guard++ < 200) {
      const x = (rand() * 2 - 1) * half;
      const z = (rand() * 2 - 1) * half;
      if (!placeOK(x, z)) continue;
      dummy.position.set(x, 0.15, z);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.updateMatrix();
      finst.setMatrixAt(placed++, dummy.matrix);
    }
    finst.count = placed;
    finst.instanceMatrix.needsUpdate = true;
    group.add(finst);
    meshCount++;
  }

  // =========================================================================
  scene.add(group);

  // --- the update loop -----------------------------------------------------
  function update(dt, t) {
    for (const fn of updateables) fn(dt, t);
  }

  // sanity: expose counts for the lead's integration check
  update.meshCount = meshCount;
  update.lightCount = lightCount;

  return { group, update };
}
