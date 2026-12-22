#!/usr/bin/env node
/* Proje sayfaları üretici: projeler/<ad>/index.html (TR) ve en.html (EN).
   Metinler js/i18n.js'ten okunur, böylece ana sayfadakiyle aynı kalır.
   Kullanım: node tools/projeler.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.dirname(__dirname);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8') + ';this.I18N=I18N;', ctx);
const I18N = ctx.I18N;
const E = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const SITE = 'https://geylanikaragenc.com/';

const UI = {
  tr: { back: 'Projeler', over: 'Ne yapıyor', pts: 'Öne çıkanlar', role: 'Benim payım', tech: 'Teknolojiler', shots: 'Ekranlar', links: 'Bağlantılar',
        more: 'Diğer projeler', cv: 'CV', other: ['English', 'en.html'], src: 'Kaynak kod özel depoda.', home: 'Ana sayfa' },
  en: { back: 'Projects', over: 'What it does', pts: 'Highlights', role: 'My part', tech: 'Tech stack', shots: 'Screens', links: 'Links',
        more: 'Other projects', cv: 'CV', other: ['Türkçe', './'], src: 'Source code is in a private repository.', home: 'Home' }
};

/* Rol metinleri yalnızca CV'deki ve sitedeki bilgilerden. */
const QUATRO_ROLE = {
  tr: ['Stüdyo ortağım Yusuf Muammer "Quax" Yıldız ile fikirden tasarıma, koddan yayına her şeyi ikimiz yapıyoruz.'],
  en: ['My studio partner Yusuf Muammer "Quax" Yıldız and I do everything ourselves, from the idea and design to the code and release.']
};
const P = [
  { slug: 'cyber-simulator', app: 'quatro', k: 'qt', name: 'QuaTro Cyber Simulator', acc: '#56e0cb', pts: 5, shots: 5, tall: true,
    tech: ['JavaScript', 'HTML + CSS', 'Web Audio', 'Blender', 'PWA', 'Android (TWA)', 'GitHub Actions'],
    live: SITE + 'quatro-web/', role: QUATRO_ROLE },
  { slug: 'codlab', app: 'codlab', k: 'cl', name: 'QuaTro Codlab', acc: '#a78bfa', pts: 5, shots: 4, tall: true,
    tech: ['JavaScript', 'SQL', 'Three.js', 'Web Worker', 'Supabase', 'Google OAuth', 'Web Push', 'PWA'],
    live: SITE + 'codlab/',
    role: {
      tr: [QUATRO_ROLE.tr[0],
           "QuaTro Codlab'ı web'de yayına aldık ve Google Play dahili test aşamasına getirdik.",
           "Supabase (PostgreSQL) üzerinde hesaplar, haftalık lig ve bildir/engelle özelliklerini kurduk; SQL migration'ları ve yetkilendirmeyle çalıştım.",
           "Profillerin kaydedilmemesine yol açan veritabanı kısıtı hatasını buldum; geçici çözümle kullanıcıları korudum, düzeltmeyi yerel PostgreSQL 16'da test edip canlıya aldım.",
           'Android paketini GitHub Actions ile ürettik; KVKK metni ve hesap silme akışını hazırladık.'],
      en: [QUATRO_ROLE.en[0],
           'Launched QuaTro Codlab on the web and brought it to internal testing on Google Play.',
           'Built accounts, weekly leagues and report/block features on Supabase (PostgreSQL); worked with SQL migrations and authorization.',
           'Found a database constraint bug that stopped profiles from saving; protected users with a temporary fix, tested the real fix on a local PostgreSQL 16 and shipped it.',
           'Built the Android package with GitHub Actions; prepared the privacy notice (KVKK) and the account deletion flow.']
    } },
  { slug: 'quatro-store', app: 'store', k: 'st', name: 'QuaTro Store', acc: '#f5b638', pts: 4, wide: ['img/st-01.webp', 960, 577],
    tech: ['JavaScript', 'HTML + CSS', 'Supabase', 'PostgreSQL', 'Row Level Security'], live: SITE + 'quatro-store-demo/' },
  { slug: 'tablepay', app: 'tablepay', k: 'tp', name: 'TablePay', acc: '#e08a5f', pts: 4,
    tech: ['Node.js', 'Express', 'iyzico', 'Firebase', 'QR', 'node:test'], demoHome: true },
  { slug: 'restoran-siteleri', app: 'rs', k: 'rs', nameKey: 'rs.title', acc: '#4ade80', pts: 4, rs: [4, 5, 6, 13, 14, 17], noteKey: 'rs.note',
    tech: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'Cloudflare Tunnel'] }
];

