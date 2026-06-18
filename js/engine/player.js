// =============================================================================
//  PLAYER — first-person WASD + pointer-lock + collision (Minecraft feel)
//
//  PointerLockControls (r184) rotates the CAMERA on mouse-move; it does NOT
//  own the camera position. We move camera.position ourselves here, resolving
//  circle-vs-AABB collisions against registry.colliders so the player can't
//  walk through walls/buildings (axis-separated → wall sliding).
// =============================================================================

import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { PLAYER, VILLAGE } from '../config.js';
import { colliders } from './registry.js';

const UP = new THREE.Vector3(0, 1, 0);

export function createPlayer(camera, domElement) {
  const controls = new PointerLockControls(camera, domElement);
  controls.pointerSpeed = 0.9;

  const keys = Object.create(null);
  const onKeyDown = (e) => { keys[e.code] = true; };
  const onKeyUp   = (e) => { keys[e.code] = false; };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const eye = PLAYER.eyeHeight;
  const vel = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const move = new THREE.Vector3();
  let bobT = 0;

  // ---- collision: is a circle of radius r at (x,z) blocked? ----------------
  function blocked(x, z) {
    const r = PLAYER.radius;
    if (Math.abs(x) > VILLAGE.walkableHalf - r) return true;
    if (Math.abs(z) > VILLAGE.walkableHalf - r) return true;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  function update(dt) {
    if (!controls.isLocked) { vel.set(0, 0, 0); return; }

    // camera forward projected to XZ plane
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); else fwd.normalize();
    right.crossVectors(fwd, UP).normalize(); // +x when facing -z (north) → east = right

    const f = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
    const s = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);

    move.set(0, 0, 0)
      .addScaledVector(fwd, f)
      .addScaledVector(right, s);
    const moving = move.lengthSq() > 1e-4;
    if (moving) move.normalize();

    const running = keys['ShiftLeft'] || keys['ShiftRight'];
    const speed = (running ? PLAYER.runSpeed : PLAYER.walkSpeed) * (moving ? 1 : 0);

    // smooth velocity toward target
    const k = Math.min(1, PLAYER.accel * dt);
    vel.x += (move.x * speed - vel.x) * k;
    vel.z += (move.z * speed - vel.z) * k;

    // axis-separated movement → wall sliding
    const nx = camera.position.x + vel.x * dt;
    const nz = camera.position.z + vel.z * dt;
    if (!blocked(nx, camera.position.z)) camera.position.x = nx;
    else vel.x = 0;
    if (!blocked(camera.position.x, nz)) camera.position.z = nz;
    else vel.z = 0;

    // head-bob
    const horizSpeed = Math.hypot(vel.x, vel.z);
    if (horizSpeed > 0.1) bobT += dt * horizSpeed * 1.8;
    const bob = moving ? Math.sin(bobT * 2) * PLAYER.eyeBob : 0;
    camera.position.y = eye + bob;

    return { moving, running, speed: horizSpeed };
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }

  return { controls, update, dispose, get blocked() { return blocked; } };
}
