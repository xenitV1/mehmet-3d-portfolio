// =============================================================================
//  BUILDINGS — medieval voxel generators + village assembler
//
//  Each generator returns a THREE.Group whose base sits on y=0 and is centered
//  on XZ. The assembler places them per the manifest, measures each with a
//  world-space Box3, registers an XZ collider (footprint) and an invisible
//  interaction hitbox (raycast target tagged with userData.id).
//
//  DESIGN GOALS (visual upgrade):
//   • Real gabled roofs — two angled slabs meeting at a ridge, with eaves
//     overhang. NOT stacked flat slabs.
//   • Timber-framing: dark timber beams (M.timber) framing wattle-and-daub
//     (M.daub/daubRed), on stone plinths for the grander buildings.
//   • Recessed doorways with a timber lintel + step.
//   • Multi-pane (mullioned) windows with warm ember glow on inhabited homes.
//   • Chimneys with pots on tavern / houses / workshop.
//   • Banners on the keep and town hall; flying flag on the watchtower.
//   • Per-instance deterministic color variation via the seeded rand().
//
//  PRIMITIVES ONLY (BoxGeometry/CylinderGeometry/ConeGeometry/IcosahedronGeometry)
//  so bakeGroup's mergeGeometries can fold each building into ONE mesh.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, addBlock, shadowify } from '../config.js';
import { addCollider, addTrigger } from '../engine/registry.js';
import { BUILDINGS } from '../data/village.js';

const TAU = Math.PI * 2;

// Bake a building group into ONE merged mesh (~N draw calls → 1).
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

// ============================================================================
//  SHARED SUB-BUILDERS
// ============================================================================

// Deterministic per-instance PRNG (LCG). Seeded per-generator-call so each
// building gets stable but distinct color/roof variation.
let _seed = 1337;
function rand() { _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; }
function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }

// --- Stone plinth: a low stone base a building sits on, slightly wider than
//     the walls so it reads as a proper foundation. -------------------------
function plinth(g, w, d, mat, h = 0.8) {
  addBlock(g, w + 0.6, h, d + 0.6, mat, 0, 0, 0);
  return h; // height consumed, so walls start at this y
}

// --- Timber frame: wattle-and-daub wall mass with visible dark timber beams.
//     corner posts, sill plate, wall plate (top beam), plus a mid-rail on the
//     long sides. `wall` is the daub/plank fill material. -------------------
function timberFrame(g, w, h, d, M, wallMat, y0 = 0) {
  const fill = wallMat || M.daub;
  // wall fill (slightly inset so the timber beams stick out)
  addBlock(g, w - 0.3, h, d - 0.3, fill, 0, y0, 0);
  // sill plate + wall plate (horizontal beams run around base & top)
  addBlock(g, w + 0.15, 0.35, d + 0.15, M.timber, 0, y0, 0);
  addBlock(g, w + 0.15, 0.35, d + 0.15, M.timber, 0, y0 + h - 0.35, 0);
  // corner posts
  const hw = w / 2 - 0.2, hd = d / 2 - 0.2;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addBlock(g, 0.4, h, 0.4, M.timber, sx * hw, y0, sz * hd);
  }
  // mid-rails on the two long walls (the visible "cross" timber pattern)
  if (h > 3) {
    addBlock(g, w, 0.28, 0.28, M.timber, 0, y0 + h / 2, hd);
    addBlock(g, w, 0.28, 0.28, M.timber, 0, y0 + h / 2, -hd);
  }
  // diagonal braces (short angled beams at corners) — purely visual timbering
  const braceH = Math.min(1.6, h * 0.4);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const b = addBlock(g, 0.28, braceH, 0.28, M.timber, sx * (hw - 0.5), y0 + (h - braceH) / 2, sz * hd);
    b.rotation.z = sx * 0.5;
  }
}

