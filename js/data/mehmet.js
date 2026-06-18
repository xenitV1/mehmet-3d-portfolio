// =============================================================================
//  MEHMET APAYDIN — structured CV data (source of all village content)
//
//  Every building panel and every NPC dialog pulls from this file. Keep it
//  accurate to the CVs in ~/Downloads. Bilingual: Turkish-first, with English
//  for the international/EN CV facet. Every user-facing string is wrapped in
//  L('Türkçe', 'English'); the render layer runs pick() on the whole object.
// =============================================================================

import { L } from './i18n.js';

export const PROFILE = {
  name: 'Mehmet Apaydın',
  title: L('Dijital Ürün Geliştirici & AI Entegrasyon Uzmanı', 'Digital Product Developer & AI Integration Specialist'),
  titleEn: 'Digital Product Developer & AI Integration Specialist',
  born: 1998,
  location: L('Kars / Türkiye (Taşınmaya Açık)', 'Kars / Turkey (Willing to Relocate)'),
  military: L('Yapıldı (Terhis Belgesi Mevcut)', 'Completed (Discharge certificate available)'),
  license: L('Adli Sicil: Temiz · Sağlık: Engelsiz', 'Criminal record: Clean · Health: Unrestricted'),
  contact: {
    phone: '+90 545 678 01 36',
    email: 'apaydinm1998@gmail.com',
    github: 'github.com/xenitV1',
    linkedin: 'linkedin.com/in/apaydinm',
  },
  // The signature line — the soul of the portfolio
  philosophy:
    L(
      'Geleneksel kod yazmıyorum. Bir fikri olan ürünü, AI asistanlarını ' +
      '(Claude Code, Cursor, opencode) yöneterek sifirdan çalişan bir sisteme ' +
      'dönüştürüyorum. Mimari kararlari ben alirim, uygulamayi AI gerçekleştirir.',
      'I don\'t write traditional code. I turn an idea into a working product by ' +
      'directing AI assistants (Claude Code, Cursor, opencode). I make the ' +
      'architecture decisions; the AI executes them.'
    ),
  philosophyEn:
    'I don\'t write traditional code. I turn an idea into a working product by ' +
    'directing AI assistants (Claude Code, Cursor, opencode). I make the ' +
    'architecture decisions; the AI executes them.',
  summary:
    L(
      'Iki paralel kariyer: 3 yil kurumsal operasyon (Sodexo) + bagimsiz dijital ' +
      'ürün gelistirme. 16+ proje gelistirdi, dördü canlida. Açik kaynak: 242+ yildiz, 135+ fork.',
      'Two parallel careers: 3 years of corporate operations (Sodexo) + independent ' +
      'digital product development. Built 16+ projects, four of them live. Open source: 242+ stars, 135+ forks.'
    ),
  stats: [
    { label: L('Geliştirilen Proje', 'Projects built'), value: '16+' },
    { label: L('Canlıda Çalışan', 'Running in production'), value: '4' },
    { label: L('GitHub Yıldızı', 'GitHub stars'), value: '242+' },
    { label: L('Fork', 'Forks'), value: '135+' },
    { label: L('Takipçi', 'Followers'), value: '66' },
    { label: L('Kurumsal Deneyim', 'Corporate experience'), value: L('3 yıl', '3 years') },
  ],
};

