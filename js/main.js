// =============================================================================
//  MEHMET'İN KÖYÜ — bootstrap & game loop
//  Three.js r184 · first-person voxel medieval portfolio
// =============================================================================

import * as THREE from 'three';
import { PLAYER } from './config.js';
import { START } from './data/village.js';
import { reset, colliders, triggers } from './engine/registry.js';
import { createWorld } from './engine/world.js';
import { assembleVillage } from './props/buildings.js';
import { createNPCs } from './props/npcs.js';
import { createPlayer } from './engine/player.js';
import { createInteraction } from './engine/interaction.js';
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSoftware ? 1 : 2));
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
  createWorld(scene, { shadowMapSize: isSoftware ? 1024 : 2048 });
  assembleVillage(scene);
  const npcs = createNPCs(scene);

  // --- Player + interaction --------------------------------------------------
  const player = createPlayer(camera, renderer.domElement);
  const interaction = createInteraction(camera, player.controls);

  // --- Enrichment effects (parallel-agent team: sky, atmosphere, wildlife) ---
  // On software WebGL (SwiftShader), skip the animated extras (animals, torches,
  // smoke) — they cost many meshes + lights per frame. Keep the sky (cheap).
  const effects = [];
  const fxMakers = isSoftware ? [createSky] : [createSky, createAtmosphere, createWildlife];
  for (const make of fxMakers) {
    try {
      const e = make(scene);
      if (e && e.update) effects.push(e.update);
    } catch (err) { console.error('Effect init failed:', err); }
  }

  // --- UI wiring -------------------------------------------------------------
  ui.init(() => player.controls.lock());
  ui.showIntro();

  player.controls.addEventListener('lock', () => ui.hideIntro());
  player.controls.addEventListener('unlock', () => { if (!ui.isOpen()) ui.showIntro(); });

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
