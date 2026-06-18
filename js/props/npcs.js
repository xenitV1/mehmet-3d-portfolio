// =============================================================================
//  NPCS — voxel villagers with wander AI, walk animation + floating name labels
//
//  Each NPC is a blocky, role-dressed villager. A hitbox CHILD mesh carries
//  userData.id so the interaction raycaster picks them up (and follows them as
//  they wander). createNPCs() returns [{ group, update(dt) }] — main reads
//  group.position for the minimap and calls update(dt) each frame.
//
//  Visual design notes:
//  • Cuter proportions — slightly larger head, shorter limbs, blocky silhouette.
//  • Per-role outfits & props (scroll, book, mug, spear, hammer, horn, crook…)
//    keyed by NPC id so the 13 villagers read as distinct characters.
//  • Faces get eyes + optional brows / beard / mustache; hair & hats vary.
//  • Lively motion: speed-scaled limb swing, torso bob, idle breathing, and a
//    gentle head-turn toward the player (camera resolved lazily via the __Koy
//    global set up in main.js — safe no-op if absent).
//  • Geometry & materials are shared per role kind to keep mesh/draw counts low
//    for software-WebGL machines.
// =============================================================================

import * as THREE from 'three';
import { materials, PALETTE } from '../config.js';
import { VILLAGE } from '../config.js';
import { addTrigger } from '../engine/registry.js';
import { NPCS } from '../data/village.js';

// Torso tint by NPC `tone` → material key from config palette.
const TONE_MAT = {
  gold: 'goldGlow', wood: 'plank', red: 'tile', green: 'moss', blue: 'water',
};

// -----------------------------------------------------------------------------
//  Shared resources (built once) — keep NPC mesh/draw counts modest.
// -----------------------------------------------------------------------------
let _GEO = null;
function geos() {
  if (_GEO) return _GEO;
  // Body building-blocks (anchored so the engine can place a block's CENTER).
  _GEO = {
    leg:    new THREE.BoxGeometry(0.42, 0.95, 0.42),
    arm:    new THREE.BoxGeometry(0.34, 1.0, 0.4),
    torso:  new THREE.BoxGeometry(1.12, 1.25, 0.62),
    head:   new THREE.BoxGeometry(0.96, 0.92, 0.96),
    eye:    new THREE.BoxGeometry(0.12, 0.14, 0.06),
    brow:   new THREE.BoxGeometry(0.16, 0.05, 0.05),
    hair:   new THREE.BoxGeometry(1.02, 0.36, 1.02),
    cap:    new THREE.BoxGeometry(1.04, 0.3, 1.04),
    hood:   new THREE.BoxGeometry(1.16, 0.5, 1.16),
    beard:  new THREE.BoxGeometry(0.62, 0.34, 0.12),
    stash:  new THREE.BoxGeometry(0.4, 0.14, 0.1),
    // small props (reused across roles)
    book:   new THREE.BoxGeometry(0.42, 0.5, 0.1),
    scroll: new THREE.CylinderGeometry(0.09, 0.09, 0.42, 7),
    mug:    new THREE.CylinderGeometry(0.14, 0.12, 0.3, 7),
    pouch:  new THREE.BoxGeometry(0.26, 0.3, 0.2),
    coin:   new THREE.CylinderGeometry(0.13, 0.13, 0.05, 8),
    spear:  new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5),
    spearTip: new THREE.ConeGeometry(0.1, 0.3, 5),
    hammerHead: new THREE.BoxGeometry(0.34, 0.26, 0.26),
    handle: new THREE.CylinderGeometry(0.045, 0.045, 0.7, 5),
    horn:   new THREE.ConeGeometry(0.12, 0.5, 6),
    crook:  new THREE.CylinderGeometry(0.05, 0.05, 1.7, 5),
    crookTop: new THREE.TorusGeometry(0.18, 0.045, 5, 10, Math.PI * 1.4),
    tub:    new THREE.CylinderGeometry(0.36, 0.28, 0.4, 7),
    basket: new THREE.CylinderGeometry(0.32, 0.24, 0.34, 7),
    belt:   new THREE.BoxGeometry(1.16, 0.18, 0.66),
    apron:  new THREE.BoxGeometry(0.92, 0.9, 0.12),
    brimHelm: new THREE.CylinderGeometry(0.62, 0.62, 0.08, 8),
    helm:   new THREE.BoxGeometry(0.92, 0.34, 0.9),
  };
  // rotate the cylinder/cone props that read better along an axis
  _GEO.scroll.rotateZ(Math.PI / 2);
  _GEO.mug.rotateX(Math.PI / 2);
  _GEO.coin.rotateX(Math.PI / 2);
  _GEO.horn.rotateZ(-Math.PI / 2.4);
  _GEO.crookTop.rotateX(Math.PI / 2);
  return _GEO;
}

