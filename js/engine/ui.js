// =============================================================================
//  UI — DOM overlay: intro, HUD, interaction prompt, info panels, minimap,
//       guide/index, exploration tracking.
//  Bilingual (TR/EN) via /js/data/i18n.js — pick() resolves content, t() for chrome.
// =============================================================================

import { BUILDINGS, NPCS, TIPS, START } from '../data/village.js';
import { lang, t, pick, onChange, toggleLang } from '../data/i18n.js';

const $ = (id) => document.getElementById(id);
let panelOpen = false;
let guideOpen = false;
let currentId = null;
let onEnterCb = null;
let tipTimer = 0, tipIndex = 0;
let focusId = null;
let onTravelCb = null;       // fast-travel hook set by main.js (player teleport)

const BUILDING_BY_ID = new Map(BUILDINGS.map((b) => [b.id, b]));
const NPC_BY_ID = new Map(NPCS.map((n) => [n.id, n]));

// Every place a visitor can open (buildings + NPCs). Order = manifest order,
// which is the curated "story" order. Used by the guide grid.
const PLACES = [
  ...BUILDINGS.map((b) => ({ id: b.id, kind: 'building', icon: b.content?.icon })),
  ...NPCS.map((n) => ({ id: n.id, kind: 'npc', icon: '🗣️' })),
];
const TOTAL_PLACES = PLACES.length;

// --- Exploration tracking -----------------------------------------------------
// Persist which panels the visitor has opened. Fuels the progress chip, the
// guide's "seen" badges, and the pause-screen progress bar. localStorage is
// best-effort (private mode / disabled → in-memory only).
const VISITED_KEY = 'koy-visited';
let visited;
try {
  visited = new Set(JSON.parse(localStorage.getItem(VISITED_KEY) || '[]'));
} catch (_) { visited = new Set(); }

function markVisited(id) {
  if (!id || visited.has(id)) return;
  visited.add(id);
  try { localStorage.setItem(VISITED_KEY, JSON.stringify([...visited])); } catch (_) {}
  renderExploreChip();
  // Refresh the guide grid badges + progress if it's open.
  if (guideOpen) renderGuideGrid();
}

function visitedCount() { return visited.size; }

export function init(onEnter) {
  onEnterCb = onEnter;

  const enter = () => onEnterCb && onEnterCb();
  $('intro').addEventListener('click', enter);
  $('enterBtn').addEventListener('click', (e) => { e.stopPropagation(); enter(); });

  const close = () => { closePanel(); onEnterCb && onEnterCb(); };
  $('panel-close').addEventListener('click', close);
  $('panel').addEventListener('click', (e) => { if (e.target.id === 'panel') close(); });

  // Guide openers (intro + HUD) + closer + backdrop + Esc
  const openGuide = (e) => { e?.stopPropagation(); showGuide(); };
  $('guideBtn').addEventListener('click', openGuide);
  $('guideBtnHud').addEventListener('click', openGuide);
  $('guide-close').addEventListener('click', hideGuide);
  $('guide').addEventListener('click', (e) => { if (e.target.id === 'guide') hideGuide(); });

  // Global key handling: Esc closes whichever overlay is on top; G/M opens the
  // guide from anywhere (solves the "where do I go?" friction without needing
  // the cursor).
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      // Panel takes priority; then guide.
      if (panelOpen) { closePanel(); return; }
      if (guideOpen) { hideGuide(); return; }
    }
    // G or M toggles the guide — but ignore when typing into a field, and
    // ignore while a panel is open (so the visitor reads undisturbed).
    if ((e.code === 'KeyG' || e.code === 'KeyM') && !panelOpen && !guideOpen) {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      showGuide();
    }
  });

  // Language toggle (all buttons)
  const onLang = (e) => { e?.stopPropagation(); toggleLang(); };
  $('langToggle').addEventListener('click', onLang);
  $('langToggleHud').addEventListener('click', onLang);

  // Skip link → move focus to the primary action (keyboard a11y).
  const skip = $('skip-link');
  if (skip) skip.addEventListener('click', (e) => {
    e.preventDefault();
    const btn = $('enterBtn');
    if (btn) btn.focus();
  });

  // Re-apply everything when the language changes
  onChange(() => {
    applyChrome();
    if (panelOpen && currentId) openPanel(currentId);   // re-render open panel
    if (guideOpen) renderGuide();                        // re-render guide
  });

  applyChrome();
  renderExploreChip();
}

