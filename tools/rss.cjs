/* Blog yazılarından feed.xml (RSS 2.0) üretir.
   Yazılar, sitenin blog akışının kullandığı Supabase tablosundan (js/blog-public-feed.js içindeki
   adres ve herkese açık okuma anahtarı) okunur; böylece akış ile RSS hep aynı kaynağı izler.
   GitHub Actions saatte bir çalıştırır (.github/workflows/rss.yml); elle: node tools/rss.cjs */
const fs = require('fs');
const path = require('path');
const BlogStore = require('../js/blogstore.js');
const renderMarkdown = require('../js/markdown.js');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://geylanikaragenc.com/';
const src = fs.readFileSync(path.join(ROOT, 'js/blog-public-feed.js'), 'utf8');
const ENDPOINT = /new URL\('(https:\/\/[^']+\/rest\/v1\/[A-Za-z_]+)'\)/.exec(src)[1];
const KEY = /publishableKey = '(sb_publishable_[\w-]+)'/.exec(src)[1];

const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cdata = s => '<![CDATA[' + String(s).replace(/]]>/g, ']]]]><![CDATA[>') + ']]>';

function build(posts) {
  const items = posts.filter(p => p.kind !== 'note').slice(0, 50);
  const last = items.length ? new Date(items[0].date).toUTCString() : new Date('2026-12-15T00:00:00Z').toUTCString();
  const body = items.map(p => {
    const link = SITE + '#yazi-' + encodeURIComponent(p.id);
    const title = BlogStore.firstLine(p.text, 90) || BlogStore.formatStamp(p.date, 'tr');
    return '    <item>\n' +
      '      <title>' + x(title) + '</title>\n' +
      '      <link>' + x(link) + '</link>\n' +
      '      <guid isPermaLink="false">' + x(p.id) + '</guid>\n' +
      '      <pubDate>' + new Date(p.date).toUTCString() + '</pubDate>\n' +
      BlogStore.tags(p.text).map(tg => '      <category>' + x(tg) + '</category>\n').join('') +
      '      <description>' + cdata(renderMarkdown(p.text)) + '</description>\n' +
      '    </item>\n';
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
    '  <channel>\n' +
    '    <title>Geylani Karagenç · Blog</title>\n' +
    '    <link>' + SITE + '</link>\n' +
    '    <atom:link href="' + SITE + 'feed.xml" rel="self" type="application/rss+xml"/>\n' +
    '    <description>Siber güvenlik, Linux ve web geliştirme üzerine öğrendiklerim ve notlarım.</description>\n' +
    '    <language>tr</language>\n' +
    '    <lastBuildDate>' + last + '</lastBuildDate>\n' +
    body +
    '  </channel>\n' +
    '</rss>\n';
}

async function main() {
  const r = await fetch(ENDPOINT + '?select=id,date,text,kind,announce&order=date.desc,id.asc&limit=100',
    { headers: { apikey: KEY }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('Yazılar okunamadı: HTTP ' + r.status);
  const posts = BlogStore.normalizePosts(await r.json());
  fs.writeFileSync(path.join(ROOT, 'feed.xml'), build(posts));
  console.log('feed.xml yazıldı: ' + posts.filter(p => p.kind !== 'note').length + ' yazı');
}

if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { build };