// --- Live / production products (the "crown jewels") -------------------------
export const PROJECTS = [
  {
    id: 'scroll',
    name: 'Scroll+',
    tagline: L('Mobil Okuma Uygulaması', 'Mobile Reading App'),
    url: 'scroll.pics',
    metric: L('300+ indirme · sıfır reklam bütçesi', '300+ downloads · zero ad budget'),
    points: [
      L('Oyunlaştırma (gamification) ile okuma alışkanlığı kazandıran mobil uygulama', 'A mobile app that builds a reading habit through gamification'),
      L('Nova puan sistemi, 21 seviye, 21 avatar, haftalık liderlik tablosu, streak çarpanları', 'Nova scoring system, 21 levels, 21 avatars, weekly leaderboard, streak multipliers'),
      L('Express.js + Prisma backend · Next.js frontend · PostgreSQL · Docker', 'Express.js + Prisma backend · Next.js frontend · PostgreSQL · Docker'),
      L('Google OAuth + anti-hile koruması · Türkçe/İngilizce arayüz', 'Google OAuth + anti-cheat protection · Turkish/English interface'),
    ],
    tech: ['Next.js', 'Express', 'Prisma', 'PostgreSQL', 'Docker', 'Capacitor'],
  },
  {
    id: 'bitig',
    name: 'Bitig',
    tagline: L('Otonom İçerik Platformu', 'Autonomous Content Platform'),
    url: 'bitig.info',
    metric: L('4 AI ajanı · tam otomatik üretim hattı', '4 AI agents · fully automated production line'),
    points: [
      L('4 AI ajanı (Araştırmacı, Yazar, Görsel, Editör) her 6 saatte otomatik makale üretir', 'Four AI agents (Researcher, Writer, Image, Editor) generate articles automatically every 6 hours'),
      L('5 kategori: Teknoloji, Bilim, Psikoloji, Uzay, İnternet', '5 categories: Technology, Science, Psychology, Space, Internet'),
      L('Astro.js + Supabase · PM2 + Docker + Nginx sunucu yönetimi', 'Astro.js + Supabase · PM2 + Docker + Nginx server management'),
      L('IndexNow SEO · pHash görsel tekrar kontrolü · WebP dönüştürme', 'IndexNow SEO · pHash image-dedup · WebP conversion'),
    ],
    tech: ['Astro', 'Supabase', 'Docker', 'Nginx', 'PM2'],
  },
  {
    id: 'freeweb',
    name: 'FreeWeb MCP',
    tagline: L('AI Web Erişim Sunucusu', 'AI Web Access Server'),
    url: 'npm: freeweb-mcp',
    metric: L('43★ · 9 fork · Toolradar ödüllü', '43★ · 9 forks · Toolradar award'),
    points: [
      L('AI asistanlarına ücretsiz web erişimi sağlayan MCP sunucusu', 'An MCP server giving AI assistants free web access'),
      L('7 katmanlı fallback sistemi · API anahtarı gerektirmez', '7-layer fallback system · no API key required'),
      L('11 MCP aracı: arama, sayfa tarama, GitHub, paralel browsing', '11 MCP tools: search, page scraping, GitHub, parallel browsing'),
      L('Toolradar "2026 En İyi Ücretsiz MCP Sunucuları" listesinde', 'Listed in Toolradar\'s "Best Free MCP Servers of 2026"'),
    ],
    tech: ['MCP', 'Node.js', 'TypeScript'],
  },
  {
    id: 'lemma',
    name: 'Lemma MCP',
    tagline: L('AI Kalıcı Bellek Sistemi', 'AI Persistent Memory System'),
    url: 'npm: lemma-mcp · JSR: @lemma/lemma',
    metric: '65★ · 8 fork',
    points: [
      L('LLM\'ler için çapraz oturum kalıcı bellek katmanı', 'A cross-session persistent memory layer for LLMs'),
      L('24 MCP aracı · 6 veritabanı tablosu · FTS5 tam metin arama', '24 MCP tools · 6 database tables · FTS5 full-text search'),
      L('Otomatik çakışma tespiti · proaktif öneriler · bilgi grafiği', 'Automatic conflict detection · proactive suggestions · knowledge graph'),
      L('Portföydeki tüm projelerin temel altyapısı', 'The foundational infrastructure of every project in the portfolio'),
    ],
    tech: ['MCP', 'SQLite', 'FTS5', 'TypeScript'],
  },
];

// --- Open source (GitHub) — the Market stalls, ranked by stars ---------------
export const OPENSOURCE = [
  { name: 'Claude Code Maestro', stars: 211, forks: 30, desc: L('Claude Code için yetenek ve otomasyon skill\'leri', 'Skills and automation tools for Claude Code') },
  { name: 'Antigravity Workflows', stars: 132, forks: 22, desc: L('AI otomasyon iş akışları', 'AI automation workflows') },
  { name: 'Cursor Dynamic Rules', stars: 93, forks: 16, desc: L('Cursor IDE için dinamik kural yönetimi', 'Dynamic rule management for Cursor IDE') },
  { name: 'Lemma', stars: 65, forks: 8, desc: L('MCP kalıcı bellek sistemi', 'MCP persistent memory system') },
  { name: 'FreeWeb', stars: 43, forks: 9, desc: L('MCP web erişim sunucusu', 'MCP web access server') },
  { name: 'Vectis', stars: 15, forks: 1, desc: L('TypeScript araç projesi', 'TypeScript tooling project') },
];