// --- Gabled roof: two angled slabs meeting at a ridge, with eaves overhang.
//     This is the core visual upgrade over the old "stacked flat slabs".
//     ridge runs along the X axis; the two slopes face ±Z.
//     `span` = total depth (Z) the roof must cover (eave-to-eave incl. overhang)
//     `ridgeY` = world height of the ridge line
//     `pitch` = roof slope height (rise) above the wall plate
//     `overhang` = how far the eaves project past the walls on each long side
function gabledRoof(g, w, span, ridgeY, pitch, mat, overhang = 0.7) {
  const slopeLen = Math.sqrt((span / 2) ** 2 + pitch ** 2); // length of one slab
  const angle = Math.atan2(pitch, span / 2);                // tilt of each slab
  const len = w + overhang * 2;                              // slab X-length (gable ends overhang)
  // front slope (+Z) and back slope (-Z), thin slabs
  const zOff = span / 4; // centroid of each slab along Z
  for (const sz of [1, -1]) {
    const slab = addBlock(g, len, 0.28, slopeLen, mat, 0, ridgeY + pitch / 2, sz * zOff);
    slab.rotation.x = -sz * angle;
  }
  // ridge cap — a thin box along the top to hide the seam
  addBlock(g, len, 0.4, 0.5, mat, 0, ridgeY + pitch + 0.1, 0);
  // gable-end triangles fill the gap under the slopes at each X end so the
  // attic isn't a see-through wedge. Use small stacked blocks (cheap, merges).
  const steps = Math.max(2, Math.round(pitch));
  for (const sx of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const f = i / steps;                         // 0 at eave → 1 at ridge
      const tz = span / 2 * (1 - f);               // half-width at this height
      const ty = ridgeY + pitch * f;
      addBlock(g, 0.4, pitch / steps + 0.1, tz * 2, mat, sx * (w / 2), ty - pitch / (steps * 2), 0);
    }
  }
}

// --- Hipped roof: like gabled but the two short ends also slope. Used for
//     grander square-ish buildings (warehouse, washhouse). Simpler: a stepped
//     pyramid of thin slabs giving a pyramidal silhouette with overhang. -----
function hippedRoof(g, w, d, baseY, mat, steps = 4) {
  const o = 0.8; // overhang
  for (let i = 0; i < steps; i++) {
    const f = i / steps;
    const rw = (w + o) * (1 - f * 0.85);
    const rd = (d + o) * (1 - f * 0.85);
    addBlock(g, rw, 0.55, rd, mat, 0, baseY + i * 0.55, 0);
  }
  // capstone
  addBlock(g, 1.1, 0.8, 1.1, mat, 0, baseY + steps * 0.55, 0);
}

// --- Recessed doorway: a dark timber door set back in a frame, with a step.
//     Faces +Z by default. `dw`/`dh` = door opening; `wx` = center X. --------
function doorway(g, M, wx, baseY, dw, dh, depth = 0.5, faceZ = 1) {
  const z = faceZ;                                  // +Z or -Z face
  const inner = Math.abs(z) / z;                    // sign for recession
  // stone/timber step
  addBlock(g, dw + 0.6, 0.25, 0.5, M.stone, wx, baseY, z * (depth + 0.25));
  // door slab (recessed)
  addBlock(g, dw, dh, 0.2, M.timber, wx, baseY + 0.25, z * (depth - 0.15 * inner));
  // lintel
  addBlock(g, dw + 0.5, 0.4, 0.4, M.timber, wx, baseY + dh + 0.05, z * depth);
  // side jambs
  for (const sx of [-1, 1]) addBlock(g, 0.35, dh, 0.35, M.timber, wx + sx * (dw / 2 + 0.2), baseY + 0.25, z * depth);
  // handle (gold dot)
  addBlock(g, 0.12, 0.12, 0.1, M.goldGlow, wx + 0.35 * inner, baseY + dh * 0.55, z * (depth + 0.12 * inner));
}

// --- Mullioned window with warm glow: a recessed window (glowing ember pane)
//     split by timber mullions (vertical + horizontal bars). Faces ±Z. ------
function window(g, M, wx, wy, ww, wh, faceZ = 1) {
  const z = faceZ;
  const inner = Math.abs(z) / z;
  // glowing pane
  addBlock(g, ww, wh, 0.16, M.ember, wx, wy, z * 0.2);
  // frame
  addBlock(g, ww + 0.3, 0.2, 0.22, M.timber, wx, wy + wh / 2, z * 0.22);
  addBlock(g, ww + 0.3, 0.2, 0.22, M.timber, wx, wy - wh / 2, z * 0.22);
  // vertical mullion (if wide enough)
  if (ww > 1.1) addBlock(g, 0.18, wh, 0.18, M.timber, wx, wy, z * 0.26);
  // horizontal transom
  if (wh > 1.3) addBlock(g, ww, 0.16, 0.2, M.timber, wx, wy, z * 0.26);
  // sill
  addBlock(g, ww + 0.4, 0.18, 0.3, M.timber, wx, wy - wh / 2 - 0.12, z * 0.24);
}

// --- Arrow-slit window (for keep / watchtower): tall thin dark slot. -------
function slit(g, M, wx, wy, wh, faceZ = 1) {
  const z = faceZ;
  addBlock(g, 0.35, wh, 0.18, M.water, wx, wy, z * 0.2);
  addBlock(g, 0.7, 0.18, 0.24, M.stoneDark, wx, wy - wh / 2 - 0.1, z * 0.22);
}