/** Fill all static chrome text from the i18n dictionary (called on load + lang change). */
export function applyChrome() {
  document.documentElement.lang = lang;
  document.title = t('brand') + ' · 3D Portfolio';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });

  // Fatal-panel Chrome steps (array of HTML strings) — populated eagerly so
  // they exist even if the language never changes.
  const list = $('fatalChromeList');
  if (list) list.innerHTML = t('fatalChrome').map((s) => `<li>${s}</li>`).join('');

  // Language buttons show the language you can switch TO
  const lbl = t('langOther');
  $('langToggle').textContent = lbl;
  $('langToggleHud').textContent = lbl;

  // Current tip (set on load + re-translated on language change)
  const tipEl = $('tip');
  if (tipEl) tipEl.textContent = pick(TIPS[tipIndex]);

  // Static counts in the guide header (the grid fills its own).
  const gTotal = $('guide-progress-total');
  if (gTotal) gTotal.textContent = String(TOTAL_PLACES);
  const eTotal = $('explore-total');
  if (eTotal) eTotal.textContent = String(TOTAL_PLACES);

  // Re-apply the intro/pause CTA + progress AFTER the data-i18n pass, so a
  // language toggle while paused keeps "Resume" (not "Enter the Village").
  applyIntroState();
}

export function showIntro() { $('intro').classList.add('show'); }
export function hideIntro() { $('intro').classList.remove('show'); }

// --- Pause vs. start state ---------------------------------------------------
// The intro overlay doubles as the pause screen. After the first entry we
// switch it to a "paused" presentation: the primary CTA becomes Resume, a
// Restart option appears, and exploration progress is shown.
let hasStarted = false;
export function markStarted() {
  hasStarted = true;
  $('intro').dataset.state = 'paused';
  applyIntroState();
}
export function markStartScreen() {
  $('intro').dataset.state = 'start';
  applyIntroState();
}
function applyIntroState() {
  const paused = hasStarted;
  // Swap the primary CTA label.
  const btn = $('enterBtn');
  if (btn) btn.textContent = paused ? t('resumeBtn') : t('enterBtn');
  // Show + populate the exploration progress block on the pause screen.
  const prog = $('intro-progress');
  if (prog) {
    prog.hidden = !paused;
    if (paused) {
      const fill = $('intro-progress-fill');
      const txt = $('intro-progress-text');
      const n = visitedCount();
      if (fill) fill.style.width = `${Math.round((n / TOTAL_PLACES) * 100)}%`;
      if (txt) txt.textContent = `${n} / ${TOTAL_PLACES} · ${t('guideProgress')}`;
    }
  }
}

export function focus(obj) {
  focusId = obj ? obj.id : null;
  const el = $('prompt');
  if (!obj) { el.classList.remove('show'); el.textContent = ''; return; }
  const verb = obj.kind === 'npc' ? t('talk') : t('inspect');
  el.innerHTML = `<kbd>E</kbd> ${verb} · <b>${escapeHtml(pick(obj.title))}</b>`;
  el.classList.add('show');
}

