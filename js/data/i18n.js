// =============================================================================
//  i18n — Turkish / English language system
//
//  • L(tr, en)         — declare a localized string:  L('Merhaba', 'Hello')
//  • pick(x)           — resolve any value/object/array to the active language
//  • t(key)            — UI chrome string from the STR dictionary
//  • setLang('tr'|'en')— switch language at runtime (notifies subscribers)
//
//  Content modules wrap their text with L(); the render layer runs pick() once
//  on the whole content object. UI chrome uses t() + applyChrome().
// =============================================================================

const STORAGE_KEY = 'koy-lang';

function detect() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') return saved;
  } catch (_) {}
  return (navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export let lang = detect();
const listeners = [];

export function setLang(l) {
  if (l !== 'tr' && l !== 'en') return;
  if (l === lang) return;
  lang = l;
  try { localStorage.setItem(STORAGE_KEY, l); } catch (_) {}
  for (const fn of listeners) fn(l);
}
export function toggleLang() { setLang(lang === 'tr' ? 'en' : 'tr'); }
export function onChange(fn) { listeners.push(fn); }

/** Declare a localized string. */
export function L(tr, en) { return { tr, en }; }

/** Resolve a value to the active language (recursive). */
export function pick(x) {
  if (x == null) return x;
  if (Array.isArray(x)) return x.map(pick);
  if (typeof x === 'object') {
    const keys = Object.keys(x);
    if (keys.length === 2 && 'tr' in x && 'en' in x) return x[lang];
    const o = {};
    for (const k of keys) o[k] = pick(x[k]);
    return o;
  }
  return x;
}

// --- UI chrome dictionary ----------------------------------------------------
export const STR = {
  tr: {
    brand: "Mehmet'in Köyü",
    tagline: "Bir Usta Yapıcı'nın Ortaçağ Portfolyosu",
    byline: '<b>Mehmet Apaydın</b> · Dijital Ürün Geliştirici &amp; AI Entegrasyon Uzmanı<br><span class="muted">"Kod yazmıyorum — AI yönetiyorum."</span>',
    enterBtn: '⚔ Köye Gir',
    hint: 'Her binada ve her köylüde Mehmet\'in bir hikâyesi var. Yaklaş ve <kbd>E</kbd>\'ye bas.',
    cWalk: 'Yürü', cLook: 'Bak', cRun: 'Koş', cTalk: 'Konuş / İncele', cPause: 'Duraklat',
    // Touch controls (mobile intro hint)
    cMove: 'Sol joystick: yürü', cLookTouch: 'Sağ tarafı sürükle: bak',
    cInteract: '✦ butonu: konuş / incele', cRunTouch: '» butonu: koş',
    cPauseTouch: '🗺️ Rehber: duraklat',
    hudHint: '<kbd>WASD</kbd> yürü · <kbd>Mouse</kbd> bak · <kbd>E</kbd> konuş · <kbd>Shift</kbd> koş · <kbd>Esc</kbd> duraklat',
    plaza: "Mehmet'in Köyü · Meydan",
    talk: 'Konuş', inspect: 'İncele',
    close: 'Kapat (Esc)',
    langOther: 'EN',                 // button shows the language you can switch TO
    // Guide / index overlay
    guideBtn: '🗺️ Rehber',
    guideTitle: 'Köy Haritası',
    guideSub: 'Her durak Mehmet\'in bir hikâyesi — keşfetmek için birini seç',
    guideExplore: 'Keşfet',
    guideExplored: '✓ Görüldü',
    guideProgress: 'Keşfedilen',
    // Paused (resume) state
    resumeBtn: '▶ Devam Et',
    restartBtn: '⟲ Baştan',
    pausedTitle: 'Duraklatıldı',
    pausedSub: 'Köy keşfi bekliyor',
    // Contact / footer
    contactTitle: 'İletişim',
    contactCta: 'Mehmet\'le İletişime Geç',
    // Accessibility / landmarks
    skipToExplore: 'Keşfe geç',
    dialogHeading: 'Diyalog',
    exploreBadge: 'keşfedildi',
    backToKeep: 'Konağa dön',
    fatalTitle: 'WebGL Kapalı',
    fatalTag: 'Tarayıcında 3D (WebGL) devre dışı — köyü görmek için açmak gerek.',
    fatalChromeH: 'Chrome / Edge / Brave:',
    fatalChrome: [
      'Adres çubuğuna yaz: <code>chrome://settings/system</code> → <b>"Kullanılabilir olduğunda grafik hızlandırması kullan"</b> açık → <b>Yeniden başlat</b>.',
      'Hâlâ olmazsa: <code>chrome://flags/#ignore-gpu-blocklist</code> → <b>Enabled</b> → <b>Relaunch</b>.',
      'Yine olmazsa: <code>chrome://flags/#enable-unsafe-swiftshader</code> → <b>Enabled</b> → <b>Relaunch</b>.',
      'Kontrol: <code>chrome://gpu</code> → <b>WebGL</b> satırı "Hardware accelerated" olmalı.',
    ],
    fatalFfH: 'Firefox / Zen / LibreWolf:',
    fatalFf: '<code>about:config</code> → <code>webgl.disabled</code> → <b>false</b>, ayrıca <code>webgl.force-enabled</code> → <b>true</b>. Tarayıcıyı yeniden başlat.',
    fatalHint: 'Düzelttikten sonra sayfayı yenile (Ctrl+R). Sorun çıkarsa başka bir tarayıcıda dene.',
    tips: [
      'WASD ile yürü · Mouse ile bak · E ile konuş · Shift koş',
      'Mehmet kod yazmaz — AI yönetir. Bu köy böyle inşa edildi.',
      'Her binaya yaklaş ve E\'ye bas: her biri Mehmet\'in bir hikâyesi.',
      'Kayboldun mu? Sağ üstteki 🗺️ Rehber\'e bir bak.',
      'Her bina bir proje, her NPC bir yetenek — köy Mehmet\'in portfolyosunun ta kendisi.',
      '242+ GitHub yıldızı · 135+ fork · 4 canlı proje',
      'Çarşıdaki altın yıldızlar açık kaynak projelerin bereketi.',
      'Geceleri bile çalışıyor: Loop ajanı uyurken kod yazıyor.',
    ],
  },
  en: {
    brand: "Mehmet's Village",
    tagline: "A Master Builder's Medieval Portfolio",
    byline: '<b>Mehmet Apaydın</b> · Digital Product Developer &amp; AI Integration Specialist<br><span class="muted">"I don\'t write code — I direct AI."</span>',
    enterBtn: '⚔ Enter the Village',
    hint: 'Every building and every villager holds a piece of Mehmet\'s story. Walk up and press <kbd>E</kbd>.',
    cWalk: 'Walk', cLook: 'Look', cRun: 'Run', cTalk: 'Talk / Inspect', cPause: 'Pause',
    // Touch controls (mobile intro hint)
    cMove: 'Left joystick: walk', cLookTouch: 'Drag right side: look',
    cInteract: '✦ button: talk / inspect', cRunTouch: '» button: run',
    cPauseTouch: '🗺️ Guide: pause',
    hudHint: '<kbd>WASD</kbd> walk · <kbd>Mouse</kbd> look · <kbd>E</kbd> talk · <kbd>Shift</kbd> run · <kbd>Esc</kbd> pause',
    plaza: "Mehmet's Village · Plaza",
    talk: 'Talk', inspect: 'Inspect',
    close: 'Close (Esc)',
    langOther: 'TR',
    guideBtn: '🗺️ Guide',
    guideTitle: 'Village Map',
    guideSub: 'Every stop is a piece of Mehmet\'s story — pick one to explore',
    guideExplore: 'Explore',
    guideExplored: '✓ Seen',
    guideProgress: 'Explored',
    resumeBtn: '▶ Resume',
    restartBtn: '⟲ Restart',
    pausedTitle: 'Paused',
    pausedSub: 'The village awaits',
    contactTitle: 'Contact',
    contactCta: 'Get in touch with Mehmet',
    skipToExplore: 'Skip to explore',
    dialogHeading: 'Dialog',
    exploreBadge: 'explored',
    backToKeep: 'Back to the Keep',
    fatalTitle: 'WebGL is Disabled',
    fatalTag: '3D (WebGL) is turned off in your browser — enable it to see the village.',
    fatalChromeH: 'Chrome / Edge / Brave:',
    fatalChrome: [
      'Go to <code>chrome://settings/system</code> → turn on <b>"Use graphics acceleration when available"</b> → <b>Relaunch</b>.',
      'Still no luck? <code>chrome://flags/#ignore-gpu-blocklist</code> → <b>Enabled</b> → <b>Relaunch</b>.',
      'If needed: <code>chrome://flags/#enable-unsafe-swiftshader</code> → <b>Enabled</b> → <b>Relaunch</b> (software mode).',
      'Check: <code>chrome://gpu</code> → the <b>WebGL</b> row should read "Hardware accelerated".',
    ],
    fatalFfH: 'Firefox / Zen / LibreWolf:',
    fatalFf: '<code>about:config</code> → <code>webgl.disabled</code> → <b>false</b>, and <code>webgl.force-enabled</code> → <b>true</b>. Restart the browser.',
    fatalHint: 'After fixing, refresh the page (Ctrl+R). Or try a different browser.',
    tips: [
      'Walk with WASD · look with Mouse · talk with E · run with Shift',
      'Mehmet doesn\'t write code — he directs AI. That\'s how this village was built.',
      'Approach any building and press E: each one is a piece of Mehmet\'s story.',
      'Lost? Tap 🗺️ Guide up by the minimap.',
      'Every building is a project, every NPC a skill — the village IS Mehmet\'s portfolio.',
      '242+ GitHub stars · 135+ forks · 4 live projects',
      'The gold stars in the market are the harvest of his open-source work.',
      'It works even at night: the Loop agent codes while he sleeps.',
    ],
  },
};

export function t(key) { return STR[lang][key] ?? STR.tr[key] ?? key; }