// --- In-development (the Workshop) -------------------------------------------
export const INDEV = [
  { name: 'Agentra', desc: L('400K+ Trendyol satıcısı için AI fiyat takibi & otomatik fiyatlama (Gemma 4 31B)', 'AI price tracking & dynamic repricing for 400K+ Trendyol sellers (Gemma 4 31B)'), tech: 'FastAPI · React · 1129 test' },
  { name: 'Sticraft', desc: L('Etsy satıcıları için AI bardak wrap tasarım platformu (SaaS). 3D önizleme Three.js + Stripe', 'AI tumbler-wrap design platform (SaaS) for Etsy sellers. 3D preview with Three.js + Stripe'), tech: 'Three.js · Konva · Stripe' },
  { name: 'Fein', desc: L('13 aşamalı tam otomatik YouTube Shorts üretim hattı', 'A 13-stage fully automated YouTube Shorts production line'), tech: 'FastAPI · PostgreSQL job kuyruğu' },
  { name: 'Loop (Sleep Mode)', desc: L('Gece boyu otonom çalışan AI kodlama ajanı. 10 aşamalı pipeline, 5 paralel alt-ajan', 'An autonomous AI coding agent that runs overnight. 10-stage pipeline, 5 parallel sub-agents'), tech: 'OpenCode CLI · Ralph Loop' },
  { name: 'Lexi', desc: L('12 kategoride deterministik SEO/GEO/AEO denetim motoru', 'A deterministic SEO/GEO/AEO audit engine across 12 categories'), tech: 'Effect · Hono · 554+ kaynak dosya' },
  { name: 'Argus', desc: L('LLM destekli otonom siber güvenlik tarayıcısı. Docker sandbox + skill tabanlı metodoloji', 'An LLM-driven autonomous cybersecurity scanner. Docker sandbox + skill-based methodology'), tech: 'Docker · LLM · XSS/SQLi/SSRF' },
];

// --- Corporate experience (Sodexo + military + e-commerce) -------------------
export const EXPERIENCE = [
  {
    role: L('Resepsiyonist / Personel İşleri ve Depo Sorumlusu', 'Receptionist / HR & Warehouse Coordinator'),
    company: L('SODEXO · Bodrum', 'SODEXO · Bodrum'),
    period: L('Ağu 2022 – Ağu 2025 (3 yıl)', 'Aug 2022 – Aug 2025 (3 years)'),
    facets: [L('İK / İşe Alım', 'HR / Recruitment'), L('İdari İşler', 'Administrative'), L('Lojistik / Depo', 'Logistics / Warehouse')],
    points: [
      L('Personel alım süreçlerinin uçtan uca yönetimi: ilan, aday görüşmeleri, değerlendirme, yerleştirme', 'End-to-end management of recruitment: job posts, candidate interviews, evaluation, placement'),
      L('Kurumsal misafir karşılama, iletişim ve ilişki yönetimi', 'Corporate guest reception, communication and relationship management'),
      L('Kıyafet deposunun tek başına yönetimi: stok takibi, giriş/çıkış kayıtları, envanter kontrolü', 'Sole management of the uniform warehouse: stock tracking, in/out records, inventory control'),
      L('Kurumsal doküman/arşiv yönetimi, günlük operasyon raporlaması', 'Corporate document/archive management, daily operations reporting'),
    ],
  },
  {
    role: L('Çamaşırhane Sorumlusu', 'Laundry Manager'),
    company: L('Türk Silahlı Kuvvetleri · Manisa', 'Turkish Armed Forces · Manisa'),
    period: L('Askerlik Hizmeti (1 yıl)', 'Military service (1 year)'),
    facets: [L('Çamaşırhane', 'Laundry'), L('Hijyen', 'Hygiene'), L('Tekstil Bakım', 'Textile care')],
    points: [
      L('5.000 personelli kışla çamaşırhanesinin tam sorumluluğu', 'Full responsibility for a 5,000-person garrison laundry'),
      L('Günlük yüksek hacimli yıkama, kurutma, ütüleme ve katlama operasyonları', 'Daily high-volume washing, drying, ironing and folding operations'),
      L('Kimyasal madde kullanımı/stok takibi, hijyen ve sanitasyon denetimi', 'Chemical handling/stock tracking, hygiene and sanitation inspection'),
      L('Tekstil (uniforma, çarşaf, havlu) giriş-çıkış kayıtları ve envanter', 'Textile (uniforms, sheets, towels) in-out records and inventory'),
    ],
  },
  {
    role: L('E-Ticaret ve Operasyon Görevlisi', 'E-Commerce & Operations Clerk'),
    company: L('Kitapsihirbazı', 'Kitapsihirbazı'),
    period: L('2019 (Kısa Dönem)', '2019 (short term)'),
    facets: [L('E-Ticaret', 'E-Commerce'), L('Pazaryeri', 'Marketplace')],
    points: [
      L('Trendyol üzerinden sipariş takibi ve kargo süreçleri', 'Order tracking and shipping processes via Trendyol'),
      L('Ürün listeleme, stok takibi, fiyat güncelleme', 'Product listing, stock tracking, price updates'),
      L('Müşteri iletişimi; sipariş ve şikâyet yönetimi', 'Customer communication; order and complaint management'),
    ],
  },
  {
    role: L('Bağımsız Dijital Ürün Geliştirici', 'Independent Digital Product Developer'),
    company: L('Kendi İşim', 'Self-employed'),
    period: L('2024 – Devam Ediyor', '2024 – present'),
    facets: [L('AI Geliştirme', 'AI Development'), L('Açık Kaynak', 'Open Source')],
    points: [
      L('AI araçlarıyla mobil uygulama, web platformu ve açık kaynak araçlar', 'Mobile apps, web platforms and open-source tools built with AI tools'),
      L('Ürün fikrinden canlıya kadar tüm süreç tek başına', 'The entire process — from product idea to production — solo'),
      L('Sunucu (Hetzner), domain/DNS (Cloudflare), deployment (Docker + PM2)', 'Server (Hetzner), domain/DNS (Cloudflare), deployment (Docker + PM2)'),
    ],
  },
];