let _MAT = null;
function mats() {
  if (_MAT) return _MAT;
  const M = materials();
  const L = (hex) => new THREE.MeshLambertMaterial({ color: hex });
  // local role materials (do not pollute global config). Names kept descriptive.
  _MAT = Object.assign({}, M, {
    skin:      L(0xe7c6a0),   // lighter skin for faces
    skinTan:   L(0xd6a87e),   // weathered skin
    brow:      L(0x2a1a0e),   // dark brows / lashes
    beardDark: L(0x33241a),
    beardGrey: L(0x9a9088),
    clothTan:  L(0xb89a6a),   // plain tunic / apron base
    clothOlive:L(0x6b6a3e),
    clothSlate:L(0x5a6470),
    leather:   L(0x5a3a22),   // belts, pouches, tool handles
    leatherDk: L(0x3f2818),
    metal:     L(0x8a8f96),   // helmets, spear tips, hammer heads
    metalDark: L(0x55585d),
    paper:     L(0xe8dcb8),   // scrolls, books
    ink:       L(0x26201a),   // book covers
    horn:      L(0xb98a3e),   // herald horn / gold-ish brass
    woodProp:  L(0x6e4a2a),
    helmetBand:L(0x6e2c22),   // red bandana under helmet
  });
  return _MAT;
}

// Cheap eye material (unlit — eyes read flat-dark like pupils).
const EYE_MAT = new THREE.MeshBasicMaterial({ color: 0x20140a });

// -----------------------------------------------------------------------------
//  Name label (billboarded sprite above the head) — kept from original.
// -----------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------
//  Small assembly helpers (positions are block CENTERS in local space).
// -----------------------------------------------------------------------------
function addPart(group, geo, mat, x, y, z, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts.rx !== undefined) m.rotation.x = opts.rx;
  if (opts.ry !== undefined) m.rotation.y = opts.ry;
  if (opts.rz !== undefined) m.rotation.z = opts.rz;
  m.castShadow = opts.shadow !== false;
  group.add(m);
  return m;
}

// Make a sub-group pivot for a limb so rotation swings from the shoulder/hip.
function pivot(group, x, y, z) {
  const p = new THREE.Group();
  p.position.set(x, y, z);
  group.add(p);
  return p;
}

// -----------------------------------------------------------------------------
//  Face: eyes + optional brows / beard / mustache. Eyes placed on +Z face.
// -----------------------------------------------------------------------------
function addFace(headGroup, yTop, opts = {}) {
  const g = geos();
  const browMat = mats().brow;
  const eyeY = -0.06;       // relative to head center
  for (const sx of [-0.2, 0.2]) {
    const e = addPart(headGroup, g.eye, EYE_MAT, sx, yTop + eyeY, 0.5);
    e.castShadow = false;
    if (opts.brows) {
      addPart(headGroup, g.brow, browMat, sx, yTop + eyeY + 0.14, 0.5);
    }
  }
  if (opts.beard) {
    addPart(headGroup, g.beard, mats()[opts.beard], 0, yTop - 0.34, 0.46);
  }
  if (opts.stash) {
    addPart(headGroup, g.stash, mats()[opts.stash], 0, yTop - 0.16, 0.5);
  }
}

