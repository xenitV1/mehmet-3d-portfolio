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
//
//  CONTENT POLICY: the village is a SOFTWARE portfolio. Every building and
//  NPC speaks about products, code, AI tooling, open source — never about
//  non-dev CV roles. Buildings are themed containers; their 3D models + layout
//  stay fixed, only the panel text is software-focused.
// =============================================================================

import {
  PROFILE, PROJECTS, OPENSOURCE, INDEV, SKILLS,
  TECH, SKILL_KEY_EN, TECH_KEY_EN,
} from './mehmet.js';
import { L } from './i18n.js';

const LINKS = {
  github:   { label: 'GitHub', url: 'https://github.com/xenitV1' },
  linkedin: { label: 'LinkedIn', url: 'https://linkedin.com/in/apaydinm' },
  email:    { label: L('E-posta', 'Email'), url: 'mailto:apaydinm1998@gmail.com' },
  phone:    { label: L('Telefon', 'Phone'), url: 'tel:+905456780136' },
  scroll:   { label: 'scroll.pics', url: 'https://scroll.pics' },
  sticraft: { label: 'sticraft.com', url: 'https://sticraft.com' },
};

// Coordinates: [x, z], rotation around Y in degrees. Player starts at (0, 14)
// facing north (-z), so the Well and the Keep are straight ahead.
export const START = { pos: [0, 16], yaw: 0 };