// --- Skills by domain (used by Scriptorium & NPCs) ---------------------------
//  NOTE: object KEYS stay as plain strings (the Turkish category label). They
//  are also looked up literally in village.js, and using L() objects as keys
//  would collapse them all to "[object Object]". The key is rendered through a
//  KEYMAP below for EN; the values (the actual skills) are bilingual via L().
export const SKILLS = {
  'AI / Geliştirme': [
    L('AI ile uçtan uca ürün geliştirme (Claude Code, Cursor, opencode)', 'End-to-end product development with AI (Claude Code, Cursor, opencode)'),
    L('Sistem mimarisi (frontend/backend/DB/API)', 'System architecture (frontend/backend/DB/API)'),
    L('MCP server geliştirme & Prompt Engineering', 'MCP server development & Prompt Engineering'),
    L('Otomasyon (içerik, fiyat takibi, güvenlik taraması)', 'Automation (content, price tracking, security scanning)'),
    L('Açık kaynak katkısı & topluluk yönetimi', 'Open-source contributions & community management'),
  ],
  'İnsan Kaynakları': [
    L('Personel alım süreçleri (ilan, tarama, mülakat, yerleştirme)', 'Recruitment processes (job posts, screening, interviews, placement)'),
    L('Oryantasyon & işe alıştırma (onboarding)', 'Orientation & onboarding'),
    L('Personel koordinasyonu: görev, vardiya', 'Staff coordination: tasks, shifts'),
    L('Özlük & kayıt-dokümantasyon yönetimi', 'Personnel records & documentation management'),
  ],
  'Lojistik & Depo': [
    L('Stok/envanter takibi ve giriş-çıkış kayıtları', 'Stock/inventory tracking and in-out records'),
    L('Malzeme tedarik planlaması ve dağıtım koordinasyonu', 'Material supply planning and distribution coordination'),
    L('Düzenli envanter sayımı ve raporlama', 'Regular inventory counts and reporting'),
  ],
  'Ön Muhasebe': [
    L('İleri Excel (Pivot, VLOOKUP, mantıksal/matematiksel formüller)', 'Advanced Excel (Pivot, VLOOKUP, logical/mathematical formulas)'),
    L('Fatura/tahsilat, cari ve kasa takibi kavramları', 'Invoice/collection, current-account and cash tracking concepts'),
    L('E-ticaret / pazaryeri operasyonu (Trendyol paneli)', 'E-commerce / marketplace operations (Trendyol panel)'),
  ],
  'İSG & Güvenlik': [
    L('İSG mevzuatı bilgisi (ön lisans mezunu)', 'Knowledge of OHS legislation (associate degree holder)'),
    L('Risk değerlendirmesi & acil durum bilinci', 'Risk assessment & emergency awareness'),
    L('İşyeri hijyeni ve güvenlik kültürü', 'Workplace hygiene and safety culture'),
  ],
  'İletişim & Yönetim': [
    L('Etkili iletişim & çatışma çözümü', 'Effective communication & conflict resolution'),
    L('Paydaş/misafir/kiracı ilişkileri', 'Stakeholder/guest/tenant relations'),
    L('Süreç yönetimi & sistematik raporlama', 'Process management & systematic reporting'),
  ],
};