// -----------------------------------------------------------------------------
//  Hat / hair variety. Returns nothing; attaches to headGroup at head top.
// -----------------------------------------------------------------------------
function addHair(headGroup, yTop, style, mat) {
  const g = geos();
  const M = mats();
  switch (style) {
    case 'hair':   addPart(headGroup, g.hair, mat || M.timber, 0, yTop + 0.18, 0); break;
    case 'cap':    addPart(headGroup, g.cap, mat || M.clothTan, 0, yTop + 0.14, 0); break;
    case 'hood':   addPart(headGroup, g.hood, mat || M.clothOlive, 0, yTop + 0.16, -0.04); break;
    case 'bandana':addPart(headGroup, g.cap, mat || M.helmetBand, 0, yTop + 0.12, 0); break;
    case 'helm': {
      addPart(headGroup, g.brimHelm, M.metal, 0, yTop + 0.12, 0);
      addPart(headGroup, g.helm, M.metal, 0, yTop + 0.3, 0);
      break;
    }
    case 'bald': break; // intentional baldness (e.g. scribe/monk tonsure vibe)
    default: addPart(headGroup, g.hair, mat || M.timber, 0, yTop + 0.18, 0);
  }
}

// -----------------------------------------------------------------------------
//  Prop attachment kits per role. Each attaches simple voxel props to a body
//  group whose root sits at y=0. `arms` are [L, R] pivots.
// -----------------------------------------------------------------------------
function addProps(body, kind, arms) {
  const g = geos();
  const M = mats();
  const armL = arms[0], armR = arms[1];
  const beltY = 1.05; // around the waist (torso lower)

  const holdIn = (pivotGrp, geo, mat, fx, fy, fz, rot) => {
    // attach a prop hanging below the hand pivot so the hand "holds" it
    const m = addPart(pivotGrp, geo, mat, fx, fy, fz, rot || {});
    return m;
  };

  switch (kind) {
    case 'builder': {
      // Usta: blueprint scroll in right hand + toolbelt with a dangling pouch.
      holdIn(armR, g.scroll, M.paper, 0, -0.55, 0.12, { rz: Math.PI / 2 });
      addPart(body, g.belt, M.leather, 0, beltY, 0);
      addPart(body, g.pouch, M.leatherDk, 0.46, beltY - 0.18, 0.26);
      break;
    }
    case 'scribe': {
      // open book in left hand, small scroll tucked at belt.
      holdIn(armL, g.book, M.paper, 0, -0.5, 0.1, { rx: Math.PI / 2.3 });
      addPart(body, g.belt, M.leather, 0, beltY, 0);
      addPart(body, g.scroll, M.paper, -0.42, beltY - 0.02, 0.2, { rz: Math.PI / 2 });
      break;
    }
    case 'merchant': {
      // coin held up in right hand, gold pouch at belt.
      holdIn(armR, g.coin, M.goldGlow, 0, -0.5, 0.1, {});
      addPart(body, g.belt, M.leather, 0, beltY, 0);
      addPart(body, g.pouch, M.goldGlow, 0.46, beltY - 0.18, 0.24);
      break;
    }
    case 'innkeeper': {
      // apron over torso + a mug in right hand.
      addPart(body, g.apron, M.clothTan, 0, 1.25, 0.34, {});
      holdIn(armR, g.mug, M.woodProp, 0, -0.55, 0.12, {});
      break;
    }
    case 'quartermaster': {
      // ledger (book) in left hand + a small crate-like pouch at belt.
      holdIn(armL, g.book, M.ink, 0, -0.5, 0.1, { rx: Math.PI / 2.3 });
      addPart(body, g.belt, M.leatherDk, 0, beltY, 0);
      addPart(body, g.pouch, M.woodProp, -0.46, beltY - 0.18, 0.24);
      break;
    }
    case 'bookkeeper': {
      // quill is just a thin scroll stand-in + abacus-like belt pouch.
      holdIn(armR, g.handle, M.leatherDk, 0, -0.55, 0.08, { rz: Math.PI / 2 });
      addPart(body, g.belt, M.leather, 0, beltY, 0);
      addPart(body, g.coin, M.metalDark, 0.46, beltY - 0.18, 0.22, {});
      break;
    }
    case 'fuller': {
      // small tub/basket carried low in both hands.
      addPart(body, g.basket, M.woodProp, 0, 0.95, 0.34, {});
      addPart(body, g.belt, M.leatherDk, 0, beltY, 0);
      break;
    }
    case 'watchman': {
      // spear held in right hand (long vertical prop) + metal tip above the hand.
      holdIn(armR, g.spear, M.woodProp, 0.0, -1.0, 0.08, {});
      addPart(armR, g.spearTip, M.metal, 0.0, 0.18, 0.08, {});
      addPart(body, g.belt, M.leatherDk, 0, beltY, 0);
      break;
    }
    case 'artisan': {
      // apron + hammer in right hand.
      addPart(body, g.apron, M.clothOlive, 0, 1.25, 0.34, {});
      holdIn(armR, g.handle, M.woodProp, 0, -0.5, 0.08, {});
      addPart(body, g.hammerHead, M.metalDark, 0.46, 1.5, 0.08, {}); // hammer at belt rest
      break;
    }
    case 'herald': {
      // horn raised in right hand + scroll at belt.
      holdIn(armR, g.horn, M.horn, 0, -0.5, 0.1, { rz: -Math.PI / 3 });
      addPart(body, g.belt, M.leather, 0, beltY, 0);
      addPart(body, g.scroll, M.paper, -0.42, beltY - 0.02, 0.2, { rz: Math.PI / 2 });
      break;
    }
    case 'villager1': {
      // basket of produce.
      addPart(body, g.basket, M.woodProp, 0, 0.95, 0.34, {});
      break;
    }
    case 'shepherd': {
      // crook in right hand.
      holdIn(armR, g.crook, M.woodProp, 0, -0.85, 0.08, {});
      addPart(body, g.crookTop, M.woodProp, 0, 0.7, 0.08, {});
      break;
    }
    case 'blacksmith': {
      // soot-dark apron + hammer resting at belt + anvil-like prop none (keep cheap).
      addPart(body, g.apron, M.leatherDk, 0, 1.25, 0.34, {});
      addPart(body, g.hammerHead, M.metal, 0.46, 1.5, 0.08, {});
      addPart(body, g.belt, M.leatherDk, 0, beltY, 0);
      break;
    }
    default: break;
  }
}