// -----------------------------------------------------------------------------
//  BUILDINGS — each is one facet of Mehmet as a software builder
// -----------------------------------------------------------------------------
export const BUILDINGS = [
  {
    id: 'keep', type: 'keep', rot: 0, pos: [0, -34],
    title: L("Usta Yapıcı'nın Konağı", "The Master Builder's Keep"),
    subtitle: L("Usta Yapıcı'nın Konağı · Genel Bakış", "The Master Builder's Keep · Overview"),
    content: {
      icon: '🏰',
      intro: PROFILE.philosophy,
      sections: [
        { h: L('Ben Kimim?', 'Who Am I?'), type: 'text', data: L(
          PROFILE.name + ' · Dijital Ürün Geliştirici & AI Entegrasyon Uzmanı. ' +
          'AI asistanlarını (Claude Code, Cursor, opencode) yöneterek fikirleri ' +
          'sıfırdan canlı ürüne dönüştürürüm. Mimari kararı ben alırım, uygulamayı ' +
          'AI gerçekleştirir. 16+ proje geliştirdim, 4\'ü canlıda; 242+ GitHub yıldızı, 135+ fork.',
          PROFILE.name + ' · Digital Product Developer & AI Integration Specialist. ' +
          'I turn ideas into live products from scratch by directing AI assistants ' +
          '(Claude Code, Cursor, opencode). I make the architecture decisions; the AI ' +
          'executes them. I\'ve built 16+ projects, 4 of them live; 242+ GitHub stars, 135+ forks.'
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
        { h: L('Rakamlarla', 'By the Numbers'), type: 'stats', data: [
          { label: L('Geliştirilen Proje', 'Projects built'), value: '16+' },
          { label: L('Canlıda Çalışan', 'Running in production'), value: '4' },
          { label: L('GitHub Yıldızı', 'GitHub stars'), value: '242+' },
          { label: L('Fork', 'Forks'), value: '135+' },
        ]},
        { h: L('Neler Yapıyorum?', 'What I Build'), type: 'list', data: [
          L('Canlı ürünler: Scroll+ (mobil okuma), Sticraft (AI tasarım), FreeWeb & Lemma (MCP sunucuları)', 'Live products: Scroll+ (mobile reading), Sticraft (AI design), FreeWeb & Lemma (MCP servers)'),
          L('Açık kaynak: 6+ depo, dünya çapında geliştiricilerce kullanılıyor', 'Open source: 6+ repos, used by developers worldwide'),
          L('Geliştirme aşamasında: Agentra, Fein, Loop, Lexi, Argus', 'In development: Agentra, Fein, Loop, Lexi, Argus'),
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
    subtitle: L('Yazma Evi · Beceri & Teknoloji', 'The Scriptorium · Skills & Tech'),
    content: {
      icon: '📜',
      intro: L(
        'El yazmalarının ve bilginin saklandığı yer. Mehmet\'in tüm geliştirme becerileri ve yönettiği teknolojiler burada kayıtlı.',
        'Where manuscripts and knowledge are kept. Every development skill and technology Mehmet directs is recorded here.'
      ),
      sections: [
        { h: L('Yaklaşım', 'The Approach'), type: 'text', data: L(
          'Geleneksel elle kod yazmak yerine AI ajanlarını yöneterek ürün geliştiriyorum. ' +
          'Önemli olan dili değil — sistemi kurmak, mimariyi tasarlamak ve doğru aracı ' +
          'doğru işe koşmak.',
          'Rather than hand-coding, I build products by directing AI agents. What matters ' +
          'isn\'t the language — it\'s building the system, designing the architecture, ' +
          'and routing the right tool to the right job.'
        ) },
        { h: L('AI & Geliştirme Becerileri', 'AI & Development Skills'), type: 'list', data: SKILLS['AI / Geliştirme'] },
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
    subtitle: L('Kervansaray · AI Ajan İş Akışı', 'The Inn · AI Agent Workflow'),
    content: {
      icon: '🍺',
      intro: L(
        'Yolcuların toplandığı han. Mehmet burada çıraklarını — AI ajanlarını — yönetir: mimariyi çizer, onlar inşa eder.',
        'The inn where travelers gather. Here Mehmet directs his apprentices — the AI agents: he draws the architecture, they build it.'
      ),
      sections: [
        { h: L('Çıraklar (AI Araçları)', 'The Apprentices (AI Tools)'), type: 'list', data: [
          L('Claude Code — agentic kodlama, çok adımlı görevleri uçtan uca çözme', 'Claude Code — agentic coding, solving multi-step tasks end-to-end'),
          L('Cursor — IDE içinde AI ile hızlı düzenleme ve refactor', 'Cursor — fast in-IDE AI editing and refactors'),
          L('opencode — terminalden otonom kod üretimi ve döngüler', 'opencode — autonomous code generation and loops from the terminal'),
        ]},
        { h: L('İş Akışı', 'The Workflow'), type: 'list', data: [
          L('Fikir → mimari kararı → plan → AI\'a uygulatma → canlıya alma', 'Idea → architecture decision → plan → have the AI execute → ship to production'),
          L('Usta karar verir (ne, nasıl, hangi araç); çırak uygular', 'The Master decides (what, how, which tool); the apprentice implements'),
          L('Her ürün fikirden canlıya kadar tek başına, AI gücüyle', 'Every product goes from idea to production solo, powered by AI'),
        ]},
        { h: L('Neden Etkili?', 'Why It Works'), type: 'text', data: L(
          'AI hızlıdır ama yön olmadan dağınık kalır. Mehmet\'in gücü, doğru mimariyi ' +
          'kurup AI\'ı disiplinli bir çırak gibi yönetmek — böylece küçük bir ekibin ' +
          'yapamayacağını tek başına ship ediyor.',
          'AI is fast but aimless without direction. Mehmet\'s edge is setting the right ' +
          'architecture and directing the AI like a disciplined apprentice — so he ships, solo, ' +
          'what a small team couldn\'t.'
        ) },
      ],
    },
  },
  {
    id: 'warehouse', type: 'warehouse', rot: 90, pos: [-32, 8],
    title: L('Ambar', 'The Warehouse'),
    subtitle: L('Ambar · Altyapı & Sunucu', 'The Warehouse · Infrastructure & Servers'),
    content: {
      icon: '📦',
      intro: L(
        'Köyün veri ve altyapı deposu. Her kayıt güvenli, her servis ayakta — Mehmet\'in sunucu disiplini.',
        'The village\'s store of data and infrastructure. Every record safe, every service running — Mehmet\'s server discipline.'
      ),
      sections: [
        { h: L('Sunucu & Dağıtım', 'Server & Deployment'), type: 'list', data: TECH['Sunucu'].map(x => L(x, x)) },
        { h: L('Veritabanları', 'Databases'), type: 'list', data: TECH['Veritabanı'].map(x => L(x, x)) },
        { h: L('Nasıl İşliyor?', 'How It Runs'), type: 'text', data: L(
          'Sunucu Hetzner\'da, alan adı/DNS Cloudflare\'da, dağıtım Docker + PM2 ile. ' +
          'Her ürün kendi konteynerinde ayakta; güncellemeler kesintisiz, geri almalar anında.',
          'Server on Hetzner, domain/DNS on Cloudflare, deployment via Docker + PM2. ' +
          'Each product runs in its own container; updates are seamless, rollbacks instant.'
        ) },
      ],
    },
  },
  {
    id: 'countingHouse', type: 'counting', rot: 0, pos: [-14, 32],
    title: L('Defterhane', 'The Counting House'),
    subtitle: L('Defterhane · Etki & Metrikler', 'The Counting House · Impact & Metrics'),
    content: {
      icon: '🧮',
      intro: L(
        'Hesabın ve kalemin yeri. Mehmet burada ürünlerinin etkisini sayar — yıldızlar, indirmeler, canlı servisler.',
        'Where accounts are kept. Here Mehmet tallies the impact of his products — stars, downloads, live services.'
      ),
      sections: [
        { h: L('Genel Etki', 'Overall Impact'), type: 'stats', data: [
          { label: L('Geliştirilen Proje', 'Projects built'), value: '16+' },
          { label: L('Canlıda Çalışan', 'Running in production'), value: '4' },
          { label: L('GitHub Yıldızı', 'GitHub stars'), value: '242+' },
          { label: L('Fork', 'Forks'), value: '135+' },
          { label: L('Takipçi', 'Followers'), value: '66' },
          { label: L('Açık Kaynak Depo', 'Open-source repos'), value: '6+' },
        ]},
        { h: L('Ürün Metrikleri', 'Product Metrics'), type: 'list', data: [
          L('Scroll+ — 300+ indirme, sıfır reklam bütçesi', 'Scroll+ — 300+ downloads, zero ad budget'),
          L('Sticraft — Etsy satıcıları için AI wrap tasarım SaaS\'ı', 'Sticraft — an AI wrap-design SaaS for Etsy sellers'),
          L('FreeWeb MCP — 43★ · 9 fork · Toolradar ödüllü', 'FreeWeb MCP — 43★ · 9 forks · Toolradar award'),
          L('Lemma MCP — 65★ · 8 fork · tüm projelerin temeli', 'Lemma MCP — 65★ · 8 forks · the foundation of every project'),
        ]},
        { h: L('Amacı', 'The Goal'), type: 'text', data: L(
          'Her ürün gerçek kullanıcılar için canlıya alınır. Önemli olan "kaç kod satırı" değil — ' +
          'kaç kişinin hayatına dokunduğu ve neyi otomatikleştirdiği.',
          'Every product is shipped live for real users. What matters isn\'t "lines of code" — ' +
          'it\'s how many lives it touches and what it automates.'
        ) },
      ],
    },
  },
  {
    id: 'washHouse', type: 'washhouse', rot: 45, pos: [-30, -28],
    title: L('İşleme Evi', 'The Processing House'),
    subtitle: L('İşleme Evi · Otomatik Üretim Hatları', 'The Processing House · Automated Pipelines'),
    content: {
      icon: '🧺',
      intro: L(
        'Yüksek hacimli işin döndüğü yer. Mehmet burada insan müdahalesi olmadan çalışan otomatik üretim hatları kurar.',
        'Where high-volume work gets done. Here Mehmet builds production lines that run without human intervention.'
      ),
      sections: [
        { h: L('Otomatik Hatlar', 'Automated Pipelines'), type: 'rows', data: [
          { cols: [L('Agentra', 'Agentra'), L('400K+ satıcı için AI fiyat takibi & otomatik fiyatlama', 'AI price tracking & repricing for 400K+ sellers')] },
          { cols: [L('Fein', 'Fein'), L('13 aşamalı tam otomatik YouTube Shorts üretim hattı', 'A 13-stage fully automated YouTube Shorts pipeline')] },
        ]},
        { h: L('Neden Otomasyon?', 'Why Automation?'), type: 'text', data: L(
          'Tekrarlı işi AI\'a devretmek, Mehmet\'in yeni ürünler tasarlamaya zaman ' +
          'ayırmasını sağlar. Hatlar 7/24 çalışır; o uyurken bile köy üretime devam eder.',
          'Delegating repetitive work to AI frees Mehmet to design new products. ' +
          'The pipelines run 24/7; even while he sleeps, the village keeps producing.'
        ) },
      ],
    },
  },
  {
    id: 'watchtower', type: 'watchtower', rot: 225, pos: [32, -28],
    title: L('Gözcü Kulesi', 'The Watchtower'),
    subtitle: L('Gözcü Kulesi · Siber Güvenlik', 'The Watchtower · Cybersecurity'),
    content: {
      icon: '🗼',
      intro: L(
        'Köyü dijital tehlikelere karşı gözeten kule. Mehmet burada Argus — otonom güvenlik tarayıcısı — ile siber tehditleri tarar.',
        'The tower that watches the village against digital danger. Here Mehmet scans cyber threats with Argus, his autonomous security scanner.'
      ),
      sections: [
        { h: L('Argus — AI Güvenlik Tarayıcısı', 'Argus — AI Security Scanner'), type: 'list', data: [
          L('LLM destekli otonom siber güvenlik tarayıcısı', 'An LLM-driven autonomous cybersecurity scanner'),
          L('Docker sandbox içinde dinamik test betiği üretme', 'Dynamic test-script generation inside a Docker sandbox'),
          L('Skill tabanlı zafiyet metodolojisi (XSS, SQLi, SSRF, LFI)', 'Skill-based vulnerability methodology (XSS, SQLi, SSRF, LFI)'),
        ]},
        { h: L('Güvenlik Disiplini', 'Security Discipline'), type: 'list', data: [
          L('Konteyner izolasyonu: her tarama ayrı Docker sandbox\'ında', 'Container isolation: every scan in its own Docker sandbox'),
          L('Otomatik zafiyet tespiti ve raporlama', 'Automated vulnerability detection and reporting'),
          L('Defansif yaklaşım: ürünleri baştan güvenli tasarlamak', 'Defensive approach: designing products secure-by-default'),
        ]},
        { h: L('Felsefe', 'The Philosophy'), type: 'text', data: L(
          'Riski önceden görmek — ister bir zafiyet, ister bir kırılma noktası. ' +
          'Argus, Mehmet\'in "sorun çıkmadan önle" zihniyetinin dijital yansıması.',
          'Seeing risk ahead of time — whether a vulnerability or a breaking point. ' +
          'Argus is the digital reflection of Mehmet\'s "prevent before it breaks" mindset.'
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
        'Usta\'nın hâlâ üzerinde çalıştığı icatların atölyesi. Her tezgâhta yarı bitmiş bir proje: Agentra, Fein, Loop, Lexi, Argus.',
        'The workshop of inventions the Master is still building. Every bench holds a half-finished project: Agentra, Fein, Loop, Lexi, Argus.'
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
    title: L('Zanaat Şapeli', 'The Craftsman\'s Chapel'),
    subtitle: L('Zanaat Şapeli · Açık Kaynak Felsefesi', 'The Craftsman\'s Chapel · Open-Source Philosophy'),
    content: {
      icon: '⛑️',
      intro: L(
        'Zanaata adanmış şapel. Mehmet araçlarını — FreeWeb, Lemma — dünyayla paylaşır: bilgi çoğaldıkça değer kazanır.',
        'A chapel devoted to craft. Mehmet shares his tools — FreeWeb, Lemma — with the world: knowledge gains value as it spreads.'
      ),
      sections: [
        { h: L('Neden Açık Kaynak?', 'Why Open Source?'), type: 'text', data: L(
          'Kullandığı araçları kendisi yapmış ve dünyaya vermiş: FreeWeb MCP (AI\'a ücretsiz ' +
          'web erişimi) ve Lemma MCP (AI kalıcı bellek). Dünya çapında geliştiriciler ' +
          'bunları kendi iş akışlarında kullanıyor.',
          'He built the tools he needed and gave them away: FreeWeb MCP (free web access ' +
          'for AI) and Lemma MCP (AI persistent memory). Developers worldwide use them in ' +
          'their own workflows.'
        ) },
        { h: L('İlkeler', 'Principles'), type: 'list', data: [
          L('Açık kaynak katkısı ve topluluk yönetimi', 'Open-source contribution and community management'),
          L('Ücretsiz erişim — araçları ödeme duvarı olmadan paylaşmak', 'Free access — sharing tools without paywalls'),
          L('Developer Program üyeliği ve sürdürülen paketler (npm/JSR)', 'Developer Program membership and maintained packages (npm/JSR)'),
        ]},
      ],
    },
  },
  {
    id: 'townHall', type: 'townhall', rot: 0, pos: [26, 34],
    title: L('Konak / Belediye', 'The Town Hall'),
    subtitle: L('Konak · İletişim & İşbirliği', 'The Town Hall · Contact & Collaboration'),
    content: {
      icon: '🏛️',
      intro: L(
        'Köyün yönetildiği yer. Mehmet\'le çalışmak isteyenler buradan başlar — fikirden canlı ürüne, tek bir noktadan.',
        'Where the village is run. Anyone who wants to work with Mehmet starts here — from idea to live product, one point of contact.'
      ),
      sections: [
        { h: L('Nasıl Çalışırım?', 'How I Work'), type: 'list', data: [
          L('Bir fikir getir — sıfırdan canlı ürüne tek başına götüreyim', 'Bring an idea — I\'ll take it from zero to live product, solo'),
          L('Frontend, backend, veritabanı, dağıtım: uçtan uca', 'Frontend, backend, database, deployment: end-to-end'),
          L('AI gücüyle hızlı teslim; mimari kararları ben alırım', 'Fast delivery powered by AI; I own the architecture decisions'),
          L('Taşınmaya açık ve uzaktan çalışmaya hazır', 'Willing to relocate and ready for remote work'),
        ]},
        { h: L('İletişim', 'Contact'), type: 'list', data: [
          PROFILE.contact.phone, PROFILE.contact.email,
          PROFILE.contact.github, PROFILE.contact.linkedin,
        ]},
      ],
      links: [LINKS.email, LINKS.phone, LINKS.github, LINKS.linkedin],
    },
  },
  // --- Generic residences (atmosphere + small facts) -------------------------
  {
    id: 'house-nw', type: 'house', rot: 90, pos: [-16, -16],
    title: L('Köy Evi', 'Village House'),
    subtitle: L('Köy Evi · İletişim & Bağlantı', 'Village House · Contact & Links'),
    content: {
      icon: '🏠',
      intro: L(
        'Sıradan bir köy evi — ama kapısında bir not var.',
        'An ordinary village house — but there\'s a note on the door.'
      ),
      sections: [
        { h: L('Hızlı Bilgiler', 'Quick Facts'), type: 'stats', data: [
          { label: L('Doğum Yılı', 'Year of birth'), value: String(PROFILE.born) },
          { label: L('İkamet', 'Residence'), value: 'Kars / Türkiye' },
          { label: L('Taşınma', 'Relocation'), value: L('Açık', 'Open') },
          { label: L('Çalışma', 'Work mode'), value: L('Uzaktan / Hibrit', 'Remote / Hybrid') },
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
    title: L('Sticraft Atölyesi', 'Sticraft Studio'),
    subtitle: L('Sticraft Atölyesi · AI Tasarım Platformu', 'Sticraft Studio · AI Design Platform'),
    content: {
      icon: '🎨',
      intro: L(
        'Bu evde tasarımlar canlanır — Etsy satıcıları için AI ile bardak wrap (tumbler wrap) tasarlayan bir SaaS.',
        'This house brings designs to life — a SaaS that designs tumbler wraps with AI for Etsy sellers.'
      ),
      sections: [
        { h: L('Sticraft — AI Tasarım Platformu', 'Sticraft — AI Design Platform'), type: 'projects', data: [PROJECTS[1]] },
      ],
      links: [LINKS.sticraft],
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
//  Proper names stay Turkish; only dialog lines and the descriptive part of
//  each role are translated.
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
    id: 'npc-scribe', name: 'Yazıcı Cellad', role: L('The Scribe · Beceri & Tech', 'The Scribe · Skills & Tech'),
    pos: [-26, -16], tone: 'wood', wander: 2,
    dialog: [
      L('Pst... Yazma Evi\'ne hoş geldin. Ben kâtibim.', 'Psst... welcome to the Scriptorium. I\'m the scribe.'),
      L('Usta\'nın yönettiği teknolojiler hep burada, defterimde kayıtlı: React, Three.js, Node, Docker...', 'The technologies the Master directs are all recorded in my ledger: React, Three.js, Node, Docker...'),
      L('Önemli olan dil değil — sistemi kurmak, mimariyi tasarlamak.', 'It\'s not about the language — it\'s about building the system, designing the architecture.'),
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
    id: 'npc-innkeeper', name: 'Hancı Ayşe', role: L('The Innkeeper · AI İş Akışı', 'The Innkeeper · AI Workflow'),
    pos: [28, 12], tone: 'green', wander: 2,
    dialog: [
      L('Hoş geldin Han\'a! Çıraklar ateş başında bekliyor.', 'Welcome to the Inn! The apprentices are waiting by the fire.'),
      L('Usta mimariyi çizer, çıraklar — Claude Code, Cursor, opencode — inşa eder.', 'The Master draws the architecture; the apprentices — Claude Code, Cursor, opencode — build it.'),
      L('O karar verir, onlar uygular. Hızları inanılmaz.', 'He decides, they execute. Their speed is unreal.'),
      L('Tek başına, küçük bir ekibin yapamayacağını ship ediyor.', 'Solo, he ships what a small team couldn\'t.'),
    ],
  },
  {
    id: 'npc-quartermaster', name: 'Levazımcı Veli', role: L('The Quartermaster · Sunucu', 'The Quartermaster · Servers'),
    pos: [-28, 16], tone: 'blue', wander: 2,
    dialog: [
      L('Ambara girerken defteri imzala. Kural bu.', 'Sign the ledger when you enter the warehouse. That\'s the rule.'),
      L('Sunucu Hetzner\'da, DNS Cloudflare\'da, her şey Docker + PM2 ile ayakta.', 'Server on Hetzner, DNS on Cloudflare, everything running on Docker + PM2.'),
      L('Veritabanları kusursuz: PostgreSQL, SQLite, Supabase. Tek kayıt kaybolmaz.', 'Databases flawless: PostgreSQL, SQLite, Supabase. Not a record goes missing.'),
      L('Bu disiplin canlıdaki 4 ürünü ayakta tutuyor.', 'That discipline keeps his 4 live products running.'),
    ],
  },
  {
    id: 'npc-bookkeeper', name: 'Muhasebeci Zeynep', role: L('The Bookkeeper · Metrikler', 'The Bookkeeper · Metrics'),
    pos: [-10, 28], tone: 'wood', wander: 2,
    dialog: [
      L('Defterhane\'ye hoş geldin. Rakamlar burada tutulur.', 'Welcome to the Counting House. The numbers are kept here.'),
      L('16+ proje, 4\'ü canlıda, 242 yıldız, 135 fork. Hesap net.', '16+ projects, 4 live, 242 stars, 135 forks. The math is clear.'),
      L('Scroll+ 300+ indirme — sıfır reklam bütçesiyle.', 'Scroll+ — 300+ downloads, with zero ad budget.'),
      L('Önemli olan kaç satır kod değil — kaç kişinin işini çözdüğü.', 'What matters isn\'t lines of code — it\'s how many people\'s problems it solved.'),
    ],
  },
  {
    id: 'npc-fuller', name: 'Otomasyoncu Hasan', role: L('The Automator · Otomasyon', 'The Automator · Automation'),
    pos: [-26, -24], tone: 'blue', wander: 1.5,
    dialog: [
      L('Phh... makineler hiç durmaz. Yüksek hacim burada işlenir.', 'Phew... the machines never stop. High volume gets processed here.'),
      L('Agentra, 400 bin satıcının fiyatını otomatik takip ediyor.', 'Agentra automatically tracks prices for 400 thousand sellers.'),
      L('Fein 13 aşamada tam otomatik YouTube Shorts üretiyor.', 'Fein produces YouTube Shorts fully automatically in 13 stages.'),
      L('Usta uyurken bile üretim devam eder. Otomasyon dediğin bu.', 'Even while the Master sleeps, production continues. This is automation.'),
    ],
  },
  {
    id: 'npc-watchman', name: 'Bekçi Kemal', role: L('The Watchman · Güvenlik', 'The Watchman · Security'),
    pos: [28, -24], tone: 'wood', wander: 1.5,
    dialog: [
      L('Dur! Kim o? ...Ha, yolcu. Geçebilirsin.', 'Halt! Who goes there? ...Oh, a traveler. You may pass.'),
      L('Kuleden her dijital tehdidi görürüm.', 'From the tower I see every digital threat.'),
      L('Argus adında bir tarayıcım var: XSS, SQLi, SSRF... hepsini yakalar.', 'I have a scanner called Argus: XSS, SQLi, SSRF... it catches them all.'),
      L('Her tarama ayrı bir Docker sandbox\'ında. Güvenlik önce gelir.', 'Every scan runs in its own Docker sandbox. Security comes first.'),
    ],
  },
  {
    id: 'npc-artisan', name: 'Zanaatkar Emine', role: L('The Artisan · Atölye', 'The Artisan · Workshop'),
    pos: [6, 30], tone: 'red', wander: 2,
    dialog: [
      L('Çekiç sesini duyar mısın? Atölye hiç durmaz.', 'Can you hear the hammers? The workshop never stops.'),
      L('Üzerinde çalıştığımız çok şey var: Agentra, Fein, Loop, Lexi...', 'We have a lot in the works: Agentra, Fein, Loop, Lexi...'),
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
      L('Frontend, backend, veritabanı, dağıtım — hepsini uçtan uca bilir!', 'Frontend, backend, database, deployment — he knows them all end-to-end!'),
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