// --- Banner / hanging flag: a pole + a hanging cloth panel. ----------------
function banner(g, M, x, baseY, h, mat, faceZ = 1) {
  const z = faceZ;
  // pole projecting out from the wall
  addBlock(g, 0.2, 0.2, 0.9, M.wood, x, baseY + h, z * 0.5);
  // cloth panel hanging down
  addBlock(g, 1.6, h * 0.85, 0.08, mat, x, baseY + h * 0.5, z * 1.0);
  // gold trim at the bottom (V-notch read via a thin block)
  addBlock(g, 1.6, 0.18, 0.1, M.goldGlow, x, baseY + h * 0.08, z * 1.02);
}

// --- Flying flag on a pole (watchtower): pole + a small flag at the top. ---
function flyingFlag(g, M, x, baseY, poleH, mat) {
  addBlock(g, 0.18, poleH, 0.18, M.wood, x, baseY, 0);
  // flag cloth
  addBlock(g, 1.6, 1.0, 0.08, mat, x + 0.8, baseY + poleH - 0.5, 0);
}

// --- Chimney with a pot: stone stack + a narrower terracotta pot on top. ---
function chimney(g, M, x, baseY, h, w = 1.2) {
  addBlock(g, w, h, w, M.stoneDark, x, baseY, 0);
  addBlock(g, w + 0.2, 0.4, w + 0.2, M.stone, x, baseY + h, 0);     // corbel cap
  addBlock(g, 0.55, 0.7, 0.55, M.tile, x, baseY + h + 0.4, 0);      // pot
}

// --- Crenellation (merlons) along a wall top. ------------------------------
function merlons(g, len, mat, x, y, z, axis = 'x', gap = 0.9, merlonW = 0.6, merlonH = 0.7) {
  const n = Math.max(2, Math.round(len / (merlonW + gap)));
  const step = len / n;
  for (let i = 0; i < n; i++) {
    const t = -len / 2 + step * (i + 0.5);
    if (axis === 'x') addBlock(g, merlonW, merlonH, merlonW, mat, x + t, y, z);
    else addBlock(g, merlonW, merlonH, merlonW, mat, x, y, z + t);
  }
}

// ============================================================================
//  GENERATORS  (one per `type` in the manifest)
// ============================================================================

// KEEP — grand stone donjon with corner towers, battlements, banners, a gold
// grand door. The hero building; sits dead-ahead from spawn.
function g_keep() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 9000 + 7; // stable per-call seed for variation
  const wallMat = pick([M.stone, M.stoneLite]);

  // main body — stone with a slightly inset lighter face (depth/shadow line)
  addBlock(g, 11, 9, 11, M.stoneDark, 0, 0, 0);
  addBlock(g, 10.2, 8.4, 10.2, wallMat, 0, 0.3, 0);

  // corner towers — taller than the keep, capped + crenellated
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const tx = sx * 5.6, tz = sz * 5.6;
    addBlock(g, 3, 12.5, 3, M.stoneDark, tx, 0, tz);
    addBlock(g, 2.6, 12, 2.6, M.stone, tx, 0.25, tz);
    // conical timber/tile cap
    addBlock(g, 3.4, 1.2, 3.4, M.stone, tx, 12.5, tz);     // corbel
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.4, 4), M.tile);
    cap.rotation.y = Math.PI / 4; cap.position.set(tx, 14.3, tz);
    cap.castShadow = true; g.add(cap);
    // arrow slit on the outward face
    slit(g, M, tx + sx * 1.2, 7, 1.6, sz);
  }

  // battlement top on the keep body
  addBlock(g, 11.4, 1, 11.4, M.stoneDark, 0, 9, 0);
  merlons(g, 9, M.stone, 0, 10, -5.6, 'x');
  merlons(g, 9, M.stone, 0, 10, 5.6, 'x');
  merlons(g, 9, M.stone, -5.6, 10, 0, 'z');
  merlons(g, 9, M.stone, 5.6, 10, 0, 'z');

  // grand door (gold) — recessed timber with gold gates
  doorway(g, M, 0, 0, 3.2, 4.0, 0.6, 1);
  addBlock(g, 3.0, 0.2, 0.5, M.goldGlow, 0, 1.8, 5.6); // gate face (the gold "grille" read)
  addBlock(g, 0.3, 4.4, 0.4, M.goldGlow, 0, 0, 5.55);  // central gate rail
  // round window above the door
  const oculus = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.25, 12), M.goldGlow);
  oculus.rotation.x = Math.PI / 2; oculus.position.set(0, 5.6, 5.55);
  oculus.castShadow = true; g.add(oculus);

  // banners on the two front faces of the keep (gold = the one saturated accent)
  banner(g, M, -3.6, 3.2, 3.0, M.goldGlow, 1);
  banner(g, M, 3.6, 3.2, 3.0, M.tile, 1);

  // roof finial spire on the body
  flyingFlag(g, M, 0, 10.4, 3.4, M.goldGlow);

  return shadowify(g);
}

