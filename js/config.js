// =============================================================================
//  MEHMET'İN KÖYÜ — Global configuration & shared conventions
//  Three.js r184 · Voxel medieval village portfolio
//
//  This file is the SINGLE SOURCE OF TRUTH for sizes, colors and physics.
//  Every module (world, buildings, npcs, player, interaction) imports from here.
//  DO NOT hardcode voxel size or palette colors elsewhere.
// =============================================================================

import * as THREE from 'three';

// --- Grid ---------------------------------------------------------------------
// 1 voxel = 1 world unit. Every block is a 1x1x1 cube positioned on integer
// coords. Buildings are assembled from these voxels (BoxGeometry 1x1x1).
export const VOXEL = 1;

// --- Village bounds (the palisade encloses this area) ------------------------
export const VILLAGE = {
  half: 62,                 // walls span -62..+62 on X and Z
  walkableHalf: 58,         // player clamped inside this
};

// --- Player physics -----------------------------------------------------------
export const PLAYER = {
  eyeHeight: 1.7,           // camera Y (flat ground at y=0)
  radius: 0.45,             // collision capsule radius (XZ)
  walkSpeed: 5.2,           // units / second
  runSpeed: 9.0,            // units / second (hold Shift)
  accel: 12,                // how fast we reach target speed
  eyeBob: 0.06,             // head-bob amplitude
};

// --- Interaction --------------------------------------------------------------
export const INTERACT = {
  reach: 9,                 // max distance (units) to trigger an object
  promptCooldown: 0,        // seconds between prompt changes
};

// --- Color palette (medieval, slightly desaturated — only ONE saturated
//     accent: GOLD #E8B84B, used for stars/accents). Lambert materials only. --
export const PALETTE = {
  // ground
  grassA:    0x5f7d36,
  grassB:    0x6f8c3e,
  dirt:      0x6b4a2b,
  path:      0xb09a72,
  sand:      0xb39a63,
  rock:      0x7d7569,
  // masonry
  stone:     0x8a8275,
  stoneDark: 0x5c564b,
  stoneLite: 0x9b9384,
  // timber-frame (wattle & daub)
  daub:      0xd8c6a0,
  daubRed:   0xb46a4a,
  timber:    0x4a321f,   // dark brown structural beams
  wood:      0x6e4a2a,
  woodLite:  0x8a623a,
  plank:     0x7a542f,
  // roofs
  thatch:    0xa07b38,
  thatchDark:0x7e5f2a,
  tile:      0x8a3b2e,   // terracotta
  tileDark:  0x6e2c22,
  shingle:   0x5a4127,
  // water / special
  water:     0x2f5d6b,
  moss:      0x4a6b35,
  // accents
  gold:      0xe8b84b,   // the ONE saturated accent (stars, banners)
  fire:      0xff8c2b,
  ember:     0xffd27a,
  // organic
  leaves:    0x3f6128,
  leavesDark:0x33501f,
  trunk:     0x4a3522,
  sky:       0xbcd0d6,   // hazy medieval sky (matches fog)
  fog:       0xbcd0d6,
};

// --- Convenience: build a Lambert material (cheap, lit, casts/receives shadow)
let _matCache = null;
export function materials() {
  if (_matCache) return _matCache;
  const MAT = {};
  for (const [key, hex] of Object.entries(PALETTE)) {
    MAT[key] = new THREE.MeshLambertMaterial({ color: hex });
  }
  // a few special materials
  MAT.fire = new THREE.MeshBasicMaterial({ color: PALETTE.fire });
  MAT.goldGlow = new THREE.MeshStandardMaterial({
    color: PALETTE.gold, emissive: PALETTE.gold, emissiveIntensity: 0.35,
    roughness: 0.4, metalness: 0.3,
  });
  _matCache = MAT;
  return MAT;
}

// --- Helpers used across modules ---------------------------------------------
// Reusable unit-cube geometry (1x1x1). Never create more BoxGeometry(1,1,1).
export const VOXEL_GEO = new THREE.BoxGeometry(VOXEL, VOXEL, VOXEL);

// Make a voxel box mesh of given integer-ish size, anchored so its BASE sits
// on y=0 and it is centered on XZ. Returns a Mesh (NOT added to scene).
//   size = {w, h, d}   mat = a material
export function block(w, h, d, mat) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.y = h / 2;          // base on ground
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Add a child block to a group at a local position (base on ground at y=ly).
export function addBlock(group, w, h, d, mat, x, y, z) {
  const m = block(w, h, d, mat);
  m.position.set(x, y + h / 2, z);
  group.add(m);
  return m;
}

// Enable shadow casting/receiving on every mesh in a group.
export function shadowify(group, cast = true, receive = true) {
  group.traverse((o) => {
    if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; }
  });
  return group;
}
