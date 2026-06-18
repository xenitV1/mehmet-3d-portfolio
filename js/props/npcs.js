// =============================================================================
//  NPCS — voxel villagers with wander AI, walk animation + floating name labels
//
//  Each NPC is a blocky person. A hitbox CHILD mesh carries userData.id so the
//  interaction raycaster picks them up (and follows them as they wander).
//  createNPCs() returns [{ group, update(dt) }] — main reads group.position
//  for the minimap.
// =============================================================================

import * as THREE from 'three';
import { materials } from '../config.js';
import { VILLAGE } from '../config.js';
import { addTrigger } from '../engine/registry.js';
import { NPCS } from '../data/village.js';

const TONE_MAT = {
  gold: 'goldGlow', wood: 'plank', red: 'tile', green: 'moss', blue: 'water',
};

function makeLabel(text) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(28,20,12,0.78)';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = '#e8b84b'; ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, cv.width - 4, cv.height - 4);
  ctx.fillStyle = '#f4e3bc';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cv.width / 2, cv.height / 2 + 1);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true }));
  spr.scale.set(3.2, 0.8, 1);
  return spr;
}

function buildVillager(n) {
  const M = materials();
  const g = new THREE.Group();
  const toneMat = M[TONE_MAT[n.tone] || 'plank'];

  // legs
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.4), M.wood);
  legL.position.set(-0.26, 0.55, 0); legL.castShadow = true;
  const legR = legL.clone(); legR.position.x = 0.26;
  g.add(legL, legR);
  // torso (tunic)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.6), toneMat);
  torso.position.y = 1.6; torso.castShadow = true; g.add(torso);
  // arms
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.2, 0.4), toneMat);
  armL.position.set(-0.74, 1.6, 0); armL.castShadow = true;
  const armR = armL.clone(); armR.position.x = 0.74;
  g.add(armL, armR);
  // head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), M.daub);
  head.position.y = 2.7; head.castShadow = true; g.add(head);
  // hair / hat
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.35, 0.98), M.timber);
  hair.position.y = 3.15; g.add(hair);
  // face hint (eyes)
  const eye = new THREE.MeshBasicMaterial({ color: 0x2a1a0e });
  for (const sx of [-0.18, 0.18]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), eye);
    e.position.set(sx, 2.78, 0.46); g.add(e);
  }

  g.add(legL, legR); // already added; ensure
  g.userData.legs = [legL, legR];
  g.userData.arms = [armL, armR];

  // name label
  const label = makeLabel(n.name);
  label.position.y = 3.9;
  g.add(label);

  // interaction hitbox (child → follows the NPC)
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 3.2, 1.2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitbox.position.y = 1.6;
  hitbox.userData = { id: n.id, kind: 'npc', title: n.name };
  g.add(hitbox);

  return g;
}

export function createNPCs(scene) {
  const npcs = [];
  for (const n of NPCS) {
    const g = buildVillager(n);
    g.position.set(n.pos[0], 0, n.pos[1]);
    g.rotation.y = Math.PI; // face the player area by default
    scene.add(g);

    // register the hitbox (child of group) as a trigger
    g.traverse((o) => { if (o.userData.id === n.id) addTrigger(o); });

    // wander state
    const home = new THREE.Vector2(n.pos[0], n.pos[1]);
    const radius = n.wander || 2;
    const state = { target: home.clone(), idle: 1 + Math.random() * 2, phase: Math.random() * 6, speed: 1.4 };

    const update = (dt) => {
      // simple state machine: idle → pick target → walk → repeat
      if (state.idle > 0) {
        state.idle -= dt;
        if (state.idle <= 0) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * radius;
          state.target.set(home.x + Math.cos(a) * r, home.y + Math.sin(a) * r);
        }
      } else {
        const dx = state.target.x - g.position.x;
        const dz = state.target.y - g.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.3) {
          state.idle = 1.5 + Math.random() * 2.5;
        } else {
          const vx = (dx / dist) * state.speed;
          const vz = (dz / dist) * state.speed;
          const nx = THREE.MathUtils.clamp(g.position.x + vx * dt, -VILLAGE.walkableHalf, VILLAGE.walkableHalf);
          const nz = THREE.MathUtils.clamp(g.position.z + vz * dt, -VILLAGE.walkableHalf, VILLAGE.walkableHalf);
          g.position.x = nx; g.position.z = nz;
          g.rotation.y = Math.atan2(vx, vz);
          state.phase += dt * 8;
        }
      }
      // walk animation (leg/arm swing); stronger when moving
      const moving = state.idle <= 0;
      const swing = moving ? Math.sin(state.phase) * 0.5 : Math.sin(state.phase * 0.2) * 0.04;
      const [legL, legR] = g.userData.legs;
      const [armL, armR] = g.userData.arms;
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing; armR.rotation.x = swing;
      // idle breathing
      g.position.y = moving ? 0 : Math.abs(Math.sin(state.phase * 0.3)) * 0.04;
    };

    npcs.push({ group: g, update });
  }
  return npcs;
}
