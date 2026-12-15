/* Blog verisi için saf yardımcılar (ağ yok, DOM yok). Tarayıcıda window.BlogStore, Node'da module.exports. */
var BlogStore = (function () {
  function b64EncodeUtf8(str) {
    var bytes = new TextEncoder().encode(String(str));
    var bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64DecodeUtf8(b64) {
    var bin = atob(String(b64).replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function makePost(o) {
    var text = String((o && o.text) || '').trim();
    if (!text) throw new Error('empty post');
    var now = (o && o.now) || new Date();
    var rand = Math.random().toString(36).slice(2, 6);
    return {
      id: now.getTime().toString(36) + '-' + rand,
      date: now.toISOString(),
      text: text,
      kind: o.kind === 'note' ? 'note' : 'post',
      announce: !!o.announce
    };
  }

  function addPost(list, post) { return [post].concat(list || []); }
  function removePost(list, id) { return (list || []).filter(function (p) { return p && p.id !== id; }); }

  function normalizePosts(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (p) {
      return p && typeof p === 'object' && typeof p.id === 'string' && typeof p.text === 'string' &&
        typeof p.date === 'string' && !isNaN(Date.parse(p.date));
    }).map(function (p) {
      return { id: p.id, date: p.date, text: p.text, kind: p.kind === 'note' ? 'note' : 'post', announce: !!p.announce };
    }).sort(function (a, b) { return Date.parse(b.date) - Date.parse(a.date); });
  }

  function firstLine(text, max) {
    max = max || 90;
    var line = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean)[0] || '';
    line = line.replace(/^#{1,6}\s+/, '').replace(/^[-*]\s+/, '').replace(/\*\*|__|`|\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
    return line.length > max ? line.slice(0, max - 1).trimEnd() + '…' : line;
  }

  function tickerItems(posts, newPostLabel, fallback) {
    var items = (posts || []).slice(0, 10).map(function (p) {
      if (p.kind === 'note' || p.announce) return { id: p.kind === 'note' ? null : p.id, text: firstLine(p.text, 120) };
      return { id: p.id, text: newPostLabel + ': ' + firstLine(p.text, 80) };
    });
    if (!items.length) items = (fallback || []).map(function (t) { return { id: null, text: t }; });
    return items;
  }

  function formatStamp(iso, lang) {
    try {
      return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'tr-TR', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'
      }).format(new Date(iso));
    } catch (e) { return iso; }
  }

  /* Yazıdaki #etiketleri sırasıyla, tekrarsız ve küçük harfle döndürür. "# Başlık" (boşluklu) etiket sayılmaz. */
  var TAG_RE = /(^|[\s(])#([0-9A-Za-zÇĞİÖŞÜçğıöşü_-]{2,30})/g;
  function tags(text) {
    var out = [], m, s = String(text || '').replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ');
    TAG_RE.lastIndex = 0;
    while ((m = TAG_RE.exec(s))) {
      var tg = m[2].toLocaleLowerCase('tr-TR');
      if (/^[0-9]+$/.test(tg)) continue;
      if (out.indexOf(tg) < 0) out.push(tg);
    }
    return out;
  }
  function fold(s) { return String(s || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'); }
  /* Arama: her kelime yazıda geçmeli (büyük/küçük harf ve Türkçe işaretler önemsiz). */
  function matches(post, query, tag) {
    if (tag && tags(post.text).indexOf(tag) < 0) return false;
    var words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    var hay = fold(post.text);
    return words.every(function (w) { return hay.indexOf(w) >= 0; });
  }

  return {
    tags: tags, matches: matches,
    b64EncodeUtf8: b64EncodeUtf8, b64DecodeUtf8: b64DecodeUtf8, makePost: makePost, addPost: addPost,
    removePost: removePost, normalizePosts: normalizePosts, firstLine: firstLine, tickerItems: tickerItems, formatStamp: formatStamp
  };
})();
if (typeof module !== 'undefined') module.exports = BlogStore;