// WELL — stone ring, water, 4 timber posts, real pyramidal thatch roof.
function g_well() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 4000 + 3;
  // outer stone ring (slightly larger, low) + inner ring
  addBlock(g, 4.2, 1.0, 4.2, M.stone, 0, 0, 0);
  addBlock(g, 3.6, 1.1, 3.6, M.stoneLite, 0, 0.05, 0);
  addBlock(g, 2.6, 0.6, 2.6, M.water, 0, 0.6, 0); // water surface
  // stone rim capping
  addBlock(g, 4.6, 0.35, 4.6, M.stoneDark, 0, 0.95, 0);

  // 4 corner posts
  const pp = 1.7;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addBlock(g, 0.4, 4.2, 0.4, M.wood, sx * pp, 1.0, sz * pp);
  }
  // top frame connecting the posts
  addBlock(g, pp * 2 + 0.6, 0.3, 0.5, M.timber, 0, 5.1, pp);
  addBlock(g, pp * 2 + 0.6, 0.3, 0.5, M.timber, 0, 5.1, -pp);
  addBlock(g, 0.5, 0.3, pp * 2 + 0.6, M.timber, pp, 5.1, 0);
  addBlock(g, 0.5, 0.3, pp * 2 + 0.6, M.timber, -pp, 5.1, 0);

  // pyramidal thatch roof (4-sided cone)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.6, 4), M.thatch);
  roof.rotation.y = Math.PI / 4; roof.position.set(0, 6.5, 0);
  roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
  // apex knob
  addBlock(g, 0.5, 0.6, 0.5, M.thatchDark, 0, 7.7, 0);

  // crossbeam holding a bucket (small wood cube on a string)
  addBlock(g, 0.25, 0.25, 0.25, M.timber, 0, 4.6, 0); // pulley block
  addBlock(g, 0.4, 0.5, 0.4, M.wood, 0, 2.2, 0);      // hanging bucket

  return shadowify(g);
}

// SCRIPTORIUM — timber-framed hall of learning, tall windows, scroll sign.
function g_scriptorium() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 6000 + 5;
  const wallMat = pick([M.daub, M.daubRed]);
  plinth(g, 7, 6, M.stone, 0.7);
  timberFrame(g, 7, 5, 6, M, wallMat, 0.7);

  // tall mullioned windows (north + south faces)
  for (const sx of [-2, 2]) window(g, M, sx, 2.4, 1.2, 2.4, 1);
  for (const sx of [-2, 2]) window(g, M, sx, 2.4, 1.2, 2.4, -1);
  window(g, M, 0, 2.4, 2.0, 2.4, -1);

  // recessed door
  doorway(g, M, 0, 0.7, 1.6, 2.8, 0.5, 1);

  // scroll/sign hanging from a bracket
  addBlock(g, 0.2, 2.4, 0.2, M.wood, 3.0, 3.4, 3.0);
  addBlock(g, 0.8, 0.18, 0.18, M.wood, 3.0, 4.5, 3.1);
  addBlock(g, 1.5, 1.0, 0.18, M.daub, 3.0, 3.7, 3.15);
  addBlock(g, 0.18, 0.3, 0.18, M.goldGlow, 3.0, 3.2, 3.2); // seal

  // gabled thatch-dark roof
  gabledRoof(g, 7, 6.8, 5.7, 2.2, M.thatchDark, 0.7);
  return shadowify(g);
}