// Map NPC id → role kind for outfit/prop selection.
const KIND_BY_ID = {
  'npc-builder': 'builder',
  'npc-scribe': 'scribe',
  'npc-merchant': 'merchant',
  'npc-innkeeper': 'innkeeper',
  'npc-quartermaster': 'quartermaster',
  'npc-bookkeeper': 'bookkeeper',
  'npc-fuller': 'fuller',
  'npc-watchman': 'watchman',
  'npc-artisan': 'artisan',
  'npc-herald': 'herald',
  'npc-villager1': 'villager1',
  'npc-villager2': 'shepherd',
  'npc-villager3': 'blacksmith',
};

// Per-kind look recipe: hair/hat style + face options + skin material.
const LOOK_BY_KIND = {
  builder:      { hair: 'cap',    skin: 'skinTan', brows: true, beard: 'beardGrey', stash: 'beardGrey' },
  scribe:       { hair: 'hood',   skin: 'skin',    brows: true, stash: 'beardDark' },
  merchant:     { hair: 'cap',    skin: 'skinTan', brows: true, beard: 'beardDark' },
  innkeeper:    { hair: 'hair',   skin: 'skin',    brows: true },
  quartermaster:{ hair: 'cap',    skin: 'skinTan', brows: true, beard: 'beardDark' },
  bookkeeper:   { hair: 'hair',   skin: 'skin',    brows: true, stash: 'beardDark' },
  fuller:       { hair: 'bald',   skin: 'skinTan', brows: true, beard: 'beardGrey' },
  watchman:     { hair: 'helm',   skin: 'skinTan', brows: true },
  artisan:      { hair: 'bandana',skin: 'skinTan', brows: true },
  herald:       { hair: 'cap',    skin: 'skin',    brows: true, stash: 'beardDark' },
  villager1:    { hair: 'hair',   skin: 'skin',    brows: true },
  shepherd:     { hair: 'hood',   skin: 'skinTan', brows: true, beard: 'beardGrey' },
  blacksmith:   { hair: 'bald',   skin: 'skinTan', brows: true, beard: 'beardDark', stash: 'beardDark' },
};

