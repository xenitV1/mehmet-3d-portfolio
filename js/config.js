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
//     accent: GOLD #E8B84B, used for stars/accents). Lambert materials only.
//     Tuned for a warm golden-hour mood: richer earth tones, deeper timber,
//     warmer terracotta, and a hazy amber sky that reads as late afternoon. --
export const PALETTE = {
  // ground
  grassA:    0x5a7530,
  grassB:    0x6a8438,
  dirt:      0x6a4626,
  path:      0xb2966a,
  sand:      0xc3a86a,
  rock:      0x7a7264,
  // masonry
  stone:     0x847c6f,
  stoneDark: 0x544e43,
  stoneLite: 0x958d7e,
  // timber-frame (wattle & daub)
  daub:      0xe0cd9f,
  daubRed:   0xb06448,
  timber:    0x402a18,   // dark brown structural beams
  wood:      0x684625,
  woodLite:  0x845c34,
  plank:     0x74502c,
  // roofs
  thatch:    0xa87a34,
  thatchDark:0x845c28,
  tile:      0x9a3a2a,   // terracotta
  tileDark:  0x76291e,
  shingle:   0x563d24,
  // water / special
  water:     0x2c5a68,
  moss:      0x466631,
  // accents
  gold:      0xe8b84b,   // the ONE saturated accent (stars, banners)
  fire:      0xff8c2b,
  ember:     0xffd27a,
  // organic
  leaves:    0x3b5a24,
  leavesDark:0x2f4a1c,
  trunk:     0x443020,
  sky:       0xcab48a,   // warm hazy golden-hour sky (matches fog)
  fog:       0xcab48a,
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