// MARKET — 3 striped-awning stalls with goods crates/sacks + gold star piles.
function g_market() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 3000 + 9;
  for (let i = -1; i <= 1; i++) {
    const cx = i * 4.5;
    const awnMat = i === 0 ? M.goldGlow : (i === -1 ? M.tile : M.daubRed);
    // posts
    for (const [px, pz] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) {
      addBlock(g, 0.3, 3.0, 0.3, M.wood, cx + px, 0, pz);
    }
    // crossbeam
    addBlock(g, 3.4, 0.2, 0.2, M.wood, cx, 2.9, -1);
    addBlock(g, 0.2, 0.2, 2.2, M.wood, cx - 1.4, 2.9, 0);
    addBlock(g, 0.2, 0.2, 2.2, M.wood, cx + 1.4, 2.9, 0);
    // counter
    addBlock(g, 3.2, 1.2, 1.3, M.plank, cx, 0, 0.45);
    addBlock(g, 3.4, 0.2, 1.5, M.timber, cx, 1.2, 0.45); // counter top
    // striped awning — a slab tilted toward the customer (+Z)
    const awn = addBlock(g, 3.6, 0.18, 2.6, awnMat, cx, 2.7, 0);
    awn.rotation.x = -0.35;
    // stripe contrast (thin slab of the alternate color along the front edge)
    addBlock(g, 3.6, 0.14, 0.4, i === 0 ? M.tile : M.goldGlow, cx, 2.25, 1.05);
    // goods on the counter: crates + sacks
    addBlock(g, 0.9, 0.9, 0.9, M.timber, cx - 0.8, 1.3, 0.5);
    addBlock(g, 0.8, 0.7, 0.8, M.daubRed, cx + 0.7, 1.2, 0.4); // sack
    addBlock(g, 0.7, 0.7, 0.7, M.wood, cx + 0.2, 1.9, 0.3);    // stacked crate
    // clay pots on the ground
    addBlock(g, 0.7, 0.6, 0.7, M.tile, cx - 1.4, 0, -1.6);
  }
  // gold star piles ("open-source harvest") in the open space
  for (let i = 0; i < 7; i++) {
    const sx = -5 + (i % 4) * 1.5;
    const sz = -2.4 - Math.floor(i / 4) * 1.4;
    const h = 0.4 + rand() * 0.3;
    addBlock(g, 0.5, h, 0.5, M.goldGlow, sx, 0 + 0.1, sz);
    if (i % 3 === 0) addBlock(g, 0.35, 0.35, 0.35, M.goldGlow, sx + 0.3, h + 0.1, sz); // piled star
  }
  return shadowify(g);
}

// TAVERN — 2-story timber-framed inn with chimney+pot, warm windows, mug sign.
function g_tavern() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 7000 + 11;
  const wallMat = pick([M.daub, M.daubRed]);
  plinth(g, 8, 7, M.stone, 0.7);
  timberFrame(g, 8, 6, 7, M, wallMat, 0.7);

  // recessed door (centered, +Z)
  doorway(g, M, 0, 0.7, 1.8, 3.0, 0.6, 1);
  // ground-floor warm windows
  for (const sx of [-2.6, 2.6]) window(g, M, sx, 2.0, 1.2, 1.3, 1);
  // upstairs windows
  for (const sx of [-2.4, 2.4]) window(g, M, sx, 4.6, 1.0, 1.1, 1);

  // hanging tavern sign (mug) on a bracket
  addBlock(g, 0.2, 2.6, 0.2, M.wood, 3.6, 4.2, 3.4);
  addBlock(g, 0.9, 0.16, 0.16, M.wood, 3.6, 5.4, 3.5);
  addBlock(g, 1.3, 1.3, 0.2, M.goldGlow, 3.6, 4.4, 3.6); // sign board

  // chimney + pot at the back corner
  chimney(g, M, 3.2, 0.7, 6.5, 1.3);

  // gabled terracotta-tile roof (the tavern's signature silhouette)
  gabledRoof(g, 8, 7.6, 6.7, 2.6, M.tile, 0.8);
  return shadowify(g);
}

// WAREHOUSE — long low stone-and-plank storehouse, big double doors, crates.
function g_warehouse() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 5000 + 13;
  // stone plinth ring + plank walls
  plinth(g, 10, 7, M.stoneDark, 0.9);
  addBlock(g, 9.6, 4.6, 6.6, M.plank, 0, 0.9, 0);
  // timber corner posts + mid beams (read as a framed storehouse)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addBlock(g, 0.5, 4.6, 0.5, M.timber, sx * 4.6, 0.9, sz * 3.1);
  }
  addBlock(g, 10, 0.3, 7, M.timber, 0, 0.9, 0);
  addBlock(g, 10, 0.3, 7, M.timber, 0, 5.2, 0);

  // big double doors (recessed)
  doorway(g, M, 0, 0.9, 3.6, 3.6, 0.6, 1);
  addBlock(g, 0.25, 3.6, 0.3, M.timber, -0.95, 0.9, 3.55); // split line
  addBlock(g, 0.25, 0.4, 0.3, M.goldGlow, 0, 2.4, 3.6);    // lock plate

  // small high window
  window(g, M, -3.2, 3.0, 1.0, 1.0, 1);
  window(g, M, 3.2, 3.0, 1.0, 1.0, 1);

  // crates & barrels stacked at the loading bay
  for (let i = 0; i < 5; i++) {
    const sx = -4 + i * 1.7;
    addBlock(g, 1.1, 1.1, 1.1, M.timber, sx, 0.9, 4.4);
    if (i % 2 === 0) {
      // barrel (cylinder)
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 10), M.wood);
      barrel.position.set(sx + 0.7, 0.9 + 0.55 + 0.55, 4.6);
      barrel.castShadow = true; g.add(barrel);
    }
  }
  // sack pile
  addBlock(g, 1.0, 0.8, 1.0, M.daub, 4.0, 0.9, 4.6);
  addBlock(g, 0.9, 0.7, 0.9, M.daubRed, 4.0, 0.9 + 0.4 + 0.35, 4.6);

  // low hipped shingle roof
  hippedRoof(g, 10, 7, 5.5, M.shingle, 3);
  return shadowify(g);
}