// English labels for the SKILLS keys above (TR key → EN label). Used by the
// Scriptorium's "Skill Library" table so the category column is bilingual too.
export const SKILL_KEY_EN = {
  'AI / Geliştirme': 'AI / Development',
  'İnsan Kaynakları': 'Human Resources',
  'Lojistik & Depo': 'Logistics & Warehouse',
  'Ön Muhasebe': 'Pre-Accounting',
  'İSG & Güvenlik': 'OHS & Security',
  'İletişim & Yönetim': 'Communication & Management',
};

// --- Education & certificates (Scriptorium) ----------------------------------
export const EDUCATION = {
  school: L('Kafkas Üniversitesi / Sarıkamış MYO', 'Kafkas University / Sarıkamış Vocational School'),
  degree: L('İş Sağlığı ve Güvenliği (Ön Lisans)', 'Occupational Health and Safety (Associate degree)'),
  year: L('Haziran 2019', 'June 2019'),
  courses: [
    L('İSG Mevzuatı', 'OHS Legislation'),
    L('Risk Değerlendirmesi', 'Risk Assessment'),
    L('Acil Durum Planlaması', 'Emergency Planning'),
    L('İşyeri Hijyeni', 'Workplace Hygiene'),
    L('Güvenlik Kültürü', 'Safety Culture'),
  ],
};

export const CERTIFICATES = [
  { name: L('Etkili İletişim Teknikleri', 'Effective Communication Techniques'), org: L('Boğaziçi Enstitüsü', 'Boğaziçi Institute'), year: L('Mayıs 2022', 'May 2022') },
  { name: L('Bilgisayar Yönetimi', 'Computer Management'), org: L('Kars-Akyaka Halk Eğitim', 'Kars-Akyaka Public Education Center'), year: L('Haziran 2018', 'June 2018') },
];

export const REFERENCES = [
  { name: 'Ertuğrul Ravanaoğlu', role: L('Tesis Yöneticisi', 'Facility Manager'), phone: '0542 250 64 50' },
  { name: 'Mehmet Şenol', role: L('Proje Müdürü', 'Project Manager'), phone: '0536 065 30 67' },
];

// Tech platforms Mehmet directs AI on (he does not hand-code these)
//  NOTE: object KEYS stay as plain strings (some TR, some EN as in the original).
//  Using L() as a key collapses them to "[object Object]"; see TECH_KEY_EN for
//  the EN labels. Tech names inside arrays stay as-is (proper nouns).
export const TECH = {
  'Frontend': ['React', 'Next.js', 'Astro', 'Tailwind', 'Three.js', 'Konva'],
  'Backend': ['Node.js', 'Express', 'FastAPI', 'Hono', 'Effect'],
  'Veritabanı': ['PostgreSQL', 'SQLite', 'Supabase'],
  'AI': ['MCP Server', 'Prompt Engineering', 'Gemma', L('LLM ajanları', 'LLM agents')],
  'Mobil': ['Capacitor'],
  'Sunucu': ['Docker', 'Cloudflare', 'Nginx', 'PM2', 'Git', 'GitHub Actions'],
};

// English labels for the TECH keys above.
export const TECH_KEY_EN = {
  'Frontend': 'Frontend',
  'Backend': 'Backend',
  'Veritabanı': 'Database',
  'AI': 'AI',
  'Mobil': 'Mobile',
  'Sunucu': 'Server',
};