// -----------------------------------------------------------------------------
//  Build one villager group.
// -----------------------------------------------------------------------------
function buildVillager(n) {
  const G = geos();
  const M = mats();
  const g = new THREE.Group();
  const kind = KIND_BY_ID[n.id] || 'villager1';
  const toneMat = M[TONE_MAT[n.tone] || 'plank'];
  const look = LOOK_BY_KIND[kind] || LOOK_BY_KIND.villager1;
  const skinMat = M[look.skin] || M.daub;
  const seed = (n.pos[0] * 13.37 + n.pos[1] * 7.77) % 1; // deterministic variety

  // --- Legs (pivot at hip so swing rotates from the top) -------------------
  const hipY = 0.95;
  const legL = pivot(g, -0.27, hipY, 0);
  const legR = pivot(g,  0.27, hipY, 0);
  // leg block hangs below its pivot (pivot at top of leg)
  addPart(legL, G.leg, M.wood, 0, -0.475, 0);
  addPart(legR, G.leg, M.wood, 0, -0.475, 0);

  // --- Torso ---------------------------------------------------------------
  const torsoY = 1.62;
  const torso = addPart(g, G.torso, toneMat, 0, torsoY, 0);
  void torso;

  // --- Arms (pivot at shoulder) -------------------------------------------
  const shoulderY = 2.08;
  const armL = pivot(g, -0.76, shoulderY, 0);
  const armR = pivot(g,  0.76, shoulderY, 0);
  addPart(armL, G.arm, toneMat, 0, -0.5, 0);
  addPart(armR, G.arm, toneMat, 0, -0.5, 0);

  // --- Head (its own group so we can turn it toward the player) -----------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.72, 0);
  g.add(headGroup);
  const headTopY = 0; // head center is the local origin for the headGroup
  addPart(headGroup, G.head, skinMat, 0, headTopY, 0);
  addFace(headGroup, headTopY, look);
  addHair(headGroup, headTopY, look.hair);

  // --- Role props ----------------------------------------------------------
  addProps(g, kind, [armL, armR]);

  // --- Name label ----------------------------------------------------------
  const label = makeLabel(n.name);
  label.position.y = 3.95;
  g.add(label);

  // --- Interaction hitbox (child → follows the NPC) ------------------------
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 3.3, 1.3),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitbox.position.y = 1.65;
  hitbox.userData = { id: n.id, kind: 'npc', title: n.name };
  g.add(hitbox);

  // stow animation handles
  g.userData = {
    legs: [legL, legR],
    arms: [armL, armR],
    head: headGroup,
    torso,
    seed,
  };
  return g;
}

