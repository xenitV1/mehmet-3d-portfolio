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
  //  3. HERALDIC BANNER STANDARDS  (tall pole + gold finial + a BIG hanging
  //     banner: contrasting field + a clear gold CHARGE painted via canvas,
  //     a swallowtail bottom + gold FRINGE, hanging with gravity and a
  //     multi-segment flutter). Big enough to read across the village.
  // =========================================================================
  const banners = [];
  const poleGeo = new THREE.CylinderGeometry(0.13, 0.16, 8, 7);

  // Three distinct heraldic designs (field color + charge kind), all using the
  // single gold accent for the charge so they read as one ruling house.
  const HERALDS = [
    { field: 0x9a2a22, charge: 'cross' }, // wax-red field, gold cross
    { field: 0x2c4a6e, charge: 'sun' },   // deep blue field, gold sun
    { field: 0x8a3b2e, charge: 'chevron' }, // terracotta field, gold chevron
  ];

  // Paint a banner canvas: filled field + a bold gold charge + gold fringe
  // border. Returns a CanvasTexture (SRGB). The swallowtail notch is drawn as
  // transparent wedges at the bottom so the cloth shape itself reads swallowtail.
  function makeBannerTexture(field, charge) {
    const W = 128, H = 192;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    // field
    ctx.fillStyle = '#' + field.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, W, H);
    // subtle vertical cloth shading (lighter centre, darker edges)
    const shade = ctx.createLinearGradient(0, 0, W, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.28)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0.10)');
    shade.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    // GOLD charge (bold, centred) — the readable symbol
    const gold = '#e8b84b';
    ctx.fillStyle = gold;
    ctx.strokeStyle = gold;
    if (charge === 'cross') {
      // thick latin cross
      const cw = 26;
      ctx.fillRect(W / 2 - cw / 2, 36, cw, 110);        // vertical
      ctx.fillRect(W / 2 - 42, 70, 84, 26);             // horizontal arm
    } else if (charge === 'sun') {
      // radiant sun: centre disc + rays
      ctx.beginPath(); ctx.arc(W / 2, 92, 26, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 10;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * 30, 92 + Math.sin(a) * 30);
        ctx.lineTo(W / 2 + Math.cos(a) * 48, 92 + Math.sin(a) * 48);
        ctx.stroke();
      }
    } else { // chevron
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(28, 130);
      ctx.lineTo(W / 2, 64);
      ctx.lineTo(W - 28, 130);
      ctx.stroke();
    }
    // gold FRINGE border around the field
    ctx.lineWidth = 5;
    ctx.strokeStyle = gold;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    // SWALLOWTAIL notch: cut a big transparent V out of the bottom-centre so the
    // cloth itself ends in two points. Kept bold so it reads from afar.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 34, H);
    ctx.lineTo(W / 2, H - 52);
    ctx.lineTo(W / 2 + 34, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // re-draw the field-free notch outline by stroking gold along the two notch
    // edges (the cut already removed the field there; this adds a gold fringe
    // on the new V edges so the swallowtail reads as a finished edge).
    ctx.lineWidth = 5; ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 34, H); ctx.lineTo(W / 2, H - 52); ctx.lineTo(W / 2 + 34, H);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // Each banner hangs from a crossarm near the pole top. The cloth is built as
  // 3 vertical segments so it can sag (gravity) and flutter (travelling wave).
  for (let i = 0; i < BANNER_SPOTS.length; i++) {
    const spot = BANNER_SPOTS[i];
    const herald = HERALDS[i % HERALDS.length];
    const tex = makeBannerTexture(herald.field, herald.charge);

    const bg = new THREE.Group();
    bg.position.set(spot.x, 0, spot.z);

    // tall pole
    const pole = new THREE.Mesh(poleGeo, MAT.wood);
    pole.position.y = 4;
    pole.castShadow = true;
    pole.receiveShadow = true;
    bg.add(pole);
    meshCount++;
    // gold finial (ball) on top — the house accent
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), MAT.goldGlow);
    finial.position.y = 8.1;
    finial.castShadow = false;
    bg.add(finial);
    meshCount++;
    // crossarm the banner hangs from
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 2.0, 6), MAT.wood,
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.7, 7.4, 0);
    arm.castShadow = true;
    bg.add(arm);
    meshCount++;

    // cloth: a SWALLOWTAIL banner built from a THREE.Shape with a notched
    // bottom contour, triangulated by ShapeGeometry. This GUARANTEES the V-cut
    // reads as real cloth shape from any angle (ShapeGeometry handles the
    // concave notch correctly). Flutter is carried by whole-mesh sway + a
    // per-vertex wave (ShapeGeometry exposes its outline vertices to move).
    const BAN_W = 2.4, BAN_H = 4.2;     // BIG so it reads across the village
    const hw = BAN_W / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, -BAN_H);
    // swallowtail: cut a V up into the bottom, leaving two tails
    shape.lineTo(hw * 0.30, -BAN_H + BAN_H * 0.22);
    shape.lineTo(0, -BAN_H + BAN_H * 0.34);
    shape.lineTo(-hw * 0.30, -BAN_H + BAN_H * 0.22);
    shape.lineTo(-hw, -BAN_H);
    const waveGeo = new THREE.ShapeGeometry(shape, 1);
    // ShapeGeometry UVs are in shape units; normalize to 0..1 across the banner
    // bounding box so the canvas (field/charge/fringe) maps correctly.
    {
      const a = waveGeo.attributes.uv;
      for (let i = 0; i < a.count; i++) {
        const ux = a.getX(i);                 // -hw..hw
        const uy = a.getY(i);                  // -BAN_H..0
        a.setXY(i, (ux + hw) / BAN_W, (uy + BAN_H) / BAN_H);
      }
      a.needsUpdate = true;
    }
    const flagMat = new THREE.MeshLambertMaterial({
      map: tex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.30,
    });
    flagMat.fog = true;
    const flag = new THREE.Mesh(waveGeo, flagMat);
    // hang from the crossarm: top edge at the arm (y=7.4), +X off the pole.
    flag.position.set(1.7, 7.4, 0);
    flag.castShadow = false;
    bg.add(flag);
    meshCount++;
    // cache resting vertex positions for the wave animation
    const basePos = waveGeo.attributes.position.array.slice();

    group.add(bg);
    banners.push({
      flag, basePos, seed: spot.x * 0.7 + spot.z * 0.3, armY: 7.4, banH: BAN_H,
    });
  }

  // makeSwallowtailGeo placeholder removed — the banner uses a THREE.Shape +
  // ShapeGeometry above (correct, robust concave-notch triangulation).

  // Banner flutter: wave the banner's vertices on a travelling sine. The top
  // row (pinned to the crossarm) barely moves; amplitude grows toward the free
  // bottom edge so it reads as cloth rippling in a breeze.
  updateables.push((dt, t) => {
    for (const b of banners) {
      const geo = b.flag.geometry;
      const pos = geo.attributes.position;
      const arr = pos.array;
      const count = pos.count;
      const banH = b.banH;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const y = b.basePos[i3 + 1];
        // f: 0 at top (pinned, y=0) → 1 at bottom (free, y=-banH)
        const f = Math.min(1, Math.max(0, -y / banH));
        const phase = t * 2.8 + f * 5.0 + b.seed;
        const waveZ = Math.sin(phase) * 0.28 * f * f;
        const waveX = Math.sin(phase * 0.9 + 0.6) * 0.16 * f;
        const sag = f * f * 0.14;
        arr[i3] = b.basePos[i3] + waveX;
        arr[i3 + 1] = b.basePos[i3 + 1] - sag;
        arr[i3 + 2] = b.basePos[i3 + 2] + waveZ;
      }
      pos.needsUpdate = true;
      b.flag.rotation.y = Math.sin(t * 1.1 + b.seed) * 0.16;
      b.flag.rotation.z = Math.sin(t * 0.9 + b.seed) * 0.05;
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
