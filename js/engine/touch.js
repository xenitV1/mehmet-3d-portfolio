// =============================================================================
//  TOUCH CONTROLS — mobile first-person navigation
//
//  PointerLockControls can't lock on touch devices (the Pointer Lock API is
//  unsupported on iOS Safari and useless on Android Chrome). So on touch we
//  bypass pointer-lock entirely and drive the player + camera from raw touch
//  events:
//
//    • LEFT half of screen  → dynamic virtual joystick (walk / strafe)
//    • RIGHT half of screen → drag to look (yaw + pitch, like a trackpad)
//    • ✦ button (bottom-right) → interact (the E key equivalent)
//    • » button            → run toggle (the Shift key equivalent)
//
//  Routing: touches are assigned by identifier to either the move or the look
//  controller based on their start X, so the player can walk + look at once.
//  The whole surface only activates during play; when paused (panel/guide open
//  or intro showing) touches pass through to the overlay beneath untouched.
//
//  Everything here is no-op on desktop — main.js only constructs this when
//  isTouch is true, and it stays disabled until the visitor taps Enter.
// =============================================================================

const LOOK_SENS = 0.0045;   // radians per pixel of drag (tunable)
const RUN_THRESHOLD = 0.82; // joystick magnitude above which we auto-run
const MAX_RADIUS = 56;      // joystick travel (px) before clamping

export function createTouch({ player, interaction }) {
  // --- Build the DOM overlay once -------------------------------------------
  const root = document.createElement('div');
  root.id = 'touch-ui';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="joy-base hidden"><div class="joy-knob"></div></div>
    <button type="button" class="touch-btn touch-run" aria-pressed="false" aria-label="Run">»</button>
    <button type="button" class="touch-btn touch-interact" disabled aria-label="Interact">✦</button>
  `;
  document.body.appendChild(root);

  const joyBase = root.querySelector('.joy-base');
  const joyKnob = root.querySelector('.joy-knob');
  const interactBtn = root.querySelector('.touch-interact');
  const runBtn = root.querySelector('.touch-run');

  // --- Controller state ------------------------------------------------------
  const st = {
    enabled: false,       // active during play (after Enter)
    paused: false,        // a panel/guide/intro is covering the canvas
    moveId: null,         // touch.identifier driving the joystick
    lookId: null,         // touch.identifier driving the look
    origin: { x: 0, y: 0 },
    move: { x: 0, y: 0 },     // -1..1; x = strafe(right+), y = forward(+)
    last: { x: 0, y: 0 },
    look: { x: 0, y: 0 },     // accumulated deltas, consumed each frame
    runToggle: false,
    wasFocused: false,
  };

  // --- Joystick (dynamic: the base appears under the first left-side touch) -
  function startMove(t) {
    st.moveId = t.identifier;
    st.origin.x = t.clientX;
    st.origin.y = t.clientY;
    st.move.x = 0; st.move.y = 0;
    joyBase.style.left = t.clientX + 'px';
    joyBase.style.top = t.clientY + 'px';
    joyBase.classList.remove('hidden');
    joyKnob.style.transform = 'translate(-50%, -50%)';
  }
  function updateMove(t) {
    let dx = t.clientX - st.origin.x;
    let dy = t.clientY - st.origin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) { dx = (dx / dist) * MAX_RADIUS; dy = (dy / dist) * MAX_RADIUS; }
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    st.move.x = dx / MAX_RADIUS;     // right +
    st.move.y = -dy / MAX_RADIUS;    // up on screen = forward +
  }
  function endMove() {
    st.moveId = null;
    st.move.x = 0; st.move.y = 0;
    joyBase.classList.add('hidden');
  }

  // --- Look (drag anywhere on the right half) -------------------------------
  function startLook(t) {
    st.lookId = t.identifier;
    st.last.x = t.clientX;
    st.last.y = t.clientY;
  }
  function updateLook(t) {
    st.look.x += t.clientX - st.last.x;
    st.look.y += t.clientY - st.last.y;
    st.last.x = t.clientX;
    st.last.y = t.clientY;
  }
  function endLook() { st.lookId = null; }

  // --- Touch routing (document-level; zones are decorative) -----------------
  // Buttons carry their own handlers + stopPropagation, so any touch reaching
  // here started on empty canvas space. Route by start X.
  function onTouchStart(e) {
    if (!st.enabled || st.paused) return;
    for (const t of e.changedTouches) {
      if (t.target.closest('.touch-btn')) continue;
      const left = t.clientX < window.innerWidth * 0.5;
      if (left && st.moveId === null) startMove(t);
      else if (!left && st.lookId === null) startLook(t);
    }
    e.preventDefault();
  }
  function onTouchMove(e) {
    if (!st.enabled || st.paused) return;
    for (const t of e.changedTouches) {
      if (t.identifier === st.moveId) updateMove(t);
      else if (t.identifier === st.lookId) updateLook(t);
    }
    e.preventDefault();
  }
  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === st.moveId) endMove();
      else if (t.identifier === st.lookId) endLook();
    }
  }

  document.addEventListener('touchstart', onTouchStart, { passive: false });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  document.addEventListener('touchend', onTouchEnd);
  document.addEventListener('touchcancel', onTouchEnd);

  // --- Buttons ---------------------------------------------------------------
  // Interact: fires the E-equivalent only when something is focused.
  interactBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!st.enabled || st.paused || interactBtn.disabled) return;
    interaction.interact();
  }, { passive: false });
  interactBtn.addEventListener('click', (e) => e.stopPropagation());

  // Run: toggles a sticky run state (also auto-runs on hard joystick push).
  runBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!st.enabled || st.paused) return;
    st.runToggle = !st.runToggle;
    runBtn.setAttribute('aria-pressed', String(st.runToggle));
    runBtn.classList.toggle('active', st.runToggle);
  }, { passive: false });
  runBtn.addEventListener('click', (e) => e.stopPropagation());

  // --- Per-frame push into the player ---------------------------------------
  function update() {
    if (!st.enabled) return;
    if (st.paused) { player.setTouchMove(0, 0, false); return; }

    const mag = Math.hypot(st.move.x, st.move.y);
    const running = st.runToggle || mag > RUN_THRESHOLD;
    player.setTouchMove(st.move.y, st.move.x, running);   // forward, strafe

    if (st.look.x || st.look.y) {
      player.setTouchLook(st.look.x, st.look.y);
      st.look.x = 0; st.look.y = 0;
    }

    // Light up the interact button whenever a building/NPC is in reach.
    const focused = interaction.hasFocus();
    if (focused !== st.wasFocused) {
      interactBtn.disabled = !focused;
      interactBtn.classList.toggle('ready', focused);
      st.wasFocused = focused;
    }
  }

  function enable() {
    st.enabled = true;
    st.paused = false;
    root.classList.add('active');
  }
  function disable() {
    st.enabled = false;
    st.move.x = 0; st.move.y = 0;
    player.setTouchMove(0, 0, false);
    root.classList.remove('active');
    joyBase.classList.add('hidden');
  }
  function setPaused(p) {
    st.paused = p;
    if (p) { st.move.x = 0; st.move.y = 0; player.setTouchMove(0, 0, false); }
  }

  return { enable, disable, setPaused, update };
}
