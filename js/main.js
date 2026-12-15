/* Sayfa davranışları: dil, açılış, isim efekti, saat, yetenekler, blog çekmecesi, duyuru bandı,
   sahibine özel terminal, TablePay demosu, galeri, zaman çizelgesi, iletişim, mobil menü. */
{
  const root = document.documentElement;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.prototype.slice.call((el || document).querySelectorAll(s));
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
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
    root.lang = lang;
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
    if (gamesOpen) Games.menu();
    if (termBuilt) { const keep = termOpen; const draft = $('#post-text') ? $('#post-text').value : ''; termBuilt = false; if (keep) { buildTerm(); showPanel(); if ($('#post-text')) $('#post-text').value = draft; } }
  }
  $('#lang-btn').addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));

  /* ---------- saat ---------- */
  const clock = $('#clock');
  function updateClock() {
    try { clock.textContent = new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date()); }
    catch (e) { clock.textContent = ''; }
    $$('#tb-time, .cp-time').forEach(el => { el.textContent = clock.textContent; });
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
    sstore('booted', '1');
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
    grid.innerHTML = SKILLS.map((g, gi) =>
      '<article class="sk-card" data-g="' + gi + '"><div class="sk-top"><span class="sk-ic">' + ICONS[g.icon] + '</span>' +
      '<div><h3>' + esc(t('cat.' + g.cat)) + '</h3><p>' + esc(t('cat.' + g.cat + 'd')) + '</p></div>' +
      '<b class="sk-n">' + g.items.length + '</b></div><ul class="sk-list">' +
      g.items.map((s, i) => '<li><button class="sk ' + s.s + '" type="button" data-i="' + i + '"><i aria-hidden="true"></i>' + esc(pick(s.n)) + '</button></li>').join('') +
      '</ul><p class="sk-detail" aria-live="polite">' + hintHTML() + '</p></article>').join('');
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
    postsReq = fetch('data/posts.json?v=' + Date.now(), { cache: 'no-store' })
      .then(r => { if (r.status === 404) return []; if (!r.ok) throw new Error('http'); return r.json(); })
      .then(j => { POSTS = merge(BlogStore.normalizePosts(j)); postsState = 'ok'; })
      .catch(() => { POSTS = merge(POSTS); postsState = POSTS.length ? 'ok' : 'error'; })
      .then(() => { postsReq = null; renderBlog(); renderTicker(); });
    return postsReq;
  }

  /* ---------- tablet: uygulamalar ---------- */
  const APPS = { yetenekler: 'nav.skills', projeler: 'nav.projects', egitim: 'nav.education', blog: 'nav.blog', oyunlar: 'nav.games' };
  const tablet = $('#tablet'), tbHome = $('#tb-home'), tbApp = $('#tb-app'), tbView = $('#tb-view'), tbTitle = $('#tb-app-title');
  let curApp = null, gamesOpen = false, gamesMounted = false, target = null;
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* önizlemede yok sayılır */ } }
  function setHash(h) { try { history.pushState(null, '', '#' + h); } catch (e) { /* önizlemede yok sayılır */ } }
  function tabletInView() { const r = tablet.getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; }
  function showTablet() {
    const dev = $('#tablet-dev'), r = dev.getBoundingClientRect();
    if (r.top < 60 || r.top > innerHeight * 0.4) dev.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }

  function openApp(id, scroll) {
    if (curApp !== id) {
      if (curApp === 'oyunlar') { Games.stop(); gamesOpen = false; }
      $$('.tapp', tbView).forEach(sec => { sec.hidden = sec.id !== id; });
      tbHome.hidden = true; tbApp.hidden = false;
      tbTitle.setAttribute('data-i18n', APPS[id]); tbTitle.textContent = t(APPS[id]);
      tbView.scrollTop = 0; curApp = id;
      tablet.classList.add('in-app');
      if (id === 'oyunlar') { if (!gamesMounted) { Games.mount($('#games-body'), { t: k => t(k) }); gamesMounted = true; } else Games.menu(); gamesOpen = true; }
      if (id === 'egitim') placeTimeline();
      if (id === 'blog') { renderBlog(); loadPosts(); }
      try { $('#tb-back').focus({ preventScroll: true }); } catch (e) { /* eski tarayıcı */ }
    }
    if (id === 'blog' && target) focusTarget();
    if (scroll) showTablet();
  }
  function goHome() {
    if (curApp === 'oyunlar') { Games.stop(); gamesOpen = false; }
    curApp = null; target = null;
    tbApp.hidden = true; tbHome.hidden = false; tablet.classList.remove('in-app');
    $$('.tapp', tbView).forEach(sec => { sec.hidden = true; });
  }
  function homeFromUser() {
    goHome(); setHash('tablet');
    const f = $('.tb-ic', tbHome);
    if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* eski */ }
  }
  $('#tb-back').addEventListener('click', homeFromUser);
  $('#tb-homebar').addEventListener('click', homeFromUser);
  tbHome.addEventListener('click', e => {
    const a = e.target.closest('[data-app]'); if (!a) return;
    e.preventDefault(); target = null;
    const id = a.getAttribute('data-app');
    setHash(id); openApp(id, false);
  });

  /* ---------- blog (tablette) ---------- */
  function renderBlog() {
    const list = $('#post-list');
    const posts = POSTS.filter(p => p.kind !== 'note');
    $('#tb-blog-count').textContent = posts.length ? String(posts.length) : '';
    let html = '';
    if (target && postsState === 'ok' && !posts.some(p => p.id === target)) {
      html += '<div class="notice" role="status"><b>' + esc(t('blog.notfound')) + '</b>' + esc(t('blog.notfoundSub')) + '</div>';
    }
    if (!posts.length) {
      if (postsState === 'loading') html += '<p class="mut">' + esc(t('blog.loading')) + '</p>';
      else if (postsState === 'error') html += '<div class="notice" role="status">' + esc(t('blog.error')) + '</div>';
      else html += '<div class="empty term"><div class="term-bar"><i></i><i></i><i></i><span>~/blog</span></div>' +
        '<pre><span class="pr">$</span> tail -f blog.log\n<span class="caret" aria-hidden="true"></span></pre>' +
        '<p class="empty-t">' + esc(t('blog.empty')) + '</p><p class="mut">' + esc(t('blog.emptySub')) + '</p></div>';
    } else {
      html += posts.map(p => '<article class="bp" data-id="' + esc(p.id) + '"><div class="bp-meta"><time datetime="' + esc(p.date) + '">' +
        esc(BlogStore.formatStamp(p.date, lang)) + '</time><button class="bp-link" type="button" data-link="' + esc(p.id) + '">' + esc(t('blog.copy')) +
        '</button></div><div class="md">' + renderMarkdown(p.text) + '</div></article>').join('');
    }
    list.innerHTML = html;
    if (curApp === 'blog' && target) focusTarget();
  }
  function focusTarget() {
    const el = $$('#post-list .bp').find(a => a.getAttribute('data-id') === target);
    if (!el) return;
    const top = el.getBoundingClientRect().top - tbView.getBoundingClientRect().top + tbView.scrollTop - 12;
    tbView.scrollTop = top;
    el.classList.remove('hl'); void el.offsetWidth; el.classList.add('hl');
  }
  $('#post-list').addEventListener('click', e => {
    const b = e.target.closest('[data-link]'); if (!b) return;
    const url = location.origin + location.pathname + '#yazi-' + b.getAttribute('data-link');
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
  }
  window.addEventListener('resize', () => { clearTimeout(renderTicker.tm); renderTicker.tm = setTimeout(renderTicker, 250); });

  /* ---------- sahibine özel terminal (#terminal) ---------- */
  const TOKEN_KEY = 'gk_gh_token';
  const tokenStore = {
    get() { try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } },
    set(v, remember) { try { (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, v); } catch (e) { /* yok */ } },
    clear() { try { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); } catch (e) { /* yok */ } }
  };
  const term = $('#term');
  let termBuilt = false, termOpen = false, termOpener = null, myPosts = [], greeted = false;
  const errMsg = e => t('term.err.' + ((e && e.code) || 'http'));

  function log(text, cls) {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text;
    $('#term-log').appendChild(p);
    p.scrollIntoView({ block: 'nearest' });
  }
  function buildTerm() {
    const oldLog = termBuilt ? '' : ($('#term-log') ? $('#term-log').innerHTML : '');
    term.innerHTML = '<div class="term-win"><div class="term-bar"><i></i><i></i><i></i><span>geylani@blog: ~</span>' +
      '<button class="mini" id="term-close" type="button">' + esc(t('term.close')) + '</button></div><div class="term-scroll">' +
      '<div class="term-log" id="term-log" aria-live="polite">' + oldLog + '</div>' +
      '<form class="tform" id="login-form" hidden autocomplete="off"><label class="pl" for="tok">$ login · ' + esc(t('term.login')) + '</label>' +
      '<input class="tin" id="tok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">' +
      '<div class="trow"><label class="tchk"><input type="checkbox" id="remember" checked><span>' + esc(t('term.remember')) + '</span></label>' +
      '<button class="tbtn" type="submit">' + esc(t('term.enter')) + '</button></div>' +
      '<details class="thelp"><summary>' + esc(t('term.help')) + '</summary><p>' + esc(t('term.helpText')) + '</p>' +
      '<p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a></p></details></form>' +
      '<form class="tform" id="compose-form" hidden><label class="pl" for="post-text">$ nano yeni-yazi.md</label>' +
      '<textarea class="tarea" id="post-text" placeholder="' + esc(t('term.placeholder')) + '"></textarea>' +
      '<div class="trow"><label class="tchk"><input type="checkbox" id="post-announce"><span>' + esc(t('term.announce')) + '</span></label>' +
      '<span class="sp" id="post-count">0 ' + esc(t('term.chars')) + '</span></div>' +
      '<div class="trow"><button class="tbtn" id="share-btn" type="submit">' + esc(t('term.share')) + '</button>' +
      '<button class="tbtn ghost" id="note-btn" type="button">' + esc(t('term.note')) + '</button>' +
      '<button class="tbtn warn" id="logout-btn" type="button">' + esc(t('term.logout')) + '</button></div>' +
      '<p class="t-h">$ ls ~/paylasimlar · ' + esc(t('term.recent')) + '</p><ul class="mine" id="my-posts"></ul></form></div></div>';
    termBuilt = true;

    $('#term-close').addEventListener('click', () => closeTerm(false));
    term.addEventListener('keydown', e => trap(term, e));
    $('#login-form').addEventListener('submit', e => { e.preventDefault(); doLogin(); });
    $('#compose-form').addEventListener('submit', e => { e.preventDefault(); doPublish('post'); });
    $('#note-btn').addEventListener('click', () => doPublish('note'));
    $('#logout-btn').addEventListener('click', () => { tokenStore.clear(); log('$ logout', 'dim'); showLogin(); });
    const area = $('#post-text');
    area.addEventListener('input', () => { $('#post-count').textContent = area.value.length + ' ' + t('term.chars'); });
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doPublish('post'); } });
    $('#my-posts').addEventListener('click', onDelete);
  }
  function showLogin() { $('#login-form').hidden = false; $('#compose-form').hidden = true; $('#tok').focus(); }
  function showCompose() { $('#login-form').hidden = true; $('#compose-form').hidden = false; $('#post-text').focus(); renderMine(); }
  function showPanel() { if (tokenStore.get()) { showCompose(); refreshMine(); } else showLogin(); }
  function setBusy(b) { $$('#compose-form button, #login-form button', term).forEach(x => { x.disabled = b; }); }

  function openTerm() {
    if (!termBuilt) buildTerm();
    if (!termOpen) { termOpener = document.activeElement; term.hidden = false; termOpen = true; document.body.style.overflow = 'hidden'; }
    if (!greeted) { greeted = true; log('$ ssh geylani@blog', 'dim'); }
    showPanel();
  }
  function closeTerm(fromRoute) {
    if (!termOpen) return;
    term.hidden = true; termOpen = false; document.body.style.overflow = '';
    if (!fromRoute && location.hash === '#terminal') clearHash();
    if (termOpener && termOpener.focus) termOpener.focus();
  }

  function doLogin() {
    const input = $('#tok'), v = input.value.trim();
    log('$ login', 'dim'); log(t('term.checking'), 'dim');
    setBusy(true);
    GHWriter.verifyToken(v).then(() => {
      tokenStore.set(v, $('#remember').checked);
      input.value = '';
      log('[ OK ] ' + t('term.ok'), 'ok');
      showCompose(); refreshMine();
    }).catch(e => { log('[HATA] ' + errMsg(e), 'err'); }).then(() => setBusy(false));
  }
  function onAuthFail(e) { if (e && (e.code === 'auth' || e.code === 'readonly')) { tokenStore.clear(); showLogin(); } }
  function refreshMine() {
    const tok = tokenStore.get(); if (!tok) return;
    GHWriter.readPosts(tok).then(r => {
      myPosts = r.posts; POSTS = merge(r.posts); postsState = 'ok';
      renderMine(); renderBlog(); renderTicker();
    }).catch(e => { log('[HATA] ' + errMsg(e), 'err'); onAuthFail(e); });
  }
  function renderMine() {
    const ul = $('#my-posts'); if (!ul) return;
    ul.innerHTML = myPosts.length ? myPosts.slice(0, 20).map(p => '<li><span>' + esc(BlogStore.firstLine(p.text, 70)) + '<br><small>' +
      esc(BlogStore.formatStamp(p.date, lang)) + (p.kind === 'note' ? ' · ' + esc(t('term.kindNote')) : '') + '</small></span>' +
      '<button class="tbtn warn" type="button" data-del="' + esc(p.id) + '">' + esc(t('term.del')) + '</button></li>').join('')
      : '<li class="mut">' + esc(t('term.none')) + '</li>';
  }
  function doPublish(kind) {
    const area = $('#post-text'), tok = tokenStore.get();
    if (!tok) { showLogin(); return; }
    if (!area.value.trim()) { log('[HATA] ' + t('term.empty'), 'err'); return; }
    const post = BlogStore.makePost({ text: area.value, kind: kind, announce: kind === 'note' || $('#post-announce').checked });
    log('$ git commit -m "' + BlogStore.firstLine(post.text, 40) + '"', 'dim');
    log(t('term.sending'), 'dim');
    setBusy(true);
    GHWriter.publish(tok, post).then(list => {
      localAdds = localAdds.concat([post]);
      myPosts = BlogStore.normalizePosts(list);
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
    const id = b.getAttribute('data-del'), tok = tokenStore.get();
    if (!tok) { showLogin(); return; }
    setBusy(true); b.disabled = true;
    GHWriter.remove(tok, id).then(list => {
      localDels.add(id); localAdds = localAdds.filter(p => p.id !== id);
      myPosts = BlogStore.normalizePosts(list); POSTS = merge(myPosts);
      renderMine(); renderBlog(); renderTicker();
      log('[ OK ] ' + t('term.deleted'), 'ok');
    }).catch(err => { log('[HATA] ' + errMsg(err), 'err'); onAuthFail(err); }).then(() => setBusy(false));
  }

  /* ---------- yönlendirme ---------- */
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'terminal') { openTerm(); return; }
    closeTerm(true);
    if (h.indexOf('yazi-') === 0) { target = h.slice(5); openApp('blog', true); return; }
    if (APPS[h]) { if (curApp !== h) target = null; openApp(h, true); return; }
    if (h === 'tablet' || !h) goHome();
  }
  window.addEventListener('hashchange', () => { $('#bar').classList.remove('open'); route(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') { if (gamesOpen && tabletInView()) Games.key(e); return; }
    if (termOpen) closeTerm(false); else if (curApp && tablet.contains(document.activeElement)) homeFromUser();
  });

  /* ---------- TablePay demosu ---------- */
  const ITEMS = { tr: [['Latte', 2, 70], ['Cheesecake', 1, 120], ['Tost', 1, 110], ['Limonata', 1, 90]], en: [['Latte', 2, 70], ['Cheesecake', 1, 120], ['Toast', 1, 110], ['Lemonade', 1, 90]] };
  const TOTAL = 460;
  const TP = { step: 0, amt: TOTAL, code: '' };
  const money = v => { try { return new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol' }).format(v); } catch (e) { return v.toFixed(2) + ' TL'; } };
  const LOCK = '<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>';
  const CHECK = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#2F7D55"/><path d="M24 41l11 11 21-23" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function renderPhone() {
    let body = '';
    if (TP.step === 0) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.bill')) + '</p><ul class="ph-items">' +
        ITEMS[lang].map(i => '<li><span>' + i[1] + '× ' + esc(i[0]) + '</span><b>' + money(i[1] * i[2]) + '</b></li>').join('') +
        '</ul><div class="ph-total"><span>' + esc(t('tp.m.total')) + '</span><b>' + money(TOTAL) + '</b></div>' +
        '<button class="ph-btn" type="button" data-go="1">' + esc(t('tp.m.split')) + '</button></div>';
    } else if (TP.step === 1) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.how')) + '</p><div class="ph-opts">' +
        [['all', TOTAL], ['mine', 190], ['equal', Math.round(TOTAL / 3 * 100) / 100]].map(o =>
          '<button class="ph-opt" type="button" data-amt="' + o[1] + '"><span>' + esc(t('tp.m.' + o[0])) + '</span><b>' + money(o[1]) + '</b></button>').join('') +
        '</div></div>';
    } else if (TP.step === 2) {
      body = '<div class="ph-body"><p class="ph-h">' + esc(t('tp.m.share')) + '</p><p class="ph-amt">' + money(TP.amt) + '</p>' +
        '<div class="ph-card"><span>' + LOCK + esc(t('tp.m.secure')) + '</span><span class="ph-cardnum">•••• •••• •••• 4242</span><span>3D Secure</span></div>' +
        '<button class="ph-btn" type="button" data-go="3">' + esc(t('tp.m.pay')) + '</button></div>';
    } else {
      body = '<div class="ph-body"><div class="ph-done">' + CHECK + '<p class="ph-h">' + esc(t('tp.m.paid')) + '</p><p>' + money(TP.amt) + '</p>' +
        '<p class="ph-code">' + esc(t('tp.m.code')) + ': <b>' + esc(TP.code) + '</b></p></div>' +
        '<button class="ph-btn ghost" type="button" data-go="0">' + esc(t('tp.m.again')) + '</button></div>';
    }
    $('#tp-phone').innerHTML = '<div class="ph-top"><span class="ph-brand">TablePay</span><span class="ph-table">' + esc(t('tp.m.table')) + '</span></div>' + body;
  }
  $('#tp-phone').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-amt')) { TP.amt = Number(b.getAttribute('data-amt')); TP.step = 2; }
    else {
      TP.step = Number(b.getAttribute('data-go'));
      if (TP.step === 3) { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; TP.code = Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join(''); }
    }
    renderPhone();
    const nb = $('#tp-phone button'); if (nb && e.detail === 0) nb.focus();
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
  if (h0 && h0 !== 'terminal' && h0 !== 'tablet' && !APPS[h0] && h0.indexOf('yazi-') !== 0) { const el = document.getElementById(h0); if (el) el.scrollIntoView(); }
  boot(() => { decrypt(); });
  if (typeof initNetwork === 'function') initNetwork($('#net'), { reduced: reduced });
}
