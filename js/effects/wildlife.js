// =============================================================================
//  MEHMET'İN KÖYÜ — Ambient Wildlife
//  Additive effect module: low-poly voxel animals that make the village feel
//  alive. Everything animates in update(dt, t). No new lights, no Clock.
//
//  CONTRACT: create(scene) -> { group, update(dt, t) }.
//  Loads in HARDWARE-WebGL mode only. r184-safe.
//
//  Animals (modest counts, shared geometry/material per type):
//    - ~6 sheep   : fluffier (4 wool blobs), graze as a flock (SE meadow +44,+44)
//    - ~4 chickens: pecking near tavern/houses (around +24, +22)
//    - 1 dog      : trotting a loose loop near the keep (0, -24), wags tail
//    - ~6 birds   : circling high overhead (y ~ 30-45), flapping V wings
//
//  All kept inside the palisade (|x|,|z| < 56), ground at y=0. Each animal
//  mesh casts a shadow so it lands on the grass.
// =============================================================================

import * as THREE from 'three';
import { materials } from '../config.js';

export function create(scene) {
  const MAT = materials();
  const group = new THREE.Group();
  const animals = [];

  // ---------------------------------------------------------------------------
  //  Shared geometry & material (reused across all animals of a type)
  //  Scales were raised ~1.5x and value contrast strengthened so each animal
  //  reads unmistakably from 15+ units away. References: low-poly/voxel sheep
  //  (chunky faceted wool body + DISTINCT dark head + 4 dark legs + small ears)
  //  and stylized chicken (plump body + bold red comb/wattle + yellow beak).
  // ---------------------------------------------------------------------------
  // SHEEP — oversized so silhouette dominates; high-contrast dark head/legs.
  // Wool body uses FACETED low-poly spheres (IcosahedronGeometry) clustered
  // together — chunky faceted shapes are the classic low-poly "fluffy wool"
  // read (a flat box never reads as wool).
  const sheepWoolGeo = new THREE.IcosahedronGeometry(0.92, 0); // main wool mass
  const sheepWoolGeoS = new THREE.IcosahedronGeometry(0.66, 0); // secondary puffs
  const sheepHeadGeo = new THREE.BoxGeometry(0.66, 0.7, 0.62);
  const snoutGeo     = new THREE.BoxGeometry(0.5, 0.4, 0.34);
  const legGeo       = new THREE.BoxGeometry(0.2, 0.62, 0.2);
  const earGeo       = new THREE.BoxGeometry(0.16, 0.34, 0.24);

  // CHICKEN — bigger, plump, bold primary features (red/yellow). Body uses a
  // FACETED low-poly sphere so it reads plump/round, not as a flat box (same
  // trick as the sheep wool).
  const chickenBodyGeo = new THREE.IcosahedronGeometry(0.5, 0);
  const chickenHeadGeo = new THREE.IcosahedronGeometry(0.3, 0);
  const beakGeo        = new THREE.BoxGeometry(0.2, 0.14, 0.32);
  const combGeo        = new THREE.BoxGeometry(0.16, 0.3, 0.34);
  const wattleGeo      = new THREE.BoxGeometry(0.14, 0.22, 0.14);
  const chLegGeo       = new THREE.BoxGeometry(0.1, 0.42, 0.1);

  // DOG — clearer 4-leg + tail + perky-ears + snout silhouette. Head/snout/
  // ears enlarged so it locks as a dog, not a generic block beast. Ears are
  // flat angled boxes (cones read as horns), snout is large + dark for a muzzle.
  const dogBodyGeo = new THREE.BoxGeometry(1.4, 0.78, 0.7);
  const dogHeadGeo = new THREE.BoxGeometry(0.74, 0.74, 0.74);
  const dogSnoutGeo = new THREE.BoxGeometry(0.52, 0.46, 0.6);
  const dogLegGeo  = new THREE.BoxGeometry(0.2, 0.54, 0.2);
  const tailGeo    = new THREE.BoxGeometry(0.18, 0.18, 0.46);
  const dogEarGeo  = new THREE.BoxGeometry(0.34, 0.5, 0.08); // flat floppy-perky ear

  // BIRDS — bigger V wings + a small body so they read as birds overhead.
  const wingGeo = new THREE.BoxGeometry(1.1, 0.07, 0.26);
  const birdBodyGeo = new THREE.BoxGeometry(0.3, 0.26, 0.5);

  // A warm off-white/cream wool that pops against green grass.
  const woolMat = new THREE.MeshLambertMaterial({ color: 0xf2ecdc });
  // Sheep face/legs: near-black for max value contrast against cream wool.
  const sheepDarkMat = new THREE.MeshLambertMaterial({ color: 0x2c2620 });
  // Chicken accents — bold reds + gold (single saturated accent family).
  const combMat  = new THREE.MeshLambertMaterial({ color: 0xc2331f });
  const beakMat  = new THREE.MeshLambertMaterial({ color: 0xe8a92b });
  // Chicken body — warm off-white, distinct from grass.
  const chBodyMat = new THREE.MeshLambertMaterial({ color: 0xf0eadc });
  // Dog — warm tan body with near-black muzzle/ears/legs for strong contrast
  // (same value trick as the sheep face so the features read at distance).
  const dogTanMat = new THREE.MeshLambertMaterial({ color: 0xb07a40 });
  const dogDarkMat = new THREE.MeshLambertMaterial({ color: 0x2a1d12 });
  // Bird body — dark so wings read against the hazy sky.
  const birdBodyMat = new THREE.MeshLambertMaterial({ color: 0x2b2620 });

  // ---------------------------------------------------------------------------
  //  Wander helper — a tiny finite-state wanderer that drifts, pauses, and
  //  steers back toward a home point so flocks stay in their meadow.
  // ---------------------------------------------------------------------------
  function makeWander(homeX, homeZ, radius, speed, pauseChance) {
    return {
      homeX, homeZ, radius,
      speed,
      dir: Math.random() * Math.PI * 2,
      timer: Math.random() * 2,
      pause: 0,
      pauseChance,
      yaw: Math.random() * Math.PI * 2,
      update(dt) {
        this.timer -= dt;
        if (this.pause > 0) {
          this.pause -= dt;
          return 0;                       // standing still
        }
        if (this.timer <= 0) {
          this.timer = 1.2 + Math.random() * 2.5;
          if (Math.random() < this.pauseChance) {
            this.pause = 0.8 + Math.random() * 2.0;
            return 0;
          }
          this.dir = Math.random() * Math.PI * 2;
        }
        return this.speed * dt;           // distance to travel this frame
      },
      steer(x, z) {
        const dx = this.homeX - x;
        const dz = this.homeZ - z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        let targetDir = this.dir;
        if (dist > this.radius) {
          targetDir = Math.atan2(dx, dz); // head back toward home center
        }
        let diff = targetDir - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, 0.08);
        return this.yaw;
      },
    };
  }

  // ---------------------------------------------------------------------------
  //  SHEEP  (flock of 6 in the SE meadow corner)
  //  Reads via STRONG contrast: cream fluffy wool body + DISTINCT near-black
  //  face that extends forward of the body silhouette + thin dark legs + tiny
  //  ears + a gold bell. Scaled ~1.5x so the silhouette dominates the meadow.
  // ---------------------------------------------------------------------------
  function makeSheep(x, z) {
    const g = new THREE.Group();
    // Wool body = clustered FACETED low-poly spheres → reads as a fluffy
    // rounded wool cloud, never as a flat box. Main mass + 4 puffs around it.
    const woolParts = [];
    const addWool = (geo, px, py, pz, ph) => {
      const m = new THREE.Mesh(geo, woolMat);
      m.position.set(px, py, pz);
      g.add(m);
      woolParts.push({ mesh: m, baseY: py, phase: ph });
      return m;
    };
    // main wool mass (large), then puffs on top/sides/back for a cloud silhouette
    addWool(sheepWoolGeo,  0.00, 0.98, -0.10, 0.0);
    addWool(sheepWoolGeoS, 0.62, 1.18,  0.05, 1.1);
    addWool(sheepWoolGeoS,-0.62, 1.18,  0.05, 2.3);
    addWool(sheepWoolGeoS, 0.00, 1.36, -0.45, 3.4); // back puff (high)
    addWool(sheepWoolGeoS, 0.00, 1.40, -0.08, 4.6); // top crown puff (kept back so it never covers the face)
    // DISTINCT dark face — pushed well forward (+Z) so it pokes clearly OUT of
    // the wool, giving the classic sheep "head sticking out" silhouette from
    // any angle. Lowered so the wool crown dominates above it.
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.86, 0.95); // well forward of the wool front
    g.add(headPivot);
    const head = new THREE.Mesh(sheepHeadGeo, sheepDarkMat);
    head.position.set(0, -0.05, 0.18);
    headPivot.add(head);
    // lighter grey snout for a muzzle read
    const snout = new THREE.Mesh(snoutGeo, MAT.stoneLite);
    snout.position.set(0, -0.2, 0.5);
    headPivot.add(snout);
    // two ears sticking sideways + slightly forward off the head (bigger now)
    const earL = new THREE.Mesh(earGeo, sheepDarkMat);
    earL.position.set(-0.46, 0.04, 0.12);
    earL.rotation.z = 0.55;
    headPivot.add(earL);
    const earR = new THREE.Mesh(earGeo, sheepDarkMat);
    earR.position.set(0.46, 0.04, 0.12);
    earR.rotation.z = -0.55;
    headPivot.add(earR);
    // gold bell under the chin (neck) — bigger so it reads; the single accent.
    const bell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.18, 8), MAT.goldGlow,
    );
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, -0.44, 0.4);
    headPivot.add(bell);

    // four thin dark legs, well spread for a stable quad silhouette
    const legPositions = [[-0.58, 0.42], [0.58, 0.42], [-0.58, -0.42], [0.58, -0.42]];
    const legs = legPositions.map(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, sheepDarkMat);
      leg.position.set(lx, 0.31, lz);
      g.add(leg);
      return leg;
    });
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.position.set(x, 0, z);

    const wander = makeWander(x, z, 7, 0.9, 0.28);
    let phase = Math.random() * Math.PI * 2;

    animals.push({
      mesh: g,
      update(dt, t) {
        const step = wander.update(dt);
        const yaw = wander.steer(g.position.x, g.position.z);
        g.position.x += Math.sin(yaw) * step;
        g.position.z += Math.cos(yaw) * step;
        g.rotation.y = yaw;
        phase += dt * 6;
        const moving = step > 0 ? 1 : 0;
        // wool puffs breathe/wobble (fluffy life); head nods while grazing; legs shuffle
        for (const w of woolParts) {
          w.mesh.position.y = w.baseY + Math.sin(phase + w.phase) * 0.05;
        }
        headPivot.rotation.x = moving ? Math.sin(phase * 0.5) * 0.06 : Math.sin(t) * 0.04;
        for (let i = 0; i < legs.length; i++) {
          legs[i].position.y = 0.31 + (moving ? Math.sin(phase + i * 1.6) * 0.05 : 0);
        }
      },
    });
  }
  const sheepFlockHomeX = 44, sheepFlockHomeZ = 44;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const r = 2 + Math.random() * 4;
    makeSheep(sheepFlockHomeX + Math.cos(ang) * r, sheepFlockHomeZ + Math.sin(ang) * r);
  }

  // ---------------------------------------------------------------------------
  //  CHICKENS  (4 near the tavern/houses, around +24, +22)
  //  Reads via a PLUMP white body + a BOLD RED comb & wattle + a YELLOW beak
  //  + yellow legs. Scaled up ~1.7x and given a perched tail so the silhouette
  //  reads "chicken" from across the yard.
  // ---------------------------------------------------------------------------
  function makeChicken(x, z) {
    const g = new THREE.Group();
    // plump white body (rotated slightly head-up for an alert posture). Lifted
    // so the yellow legs visibly hang below it.
    const body = new THREE.Mesh(chickenBodyGeo, chBodyMat);
    body.position.y = 0.66;
    body.rotation.x = -0.12;
    g.add(body);
    // perched tail (a small angled box at the back) — key chicken silhouette cue
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.2), chBodyMat);
    tail.position.set(0, 0.86, -0.54);
    tail.rotation.x = 0.7;
    g.add(tail);
    // head group (bobbing pivot) — distinct head above the body front
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.12, 0.36);
    g.add(headPivot);
    const head = new THREE.Mesh(chickenHeadGeo, chBodyMat);
    head.position.set(0, 0, 0);
    headPivot.add(head);
    // BOLD red comb — stacked tall so it reads as a cockscomb from afar
    const comb = new THREE.Mesh(combGeo, combMat);
    comb.position.set(0, 0.32, 0);
    headPivot.add(comb);
    const comb2 = new THREE.Mesh(combGeo, combMat);
    comb2.position.set(0, 0.52, 0.02);
    comb2.scale.setScalar(0.7);
    headPivot.add(comb2);
    // red wattle hanging under the beak
    const wattle = new THREE.Mesh(wattleGeo, combMat);
    wattle.position.set(0, -0.3, 0.22);
    headPivot.add(wattle);
    // YELLOW beak poking forward
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.position.set(0, -0.06, 0.3);
    headPivot.add(beak);
    // two thin yellow legs hanging below the body
    const legL = new THREE.Mesh(chLegGeo, beakMat);
    legL.position.set(-0.16, 0.21, 0.06);
    g.add(legL);
    const legR = new THREE.Mesh(chLegGeo, beakMat);
    legR.position.set(0.16, 0.21, 0.06);
    g.add(legR);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.position.set(x, 0, z);

    const wander = makeWander(x, z, 5, 1.6, 0.4);
    let phase = Math.random() * Math.PI * 2;
    let peakTimer = Math.random() * 1.5;

    animals.push({
      mesh: g,
      update(dt, t) {
        const step = wander.update(dt);
        const yaw = wander.steer(g.position.x, g.position.z);
        g.position.x += Math.sin(yaw) * step;
        g.position.z += Math.cos(yaw) * step;
        g.rotation.y = yaw;
        // pecking: head pivots down periodically
        peakTimer -= dt;
        if (peakTimer <= 0) peakTimer = 1.0 + Math.random() * 2.0;
        phase += dt * 8;
        const peck = Math.max(0, Math.sin(phase)) * 0.35; // quick downward dips
        headPivot.rotation.x = peck;
        // tiny body bob while scurrying
        body.position.y = 0.5 + (step > 0 ? Math.abs(Math.sin(phase)) * 0.04 : 0);
      },
    });
  }
  const chickenHomeX = 24, chickenHomeZ = 22;
  for (let i = 0; i < 4; i++) {
    makeChicken(
      chickenHomeX + (Math.random() - 0.5) * 6,
      chickenHomeZ + (Math.random() - 0.5) * 6
    );
  }

  // ---------------------------------------------------------------------------
  //  DOG  (1 near the keep, around 0, -24)
  //  Clear canine silhouette: tan body + distinct head + snout + perky dark
  //  ears + a curled/up tail + 4 dark legs. Scaled up so it reads as a dog.
  // ---------------------------------------------------------------------------
  function makeDog(x, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(dogBodyGeo, dogTanMat);
    body.position.y = 0.74;
    body.rotation.x = 0.08; // slight head-up posture
    g.add(body);
    // distinct head + a LARGE dark muzzle that clearly protrudes forward of
    // the tan head (the strongest "dog" read). Muzzle is big enough to read as
    // a snout from a distance, not a tiny dot.
    const head = new THREE.Mesh(dogHeadGeo, dogTanMat);
    head.position.set(0, 0.94, 0.78);
    g.add(head);
    const snout = new THREE.Mesh(dogSnoutGeo, dogDarkMat);
    snout.position.set(0, 0.8, 1.42);
    g.add(snout);
    // a lighter belly/chest under the body to break up the silhouette + a darker
    // patch atop the head (face mask) so the head reads as a face, not a block.
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.4, 0.5), chBodyMat,
    );
    chest.position.set(0, 0.56, 0.5);
    g.add(chest);
    // two flat dark ears angled outward (perky-flop) — reads as dog, not horns
    const earL = new THREE.Mesh(dogEarGeo, dogDarkMat);
    earL.position.set(-0.44, 1.26, 0.66);
    earL.rotation.z = 0.6;
    g.add(earL);
    const earR = new THREE.Mesh(dogEarGeo, dogDarkMat);
    earR.position.set(0.44, 1.26, 0.66);
    earR.rotation.z = -0.6;
    g.add(earR);
    // 4 dark legs, spread for a stable quad silhouette
    const legPositions = [[-0.4, 0.28], [0.4, 0.28], [-0.4, -0.28], [0.4, -0.28]];
    const legs = legPositions.map(([lx, lz]) => {
      const leg = new THREE.Mesh(dogLegGeo, dogDarkMat);
      leg.position.set(lx, 0.25, lz);
      g.add(leg);
      return leg;
    });
    // tail (tan) — wags
    const tail = new THREE.Mesh(tailGeo, dogTanMat);
    tail.position.set(0, 0.86, -0.78);
    g.add(tail);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.position.set(x, 0, z);

    const wander = makeWander(x, z, 9, 2.4, 0.05);
    let phase = Math.random() * Math.PI * 2;

    animals.push({
      mesh: g,
      update(dt, t) {
        const step = wander.update(dt);
        const yaw = wander.steer(g.position.x, g.position.z);
        g.position.x += Math.sin(yaw) * step;
        g.position.z += Math.cos(yaw) * step;
        g.rotation.y = yaw;
        phase += dt * 9;
        // trot: legs swing opposite phases
        for (let i = 0; i < legs.length; i++) {
          legs[i].position.y = 0.25 + Math.sin(phase + (i % 2) * Math.PI) * 0.06;
        }
        // tail wag — always, faster than the trot, wide sweep.
        tail.rotation.y = Math.sin(t * 14) * 0.8;
        tail.rotation.x = -0.4 + Math.sin(t * 14) * 0.14;
        // ears twitch.
        earL.rotation.z = -0.2 + Math.sin(t * 9) * 0.1;
        earR.rotation.z = 0.2 - Math.sin(t * 9 + 0.5) * 0.1;
      },
    });
  }
  makeDog(0, -24);

  // ---------------------------------------------------------------------------
  //  BIRDS  (6 overhead, circling high up, flapping V wings)
  //  Each flies its own circular orbit of varying radius/speed/height/phase.
  // ---------------------------------------------------------------------------
  const birdMat = new THREE.MeshLambertMaterial({ color: 0x3a3530 });
  function makeBird(centerX, centerZ, radius, height, speed, phaseOffset) {
    const g = new THREE.Group();
    // a small dark body at the centre so the bird reads as a body+wings, not a
    // pair of floating sticks
    const body = new THREE.Mesh(birdBodyGeo, birdBodyMat);
    g.add(body);
    // two wings angled into a V, spread wide (bigger so they read overhead)
    const wingL = new THREE.Mesh(wingGeo, birdMat);
    wingL.position.x = 0.6;
    g.add(wingL);
    const wingR = new THREE.Mesh(wingGeo, birdMat);
    wingR.position.x = -0.6;
    g.add(wingR);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });

    animals.push({
      mesh: g,
      update(dt, t) {
        const ang = t * speed + phaseOffset;
        g.position.set(
          centerX + Math.cos(ang) * radius,
          height + Math.sin(t * 0.6 + phaseOffset) * 1.5, // gentle altitude drift
          centerZ + Math.sin(ang) * radius
        );
        // face direction of travel (tangent)
        g.rotation.y = -ang + Math.PI / 2;
        // flap: oscillate the V angle (wing-angle oscillation)
        const flap = Math.sin(t * 7 + phaseOffset) * 0.6;
        wingL.rotation.z = 0.2 + flap;
        wingR.rotation.z = -0.2 - flap;
      },
    });
  }
  // flock circling over the village center, spread out
  for (let i = 0; i < 6; i++) {
    makeBird(
      (Math.random() - 0.5) * 20,        // orbit center offset
      (Math.random() - 0.5) * 20,
      20 + Math.random() * 18,            // orbit radius (wide loop)
      30 + Math.random() * 15,            // height y ~ 30-45
      0.06 + Math.random() * 0.05,        // slow angular speed
      (i / 6) * Math.PI * 2               // spread around the loop
    );
  }

  // ---------------------------------------------------------------------------
  //  Add everything & expose update
  // ---------------------------------------------------------------------------
  for (const a of animals) group.add(a.mesh);
  scene.add(group);

  function update(dt, t) {
    for (const a of animals) a.update(dt, t);
  }

  return { group, update };
}