// COUNTING HOUSE — timber-framed office with mullioned windows, ledger spike.
function g_counting() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 8000 + 17;
  const wallMat = pick([M.daub, M.daubRed]);
  plinth(g, 7, 6, M.stone, 0.7);
  timberFrame(g, 7, 5, 6, M, wallMat, 0.7);

  doorway(g, M, -1.6, 0.7, 1.6, 2.8, 0.5, 1);
  // row of warm windows (the counting house stays lit at night)
  window(g, M, 0.8, 2.2, 1.0, 1.3, 1);
  window(g, M, 2.6, 2.2, 1.0, 1.3, 1);
  window(g, M, -2.4, 2.2, 1.0, 1.3, -1);

  // ledger/abacus spike + chimney on the roof
  addBlock(g, 0.3, 1.6, 0.3, M.wood, 2.6, 5.7, 0);
  chimney(g, M, -2.4, 5.7, 1.8, 0.9);

  // dark-tile gabled roof
  gabledRoof(g, 7, 6.8, 5.7, 2.2, M.tileDark, 0.7);
  return shadowify(g);
}

// WASHHOUSE — stone laundry with a big opening, steam chimney, washtubs.
function g_washhouse() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 2000 + 19;
  plinth(g, 8, 6, M.stoneDark, 0.6);
  addBlock(g, 7.6, 4.2, 5.6, M.stone, 0, 0.6, 0);
  addBlock(g, 7.2, 3.8, 5.2, M.stoneLite, 0, 0.8, 0);

  // big arched opening (the wash-hall mouth)
  addBlock(g, 4.4, 3.4, 0.2, M.water, 0, 1.0, 3.05);
  addBlock(g, 4.8, 0.5, 0.3, M.stoneDark, 0, 4.0, 3.05); // lintel

  // side windows
  for (const sx of [-2.6, 2.6]) window(g, M, sx, 2.2, 1.0, 1.4, 1);

  // tall steam chimney (the washhouse landmark)
  chimney(g, M, 2.8, 0.6, 6.8, 1.3);

  // washtubs outside (cylinders with water)
  for (let i = 0; i < 3; i++) {
    const sx = -3 + i * 2.6;
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.6, 1.0, 12), M.wood);
    tub.position.set(sx, 0.5 + 0.5, 4.0); tub.castShadow = true; g.add(tub);
    addBlock(g, 1.1, 0.3, 1.1, M.water, sx, 1.3, 4.0); // water in tub
  }

  // hipped shingle roof
  hippedRoof(g, 8, 6, 4.8, M.shingle, 3);
  return shadowify(g);
}

// WATCHTOWER — tall, crenellated, flying flag, arrow slits. The village guard.
function g_watchtower() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 1000 + 23;
  // tapering shaft (two stacked boxes, upper narrower) for a stronger silhouette
  addBlock(g, 4.4, 11, 4.4, M.stoneDark, 0, 0, 0);
  addBlock(g, 4.0, 10.6, 4.0, M.stone, 0, 0.2, 0);
  addBlock(g, 3.8, 6, 3.8, M.stoneDark, 0, 11, 0);
  addBlock(g, 3.4, 5.6, 3.4, M.stone, 0, 11.2, 0);

  // corbel + battlement platform (wider than the shaft — machicolation read)
  addBlock(g, 5.0, 1.0, 5.0, M.stoneDark, 0, 17, 0);
  addBlock(g, 4.6, 0.6, 4.6, M.stone, 0, 17.7, 0);
  // crenellations on all four sides
  merlons(g, 4.2, M.stone, 0, 18.1, -2.0, 'x');
  merlons(g, 4.2, M.stone, 0, 18.1, 2.0, 'x');
  merlons(g, 4.2, M.stone, -2.0, 18.1, 0, 'z');
  merlons(g, 4.2, M.stone, 2.0, 18.1, 0, 'z');

  // arrow slits at two levels
  slit(g, M, 0, 6, 1.8, 1);
  slit(g, M, 0, 6, 1.8, -1);
  slit(g, M, 0, 13, 1.8, 1);
  slit(g, M, 0, 13, 1.8, -1);
  slit(g, M, 2.0, 9, 1.4, 0); // side slit (cheat: at z=0 it sits on the face when rotated)
  slit(g, M, -2.0, 9, 1.4, 0);

  // door at the base (recessed timber)
  doorway(g, M, 0, 0, 1.4, 2.8, 0.5, 1);

  // conical roof cap on the platform
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 6), M.tileDark);
  cap.position.set(0, 19.4, 0); cap.castShadow = true; g.add(cap);

  // flying flag on a tall pole (the landmark you can see across the village)
  flyingFlag(g, M, 0, 18.4, 4.5, M.goldGlow);
  return shadowify(g);
}

