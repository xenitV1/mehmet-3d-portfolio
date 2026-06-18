// =============================================================================
//  BUILDINGS — medieval voxel generators + village assembler
//
//  Each generator returns a THREE.Group whose base sits on y=0 and is centered
//  on XZ. The assembler places them per the manifest, measures each with a
//  world-space Box3, registers an XZ collider (footprint) and an invisible
//  interaction hitbox (raycast target tagged with userData.id).
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, addBlock, shadowify } from '../config.js';
import { addCollider, addTrigger } from '../engine/registry.js';
import { BUILDINGS } from '../data/village.js';

const TAU = Math.PI * 2;

// Bake a building group into ONE merged mesh (~20 draw calls → 1).
// The village is static, so merging is a big perf win with zero visual change.
function bakeGroup(group) {
  group.updateMatrixWorld(true);
  const geos = [], mats = [];
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);   // bake the group's translate/rotate into vertices
    geos.push(g);
    mats.push(o.material);
  });
  if (geos.length < 2) return group;
  let merged = null;
  try { merged = mergeGeometries(geos, true); } catch (e) { merged = null; }
  if (!merged) return group;         // attribute mismatch → keep the group as-is
  for (const g of geos) g.dispose();
  const mesh = new THREE.Mesh(merged, mats);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// small helper: crenellation row along a wall top
function merlons(group, w, mat, x, y, z, rotY = 0) {
  const n = Math.max(2, Math.round(w));
  for (let i = 0; i < n; i++) {
    const m = addBlock(group, 0.6, 0.7, 0.6, mat, x - w / 2 + i * (w / (n - 1)) - 0, y, z);
    m.rotation.y = rotY;
  }
}

// ============================================================================
//  GENERATORS  (one per `type` in the manifest)
// ============================================================================

function g_keep() {
  const M = materials();
  const g = new THREE.Group();
  // main body
  addBlock(g, 11, 9, 11, M.stone, 0, 0, 0);
  addBlock(g, 10.4, 8.6, 10.4, M.stoneLite, 0, 0.2, 0); // inset face
  // corner towers
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addBlock(g, 3, 12, 3, M.stoneDark, sx * 5.5, 0, sz * 5.5);
    addBlock(g, 3.4, 1, 3.4, M.stone, sx * 5.5, 11.5, sz * 5.5); // cap
    merlons(g, 3, M.stone, sx * 5.5 - 1.2, 12.4, sz * 5.5);
    merlons(g, 3, M.stone, sx * 5.5 + 1.2, 12.4, sz * 5.5);
  }
  // battlement top
  addBlock(g, 11.4, 1, 11.4, M.stoneDark, 0, 9, 0);
  merlons(g, 9, M.stone, 0, 10, -5.6);
  merlons(g, 9, M.stone, 0, 10, 5.6);
  // grand door (gold)
  addBlock(g, 3, 4.2, 0.4, M.timber, 0, 0, 5.6);
  addBlock(g, 2.4, 3.4, 0.5, M.goldGlow, 0, 0.2, 5.7);
  // windows
  for (const sx of [-3, 3]) addBlock(g, 1, 1.6, 0.3, M.water, sx, 4, 5.55);
  // banner pole + flag (the ONE saturated accent)
  addBlock(g, 0.25, 4, 0.25, M.wood, 0, 10, 0);
  const flag = addBlock(g, 2.4, 1.4, 0.1, M.goldGlow, 1.3, 12.5, 0);
  // inner glow (a torch)
  return shadowify(g);
}

