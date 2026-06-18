// =============================================================================
//  VILLAGE MANIFEST — layout + all interactive content
//
//  This is the map of "Mehmet'in Köyü". Every building entry drives:
//    • its 3D model (via buildings.js generator keyed by `type`)
//    • its collider + interaction trigger (via the assembler)
//    • its info panel content (via ui.js, keyed by `id`)
//
//  Every NPC entry drives its model (npcs.js), wander behavior and dialog.
//  Every user-facing string is wrapped in L('Türkçe', 'English'); the render
//  layer runs pick() on the whole object before display.
// =============================================================================

import {
  PROFILE, PROJECTS, OPENSOURCE, INDEV, EXPERIENCE, SKILLS,
  EDUCATION, CERTIFICATES, REFERENCES, TECH, SKILL_KEY_EN, TECH_KEY_EN,
} from './mehmet.js';
import { L } from './i18n.js';

const LINKS = {
  github:   { label: 'GitHub', url: 'https://github.com/xenitV1' },
  linkedin: { label: 'LinkedIn', url: 'https://linkedin.com/in/apaydinm' },
  email:    { label: L('E-posta', 'Email'), url: 'mailto:apaydinm1998@gmail.com' },
  phone:    { label: L('Telefon', 'Phone'), url: 'tel:+905456780136' },
  scroll:   { label: 'scroll.pics', url: 'https://scroll.pics' },
  bitig:    { label: 'bitig.info', url: 'https://bitig.info' },
};

// Coordinates: [x, z], rotation around Y in degrees. Player starts at (0, 14)
// facing north (-z), so the Well and the Keep are straight ahead.
export const START = { pos: [0, 16], yaw: 0 };