// WORKSHOP — open-front timber forge: back walls, posts, forge furnace, anvil.
function g_workshop() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 9500 + 29;
  // back + side plank walls (open front faces +Z)
  addBlock(g, 7, 4, 0.5, M.plank, 0, 0, -3);
  addBlock(g, 0.5, 4, 6, M.plank, -3.4, 0, 0);
  addBlock(g, 0.5, 4, 6, M.plank, 3.4, 0, 0);
  // timber frame on the back/side walls
  addBlock(g, 7.2, 0.3, 0.7, M.timber, 0, 0, -3);
  addBlock(g, 7.2, 0.3, 0.7, M.timber, 0, 3.7, -3);
  addBlock(g, 0.7, 0.3, 6.2, M.timber, -3.4, 0, 0);
  addBlock(g, 0.7, 0.3, 6.2, M.timber, -3.4, 3.7, 0);
  // front posts
  for (const sx of [-3.4, 3.4]) addBlock(g, 0.5, 4.6, 0.5, M.timber, sx, 0, 3);
  // front lintel beam
  addBlock(g, 7.4, 0.4, 0.5, M.timber, 0, 4.2, 3);

  // pitched shingle roof (single-slope lean-to look via a tilted slab + back wall)
  const roof = addBlock(g, 7.8, 0.4, 7.0, M.shingle, 0, 4.4, 0);
  roof.rotation.x = -0.18; // slight pitch toward the open front

  // forge furnace (stone) with glowing fire
  addBlock(g, 1.8, 2.0, 1.8, M.stoneDark, -1.8, 0, -0.6);
  addBlock(g, 1.2, 1.0, 1.2, M.fire, -1.8, 1.6, -0.6);     // forge fire
  // chimney stack drawing smoke from the forge, up through the roof
  chimney(g, M, -1.8, 2.0, 3.0, 1.0);

  // anvil on a stump
  addBlock(g, 0.7, 1.0, 0.7, M.trunk, 1.4, 0, 1.4);            // stump
  addBlock(g, 1.4, 0.4, 0.8, M.stoneDark, 1.4, 1.0, 1.4);     // anvil body
  addBlock(g, 0.5, 0.3, 0.5, M.timber, 1.4, 1.4, 1.0);        // horn

  // tools on the side: a hammer + tongs leaning
  addBlock(g, 0.25, 1.4, 0.25, M.wood, 2.6, 0, -2.0);
  addBlock(g, 0.5, 0.25, 0.25, M.stoneDark, 2.6, 0.7, -2.0);
  return shadowify(g);
}

// SHRINE — stone chapel with nave, apse, bell tower, cross/spire.
function g_shrine() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 8500 + 31;
  // nave
  plinth(g, 6, 8, M.stoneDark, 0.6);
  addBlock(g, 5.6, 4.6, 7.6, M.stone, 0, 0.6, 0);
  addBlock(g, 5.2, 4.2, 7.2, M.stoneLite, 0, 0.8, 0);
  // apse (smaller block at the back)
  addBlock(g, 4.0, 4.6, 3.0, M.stone, 0, 0.6, -4.6);
  addBlock(g, 3.6, 4.2, 2.6, M.stoneLite, 0, 0.8, -4.6);

  // recessed door + flanking windows
  doorway(g, M, 0, 0.6, 1.8, 3.0, 0.5, 1);
  window(g, M, -1.7, 2.0, 0.8, 1.8, 1);
  window(g, M, 1.7, 2.0, 0.8, 1.8, 1);

  // bell tower (square shaft, crenellated, in front of the nave)
  addBlock(g, 2.6, 9, 2.6, M.stone, 0, 0, 5.0);
  addBlock(g, 2.2, 8.6, 2.2, M.stoneLite, 0, 0.2, 5.0);
  // bell openings (dark slits near the top)
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    addBlock(g, 0.8, 1.2, 0.2, M.water, sx * 0.0, 6.2, 5.0 + sz * 1.1);
  }
  addBlock(g, 3.0, 0.8, 3.0, M.stoneDark, 0, 9.0, 5.0);
  merlons(g, 2.6, M.stone, 0, 9.8, 5.0, 'x');

  // cross/spire (gold accent — the chapel's holiness)
  addBlock(g, 0.25, 2.6, 0.25, M.goldGlow, 0, 9.8, 5.0);
  addBlock(g, 1.0, 0.22, 0.22, M.goldGlow, 0, 10.8, 5.0); // crossbar

  // gabled dark-tile nave roof
  gabledRoof(g, 6, 8.4, 5.2, 2.4, M.tileDark, 0.7);
  // small conical apse roof
  const apseCap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 6), M.tileDark);
  apseCap.position.set(0, 5.5, -4.6); apseCap.castShadow = true; g.add(apseCap);
  return shadowify(g);
}