export function openPanel(id) {
  currentId = id;
  markVisited(id);
  const bRaw = BUILDING_BY_ID.get(id);
  const nRaw = NPC_BY_ID.get(id);
  let icon, title, sub, html;

  if (bRaw) {
    const b = pick(bRaw);
    icon = b.content.icon || '🏚️';
    title = b.title; sub = b.subtitle;
    html = renderBuilding(b.content);
  } else if (nRaw) {
    const n = pick(nRaw);
    icon = '🗣️'; title = n.name; sub = n.role;
    html = renderNPC(n);
  } else {
    return;
  }

  $('panel-icon').textContent = icon;
  $('panel-title').textContent = title;
  $('panel-sub').textContent = sub;
  $('panel-body').innerHTML = html;
  $('panel').classList.add('show');
  panelOpen = true;
  // Scroll-unroll reveal: restart the card-rise animation so every open
  // feels like a page being laid down.
  const card = $('panel').querySelector('.panel-card');
  if (card) {
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
  }
  focus(null);
  // Move keyboard focus into the panel and trap it while open.
  trapFocus($('panel'));
}

export function closePanel() {
  $('panel').classList.remove('show');
  panelOpen = false;
  currentId = null;
}

export function isOpen() { return panelOpen; }

// --- Focus trap (a11y) --------------------------------------------------------
// While an overlay is open, Tab cycles within it and the close control is the
// first focusable element. Restores focus to the previously-focused element on
// close. Lightweight: scans the overlay root each time it opens.
let lastFocused = null;
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea';
function trapFocus(root) {
  if (!root) return;
  lastFocused = document.activeElement;
  const items = () => root.querySelectorAll(FOCUSABLE);
  // Focus the first focusable (the close button) for immediate keyboard access.
  const first = items()[0];
  if (first) first.focus();
  const handler = (e) => {
    if (e.key !== 'Tab') return;
    const arr = items();
    if (!arr.length) return;
    const f = arr[0], l = arr[arr.length - 1];
    if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); }
    else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
  };
  root.addEventListener('keydown', handler);
  // Detach the trap when the overlay closes (observed via class removal).
  const mo = new MutationObserver(() => {
    if (!root.classList.contains('show')) {
      root.removeEventListener('keydown', handler);
      mo.disconnect();
      if (lastFocused && typeof lastFocused.focus === 'function') {
        // Defer so the element is interactive again.
        requestAnimationFrame(() => lastFocused.focus());
      }
    }
  });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
}