// -----------------------------------------------------------------------------
//  BUILDINGS — each is one facet of Mehmet
// -----------------------------------------------------------------------------
export const BUILDINGS = [
  {
    id: 'keep', type: 'keep', rot: 0, pos: [0, -34],
    title: L("Usta Yapıcı'nın Konağı", "The Master Builder's Keep"),
    subtitle: L("Usta Yapıcı'nın Konağı", "The Master Builder's Keep"),
    content: {
      icon: '🏰',
      intro: PROFILE.philosophy,
      sections: [
        { h: L('Ben Kimim?', 'Who Am I?'), type: 'text', data: L(
          PROFILE.name + ' · ' + 'Dijital Ürün Geliştirici & AI Entegrasyon Uzmanı' + '. ' +
          'Iki paralel kariyer: 3 yil kurumsal operasyon (Sodexo) + bagimsiz dijital ' +
          'ürün gelistirme. 16+ proje gelistirdi, dördü canlida. Açik kaynak: 242+ yildiz, 135+ fork.',
          PROFILE.name + ' · Digital Product Developer & AI Integration Specialist. ' +
          'Two parallel careers: 3 years of corporate operations (Sodexo) + independent ' +
          'digital product development. Built 16+ projects, four of them live. Open source: 242+ stars, 135+ forks.'
        ) },
        { h: L('İmza Yaklaşımım', 'My Signature Approach'), type: 'text', data: L(
          'Ben bir "Usta Yapıcı"yım (Master Builder). Taşları ben değil, ' +
          'yönettiğim zanaatkarlar — AI ajanları — döşer. Claude Code, Cursor ' +
          've opencode ile bir ürünü fikirden canlıya kadar uçtan uca tasarlar, ' +
          'planlar ve hayata geçiririm.',
          'I am a "Master Builder". I don\'t lay the stones myself — the craftsmen I direct, ' +
          'the AI agents, do. With Claude Code, Cursor and opencode I design, plan and ship ' +
          'a product end-to-end, from idea to production.'
        ) },
        { h: L('Rakamlarla', 'By the Numbers'), type: 'stats', data: PROFILE.stats },
        { h: L('İki Kariyer, Tek Zihin', 'Two Careers, One Mind'), type: 'list', data: [
          L('Dijital: 16+ proje, 4\'ü canlıda, 242+ GitHub yıldızı', 'Digital: 16+ projects, 4 live, 242+ GitHub stars'),
          L('Kurumsal: 3 yıl operasyon (İK, depo, idari işler, İSG)', 'Corporate: 3 years of operations (HR, warehouse, admin, OHS)'),
          L('Bu iki dünya: süreçleri dijitalleştirme + otomasyon + verimlilik', 'These two worlds: digitizing processes + automation + efficiency'),
        ]},
      ],
      links: [LINKS.github, LINKS.linkedin, LINKS.email, LINKS.phone],
    },
  },
  {
    id: 'well', type: 'well', rot: 0, pos: [0, 0],
    title: L('Bilgelik Kuyusu', 'The Well of Knowledge'),
    subtitle: L('Bilgelik Kuyusu · Scroll+', 'The Well of Knowledge · Scroll+'),
    content: {
      icon: '🪣',
      intro: L(
        'Köyün kalbi. Buradan su içenler okuma alışkanlığı kazanır — tıpkı Scroll+ uygulaması gibi.',
        'The heart of the village. Those who drink from it gain a reading habit — just like the Scroll+ app.'
      ),
      sections: [
        { h: L('Scroll+ — Mobil Okuma Uygulaması', 'Scroll+ — Mobile Reading App'), type: 'projects', data: [PROJECTS[0]] },
        { h: L('Neden Burada?', 'Why Here?'), type: 'text', data: L(
          'Köyün merkezindeki kuyu, insanların buluştuğu yerdir. Scroll+ da ' +
          'okurları bir araya getiren, oyunlaştırmayla alışkanlık kuran bir ' +
          'topluluk noktasıdır: Nova puanları, 21 seviye, haftalık liderlik.',
          'The well at the village center is where people gather. Scroll+ is the same ' +
          'kind of community hub — bringing readers together and building a habit through ' +
          'gamification: Nova points, 21 levels, a weekly leaderboard.'
        ) },
      ],
      links: [LINKS.scroll],
    },
  },
  {
    id: 'scriptorium', type: 'scriptorium', rot: 90, pos: [-30, -12],
    title: L('Yazma Evi', 'The Scriptorium'),
    subtitle: L('Yazma Evi · Eğitim & Beceriler', 'The Scriptorium · Education & Skills'),
    content: {
      icon: '📜',
      intro: L(
        'El yazmalarının ve bilginin saklandığı yer. Mehmet\'in eğitimi, sertifikaları ve tüm becerileri burada kayıtlı.',
        'Where manuscripts and knowledge are kept. Mehmet\'s education, certificates and every skill are recorded here.'
      ),
      sections: [
        { h: L('Eğitim', 'Education'), type: 'text', data: L(
          'Kafkas Üniversitesi / Sarıkamış MYO · İş Sağlığı ve Güvenliği (Ön Lisans) (Haziran 2019)',
          'Kafkas University / Sarıkamış Vocational School · Occupational Health and Safety (Associate degree) (June 2019)'
        ) },
        { h: L('İlgili Dersler', 'Relevant Courses'), type: 'list', data: EDUCATION.courses },
        { h: L('Sertifikalar', 'Certificates'), type: 'list', data: CERTIFICATES.map(c => L(
          c.name.tr + ' — ' + c.org.tr + ' (' + c.year.tr + ')',
          c.name.en + ' — ' + c.org.en + ' (' + c.year.en + ')'
        )) },
        { h: L('Beceri Kitaplığı', 'Skill Library'), type: 'rows', data: Object.entries(SKILLS).map(([k, v]) => ({ cols: [L(k, SKILL_KEY_EN[k] || k), L(v.map(x => x.tr).join(', '), v.map(x => x.en).join(', '))] })) },
        { h: L('Yönettiği Teknolojiler', 'Technologies Directed'), type: 'rows', data: Object.entries(TECH).map(([k, v]) => ({ cols: [L(k, TECH_KEY_EN[k] || k), L(v.map(x => typeof x === 'string' ? x : x.tr).join(', '), v.map(x => typeof x === 'string' ? x : x.en).join(', '))] })) },
      ],
    },
  },
  {
    id: 'market', type: 'market', rot: 270, pos: [32, -6],
    title: L('Açık Pazar / Çarşı', 'The Open Market'),
    subtitle: L('Açık Pazar / Çarşı · GitHub Açık Kaynak', 'The Open Market · GitHub Open Source'),
    content: {
      icon: '🏪',
      intro: L(
        'Dünyanın dört bir yanından tüccarların geldiği çarşı. Her tezgâh bir açık kaynak proje — altın yıldızlar bereketi gösterir.',
        'A bazaar where merchants gather from all over the world. Each stall is an open-source project — the gold stars show its bounty.'
      ),
      sections: [
        { h: L('Açık Kaynak Projeleri', 'Open-Source Projects'), type: 'rows', data: OPENSOURCE.map(p => ({ cols: [p.name, '★ ' + p.stars, '⑂ ' + p.forks, p.desc] })) },
        { h: L('Toplam', 'Total'), type: 'stats', data: [
          { label: L('Proje', 'Projects'), value: '15+' },
          { label: L('Yıldız', 'Stars'), value: '242+' },
          { label: L('Fork', 'Forks'), value: '135+' },
          { label: L('Takipçi', 'Followers'), value: '66' },
        ]},
        { h: L('MCP Ekosistemi', 'The MCP Ecosystem'), type: 'text', data: L(
          'FreeWeb ve Lemma, dünya çapında geliştiriciler tarafından kullanılan ' +
          'MCP sunucularıdır. Developer Program üyesidir.',
          'FreeWeb and Lemma are MCP servers used by developers worldwide. He is a Developer Program member.'
        ) },
      ],
      links: [LINKS.github],
    },
  },
  {
    id: 'tavern', type: 'tavern', rot: 270, pos: [30, 16],
    title: L('Kervansaray / Han', 'The Inn & Tavern'),
    subtitle: L('Kervansaray / Han · İK · Misafir İlişkileri', 'The Inn & Tavern · HR · Guest Relations'),
    content: {
      icon: '🍺',
      intro: L(
        'Yolcuların konakladığı, iş bulunduğu han. Mehmet burada misafir karşılar, personel alır — tıpkı Sodexo\'daki 3 yıl gibi.',
        'The inn where travelers lodge and work is found. Here Mehmet receives guests and hires staff — just like his 3 years at Sodexo.'
      ),
      sections: [
        { h: L('SODEXO · Bodrum (3 Yıl)', 'SODEXO · Bodrum (3 Years)'), type: 'text', data: L(
          'Resepsiyonist / Personel İşleri ve Depo Sorumlusu — Ağu 2022 – Ağu 2025 (3 yıl)',
          'Receptionist / HR & Warehouse Coordinator — Aug 2022 – Aug 2025 (3 years)'
        ) },
        { h: L('İnsan Kaynakları & İşe Alım', 'Human Resources & Recruitment'), type: 'list', data: SKILLS['İnsan Kaynakları'] },
        { h: L('İdari İşler & İletişim', 'Administrative & Communication'), type: 'list', data: SKILLS['İletişim & Yönetim'] },
        { h: L('Yaptıkları', 'What He Did'), type: 'list', data: EXPERIENCE[0].points },
      ],
    },
  },
  {
    id: 'warehouse', type: 'warehouse', rot: 90, pos: [-32, 8],
    title: L('Ambar', 'The Warehouse'),
    subtitle: L('Ambar · Lojistik & Envanter', 'The Warehouse · Logistics & Inventory'),
    content: {
      icon: '📦',
      intro: L(
        'Köyün erzak ve malzeme deposu. Her giriş-çıkış kaydedilir, stok eksiksiz tutulur — Mehmet\'in depo yönetimi disiplini.',
        'The village\'s store of provisions and materials. Every item in and out is logged, stock kept complete — Mehmet\'s warehouse discipline.'
      ),
      sections: [
        { h: L('Lojistik & Depo', 'Logistics & Warehouse'), type: 'list', data: SKILLS['Lojistik & Depo'] },
        { h: L('Sodexo Depo Sorumluluğu', 'Sodexo Warehouse Responsibility'), type: 'list', data: [
          L('Kıyafet/uniforma deposunun tek başına yönetimi', 'Sole management of the uniform/clothing warehouse'),
          L('Stok takibi, giriş/çıkış kayıtları, envanter kontrolü', 'Stock tracking, in/out records, inventory control'),
          L('Malzeme tedarik planlaması ve dağıtım koordinasyonu', 'Material supply planning and distribution coordination'),
          L('Düzenli envanter sayımları ve bütçe raporlaması', 'Regular inventory counts and budget reporting'),
        ]},
        { h: L('Dijital Paraleli', 'The Digital Parallel'), type: 'text', data: L(
          'Bu depo disiplini, dijital dünyada veritabanı/envanter sistemlerine ' +
          '(Prisma, Supabase, SQLite) ve otomatik stok/fiyat takibine (Agentra) doğrudan aktarılır.',
          'This warehouse discipline transfers directly into the digital world: database/inventory systems ' +
          '(Prisma, Supabase, SQLite) and automated stock/price tracking (Agentra).'
        ) },
      ],
    },
  },
  {
    id: 'countingHouse', type: 'counting', rot: 0, pos: [-14, 32],
    title: L('Defterhane', 'The Counting House'),
    subtitle: L('Defterhane · Ön Muhasebe', 'The Counting House · Pre-Accounting'),
    content: {
      icon: '🧮',
      intro: L(
        'Hesabın, kalemin ve kaydın yeri. Mehmet burada defter tutar — ileri Excel, raporlama ve e-ticaret operasyonu.',
        'Where accounts, the pen and the record live. Here Mehmet keeps the books — advanced Excel, reporting and e-commerce operations.'
      ),
      sections: [
        { h: L('Ön Muhasebe & Operasyon', 'Pre-Accounting & Operations'), type: 'list', data: SKILLS['Ön Muhasebe'] },
        { h: L('E-Ticaret / Pazaryeri', 'E-Commerce / Marketplace'), type: 'list', data: [
          L('Trendyol paneli: sipariş yönetimi, stok senkronizasyonu, fiyat güncelleme', 'Trendyol panel: order management, stock synchronization, price updates'),
          L('Kitapsihirbazı (2019): sipariş takibi, ürün listeleme, müşteri iletişimi', 'Kitapsihirbazı (2019): order tracking, product listing, customer communication'),
        ]},
        { h: L('Amacı', 'The Goal'), type: 'text', data: L(
          'Operasyon birikimini ön muhasebeye aktarmak: fatura/tahsilat, cari ve ' +
          'kasa takibi ile muhasebe yazılımlarını hızlıca öğrenip sorumluluğunu artırmak.',
          'To carry operations experience into pre-accounting: invoices/collections, current-account ' +
          'and cash tracking, quickly learning accounting software and growing his responsibility.'
        ) },
      ],
    },
  },
  {
    id: 'washHouse', type: 'washhouse', rot: 45, pos: [-30, -28],
    title: L('Çamaşırhane', 'The Wash House'),
    subtitle: L('Çamaşırhane · Tekstil Bakım & Hijyen', 'The Wash House · Textile Care & Hygiene'),
    content: {
      icon: '🧺',
      intro: L(
        '5.000 kişilik kışlanın çamaşırhanesi. Askerde üstlendiği bu görev, yüksek hacimli operasyon ve hijyen disiplinini öğretti.',
        'The laundry of a 5,000-person garrison. This military assignment taught him high-volume operations and hygiene discipline.'
      ),
      sections: [
        { h: L('TSK · Manisa (Askerlik, 1 Yıl)', 'Turkish Armed Forces · Manisa (Military, 1 Year)'), type: 'text', data: L(
          'Çamaşırhane Sorumlusu — Askerlik Hizmeti (1 yıl)',
          'Laundry Manager — Military service (1 year)'
        ) },
        { h: L('Sorumluluk', 'Responsibilities'), type: 'list', data: EXPERIENCE[1].points },
        { h: L('Kazanımlar', 'Takeaways'), type: 'list', data: [
          L('Yüksek hacimli operasyon koordinasyonu', 'High-volume operation coordination'),
          L('Hijyen ve sanitasyon standartları, kimyasal madde yönetimi', 'Hygiene and sanitation standards, chemical management'),
          L('Vardiya planlama ve sistemli raporlama', 'Shift planning and systematic reporting'),
        ]},
      ],
    },
  },
  {
    id: 'watchtower', type: 'watchtower', rot: 225, pos: [32, -28],
    title: L('Gözcü Kulesi', 'The Watchtower'),
    subtitle: L('Gözcü Kulesi · Güvenlik & İSG', 'The Watchtower · Security & OHS'),
    content: {
      icon: '🗼',
      intro: L(
        'Köyü tehlikelere karşı gözeten kule. Mehmet hem siber güvenlik (Argus) hem de iş güvenliği (İSG) konusunda gözcülük yapar.',
        'The tower that watches the village against danger. Mehmet stands watch over both cybersecurity (Argus) and workplace safety (OHS).'
      ),
      sections: [
        { h: L('Argus — AI Güvenlik Tarayıcısı', 'Argus — AI Security Scanner'), type: 'list', data: [
          L('LLM destekli otonom siber güvenlik tarayıcısı', 'An LLM-driven autonomous cybersecurity scanner'),
          L('Docker sandbox içinde dinamik test betiği üretme', 'Dynamic test-script generation inside a Docker sandbox'),
          L('Skill tabanlı zafiyet metodolojisi (XSS, SQLi, SSRF, LFI)', 'Skill-based vulnerability methodology (XSS, SQLi, SSRF, LFI)'),
        ]},
        { h: L('İş Sağlığı ve Güvenliği', 'Occupational Health & Safety'), type: 'list', data: SKILLS['İSG & Güvenlik'] },
        { h: L('İki Gözcülük', 'A Twin Watch'), type: 'text', data: L(
          'İSG eğitimi (ön lisans) tehlike algısını, Argus ise dijital tehditleri ' +
          'tarar. Her ikisi de "riski önceden görme" same disiplini.',
          'OHS training (associate degree) sharpens hazard awareness, while Argus scans digital threats. ' +
          'Both share the same discipline of "seeing risk ahead of time".'
        ) },
      ],
    },
  },
  {
    id: 'workshop', type: 'workshop', rot: 0, pos: [12, 34],
    title: L('Atölye', 'The Workshop'),
    subtitle: L('Atölye · Geliştirme Aşamasındaki Projeler', 'The Workshop · Projects in Development'),
    content: {
      icon: '🔨',
      intro: L(
        'Usta\'nın hâlâ üzerinde çalıştığı icatların atölyesi. Her tezgâhta yarı bitmiş bir proje: Agentra, Sticraft, Fein, Loop, Lexi.',
        'The workshop of inventions the Master is still building. Every bench holds a half-finished project: Agentra, Sticraft, Fein, Loop, Lexi.'
      ),
      sections: [
        { h: L('Geliştirme Aşamasında', 'In Development'), type: 'rows', data: INDEV.map(p => ({ cols: [p.name, L(p.desc.tr + ' (' + p.tech + ')', p.desc.en + ' (' + p.tech + ')')] })) },
        { h: L('Loop (Sleep Mode)', 'Loop (Sleep Mode)'), type: 'text', data: L(
          'Gece boyu otonom çalışan AI kodlama ajanı — 10 aşamalı pipeline ve 5 ' +
          'paralel alt-ajan. Usta uyurken, çıraklar (AI\'lar) köyü inşa etmeye devam eder.',
          'An autonomous AI coding agent that runs overnight — a 10-stage pipeline with 5 ' +
          'parallel sub-agents. While the Master sleeps, the apprentices (the AIs) keep building the village.'
        ) },
      ],
    },
  },
  {
    id: 'shrine', type: 'shrine', rot: 0, pos: [0, 38],
    title: L('Koruyucu Şapel', 'The Safety Shrine'),
    subtitle: L('Koruyucu Şapel · İş Sağlığı ve Güvenliği', 'The Safety Shrine · Occupational Health & Safety'),
    content: {
      icon: '⛑️',
      intro: L(
        'Köyü koruyan azizin şapeli. Mehmet\'in üniversite diploması İSG — güvenlik kültürü onun temel taşıdır.',
        'The chapel of the saint who guards the village. Mehmet\'s university degree is in OHS — a safety culture is his cornerstone.'
      ),
      sections: [
        { h: L('İSG Eğitimi', 'OHS Education'), type: 'text', data: L(
          'İş Sağlığı ve Güvenliği (Ön Lisans) — Kafkas Üniversitesi / Sarıkamış MYO (Haziran 2019)',
          'Occupational Health and Safety (Associate degree) — Kafkas University / Sarıkamış Vocational School (June 2019)'
        ) },
        { h: L('İSG Yetkinlikleri', 'OHS Competencies'), type: 'list', data: SKILLS['İSG & Güvenlik'] },
        { h: L('İlgili Dersler', 'Relevant Courses'), type: 'list', data: EDUCATION.courses },
      ],
    },
  },
  {
    id: 'townHall', type: 'townhall', rot: 0, pos: [26, 34],
    title: L('Konak / Belediye', 'The Town Hall'),
    subtitle: L('Konak / Belediye · Site & Tesis Yönetimi', 'The Town Hall · Site & Facility Management'),
    content: {
      icon: '🏛️',
      intro: L(
        'Köyün yönetildiği yer. Mehmet tesis/site yönetimi, paydaş ilişkileri ve bütçe takibi konularında deneyimlidir.',
        'Where the village is run. Mehmet has experience in facility/site management, stakeholder relations and budget tracking.'
      ),
      sections: [
        { h: L('Site & Tesis Yönetimi', 'Site & Facility Management'), type: 'list', data: [
          L('Günlük operasyon koordinasyonu, hizmet kalitesi takibi', 'Daily operations coordination, service-quality tracking'),
          L('Personel yönetimi: alım, görev dağılımı, vardiya planlama', 'Staff management: hiring, task assignment, shift planning'),
          L('Bütçe/aidat ve maliyet takibi, harcama raporlama', 'Budget/dues and cost tracking, expense reporting'),
          L('Paydaş/kiracı/misafir ilişkileri, çatışma çözümü', 'Stakeholder/tenant/guest relations, conflict resolution'),
        ]},
        { h: L('Referanslar', 'References'), type: 'list', data: REFERENCES.map(r => L(
          r.name + ' — ' + r.role.tr + ' · ' + r.phone,
          r.name + ' — ' + r.role.en + ' · ' + r.phone
        )) },
      ],
    },
  },
  // --- Generic residences (atmosphere + small facts) -------------------------
  {
    id: 'house-nw', type: 'house', rot: 90, pos: [-16, -16],
    title: L('Köy Evi', 'Village House'),
    subtitle: L('Doğum & Köken', 'Birth & Origin'),
    content: {
      icon: '🏠',
      intro: L(
        'Sıradan bir köy evi — ama kapısında bir not var.',
        'An ordinary village house — but there\'s a note on the door.'
      ),
      sections: [
        { h: L('Köken', 'Origin'), type: 'stats', data: [
          { label: L('Doğum Yılı', 'Year of birth'), value: String(PROFILE.born) },
          { label: L('İkamet', 'Residence'), value: 'Kars' },
          { label: L('Durum', 'Status'), value: PROFILE.military },
          { label: L('Taşınma', 'Relocation'), value: L('Açık', 'Open') },
        ]},
        { h: L('İletişim', 'Contact'), type: 'list', data: [
          PROFILE.contact.phone, PROFILE.contact.email,
          PROFILE.contact.github, PROFILE.contact.linkedin,
        ]},
      ],
      links: [LINKS.email, LINKS.phone],
    },
  },
  {
    id: 'house-ne', type: 'house', rot: 270, pos: [16, -16],
    title: L('Bitig Basımevi', 'Bitig Press House'),
    subtitle: L('Bitig Basımevi · Otonom İçerik Fabrikası', 'Bitig Press House · Autonomous Content Factory'),
    content: {
      icon: ' Gutenberg',
      intro: L(
        'Bu evde kimse uyumaz — 4 AI ajanı her 6 saatte bir makale basar.',
        'No one sleeps in this house — 4 AI agents publish an article every 6 hours.'
      ),
      sections: [
        { h: L('Bitig — Otonom İçerik Platformu', 'Bitig — Autonomous Content Platform'), type: 'projects', data: [PROJECTS[1]] },
      ],
      links: [LINKS.bitig],
    },
  },
  {
    id: 'house-se', type: 'house', rot: 270, pos: [16, 16],
    title: L('Lemma Konağı', 'Lemma Keep'),
    subtitle: L('Lemma Konağı · AI Bellek Sarayı', 'Lemma Keep · Palace of AI Memory'),
    content: {
      icon: '🧠',
      intro: L(
        'Bu ev köyün hafızasıdır. Ne söylenirse, kim gelip gittiyse burada hatırlanır.',
        'This house is the village\'s memory. Whatever is said, whoever comes and goes, is remembered here.'
      ),
      sections: [
        { h: L('Lemma MCP — AI Kalıcı Bellek', 'Lemma MCP — AI Persistent Memory'), type: 'projects', data: [PROJECTS[3]] },
        { h: L('Neden Önemli?', 'Why It Matters'), type: 'text', data: L(
          'Lemma, portföydeki tüm projelerin temel altyapısıdır. Bu köy de aslında ' +
          'Mehmet\'in hafızasının bir yansımasıdır — her bina bir anısı, her NPC bir yeteneği.',
          'Lemma is the foundational infrastructure of every project in the portfolio. This village, too, ' +
          'is a reflection of Mehmet\'s memory — every building a memory, every NPC a skill.'
        ) },
      ],
    },
  },
  {
    id: 'house-sw', type: 'house', rot: 90, pos: [-16, 16],
    title: L('FreeWeb Konağı', 'FreeWeb Keep'),
    subtitle: L("FreeWeb Konağı · AI'nın Gözü & Kulağı", "FreeWeb Keep · The AI's Eyes & Ears"),
    content: {
      icon: '🌐',
      intro: L(
        'Bu evden dünyaya bakılır. AI asistanları buradan web\'e erişir.',
        'From this house the world is watched. AI assistants reach the web from here.'
      ),
      sections: [
        { h: L('FreeWeb MCP — AI Web Erişimi', 'FreeWeb MCP — AI Web Access'), type: 'projects', data: [PROJECTS[2]] },
      ],
      links: [LINKS.github],
    },
  },
];

