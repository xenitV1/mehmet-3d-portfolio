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
  // Set by main.js on touch devices so the look-raycast runs even though
  // pointer-lock never engages. Desktop leaves this false.
  let touchMode = false;
  function setTouchMode(on) { touchMode = !!on; }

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
    // Desktop: only raycast while pointer is locked. Touch: raycast whenever
    // touch mode is active (the crosshair is screen-center in both cases).
    const active = controls.isLocked || touchMode;
    if (!active) {
      if (current) { current = null; uiFocus(null); }
      return;
    }
    const f = findFocused();
    if (f?.id !== current?.id) {
      current = f;
      uiFocus(current);
    }
  }

  function hasFocus() { return current != null; }

  // Trigger the focused object's panel. On desktop this also releases the
  // pointer lock (so the cursor can click links inside the panel); on touch
  // there's no lock to release — movement is paused separately by main.js via
  // the overlay-open check.
  function interact() {
    if (!current) return false;
    if (!touchMode && !controls.isLocked) return false;
    openPanel(current.id);
    if (!touchMode) controls.unlock();
    return true;
  }

  // E to interact (desktop keyboard path). Touch uses the on-screen button
  // which calls interact() directly.
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE') return;
    if (!controls.isLocked || !current) return;
    openPanel(current.id);
    controls.unlock();
  });

  return { update, interact, hasFocus, setTouchMode };
}
