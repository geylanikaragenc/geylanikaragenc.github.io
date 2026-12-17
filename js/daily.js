/* Araçlar > Günün bulmacası: her gün herkes için aynı, kısa bir siber güvenlik bulmacası.
   Bulmaca Türkiye tarihinden üretilir (sunucu yok). Seri ve sonuçlar yalnızca bu tarayıcıda saklanır. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = () => (document.documentElement.lang === 'en' ? 'en' : 'tr');
  let T = k => k;
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));

  /* Türkiye 2016'dan beri yaz saati uygulamıyor: her zaman UTC+3 */
  const DAY = 864e5, START = Date.UTC(2026, 11, 18);
  const isoOf = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 10);
  const dayNo = iso => Math.floor((Date.parse(iso + 'T00:00:00Z') - START) / DAY) + 1;
  const shiftIso = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);

  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const WORDS = ['FIREWALL', 'PHISHING', 'EXPLOIT', 'PAYLOAD', 'MALWARE', 'ROOTKIT', 'BOTNET', 'CIPHER', 'SANDBOX', 'HONEYPOT',
    'BACKDOOR', 'TROJAN', 'SPOOFING', 'SNIFFER', 'PATCH', 'TOKEN', 'NONCE', 'HASH', 'SALT', 'PROXY', 'WORM', 'SHELL',
    'ROUTER', 'PACKET', 'SUBNET', 'KERNEL', 'BREACH', 'BACKUP', 'VECTOR', 'CAPTCHA', 'KEYLOG', 'SPYWARE'];
  const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
    N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
  const TRIVIA = [
    { q: { tr: 'SSH varsayılan olarak hangi portu kullanır?', en: 'Which port does SSH use by default?' }, a: ['22'] },
    { q: { tr: 'HTTPS varsayılan olarak hangi portu kullanır?', en: 'Which port does HTTPS use by default?' }, a: ['443'] },
    { q: { tr: 'DNS sorguları varsayılan olarak hangi porta gider?', en: 'Which port do DNS queries go to by default?' }, a: ['53'] },
    { q: { tr: 'Uzak Masaüstü (RDP) varsayılan olarak hangi portu kullanır?', en: 'Which port does Remote Desktop (RDP) use by default?' }, a: ['3389'] },
    { q: { tr: 'Bir IPv4 adresi kaç bittir?', en: 'How many bits long is an IPv4 address?' }, a: ['32'] },
    { q: { tr: 'Bir IPv6 adresi kaç bittir?', en: 'How many bits long is an IPv6 address?' }, a: ['128'] },
    { q: { tr: 'SHA-256 özeti kaç bittir?', en: 'How many bits long is a SHA-256 digest?' }, a: ['256'] },
    { q: { tr: 'OSI modelinde kaç katman vardır?', en: 'How many layers does the OSI model have?' }, a: ['7', 'YEDI', 'SEVEN'] },
    { q: { tr: 'TCP bağlantısı kurulurken kaç adımlı el sıkışma yapılır?', en: 'How many steps are in the TCP handshake?' }, a: ['3', 'UC', 'THREE'] },
    { q: { tr: 'Güvenliğin CIA üçlüsünde I harfi neyi temsil eder?', en: 'In the CIA triad of security, what does the I stand for?' }, a: ['INTEGRITY', 'BUTUNLUK'] },
    { q: { tr: 'Bir /24 ağında en fazla kaç cihaza adres verilebilir?', en: 'How many hosts can get an address in a /24 network?' }, a: ['254'] },
    { q: { tr: 'Web sayfasına zararlı betik enjekte etme açığının kısa adı nedir?', en: 'What is the short name for injecting malicious script into a web page?' }, a: ['XSS'] },
    { q: { tr: 'Birden çok kimlik doğrulama adımı kullanmanın kısa adı nedir? (3 harf)', en: 'What is the short name for using more than one sign-in factor? (3 letters)' }, a: ['MFA'] },
    { q: { tr: 'Açıkları puanlayan ortak sistemin kısa adı nedir? (4 harf)', en: 'What is the short name of the common system that scores vulnerabilities? (4 letters)' }, a: ['CVSS'] }
  ];
  const KINDS = ['caesar', 'base64', 'hex', 'binary', 'morse', 'rev13', 'trivia'];

  const rot = (s, k) => s.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 65 + k) % 26 + 65));
  function puzzle(iso) {
    const n = dayNo(iso), r = rng(n + 7919);
    const kind = KINDS[(n - 1 + Math.floor(r() * 3)) % KINDS.length];
    const pick = a => a[Math.floor(r() * a.length)];
    if (kind === 'trivia') { const q = pick(TRIVIA); return { n, kind, q: q.q, data: '', ans: q.a, w: q.a[0] }; }
    const w = pick(kind === 'binary' || kind === 'morse' ? WORDS.filter(x => x.length <= 6) : WORDS);
    let data = '', k = 0;
    if (kind === 'caesar') { k = 1 + Math.floor(r() * 24); if (k >= 13) k++; data = rot(w, k); }
    else if (kind === 'base64') data = btoa(w);
    else if (kind === 'hex') data = w.split('').map(c => c.charCodeAt(0).toString(16)).join(' ');
    else if (kind === 'binary') data = w.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
    else if (kind === 'morse') data = w.split('').map(c => MORSE[c]).join(' / ');
    else if (kind === 'rev13') data = rot(w.split('').reverse().join(''), 13);
    return { n, kind, data, k, w, ans: [w] };
  }
  const norm = s => String(s).toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/Ü/g, 'U').replace(/Ş/g, 'S').replace(/Ğ/g, 'G')
    .replace(/Ç/g, 'C').replace(/Ö/g, 'O').replace(/[^A-Z0-9]/g, '');

  /* ---------- kayıt ---------- */
  const KEY = 'gk.daily';
  function load() {
    try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? Object.assign({ streak: 0, best: 0, last: '', days: {} }, o) : { streak: 0, best: 0, last: '', days: {} }; }
    catch (e) { return { streak: 0, best: 0, last: '', days: {} }; }
  }
  function save(st) {
    const keys = Object.keys(st.days).sort();
    while (keys.length > 60) delete st.days[keys.shift()];
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* gizli sekme */ }
  }
  const curStreak = (st, iso) => (st.last === iso || st.last === shiftIso(iso, -1) ? st.streak : 0);

  /* ---------- görünüm ---------- */
  let now = () => Date.now();
  function render(el) {
    const iso = isoOf(now()), p = puzzle(iso), st = load(), d = st.days[iso] || { tries: 0, hint: false, ok: false };
    const q = p.kind === 'trivia' ? p.q[L()] : T('dc.k.' + p.kind);
    el.innerHTML =
      '<article class="dc">' +
      '<p class="dc-meta"><span>#' + p.n + '</span><span>' + esc(T('dc.streak')) + ': <b class="dc-st">' + curStreak(st, iso) + '</b></span><span>' + esc(T('dc.best')) + ': <b class="dc-best">' + st.best + '</b></span></p>' +
      '<h3 class="dc-q">' + esc(q) + '</h3>' +
      (p.data ? '<pre class="dc-data">' + esc(p.data) + '</pre>' : '') +
      '<form class="dc-form" novalidate><label class="dc-lbl" for="dc-in">' + esc(T('dc.answer')) + '</label>' +
      '<div class="dc-row"><input id="dc-in" class="dc-in" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40">' +
      '<button class="chip dc-go" type="submit">' + esc(T('dc.check')) + '</button></div></form>' +
      '<p class="dc-msg" role="status" aria-live="polite"></p>' +
      '<p class="dc-hint" hidden></p>' +
      '<p class="dc-acts"><button class="chip dc-hbtn" type="button">' + esc(T('dc.hint')) + '</button> <button class="chip dc-share" type="button" hidden>' + esc(T('dc.share')) + '</button></p>' +
      '<p class="dc-next">' + esc(T('dc.next')) + '</p>' +
      '</article>';
    const form = $('.dc-form', el), inp = $('.dc-in', el), msg = $('.dc-msg', el), hint = $('.dc-hint', el), hbtn = $('.dc-hbtn', el), share = $('.dc-share', el);
    const hintText = () => p.kind === 'caesar' ? fill(T('dc.h.caesar'), { k: p.k }) : p.kind === 'trivia' ? fill(T('dc.h.trivia'), { n: p.w.length }) : T('dc.h.' + p.kind);
    const showHint = () => { hint.textContent = hintText(); hint.hidden = false; hbtn.hidden = true; };
    const done = () => {
      form.hidden = true; hbtn.hidden = true; share.hidden = false;
      msg.className = 'dc-msg dc-ok';
      msg.textContent = fill(T('dc.solved'), { w: p.w, n: d.tries });
    };
    if (d.hint) showHint();
    if (d.ok) done();
    hbtn.addEventListener('click', () => { d.hint = true; const s = load(); s.days[iso] = d; save(s); showHint(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = norm(inp.value);
      if (!v) { inp.focus(); return; }
      d.tries++;
      const s = load();
      if (p.ans.some(a => norm(a) === v)) {
        d.ok = true;
        if (s.last !== iso) { s.streak = s.last === shiftIso(iso, -1) ? s.streak + 1 : 1; s.last = iso; s.best = Math.max(s.best, s.streak); }
        s.days[iso] = d; save(s);
        $('.dc-st', el).textContent = s.streak; $('.dc-best', el).textContent = s.best;
        done(); share.focus();
        if (window.Achv) { Achv.unlock('daily'); if (s.streak >= 3) Achv.unlock('streak3'); if (s.streak >= 7) Achv.unlock('streak7'); if (d.tries === 1 && !d.hint) Achv.unlock('sharp'); }
      } else {
        s.days[iso] = d; save(s);
        msg.className = 'dc-msg dc-err';
        msg.textContent = fill(T('dc.wrong'), { n: d.tries });
        inp.select();
      }
    });
    share.addEventListener('click', () => {
      const s = load();
      const text = fill(T('dc.shareText'), { n: p.n, t: d.tries, h: d.hint ? T('dc.withHint') : T('dc.noHint'), s: curStreak(s, iso) }) + ' https://geylanikaragenc.com/#araclar/gunluk';
      const ok = () => { share.textContent = T('dc.copied'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, () => { msg.textContent = text; });
      else msg.textContent = text;
    });
  }

  window.Daily = {
    init(opts) { T = opts.t; if (opts.now) now = opts.now; },
    show() { const el = $('#dc-body'); if (el) render(el); },
    _puzzle: puzzle, _norm: norm, _iso: isoOf
  };
})();