// --- content renderers (receive already-resolved content via pick()) ---------
function renderBuilding(c) {
  let h = '';
  if (c.intro) h += `<p class="intro">${escapeHtml(c.intro)}</p>`;
  for (const s of (c.sections || [])) h += renderSection(s);
  if (c.links && c.links.length) {
    h += '<div class="links">' +
      c.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${escapeHtml(l.label)}</a>`).join('') +
      '</div>';
  }
  return h;
}

function renderSection(s) {
  let body = '';
  switch (s.type) {
    case 'text': body = `<p>${escapeHtml(s.data)}</p>`; break;
    case 'list': body = `<ul>${s.data.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`; break;
    case 'stats': body = '<div class="stats">' +
      s.data.map((d) => `<div class="stat"><b>${escapeHtml(d.value)}</b><span>${escapeHtml(d.label)}</span></div>`).join('') +
      '</div>'; break;
    case 'rows': body = '<table class="rows">' +
      s.data.map((r) => `<tr>${r.cols.map((co, i) => `<${i === 0 ? 'th' : 'td'}>${escapeHtml(co)}</${i === 0 ? 'th' : 'td'}>`).join('')}</tr>`).join('') +
      '</table>'; break;
    case 'projects': body = s.data.map(renderProject).join(''); break;
    default: body = '';
  }
  return `<section><h3>${escapeHtml(s.h)}</h3>${body}</section>`;
}

function renderProject(p) {
  return `<div class="project">
    <div class="project-head"><b>${escapeHtml(p.name)}</b> <span>${escapeHtml(p.tagline || '')}</span></div>
    ${p.url ? `<div class="project-url">${escapeHtml(p.url)}</div>` : ''}
    ${p.metric ? `<div class="project-metric">${escapeHtml(p.metric)}</div>` : ''}
    ${p.points ? `<ul>${p.points.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
    ${p.tech ? `<div class="tech">${p.tech.map((tk) => `<span>${escapeHtml(tk)}</span>`).join('')}</div>` : ''}
  </div>`;
}

function renderNPC(n) {
  // The NPC "panel" is a spoken dialog — give it an accessible heading.
  return `<div class="dialog" role="group" aria-label="${escapeHtml(t('dialogHeading'))}">
    ${n.dialog.map((line, i) => `<p class="${i === n.dialog.length - 1 ? 'last' : ''}">“${escapeHtml(line)}”</p>`).join('')}
  </div>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// --- Exploration progress chip ------------------------------------------------
function renderExploreChip() {
  const chip = $('explore-chip');
  if (!chip) return;
  const n = visitedCount();
  const count = $('explore-count');
  if (count) count.textContent = String(n);
  chip.classList.toggle('active', n > 0);
  chip.classList.toggle('complete', n >= TOTAL_PLACES);
}

// --- Guide / village index ----------------------------------------------------
// Build the contact links once (same set shown on the Keep panel + the guide
// footer) so the guide is a self-contained "recruiter landing" surface.
function guideContactLinks() {
  // Pull from the Keep building's link set if present, else a sane default.
  const keep = BUILDING_BY_ID.get('keep');
  const links = (keep && keep.content && keep.content.links) || [];
  return links;
}

function showGuide() {
  guideOpen = true;
  renderGuide();
  $('guide').classList.add('show');
  // If the pointer is locked (playing), release it so the cursor can click
  // the guide. main.js's unlock handler sees isGuideOpen() and won't show
  // the intro over the guide.
  if (document.pointerLockElement) document.exitPointerLock();
  trapFocus($('guide'));
}

function hideGuide() {
  guideOpen = false;
  $('guide').classList.remove('show');
  // Returning to the right context:
  //  • mid-game (paused to browse) → resume play (lock pointer)
  //  • start screen → bring the intro back
  // Both happen inside the user gesture that closed the guide.
  if (hasStarted) { onEnterCb && onEnterCb(); }
  else { showIntro(); markStartScreen(); }
}

function renderGuide() {
  // Header progress
  const n = visitedCount();
  const fill = $('guide-progress-fill');
  const cnt = $('guide-progress-count');
  if (fill) fill.style.width = `${Math.round((n / TOTAL_PLACES) * 100)}%`;
  if (cnt) cnt.textContent = String(n);
  renderGuideGrid();
  // Contact footer
  const c = $('guide-contact');
  if (c) {
    const links = guideContactLinks();
    c.innerHTML = links.map((l) =>
      `<a href="${l.url}" target="_blank" rel="noopener">${escapeHtml(l.label)}</a>`,
    ).join('');
  }
}

function renderGuideGrid() {
  const grid = $('guide-grid');
  if (!grid) return;
  const parts = PLACES.map((p) => {
    let name, sub, icon = p.icon || '🏚️';
    if (p.kind === 'building') {
      const b = BUILDING_BY_ID.get(p.id);
      const r = pick(b);
      name = r.title; sub = r.subtitle;
      icon = (b.content && b.content.icon) || icon;
    } else {
      const n = pick(NPC_BY_ID.get(p.id));
      name = n.name; sub = n.role; icon = '🗣️';
    }
    const seen = visited.has(p.id);
    const cta = seen ? t('guideExplored') : t('guideExplore');
    return `<button type="button" class="guide-item${seen ? ' visited' : ''}" data-place="${p.id}" aria-label="${escapeHtml(pick(name))}">
      <span class="guide-item-head">
        <span class="guide-item-icon" aria-hidden="true">${icon}</span>
        <span class="guide-item-name">${escapeHtml(pick(name))}</span>
      </span>
      <span class="guide-item-sub">${escapeHtml(pick(sub))}</span>
      <span class="guide-item-cta">${cta}</span>
    </button>`;
  });
  grid.innerHTML = parts.join('');
  // Wire clicks → fast-travel
  grid.querySelectorAll('.guide-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.place;
      hideGuide();
      travelTo(id);
    });
  });
}

// Fast-travel: teleport the player near a place and re-lock the pointer.
// Falls back to just re-entering if no travel hook / unknown id.
function travelTo(id) {
  if (onTravelCb) {
    const ok = onTravelCb(id);
    if (ok) { onEnterCb && onEnterCb(); return; }
  }
  onEnterCb && onEnterCb();
}

// main.js registers the travel callback so ui.js stays free of three deps.
export function setTravel(fn) { onTravelCb = fn; }
export function isGuideOpen() { return guideOpen; }

// --- HUD: location label + rotating tips -------------------------------------
export function updateLocation(playerX, playerZ) {
  let nearest = null, best = 12 * 12;
  for (const b of BUILDINGS) {
    const dx = b.pos[0] - playerX, dz = b.pos[1] - playerZ;
    const d = dx * dx + dz * dz;
    if (d < best) { best = d; nearest = b; }
  }
  $('location').textContent = nearest ? pick(nearest.title) : t('plaza');
}

export function tickTips(dt) {
  tipTimer += dt;
  if (tipTimer > 6) {
    tipTimer = 0;
    tipIndex = (tipIndex + 1) % TIPS.length;
    $('tip').textContent = pick(TIPS[tipIndex]);
  }
}

// --- Minimap (top-down canvas) -----------------------------------------------
const MM = { size: 160, pad: 8 };
export function drawMinimap(player, npcPositions) {
  const cv = $('minimap');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const span = 2 * 64;
  const scale = (Math.min(W, H) - MM.pad * 2) / span;
  const cx = (x) => W / 2 + x * scale;
  const cz = (z) => H / 2 + z * scale;

  ctx.clearRect(0, 0, W, H);
  // Vellum field — warm parchment-tinted dark, reads as a stained map.
  ctx.fillStyle = 'rgba(34,22,9,0.6)';
  ctx.fillRect(0, 0, W, H);
  // Village boundary — gold keyline.
  ctx.strokeStyle = 'rgba(200,152,58,0.7)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx(-62), cz(-62), 62 * 2 * scale, 62 * 2 * scale);

  for (const b of BUILDINGS) {
    // Keep = bright gold, focused = gold-leaf, visited = filled bronze,
    // others = hollow bronze ring (unexplored).
    const seen = visited.has(b.id);
    ctx.fillStyle = b.type === 'keep'
      ? '#e8b84b'
      : (b.id === focusId ? '#f3d27a' : (seen ? '#b8924e' : '#9a7b46'));
    const r = b.type === 'keep' ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(cx(b.pos[0]), cz(b.pos[1]), r, 0, Math.PI * 2);
    if (!seen && b.type !== 'keep') {
      // hollow ring for unexplored buildings
      ctx.strokeStyle = '#9a7b46'; ctx.lineWidth = 1.4; ctx.stroke();
    } else {
      ctx.fill();
    }
  }
  // NPCs — soft sage dots (the living villagers).
  ctx.fillStyle = '#cfe0c0';
  for (const p of npcPositions) {
    ctx.beginPath(); ctx.arc(cx(p.x), cz(p.z), 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // Player — gold-leaf arrowhead.
  ctx.save();
  ctx.translate(cx(player.x), cz(player.z));
  ctx.rotate(-player.angle);
  ctx.fillStyle = '#f3d27a';
  ctx.beginPath();
  ctx.moveTo(0, -5); ctx.lineTo(3.5, 4); ctx.lineTo(-3.5, 4); ctx.closePath();
  ctx.fill();
  ctx.restore();
}
