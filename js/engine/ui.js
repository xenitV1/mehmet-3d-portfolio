// =============================================================================
//  UI — DOM overlay: intro, HUD, interaction prompt, info panels, minimap
//  Bilingual (TR/EN) via /js/data/i18n.js — pick() resolves content, t() for chrome.
// =============================================================================

import { BUILDINGS, NPCS, TIPS, START } from '../data/village.js';
import { lang, t, pick, onChange, toggleLang } from '../data/i18n.js';

const $ = (id) => document.getElementById(id);
let panelOpen = false;
let currentId = null;
let onEnterCb = null;
let tipTimer = 0, tipIndex = 0;
let focusId = null;

const BUILDING_BY_ID = new Map(BUILDINGS.map((b) => [b.id, b]));
const NPC_BY_ID = new Map(NPCS.map((n) => [n.id, n]));

export function init(onEnter) {
  onEnterCb = onEnter;

  const enter = () => onEnterCb && onEnterCb();
  $('intro').addEventListener('click', enter);
  $('enterBtn').addEventListener('click', (e) => { e.stopPropagation(); enter(); });

  const close = () => { closePanel(); onEnterCb && onEnterCb(); };
  $('panel-close').addEventListener('click', close);
  $('panel').addEventListener('click', (e) => { if (e.target.id === 'panel') close(); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && panelOpen) closePanel();
  });

  // Language toggle (both buttons)
  const onLang = (e) => { e?.stopPropagation(); toggleLang(); };
  $('langToggle').addEventListener('click', onLang);
  $('langToggleHud').addEventListener('click', onLang);

  // Re-apply everything when the language changes
  onChange(() => {
    applyChrome();
    if (panelOpen && currentId) openPanel(currentId);   // re-render open panel
  });

  applyChrome();
}

/** Fill all static chrome text from the i18n dictionary (called on load + lang change). */
export function applyChrome() {
  document.documentElement.lang = lang;
  document.title = t('brand') + ' · 3D Portfolio';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });

  // Fatal-panel Chrome steps (array of HTML strings)
  const list = $('fatalChromeList');
  if (list) list.innerHTML = t('fatalChrome').map((s) => `<li>${s}</li>`).join('');

  // Language buttons show the language you can switch TO
  const lbl = t('langOther');
  $('langToggle').textContent = lbl;
  $('langToggleHud').textContent = lbl;

  // Current tip (set on load + re-translated on language change)
  const tipEl = $('tip');
  if (tipEl) tipEl.textContent = pick(TIPS[tipIndex]);
}

export function showIntro() { $('intro').classList.add('show'); }
export function hideIntro() { $('intro').classList.remove('show'); }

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
  // feels like a page being laid down. Removing then re-adding the class
  // on the next frame forces the animation to replay.
  const card = $('panel').querySelector('.panel-card');
  if (card) {
    card.style.animation = 'none';
    // Force reflow so the animation reset takes, then re-enable.
    void card.offsetWidth;
    card.style.animation = '';
  }
  focus(null);
}

export function closePanel() {
  $('panel').classList.remove('show');
  panelOpen = false;
  currentId = null;
}

export function isOpen() { return panelOpen; }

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
  return `<div class="dialog">
    ${n.dialog.map((line, i) => `<p class="${i === n.dialog.length - 1 ? 'last' : ''}">“${escapeHtml(line)}”</p>`).join('')}
  </div>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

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
    // Keep = bright gold, focused = gold-leaf, others = warm bronze.
    ctx.fillStyle = b.type === 'keep'
      ? '#e8b84b'
      : (b.id === focusId ? '#f3d27a' : '#9a7b46');
    const r = b.type === 'keep' ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(cx(b.pos[0]), cz(b.pos[1]), r, 0, Math.PI * 2); ctx.fill();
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