function g_well() {
  const M = materials();
  const g = new THREE.Group();
  // stone ring
  addBlock(g, 4, 1, 4, M.stone, 0, 0, 0);
  addBlock(g, 3, 1.6, 3, M.water, 0, 0.6, 0); // water
  // wooden posts + roof
  for (const [sx, sz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    addBlock(g, 0.4, 4, 0.4, M.wood, sx, 1, sz);
  }
  // peaked roof
  const roof = addBlock(g, 5, 1.4, 5, M.thatch, 0, 5, 0);
  roof.rotation.y = Math.PI / 4;
  const cap = addBlock(g, 1, 1.2, 1, M.thatchDark, 0, 6, 0);
  cap.geometry = cap.geometry; // noop
  return shadowify(g);
}

function g_scriptorium() {
  const M = materials();
  const g = new THREE.Group();
  timberFrame(g, 7, 5, 6, M);
  // tall windows
  for (const sx of [-2, 2]) addBlock(g, 1.2, 2.4, 0.2, M.water, sx, 1.6, 3.05);
  addBlock(g, 2, 2.4, 0.2, M.water, 0, 1.6, -3.05);
  // door
  addBlock(g, 1.6, 3, 0.3, M.wood, -1.8, 0, 3.05);
  // scroll sign
  addBlock(g, 0.2, 3, 0.2, M.wood, 3, 4, 3.05);
  addBlock(g, 1.6, 1, 0.25, M.daub, 3, 5.6, 3.05);
  peakedRoof(g, 7, 6, M.thatchDark, 5);
  return shadowify(g);
}

function g_market() {
  const M = materials();
  const g = new THREE.Group();
  // 3 stalls in a row facing -z (the open side)
  for (let i = -1; i <= 1; i++) {
    const cx = i * 4;
    // posts
    for (const [px, pz] of [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]]) {
      addBlock(g, 0.3, 3, 0.3, M.wood, cx + px, 0, pz);
    }
    // counter
    addBlock(g, 3, 1.2, 1.2, M.plank, cx, 0, 0.4);
    // striped awning (gold accent)
    addBlock(g, 3.4, 0.4, 2.4, i === 0 ? M.goldGlow : M.tile, cx, 3, 0);
    // goods crate
    addBlock(g, 0.9, 0.9, 0.9, M.timber, cx, 1.2, 0.4);
    addBlock(g, 0.9, 0.9, 0.9, M.daubRed, cx + 0.6, 1.2, 0.2);
  }
  // gold star piles (the open-source "harvest") in front
  for (let i = 0; i < 6; i++) {
    const sx = -5 + (i % 3) * 2, sz = -2 - Math.floor(i / 3) * 1.2;
    addBlock(g, 0.5, 0.5, 0.5, M.goldGlow, sx, 0.7, sz);
  }
  return shadowify(g);
}

function g_tavern() {
  const M = materials();
  const g = new THREE.Group();
  timberFrame(g, 8, 6, 7, M, true); // 2-story
  // door
  addBlock(g, 1.8, 3, 0.3, M.timber, 0, 0, 3.55);
  // windows with warm glow
  for (const sx of [-2.4, 2.4]) addBlock(g, 1.2, 1.2, 0.2, M.ember, sx, 1.4, 3.55);
  for (const sx of [-2.4, 2.4]) addBlock(g, 1, 1, 0.2, M.ember, sx, 4.2, 3.55);
  // mug sign
  addBlock(g, 0.2, 3, 0.2, M.wood, 3.4, 4, 3.55);
  addBlock(g, 1.2, 1.2, 0.25, M.goldGlow, 3.4, 5.6, 3.55);
  // chimney
  addBlock(g, 1.4, 8, 1.4, M.stone, 3, 0, -2.5);
  peakedRoof(g, 8, 7, M.tile, 6);
  return shadowify(g);
}

function g_warehouse() {
  const M = materials();
  const g = new THREE.Group();
  // long low storehouse
  addBlock(g, 10, 5, 7, M.plank, 0, 0, 0);
  addBlock(g, 10.4, 5.2, 7.4, M.stone, 0, -0.1, 0); // stone base ring
  addBlock(g, 9.6, 4.4, 6.6, M.plank, 0, 0.2, 0);
  // big double doors
  addBlock(g, 3.5, 3.6, 0.3, M.timber, 0, 0, 3.55);
  addBlock(g, 0.2, 3.6, 0.3, M.wood, -0.1, 0, 3.6);
  // crates & barrels stacked outside
  for (let i = 0; i < 5; i++) {
    const sx = -4 + i * 1.6;
    addBlock(g, 1.1, 1.1, 1.1, M.timber, sx, 0.55, 4.2);
    if (i % 2 === 0) addBlock(g, 1, 1, 1, M.wood, sx + 0.5, 1.6, 4.4);
  }
  // flat or low pitched roof
  addBlock(g, 10.6, 0.6, 7.6, M.shingle, 0, 5, 0);
  return shadowify(g);
}

function g_counting() {
  const M = materials();
  const g = new THREE.Group();
  timberFrame(g, 7, 5, 6, M);
  addBlock(g, 1.6, 3, 0.3, M.wood, -1.6, 0, 3.05);
  for (const sx of [-2.4, 0.8, 2.6]) addBlock(g, 1, 1.2, 0.2, M.ember, sx, 1.6, 3.05);
  // ledger/abacus spike on roof
  addBlock(g, 0.3, 1.6, 0.3, M.wood, 2.5, 5, 0);
  peakedRoof(g, 7, 6, M.tileDark, 5);
  return shadowify(g);
}

