// =============================================================================
//  MEHMET'İN KÖYÜ — Ambient Wildlife
//  Additive effect module: low-poly voxel animals that make the village feel
//  alive. Everything animates in update(dt, t). No new lights, no Clock.
//
//  Animals (modest counts, shared geometry/material per type):
//    - ~6 sheep   : flock wandering the SE meadow corner (around +44, +44)
//    - ~4 chickens: pecking near tavern/houses (around +24, +22)
//    - 1 dog      : trotting a loose loop near the keep (around  0, -24)
//    - ~6 birds   : circling high overhead (y ~ 30-45), flapping V shapes
//
//  All kept inside the palisade (|x|,|z| < 56), ground at y=0. Each animal
//  mesh casts a shadow so it lands on the grass. r184-safe.
// =============================================================================

import * as THREE from 'three';
import { materials } from '../config.js';

export function create(scene) {
  const MAT = materials();
  const group = new THREE.Group();
  const animals = [];

  // ---------------------------------------------------------------------------
  //  Shared geometry & material (reused across all animals of a type)
  // ---------------------------------------------------------------------------
  const sheepBodyGeo = new THREE.BoxGeometry(1.2, 0.8, 0.7);
  const sheepHeadGeo = new THREE.BoxGeometry(0.4, 0.45, 0.4);
  const legGeo       = new THREE.BoxGeometry(0.14, 0.4, 0.14);
  const woolGeo      = new THREE.BoxGeometry(1.0, 0.25, 0.55);

  const chickenBodyGeo = new THREE.BoxGeometry(0.3, 0.3, 0.4);
  const chickenHeadGeo = new THREE.BoxGeometry(0.2, 0.22, 0.2);
  const beakGeo        = new THREE.BoxGeometry(0.08, 0.06, 0.12);
  const combGeo        = new THREE.BoxGeometry(0.06, 0.1, 0.16);

  const dogBodyGeo = new THREE.BoxGeometry(0.9, 0.5, 0.45);
  const dogHeadGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
  const dogLegGeo  = new THREE.BoxGeometry(0.13, 0.35, 0.13);
  const tailGeo    = new THREE.BoxGeometry(0.12, 0.12, 0.3);

  // Birds: two angled boxes forming a V (the wings).
  const wingGeo = new THREE.BoxGeometry(0.7, 0.05, 0.18);

  // ---------------------------------------------------------------------------
  //  Wander helper — a tiny finite-state wanderer that drifts, pauses, and
  //  steers back toward a home point so flocks stay in their meadow.
  // ---------------------------------------------------------------------------
  function makeWander(homeX, homeZ, radius, speed, pauseChance) {
    return {
      homeX, homeZ, radius,
      speed,
      // current heading
      dir: Math.random() * Math.PI * 2,
      // time until next decision
      timer: Math.random() * 2,
      // paused (not moving) until this runs out
      pause: 0,
      pauseChance,
      // facing yaw, smoothed
      yaw: Math.random() * Math.PI * 2,
      update(dt) {
        this.timer -= dt;
        if (this.pause > 0) {
          this.pause -= dt;
          return 0;                       // standing still
        }
        if (this.timer <= 0) {
          this.timer = 1.2 + Math.random() * 2.5;
          // occasionally pause to graze/peck
          if (Math.random() < this.pauseChance) {
            this.pause = 0.8 + Math.random() * 2.0;
            return 0;
          }
          this.dir = Math.random() * Math.PI * 2;
        }
        return this.speed * dt;           // distance to travel this frame
      },
      // steer heading: blend toward a vector pointing home when far out
      steer(x, z) {
        const dx = this.homeX - x;
        const dz = this.homeZ - z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        let targetDir = this.dir;
        if (dist > this.radius) {
          targetDir = Math.atan2(dx, dz); // head back toward home center
        }
        // smooth-turn current yaw toward targetDir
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
  // ---------------------------------------------------------------------------
  function makeSheep(x, z) {
    const g = new THREE.Group();
    // body (white/daub woolly)
    const body = new THREE.Mesh(sheepBodyGeo, MAT.daub);
    body.position.y = 0.55;
    g.add(body);
    // subtle wool bob on top
    const wool = new THREE.Mesh(woolGeo, MAT.daub);
    wool.position.set(0, 1.0, 0);
    g.add(wool);
    // dark head
    const head = new THREE.Mesh(sheepHeadGeo, MAT.stoneDark);
    head.position.set(0, 0.62, 0.5);
    g.add(head);
    // four legs
    const legPositions = [[-0.42, 0.28], [0.42, 0.28], [-0.42, -0.28], [0.42, -0.28]];
    const legs = legPositions.map(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, MAT.stoneDark);
      leg.position.set(lx, 0.2, lz);
      g.add(leg);
      return leg;
    });
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.position.set(x, 0, z);

    const wander = makeWander(x, z, 7, 0.9, 0.25);
    let phase = Math.random() * Math.PI * 2;

    animals.push({
      mesh: g,
      update(dt, t) {
        const step = wander.update(dt);
        const yaw = wander.steer(g.position.x, g.position.z);
        g.position.x += Math.sin(yaw) * step;
        g.position.z += Math.cos(yaw) * step;
        g.rotation.y = yaw;
        // gentle wool bob + leg shuffle while moving
        phase += dt * 6;
        const moving = step > 0 ? 1 : 0;
        wool.position.y = 1.0 + Math.sin(phase) * 0.03;
        for (let i = 0; i < legs.length; i++) {
          legs[i].position.y = 0.2 + (moving ? Math.sin(phase + i * 1.6) * 0.04 : 0);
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
  // ---------------------------------------------------------------------------
  function makeChicken(x, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(chickenBodyGeo, MAT.daub);
    body.position.y = 0.28;
    g.add(body);
    const head = new THREE.Mesh(chickenHeadGeo, MAT.daub);
    head.position.set(0, 0.5, 0.12);
    g.add(head);
    const beak = new THREE.Mesh(beakGeo, MAT.tileDark);
    beak.position.set(0, 0.46, 0.26);
    g.add(beak);
    const comb = new THREE.Mesh(combGeo, MAT.tile); // red comb
    comb.position.set(0, 0.64, 0.12);
    g.add(comb);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.position.set(x, 0, z);

    const wander = makeWander(x, z, 5, 1.6, 0.4); // chickens scurry & peck a lot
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
        // pecking: head & beak bob down periodically
        peakTimer -= dt;
        if (peakTimer <= 0) peakTimer = 1.0 + Math.random() * 2.0;
        phase += dt * 8;
        const peck = Math.max(0, Math.sin(phase)) * 0.12; // quick downward dips
        head.position.y = 0.5 - peck;
        beak.position.y = 0.46 - peck;
        comb.position.y = 0.64 - peck * 0.5;
        // tiny body bob while scurrying
        body.position.y = 0.28 + (step > 0 ? Math.abs(Math.sin(phase)) * 0.03 : 0);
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
  //  DOG  (1 near the keep, around 0, -24, trotting a loose loop + tail wag)
  // ---------------------------------------------------------------------------
  function makeDog(x, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(dogBodyGeo, MAT.wood);
    body.position.y = 0.45;
    g.add(body);
    const head = new THREE.Mesh(dogHeadGeo, MAT.woodLite);
    head.position.set(0, 0.5, 0.45);
    g.add(head);
    const legPositions = [[-0.3, 0.15], [0.3, 0.15], [-0.3, -0.15], [0.3, -0.15]];
    const legs = legPositions.map(([lx, lz]) => {
      const leg = new THREE.Mesh(dogLegGeo, MAT.timber);
      leg.position.set(lx, 0.18, lz);
      g.add(leg);
      return leg;
    });
    const tail = new THREE.Mesh(tailGeo, MAT.woodLite);
    tail.position.set(0, 0.5, -0.5);
    g.add(tail);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.position.set(x, 0, z);

    const wander = makeWander(x, z, 9, 2.4, 0.05); // trots, rarely stops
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
          legs[i].position.y = 0.18 + Math.sin(phase + (i % 2) * Math.PI) * 0.05;
        }
        // tail wag — always, faster than the trot
        tail.rotation.y = Math.sin(t * 14) * 0.6;
        tail.rotation.x = -0.3 + Math.sin(t * 14) * 0.1;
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
    // two wings angled into a shallow V
    const wingL = new THREE.Mesh(wingGeo, birdMat);
    wingL.position.x = 0.36;
    g.add(wingL);
    const wingR = new THREE.Mesh(wingGeo, birdMat);
    wingR.position.x = -0.36;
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
        // flap: oscillate the V angle
        const flap = Math.sin(t * 7 + phaseOffset) * 0.5;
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