const LIVE = { tr: { qt: 'Tarayıcıda oyna', cl: "Web'de dene", st: 'Demoyu aç', tp: 'Ana sayfadaki telefon demosunu dene' },
               en: { qt: 'Play in the browser', cl: 'Try it on the web', st: 'Open the demo', tp: 'Try the phone demo on the home page' } };

function page(p, l) {
  const t = k => I18N[l][k] || I18N.tr[k] || '';
  const u = UI[l];
  const name = p.nameKey ? t(p.nameKey) : p.name;
  const here = 'projeler/' + p.slug + '/' + (l === 'tr' ? '' : 'en.html');
  const list = (arr) => '<ul>' + arr.map(x => '<li>' + E(x) + '</li>').join('') + '</ul>';
  const pts = []; for (let i = 1; i <= p.pts; i++) pts.push(t(p.k + '.p' + i));
  let shots = '';
  if (p.shots) {
    const items = []; for (let i = 1; i <= p.shots; i++) {
      const cap = t(p.k + '.s' + i), src = '../../img/' + p.k + '-0' + i + '.webp';
      items.push('<figure><img src="' + src + '" width="390" height="844" loading="lazy" decoding="async" alt="' + E(cap) + '"><figcaption>' + E(cap) + '</figcaption></figure>');
    }
    shots = '<section class="pc-sec"><h2>' + E(u.shots) + '</h2><div class="pc-shots tall">' + items.join('') + '</div></section>';
  } else if (p.wide) {
    shots = '<section class="pc-sec"><h2>' + E(u.shots) + '</h2><figure class="pc-wide"><img src="../../' + p.wide[0] + '" width="' + p.wide[1] + '" height="' + p.wide[2] + '" loading="lazy" decoding="async" alt="' + E(t(p.k + '.alt')) + '"><figcaption>' + E(t(p.k + '.alt')) + '</figcaption></figure></section>';
  } else if (p.rs) {
    const items = []; for (const i of p.rs) items.push('<figure><img src="../../img/rs-' + String(i).padStart(2, '0') + '.webp" width="360" height="720" loading="lazy" decoding="async" alt="' + E(t('rs.alt')) + '"></figure>');
    shots = '<section class="pc-sec"><h2>' + E(u.shots) + '</h2><div class="pc-shots tall">' + items.join('') + '</div><p class="pc-note">' + E(t(p.noteKey)) + '</p></section>';
  }
  const links = [];
  if (p.live) links.push('<a class="pc-btn" href="' + p.live + '">' + E(LIVE[l][p.k]) + ' ↗</a>');
  if (p.demoHome) links.push('<a class="pc-btn" href="../../#projeler/tablepay">' + E(LIVE[l].tp) + '</a>');
  links.push('<a class="pc-btn ghost" href="../../#projeler/' + p.app + '">' + E(u.home) + '</a>');
  links.push('<a class="pc-btn ghost" href="../../cv/' + (l === 'tr' ? '' : 'en.html') + '">' + E(u.cv) + '</a>');
  const others = P.filter(o => o !== p).map(o => '<li><a href="../' + o.slug + '/' + (l === 'tr' ? '' : 'en.html') + '">' + E(o.nameKey ? t(o.nameKey) : o.name) + '</a></li>').join('');
  const desc = t(p.k + '.desc');
  const ld = { '@context': 'https://schema.org', '@type': 'CreativeWork', name, description: desc, inLanguage: l, url: SITE + here,
               author: { '@type': 'Person', name: 'Geylani Karagenç', url: SITE } };
  const body =
    '<header class="pc-head"><p class="pc-tag">' + E(t(p.k + '.tag')) + '</p><h1>' + E(name) + '</h1>'
    + (p.k === 'rs' ? '' : '<p class="pc-sub">' + E(t(p.k + '.sub')) + '</p>')
    + '<p class="pc-state"><span aria-hidden="true"></span>' + E(t(p.k + '.status')) + '</p></header>'
    + '<section class="pc-sec"><h2>' + E(u.over) + '</h2><p>' + E(desc) + '</p></section>'
    + '<section class="pc-sec"><h2>' + E(u.pts) + '</h2>' + list(pts) + '</section>'
    + (p.role ? '<section class="pc-sec"><h2>' + E(u.role) + '</h2>' + list(p.role[l]) + '</section>' : '')
    + '<section class="pc-sec"><h2>' + E(u.tech) + '</h2><ul class="pc-chips">' + p.tech.map(x => '<li>' + E(x) + '</li>').join('') + '</ul></section>'
    + shots
    + '<section class="pc-sec"><h2>' + E(u.links) + '</h2><p class="pc-links">' + links.join('') + '</p></section>'
    + '<nav class="pc-sec pc-more" aria-label="' + E(u.more) + '"><h2>' + E(u.more) + '</h2><ul>' + others + '</ul></nav>';
  return '<!doctype html>\n<html lang="' + l + '">\n<head>\n<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '<meta http-equiv="Content-Security-Policy" content="' + CSP + '">\n'
    + '<meta name="referrer" content="strict-origin-when-cross-origin">\n'
    + '<title>' + E(name) + ' · Geylani Karagenç</title>\n'
    + '<meta name="description" content="' + E(desc) + '">\n'
    + '<meta name="theme-color" content="#061215">\n'
    + '<link rel="icon" href="../../favicon.svg" type="image/svg+xml">\n'
    + '<link rel="canonical" href="' + SITE + here + '">\n'
    + '<link rel="alternate" hreflang="tr" href="' + SITE + 'projeler/' + p.slug + '/">\n'
    + '<link rel="alternate" hreflang="en" href="' + SITE + 'projeler/' + p.slug + '/en.html">\n'
    + '<meta property="og:type" content="article">\n<meta property="og:title" content="' + E(name) + '">\n'
    + '<meta property="og:description" content="' + E(desc) + '">\n<meta property="og:url" content="' + SITE + here + '">\n'
    + '<meta property="og:image" content="' + SITE + 'img/og.png">\n'
    + '<link rel="stylesheet" href="../../css/fonts.css">\n<link rel="stylesheet" href="../../css/proje.css?v=1">\n'
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n'
    + '</head>\n<body class="pc-' + p.k + '">\n'
    + '<nav class="pc-bar" aria-label="' + E(u.back) + '"><a href="../../#projeler">← ' + E(u.back) + '</a>'
    + '<a href="' + u.other[1] + '" hreflang="' + (l === 'tr' ? 'en' : 'tr') + '">' + u.other[0] + '</a></nav>\n'
    + '<main class="pc">' + body + '</main>\n'
    + '<footer class="pc-foot"><a href="../../">geylanikaragenc.com</a></footer>\n</body>\n</html>\n';
}

for (const p of P) {
  const dir = path.join(ROOT, 'projeler', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(p, 'tr'));
  fs.writeFileSync(path.join(dir, 'en.html'), page(p, 'en'));
  console.log('yazıldı', p.slug);
}
module.exports = { P };
