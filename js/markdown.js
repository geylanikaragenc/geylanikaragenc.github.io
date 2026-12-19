/* Blog yazıları için küçük ve güvenli bir markdown çevirici.
   Desteklenenler: # ## ### başlıklar, paragraflar, "- " listeler, **kalın**, *italik*,
   `kod`, ``` kod blokları ```, [metin](https://adres) bağlantıları. Ham HTML kaçışlanır.
   Kod bloğunda dil yazılırsa (```js, ```python, ```bash, ```sql, ```c, ```css, ```html) renkli
   vurgulanır: kod önce parçalara ayrılır, her parça ayrı ayrı kaçışlanır. */
function renderMarkdown(src) {
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var LANG = { js: 'js', javascript: 'js', ts: 'js', typescript: 'js', json: 'js', py: 'py', python: 'py',
    sh: 'sh', bash: 'sh', shell: 'sh', console: 'sh', zsh: 'sh', sql: 'sql', postgres: 'sql', c: 'c', cpp: 'c',
    'c++': 'c', java: 'c', cs: 'c', php: 'c', go: 'c', css: 'css', html: 'html', xml: 'html' };
  var KW = {
    js: 'async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield',
    py: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield print self',
    sh: 'if then else elif fi for in do done while until case esac function return export local echo sudo cd ls cat grep chmod chown curl apt pip npm git nmap',
    sql: 'select from where insert into values update set delete create table alter drop index join left right inner outer on as and or not null is in like order by group having limit offset primary key references default returning begin commit rollback grant revoke policy enable row level security using with check function returns language',
    c: 'auto break case char const continue default do double else enum extern float for goto if int long return short signed sizeof static struct switch typedef union unsigned void volatile while include define bool true false null class public private protected new this import package func var',
    css: 'important media root', html: ''
  };
  var CMT = { js: ['//', '/*'], c: ['//', '/*'], css: ['/*'], py: ['#'], sh: ['#'], sql: ['--', '/*'], html: ['<!--'] };
  var END = { '/*': '*/', '<!--': '-->' };
  function highlight(code, lang) {
    var kw = {}, out = '', i = 0, n = code.length, ci = lang === 'sql';
    KW[lang].split(' ').forEach(function (w) { if (w) kw[ci ? w.toLowerCase() : w] = 1; });
    var cm = CMT[lang] || [], q = lang === 'js' || lang === 'sh' ? '"\'`' : '"\'';
    function tok(cls, s) { out += '<span class="tk-' + cls + '">' + esc(s) + '</span>'; }
    while (i < n) {
      var c = code[i], j, k, hit = null;
      for (k = 0; k < cm.length; k++) if (code.substr(i, cm[k].length) === cm[k]) { hit = cm[k]; break; }
      if (hit && !(hit === '#' && lang === 'sh' && i > 0 && /\S/.test(code[i - 1]))) {
        if (END[hit]) { j = code.indexOf(END[hit], i + hit.length); j = j < 0 ? n : j + END[hit].length; }
        else { j = code.indexOf('\n', i); if (j < 0) j = n; }
        tok('c', code.slice(i, j)); i = j; continue;
      }
      if (q.indexOf(c) >= 0) {
        j = i + 1;
        while (j < n && code[j] !== c && (c === '`' || code[j] !== '\n')) j += code[j] === '\\' ? 2 : 1;
        j = Math.min(n, j + 1);
        tok('s', code.slice(i, j)); i = j; continue;
      }
      var m = /^\d[\w.]*/.exec(code.slice(i, i + 40));
      if (m && !/[\w$]/.test(code[i - 1] || '')) { tok('n', m[0]); i += m[0].length; continue; }
      m = /^[A-Za-z_$][\w$-]*/.exec(code.slice(i, i + 80));
      if (m) {
        var w = m[0].replace(/-+$/, '');
        if (lang !== 'css' && lang !== 'html') w = w.replace(/-.*$/, '');
        if (kw[ci ? w.toLowerCase() : w]) tok('k', w); else out += esc(w);
        i += w.length; continue;
      }
      if (lang === 'html' && c === '<') {
        m = /^<\/?[A-Za-z][\w-]*/.exec(code.slice(i, i + 40));
        if (m) { tok('k', m[0]); i += m[0].length; continue; }
      }
      out += esc(c); i++;
    }
    return out;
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
      var code = [], lg = LANG[line.slice(3).trim().toLowerCase()] || '';
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
      out.push(lg ? '<pre class="hl" data-lang="' + lg + '"><code>' + highlight(code.join('\n'), lg) + '</code></pre>' : '<pre><code>' + esc(code.join('\n')) + '</code></pre>');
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