// -----------------------------------------------------------------------------
//  Resolve the player camera lazily. main.js sets globalThis.__Koy = {camera…}
//  right after createNPCs() returns; the loop calls update() later, so it is
//  always present by then. Safe no-op otherwise.
// -----------------------------------------------------------------------------
const _camVec = new THREE.Vector3();
function playerCamera() {
  const k = globalThis.__Koy;
  return k && k.camera ? k.camera : null;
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
    const ud = g.userData;
    const state = {
      target: home.clone(),
      idle: 1 + Math.random() * 2,
      phase: Math.random() * 6 + ud.seed * 6,
      breath: 0.6 + ud.seed * 0.8,            // per-instance breathing frequency
      lookPhase: ud.seed * Math.PI * 2,
      speed: 1.4,
      headYaw: 0,
    };

    const update = (dt) => {
      // --- wander state machine: idle → pick target → walk → repeat --------
      let moving = false;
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
          moving = true;
          const vx = (dx / dist) * state.speed;
          const vz = (dz / dist) * state.speed;
          const nx = THREE.MathUtils.clamp(g.position.x + vx * dt, -VILLAGE.walkableHalf, VILLAGE.walkableHalf);
          const nz = THREE.MathUtils.clamp(g.position.z + vz * dt, -VILLAGE.walkableHalf, VILLAGE.walkableHalf);
          g.position.x = nx; g.position.z = nz;
          g.rotation.y = Math.atan2(vx, vz);
          // stride cadence scales with speed; per-instance variety via breath.
          state.phase += dt * (7 + ud.seed * 3);
        }
      }

      // --- limb swing: stronger & faster when moving, tiny sway when idle --
      const swingAmt = moving ? 0.55 : 0.05 + Math.sin(state.phase * 0.25) * 0.02;
      const swing = moving ? Math.sin(state.phase) * swingAmt : Math.sin(state.phase * 0.5) * swingAmt;
      const [legL, legR] = ud.legs;
      const [armL, armR] = ud.arms;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      // arms counter-swing; idle arms settle slightly forward
      const armBase = moving ? 0 : 0.08;
      armL.rotation.x = -swing + armBase;
      armR.rotation.x = swing + armBase;

      // --- torso bob + idle breathing -------------------------------------
      if (moving) {
        // vertical bob timed to the stride
        g.position.y = Math.abs(Math.sin(state.phase)) * 0.06;
        ud.torso.rotation.x = Math.sin(state.phase) * 0.03;
      } else {
        // gentle breathing + faint weight shift
        const b = Math.sin(state.phase * state.breath);
        g.position.y = b * 0.025;
        ud.torso.rotation.x = b * 0.015;
      }

      // --- head turn: gently look toward the player when nearby/idle -------
      const cam = playerCamera();
      if (cam) {
        _camVec.set(cam.position.x, 0, cam.position.z);
        const dxp = _camVec.x - g.position.x;
        const dzp = _camVec.z - g.position.z;
        const distP = Math.hypot(dxp, dzp);
        // only head-track when the player is reasonably close (feels alive,
        // avoids every NPC staring from across the map).
        if (distP < 12) {
          // desired yaw is angle to player, expressed in the NPC's local frame
          const worldYawToPlayer = Math.atan2(dxp, dzp);
          let localYaw = worldYawToPlayer - g.rotation.y;
          // wrap to [-PI, PI]
          while (localYaw > Math.PI) localYaw -= Math.PI * 2;
          while (localYaw < -Math.PI) localYaw += Math.PI * 2;
          // clamp so the head doesn't spin all the way around; ease toward it
          const target = THREE.MathUtils.clamp(localYaw, -0.9, 0.9);
          // stronger attention when idle, subtler while walking
          const blend = moving ? 0.04 : 0.12;
          state.headYaw += (target - state.headYaw) * Math.min(1, blend * 60 * dt);
        } else {
          // far away: idle looking-about drift
          state.lookPhase += dt * 0.6;
          const drift = Math.sin(state.lookPhase) * 0.25;
          state.headYaw += (drift - state.headYaw) * Math.min(1, 0.04 * 60 * dt);
        }
      }
      ud.head.rotation.y = state.headYaw;
    };

    npcs.push({ group: g, update });
  }
  return npcs;
}