// -----------------------------------------------------------------------------
//  NPCs — villagers, each personifying a facet / project
//  Proper names (Usta Yapıcı, Halil, Ayşe...) stay Turkish; only dialog lines
//  and the descriptive part of each role are translated.
// -----------------------------------------------------------------------------
export const NPCS = [
  {
    id: 'npc-builder', name: 'Usta Yapıcı', role: L('Master Builder · Mehmet', 'Master Builder · Mehmet'),
    pos: [0, -27], tone: 'gold', wander: 0,
    dialog: [
      L('Hoş geldin, yolcu. Ben Usta — Mehmet.', 'Welcome, traveler. I am the Master — Mehmet.'),
      L('Bu köyü ben taş döşeyerek değil, zanaatkarlarımı yöneterek kurdum.', 'I didn\'t build this village by laying stones — I built it by directing my craftsmen.'),
      L('Claude, Cursor, opencode... onlar benim çıraklarım. Ben mimariyi çizerim, onla diker.', 'Claude, Cursor, opencode... they\'re my apprentices. I draw the architecture, they raise it.'),
      L('Şu an canlıda 4 projem çalışıyor. Gez, gör, sor — her bina benim bir hikâyem.', 'Four of my projects are running live right now. Walk around, look, ask — every building is a story of mine.'),
    ],
  },
  {
    id: 'npc-scribe', name: 'Yazıcı Cellad', role: L('The Scribe · Eğitim', 'The Scribe · Education'),
    pos: [-26, -16], tone: 'wood', wander: 2,
    dialog: [
      L('Pst... Yazma Evi\'ne hoş geldin. Ben kâtibim.', 'Psst... welcome to the Scriptorium. I\'m the scribe.'),
      L('Usta, Sarıkamış MYO\'da İş Sağlığı ve Güvenliği okudu — 2019.', 'The Master studied Occupational Health and Safety at Sarıkamış Vocational School — in 2019.'),
      L('Etkili İletişim sertifikası var, Boğaziçi\'nden. Konuşmayı bilir yani.', 'He holds an Effective Communication certificate from Boğaziçi. So he knows how to talk.'),
      L('Beceri kitaplığı içerde. Hepsi kayıtlı defterimde.', 'The skill library is inside. All of it is recorded in my ledger.'),
    ],
  },
  {
    id: 'npc-merchant', name: 'Tüccar Halil', role: L('The Merchant · Açık Kaynak', 'The Merchant · Open Source'),
    pos: [28, -2], tone: 'red', wander: 2,
    dialog: [
      L('Tezgâha bak, yolcu! Altın gibi yıldızlar!', 'Look at the stall, traveler! Stars bright as gold!'),
      L('Claude Code Maestro 211 yıldız — en parlak malım.', 'Claude Code Maestro, 211 stars — my brightest ware.'),
      L('Antigravity 132, Cursor Dynamic Rules 93... hepsi dünya çapında satıyor.', 'Antigravity 132, Cursor Dynamic Rules 93... they all sell worldwide.'),
      L('Toplam 242 yıldız, 135 fork. Developer Program üyeliği, bereket versin!', '242 stars in total, 135 forks. Developer Program membership — may it bring bounty!'),
    ],
  },
  {
    id: 'npc-innkeeper', name: 'Hancı Ayşe', role: L('The Innkeeper · İK', 'The Innkeeper · HR'),
    pos: [28, 12], tone: 'green', wander: 2,
    dialog: [
      L('Hoş geldin Han\'a! Yorgunsan ateş başına.', 'Welcome to the Inn! If you\'re tired, come to the fire.'),
      L('Usta 3 yıl Sodexo\'da personel aldı, misafir karşıladı.', 'For 3 years at Sodexo the Master hired staff and received guests.'),
      L('İlan, mülakat, oryantasyon — hepsini uçtan uca bilir.', 'Job posts, interviews, onboarding — he knows them all end-to-end.'),
      L('Çatışma mı var? Çözer. İletişim onun gücü.', 'A conflict? He resolves it. Communication is his strength.'),
    ],
  },
  {
    id: 'npc-quartermaster', name: 'Levazımcı Veli', role: L('The Quartermaster · Depo', 'The Quartermaster · Warehouse'),
    pos: [-28, 16], tone: 'blue', wander: 2,
    dialog: [
      L('Ambara girerken defteri imzala. Kural bu.', 'Sign the ledger when you enter the warehouse. That\'s the rule.'),
      L('Usta kıyafet deposunu tek başına yönetti — stok, giriş-çıkış, sayım.', 'The Master ran the uniform warehouse alone — stock, in/out, counts.'),
      L('Bir tane bile malzeme kaybolmaz onun elinde. Sistemli çalışır.', 'Not a single item goes missing in his hands. He works systematically.'),
      L('Bu disiplin şimdi veritabanlarına ve Agentra\'ya aktı.', 'That discipline now flows into databases and Agentra.'),
    ],
  },
  {
    id: 'npc-bookkeeper', name: 'Muhasebeci Zeynep', role: L('The Bookkeeper · Ön Muhasebe', 'The Bookkeeper · Pre-Accounting'),
    pos: [-10, 28], tone: 'wood', wander: 2,
    dialog: [
      L('Defterhane\'ye hoş geldin. Hesap burada tutulur.', 'Welcome to the Counting House. The accounts are kept here.'),
      L('Usta Excel\'i ileri seviye bilir — Pivot, Düşeyara, formüller.', 'The Master knows Excel at an advanced level — Pivot, VLOOKUP, formulas.'),
      L('Trendyol panelinde sipariş, stok, fiyat yönetimi yaptı.', 'He managed orders, stock and pricing on the Trendyol panel.'),
      L('Ön muhasebeye geçmek istiyor; cari, kasa, fatura öğrenmeye hazır.', 'He wants to move into pre-accounting; ready to learn current accounts, cash, invoices.'),
    ],
  },
  {
    id: 'npc-fuller', name: 'Çamaşırıcı Hasan', role: L('The Fuller · Çamaşırhane', 'The Fuller · Wash House'),
    pos: [-26, -24], tone: 'blue', wander: 1.5,
    dialog: [
      L('Phh... Buhar tüter. 5.000 kişinin çamaşırı yıkanır burada.', 'Phew... steam billows. The laundry of 5,000 people is washed here.'),
      L('Usta askerde bu çamaşırhaneye tek başına baktı — 1 yıl boyunca.', 'In the military the Master looked after this laundry alone — for a year.'),
      L('Yıkama, kurutma, ütüleme, katlama... hijyen kuralının kuralı.', 'Washing, drying, ironing, folding... the rule of hygiene is the rule.'),
      L('Kimyasal madde stoku bile onun elindeydi. Disiplin dediğin bu.', 'Even the chemical stock was in his hands. This is what discipline means.'),
    ],
  },
  {
    id: 'npc-watchman', name: 'Bekçi Kemal', role: L('The Watchman · Güvenlik', 'The Watchman · Security'),
    pos: [28, -24], tone: 'wood', wander: 1.5,
    dialog: [
      L('Dur! Kim o? ...Ha, yolcu. Geçebilirsin.', 'Halt! Who goes there? ...Oh, a traveler. You may pass.'),
      L('Kuleden her şeyi görürüm. Siber tehdit mi, iş kazası mı — fark etmez.', 'From the tower I see everything. Cyber threat or workplace accident — doesn\'t matter.'),
      L('Argus adında bir tarayıcım var: XSS, SQLi, SSRF... hepsini yakalar.', 'I have a scanner called Argus: XSS, SQLi, SSRF... it catches them all.'),
      L('Usta İSG mezunu. Riski görünce anlar. Tehlikeyi sevmez.', 'The Master is an OHS graduate. He recognizes risk on sight. He dislikes danger.'),
    ],
  },
  {
    id: 'npc-artisan', name: 'Zanaatkar Emine', role: L('The Artisan · Atölye', 'The Artisan · Workshop'),
    pos: [6, 30], tone: 'red', wander: 2,
    dialog: [
      L('Çekiç sesini duyar mısın? Atölye hiç durmaz.', 'Can you hear the hammers? The workshop never stops.'),
      L('Üzerinde çalıştığımız çok şey var: Agentra, Sticraft, Fein, Loop, Lexi...', 'We have a lot in the works: Agentra, Sticraft, Fein, Loop, Lexi...'),
      L('Loop en tuhafi — gece boyu kendi kendine kod yazan bir ajan.', 'Loop is the strangest — an agent that codes on its own all night long.'),
      L('Usta uyurken bile köy büyür. Çıraklar hiç uyumaz.', 'Even while the Master sleeps, the village grows. The apprentices never sleep.'),
    ],
  },
  {
    id: 'npc-herald', name: 'Çığırtkan Ali', role: L('The Town Crier · Duyuru', 'The Town Crier · Announcements'),
    pos: [7, 5], tone: 'gold', wander: 3,
    dialog: [
      L('DUYURU! DUYURU! Mehmet Apaydın taşınmaya hazır!', 'HEAR YE! HEAR YE! Mehmet Apaydın is ready to relocate!'),
      L('16 proje yaptı, 4\'ü canlıda, 242 yıldız topladı!', 'He built 16 projects, 4 of them live, and gathered 242 stars!'),
      L('İK, depo, muhasebe, İSG — hepsini bilir!', 'HR, warehouse, accounting, OHS — he knows them all!'),
      L('İş mi arıyorsun? Konağa git, Usta\'yı bul!', 'Looking to hire? Go to the Keep, find the Master!'),
    ],
  },
  {
    id: 'npc-villager1', name: 'Köylü Fatma', role: L('Vatandaş', 'Citizen'),
    pos: [0, 22], tone: 'green', wander: 4,
    dialog: [
      L('Bu köyün suyu Scroll+ gibidir — içtikçe okursun, okudukça seviyen atlar.', 'This village\'s water is like Scroll+ — the more you drink, the more you read; the more you read, the higher you level up.'),
      L('Usta\'yı görmedin mi? Konağında herhâlükârda bir şeyler tasarlıyordur.', 'Haven\'t you seen the Master? He\'s surely designing something in his Keep.'),
    ],
  },
  {
    id: 'npc-villager2', name: 'Çoban Murat', role: L('Çoban', 'Shepherd'),
    pos: [-12, -22], tone: 'blue', wander: 5,
    dialog: [
      L('Koyunları güderken bazen AI\'ların çalışmasını izlerim.', 'While I herd the sheep I sometimes watch the AIs at work.'),
      L('Lemma denen şey köyün herkesi hatırlıyor. Beni bile. Tuhaf.', 'This thing called Lemma remembers everyone in the village. Even me. Strange.'),
    ],
  },
  {
    id: 'npc-villager3', name: 'Demirci Yusuf', role: L('Demirci', 'Blacksmith'),
    pos: [20, 2], tone: 'wood', wander: 4,
    dialog: [
      L('Demirimi ben döverim ama kodu... kodu Usta AI\'lara dövdürtüyor.', 'I hammer my own iron, but the code... the Master makes the AIs hammer that.'),
      L('Fark yaratıyor diyebiliriz. 242 yıldız boşuna değil.', 'It makes a difference, you could say. 242 stars aren\'t for nothing.'),
    ],
  },
];

// -----------------------------------------------------------------------------
//  Ambient "lore" lines shown in the HUD while exploring (rotating tips)
// -----------------------------------------------------------------------------
export const TIPS = [
  L('WASD ile yürü · Mouse ile bak · E ile konuş · Shift koş', 'Walk with WASD · look with Mouse · talk with E · run with Shift'),
  L('Mehmet kod yazmaz — AI yönetir. Bu köy böyle inşa edildi.', 'Mehmet doesn\'t write code — he directs AI. That\'s how this village was built.'),
  L('Her binaya yaklaş ve E\'ye bas: her biri Mehmet\'in bir hikâyesi.', 'Approach any building and press E: each one is a piece of Mehmet\'s story.'),
  L('242+ GitHub yıldızı · 135+ fork · 4 canlı proje', '242+ GitHub stars · 135+ forks · 4 live projects'),
  L('Çarşıdaki altın yıldızlar açık kaynak projelerin bereketi.', 'The gold stars in the market are the harvest of his open-source work.'),
  L('Geceleri bile çalışıyor: Loop ajanı uyurken kod yazıyor.', 'It works even at night: the Loop agent codes while he sleeps.'),
];
