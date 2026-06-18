// =============================================================================
//  INTERACTION — look at a building/NPC, press E to open its panel
//
//  Works with pointer locked (mouse hidden): we raycast from SCREEN CENTER
//  (NDC 0,0) forward each frame against registry.triggers. If something with
//  userData.id is within reach, we show a prompt; pressing E opens its panel
//  (and unlocks the pointer so the user can click links).
// =============================================================================

import * as THREE from 'three';
import { INTERACT } from '../config.js';
import { triggers } from './registry.js';
import { focus as uiFocus, openPanel } from './ui.js';

const CENTER = new THREE.Vector2(0, 0); // NDC center = screen center
const ray = new THREE.Raycaster();

export function createInteraction(camera, controls) {
  let current = null; // currently focused { id, kind, title } | null

  function findFocused() {
    ray.setFromCamera(CENTER, camera);
    ray.far = INTERACT.reach;
    const hits = ray.intersectObjects(triggers, true);
    for (const hit of hits) {
      let o = hit.object;
      while (o && !o.userData?.id) o = o.parent;
      if (o && o.userData.id) return { id: o.userData.id, kind: o.userData.kind, title: o.userData.title || '' };
    }
    return null;
  }

  function update() {
    if (!controls.isLocked) {
      if (current) { current = null; uiFocus(null); }
      return;
    }
    const f = findFocused();
    if (f?.id !== current?.id) {
      current = f;
      uiFocus(current);
    }
  }

  // E to interact (only when locked & focused)
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE') return;
    if (!controls.isLocked || !current) return;
    openPanel(current.id);
    controls.unlock();
  });

  return { update };
}
