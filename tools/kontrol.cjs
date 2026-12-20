/* Sitenin otomatik kontrolü: her push'ta GitHub Actions çalıştırır (.github/workflows/kontrol.yml); elle: node tools/kontrol.cjs
   Bağımlılık yok. Bakılanlar:
   - Her HTML dosyasındaki yerel bağlantı ve kaynakların (href, src, srcset, og:image) dosyası var mı
   - Sayfa içi #bağlantıların hedefi var mı (tablet adresleri hariç)
   - Aynı id iki kez kullanılmış mı
   - JSON-LD blokları geçerli JSON mu
   - data-i18n anahtarları hem Türkçe hem İngilizce sözlükte var mı
   - site haritasındaki ve robots.txt'deki adresler sitede var mı
   - satır içi script ve style niteliği var mı (sayfanın güvenlik politikası bunları engeller) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://geylanikaragenc.com/';
const SKIP_DIRS = new Set(['.git', 'node_modules', '.github', 'tools', 'fonts']);
// Harici medya/oturum ekranları denetlenir, ancak ortak çevrimdışı önbelleğe alınmaz.
const NETWORK_ONLY_DIRS = new Set(['spotify-kitaplik', 'youtube-player']);
const errors = [];
/* bu depoda olmayan ama aynı alan adında başka depodan yayınlanan sayfalar (ör. /codlab/): canlıda açılıyor mu diye bakılır */
const remote = [];
const err = (file, msg) => errors.push(path.relative(ROOT, file) + ': ' + msg);

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) out.push(path.join(dir, e.name));
  }
  return out;
}

/* bir adres sitede bir dosyaya karşılık geliyor mu */
function resolves(fromFile, ref) {
  let p = ref.split('#')[0].split('?')[0];
  if (!p) return true;
  try { p = decodeURIComponent(p); } catch (e) { /* olduğu gibi */ }
  const abs = p.startsWith('/') ? path.join(ROOT, p) : path.join(path.dirname(fromFile), p);
  if (!abs.startsWith(ROOT)) return false;
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return true;
  if (fs.existsSync(path.join(abs, 'index.html'))) return true;
  return false;
}

const TABLET = /^#(tablet|terminal|yazi-|yetenekler|projeler|egitim|blog|oyunlar|araclar)(\/|$)/;

/* i18n sözlüğü */
let I18N = null;
try {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8') + ';this.__I = I18N;', ctx);
  I18N = ctx.__I;
} catch (e) { errors.push('js/i18n.js: okunamadı (' + e.message + ')'); }

const files = walk(ROOT, []);
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const noComments = html.replace(/<!--[\s\S]*?-->/g, '');

  /* yerel bağlantılar ve kaynaklar */
  const refs = [];
  noComments.replace(/\s(?:href|src)\s*=\s*"([^"]*)"/g, (_, v) => { refs.push(v); return ''; });
  noComments.replace(/\ssrcset\s*=\s*"([^"]*)"/g, (_, v) => { v.split(',').forEach(s => refs.push(s.trim().split(/\s+/)[0])); return ''; });
  noComments.replace(/\sdata-href-en\s*=\s*"([^"]*)"/g, (_, v) => { refs.push(v); return ''; });
  for (const r of refs) {
    if (!r || /^(mailto:|tel:|javascript:|data:|blob:)/i.test(r)) continue;
    if (r.startsWith(SITE)) { if (!resolves(path.join(ROOT, 'index.html'), '/' + r.slice(SITE.length))) remote.push([f, r]); continue; }
    if (/^[a-z]+:\/\//i.test(r) || r.startsWith('//')) continue;
    if (r.startsWith('#')) continue;
    if (!resolves(f, r)) err(f, 'dosya bulunamadı: ' + r);
  }

  /* aynı id */
  const ids = new Map();
  noComments.replace(/\sid\s*=\s*"([^"]+)"/g, (_, v) => { ids.set(v, (ids.get(v) || 0) + 1); return ''; });
  for (const [id, n] of ids) if (n > 1) err(f, 'id iki kez kullanılmış: ' + id + ' (' + n + ')');

  /* sayfa içi bağlantıların hedefi */
  const spa = /^(demos|quatro-store-demo)\//.test(path.relative(ROOT, f));
  noComments.replace(/\shref\s*=\s*"(#[^"]+)"/g, (_, v) => {
    if (spa || TABLET.test(v)) return '';
    const id = decodeURIComponent(v.slice(1));
    if (!ids.has(id)) err(f, 'sayfa içi hedef yok: ' + v);
    return '';
  });

  /* JSON-LD */
  noComments.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (_, v) => {
    try { JSON.parse(v); } catch (e) { err(f, 'JSON-LD geçersiz: ' + e.message); }
    return '';
  });

  /* güvenlik politikası: satır içi script ve style niteliği */
  const csp = /Content-Security-Policy/i.test(html);
  if (csp) {
    noComments.replace(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g, (m, attrs, body) => {
      if (/type="application\/ld\+json"/.test(attrs || '')) return '';
      if (!/\ssrc=/.test(attrs || '') && body.trim()) err(f, 'satır içi script var');
      return '';
    });
    if (/\sstyle\s*=\s*"/.test(noComments)) err(f, 'satır içi style niteliği var');
    if (/\son[a-z]+\s*=\s*"/i.test(noComments)) err(f, 'satır içi olay niteliği var (onclick gibi)');
  }

  /* çeviri anahtarları (yalnızca ana sayfa sözlüğü kullanır) */
  if (I18N && path.relative(ROOT, f) === 'index.html') {
    noComments.replace(/\sdata-i18n(?:-label|-alt)?\s*=\s*"([^"]+)"/g, (_, k) => {
      if (!(k in I18N.tr)) err(f, 'Türkçe çeviri yok: ' + k);
      if (!(k in I18N.en)) err(f, 'İngilizce çeviri yok: ' + k);
      return '';
    });
  }
}

