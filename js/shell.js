/* Araçlar klasörü: herkese açık terminal (mini CTF ile) ve tek ekranlık hızlı bakış.
   Bayraklar burada düz yazı olarak durmaz; yalnızca SHA-256 özetleri karşılaştırılır. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = () => (document.documentElement.lang === 'en' ? 'en' : 'tr');
  let T = k => k;

  /* ---------- bayraklar ---------- */
  const FLAGS = [
    { h: '6171581075fe7ab20af7c1367a7fbeaeeb82e4f5c653e338adb795f43ae9e8ae', hint: { tr: 'Sayfanın kaynak koduna bak.', en: 'Look at the page source.' } },
    { h: 'e043b9f7076c5bd07dc452f87a5abe613ba24644de0cdb1ec610c8f7eb3ab6e9', hint: { tr: 'Geliştirici konsolu açık mı?', en: 'Is the developer console open?' } },
    { h: 'cc2a8a86bb0d551f1ea7e2342df5191c02d77c3c4cf332a160c022edbeebcd3e', hint: { tr: 'Arama motorlarına ne söylüyorum?', en: 'What do I tell search engines?' } },
    { h: '1cc7873f305f0717846a06f74522a4b632e5c6d64c72048d9211f9d6939d0162', hint: { tr: 'Açık bulursan nereye yazarsın? (RFC 9116)', en: 'Where would you report a bug? (RFC 9116)' } },
    { h: '3c8623fbfdc901f17b17c130742c59c01227157ad5d3c49485c72ccb8774497e', hint: { tr: 'Gizli dosyalar da listelenebilir.', en: 'Hidden files can be listed too.' } },
    { h: '5d275455fda71dc0ee39eacd2540c976691f178414817c488a1075680c7fd4f5', hint: { tr: 'Önce tara, sonra bağlan.', en: 'Scan first, then connect.' } }
  ];
  const KEY = 'gk.flags';
  const found = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const saveFound = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* gizli sekme */ } };
  function sha256(s) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('no-crypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''));
  }
  const rot13 = s => s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); });
  const NC = 'TX{cbeg_gnenznfv_vfr_lnene}';
  const HIDDEN = 'R0t7YmFzZTY0X3NpZnJlX2RlZ2lsZGlyfQ==';

  /* konsoldaki bayrak */
  try {
    console.log('%cgk_', 'font:700 28px monospace;color:#56e0cb');
    console.log('Merak ettin, güzel. / Curious, nice. ' + atob('R0t7a29uc29sX2FjaWtfZ296X2FjaWt9'));
  } catch (e) { /* konsol yok */ }

  /* ---------- dosyalar ---------- */
  const D = {
    tr: {
      files: { 'hakkimda.txt': 'about', 'yetenekler.txt': 'skills', 'projeler.txt': 'projects', 'iletisim.txt': 'contact', 'bayraklar.txt': 'flagsinfo' },
      places: { yetenekler: 'yetenekler', projeler: 'projeler', egitim: 'egitim', blog: 'blog', oyunlar: 'oyunlar', ozet: 'araclar/ozet', gunluk: 'araclar/gunluk', basarimlar: 'araclar/basarim', ayarlar: 'araclar/ayarlar', iletisim: 'iletisim', tablet: 'tablet' }
    },
    en: {
      files: { 'about.txt': 'about', 'skills.txt': 'skills', 'projects.txt': 'projects', 'contact.txt': 'contact', 'flags.txt': 'flagsinfo' },
      places: { skills: 'yetenekler', projects: 'projeler', education: 'egitim', blog: 'blog', games: 'oyunlar', summary: 'araclar/ozet', daily: 'araclar/gunluk', achievements: 'araclar/basarim', settings: 'araclar/ayarlar', contact: 'iletisim', tablet: 'tablet' }
    }
  };
  const PROJECTS = [
    { n: 'QuaTro Cyber Simulator', k: 'qt.tag', u: 'https://geylanikaragenc.com/quatro-web/' },
    { n: 'QuaTro Codlab', k: 'cl.tag', u: 'https://geylanikaragenc.com/codlab/' },
    { n: 'QuaTro Store', k: 'st.tag', u: 'https://geylanikaragenc.com/quatro-store-demo/' },
    { n: 'TablePay', k: 'tp.tag', u: '' },
    { n: 'QuaTro Studios', k: '', u: 'https://quatrostudios.com/' }
  ];
  const EMAIL = 'geylani.karagenc34@gmail.com';
  const SCHOOL = 'geylanikaragenc@stu.aydin.edu.tr';
  function skillLines(onlyUsed) {
    const S = window.SKILLS || [], l = L();
    return S.map(g => ({ cat: T('cat.' + g.cat), items: g.items.filter(i => !onlyUsed || i.s === 'used').map(i => i.n[l] || i.n.tr) }));
  }
  function fileText(id) {
    const l = L();
    if (id === 'about') return [T('hero.kicker'), '', T('hero.lead')].join('\n');
    if (id === 'skills') return skillLines(false).map(g => '# ' + g.cat + '\n' + g.items.map(x => '  - ' + x).join('\n')).join('\n');
    if (id === 'projects') return PROJECTS.map(p => '- ' + p.n + (p.k ? ' (' + T(p.k) + ')' : '') + (p.u ? '\n  ' + p.u : '')).join('\n');
    if (id === 'contact') return [T('contact.lead'), '', 'E-posta / Email: ' + EMAIL, T('contact.school') + ': ' + SCHOOL, 'LinkedIn: https://www.linkedin.com/in/geylanikaragenc/', 'GitHub: https://github.com/geylanikaragenc', 'Instagram: @emre.maestro34'].join('\n');
    if (id === 'flagsinfo') return T('sh.flagsinfo');
    return '';
  }

  /* ---------- terminal ---------- */
  let box = null, out = null, inp = null, hist = [], hi = 0;
  const prompt = () => 'ziyaretci@gk:~$';
  function print(text, cls) {
    const p = document.createElement('pre');
    p.className = 'sh-line' + (cls ? ' ' + cls : '');
    p.textContent = text;
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
  }
  function go(hash) { location.hash = hash; }
  const CMDS = ['help', 'yardim', 'whoami', 'ls', 'cat', 'open', 'ac', 'skills', 'projects', 'contact', 'lang', 'theme', 'tema', 'wallpaper', 'duvar', 'clear', 'date', 'echo', 'history', 'base64', 'rot13', 'nmap', 'nc', 'flag', 'bayrak', 'flags', 'bayraklar', 'sudo', 'exit'];

  function run(line) {
    const raw = line.trim();
    print(prompt() + ' ' + raw, 'sh-cmd');
    if (!raw) return;
    hist.push(raw); hi = hist.length;
    const parts = raw.split(/\s+/), cmd = parts[0].toLowerCase(), args = parts.slice(1), arg = args.join(' ');
    const l = L(), files = D[l].files;
    switch (cmd) {
      case 'help': case 'yardim': case 'yardım': print(T('sh.help')); break;
      case 'whoami': print('Geylani Karagenç\n' + T('hero.kicker') + '\n' + T('top.status')); break;
      case 'ls': {
        const names = Object.keys(files);
        if (args.indexOf('-a') >= 0 || args.indexOf('-la') >= 0 || args.indexOf('-al') >= 0) names.unshift('.', '..', '.gizli');
        print(names.join('   '));
        break;
      }
      case 'cat': {
        if (!arg) { print(T('sh.catUsage'), 'sh-err'); break; }
        if (arg === '.gizli') { print(HIDDEN + '\n' + T('sh.hiddenHint')); break; }
        const id = files[arg] || D.tr.files[arg] || D.en.files[arg];
        if (!id) { print('cat: ' + arg + ': ' + T('sh.noFile'), 'sh-err'); break; }
        print(fileText(id));
        break;
      }
      case 'skills': print(fileText('skills')); break;
      case 'projects': print(fileText('projects')); break;
      case 'contact': print(fileText('contact')); break;
      case 'open': case 'ac': case 'aç': {
        const map = D[l].places, k = (args[0] || '').toLowerCase();
        const dest = map[k] || D.tr.places[k] || D.en.places[k];
        if (!dest) { print(T('sh.openUsage') + ' ' + Object.keys(map).join(', '), 'sh-err'); break; }
        print(T('sh.opening') + ' ' + k);
        setTimeout(() => go(dest), 250);
        break;
      }
      case 'lang': {
        const want = (args[0] || '').toLowerCase();
        if (want !== 'tr' && want !== 'en') { print('lang tr | lang en', 'sh-err'); break; }
        if (want !== l) { const b = $('#lang-btn'); if (b) b.click(); }
        print(want === 'tr' ? 'Dil: Türkçe' : 'Language: English');
        break;
      }
      case 'theme': case 'tema': {
        const m = { dark: 'dark', koyu: 'dark', light: 'light', acik: 'light', 'açık': 'light', auto: 'auto', otomatik: 'auto' }[arg.toLowerCase()];
        if (!window.Settings) print(T('sh.themeNo'), 'sh-err');
        else if (!m) print(T('sh.themeUse') + ' (' + T('sh.themeNow') + ': ' + Settings.mode() + ')');
        else { Settings.setMode(m); print(T('sh.themeOk') + ': ' + m); }
        break;
      }
      case 'wallpaper': case 'duvar': {
        const w = { aurora: 'aurora', gece: 'gece', night: 'gece', gunbatimi: 'gunbatimi', 'günbatımı': 'gunbatimi', sunset: 'gunbatimi', orman: 'orman', forest: 'orman', sade: 'sade', plain: 'sade' }[arg.toLowerCase()];
        if (!window.Settings || !Settings.setWall) print(T('sh.themeNo'), 'sh-err');
        else if (!w) print(T('sh.wallUse') + ' (' + T('sh.themeNow') + ': ' + Settings.wall() + ')');
        else { Settings.setWall(w); print(T('sh.wallOk') + ': ' + w); }
        break;
      }
      case 'clear': out.innerHTML = ''; break;
      case 'date': print(new Date().toLocaleString(l === 'tr' ? 'tr-TR' : 'en-GB')); break;
      case 'echo': print(arg); break;
      case 'history': print(hist.map((h, i) => String(i + 1).padStart(3, ' ') + '  ' + h).join('\n')); break;
      case 'base64': {
        const dec = args[0] === '-d', s = (dec ? args.slice(1) : args).join(' ');
        if (!s) { print('base64 <metin> | base64 -d <metin>', 'sh-err'); break; }
        try { print(dec ? decodeURIComponent(escape(atob(s))) : btoa(unescape(encodeURIComponent(s)))); } catch (e) { print('base64: ' + T('sh.badInput'), 'sh-err'); }
        break;
      }
      case 'rot13': if (!arg) print('rot13 <metin>', 'sh-err'); else print(rot13(arg)); break;
      case 'nmap':
        print('Starting Nmap ( https://nmap.org )\nNmap scan report for ' + (args[args.length - 1] || 'geylanikaragenc.com') + '\nPORT     STATE  SERVICE\n22/tcp   closed ssh\n80/tcp   open   http\n443/tcp  open   https\n8080/tcp open   ' + (l === 'tr' ? 'gizli-servis' : 'hidden-service') + '\n\nNmap done: 1 IP address (1 host up)');
        break;
      case 'nc': case 'netcat':
        if (args.indexOf('8080') < 0) { print('nc: ' + T('sh.ncRefused'), 'sh-err'); break; }
        print(T('sh.ncBanner') + '\n' + NC);
        break;
      case 'flag': case 'bayrak': {
        if (!arg) { print(T('sh.flagUsage'), 'sh-err'); break; }
        sha256(arg).then(h => {
          const i = FLAGS.findIndex(f => f.h === h);
          if (i < 0) { print(T('sh.flagBad'), 'sh-err'); return; }
          const f = found();
          if (f.indexOf(h) >= 0) { print(T('sh.flagDup')); return; }
          f.push(h); saveFound(f);
          print('[ OK ] ' + T('sh.flagOk') + ' ' + f.length + '/' + FLAGS.length, 'sh-ok');
          if (f.length === FLAGS.length) print(T('sh.flagAll'), 'sh-ok');
          if (window.Achv) { Achv.unlock('first_flag'); if (f.length === FLAGS.length) Achv.unlock('all_flags'); }
        }).catch(() => print(T('sh.noCrypto'), 'sh-err'));
        break;
      }
      case 'flags': case 'bayraklar': {
        const f = found();
        print(FLAGS.map((x, i) => (f.indexOf(x.h) >= 0 ? '[x] ' : '[ ] ') + (i + 1) + '. ' + x.hint[l]).join('\n') + '\n\n' + f.length + '/' + FLAGS.length);
        break;
      }
      case 'sudo': print(T('sh.sudo'), 'sh-err'); if (window.Achv) Achv.unlock('sudo'); break;
      case 'rm': print(T('sh.rm'), 'sh-err'); if (window.Achv) Achv.unlock('rm'); break;
      case 'exit': go('araclar'); break;
      default: {
        const near = CMDS.find(c => c[0] === cmd[0]);
        print(cmd + ': ' + T('sh.notFound') + (near ? ' ' + T('sh.didYouMean') + ' ' + near : ''), 'sh-err');
      }
    }
  }

  function buildTerm(el) {
    box = el;
    box.innerHTML = '<div class="sh-win"><div class="sh-bar" aria-hidden="true"><i></i><i></i><i></i><span>ziyaretci@gk: ~</span></div>' +
      '<div class="sh-out" id="sh-out" role="log" aria-live="polite"></div>' +
      '<form class="sh-form" autocomplete="off"><label class="sh-pr" for="sh-in">' + esc(prompt()) + '</label>' +
      '<input id="sh-in" class="sh-in" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="send"></form></div>' +
      '<div class="sh-keys" role="group"></div>';
    out = $('.sh-out', box); inp = $('.sh-in', box);
    $('.sh-form', box).addEventListener('submit', e => { e.preventDefault(); const v = inp.value; inp.value = ''; run(v); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = hist[hi]; } e.preventDefault(); e.stopPropagation(); }
      else if (e.key === 'ArrowDown') { if (hi < hist.length) { hi++; inp.value = hist[hi] || ''; } e.preventDefault(); e.stopPropagation(); }
      else if (e.key === 'Tab') {
        const v = inp.value.trim(); if (!v || /\s/.test(v)) return;
        const m = CMDS.filter(c => c.indexOf(v.toLowerCase()) === 0);
        if (m.length === 1) { inp.value = m[0] + ' '; e.preventDefault(); }
      } else if (e.key === 'l' && e.ctrlKey) { out.innerHTML = ''; e.preventDefault(); }
    });
    $('.sh-out', box).addEventListener('click', () => inp.focus({ preventScroll: true }));
    renderKeys();
    print(T('sh.welcome'), 'sh-dim');
  }
  function renderKeys() {
    if (!box) return;
    const keys = L() === 'tr' ? ['help', 'whoami', 'ls', 'cat hakkimda.txt', 'flags', 'clear'] : ['help', 'whoami', 'ls', 'cat about.txt', 'flags', 'clear'];
    $('.sh-keys', box).setAttribute('aria-label', T('sh.keys'));
    $('.sh-keys', box).innerHTML = keys.map(k => '<button class="chip sh-key" type="button" data-k="' + esc(k) + '">' + esc(k) + '</button>').join('');
    $('.sh-keys', box).onclick = e => { const b = e.target.closest('[data-k]'); if (b) { run(b.getAttribute('data-k')); inp.focus({ preventScroll: true }); } };
  }

  /* ---------- hızlı bakış ---------- */
  function renderSummary(el) {
    const sk = skillLines(true);
    const li = a => a.map(x => '<li>' + x + '</li>').join('');
    el.innerHTML =
      '<article class="qk" id="qk">' +
      '<header class="qk-head"><h3>Geylani Karagenç</h3><p>' + esc(T('hero.kicker')) + '</p><p class="qk-st"><span class="dot" aria-hidden="true"></span>' + esc(T('top.status')) + '</p></header>' +
      '<p class="qk-lead">' + esc(T('hero.lead')) + '</p>' +
      '<div class="qk-grid">' +
      '<section><h4>' + esc(T('nav.skills')) + '</h4>' + sk.map(g => '<p class="qk-cat">' + esc(g.cat) + '</p><ul>' + li(g.items.map(esc)) + '</ul>').join('') + '</section>' +
      '<section><h4>' + esc(T('nav.projects')) + '</h4><ul>' + li(PROJECTS.map(p => (p.u ? '<a href="' + esc(p.u) + '" target="_blank" rel="noopener">' + esc(p.n) + '</a>' : '<b>' + esc(p.n) + '</b>') + (p.k ? ' <span class="qk-mut">' + esc(T(p.k)) + '</span>' : ''))) + '</ul>' +
      '<h4>' + esc(T('nav.education')) + '</h4><ul><li><b>' + esc(T('edu.school')) + '</b><br>' + esc(T('edu.degree')) + '<br><span class="qk-mut">' + esc(T('edu.date')) + '</span></li></ul>' +
      '<h4>' + esc(T('nav.contact')) + '</h4><ul><li><a href="mailto:' + EMAIL + '">' + EMAIL + '</a></li><li><a href="cv/">CV</a> · <a href="cv/en.html">CV (English)</a></li><li><span class="qk-mut">' + esc(T('contact.school')) + ':</span> <a href="mailto:' + SCHOOL + '">' + SCHOOL + '</a></li><li><a href="https://www.linkedin.com/in/geylanikaragenc/" target="_blank" rel="noopener">linkedin.com/in/geylanikaragenc</a></li><li><a href="https://github.com/geylanikaragenc" target="_blank" rel="noopener">github.com/geylanikaragenc</a></li><li>geylanikaragenc.com</li></ul></section>' +
      '</div>' +
      '<p class="qk-acts"><button class="chip qk-print" type="button">' + esc(T('q.print')) + '</button></p>' +
      '</article>';
    $('.qk-print', el).addEventListener('click', () => {
      document.body.classList.add('print-qk');
      const done = () => { document.body.classList.remove('print-qk'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1500);
    });
  }

  window.Shell = {
    init(opts) { T = opts.t; },
    show(id) {
      if (id === 'terminal') {
        const el = $('#sh-body');
        if (!box) buildTerm(el); else { $('.sh-pr', box).textContent = prompt(); renderKeys(); }
        if (window.matchMedia && matchMedia('(pointer: fine)').matches) setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) { /* eski */ } }, 60);
      } else if (id === 'ozet') renderSummary($('#qk-body'));
    },
    _run: run
  };
})();