function g_washhouse() {
  const M = materials();
  const g = new THREE.Group();
  addBlock(g, 8, 4.5, 6, M.stone, 0, 0, 0);
  addBlock(g, 7.6, 4, 5.6, M.stoneLite, 0, 0.2, 0);
  // big opening
  addBlock(g, 4, 3.2, 0.2, M.water, 0, 0.6, 3.05);
  // chimney (steam)
  addBlock(g, 1.4, 7, 1.4, M.stoneDark, 2.8, 0, -2.2);
  // washtubs outside
  for (let i = 0; i < 3; i++) {
    const sx = -3 + i * 2.6;
    addBlock(g, 1.4, 1, 1.4, M.wood, sx, 0, 4);
    addBlock(g, 1.1, 0.4, 1.1, M.water, sx, 0.9, 4);
  }
  addBlock(g, 8.6, 0.5, 6.6, M.shingle, 0, 4.5, 0);
  return shadowify(g);
}

function g_watchtower() {
  const M = materials();
  const g = new THREE.Group();
  addBlock(g, 4, 16, 4, M.stoneDark, 0, 0, 0);
  addBlock(g, 3.6, 15.6, 3.6, M.stone, 0, 0.2, 0);
  // battlement
  addBlock(g, 4.8, 1, 4.8, M.stoneDark, 0, 16, 0);
  merlons(g, 4, M.stone, 0, 17, -1.8);
  merlons(g, 4, M.stone, 0, 17, 1.8);
  merlons(g, 4, M.stone, -1.8, 17, 0);
  merlons(g, 4, M.stone, 1.8, 17, 0);
  // window slits
  addBlock(g, 0.4, 1.4, 0.2, M.water, 0, 8, 2.05);
  addBlock(g, 0.4, 1.4, 0.2, M.water, 0, 12, 2.05);
  // door
  addBlock(g, 1.4, 2.6, 0.3, M.timber, 0, 0, 2.05);
  // flag pole + pennant
  addBlock(g, 0.2, 3, 0.2, M.wood, 0, 17.5, 0);
  addBlock(g, 1.4, 1, 0.1, M.goldGlow, 0.8, 19.5, 0);
  return shadowify(g);
}

function g_workshop() {
  const M = materials();
  const g = new THREE.Group();
  // back walls (open front facing +z)
  addBlock(g, 7, 4, 0.5, M.plank, 0, 0, -3);
  addBlock(g, 0.5, 4, 6, M.plank, -3.4, 0, 0);
  addBlock(g, 0.5, 4, 6, M.plank, 3.4, 0, 0);
  // posts at front
  for (const sx of [-3.4, 3.4]) addBlock(g, 0.4, 4.5, 0.4, M.timber, sx, 0, 3);
  // roof (sloped look via flat)
  addBlock(g, 7.6, 0.5, 6.6, M.shingle, 0, 4.2, 0);
  // forge furnace (glow)
  addBlock(g, 1.6, 2, 1.6, M.stoneDark, -1.8, 0, 0);
  addBlock(g, 0.9, 0.9, 0.9, M.fire, -1.8, 1.6, 0);
  // anvil
  addBlock(g, 0.8, 1, 0.8, M.stoneDark, 1.4, 0, 1.4);
  addBlock(g, 1.4, 0.4, 0.8, M.stoneDark, 1.4, 1, 1.4);
  return shadowify(g);
}

function g_shrine() {
  const M = materials();
  const g = new THREE.Group();
  // nave
  addBlock(g, 6, 5, 8, M.stone, 0, 0, 0);
  addBlock(g, 5.4, 4.6, 7.4, M.stoneLite, 0, 0.2, 0);
  // round-ish apse (just a block)
  addBlock(g, 4, 5, 3, M.stone, 0, 0, -4.5);
  // door
  addBlock(g, 1.8, 3, 0.3, M.timber, 0, 0, 4.05);
  for (const sx of [-1.6, 1.6]) addBlock(g, 0.8, 2, 0.2, M.water, sx, 1.6, 4.05);
  // bell tower
  addBlock(g, 2.4, 9, 2.4, M.stone, 0, 0, 4.6);
  addBlock(g, 2.8, 0.8, 2.8, M.stoneDark, 0, 9, 4.6);
  merlons(g, 2.4, M.stone, 0, 9.8, 4.6);
  // cross/spire
  addBlock(g, 0.25, 2.4, 0.25, M.goldGlow, 0, 9.8, 4.6);
  addBlock(g, 1, 0.2, 0.2, M.goldGlow, 0, 10.6, 4.6);
  // roof
  peakedRoof(g, 6, 8, M.tileDark, 5);
  return shadowify(g);
}

