/* Sayfa davranışları: dil, açılış, isim efekti, saat, yetenekler, blog çekmecesi, duyuru bandı,
   sahibine özel terminal, TablePay demosu, galeri, zaman çizelgesi, iletişim, mobil menü. */
{
  const root = document.documentElement;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.prototype.slice.call((el || document).querySelectorAll(s));
  const osReduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let reduced = osReduced || root.classList.contains('az');
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const sstore = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let lang = store('lang') === 'en' ? 'en' : 'tr';
  const t = k => (I18N[lang] && I18N[lang][k]) || I18N.tr[k] || k;
  const loc = () => (lang === 'tr' ? 'tr-TR' : 'en-GB');
  const pick = o => (o && (o[lang] || o.tr)) || '';

  /* ---------- dil ---------- */
  function applyI18n() {
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-alt]').forEach(el => { el.alt = t(el.getAttribute('data-i18n-alt')); });
    $$('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-label'))); });
    $$('[data-href-en]').forEach(el => { if (!el.dataset.hrefTr) el.dataset.hrefTr = el.getAttribute('href'); el.setAttribute('href', lang === 'en' ? el.dataset.hrefEn : el.dataset.hrefTr); });
    root.lang = lang;
    document.title = t('meta.title');
    $('#lang-btn').lang = lang === 'tr' ? 'en' : 'tr';
    const md = $('meta[name="description"]');
    if (md) md.setAttribute('content', t('meta.desc'));
  }
  function setLang(l) {
    lang = l;
    store('lang', l);
    applyI18n();
    renderSkills();
    renderCourses();
    renderBlog();
    renderTicker();
    renderPhone();
    placeTimeline();
    updateClock();
    tbRefresh();
    if (termBuilt) { const keep = termOpen; const draft = $('#post-text') ? $('#post-text').value : ''; termBuilt = false; if (keep) { buildTerm(); showPanel(); if ($('#post-text')) $('#post-text').value = draft; } }
  }
  $('#lang-btn').addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));

  /* ---------- saat ---------- */
  const clock = $('#clock');
  function updateClock() {
    try { clock.textContent = new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date()); }
    catch (e) { clock.textContent = ''; }
    $$('#tb-time, .cp-time, .lk-clock').forEach(el => { el.textContent = clock.textContent; });
    let ds = '';
    try { ds = new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }).format(new Date()); } catch (e) { /* yok */ }
    $$('.lk-date').forEach(el => { el.textContent = ds; });
  }
  setInterval(updateClock, 20000);

  /* ---------- isim efekti ---------- */
  function decrypt() {
    if (reduced) return;
    const glyphs = 'ABCDEFGHJKLMNPRSTUVYZ0123456789#$%&@';
    $$('#name span').forEach((el, idx) => {
      const final = el.textContent;
      const t0 = performance.now() + idx * 160, dur = 900;
      const tick = now => {
        const p = Math.max(0, Math.min(1, (now - t0) / dur));
        const n = Math.floor(p * final.length);
        let s = final.slice(0, n);
        for (let i = n; i < final.length; i++) s += glyphs[Math.floor(Math.random() * glyphs.length)];
        el.textContent = s;
        if (p < 1) requestAnimationFrame(tick); else el.textContent = final;
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- açılış ---------- */
  function boot(done) {
    const el = $('#boot');
    if (reduced || sstore('booted') || root.classList.contains('booted')) { el.hidden = true; done(); return; }
    sstore('booted', '1'); store('gk_seen', String(Date.now()));
    const out = $('#boot-lines');
    const lines = [t('boot.1'), t('boot.2'), t('boot.3'), '$ ./' + t('boot.4').replace(/\s+/g, '-')];
    const fmt = s => esc(s).replace('[ OK ]', '[ <span class="ok">OK</span> ]');
    let finished = false, li = 0, ci = 0, timer = 0;
    const finish = () => {
      if (finished) return;
      finished = true; clearTimeout(timer);
      el.classList.add('out');
      setTimeout(() => { el.hidden = true; }, 360);
      done();
    };
    const type = () => {
      if (finished) return;
      if (li >= lines.length) { timer = setTimeout(finish, 320); return; }
      const line = lines[li];
      ci = Math.min(line.length, ci + 3);
      out.innerHTML = lines.slice(0, li).map(fmt).join('\n') + (li ? '\n' : '') + fmt(line.slice(0, ci)) + '▌';
      if (ci >= line.length) { li++; ci = 0; timer = setTimeout(type, 140); } else timer = setTimeout(type, 16);
    };
    el.addEventListener('click', finish);
    document.addEventListener('keydown', finish, { once: true });
    setTimeout(finish, 3200);
    type();
  }

  /* ---------- yetenekler ---------- */
  const ICONS = {
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13.5 5l-3 14"/></svg>',
    stack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>'
  };
  const grid = $('#sk-grid');
  const hintHTML = () => '<span class="pr" aria-hidden="true">$</span><span>' + esc(t('skills.hint')) + '</span>';
  function renderSkills() {
    grid.innerHTML = SKILLS.map(g => {
      const used = g.items.filter(x => x.s === 'used').length, learn = g.items.length - used;
      return '<article class="ska" data-part="' + g.cat + '"><header class="ska-head"><span class="ska-ic">' + ICONS[g.icon] + '</span><div><h3>' + esc(t('cat.' + g.cat)) + '</h3><p>' + esc(t('cat.' + g.cat + 'd')) + '</p></div></header>' +
        '<div class="ska-stats"><span class="used"><b>' + used + '</b>' + esc(t('skills.used')) + '</span><span class="learning"><b>' + learn + '</b>' + esc(t('skills.learning')) + '</span></div>' +
        '<ul class="ska-list">' + g.items.map(x => '<li class="ska-it ' + x.s + '"><div class="ska-n"><b>' + esc(pick(x.n)) + '</b><span class="ska-badge">' + esc(t(x.s === 'used' ? 'skills.used' : 'skills.learning')) + '</span></div><p>' + esc(pick(x.note)) + '</p></li>').join('') + '</ul></article>';
    }).join('');
    if (typeof curFolder !== 'undefined' && curFolder === 'yetenekler' && curApp) showPart($('#yetenekler'), curApp);
  }
  function showSkill(btn) {
    const card = btn.closest('.sk-card');
    const s = SKILLS[+card.getAttribute('data-g')].items[+btn.getAttribute('data-i')];
    $$('.sk.on', card).forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    $('.sk-detail', card).innerHTML = '<span class="pr" aria-hidden="true">›</span><span><b>' + esc(pick(s.n)) + '</b> (' +
      esc(t(s.s === 'used' ? 'skills.used' : 'skills.learning')) + ')<br>' + esc(pick(s.note)) + '</span>';
  }
  ['pointerover', 'focusin', 'click'].forEach(ev => grid.addEventListener(ev, e => { const b = e.target.closest && e.target.closest('.sk'); if (b) showSkill(b); }));
  grid.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.sk-card'); if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  /* ---------- blog verisi ---------- */
  let POSTS = [], postsState = 'loading', postsReq = null;
  let localAdds = [];
  const localDels = new Set();
  const merge = list => {
    const ids = new Set(list.map(p => p.id));
    return BlogStore.normalizePosts(list.concat(localAdds.filter(p => !ids.has(p.id)))).filter(p => !localDels.has(p.id));
  };
  function loadPosts() {
    if (postsReq) return postsReq;
    postsState = 'loading';
    renderBlog();
    postsReq = PasskeyBlog.readPosts()
      .then(j => {
        if (!Array.isArray(j)) throw new Error('invalid posts');
        return { posts: j, live: true };
      })
      .catch(() => fetch('data/posts.json?v=' + Date.now(), { cache: 'no-store' })
        .then(r => { if (!r.ok) throw new Error('http'); return r.json(); })
        .then(j => ({ posts: BlogStore.normalizePosts(j), live: false }))
        .catch(() => ({ posts: POSTS, live: false })))
      .then(({ posts, live }) => {
        const normalized = BlogStore.normalizePosts(posts);
        POSTS = merge(live || normalized.length ? normalized : POSTS);
        postsState = live ? 'ok' : 'error';
      })
      .finally(() => { postsReq = null; renderBlog(); renderTicker(); });
    return postsReq;
  }

  /* ---------- tablet: kilit, klasörler, uygulamalar ---------- */
  if (window.Settings) Settings.init({ t: k => t(k) });
  const FOLDERS = ['yetenekler', 'projeler', 'egitim', 'blog', 'oyunlar'];
  const FNAME = { yetenekler: 'nav.skills', projeler: 'nav.projects', egitim: 'nav.education', blog: 'nav.blog', oyunlar: 'nav.games' };
  const FCOL = { yetenekler: ['#56e0cb', '#2b7fff'], projeler: ['#ff6b5a', '#f5b638'], egitim: ['#38bdf8', '#6366f1'], blog: ['#a78bfa', '#ec4899'], oyunlar: ['#22c55e', '#0ea5a4'] };
  const SV = d => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const IC = {
    sec: SV('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),
    dev: SV('<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
    ops: SV('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'),
    soft: SV('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5"/>'),
    studio: '<b class="ic-q" aria-hidden="true">Q</b>',
    quatro: SV('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M8 10l2 2-2 2M12 14h4"/>'),
    codlab: SV('<path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/><circle cx="12" cy="12" r="1.5"/>'),
    store: SV('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    tablepay: SV('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v7h-4M14 21v-3"/>'),
    rs: SV('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 4-3 7h3v11"/>'),
    okul: SV('<path d="M12 4L2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/>'),
    dersler: SV('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6M9 11h6"/>'),
    sertifika: SV('<circle cx="12" cy="9" r="6"/><path d="M9 14.5L8 21l4-2 4 2-1-6.5"/>'),
    diller: SV('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3"/>'),
    giris: SV('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>'),
    hepsi: SV('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
    yazi: SV('<path d="M5 3h10l4 4v14H5z"/><path d="M9 11h6M9 15h4"/>'),
    terminal: SV('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>'),
    demolar: SV('<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 8h18M10 12l-2 2 2 2M14 12l2 2-2 2"/>'),
    basarim: SV('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4"/>'),
    ayarlar: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    gunluk: SV('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M10.5 13.5a1.6 1.6 0 1 1 2.3 1.4c-.5.3-.8.7-.8 1.2M12 18.5h.01"/>'),
    ozet: SV('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="9" r="2.5"/><path d="M8.5 15h7M8.5 18h5"/>')
  };
  const PAL = [['#56e0cb', '#2b7fff'], ['#ff6b5a', '#f5b638'], ['#a78bfa', '#ec4899'], ['#38bdf8', '#6366f1'], ['#22c55e', '#0ea5a4'], ['#f59e0b', '#ef4444'], ['#6366f1', '#22d3ee']];
  const GTONE = { g1: PAL[0], g2: PAL[2], g3: PAL[1], g4: ['#38bdf8', '#22c55e'], g5: PAL[5], g6: PAL[6], g7: ['#ef4444', '#a855f7'], g8: ['#f472b6', '#fb923c'], g9: ['#0ea5e9', '#14b8a6'], g10: ['#84cc16', '#10b981'] };
  const postTitle = p => {
    const line = String(p.text || '').split('\n').map(s => s.replace(/[#*_`>\[\]()!-]/g, '').trim()).find(Boolean) || '';
    return line.length > 24 ? line.slice(0, 23).trim() + '…' : line;
  };
  function folderApps(f) {
    if (f === 'yetenekler') return SKILLS.map((g, i) => ({ id: g.cat, name: t('cat.' + g.cat), ic: IC[g.cat], c: PAL[i] })).concat([{ id: 'soft', name: t('skills.soft'), ic: IC.soft, c: PAL[4] }]);
    if (f === 'projeler') return [
      { id: 'studio', name: 'QuaTro Studios', ic: IC.studio, c: ['#7c3aed', '#facc15'] },
      { id: 'quatro', name: 'Cyber Simulator', ic: IC.quatro, c: ['#0ea5a4', '#1e3a8a'] },
      { id: 'codlab', name: 'QuaTro Codlab', ic: IC.codlab, c: ['#8b5cf6', '#ec4899'] },
      { id: 'store', name: 'QuaTro Store', ic: IC.store, c: ['#f59e0b', '#ef4444'] },
      { id: 'tablepay', name: 'TablePay', ic: IC.tablepay, c: ['#c8693f', '#7c2d12'] },
      { id: 'rs', name: t('app.rs'), ic: IC.rs, c: ['#22c55e', '#15803d'] },
      { id: 'demolar', name: t('app.demos'), ic: IC.demolar, c: ['#64748b', '#0ea5e9'] }];
    if (f === 'egitim') return [
      { id: 'okul', name: t('app.school'), ic: IC.okul, c: PAL[3] }, { id: 'dersler', name: t('app.courses'), ic: IC.dersler, c: PAL[0] },
      { id: 'sertifika', name: t('edu.certs'), ic: IC.sertifika, c: PAL[5] }, { id: 'diller', name: t('edu.langs'), ic: IC.diller, c: PAL[4] }];
    if (f === 'blog') return [{ id: 'giris', name: t('app.login'), ic: IC.giris, c: ['#334155', '#0f172a'], lock: true }, { id: 'hepsi', name: t('app.all'), ic: IC.hepsi, c: PAL[2] }]
      .concat(POSTS.filter(p => p.kind !== 'note').map((p, i) => ({ id: p.id, name: postTitle(p) || BlogStore.formatStamp(p.date, lang), ic: IC.yazi, c: PAL[(i + 3) % PAL.length] })));
    if (f === 'oyunlar') return Games.list().map(g => ({ id: g.id, name: t('g.' + g.id + '.name'), ic: g.icon, c: GTONE[g.tone] || PAL[0] }));
    return [];
  }
  const HOME_APP_IDS = ['basarim', 'ayarlar'];
  const homeApps = () => [
    { id: 'basarim', name: t('app.achv'), ic: IC.basarim, c: ['#facc15', '#f97316'] },
    { id: 'ayarlar', name: t('app.settings'), ic: IC.ayarlar, c: ['#94a3b8', '#475569'] }
  ];
  const isHomeApp = id => HOME_APP_IDS.includes(id);
  const glyph = (a, cls) => '<span class="' + cls + '" style="--g1:' + a.c[0] + ';--g2:' + a.c[1] + '">' + a.ic + (a.lock ? '<i class="ic-lock" aria-hidden="true"></i>' : '') + '</span>';

  const tablet = $('#tablet'), tbScreen = $('#tablet-dev .tb-screen'), tbLock = $('#tb-lock'), tbHome = $('#tb-home'), tbGrid = $('#tb-grid');
  const tbFolder = $('#tb-folder'), tfGrid = $('#tf-grid'), tfTitle = $('#tf-title');
  const tbApp = $('#tb-app'), tbView = $('#tb-view'), tbTitle = $('#tb-app-title'), tbBackLbl = $('#tb-back span');
  let curFolder = null, curApp = null, gamesOpen = false, gamesMounted = false, target = null;
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* önizlemede yok sayılır */ } }
  function setHash(h) { try { history.pushState(null, '', '#' + h); } catch (e) { /* önizlemede yok sayılır */ } }
  function tabletInView() { const r = tablet.getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; }
  function showTablet() {
    const dev = $('#tablet-dev'), r = dev.getBoundingClientRect();
    if (r.top < 60 || r.top > innerHeight * 0.4) dev.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }
  const focusQ = el => { if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* eski */ } };

  /* kilit ekranı: parmak izine dokununca tarar ve açılır */
  function setupLock(lock, screen, after) {
    const fp = $('.lk-fp', lock);
    fp.addEventListener('click', () => {
      if (lock.classList.contains('scan')) return;
      lock.classList.add('scan');
      $('.lk-hint', lock).textContent = t('lock.scanning');
      setTimeout(() => { lock.classList.add('ok'); $('.lk-hint', lock).textContent = t('lock.ok'); }, reduced ? 60 : 950);
      setTimeout(() => { unlock(lock, screen); if (after) after(); }, reduced ? 140 : 1500);
    });
  }
  function unlock(lock, screen) {
    lock.hidden = true; lock.classList.remove('scan', 'ok'); $('.lk-hint', lock).textContent = t('lock.hint');
    screen.classList.add('unlocked');
  }
  setupLock(tbLock, tbScreen, () => focusQ($('.tb-fold', tbGrid)));
  /* tableti yeniden kilitle: ana ekrandaki Kilitle düğmesi ya da kasanın üstündeki kilit tuşu */
  function lockTablet() {
    if (!tbScreen.classList.contains('unlocked')) { focusQ($('.lk-fp', tbLock)); return; }
    const inside = tablet.contains(document.activeElement);
    goHome(); tqClear();
    tbScreen.classList.remove('unlocked');
    tbLock.classList.remove('scan', 'ok', 'in'); void tbLock.offsetWidth;
    tbLock.hidden = false; tbLock.classList.add('in');
    $('.lk-hint', tbLock).textContent = t('lock.hint');
    const h = decodeURIComponent(location.hash.slice(1));
    if (FOLDERS.includes(h.split('/')[0]) || isHomeApp(h) || h.indexOf('yazi-') === 0) setHash('tablet');
    if (inside) focusQ($('.lk-fp', tbLock));
  }
  $('#tb-lockbtn').addEventListener('click', lockTablet);
  $('#tb-note-list').addEventListener('click', e => { if (e.target.closest('a')) $('#tb-announcements').open = false; });
  $('#tb-key').addEventListener('click', () => { const k = $('#tb-key'); k.classList.remove('press'); void k.offsetWidth; k.classList.add('press'); lockTablet(); });
  setupLock($('#cp-lock'), $('#cp-screen'), () => focusQ($('#cp-screen .cp-act')));

  function renderHome() {
    tbGrid.innerHTML = FOLDERS.map(f => {
      const apps = folderApps(f), n = f === 'blog' ? POSTS.filter(p => p.kind !== 'note').length : 0;
      return '<button class="tb-fold" type="button" data-folder="' + f + '" style="--g1:' + FCOL[f][0] + ';--g2:' + FCOL[f][1] + '">' +
        '<span class="tb-fbox">' + apps.slice(0, 4).map(a => glyph(a, 'tb-mini')).join('') + (n ? '<b class="tb-badge">' + n + '</b>' : '') + '</span>' +
        '<span class="tb-name">' + esc(t(FNAME[f])) + '</span></button>';
    }).join('') + homeApps().map(a =>
      '<button class="tb-fold" type="button" data-home-app="' + a.id + '">' +
      glyph(a, 'tb-glyph') + '<span class="tb-name">' + esc(a.name) + '</span></button>'
    ).join('');
  }
  function renderFolder() {
    tfTitle.textContent = t(FNAME[curFolder]);
    tfGrid.innerHTML = folderApps(curFolder).map((a, i) => '<button class="tf-app" type="button" data-app="' + esc(a.id) + '" style="--d:' + (i * 35) + 'ms">' +
      glyph(a, 'tb-glyph') + '<span class="tb-name">' + esc(a.name) + '</span></button>').join('');
  }
  function openFolder(f, scroll) {
    if (curApp) closeApp();
    curFolder = f; renderFolder();
    if (window.Achv) Achv.track('folders', f, FOLDERS.length, 'explorer', FOLDERS);
    tbHome.hidden = false; tbFolder.hidden = false; tbApp.hidden = true;
    tablet.classList.add('in-folder');
    focusQ($('.tf-app', tfGrid));
    if (scroll) showTablet();
  }
  function closeApp() {
    if (curFolder === 'oyunlar') { Games.stop(); gamesOpen = false; }
    curApp = null; tbApp.hidden = true; tablet.classList.remove('in-app');
    $$('.tapp', tbView).forEach(sec => { sec.hidden = true; });
  }
  function showPart(sec, part) {
    $$('[data-part]', sec).forEach(el => { const p = el.getAttribute('data-part').split(' '); el.hidden = !(p.indexOf('*') >= 0 || p.indexOf(part) >= 0); });
    $$('.wrap > *', sec).forEach(el => { if (!el.hasAttribute('data-part')) el.hidden = true; });
  }
  function appName(f, id) { const a = (isHomeApp(f) ? homeApps() : folderApps(f)).find(x => x.id === id); return a ? a.name : t(FNAME[f]); }
  function openApp(f, id, scroll) {
    if (f === 'blog' && id === 'giris') { openFolder('blog', false); location.hash = 'terminal'; return; }
    if (curApp && curFolder === 'oyunlar') { Games.stop(); gamesOpen = false; }
    curFolder = f; curApp = id;
    $$('.tapp', tbView).forEach(sec => { sec.hidden = sec.id !== f; });
    const sec = $('#' + f);
    if (f === 'blog') { renderBlog(); loadPosts(); }
    showPart(sec, id);
    tbHome.hidden = true; tbFolder.hidden = true; tbApp.hidden = false;
    tablet.classList.add('in-app'); tablet.classList.remove('in-folder');
    tbTitle.textContent = appName(f, id); tbBackLbl.textContent = t(isHomeApp(f) ? 'tab.home' : FNAME[f]);
    tbView.scrollTop = 0;
    if (f === 'oyunlar') {
      if (!gamesMounted) { Games.mount($('#games-body'), { t: k => t(k), onMenu: () => { setHash('oyunlar'); openFolder('oyunlar'); } }); gamesMounted = true; }
      Games.start(id); gamesOpen = true;
    }
    if (f === 'egitim') placeTimeline();
    if (f === 'basarim' && window.Achv) Achv.show();
    if (f === 'ayarlar' && window.Settings) Settings.show();
    if (window.Achv) { if (FOLDERS.includes(f)) Achv.track('folders', f, FOLDERS.length, 'explorer', FOLDERS); if (f === 'oyunlar') Achv.track('games', id, 3, 'gamer'); }
    if (f === 'blog' && target) focusTarget();
    focusQ($('#tb-back'));
    if (scroll) showTablet();
  }
  function goHome() {
    $('#tb-announcements').open = false;
    if (curApp) closeApp();
    curFolder = null; target = null;
    tbFolder.hidden = true; tbHome.hidden = false; tablet.classList.remove('in-folder', 'in-app');
  }
  function goBack() {
    if (curApp && isHomeApp(curFolder)) {
      const app = curFolder;
      setHash('tablet'); goHome(); focusQ($('[data-home-app="' + app + '"]', tbGrid));
    } else if (curApp) { const f = curFolder; setHash(f); openFolder(f); }
    else if (curFolder) { setHash('tablet'); goHome(); focusQ($('.tb-fold', tbGrid)); }
  }
  function tbRefresh() {
    renderHome();
    if (typeof tqIn !== 'undefined' && tqIn) { tqIn.placeholder = t('tq.ph'); tqRender(); }
    if (curApp) {
      tbTitle.textContent = appName(curFolder, curApp);
      tbBackLbl.textContent = t(isHomeApp(curFolder) ? 'tab.home' : FNAME[curFolder]);
      if (curFolder === 'oyunlar') Games.start(curApp);
      if (curFolder === 'basarim' && window.Achv) Achv.show();
      if (curFolder === 'ayarlar' && window.Settings) Settings.show();
    }
    else if (curFolder) renderFolder();
  }
  $('#tb-back').addEventListener('click', goBack);
  $('#tb-homebar').addEventListener('click', () => { if (!tbScreen.classList.contains('unlocked')) return; goHome(); setHash('tablet'); focusQ($('.tb-fold', tbGrid)); });
  tbGrid.addEventListener('click', e => {
    const direct = e.target.closest('[data-home-app]');
    if (direct) { const id = direct.dataset.homeApp; setHash(id); openApp(id, id); return; }
    const b = e.target.closest('[data-folder]'); if (!b) return;
    const f = b.dataset.folder; setHash(f); openFolder(f);
  });
  tfGrid.addEventListener('click', e => {
    const b = e.target.closest('[data-app]'); if (!b) return;
    const id = b.getAttribute('data-app'); target = null;
    if (curFolder === 'blog' && id === 'giris') { location.hash = 'terminal'; return; }
    setHash(curFolder + '/' + id); openApp(curFolder, id);
  });
  tbFolder.addEventListener('click', e => { if (e.target === tbFolder) goBack(); });
  /* klavye: açık klasörde Tab dışarı kaçmaz; ana ekranda ve klasörde ok tuşlarıyla simgeler arasında gezilir */
  tbFolder.addEventListener('keydown', e => trap($('.tf-panel', tbFolder), e));
  const arrowNav = (box, sel) => box.addEventListener('keydown', e => {
    const k = e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(k) < 0) return;
    const items = $$(sel, box), i = items.indexOf(document.activeElement); if (i < 0) return;
    const w = items[0] ? items[0].offsetWidth : 0;
    const cols = w ? Math.max(1, Math.round(box.clientWidth / w)) : 1;
    let j = i;
    if (k === 'ArrowLeft') j = i - 1; else if (k === 'ArrowRight') j = i + 1;
    else if (k === 'ArrowUp') j = i - cols; else if (k === 'ArrowDown') j = i + cols;
    else if (k === 'Home') j = 0; else j = items.length - 1;
    if (j < 0 || j >= items.length) return;
    e.preventDefault(); e.stopPropagation(); items[j].focus();
  });
  arrowNav(tbGrid, '.tb-fold'); arrowNav(tfGrid, '.tf-app');
  renderHome();

  /* ---------- tablette arama: uygulama, klasör, oyun, ders, yetenek, yazı ---------- */
  const tqIn = $('#tq-in'), tqRes = $('#tq-res'), tqStat = $('#tq-stat');
  const TQ_FOLD = SV('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>');
  /* uygulamaların adında geçmeyen ama aranabilecek sözcükler */
  const TQ_ALIAS = {
    'ayarlar': 'tema theme açık koyu karanlık light dark dil language hareket motion settings veri',
    'basarim': 'rozet badge achievement ödül',
    'egitim/sertifika': 'btk certificate belge',
    'egitim/diller': 'ingilizce english türkçe turkish b2 language',
    'egitim/okul': 'üniversite university school kampüs',
    'egitim/dersler': 'course ders kurs',
    'blog/hepsi': 'yazılar posts notlar notes',
    'blog/giris': 'login yönetici admin',
    'projeler/demolar': 'demo örnek',
    'projeler/rs': 'restoran restaurant'
  };
  const TQ_MAP = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
  const tqNorm = s => String(s || '').toLocaleLowerCase('tr').replace(/[ıİşğüöçâîû]/g, c => TQ_MAP[c]);
  function tqIndex() {
    const out = [];
    FOLDERS.forEach(f => {
      const fname = t(FNAME[f]);
      out.push({ f: f, id: '', name: fname, sub: t('tq.folder'), ic: TQ_FOLD, c: FCOL[f], keys: '' });
      folderApps(f).forEach(a => out.push({ f: f, id: a.id, name: a.name, sub: fname, ic: a.ic, c: a.c, lock: a.lock, keys: TQ_ALIAS[f + '/' + a.id] || '' }));
    });
    homeApps().forEach(a => out.push({ f: a.id, id: a.id, name: a.name, sub: t('tab.home'), ic: a.ic, c: a.c, keys: TQ_ALIAS[a.id] || '' }));
    const ySub = t(FNAME.yetenekler);
    SKILLS.forEach((g, i) => g.items.forEach(it => out.push({ f: 'yetenekler', id: g.cat, name: pick(it.n), sub: ySub + ' · ' + t('cat.' + g.cat), ic: IC[g.cat], c: PAL[i], keys: (it.n.tr || '') + ' ' + (it.n.en || '') })));
    const dSub = t(FNAME.egitim) + ' · ' + t('app.courses');
    if (typeof COURSES !== 'undefined') Object.keys(COURSES).forEach(k => (COURSES[k] || []).forEach(c => {
      const str = typeof c === 'string';
      const nm = str ? c : (c.c ? c.c + ' ' : '') + pick(c);
      out.push({ f: 'egitim', id: 'dersler', name: nm, sub: dSub, ic: IC.dersler, c: PAL[0], keys: str ? '' : (c.tr || '') + ' ' + (c.en || '') });
    }));
    return out;
  }
  function tqSearch(q) {
    const nq = tqNorm(q).trim(); if (!nq) return [];
    const words = nq.split(/\s+/), seen = {}, hits = [];
    tqIndex().forEach((r, i) => {
      const nn = tqNorm(r.name), nk = tqNorm(r.keys), hay = nn + ' ' + tqNorm(r.sub) + ' ' + nk;
      if (!words.every(w => hay.indexOf(w) >= 0)) return;
      let sc = 4;
      if (nn.indexOf(nq) === 0) sc = 0;
      else if ((' ' + nn).indexOf(' ' + words[0]) >= 0) sc = 1;
      else if (nn.indexOf(words[0]) >= 0) sc = 2;
      else if ((' ' + nk).indexOf(' ' + words[0]) >= 0) sc = 3;
      const key = r.f + '/' + r.id + '/' + nn; if (seen[key]) return; seen[key] = 1;
      hits.push({ r: r, sc: sc, i: i });
    });
    hits.sort((a, b) => a.sc - b.sc || a.i - b.i);
    return hits.slice(0, 12).map(h => h.r);
  }
  function tqRender() {
    const q = tqIn.value, on = !!q.trim();
    tbHome.classList.toggle('tq-on', on);
    tbGrid.hidden = on; tqRes.hidden = !on;
    if (!on) { tqRes.innerHTML = ''; tqStat.textContent = ''; return; }
    const hits = tqSearch(q);
    tqRes.innerHTML = hits.length ? hits.map(r => '<li><button class="tq-hit" type="button" data-f="' + r.f + '" data-id="' + esc(r.id) + '">' + glyph(r, 'tq-glyph') +
      '<span class="tq-txt"><b>' + esc(r.name) + '</b><small>' + esc(r.sub) + '</small></span></button></li>').join('')
      : '<li class="tq-none">' + esc(t('tq.none')) + '</li>';
    tqStat.textContent = hits.length ? t('tq.count').replace('{n}', hits.length) : t('tq.none');
  }
  function tqClear() { tqIn.value = ''; tqRender(); }
  function tqOpen(b) {
    const f = b.getAttribute('data-f'), id = b.getAttribute('data-id');
    tqClear(); target = null;
    if (isHomeApp(f)) { setHash(f); openApp(f, f); return; }
    if (!id) { setHash(f); openFolder(f); return; }
    if (f === 'blog' && id === 'giris') { openFolder('blog', false); location.hash = 'terminal'; return; }
    setHash(f + '/' + id); openApp(f, id);
  }
  tqIn.placeholder = t('tq.ph');
  tqIn.addEventListener('input', tqRender);
  tqIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { const b = $('.tq-hit', tqRes); if (b) { e.preventDefault(); b.focus(); } }
    else if (e.key === 'Enter') { const b = $('.tq-hit', tqRes); if (b) { e.preventDefault(); tqOpen(b); } }
    else if (e.key === 'Escape' && tqIn.value) { e.preventDefault(); e.stopPropagation(); tqClear(); }
  });
  tqRes.addEventListener('click', e => { const b = e.target.closest('.tq-hit'); if (b) tqOpen(b); });
  tqRes.addEventListener('keydown', e => {
    const items = $$('.tq-hit', tqRes), i = items.indexOf(document.activeElement); if (i < 0) return;
    if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) items[i - 1].focus(); else tqIn.focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tqClear(); tqIn.focus(); }
  });

  /* ---------- blog (tablette) ---------- */
  function renderBlog() {
    const list = $('#post-list');
    const all = POSTS.filter(p => p.kind !== 'note');
    const selected = curFolder === 'blog' && curApp && curApp !== 'hepsi' && curApp !== 'giris' ? curApp : '';
    const filtering = !selected && (blogTag || blogQ.trim());
    const posts = selected ? all.filter(p => p.id === selected) : filtering ? all.filter(p => BlogStore.matches(p, blogQ, blogTag)) : all;
    list.classList.toggle('bl-index', !selected && posts.length > 0);
    renderBlogTools(all, posts, filtering);
    let html = '';
    if (postsState === 'error') {
      html += '<div class="notice" data-part="*" role="status">' + esc(t('blog.error')) +
        ' <button class="mini" type="button" data-blog-retry>' + esc(t('blog.retry')) + '</button></div>';
    }
    if (selected && postsState === 'ok' && !posts.length) {
      html += '<div class="notice" role="status"><b>' + esc(t('blog.notfound')) + '</b>' + esc(t('blog.notfoundSub')) + '</div>';
    } else if (filtering && !posts.length && all.length) {
      html += '<div class="notice"><p>' + esc(t('blog.noMatch')) + '</p><button class="mini" type="button" data-blog-clear>' + esc(t('blog.clear')) + '</button></div>';
    } else if (!posts.length) {
      if (postsState === 'loading') html += '<p class="bl-loading" role="status">' + esc(t('blog.loading')) + '</p>';
      else if (postsState === 'ok') html += '<div class="bl-empty"><span aria-hidden="true">✦</span>' +
        '<p class="empty-t">' + esc(t('blog.empty')) + '</p><p class="mut">' + esc(t('blog.emptySub')) + '</p></div>';
    } else if (!selected) {
      html += posts.map(p => {
        const title = BlogStore.firstLine(p.text, 110) || t('blog.untitled');
        const remainder = p.text.trim().split(/\r?\n/).slice(1).join('\n').replace(/^\s*#[^\n]*$/gm, '');
        const summary = BlogStore.firstLine(remainder, 155);
        const path = '#yazi-' + encodeURIComponent(p.id);
        return '<article class="bl-card"><div class="bp-when"><time datetime="' + esc(p.date) + '">' + esc(BlogStore.formatStamp(p.date, lang)) +
          '</time><span class="bp-read">' + esc(t('blog.read').replace('{n}', readMins(p.text))) + '</span></div>' +
          '<h3><a href="' + esc(path) + '">' + esc(title) + '</a></h3>' + (summary ? '<p>' + esc(summary) + '</p>' : '') +
          tagRow(p) + '<a class="bl-read" href="' + esc(path) + '" aria-label="' + esc(t('blog.readPost') + ': ' + title) + '">' +
          esc(t('blog.readPost')) + ' <span aria-hidden="true">→</span></a></article>';
      }).join('');
    } else {
      html += posts.map(p => '<article class="bp bl-reader" data-id="' + esc(p.id) + '"><div class="bp-meta"><span class="bp-when"><time datetime="' + esc(p.date) + '">' +
        esc(BlogStore.formatStamp(p.date, lang)) + '</time><span class="bp-read">' + esc(t('blog.read').replace('{n}', readMins(p.text))) + '</span></span><button class="bp-link" type="button" data-link="' + esc(p.id) + '">' + esc(t('blog.copy')) +
        '</button></div><div class="md">' + renderMarkdown(p.text) + '</div>' + tagRow(p) + '</article>').join('');
    }
    list.innerHTML = html;
    $$('.bp', list).forEach(addToc);
    if (curFolder === 'blog' && curApp) { showPart($('#blog'), curApp); if (target) focusTarget(); }
    if (curApp === 'hepsi' && !all.length) $('#bl-tools').hidden = true;
    const readerNav = $('#bl-reader-nav');
    readerNav.setAttribute('data-part', selected || '_reader');
    readerNav.hidden = !selected;
    renderHome();
    if (curFolder === 'blog' && !curApp && !tbFolder.hidden) renderFolder();
  }
  $('#post-list').addEventListener('click', e => {
    if (e.target.closest('[data-blog-retry]')) loadPosts();
    if (e.target.closest('[data-blog-clear]')) {
      blogQ = ''; blogTag = ''; $('#bl-ara').value = '';
      renderBlog(); focusQ($('#bl-ara'));
    }
  });
  /* blog: okuma süresi (dakikada 200 sözcük) ve 3 ya da daha çok ara başlıklı yazıda içindekiler */
  const readMins = s => Math.max(1, Math.round(String(s || '').split(/\s+/).filter(Boolean).length / 200));
  const tocHeads = art => { const md = $('.md', art), hs = $$('.md h2, .md h3', art); return md && hs[0] && md.firstElementChild === hs[0] ? hs.slice(1) : hs; };
  function addToc(art) {
    const hs = tocHeads(art);
    if (hs.length < 3) return;
    const box = document.createElement('details'); box.className = 'bp-toc';
    const sum = document.createElement('summary'); sum.textContent = t('blog.toc'); box.appendChild(sum);
    const ol = document.createElement('ol');
    hs.forEach((h, i) => {
      const li = document.createElement('li'); if (h.tagName === 'H3') li.className = 'sub';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bp-tocl'; b.setAttribute('data-toc', i); b.textContent = h.textContent;
      li.appendChild(b); ol.appendChild(li);
    });
    box.appendChild(ol);
    art.insertBefore(box, $('.md', art));
  }
  $('#post-list').addEventListener('click', e => {
    const b = e.target.closest('.bp-tocl'); if (!b) return;
    const h = tocHeads(b.closest('.bp'))[+b.getAttribute('data-toc')]; if (!h) return;
    tbView.scrollTop = h.getBoundingClientRect().top - tbView.getBoundingClientRect().top + tbView.scrollTop - 12;
    h.setAttribute('tabindex', '-1'); focusQ(h);
  });
  /* blog: etiketler ve arama */
  let blogQ = '', blogTag = '';
  const tagRow = p => {
    const tg = BlogStore.tags(p.text);
    return tg.length ? '<p class="bp-tags">' + tg.map(x => '<button class="bp-tag" type="button" data-tag="' + esc(x) + '">#' + esc(x) + '</button>').join('') + '</p>' : '';
  };
  function renderBlogTools(all, shown, filtering) {
    const box = $('#bl-etiketler'), inp = $('#bl-ara'), out = $('#bl-sonuc');
    inp.placeholder = t('blog.search');
    const count = Object.create(null);
    all.forEach(p => BlogStore.tags(p.text).forEach(x => { count[x] = (count[x] || 0) + 1; }));
    const names = Object.keys(count).sort((a, b) => count[b] - count[a] || a.localeCompare(b, 'tr'));
    if (blogTag && names.indexOf(blogTag) < 0) names.unshift(blogTag);
    box.innerHTML = names.length ? '<button class="bl-tag" type="button" data-tag="" aria-pressed="' + (!blogTag) + '">' + esc(t('blog.allTags')) + '</button>' +
      names.map(x => '<button class="bl-tag" type="button" data-tag="' + esc(x) + '" aria-pressed="' + (x === blogTag) + '">#' + esc(x) + '<small>' + (count[x] || 0) + '</small></button>').join('') : '';
    out.textContent = all.length ? (filtering ? shown.length + ' / ' + all.length : all.length) + ' ' + t('blog.posts') : '';
  }
  function setBlogTag(tag) {
    blogTag = blogTag === tag ? '' : tag;
    if (curApp !== 'hepsi') { setHash('blog/hepsi'); openApp('blog', 'hepsi'); }
    else {
      const focusTag = document.activeElement && document.activeElement.matches('.bl-tag,.bp-tag');
      renderBlog();
      if (focusTag) focusQ($('#bl-etiketler .bl-tag[aria-pressed="true"]'));
    }
  }
  $('#bl-ara').addEventListener('input', e => { blogQ = e.target.value; renderBlog(); });
  $('#bl-ara').addEventListener('keydown', e => { if (e.key === 'Escape' && blogQ) { e.stopPropagation(); e.target.value = ''; blogQ = ''; renderBlog(); } });
  $('#bl-etiketler').addEventListener('click', e => { const b = e.target.closest('[data-tag]'); if (b) setBlogTag(b.getAttribute('data-tag')); });
  $('#post-list').addEventListener('click', e => { const b = e.target.closest('.bp-tag'); if (b) setBlogTag(b.getAttribute('data-tag')); });
  function focusTarget() {
    const el = $$('#post-list .bp').find(a => a.getAttribute('data-id') === target);
    if (!el) return;
    const top = el.getBoundingClientRect().top - tbView.getBoundingClientRect().top + tbView.scrollTop - 12;
    tbView.scrollTop = top;
    el.classList.remove('hl'); void el.offsetWidth; el.classList.add('hl');
  }
  $('#post-list').addEventListener('click', e => {
    const b = e.target.closest('[data-link]'); if (!b) return;
    const url = location.origin + location.pathname + '#yazi-' + encodeURIComponent(b.getAttribute('data-link'));
    try { navigator.clipboard.writeText(url).then(() => { b.textContent = t('blog.copied'); setTimeout(() => { b.textContent = t('blog.copy'); }, 1600); }, () => {}); } catch (x) { /* yok */ }
  });
  const trap = (box, e) => {
    if (e.key !== 'Tab') return;
    const f = $$('a[href],button:not([disabled]),input,textarea,[tabindex]:not([tabindex="-1"])', box).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };

  /* ---------- duyuru bandı ---------- */
  const track = $('#tick-track'), tview = $('#tick-view');
  function renderTicker() {
    const items = BlogStore.tickerItems(POSTS, t('tick.new'), [t('tick.d1'), t('tick.d2'), t('tick.d3')]);
    const one = items.map(it => it.id
      ? '<a class="tick-it" href="#yazi-' + esc(it.id) + '">' + esc(it.text) + '</a>'
      : '<span class="tick-it">' + esc(it.text) + '</span>').join('');
    track.style.display = 'flex';
    track.innerHTML = '<div class="tick-set" style="display:flex">' + one + '</div>';
    const setW = track.firstChild.scrollWidth || 1;
    const reps = Math.max(1, Math.ceil((tview.clientWidth || 800) / setW));
    const set = '<div class="tick-set" style="display:flex">' + one.repeat(reps) + '</div>';
    track.innerHTML = set + set.replace('class="tick-set"', 'class="tick-set" aria-hidden="true"');
    $$('.tick-set[aria-hidden] a', track).forEach(a => a.setAttribute('tabindex', '-1'));
    track.style.setProperty('--tick-dur', Math.max(24, (setW * reps) / 36) + 's');
    /* Kilitliyken yalnızca sayı. Başlıklar tabletin ana ekranında, kilit açılınca görünür. */
    const summary = $('#tb-notes'), list = $('#tb-note-list');
    const n = new Intl.NumberFormat(loc()).format(items.length);
    const msg = t(items.length === 1 ? 'lock.notesOne' : 'lock.notesMany').replace('{n}', n);
    if (summary.textContent !== msg) summary.textContent = msg;
    $('#tb-note-count').textContent = n;
    const fallback = POSTS.length ? null : ['#projeler/codlab', '#projeler/quatro', '#iletisim'];
    const links = items.map((it, i) => {
      const href = it.id ? '#yazi-' + it.id : (fallback ? fallback[i] : '');
      return '<li>' + (href ? '<a href="' + esc(href) + '">' + esc(it.text) + '</a>' : '<span>' + esc(it.text) + '</span>') + '</li>';
    }).join('');
    if (list.dataset.markup !== links) { list.innerHTML = links; list.dataset.markup = links; }
  }
  window.addEventListener('resize', () => { clearTimeout(renderTicker.tm); renderTicker.tm = setTimeout(renderTicker, 250); });

  /* ---------- sahibine özel terminal (#terminal): parmak izi ya da şifreyle giriş ---------- */
  const term = $('#term');
  let termBuilt = false, termOpen = false, termOpener = null, myPosts = [], greeted = false, registered = null, auth = { passkey: null, password: null };
  const errMsg = e => t('term.err.' + ((e && e.code) || 'http'));
  const FP_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M32 8c-11 0-20 7-22 17"/><path d="M54 25C52 15 43 8 32 8"/><path d="M18 46c-3-5-4-10-4-15 0-10 8-17 18-17s18 7 18 17"/><path d="M50 38c-1 6-3 11-6 15"/><path d="M24 54c-3-5-4-11-4-17 0-7 5-12 12-12s12 5 12 12c0 3 0 6-1 9"/><path d="M40 52c2-5 3-10 3-15"/><path d="M30 57c-3-6-4-13-4-20 0-3 3-6 6-6s6 3 6 6c0 8-2 15-5 21"/><path d="M32 37c0 8-1 15-4 22"/></svg>';

  function log(text, cls) {
    if (cls !== 'ok' && cls !== 'err') return;
    const m = $('#term-msg'); if (!m) return;
    m.className = 'term-msg ' + cls;
    m.textContent = text.replace(/^\[ ?(OK|HATA) ?\] /, '');
  }
  /* açılışta terminal satırları yazılır, sonra yalnızca kilit ekranı kalır */
  function playIntro(done) {
    const box = $('#term-log');
    const lines = [['$ ssh geylani@blog', 'cmd'], [t('term.intro.conn'), 'dim'], ['[ OK ] ' + t('term.intro.ready'), 'ok']];
    if (reduced) { box.hidden = true; done(); return; }
    box.hidden = false; box.classList.remove('gone'); box.innerHTML = ''; term.classList.add('intro');
    let i = 0;
    const next = () => {
      if (!termOpen) { box.hidden = true; term.classList.remove('intro'); done(); return; }
      if (i < lines.length) {
        const p = document.createElement('p'); p.className = lines[i][1]; p.textContent = lines[i][0];
        box.appendChild(p); i++; setTimeout(next, i === lines.length ? 700 : 450); return;
      }
      box.classList.add('gone');
      setTimeout(() => { box.hidden = true; term.classList.remove('intro'); done(); }, 350);
    };
    next();
  }
  function buildTerm() {
    term.innerHTML = '<div class="term-win"><div class="term-bar"><i></i><i></i><i></i><span>geylani@blog: ~</span>' +
      '<button class="mini" id="term-close" type="button">' + esc(t('term.close')) + '</button></div><div class="term-scroll">' +
      '<div class="term-log" id="term-log" aria-hidden="true"></div>' +
      '<p class="term-msg" id="term-msg" role="status" aria-live="polite"></p>' +
      '<div class="tform fp-login" id="login-form" hidden>' +
      '<button class="fp-btn" id="fp-btn" type="button">' + FP_SVG + '<span id="fp-lbl">' + esc(t('term.fp.login')) + '</span></button>' +
      '<p class="mut fp-note" id="fp-note"></p>' +
      '<form class="pw-form" id="pw-form" autocomplete="on"><input type="text" name="username" value="geylani" autocomplete="username" hidden>' +
      '<label class="sr" for="pw-in" id="pw-lbl">' + esc(t('term.pw.label')) + '</label>' +
      '<input class="tin" id="pw-in" type="password" autocomplete="current-password" maxlength="200" spellcheck="false" placeholder="' + esc(t('term.pw.label')) + '">' +
      '<input class="tin" id="pw-in2" type="password" autocomplete="new-password" maxlength="200" spellcheck="false" hidden aria-label="' + esc(t('term.pw.again')) + '" placeholder="' + esc(t('term.pw.again')) + '">' +
      '<button class="tbtn" id="pw-btn" type="submit">' + esc(t('term.pw.login')) + '</button>' +
      '<p class="mut fp-note" id="pw-note"></p></form></div>' +
      '<form class="tform" id="compose-form" hidden><label class="pl" for="post-text">$ nano yeni-yazi.md</label>' +
      '<textarea class="tarea" id="post-text" placeholder="' + esc(t('term.placeholder')) + '"></textarea>' +
      '<div class="trow"><label class="tchk"><input type="checkbox" id="post-announce"><span>' + esc(t('term.announce')) + '</span></label>' +
      '<span class="sp" id="post-count">0 ' + esc(t('term.chars')) + '</span></div>' +
      '<div class="trow"><button class="tbtn" id="share-btn" type="submit">' + esc(t('term.share')) + '</button>' +
      '<button class="tbtn ghost" id="note-btn" type="button">' + esc(t('term.note')) + '</button>' +
      '<button class="tbtn ghost" id="addkey-btn" type="button">' + esc(t('term.fp.add')) + '</button>' +
      '<button class="tbtn ghost" id="setpw-btn" type="button" aria-expanded="false" aria-controls="setpw-form">' + esc(t('term.pw.set')) + '</button>' +
      '<button class="tbtn warn" id="logout-btn" type="button">' + esc(t('term.logout')) + '</button></div>' +
      '<p class="t-h">$ ls ~/paylasimlar · ' + esc(t('term.recent')) + '</p><ul class="mine" id="my-posts"></ul></form>' +
      '<form class="tform" id="setpw-form" hidden autocomplete="on"><input type="text" name="username" value="geylani" autocomplete="username" hidden>' +
      '<label class="pl" for="np-in">$ passwd · ' + esc(t('term.pw.setIntro')) + '</label>' +
      '<input class="tin" id="np-in" type="password" autocomplete="new-password" maxlength="200" spellcheck="false" placeholder="' + esc(t('term.pw.new')) + '">' +
      '<input class="tin" id="np-in2" type="password" autocomplete="new-password" maxlength="200" spellcheck="false" placeholder="' + esc(t('term.pw.again')) + '" aria-label="' + esc(t('term.pw.again')) + '">' +
      '<div class="trow"><button class="tbtn" type="submit">' + esc(t('term.pw.save')) + '</button><button class="tbtn warn" id="setpw-cancel" type="button">' + esc(t('term.pw.cancel')) + '</button></div></form>' +
      '</div></div>';
    termBuilt = true;

    $('#term-close').addEventListener('click', () => closeTerm(false));
    term.addEventListener('keydown', e => trap(term, e));
    $('#fp-btn').addEventListener('click', doLogin);
    $('#pw-form').addEventListener('submit', e => { e.preventDefault(); doPwLogin(); });
    $('#setpw-btn').addEventListener('click', () => toggleSetPw());
    $('#setpw-cancel').addEventListener('click', () => toggleSetPw(false));
    $('#setpw-form').addEventListener('submit', e => { e.preventDefault(); doSetPw(); });
    $('#compose-form').addEventListener('submit', e => { e.preventDefault(); doPublish('post'); });
    $('#note-btn').addEventListener('click', () => doPublish('note'));
    $('#addkey-btn').addEventListener('click', addDevice);
    $('#logout-btn').addEventListener('click', () => { PasskeyBlog.logout(); log('$ logout', 'dim'); showLogin(); });
    const area = $('#post-text');
    area.addEventListener('input', () => { $('#post-count').textContent = area.value.length + ' ' + t('term.chars'); });
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doPublish('post'); } });
    $('#my-posts').addEventListener('click', onDelete);
  }
  /* İki yol da açık: parmak izi çalışmazsa şifre, şifre unutulursa parmak izi. */
  function setFpLabel() {
    const lbl = $('#fp-lbl'), note = $('#fp-note'); if (!lbl) return;
    const setup = registered === false, fpOk = PasskeyBlog.supported();
    lbl.textContent = t(setup ? 'term.fp.setup' : 'term.fp.login');
    note.textContent = !fpOk ? t('term.err.unsupported') + ' ' + t('term.pw.useInstead')
      : setup ? t('term.auth.first')
      : auth.passkey === false ? t('term.fp.noneYet') : '';
    $('#fp-btn').hidden = !fpOk || (!setup && auth.passkey === false);
    const pwSetup = setup, pwNone = !setup && auth.password === false;
    $('#pw-lbl').textContent = t(pwSetup ? 'term.pw.setLabel' : 'term.pw.label');
    $('#pw-in').placeholder = t(pwSetup ? 'term.pw.setLabel' : 'term.pw.label');
    $('#pw-in').autocomplete = pwSetup ? 'new-password' : 'current-password';
    $('#pw-in2').hidden = !pwSetup;
    $('#pw-btn').textContent = t(pwSetup ? 'term.pw.setFirst' : 'term.pw.login');
    $('#pw-in').disabled = pwNone; $('#pw-btn').disabled = pwNone;
    $('#pw-note').textContent = pwSetup ? t('term.pw.rule') : pwNone ? t('term.pw.noneYet') : '';
  }
  function applyStatus(s) { registered = !!s.registered; auth.passkey = !!s.passkey; auth.password = !!s.password; }
  function showLogin() {
    $('#login-form').hidden = false; $('#compose-form').hidden = true; $('#setpw-form').hidden = true; setFpLabel();
    if ($('#term-msg').classList.contains('ok')) $('#term-msg').textContent = '';
    focusQ($('#fp-btn').hidden ? $('#pw-in') : $('#fp-btn'));
    PasskeyBlog.status().then(s => { applyStatus(s); setFpLabel(); }).catch(e => log('[HATA] ' + errMsg(e), 'err'));
  }
  function showCompose() { $('#login-form').hidden = true; $('#compose-form').hidden = false; $('#setpw-form').hidden = true; $('#pw-in').value = ''; $('#pw-in2').value = ''; $('#post-text').focus(); renderMine(); updateAuthBtns(); }
  function updateAuthBtns() {
    const b = $('#setpw-btn'); if (!b) return;
    b.textContent = t(auth.password ? 'term.pw.change' : 'term.pw.set');
    $('#addkey-btn').hidden = !PasskeyBlog.supported();
  }
  function showPanel() {
    if (!PasskeyBlog.session.get()) { showLogin(); return; }
    PasskeyBlog.status().then(s => { applyStatus(s); if (s.session) { showCompose(); refreshMine(); } else { PasskeyBlog.session.clear(); showLogin(); } })
      .catch(e => { log('[HATA] ' + errMsg(e), 'err'); showLogin(); });
  }
  function setBusy(b) {
    $$('#compose-form button, #login-form button, #setpw-form button', term).forEach(x => { x.disabled = b; });
    if (!b && $('#pw-in')) setFpLabel();
  }
  function pwCheck(a, b) {
    if (a.length < 10) return 'weak';
    if (b !== undefined && a !== b) return 'mismatch';
    return '';
  }
  function doPwLogin() {
    const pw = $('#pw-in').value, setup = registered === false;
    if (setup) {
      const bad = pwCheck(pw, $('#pw-in2').value);
      if (bad) { log('[HATA] ' + t('term.err.' + bad), 'err'); $('#pw-in').classList.add('nope'); setTimeout(() => $('#pw-in').classList.remove('nope'), 300); return; }
    } else if (!pw) { $('#pw-in').focus(); return; }
    log(setup ? '$ passwd --first' : '$ login --password', 'dim');
    setBusy(true);
    (setup ? PasskeyBlog.setPassword(pw) : PasskeyBlog.pwLogin(pw)).then(() => {
      if (setup) { registered = true; auth.password = true; }
      $('#pw-in').value = ''; $('#pw-in2').value = '';
      log('[ OK ] ' + t(setup ? 'term.pw.saved' : 'term.ok'), 'ok');
      showCompose(); refreshMine();
    }).catch(e => {
      log('[HATA] ' + errMsg(e), 'err');
      if (e && e.code === 'password') { $('#pw-in').select(); $('#pw-in').classList.add('nope'); setTimeout(() => $('#pw-in').classList.remove('nope'), 300); }
    }).then(() => setBusy(false));
  }
  function toggleSetPw(force) {
    const f = $('#setpw-form'), open = force === undefined ? f.hidden : force;
    f.hidden = !open; $('#setpw-btn').setAttribute('aria-expanded', String(open));
    if (open) { $('#np-in').value = ''; $('#np-in2').value = ''; $('#np-in').focus(); } else $('#setpw-btn').focus();
  }
  function doSetPw() {
    const a = $('#np-in').value, bad = pwCheck(a, $('#np-in2').value);
    if (bad) { log('[HATA] ' + t('term.err.' + bad), 'err'); return; }
    log('$ passwd', 'dim'); setBusy(true);
    PasskeyBlog.setPassword(a).then(() => {
      auth.password = true; log('[ OK ] ' + t('term.pw.saved'), 'ok'); toggleSetPw(false); updateAuthBtns();
    }).catch(e => { log('[HATA] ' + errMsg(e), 'err'); onAuthFail(e); }).then(() => setBusy(false));
  }

  function openTerm() {
    if (!termBuilt) buildTerm();
    if (!termOpen) { termOpener = document.activeElement; term.hidden = false; termOpen = true; document.body.style.overflow = 'hidden'; }
    if (!greeted) { greeted = true; playIntro(showPanel); }
    else showPanel();
  }
  function closeTerm(fromRoute) {
    if (!termOpen) return;
    term.hidden = true; termOpen = false; document.body.style.overflow = '';
    if (!fromRoute && location.hash === '#terminal') clearHash();
    if (termOpener && termOpener.focus) termOpener.focus();
  }

  function doLogin() {
    const first = registered === false;
    log(first ? '$ passkey --register' : '$ passkey --login', 'dim'); log(t('term.fp.wait'), 'dim');
    setBusy(true); $('#fp-btn').classList.add('scan');
    (first ? PasskeyBlog.register(navigator.platform || '') : PasskeyBlog.login()).then(() => {
      registered = true; auth.passkey = true;
      log('[ OK ] ' + t(first ? 'term.fp.added' : 'term.ok'), 'ok');
      showCompose(); refreshMine();
    }).catch(e => { log('[HATA] ' + errMsg(e), 'err'); }).then(() => { setBusy(false); const b = $('#fp-btn'); if (b) b.classList.remove('scan'); });
  }
  function addDevice() {
    log('$ passkey --add', 'dim'); log(t('term.fp.wait'), 'dim');
    setBusy(true);
    PasskeyBlog.register(navigator.platform || '').then(() => { auth.passkey = true; log('[ OK ] ' + t('term.fp.added'), 'ok'); })
      .catch(e => { log('[HATA] ' + errMsg(e), 'err'); onAuthFail(e); }).then(() => setBusy(false));
  }
  function onAuthFail(e) { if (e && (e.code === 'auth' || e.code === 'locked')) { PasskeyBlog.session.clear(); showLogin(); } }
  function refreshMine() {
    PasskeyBlog.readPosts().then(list => {
      myPosts = BlogStore.normalizePosts(list); POSTS = merge(myPosts); postsState = 'ok';
      renderMine(); renderBlog(); renderTicker();
    }).catch(e => log('[HATA] ' + errMsg(e), 'err'));
  }
  function renderMine() {
    const ul = $('#my-posts'); if (!ul) return;
    ul.innerHTML = myPosts.length ? myPosts.slice(0, 20).map(p => '<li><span>' + esc(BlogStore.firstLine(p.text, 70)) + '<br><small>' +
      esc(BlogStore.formatStamp(p.date, lang)) + (p.kind === 'note' ? ' · ' + esc(t('term.kindNote')) : '') + '</small></span>' +
      '<button class="tbtn warn" type="button" data-del="' + esc(p.id) + '">' + esc(t('term.del')) + '</button></li>').join('')
      : '<li class="mut">' + esc(t('term.none')) + '</li>';
  }
  function doPublish(kind) {
    const area = $('#post-text');
    if (!PasskeyBlog.session.get()) { showLogin(); return; }
    if (!area.value.trim()) { log('[HATA] ' + t('term.empty'), 'err'); return; }
    log('$ publish "' + BlogStore.firstLine(area.value, 40) + '"', 'dim');
    log(t('term.sending'), 'dim');
    setBusy(true);
    PasskeyBlog.create(area.value, kind, kind === 'note' || $('#post-announce').checked).then(post => {
      localAdds = localAdds.concat([post]);
      myPosts = BlogStore.normalizePosts([post].concat(myPosts));
      POSTS = merge(myPosts); postsState = 'ok';
      area.value = ''; $('#post-count').textContent = '0 ' + t('term.chars'); $('#post-announce').checked = false;
      renderMine(); renderBlog(); renderTicker();
      log('[ OK ] ' + t('term.done') + ' (' + BlogStore.formatStamp(post.date, lang) + ')', 'ok');
    }).catch(e => { log('[HATA] ' + errMsg(e), 'err'); onAuthFail(e); }).then(() => setBusy(false));
  }
  function onDelete(e) {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (!b.dataset.arm) {
      b.dataset.arm = '1'; b.textContent = t('term.confirmDel');
      setTimeout(() => { if (b.isConnected) { delete b.dataset.arm; b.textContent = t('term.del'); } }, 4000);
      return;
    }
    const id = b.getAttribute('data-del');
    setBusy(true); b.disabled = true;
    PasskeyBlog.remove(id).then(() => {
      localDels.add(id); localAdds = localAdds.filter(p => p.id !== id);
      myPosts = myPosts.filter(p => p.id !== id); POSTS = merge(myPosts);
      renderMine(); renderBlog(); renderTicker();
      log('[ OK ] ' + t('term.deleted'), 'ok');
    }).catch(err => { log('[HATA] ' + errMsg(err), 'err'); onAuthFail(err); }).then(() => setBusy(false));
  }

  /* ---------- yönlendirme ---------- */
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'terminal') { openTerm(); return; }
    closeTerm(true);
    const parts = h.split('/');
    if (parts[0] === 'araclar' || isHomeApp(h)) {
      const app = isHomeApp(h) ? h : (isHomeApp(parts[1]) ? parts[1] : '');
      if (parts[0] === 'araclar') history.replaceState(null, '', '#' + (app || 'tablet'));
      if (app) { unlock(tbLock, tbScreen); openApp(app, app, true); }
      else { goHome(); showTablet(); }
      return;
    }
    if (h.indexOf('yazi-') === 0) { unlock(tbLock, tbScreen); target = h.slice(5); openApp('blog', target, true); return; }
    if (FOLDERS.indexOf(parts[0]) >= 0) {
      unlock(tbLock, tbScreen);
      if (parts[1]) { if (curApp !== parts[1]) target = null; openApp(parts[0], parts[1], true); } else openFolder(parts[0], true);
      return;
    }
    if (h === 'tablet') { goHome(); showTablet(); return; }
    if (!h) goHome();
  }
  window.addEventListener('hashchange', () => { $('#bar').classList.remove('open'); route(); });
  document.addEventListener('keydown', e => {
    if (gamesOpen && Games.resultOpen()) return;
    if (e.key !== 'Escape') { if (gamesOpen && tabletInView()) Games.key(e); return; }
    if (termOpen) closeTerm(false); else if ((curApp || curFolder) && tablet.contains(document.activeElement)) goBack();
  });

  /* ---------- TablePay demosu ---------- */
  const ITEMS = { tr: [['Latte', 2, 70], ['Cheesecake', 1, 120], ['Tost', 1, 110], ['Limonata', 1, 90]], en: [['Latte', 2, 70], ['Cheesecake', 1, 120], ['Toast', 1, 110], ['Lemonade', 1, 90]] };
  const TOTAL = ITEMS.tr.reduce((sum, [, qty, unit]) => sum + qty * unit * 100, 0);
  const MY_ITEMS = (ITEMS.tr[1][2] + ITEMS.tr[0][2]) * 100;
  const TP = { step: 0, amt: TOTAL, code: '' };
  const evenShares = (total, count) => Array.from({ length: count }, (_, i) => Math.floor(total / count) + (i < total % count ? 1 : 0));
  function customCents(input) {
    const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(input.trim());
    if (!match) return null;
    const cents = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
    return cents >= 1 && cents <= TOTAL ? cents : null;
  }
  const money = v => { try { return new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol' }).format(v / 100); } catch (e) { return (v / 100).toFixed(2) + ' TL'; } };
  const LOCK = '<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>';
  const CHECK = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#2F7D55"/><path d="M24 41l11 11 21-23" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function renderPhone() {
    let body = '';
    if (TP.step === 0) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.bill')) + '</p><ul class="ph-items">' +
        ITEMS[lang].map(i => '<li><span>' + i[1] + '× ' + esc(i[0]) + '</span><b>' + money(i[1] * i[2] * 100) + '</b></li>').join('') +
        '</ul><div class="ph-total"><span>' + esc(t('tp.m.total')) + '</span><b>' + money(TOTAL) + '</b></div>' +
        '<button class="ph-btn" type="button" data-go="1">' + esc(t('tp.m.split')) + '</button></div>';
    } else if (TP.step === 1) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.how')) + '</p><div class="ph-opts">' +
        [['all', TOTAL], ['mine', MY_ITEMS]].map(([key, cents]) =>
          '<button class="ph-opt" type="button" data-amt="' + cents + '"><span>' + esc(t('tp.m.' + key)) + '</span><b>' + money(cents) + '</b></button>').join('') +
        '<button class="ph-opt" type="button" data-go="4">' + esc(t('tp.m.equal')) + '</button>' +
        '<button class="ph-opt" type="button" data-go="5">' + esc(t('tp.m.custom')) + '</button></div></div>';
    } else if (TP.step === 4) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.equal')) + '</p><p>' +
        esc(t('tp.m.total')) + ': <b>' + money(TOTAL) + '</b></p><div class="ph-opts">' +
        evenShares(TOTAL, 3).map((cents, i) => '<button class="ph-opt" type="button" data-amt="' + cents +
          '"><span>' + esc(t('tp.m.person').replace('{n}', i + 1)) + '</span><b>' + money(cents) + '</b></button>').join('') +
        '</div><button class="ph-btn ghost" type="button" data-go="1">' + esc(t('tp.m.back')) + '</button></div>';
    } else if (TP.step === 5) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.custom')) + '</p>' +
        '<form id="tp-custom" novalidate><label for="tp-amount">' + esc(t('tp.m.amount')) + '</label>' +
        '<input id="tp-amount" type="text" inputmode="decimal" autocomplete="off" aria-describedby="tp-error" maxlength="7">' +
        '<p id="tp-error" role="alert"></p><button class="ph-btn" type="submit">' + esc(t('tp.m.continue')) + '</button></form>' +
        '<button class="ph-btn ghost" type="button" data-go="1">' + esc(t('tp.m.back')) + '</button></div>';
    } else if (TP.step === 2) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.share')) + '</p><p class="ph-amt">' + money(TP.amt) + '</p>' +
        '<div class="ph-card"><span>' + LOCK + esc(t('tp.m.secure')) + '</span><span class="ph-cardnum">•••• •••• •••• 4242</span><span>3D Secure</span></div>' +
        '<button class="ph-btn" type="button" data-go="3">' + esc(t('tp.m.pay')) + '</button></div>';
    } else {
      body = '<div class="ph-body"><div class="ph-done">' + CHECK + '<p class="ph-h">' + esc(t('tp.m.paid')) + '</p><p>' + money(TP.amt) + '</p>' +
        '<p class="ph-code">' + esc(t('tp.m.code')) + ': <b>' + esc(TP.code) + '</b></p></div>' +
        '<button class="ph-btn ghost" type="button" data-go="0">' + esc(t('tp.m.again')) + '</button></div>';
    }
    $('#tp-phone').innerHTML = '<div class="ph-top"><span class="ph-brand">TablePay</span><span class="ph-table">' + esc(t('tp.m.table')) +
      '</span></div><p class="ph-demo">' + esc(t('tp.m.demo')) + '</p>' + body;
  }
  $('#tp-phone').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-amt')) { TP.amt = Number(b.getAttribute('data-amt')); TP.step = 2; }
    else if (b.hasAttribute('data-go')) {
      TP.step = Number(b.getAttribute('data-go'));
      if (TP.step === 3) { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; TP.code = Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join(''); }
    } else return;
    renderPhone();
    const nb = $('#tp-phone input, #tp-phone button'); if (nb && e.detail === 0) nb.focus();
  });
  $('#tp-phone').addEventListener('submit', e => {
    if (e.target.id !== 'tp-custom') return;
    e.preventDefault();
    const input = $('#tp-amount'), cents = customCents(input.value);
    if (cents === null) {
      input.setAttribute('aria-invalid', 'true');
      $('#tp-error').textContent = t('tp.m.invalid').replace('{max}', money(TOTAL));
      input.focus();
      return;
    }
    TP.amt = cents;
    TP.step = 2;
    renderPhone();
    $('#tp-phone button')?.focus();
  });

  /* ---------- uygulama ekranları (QuaTro, Codlab) ---------- */
  $$('.app-view').forEach(view => {
    const main = $('.app-main', view), cap = $('.app-cap', view), ths = $$('.app-th', view);
    let cur = 0, timer = null, seen = false;
    const show = (i, user) => {
      cur = (i + ths.length) % ths.length;
      const b = ths[cur], key = b.getAttribute('data-cap');
      ths.forEach((x, j) => { x.classList.toggle('on', j === cur); x.setAttribute('aria-selected', j === cur ? 'true' : 'false'); });
      main.src = b.getAttribute('data-src');
      main.setAttribute('data-i18n-alt', key); main.alt = t(key);
      cap.setAttribute('data-i18n', key); cap.textContent = t(key);
      if (user) stop();
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const start = () => { if (!reduced && !timer) timer = setInterval(() => show(cur + 1), 4200); };
    ths.forEach((b, i) => b.addEventListener('click', () => show(i, true)));
    $('.app-thumbs', view).addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); show(cur + (e.key === 'ArrowRight' ? 1 : -1), true); ths[cur].focus();
    });
    view.addEventListener('pointerenter', stop);
    view.addEventListener('pointerleave', () => { if (seen) start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { seen = true; start(); } else stop(); }), { threshold: .4 }).observe(view);
    }
  });

  /* ---------- bölüm dersleri ---------- */
  function renderCourses() {
    if (typeof COURSES === 'undefined' || !$('#crs-now')) return;
    const li = c => '<li><code>' + esc(c.c) + '</code><span>' + esc(pick(c)) + (c.el ? ' <em>' + esc(t('crs.elective')) + '</em>' : '') + '</span></li>';
    $('#crs-now').innerHTML = COURSES.now.map(li).join('');
    $('#crs-done').innerHTML = COURSES.done.map(li).join('');
    $('#crs-learned').innerHTML = COURSES.learned.map(x => '<span class="lchip">' + esc(typeof x === 'string' ? x : pick(x)) + '</span>').join('');
  }

  /* ---------- galeri ---------- */
  const rsTrack = $('#rs-track');
  const slide = dir => rsTrack.scrollBy({ left: dir * Math.max(rsTrack.clientWidth * .8, 180), behavior: reduced ? 'auto' : 'smooth' });
  $('#rs-prev').addEventListener('click', () => slide(-1));
  $('#rs-next').addEventListener('click', () => slide(1));
  rsTrack.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); slide(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); slide(-1); } });

  /* ---------- zaman çizelgesi ---------- */
  function placeTimeline() {
    const s = Date.parse('2025-09-15'), e = Date.parse('2027-06-15'), now = Date.now();
    const pct = d => Math.max(0, Math.min(100, (d - s) / (e - s) * 100));
    const md = d => { try { return new Intl.DateTimeFormat(loc(), { month: 'long', year: 'numeric' }).format(d); } catch (x) { return ''; } };
    $$('#tl [data-when]').forEach(m => {
      const w = m.getAttribute('data-when') === 'today' ? now : Date.parse(m.getAttribute('data-when'));
      m.style.left = pct(w) + '%';
      $('em', m).textContent = md(new Date(w));
    });
    $('#tl-fill').style.width = pct(now) + '%';
  }

  /* ---------- iletişim ---------- */
  const status = $('#copy-status');
  function bindCopy(scope) {
    $$('[data-copy]', scope).forEach(b => b.addEventListener('click', () => {
      const show = msg => { b.textContent = msg; status.textContent = msg; setTimeout(() => { b.textContent = t('contact.copy'); }, 1800); };
      try { navigator.clipboard.writeText(b.getAttribute('data-copy')).then(() => show(t('contact.copied')), () => show(t('contact.copyFail'))); }
      catch (e) { show(t('contact.copyFail')); }
    }));
  }
  bindCopy(document);
  $('#phone-btn').addEventListener('click', () => {
    const n = '51 94 477 3350'.split('').reverse().join('');
    const slot = $('#phone-slot');
    slot.innerHTML = '<a href="tel:+9' + n.replace(/\s/g, '') + '">' + n + '</a><button class="mini" type="button" data-copy="' + n + '" data-i18n="contact.copy">' + esc(t('contact.copy')) + '</button>';
    bindCopy(slot);
    $('a', slot).focus();
  });

  /* ---------- hakkımda: büyüteç, Linux masaüstü, kurulum animasyonu ---------- */
  {
    const sahne = $('#ab-sahne'), app = $('#ab-app'), out = $('#ab-out'), kapat = $('#ab-kapat');
    const desk = $('#ab-pencere'), reader = $('#ab-oku');
    const themeButtons = $$('[data-ab-theme]', desk), viewButtons = $$('[data-ab-view]', desk);
    const setTheme = (id, remember) => {
      if (!themeButtons.some(b => b.dataset.abTheme === id)) id = 'dark';
      desk.dataset.theme = id;
      themeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.abTheme === id)));
      if (remember) store('gk_about_theme', id);
    };
    setTheme(store('gk_about_theme'), false);
    themeButtons.forEach(b => b.addEventListener('click', () => setTheme(b.dataset.abTheme, true)));
    const setView = (read) => {
      sahne.classList.toggle('oku', read);
      reader.inert = !read;
      viewButtons.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.abView === 'reader') === read)));
    };
    setView(false);
    let timers = [], running = false;
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
    const clear = () => { timers.forEach(clearTimeout); timers = []; running = false; };
    const steps = () => [
      ['cmd', 'whoami'], ['out', 'geylani karagenç'],
      ['cmd', 'sudo apt install ' + (lang === 'tr' ? 'hakkimda' : 'about-me')], ['out', t('about.i1'), 'dim'], ['out', t('about.i2'), 'dim'], ['bar'], ['out', t('about.i3'), 'dim'],
      ['cmd', 'cat hedef.txt'], ['out', t('about.goal')],
      ['cmd', 'ls ~/simdi'], ['out', t('about.now')],
      ['cmd', 'echo $ACIK'], ['out', t('about.open')],
      ['out', '[ OK ] ' + t('about.i4'), 'ok']
    ];
    const line = (cls) => { const p = document.createElement('span'); p.className = 'ab-l' + (cls ? ' ' + cls : ''); out.appendChild(p); return p; };
    const openReader = () => {
      running = false; setView(true);
      reader.setAttribute('tabindex', '-1');
      later(() => { if (sahne.classList.contains('acik') && sahne.classList.contains('oku') && !desk.contains(document.activeElement)) reader.focus({ preventScroll: true }); }, reduced ? 0 : 450);
    };
    const renderAll = () => {
      out.textContent = '';
      steps().forEach(st => {
        if (st[0] === 'cmd') line('cmd').innerHTML = '<b>$</b> ' + esc(st[1]);
        else if (st[0] === 'out') line(st[2]).textContent = st[1];
        else line('bar').textContent = '[####################] 100%';
      });
    };
    const play = () => {
      clear(); out.textContent = ''; running = true;
      if (reduced) { renderAll(); openReader(); return; }
      const list = steps(); let i = 0;
      const next = () => {
        if (!running) return;
        if (i >= list.length) { later(openReader, 500); return; }
        const st = list[i++];
        if (st[0] === 'cmd') {
          const el = line('cmd'); let c = 0;
          const type = () => { if (!running) return; c = Math.min(st[1].length, c + 2); el.innerHTML = '<b>$</b> ' + esc(st[1].slice(0, c)) + '<span class="caret"></span>'; if (c < st[1].length) later(type, 28); else { el.innerHTML = '<b>$</b> ' + esc(st[1]); later(next, 160); } };
          type();
        } else if (st[0] === 'out') { line(st[1].indexOf('[ OK ]') === 0 ? 'ok' : st[2]).textContent = st[1]; later(next, 120); }
        else {
          const el = line('bar'); let pc = 0;
          const fill = () => { if (!running) return; pc = Math.min(100, pc + 5 + Math.floor(Math.random() * 9)); const n = Math.round(pc / 5); el.textContent = '[' + '#'.repeat(n) + '-'.repeat(20 - n) + '] ' + pc + '%'; if (pc < 100) later(fill, 45); else later(next, 160); };
          fill();
        }
        const term = $('#ab-term pre'); term.scrollTop = term.scrollHeight;
      };
      later(next, 650);
    };
    const setClock = () => { $('#ab-saat').textContent = new Date().toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }); };
    const open = () => {
      if (sahne.classList.contains('acik')) return;
      setClock(); setView(false); sahne.classList.add('acik'); app.setAttribute('aria-expanded', 'true'); play();
    };
    const close = () => {
      if (!sahne.classList.contains('acik')) return;
      clear(); sahne.classList.remove('acik'); setView(false); app.setAttribute('aria-expanded', 'false'); app.focus({ preventScroll: true });
    };
    app.addEventListener('click', () => (sahne.classList.contains('acik') ? close() : open()));
    kapat.addEventListener('click', close);
    viewButtons.forEach(b => b.addEventListener('click', () => {
      clear();
      renderAll();
      setView(b.dataset.abView === 'reader');
    }));
    $('#ab-term').addEventListener('click', () => { if (running) { clear(); renderAll(); openReader(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sahne.classList.contains('acik') && sahne.contains(document.activeElement)) close(); });
  }

  /* ---------- KVKK aydınlatma metni ---------- */
  {
    const dlg = $('#kvkk-dlg'), btn = $('#kvkk-ac');
    const show = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); $('#kvkk-kapat').focus(); };
    const hide = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
    btn.addEventListener('click', show);
    $('#kvkk-kapat').addEventListener('click', hide);
    dlg.addEventListener('click', e => { if (e.target === dlg) hide(); });
    dlg.addEventListener('close', () => btn.focus({ preventScroll: true }));
  }

  /* ---------- mobil menü ---------- */
  const bar = $('#bar'), menuBtn = $('#menu-btn');
  menuBtn.addEventListener('click', () => { const open = bar.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(open)); });
  $$('#nav-links a').forEach(a => a.addEventListener('click', () => { bar.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));

  /* ---------- başlat ---------- */
  $('#year').textContent = new Date().getFullYear();
  applyI18n();
  renderSkills();
  renderCourses();
  renderPhone();
  placeTimeline();
  updateClock();
  renderBlog();
  renderTicker();
  loadPosts();
  route();
  const h0 = location.hash.slice(1);
  if (h0 && h0 !== 'terminal' && h0 !== 'tablet' && !isHomeApp(h0) && FOLDERS.indexOf(h0.split('/')[0]) < 0 && h0.indexOf('yazi-') !== 0) { const el = document.getElementById(h0); if (el) el.scrollIntoView(); }
  boot(() => { decrypt(); });
  const net = typeof initNetwork === 'function' ? initNetwork($('#net'), { reduced: reduced }) : null;

  /* ---------- hareketi azalt: cihaz ayarına ek olarak sitedeki düğme ---------- */
  {
    const btn = $('#hareket-btn');
    const paint = () => {
      const on = root.classList.contains('az');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('data-i18n', on ? 'motion.on' : 'motion.off');
      btn.textContent = t(on ? 'motion.on' : 'motion.off');
    };
    if (osReduced) btn.hidden = true;
    else {
      paint();
      btn.addEventListener('click', () => {
        const on = !root.classList.contains('az');
        root.classList.toggle('az', on); store('gk_az', on ? '1' : '0');
        reduced = on;
        if (net) { if (on) net.stop(); else net.start(); }
        paint();
        if (window.Settings && curApp === 'ayarlar') Settings.show();
      });
    }
  }
}

/* çevrimdışı destek: siteyi bir kez açan, bağlantı kopsa da açabilir */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
