# 🏰 Mehmet'in Köyü · Mehmet's Village

> **🇹🇷 Türkçe için [aşağı](#türkçe) kaydır** &nbsp;·&nbsp; **🇬🇧 [Scroll down for English](#english)**

<p align="center">
  <strong>⚡ Built with GLM-5.2 · Three.js r184</strong><br>
  <em>Bu köy entirely GLM-5.2 tarafından kodlandı · This village was built entirely with GLM-5.2</em>
</p>

---

## Türkçe

**Mehmet Apaydın** için tasarlanmış, keşfedilebilir bir ortaçağ voxel köyü biçiminde
3D portfolyo. Ziyaretçi WASD ile köyde gezer; her bina ve her köylü Mehmet'in bir
projesini, yeteneğini veya hikâyesini anlatır.

> *"Kod yazmıyorum — AI yönetiyorum."* Bu köy de tam böyle, **GLM-5.2** ile inşa edildi.

**Stack:** Three.js **r184**, ES modules + import map (build adımı yok), saf statik
dosyalar — her yere deploy edilebilir.

### ▶️ Çalıştırma

Tarayıcılar ES modüllerini `file://` üzerinden yükleyemez; küçük bir HTTP sunucu gerekir:

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

Tarayıcıda **"⚔ Köye Gir"** butonuna tıkla → mouse kilitlenir, gezmeye başla.

**Kontroller**

| Tuş | İşlev |
|-----|-------|
| `W A S D` | Yürü |
| `Mouse` | Bak / dön |
| `Shift` | Koş |
| `E` | Bina incele / NPC ile konuş |
| `Esc` | Duraklat (menüye dön) |

> Masaüstünde WASD + mouse; **mobilde ekran üstünde dokunmatik joystick + sürükle-bak + butonlar** otomatik gelir.

### 🗺️ Köyde Ne Var?

Her bina yazılım geliştirmenin bir yönü — Mehmet bir "Usta Yapıcı": mimariyi çizer, AI ajanlarını (Claude Code, Cursor, opencode) yönetir.

| Bina | İçerik |
|------|--------|
| 🏰 **Usta Yapıcı'nın Konağı** | Genel bakış · felsefe · rakamlar |
| 🪣 **Bilgelik Kuyusu** | Scroll+ — mobil okuma uygulaması |
| 📜 **Yazma Evi** | Beceriler & teknoloji yığını |
| 🏪 **Açık Pazar** | GitHub açık kaynak (242★ · 135 fork) |
| 🍺 **Kervansaray** | AI ajan iş akışı (Claude/Cursor/opencode) |
| 📦 **Ambar** | Altyapı & sunucu (Docker, Nginx, Hetzner...) |
| 🧮 **Defterhane** | Etki & metrikler |
| 🧺 **İşleme Evi** | Otomatik üretim hatları (Agentra, Fein) |
| 🗼 **Gözcü Kulesi** | Siber güvenlik (Argus) |
| 🔨 **Atölye** | Geliştirme aşamasındaki projeler |
| ⛑️ **Zanaat Şapeli** | Açık kaynak felsefesi |
| 🏛️ **Konak** | İletişim & işbirliği |
| 🏠 **Köy Evleri** | Scroll+ · Sticraft · Lemma · FreeWeb |

13 NPC (Usta Yapıcı, Yazıcı, Tüccar, Hancı, Levazımcı, Muhasebeci, Otomasyoncu,
Bekçi, Zanaatkar, Çığırtkan...) her biri bir facet'i kişiselleştirir. Ayrıca
koyunlar, tavuklar, köpek, kuşlar, meşaleler, baca dumanı, bayraklar ve gradyan gökyüzü.

### 🛠️ Yapı

```
index.html            — import map + DOM (intro/HUD/panel)
css/style.css         — parşömen tema, ortaçağ arayüz
js/
  config.js           — VOXEL boyutu, renk paleti, fizik, helper'lar
  main.js             — bootstrap + oyun döngüsü (Timer)
  data/
    mehmet.js         — TÜM içerik verisi (projeler, beceriler, tech, iletişim)
    village.js        — köy manifesti (bina konumları + panel içerikleri + NPC diyalogları)
    i18n.js           — TR/EN dil sistemi
  engine/             — registry, world, player, interaction, ui
  props/              — buildings (voxel üreticiler), npcs (köylüler)
  effects/            — sky, atmosphere, wildlife
```

### ✏️ İçerik Güncelleme

Tek dosyayı düzenlemek yeterli — **`js/data/mehmet.js`** (projeler, açık kaynak,
beceriler, tech, iletişim). Köy yerleşimi/diyalogları **`js/data/village.js`** içinde.

### 🚀 Deploy

Statik dosyalar, build yok. `vercel.json` dahil — **Vercel**'e GitHub repo'sunu
import ederek yayınla. Alternatif: GitHub Pages, Netlify, Cloudflare Pages.

---

## English

An interactive 3D portfolio for **Mehmet Apaydın**, shaped as an explorable
medieval voxel village. The visitor walks the village with WASD; every building
and villager tells one of his projects, skills or stories.

> *"I don't write code — I direct AI."* This village was built exactly that way, with **GLM-5.2**.

**Stack:** Three.js **r184**, ES modules + import map (no build step), pure static
files — deploy anywhere.

### ▶️ Run

Browsers can't load ES modules over `file://`; a tiny HTTP server is needed:

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

Click **"⚔ Enter the Village"** → the mouse locks and you start exploring.

**Controls**

| Key | Action |
|-----|--------|
| `W A S D` | Walk |
| `Mouse` | Look / turn |
| `Shift` | Run |
| `E` | Inspect a building / talk to an NPC |
| `Esc` | Pause (back to menu) |

> On desktop: WASD + mouse. **On mobile an on-screen joystick + drag-to-look + buttons appear automatically.**

### 🗺️ What's in the Village?

Every building is a facet of software development — Mehmet is a "Master Builder": he draws the architecture and directs AI agents (Claude Code, Cursor, opencode).

| Building | Content |
|----------|---------|
| 🏰 **Master Builder's Keep** | Overview · philosophy · numbers |
| 🪣 **Well of Knowledge** | Scroll+ — mobile reading app |
| 📜 **The Scriptorium** | Skills & tech stack |
| 🏪 **The Open Market** | GitHub open source (242★ · 135 forks) |
| 🍺 **The Inn** | AI agent workflow (Claude/Cursor/opencode) |
| 📦 **The Warehouse** | Infrastructure & servers (Docker, Nginx, Hetzner...) |
| 🧮 **The Counting House** | Impact & metrics |
| 🧺 **The Processing House** | Automated pipelines (Agentra, Fein) |
| 🗼 **The Watchtower** | Cybersecurity (Argus) |
| 🔨 **The Workshop** | Projects in development |
| ⛑️ **The Craftsman's Chapel** | Open-source philosophy |
| 🏛️ **The Town Hall** | Contact & collaboration |
| 🏠 **Village Houses** | Scroll+ · Sticraft · Lemma · FreeWeb |

13 NPCs (Master Builder, Scribe, Merchant, Innkeeper, Quartermaster, Bookkeeper,
Automator, Watchman, Artisan, Town Crier...) each personify a facet. Plus sheep,
chickens, a dog, birds, torches, chimney smoke, banners and a gradient sky.

### 🛠️ Structure

```
index.html            — import map + DOM (intro/HUD/panel)
css/style.css         — parchment theme, medieval UI
js/
  config.js           — VOXEL size, color palette, physics, helpers
  main.js             — bootstrap + game loop (Timer)
  data/
    mehmet.js         — ALL content data (projects, skills, tech, contact)
    village.js        — village manifest (building positions + panel content + NPC dialog)
    i18n.js           — TR/EN language system
  engine/             — registry, world, player, interaction, ui
  props/              — buildings (voxel generators), npcs (villagers)
  effects/            — sky, atmosphere, wildlife
```

### ✏️ Updating Content

Edit a single file — **`js/data/mehmet.js`** (projects, open source, skills, tech,
contact). Village layout/dialog lives in **`js/data/village.js`**.

### 🚀 Deploy

Static files, no build. `vercel.json` is included — import this GitHub repo into
**Vercel** to publish. Alternatives: GitHub Pages, Netlify, Cloudflare Pages.

---

<sub>🏰 Built entirely with <b>GLM-5.2</b> · Three.js r184 · No frameworks, no bundler.</sub>