function g_townhall() {
  const M = materials();
  const g = new THREE.Group();
  addBlock(g, 10, 7, 8, M.stone, 0, 0, 0);
  timberFrame(g, 9.4, 6.6, 7.4, M, false, 0.2);
  // grand entrance
  addBlock(g, 3.4, 4, 0.3, M.timber, 0, 0, 4.05);
  addBlock(g, 0.2, 4, 0.3, M.wood, -0.1, 0, 4.1);
  // columns
  for (const sx of [-3, 3]) addBlock(g, 0.8, 5, 0.8, M.stoneLite, sx, 0, 4.4);
  // clock/banner
  addBlock(g, 1.4, 1.4, 0.3, M.goldGlow, 0, 5, 4.05);
  addBlock(g, 10.6, 1, 8.6, M.shingle, 0, 7, 0);
  addBlock(g, 10.8, 0.5, 8.8, M.stoneDark, 0, 7.8, 0);
  return shadowify(g);
}

function g_house() {
  const M = materials();
  const g = new THREE.Group();
  const palette = [M.daub, M.daubRed, M.plank, M.stoneLite];
  const wall = palette[Math.floor(rand() * palette.length)];
  addBlock(g, 5, 4, 5, wall, 0, 0, 0);
  // timber corners
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addBlock(g, 0.6, 4, 0.6, M.timber, sx * 2.2, 0, sz * 2.2);
  }
  // door + window
  addBlock(g, 1.2, 2.2, 0.25, M.wood, -0.8, 0, 2.55);
  addBlock(g, 1, 1, 0.2, M.ember, 1.4, 1.4, 2.55);
  // chimney
  addBlock(g, 0.8, 5, 0.8, M.stone, 1.6, 0, -1.6);
  peakedRoof(g, 5.6, 5.6, Math.random() < 0.5 ? M.thatch : M.shingle, 4);
  return shadowify(g);
}

// ============================================================================
//  Shared sub-builders
// ============================================================================
function timberFrame(g, w, h, d, M, twoStory = false, y0 = 0) {
  addBlock(g, w, h, d, M.daub, 0, y0, 0);
  // horizontal beams
  addBlock(g, w + 0.2, 0.4, d + 0.2, M.timber, 0, y0, 0);
  addBlock(g, w + 0.2, 0.4, d + 0.2, M.timber, 0, y0 + h - 0.4, 0);
  if (twoStory) addBlock(g, w + 0.2, 0.4, d + 0.2, M.timber, 0, y0 + h / 2, 0);
  // vertical corner beams
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addBlock(g, 0.4, h, 0.4, M.timber, sx * (w / 2 - 0.2), y0, sz * (d / 2 - 0.2));
  }
}

function peakedRoof(g, w, d, mat, baseY) {
  // a stepped pyramid-ish roof from 3 stacked slabs
  addBlock(g, w + 0.6, 0.8, d + 0.6, mat, 0, baseY, 0);
  addBlock(g, w, 0.8, d, mat, 0, baseY + 0.8, 0);
  addBlock(g, w - 1.2, 0.8, d - 1.2, mat, 0, baseY + 1.6, 0);
  addBlock(g, 1, 1, 1, mat, 0, baseY + 2.4, 0);
}

// deterministic-ish rand per call (Math.random allowed at build time)
let _seed = 1337;
function rand() { _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; }

// ============================================================================
//  ASSEMBLER — place every manifest building, register colliders + triggers
// ============================================================================
const BUILDERS = {
  keep: g_keep, well: g_well, scriptorium: g_scriptorium, market: g_market,
  tavern: g_tavern, warehouse: g_warehouse, counting: g_counting, washhouse: g_washhouse,
  watchtower: g_watchtower, workshop: g_workshop, shrine: g_shrine, townhall: g_townhall,
  house: g_house,
};

export function assembleVillage(scene) {
  const box = new THREE.Box3();
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

  for (const b of BUILDINGS) {
    const build = BUILDERS[b.type] || g_house;
    const group = build();
    group.position.set(b.pos[0], 0, b.pos[1]);
    group.rotation.y = (b.rot || 0) * Math.PI / 180;
    const obj = bakeGroup(group);   // merge into one mesh (identity transform baked in)
    scene.add(obj);

    // measure world-space AABB → collider (XZ) + hitbox (raycast target)
    box.setFromObject(obj);
    addCollider({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });

    const w = box.max.x - box.min.x;
    const h = box.max.y - box.min.y;
    const d = box.max.z - box.min.z;
    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
    hitbox.position.set((box.min.x + box.max.x) / 2, h / 2, (box.min.z + box.max.z) / 2);
    hitbox.userData = { id: b.id, kind: 'building', title: b.title };
    scene.add(hitbox);
    addTrigger(hitbox);
  }
}
