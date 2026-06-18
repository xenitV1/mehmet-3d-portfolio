// =============================================================================
//  MEHMET'İN KÖYÜ — bootstrap & game loop
//  Three.js r184 · first-person voxel medieval portfolio
// =============================================================================

import * as THREE from 'three';
import { PLAYER } from './config.js';
import { START, BUILDINGS, NPCS } from './data/village.js';
import { reset, colliders, triggers } from './engine/registry.js';
import { createWorld } from './engine/world.js';
import { assembleVillage } from './props/buildings.js';
import { createNPCs } from './props/npcs.js';
import { createPlayer } from './engine/player.js';
import { createInteraction } from './engine/interaction.js';
import { createTouch } from './engine/touch.js';
import * as ui from './engine/ui.js';
import { create as createSky } from './effects/sky.js';
import { create as createAtmosphere } from './effects/atmosphere.js';
import { create as createWildlife } from './effects/wildlife.js';

const timer = new THREE.Timer();
const fwd = new THREE.Vector3();

function boot() {
  // --- Renderer --------------------------------------------------------------
  // Graceful fallback: if WebGL is disabled in the browser, show a help panel
  // instead of crashing with a blank page.
  // First peek at the GPU: detect software rendering (SwiftShader/llvmpipe) so
  // we can auto-lower quality — software WebGL is ~10x slower than hardware.
  const probeCv = document.createElement('canvas');
  const probe = probeCv.getContext('webgl2') || probeCv.getContext('webgl');
  let isSoftware = true;
  if (probe) {
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? probe.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    isSoftware = /swift|llvmpipe|software|microsoft basic/i.test(r || '');
  }

  // Touch / mobile detection. A device is "touch" only when it has NO fine
  // pointer (no mouse) — touch laptops report both fine + coarse, so they stay
  // on the desktop pointer-lock path where it works. Phones/tablets have no
  // fine pointer and so get the on-screen joystick/look controls instead.
  const isTouch = !window.matchMedia('(any-pointer: fine)').matches
    && (window.matchMedia('(any-pointer: coarse)').matches
      || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  if (isTouch) document.body.classList.add('touch');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      powerPreference: 'high-performance',
    });
  } catch (e) {
    console.error('WebGL init failed:', e);
    document.getElementById('intro')?.classList.remove('show');
    document.getElementById('fatal')?.classList.add('show');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.5 : (isSoftware ? 1 : 2)));
  if (isSoftware) console.info('[Köy] Yazılım WebGL algılandı — düşük kalite modu.');
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;     // PCFSoftShadowMap deprecated (r182)
  document.body.appendChild(renderer.domElement);

  // --- Scene + camera --------------------------------------------------------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(START.pos[0], PLAYER.eyeHeight, START.pos[1]);

  // --- Build the world -------------------------------------------------------
  reset();                       // clear any colliders/triggers from a hot reload
  const world = createWorld(scene, { shadowMapSize: (isSoftware || isTouch) ? 1024 : 2048 });
  assembleVillage(scene);
  const npcs = createNPCs(scene);

  // --- Player + interaction --------------------------------------------------
  const player = createPlayer(camera, renderer.domElement);
  const interaction = createInteraction(camera, player.controls);

  // --- Mobile touch controls (constructed only on touch devices) ------------
  // On touch, PointerLockControls can't engage, so we run the player + look
  // from an on-screen joystick + drag-to-look. The controller stays disabled
  // until the visitor taps Enter (see startPlay below).
  const touch = isTouch ? createTouch({ player, interaction }) : null;
  if (isTouch) {
    player.setTouchMode(true);
    interaction.setTouchMode(true);
  }

  const startPlay = isTouch
    ? () => { touch.enable(); ui.hideIntro(); ui.markStarted(); }
    : () => player.controls.lock();

  // --- Enrichment effects (parallel-agent team: sky, atmosphere, wildlife) ---
  // On software WebGL (SwiftShader), skip the animated extras (animals, torches,
  // smoke) — they cost many meshes + lights per frame. Keep the sky (cheap).
  // ?allfx (=1) forces ALL effects even in software mode — a debug/preview toggle
  // so the art team (and the manager) can screenshot & judge the wildlife/flags.
  const allfx = new URLSearchParams(location.search).get('allfx') === '1' || location.hash.includes('allfx');
  const effects = [];
  const fxMakers = (isSoftware && !allfx) ? [createSky] : [createSky, createAtmosphere, createWildlife];
  for (const make of fxMakers) {
    try {
      const e = make(scene);
      if (e && e.update) effects.push(e.update);
    } catch (err) { console.error('Effect init failed:', err); }
  }
  // The Keep beacon ticks every frame in both software + hardware modes (one
  // sprite opacity update — essentially free).
  if (world && world.beacon && world.beacon.update) effects.push(world.beacon.update);

  // --- UI wiring -------------------------------------------------------------
  // startPlay is the single "enter the village" entry point for both desktop
  // (locks pointer) and touch (enables the on-screen controls). ui.js calls it
  // on Enter, on panel/guide close (resume), and on guide fast-travel.
  ui.init(startPlay);

  // Fast-travel from the Guide: teleport the player near a building/NPC and
  // face it. Returns true if a known target was found.
  // Resolves a place id → world XZ from the manifest, then sets the player a
  // few units back from it along +Z of the target's facing, clamped inside the
  // walls and out of any collider, and rotates the camera to look at it.
  const _look = new THREE.Vector3();
  function travelTo(id, p, npcList) {
    let tx = null, tz = null;
    const b = BUILDINGS.find((x) => x.id === id);
    if (b) { tx = b.pos[0]; tz = b.pos[1]; }
    else {
      const n = NPCS.find((x) => x.id === id);
      if (n) { tx = n.pos[0]; tz = n.pos[1]; }
    }
    if (tx == null) return false;

    // Approach from the south (+Z) of the target so its +Z face (doors/signs)
    // is toward the player. Step back ~6 units, clamp to walkable area, and
    // nudge out of colliders if the chosen spot is blocked.
    const standoff = 6.5;
    let px = tx, pz = tz + standoff;
    const lim = 56;
    px = THREE.MathUtils.clamp(px, -lim, lim);
    pz = THREE.MathUtils.clamp(pz, -lim, lim);
    // If blocked, scan a small ring for a free spot.
    if (p.blocked && p.blocked(px, pz)) {
      for (let r = 2; r <= 10; r += 2) {
        let found = false;
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
          const cx = THREE.MathUtils.clamp(tx + Math.cos(a) * r, -lim, lim);
          const cz = THREE.MathUtils.clamp(tz + Math.sin(a) * r, -lim, lim);
          if (!p.blocked(cx, cz)) { px = cx; pz = cz; found = true; break; }
        }
        if (found) break;
      }
    }

    camera.position.set(px, PLAYER.eyeHeight, pz);
    // Face the target. PointerLockControls reads the camera quaternion each
    // mousemove, so setting it directly here carries forward.
    _look.set(tx, PLAYER.eyeHeight, tz);
    camera.lookAt(_look);
    return true;
  }
  ui.setTravel((id) => travelTo(id, player, npcs));

  ui.showIntro();
  ui.markStartScreen();

  player.controls.addEventListener('lock', () => { ui.hideIntro(); ui.markStarted(); });
  player.controls.addEventListener('unlock', () => {
    // If a panel or the guide is open, the unlock was intentional (E opened a
    // panel, or the guide was summoned) — don't yank the intro over them.
    if (ui.isOpen() || ui.isGuideOpen()) return;
    ui.showIntro();
    // Reflect current exploration progress on the pause screen.
    ui.markStarted();
  });

  // Dev helper — inspect from the browser console (window.__Koy)
  globalThis.__Koy = { camera, player, npcs, scene, colliders, triggers };

  // --- Resize ----------------------------------------------------------------
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // --- Loop ------------------------------------------------------------------
  let shadowsBaked = false;
  renderer.setAnimationLoop(() => {
    timer.update();                       // MUST precede getDelta/getElapsed (Timer vs Clock)
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();

    // Touch: pause movement whenever an overlay (panel/guide) covers the
    // canvas, and push this frame's joystick/look input into the player.
    if (touch) {
      touch.setPaused(ui.isOpen() || ui.isGuideOpen());
      touch.update();
    }

    player.update(dt);
    interaction.update();
    for (const n of npcs) n.update(dt);
    for (const u of effects) u(dt, t);    // sky/atmosphere/wildlife animation

    // HUD
    ui.updateLocation(camera.position.x, camera.position.z);
    ui.tickTips(dt);
    camera.getWorldDirection(fwd);
    ui.drawMinimap(
      { x: camera.position.x, z: camera.position.z, angle: Math.atan2(fwd.x, fwd.z) },
      npcs.map((n) => ({ x: n.group.position.x, z: n.group.position.z })),
    );

    renderer.render(scene, camera);

    // The village is static → render shadows once, then freeze the shadow pass.
    // (NPC/animal shadows won't update, but the perf gain is large.)
    if (!shadowsBaked) {
      renderer.shadowMap.autoUpdate = false;
      shadowsBaked = true;
    }
  });
}

boot();