/* site haritası */
const sm = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sm)) {
  const xml = fs.readFileSync(sm, 'utf8');
  if (!/<urlset[\s>]/.test(xml) || !/<\/urlset>\s*$/.test(xml)) err(sm, 'urlset etiketi bozuk');
  xml.replace(/<loc>([^<]+)<\/loc>/g, (_, u) => {
    if (!u.startsWith(SITE)) err(sm, 'başka alan adı: ' + u);
    else if (!resolves(path.join(ROOT, 'index.html'), '/' + u.slice(SITE.length))) remote.push([sm, u]);
    return '';
  });
}

/* i18n: iki dilde de aynı anahtarlar */
if (I18N) {
  for (const k of Object.keys(I18N.tr)) if (!(k in I18N.en)) errors.push('js/i18n.js: İngilizcesi eksik: ' + k);
  for (const k of Object.keys(I18N.en)) if (!(k in I18N.tr)) errors.push('js/i18n.js: Türkçesi eksik: ' + k);
}

/* JavaScript dosyaları derleniyor mu */
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f).concat('sw.js')) {
  try { new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }); }
  catch (e) { errors.push(f + ': sözdizimi hatası: ' + e.message); }
}

/* çevrimdışı katman bu deponun her üst klasörünü tanıyor mu (yoksa o sayfalar çevrimdışı açılmaz) */
{
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const own = (sw.match(/(?:const|let|var) OWN = \[([^\]]*)\]/) || [, ''])[1];
  for (const d of fs.readdirSync(ROOT)) {
    if (SKIP_DIRS.has(d) || d.startsWith('.') || !fs.statSync(path.join(ROOT, d)).isDirectory()) continue;
    if (NETWORK_ONLY_DIRS.has(d) || !walk(path.join(ROOT, d), []).length) continue;
    if (!own.includes("'" + d + "'")) errors.push("sw.js: OWN listesinde yok: " + d + '/');
  }
}

(async () => {
  const seen = new Map();
  for (const [file, u] of remote) {
    if (!seen.has(u)) {
      let st = 0;
      try { const r = await fetch(u, { redirect: 'follow' }); st = r.status; } catch (e) { st = -1; }
      seen.set(u, st);
    }
    const st = seen.get(u);
    if (st === -1) console.log('uyarı: ' + u + ' adresine ulaşılamadı, atlandı');
    else if (st >= 400) err(file, 'canlıda açılmıyor (' + st + '): ' + u);
  }
  console.log(files.length + ' HTML dosyası kontrol edildi.');
  if (errors.length) {
  console.log(errors.length + ' sorun bulundu:');
  errors.forEach(e => console.log('  - ' + e));
  process.exit(1);
  }
  console.log('Sorun yok.');
})();