// TOWN HALL — grand stone hall with columns, grand entrance, banners, clock.
function g_townhall() {
  const M = materials();
  const g = new THREE.Group();
  _seed = 7500 + 37;
  const wallMat = pick([M.stone, M.stoneLite]);
  plinth(g, 10, 8, M.stoneDark, 0.9);
  addBlock(g, 9.6, 6.2, 7.6, wallMat, 0, 0.9, 0);
  addBlock(g, 9.2, 5.8, 7.2, M.stoneLite, 0, 1.1, 0);
  // upper timber-framed half-storey (the civic upper floor)
  timberFrame(g, 9.4, 2.2, 7.4, M, M.daub, 6.4);

  // grand entrance with columns
  doorway(g, M, 0, 0.9, 3.6, 4.0, 0.7, 1);
  for (const sx of [-3.2, 3.2]) {
    // column = cylinder
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 5.2, 12), M.stoneLite);
    col.position.set(sx, 0.9 + 2.6, 4.6); col.castShadow = true; g.add(col);
    addBlock(g, 1.1, 0.4, 1.1, M.stoneDark, sx, 5.8, 4.6); // capital
    addBlock(g, 1.2, 0.3, 1.2, M.stone, sx, 0.9, 4.6);     // base
  }
  // pediment over the door (a tilted slab)
  const ped = addBlock(g, 4.2, 0.3, 0.6, M.stone, 0, 5.6, 4.6);
  ped.rotation.x = 0.0;
  addBlock(g, 4.4, 0.5, 0.5, M.stoneDark, 0, 5.9, 4.6); // architrave

  // clock face (gold) above the entrance
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 16), M.goldGlow);
  clock.rotation.x = Math.PI / 2; clock.position.set(0, 5.0, 4.0);
  clock.castShadow = true; g.add(clock);

  // upper-floor windows
  for (const sx of [-3, 0, 3]) window(g, M, sx, 7.2, 1.1, 1.3, 1);

  // banners on the two front corners (gold + tile)
  banner(g, M, -4.2, 2.0, 3.4, M.goldGlow, 1);
  banner(g, M, 4.2, 2.0, 3.4, M.tile, 1);

  // hipped shingle roof (civic, grand)
  hippedRoof(g, 10, 8, 8.6, M.shingle, 4);
  // central cupola
  addBlock(g, 1.4, 1.6, 1.4, M.timber, 0, 8.6 + 4 * 0.55, 0);
  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.4, 6), M.tile);
  dome.position.set(0, 8.6 + 4 * 0.55 + 1.6 + 0.4, 0); dome.castShadow = true; g.add(dome);
  flyingFlag(g, M, 0, 8.6 + 4 * 0.55 + 1.6 + 1.4, 2.0, M.goldGlow);
  return shadowify(g);
}

// HOUSE — modest timber-framed cottage, chimney+pot, warm window, peaked roof.
// Per-instance variation: wall color + roof material.
function g_house() {
  const M = materials();
  const g = new THREE.Group();
  _seed = Math.floor(rand() * 100000) + 1; // each house instance varies
  const wallMats = [M.daub, M.daubRed, M.plank];
  const wallMat = pick(wallMats);
  const roofMat = pick([M.thatch, M.thatchDark, M.shingle]);

  // stone foundation
  const found = plinth(g, 5, 5, M.stone, 0.5);
  timberFrame(g, 5, 4, 5, M, wallMat, found);

  // recessed door + warm window
  doorway(g, M, -0.7, found, 1.2, 2.2, 0.4, 1);
  window(g, M, 1.3, found + 1.3, 0.9, 1.0, 1);
  // a back/side window for some houses
  if (rand() > 0.4) window(g, M, 0, found + 1.3, 0.9, 1.0, -1);

  // chimney with pot
  chimney(g, M, 1.6, found + 4, 1.8, 0.8);

  // gabled roof
  gabledRoof(g, 5, 5.6, found + 4, 1.8, roofMat, 0.6);

  // optional small garden detail: a low box hedge / log pile
  if (rand() > 0.5) {
    addBlock(g, 1.6, 0.4, 0.5, M.leaves, -2.0, 0, 1.6); // hedge
  }
  if (rand() > 0.6) {
    addBlock(g, 0.6, 0.4, 1.0, M.wood, 2.0, 0, -1.8); // log pile
    addBlock(g, 0.6, 0.4, 1.0, M.wood, 2.0, 0.4, -1.8);
  }
  return shadowify(g);
}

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
