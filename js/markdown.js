/* Blog yazıları için küçük ve güvenli bir markdown çevirici.
   Desteklenenler: # ## ### başlıklar, paragraflar, "- " listeler, **kalın**, *italik*,
   `kod`, ``` kod blokları ```, [metin](https://adres) bağlantıları. Ham HTML kaçışlanır. */
function renderMarkdown(src) {
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function inline(s) {
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = esc(s);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, text, url) {
      var u = url.replace(/&amp;/g, '&');
      if (!/^(https?:\/\/|mailto:|#)/i.test(u)) return text;
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + text + '</a>';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    s = s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return '<code>' + esc(codes[+i]) + '</code>'; });
    return s;
  }

  var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  var out = [], para = [], list = null, i = 0;

  function flushPara() { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } }
  function flushList() { if (list) { out.push('<ul>' + list.map(function (li) { return '<li>' + inline(li) + '</li>'; }).join('') + '</ul>'); list = null; } }

  while (i < lines.length) {
    var line = lines[i];
    if (/^```/.test(line)) {
      flushPara(); flushList();
      var code = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
      out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
      i++;
      continue;
    }
    var h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      flushPara(); flushList();
      var level = Math.max(2, h[1].length); // # ve ## → h2, ### → h3 (h1 yazı başlığına ayrılmış)
      out.push('<h' + level + '>' + inline(h[2]) + '</h' + level + '>');
    } else if (/^\s*-\s+/.test(line)) {
      flushPara();
      (list = list || []).push(line.replace(/^\s*-\s+/, ''));
    } else if (/^\s*$/.test(line)) {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(line.trim());
    }
    i++;
  }
  flushPara(); flushList();
  return out.join('\n');
}
if (typeof module !== 'undefined') module.exports = renderMarkdown;
