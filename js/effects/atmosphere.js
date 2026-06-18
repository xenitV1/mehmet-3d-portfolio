// =============================================================================
//  MEHMET'İN KÖYÜ — Atmosphere effects (torches, smoke, banners, ground props)
//
//  An additive module: it builds a single THREE.Group of medieval atmosphere
//  details and animates them each frame via the returned update(dt, t).
//  It touches NO existing file — the lead wires create() into main.js.
//
//  CONTRACT: create(scene) -> { group, update(dt, t) }.
//  Loads in HARDWARE-WebGL mode only (init wrapped in try/catch by main.js).
//
//  Hard rules respected (r184 linter):
//    • No THREE.Clock — uses dt/t from update().
//    • No PCFSoftShadowMap, no MeshStandardMaterial (except provided MAT.goldGlow).
//    • PointLights cast NO shadow (cap held at exactly 6). Solid props cast shadow.
//    • InstancedMesh for repeated props; pooled/recycled particles; no per-frame allocs.
// =============================================================================

import * as THREE from 'three';
import { materials, VILLAGE } from '../config.js';

// --- Tunables ---------------------------------------------------------------
const TORCH_COLOR = 0xffb050;   // warm flame light
const SMOKE_COLOR = 0x9a9a9a;   // soft grey haze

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
  //     Richer: animated flame scale (squash/stretch), PointLight intensity
  //     flicker, and a pool of ember sparks per torch that rise & fade.
  // =========================================================================
  const torchLights = [];
  const TORCH_COUNT = Math.min(TORCH_SPOTS.length, 6);

  // Shared geometries (created once, reused across all torches).
  const postGeo  = new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6);
  const flameGeo = new THREE.ConeGeometry(0.18, 0.5, 6);
  const emberGeo = new THREE.SphereGeometry(0.06, 5, 4); // tiny spark sphere
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffc070, transparent: true, opacity: 0.0, fog: true,
  });

  // Pool of ember sparks per torch (recycled). Few per torch to stay lean.
  const SPARKS_PER_TORCH = 4;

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
    const light = new THREE.PointLight(TORCH_COLOR, 2.0, 11, 2);
    light.position.set(0, 1.85, 0);
    light.castShadow = false;
    tg.add(light);
    lightCount++;

    // Spark meshes (small, recycled rising embers). Each spark clones the
    // material so its own fade opacity doesn't bleed across other sparks.
    const sparks = [];
    for (let s = 0; s < SPARKS_PER_TORCH; s++) {
      const sm = new THREE.Mesh(emberGeo, sparkMat.clone());
      sm.castShadow = false;
      sm.visible = false;
      tg.add(sm);
      meshCount++;
      sparks.push({
        mesh: sm,
        age: Math.random() * 1.2,         // staggered start
        life: 0.9 + Math.random() * 0.6,  // ~0.9-1.5s lifetime
        drift: (Math.random() - 0.5) * 0.4,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }

    group.add(tg);
    torchLights.push({ light, flame, ember, sparks, seed: i * 2.399 });
  }

  // Per-frame torch flicker: intensity + flame scale wobble on independent sines,
  // plus ember sparks that rise from the flame tip and fade out (recycled).
  updateables.push((dt, t) => {
    for (const T of torchLights) {
      const s = T.seed;
      // Multi-octave flicker — sharper than a single sine, reads as fire.
      const flick = 0.45 * Math.sin(t * 11 + s)
                  + 0.22 * Math.sin(t * 23 + s * 1.7)
                  + 0.12 * Math.sin(t * 41 + s * 0.6);
      T.light.intensity = 2.0 + flick;

      // Flame squash/stretch: taller when bright, narrower in sync.
      const fx = 1 + 0.16 * Math.sin(t * 14 + s);
      const fy = 1 + 0.26 * Math.sin(t * 17 + s * 1.3);
      T.flame.scale.set(fx, fy, fx);
      // Tiny position flicker so the flame "dances" vertically too.
      T.flame.position.y = 1.75 + Math.sin(t * 19 + s) * 0.03;

      T.ember.scale.setScalar(0.9 + 0.28 * Math.sin(t * 19 + s));

      // Embers: rise from ~1.8 up to ~2.8, sway, fade in then out.
      for (const sp of T.sparks) {
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.age = 0;                       // recycle to flame base
          sp.life = 0.9 + Math.random() * 0.6;
          sp.drift = (Math.random() - 0.5) * 0.4;
          sp.swayPhase = Math.random() * Math.PI * 2;
        }
        const k = sp.age / sp.life;          // 0..1
        const rise = 1.7 + k * 1.2;          // y from ~1.7 -> ~2.9
        const sway = Math.sin(sp.age * 8 + sp.swayPhase) * 0.12;
        sp.mesh.visible = true;
        sp.mesh.position.set(sp.drift * k + sway, rise, sway * 0.5);
        const sc = 0.5 + (1 - k) * 0.7;      // shrink as it dies
        sp.mesh.scale.setScalar(sc);
        // Fade in fast (0..0.15), hold, fade out (0.7..1).
        let op;
        if (k < 0.15) op = k / 0.15;
        else if (k > 0.7) op = (1 - k) / 0.3;
        else op = 1;
        sp.mesh.material.opacity = op * 0.9;
      }
    }
  });

  // =========================================================================
  //  2. CHIMNEY SMOKE  (taller recycled rising columns that expand + fade)
  //     More puffs per chimney + taller rise so columns read from afar.
  // =========================================================================
  const smokeMat = MAT.stone.clone();
  smokeMat.transparent = true;
  smokeMat.opacity = 0.25;
  smokeMat.color = new THREE.Color(SMOKE_COLOR);
  smokeMat.fog = true;
  smokeMat.depthWrite = false;

  const smokeGeo = new THREE.SphereGeometry(0.45, 7, 6);
  const PUFFS_PER_CHIMNEY = 7;       // up from 5 -> denser, taller columns
  const puffs = [];

  for (const [cx, cz, topY] of CHIMNEYS) {
    for (let i = 0; i < PUFFS_PER_CHIMNEY; i++) {
      // Each puff gets its OWN cloned material so per-puff opacity (set in the
      // update loop) doesn't bleed across the shared base material.
      const m = new THREE.Mesh(smokeGeo, smokeMat.clone());
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
      meshCount++;
      puffs.push({
        mesh: m,
        base: new THREE.Vector3(cx, topY, cz),
        // stagger along lifecycle so the column looks continuous
        age: (i / PUFFS_PER_CHIMNEY) * 6.0,
        life: 6.0 + (i % 3) * 0.8,     // taller/longer-lived (was 4s)
        drift: (i % 2 === 0 ? 1 : -1) * (0.2 + (i % 3) * 0.1),
        seed: i * 1.7,
      });
    }
  }

  updateables.push((dt) => {
    for (const p of puffs) {
      p.age += dt;
      if (p.age >= p.life) p.age = 0;        // recycle to the chimney mouth
      const k = p.age / p.life;              // 0..1 rise progress
      const rise = k * 7.5;                  // taller column (was 5.0)
      const sway = Math.sin(p.age * 1.3 + p.seed) * 0.3;
      p.mesh.position.set(
        p.base.x + p.drift * k + sway,
        p.base.y + rise,
        p.base.z + sway * 0.5,
      );
      // Grow more as it rises (was 1.6 factor) for a billowing column.
      const scl = 0.6 + k * 2.0;
      p.mesh.scale.setScalar(scl);
      p.mesh.material.opacity = 0.30 * (1 - k) * (k < 0.1 ? k / 0.1 : 1);
    }
  });

  // =========================================================================
  //  3. BANNER FLAGS  (tall wood poles + waving cloth — travelling sine skew)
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

    // Flag cloth: stacked planes skewed each frame for a travelling wave.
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

  // Flag wave: per-segment skew wobble on a travelling sine (a touch stronger).
  updateables.push((dt, t) => {
    for (const b of banners) {
      for (let i = 0; i < b.parts.length; i++) {
        const phase = t * 3.2 - i * 0.9 + b.seed;
        b.parts[i].rotation.z = 0.16 * Math.sin(phase);
        b.parts[i].rotation.y = 0.12 * Math.sin(phase * 0.7 + i);
      }
    }
  });

  // =========================================================================
  //  4. GROUND PROPS  (instanced hay, barrels, crates, lanterns, market sacks,
  //     flower tufts). ~45 details scattered along paths / near buildings.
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

  // --- Market sacks (round-ish daub-colored grain sacks), instanced ---
  const SACK = 6;
  const sackMat = new THREE.MeshLambertMaterial({ color: 0xc9b78c });
  sackMat.fog = true;
  const sackInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.4, 7, 6), sackMat, SACK,
  );
  sackInst.castShadow = true;
  sackInst.receiveShadow = true;
  placed = 0; guard = 0;
  while (placed < SACK && guard++ < 200) {
    const x = (rand() * 2 - 1) * half;
    const z = (rand() * 2 - 1) * half;
    if (!placeOK(x, z)) continue;
    dummy.position.set(x, 0.35, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    // Squash on Y so sacks sit flat like bulging grain bags.
    dummy.scale.set(0.9 + rand() * 0.4, 0.7 + rand() * 0.3, 0.9 + rand() * 0.4);
    dummy.updateMatrix();
    sackInst.setMatrixAt(placed++, dummy.matrix);
  }
  sackInst.count = placed;
  sackInst.instanceMatrix.needsUpdate = true;
  group.add(sackInst);
  meshCount++;

  // --- Lanterns (post + small glowing body) scattered as static props ---
  // 4 lanterns; the glass body uses the gold-glow accent so they read lit.
  const LANTERN = 4;
  const lanternPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.0, 5);
  const lanternBodyGeo = new THREE.SphereGeometry(0.16, 7, 6);
  const lanternBodyMat = MAT.goldGlow;
  for (let i = 0; i < LANTERN; i++) {
    guard = 0;
    let x, z;
    do {
      x = (rand() * 2 - 1) * half;
      z = (rand() * 2 - 1) * half;
    } while (!placeOK(x, z) && guard++ < 200);
    if (!placeOK(x, z)) continue;
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);
    const lp = new THREE.Mesh(lanternPostGeo, MAT.wood);
    lp.position.y = 0.5; lp.castShadow = true; lp.receiveShadow = true;
    lg.add(lp);
    const lb = new THREE.Mesh(lanternBodyGeo, lanternBodyMat);
    lb.position.y = 1.15; lb.castShadow = false;
    lg.add(lb);
    group.add(lg);
    meshCount += 2;
  }

  // --- Flower tufts (tiny colored boxes on grass), instanced per color ---
  // A single merged-color set would lose the gold/red/white variety, so we use
  // three small InstancedMeshes (cheap — basic unlit material).
  const FLOWER_COLORS = [0xe8b84b, 0xb46a4a, 0xd8d2c4]; // gold, red, white
  const FLOWERS_PER_COLOR = 4;                            // 12 tufts total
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
