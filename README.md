# 🏰 Mehmet'in Köyü — 3D Ortaçağ Portfolyo

**Mehmet Apaydın** için, keşfedilebilir bir ortaçağ voxel köyü olarak tasarlanmış
 etkileşimli 3D portfolyo. Ziyaretçi WASD ile köyde gezer, her binada ve her
 köylüde Mehmet'in bir hikâyesini, projesini veya yeteneğini keşfeder.

> *"Kod yazmıyorum — AI yönetiyorum."* — Bu köy de tam böyle inşa edildi.

Three.js **r184** ile, ES module + import map (build adımı yok), statik dosya
olarak her yere deploy edilebilir.

---

## ▶️ Çalıştırma

Tarayıcılar ES modülleri `file://` üzerinden yükleyemez — küçük bir HTTP sunucu
gerekir. En kolay yol:

```bash
cd /home/mehmet-x/3d
python3 /home/mehmet-x/.claude/skills/threejs/scripts/serve.py --open index.html
# veya:  python3 -m http.server 8000   →  http://localhost:8000
```

Sonra tarayıcıda **"⚔ Köye Gir"** butonuna tıkla → mouse kilitlenir, gezmeye başla.

### Kontroller
| Tuş | İşlev |
|-----|-------|
| `W A S D` | Yürü |
| `Mouse` | Bak / döner |
| `Shift` | Koş |
| `E` | Bina incele / NPC ile konuş |
| `Esc` | Duraklat (menuya dön) |

> **Not:** Pointer-lock tabanlı olduğu için masaüstü tarayıcı gerekir.
> Mobil için dokunmatik kontroller eklenmesi gerekir (şu an yok).

---

## 🗺️ Köyde Ne Var?

Her bina ve her NPC, Mehmet'in bir yönünü yansıtır:

| Bina | Tema / İçerik |
|------|----------------|
| 🏰 **Usta Yapıcı'nın Konağı** | Kimlik, felsefe ("AI yönetiyorum"), rakamlar, iletişim |
| 🪣 **Bilgelik Kuyusu** | Scroll+ mobil okuma uygulaması |
| 📜 **Yazma Evi** | Eğitim (İSG), sertifikalar, tüm beceriler |
| 🏪 **Açık Pazar / Çarşı** | GitHub açık kaynak (Claude Code Maestro 211★, Antigravity 132★...) |
| 🍺 **Kervansaray / Han** | İK, işe alım, misafir ilişkileri (Sodexo, 3 yıl) |
| 📦 **Ambar** | Lojistik, depo, envanter |
| 🧮 **Defterhane** | Ön muhasebe, ileri Excel, e-ticaret |
| 🧺 **Çamaşırhane** | Askerlik — 5.000 kişilik kışla, hijyen |
| 🗼 **Gözcü Kulesi** | Argus güvenlik tarayıcısı + İSG |
| 🔨 **Atölye** | Geliştirme aşamasındaki projeler (Agentra, Sticraft, Fein, Loop, Lexi) |
| ⛑️ **Koruyucu Şapel** | İş Sağlığı ve Güvenliği |
| 🏛️ **Konak** | Site/tesis yönetimi, referanslar |
| 🏠 **Köy Evleri** | Scroll+/Bitig/Lemma/FreeWeb + köken bilgileri |

13 NPC (Usta Yapıcı, Yazıcı, Tüccar, Hancı, Levazımcı, Muhasebeci, Çamaşırıcı,
Bekçi, Zanaatkar, Çığırtkan...) her biri Mehmet'in bir facet'ini kişiselleştirir.
Ayrıca: koyunlar, tavuklar, köpek, kuşlar, meşaleler, baca dumanı, bayraklar,
gradyan gökyüzü ve güneş.

---

## 🛠️ Yapı

```
index.html              — import map + DOM (intro/HUD/panel)
css/style.css           — parşömen tema, ortaçağ arayüz
js/
  config.js             — VOXEL boyutu, renk paleti (Lambert), fizik, helper'lar
  main.js               — bootstrap + oyun döngüsü (Timer)
  data/
    mehmet.js           — TÜM CV verisi (projeler, deneyim, beceriler, eğitim...)
    village.js          — köy manifesti (bina konumları + panel içerikleri + NPC diyalogları)
  engine/
    registry.js         — paylaşılan collider + etkileşim trigger listeleri
    world.js            — zemin, gökyüzü, sis, ışıklar, palisat duvarlar, ağaçlar
    player.js           — WASD + pointer-lock + çarpışma (çember-vs-AABB)
    interaction.js      — E-tuşu: ekran merkezinden raycast → panel
    ui.js               — HUD, prompt, bilgi panelleri, minimap
  props/
    buildings.js        — 13 voxel bina üreticisi + assembler (Box3 ile collider)
    npcs.js             — voxel köylüler + dolanma yapay zekası + isim etiketi
  effects/              — (paralel ajan ekibi)
    sky.js              — gradyan gökyüzü kubbesi + güneş + bulutlar
    atmosphere.js       — meşaleler, baca dumanı, bayraklar, sahne prop'ları
    wildlife.js         — koyun, tavuk, köpek, kuşlar
```

---

## ✏️ İçerik Güncelleme

CV değiştikçe tek dosyayı düzenlemek yeterli — **`js/data/mehmet.js`**.
Projeler, açık kaynak listesi, deneyim, beceriler, sertifikalar, iletişim
hepsi burada. Köyün yerleşimi/diyalogları **`js/data/village.js`** içinde.

Yeni bir bina eklemek için `village.js` → `BUILDINGS` dizisine bir kayıt ekle
(`type` mevcut üreticilerden biri: keep/well/scriptorium/market/tavern/warehouse/
counting/washhouse/watchtower/workshop/shrine/townhall/house), `buildings.js`
ise gerisini halleder.

## 🚀 Deploy

Statik dosyalar — build yok. GitHub Pages, Netlify, Cloudflare Pages veya
Hetzner + Nginx'e olduğu gibi yükle. `index.html` kök dizinde olmalı.

---

## 🔬 Doğrulama

- `python3 .../scripts/lint_r184.py .` → kaldırılmış API denetimi (Clock,
  PCFSoftShadowMap, useLegacyLights vb.) — temiz.
- Headless Chrome render testi → 0 hata, WASD + E-etkileşim + çarpışma doğrulandı.
- 590+ mesh, 29 etkileşimli nokta, 60fps hedefi (integre GPU dahil).
