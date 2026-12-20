/* Sayfa davranışları: dil, açılış, isim efekti, saat, yetenekler, blog çekmecesi, duyuru bandı,
   sahibine özel terminal, zaman çizelgesi, iletişim, mobil menü. */
{
  const root = document.documentElement;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.prototype.slice.call((el || document).querySelectorAll(s));
  const motionPreference = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = !!(motionPreference && motionPreference.matches);
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const languageKeys={siteLang:'lang',tabletLang:'gk_tablet_lang'};
  function languagePreference(key, value) {
    const account=window.GKAccountState, scope=account ? account.scope() : 'device';
    if(scope==='device')return store(languageKeys[key],value);
    if(!scope)return null;
    if(value===undefined)return account.get('preferences',key,'tr');
    return account.set('preferences',key,value);
  }
  let lang = languagePreference('siteLang') === 'en' ? 'en' : 'tr';
  let tabletLang = languagePreference('tabletLang') === 'en' ? 'en' : 'tr';
  const phrase = (language,k) => (I18N[language] && I18N[language][k]) || I18N.tr[k] || k;
  const t = k => phrase(lang,k);
  const tt = k => phrase(tabletLang,k);
  const tabletLoc = () => tabletLang === 'tr' ? 'tr-TR' : 'en-GB';
  const tabletPick = o => (o && (o[tabletLang] || o.tr)) || '';
  const loc = () => (lang === 'tr' ? 'tr-TR' : 'en-GB');
  const pick = o => (o && (o[lang] || o.tr)) || '';

  /* ---------- dil ---------- */
  function applyI18n() {
    const screen = $('#tablet-dev');
    if(screen)screen.lang=tabletLang;
    const ownLang = el => screen && screen.contains(el) ? tabletLang : lang;
    $$('[data-i18n]').forEach(el => { el.textContent = phrase(ownLang(el),el.getAttribute('data-i18n')); });
    $$('[data-i18n-alt]').forEach(el => { el.alt = phrase(ownLang(el),el.getAttribute('data-i18n-alt')); });
    $$('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', phrase(ownLang(el),el.getAttribute('data-i18n-label'))); });
    $$('[data-href-en]').forEach(el => { if (!el.dataset.hrefTr) el.dataset.hrefTr = el.getAttribute('href'); el.setAttribute('href', ownLang(el) === 'en' ? el.dataset.hrefEn : el.dataset.hrefTr); });
    root.lang = lang;
    document.title = t('meta.title');
    $('#lang-btn').lang = lang === 'tr' ? 'en' : 'tr';
    const md = $('meta[name="description"]');
    if (md) md.setAttribute('content', t('meta.desc'));
  }
  function setLang(l, persist=true) {
    lang = l;
    if(persist)languagePreference('siteLang',l);
    applyI18n();
    renderTicker();
    updateClock();
    if (termBuilt) { const keep = termOpen; const draft = $('#post-text')?.value || '', draftTitle = $('#post-title')?.value || '', announce = $('#post-announce')?.checked || false; termBuilt = false; if (keep) { buildTerm(); showPanel(); $('#post-title').value = draftTitle; $('#post-text').value = draft; $('#post-announce').checked = announce; $('#post-text').dispatchEvent(new Event('input')); } }
  }
  function setTabletLang(language, persist=true) {
    const next = language === 'en' ? 'en' : 'tr';
    if (next === tabletLang) return;
    tabletLang = next;
    if(persist)languagePreference('tabletLang',next);
    applyI18n();
    if(curFolder==='yetenekler'&&curApp)renderSkills();
    if(curFolder==='egitim'&&curApp)renderCourses();
    renderBlog(); renderTicker(); placeTimeline(); updateClock(); tbRefresh();
  }
  $('#lang-btn').addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));
  function rereadLanguages() {
    const wanted=languagePreference('siteLang') === 'en' ? 'en' : 'tr';
    if(wanted!==lang)setLang(wanted,false);
    setTabletLang(languagePreference('tabletLang'),false);
  }
  document.addEventListener('gk:account-state',rereadLanguages);
  document.addEventListener('gk:device-session',()=>queueMicrotask(rereadLanguages));

  /* ---------- saat ---------- */
  const clock = $('#clock');
  function updateClock() {
    try { clock.textContent = new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date()); }
    catch (e) { clock.textContent = ''; }
    let tbClock = '';
    try { tbClock = new Intl.DateTimeFormat(tabletLoc(), { hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul' }).format(new Date()); } catch (_) {}
    $$('#tb-time, #tb-lock .lk-clock').forEach(el => { el.textContent = tbClock; });
    let ds = '';
    try { ds = new Intl.DateTimeFormat(tabletLoc(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }).format(new Date()); } catch (e) { /* yok */ }
    $$('#tb-lock .lk-date').forEach(el => { el.textContent = ds; });
  }
  setInterval(updateClock, 20000);

  /* ---------- yetenekler ---------- */
  const ICONS = {
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13.5 5l-3 14"/></svg>',
    stack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>'
  };
  const grid = $('#sk-grid');
  const skillStates = { used: 'skills.used', learning: 'skills.learning', personal: 'skills.personal' };
  const skillFilters = new Map();
  function filterSkill(card, selected) {
    skillFilters.set(card.dataset.skillTheme, selected);
    $$('[data-ska-filter]', card).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.skaFilter === selected)));
    $$('.ska-it', card).forEach(item => { item.hidden = selected !== 'all' && item.dataset.skillState !== selected; });
  }
  grid.addEventListener('click', event => {
    const trigger = event.target.closest('[data-ska-filter]');
    if (trigger) filterSkill(trigger.closest('.ska'), trigger.dataset.skaFilter);
  });
  let skillsMarkupLang=null;
  function renderSkills() {
    if(skillsMarkupLang===tabletLang)return;
    const format = new Intl.NumberFormat(tabletLoc(), {minimumIntegerDigits:2});
    grid.innerHTML = SKILLS.map(g => {
      const counts = Object.keys(skillStates).map(state => [state, g.items.filter(x => x.s === state).length]).filter(([, count]) => count);
      const segment = ([state, count]) => '<span class="' + state + '" style="flex-grow:' + count + '"></span>';
      const choice = (state, count, label) => '<li><button type="button" class="' + state + '" data-ska-filter="' + state +
        '" aria-pressed="false">' + esc(label) + ' <b>' + count + '</b></button></li>';
      return '<article class="ska" data-part="' + g.cat + '" data-skill-theme="' + g.cat + '" aria-labelledby="ska-title-' + g.cat + '">' +
        '<header class="ska-head"><span class="ska-ic" aria-hidden="true">' + (ICONS[g.icon] || IC[g.cat]) + '</span><div>' +
        '<p class="ska-kicker">' + esc(tt('skills.title')) + '</p><h2 id="ska-title-' + g.cat + '">' + esc(tt('cat.' + g.cat)) + '</h2>' +
        '<p>' + esc(tt('cat.' + g.cat + 'd')) + '</p></div></header>' +
        '<div class="ska-summary"><div class="ska-stripe" aria-hidden="true">' + counts.map(segment).join('') + '</div>' +
        '<ul class="ska-stats" aria-label="' + esc(tt('skills.filter')) + '">' + choice('all', g.items.length, tt('skills.all')) +
        counts.map(([state,count]) => choice(state,count,tt(skillStates[state]))).join('') + '</ul></div>' +
        '<ol class="ska-list">' + g.items.map((x,i) => '<li class="ska-it ' + x.s + '" data-skill-state="' + x.s + '">' +
          '<span class="ska-index" aria-hidden="true">' + format.format(i + 1) + '</span><div class="ska-copy"><div class="ska-n"><h3>' +
          esc(tabletPick(x.n)) + '</h3><span class="ska-badge">' + esc(tt(skillStates[x.s])) + '</span></div><p>' + esc(tabletPick(x.note)) +
          '</p></div></li>').join('') + '</ol></article>';
    }).join('');
    skillsMarkupLang=tabletLang;
    $$('.ska', grid).forEach(card => filterSkill(card, skillFilters.get(card.dataset.skillTheme) || 'all'));
    if (curFolder === 'yetenekler' && curApp) showPart($('#yetenekler'), curApp);
  }

  /* ---------- blog verisi (sayfa ömrü boyunca, yalnızca kamuya açık yazılar) ---------- */
  const BLOG_FRESH = 30000, BLOG_RETRY = 5000, BLOG_DETAIL_MAX = 32;
  let POSTS = [], publicArticles = [], publicById = new Map();
  let postsState = 'loading', postsReq = null, postsSettledAt = 0, olderPost = null;
  const detailCache = new Map();
  let localAdds = [];
  const localDels = new Set();

  function fetchOlderPost(id, force=false) {
    if (publicById.has(id)) { olderPost = null; return; }
    if (localDels.has(id) || !window.GKPublicBlogFeed?.readPost) {
      olderPost = {id, state:'ok', post:null}; return;
    }
    const existing = detailCache.get(id);
    if (existing && (existing.state==='loading' || (!force && existing.expires>Date.now()))) {
      olderPost = existing; return;
    }
    const req = {id, state:'loading', post:null, expires:0};
    detailCache.delete(id);
    detailCache.set(id, req);
    if (detailCache.size>BLOG_DETAIL_MAX) detailCache.delete(detailCache.keys().next().value);
    olderPost = req;
    window.GKPublicBlogFeed.readPost(id).then(item => {
      req.post = item&&!localDels.has(id) ? BlogStore.normalizePosts([item])[0]||null : null;
      req.state = 'ok';
    }).catch(() => { req.state = 'error'; }).finally(() => {
      req.expires = Date.now() + (req.post ? BLOG_FRESH : BLOG_RETRY);
      if (olderPost===req && curFolder==='blog' && curApp===id) renderBlog();
    });
  }
  const samePost = (a,b) => a&&b&&a.id===b.id&&a.date===b.date&&a.text===b.text&&a.kind===b.kind&&a.announce===b.announce;
  const sameRows = (a,b) => a.length===b.length&&a.every((p,i)=>p===b[i]);
  function replacePosts(list) {
    const ids = new Set(list.map(p=>p.id)), previous = new Map(POSTS.map(p=>[p.id,p]));
    const next = BlogStore.normalizePosts(list.concat(localAdds.filter(p=>!ids.has(p.id))))
      .filter(p=>!localDels.has(p.id)).map(p=>{
        const seen = previous.get(p.id)||detailCache.get(p.id)?.post;
        return samePost(seen,p) ? seen : p;
      });
    if (sameRows(next,POSTS)) return false;
    POSTS = next;
    const articles = next.filter(p=>p.kind!=='note');
    if(!sameRows(articles,publicArticles)){
      publicArticles = articles;
      publicById = new Map(articles.map(p=>[p.id,p]));
      paintBlogFolder();
      if (curFolder==='blog'&&!curApp&&!tbFolder.hidden) renderFolder();
    }
    return true;
  }
  function paintFeed(changed) {
    if(curFolder==='blog'&&curApp)renderBlog();
    if(changed)renderTicker();
  }
  function loadPosts(force=false) {
    if (postsReq) return postsReq;
    if (!force && Date.now()-postsSettledAt < (postsState==='ok' ? BLOG_FRESH : BLOG_RETRY)) return;
    if (!POSTS.length && postsState!=='loading') {
      postsState = 'loading'; renderBlog();
    }
    let changed = false;
    postsReq = (window.GKPublicBlogFeed || PasskeyBlog).readPosts()
      .then(posts => {
        if (!Array.isArray(posts)) throw new Error('invalid posts');
        changed = replacePosts(posts);
        postsState = 'ok';
      }).catch(async () => {
        if (!POSTS.length) {
          try {
            const response = await fetch('data/posts.json', {cache:'no-cache'});
            if (response.ok) {
              const local = await response.json();
              if (Array.isArray(local)) changed = replacePosts(local);
            }
          } catch { /* Keep the retry view if even the fallback is unavailable. */ }
        }
        postsState = 'error';
      }).finally(() => {
        postsReq = null; postsSettledAt = Date.now();
        paintFeed(changed);
      });
    return postsReq;
  }

  /* ---------- tablet: kilit, klasörler, uygulamalar ---------- */
  if (window.Settings) Settings.init({ t: tt, language: () => tabletLang, changeLanguage: setTabletLang });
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
    maestro: SV('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4M10 9l5 3-5 3z"/>'),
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
  const projectApps = () => [
    { id:'quatro', name:tt('portfolio.quatro'), ic:IC.quatro, c:PAL[0] },
    { id:'emre-maestro', name:tt('portfolio.maestro'), ic:IC.maestro, c:PAL[2] }
  ];
  function folderApps(f) {
    if (f === 'yetenekler') return SKILLS.map((g, i) => ({ id: g.cat, name: tt('cat.' + g.cat), ic: IC[g.cat], c: PAL[i] }));
    if (f === 'projeler') return projectApps();
    if (f === 'egitim') return [
      { id: 'okul', name: tt('app.school'), ic: IC.okul, c: PAL[3] }, { id: 'dersler', name: tt('app.courses'), ic: IC.dersler, c: PAL[0] },
      { id: 'sertifika', name: tt('edu.certs'), ic: IC.sertifika, c: PAL[5] }, { id: 'diller', name: tt('edu.langs'), ic: IC.diller, c: PAL[4] }];
    if (f === 'blog') return [{ id: 'giris', name: tt('app.login'), ic: IC.giris, c: ['#334155', '#0f172a'], lock: true }]
      .concat([{ id: 'hepsi', name: tt('app.all'), ic: IC.hepsi, c: PAL[2] }])
      .concat(publicArticles.map((p, i) => ({ id: p.id, name: postTitle(p) || BlogStore.formatStamp(p.date, tabletLang), ic: IC.yazi, c: PAL[(i + 3) % PAL.length] })));
    if (f === 'oyunlar') return Games.list().map(g => ({ id: g.id, name: tt('g.' + g.id + '.name'), ic: g.icon, c: GTONE[g.tone] || PAL[0] }));
    return [];
  }
  const studioShortcut = { name: 'QuaTro Studios' };
  const HOME_APP_IDS = ['basarim', 'ayarlar', 'codlab-lite', ...Productivity.keys.map(key => 'utility-' + key)];
  const homeApps = () => [
    ...Productivity.tabletEntries(tabletLang),
    { id: 'basarim', name: tt('app.achv'), ic: IC.basarim, c: ['#facc15', '#f97316'] },
    { id: 'ayarlar', name: tt('app.settings'), ic: IC.ayarlar, c: ['#94a3b8', '#475569'] },
    { id: 'codlab-lite', name: 'QuaTro CodLab Lite', ic: '<img class="tb-official-mark" src="img/quatro-codlab-icon-192.png" width="192" height="192" alt="" decoding="async">', c: ['#b66eff', '#5a376f'] },
  ];
  const isHomeApp = id => HOME_APP_IDS.includes(id);
  const glyph = (a, cls) => '<span class="' + cls + '" style="--g1:' + a.c[0] + ';--g2:' + a.c[1] + '">' + a.ic + (a.lock ? '<i class="ic-lock" aria-hidden="true"></i>' : '') + '</span>';

  const tablet = $('#tablet'), tbScreen = $('#tablet-dev .tb-screen'), tbLock = $('#tb-lock'), tbHome = $('#tb-home'), tbGrid = $('#tb-grid');
  const tbFolder = $('#tb-folder'), tfGrid = $('#tf-grid'), tfTitle = $('#tf-title');
  const tbApp = $('#tb-app'), tbView = $('#tb-view'), tbTitle = $('#tb-app-title'), tbBackLbl = $('#tb-back span');
  const backButton = $('#tb-back');
  function labelAppBack(section) {
    const destination = tt(isHomeApp(section) ? 'tab.home' : FNAME[section]);
    tbBackLbl.textContent = destination;
    backButton.classList.toggle('blog-exit', section === 'blog');
    if (section === 'blog') backButton.setAttribute('aria-label', tabletLang === 'en' ? 'Close and return to Blog' : 'Kapat ve Blog’a dön');
    else backButton.removeAttribute('aria-label');
  }
  let curFolder = null, curApp = null, gamesOpen = false, gamesMounted = false, target = null;
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* önizlemede yok sayılır */ } }
  function setHash(h) { try { history.pushState(null, '', '#' + h); } catch (e) { /* önizlemede yok sayılır */ } }
  function tabletInView() { const r = tablet.getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; }
  function showTablet() {
    const dev = $('#tablet-dev'), r = dev.getBoundingClientRect();
    if(dev.hasAttribute('data-tb-fullscreen'))return;
    const top=($('#bar')?.getBoundingClientRect().bottom||0)+8;
    if (r.top < top || r.top > innerHeight * .4) window.scrollBy({top:r.top-top,behavior:reduced?'instant':'smooth'});
  }
  const focusQ = el => { if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* eski */ } };

  let pendingTabletRoute = null;
  const lockScans = new WeakMap();
  const welcomeSetup=$('#tb-welcome-setup'), welcomeForm=$('#tb-welcome-form');
  const welcomeFeedback=$('#tb-welcome-feedback'), welcomeSave=$('#tb-welcome-save');
  const welcomeNames={
    tr:{setup:'Adını ve soyadını ekle',first:'Ad',last:'Soyad',save:'Kaydet',invalid:'Adını ve soyadını gir.',error:'Ad ve soyad kaydedilemedi. Yeniden dene.'},
    en:{setup:'Add your first and last name',first:'First name',last:'Last name',save:'Save',invalid:'Enter your first and last name.',error:'Your name could not be saved. Try again.'}
  };
  function paintTabletGreeting() {
    const member=tbScreen.classList.contains('unlocked')&&window.GKDeviceAuth.session()?.kind==='member';
    const name=member?window.GKDeviceAuth.fullName():'';
    const nameLine=$('#tb-hello-name'),words=welcomeNames[tabletLang];
    $('#tb-hello-title').textContent=tt('tab.hello');
    nameLine.textContent=name;
    nameLine.hidden=!name;
    welcomeSetup.hidden=!member||Boolean(name);
    $('#tb-welcome-summary').textContent=words.setup;
    $('#tb-welcome-first').textContent=words.first;
    $('#tb-welcome-last').textContent=words.last;
    welcomeSave.textContent=words.save;
    if(welcomeSetup.hidden){welcomeSetup.open=false;welcomeForm.reset();welcomeFeedback.textContent='';}
  }
  welcomeForm.addEventListener('submit',async event=>{
    event.preventDefault();
    if(welcomeSetup.hidden||welcomeSave.disabled||!tbScreen.classList.contains('unlocked'))return;
    const {first,last}=welcomeForm.elements;
    welcomeSave.disabled=true;
    welcomeFeedback.textContent='';
    try {
      await window.GKDeviceAuth.saveWelcomeName(first.value,last.value);
      paintTabletGreeting();
      if(!$('#tb-hello-name').hidden)focusQ($('#tb-hello-title'));
    }catch(error){
      if(!welcomeSetup.hidden)welcomeFeedback.textContent=welcomeNames[tabletLang][error.message==='firstLastMissing'?'invalid':'error'];
    }finally{welcomeSave.disabled=false;}
  });
  /* The tablet fingerprint is a local animation, not a credential or an account. */
  function clearLockScan(lock) {
    const pending = lockScans.get(lock);
    if (pending) pending.forEach(clearTimeout);
    lockScans.delete(lock);
    lock.classList.remove('scan', 'ok');
    $('.lk-hint', lock).textContent = tt('lock.hint');
  }
  function setupLock(lock, screen, after, onScan) {
    const fp = $('.lk-fp', lock);
    fp.addEventListener('click', () => {
      if (lockScans.has(lock)) return;
      lock.classList.add('scan');
      $('.lk-hint', lock).textContent = tt('lock.scanning');
      const tint = setTimeout(() => { lock.classList.add('ok'); $('.lk-hint', lock).textContent = tt('lock.ok'); }, reduced ? 60 : 950);
      const finish = setTimeout(() => {
        if (onScan) { clearLockScan(lock); lock.hidden = true; onScan(); }
        else { unlock(lock, screen); if (after) after(); }
      }, reduced ? 140 : 1500);
      lockScans.set(lock, [tint, finish]);
    });
  }
  function unlock(lock, screen) {
    clearLockScan(lock); lock.hidden = true;
    screen.classList.add('unlocked');
    if (lock === tbLock) paintTabletGreeting();
  }
  function needTabletAccess(next) {
    if (window.GKDeviceAuth.session()?.kind === "member") {
      unlock(tbLock, tbScreen);
      next?.();
      if (!next) focusQ($('#tb-hello-title'));
      return;
    }
    pendingTabletRoute = {next};
    const request = pendingTabletRoute;
    const opened = window.GKDeviceAuth.openSite({
      returnTo: $('.lk-fp', tbLock),
      onAuthorized: () => {
        if (pendingTabletRoute !== request) return;
        pendingTabletRoute = null;
        unlock(tbLock,tbScreen);
        if (next) next(); else focusQ($('#tb-hello-title'));
      },
      onCancel: () => {if (pendingTabletRoute === request) pendingTabletRoute = null;}
    });
    if(!opened)pendingTabletRoute = null;
  }
  setupLock(tbLock, tbScreen, null, () => {
    tbLock.hidden = false;
    needTabletAccess();
  });

  /* tableti yeniden kilitle: ana ekrandaki Kilitle düğmesi ya da kasanın üstündeki kilit tuşu */
  function lockTablet() {
    pendingTabletRoute = null;
    if (!tbScreen.classList.contains('unlocked') && !lockScans.has(tbLock)) { focusQ($('.lk-fp', tbLock)); return; }
    const inside = tablet.contains(document.activeElement);
    goHome();
    tbScreen.classList.remove('unlocked');
    clearClosedApp();
    paintTabletGreeting();
    clearLockScan(tbLock);
    tbLock.classList.remove('in'); void tbLock.offsetWidth;
    tbLock.hidden = false; tbLock.classList.add('in');
    let h='';try{h=decodeURIComponent(location.hash.slice(1));}catch{clearHash();}
    if (FOLDERS.includes(h.split('/')[0]) || isHomeApp(h) || h.indexOf('yazi-') === 0) setHash('tablet');
    if (inside) focusQ($('.lk-fp', tbLock));
  }
  document.addEventListener('gk:device-session', event => { if (!event.detail) lockTablet(); else if(tbScreen.classList.contains('unlocked'))paintTabletGreeting(); });
  $('#tb-key').addEventListener('click', () => { const k = $('#tb-key'); k.classList.remove('press'); void k.offsetWidth; k.classList.add('press'); lockTablet(); });
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      const frame=$('#tablet-dev');
      if(entry && !entry.isIntersecting && entry.rootBounds && entry.boundingClientRect.bottom<=entry.rootBounds.top &&
        !frame.hasAttribute('data-tb-fullscreen') &&
        (tbScreen.classList.contains('unlocked')||lockScans.has(tbLock)))lockTablet();
    }).observe($('#tablet-dev'));
  } else {
    window.addEventListener('scroll',()=>{
      const frame=$('#tablet-dev');
      if(!frame.hasAttribute('data-tb-fullscreen') && frame.getBoundingClientRect().bottom<=0 &&
        (tbScreen.classList.contains('unlocked')||lockScans.has(tbLock)))lockTablet();
    },{passive:true});
  }

  function paintBlogFolder() {
    const box = $('[data-folder="blog"] .tb-fbox',tbGrid);
    if (box) box.innerHTML = folderPreview('blog',folderApps('blog'));
  }
  function folderPreview(f,apps) {
    const n = f==='blog' ? publicArticles.length : 0;
    return apps.slice(0,4).map(a=>glyph(a,'tb-mini')).join('')+(n?'<b class="tb-badge">'+n+'</b>':'');
  }
  function renderHome() {
    paintTabletGreeting();
    const group = (kind, label) => '<div class="tb-launch-' + kind + '" role="group" aria-label="' + esc(label) + '">';
    const en = tabletLang === 'en';
    tbGrid.innerHTML = group('folders', en ? 'Folders' : 'Klasörler') + FOLDERS.map(f => {
      const apps = folderApps(f);
      return '<button class="tb-fold" type="button" data-folder="' + f + '" style="--g1:' + FCOL[f][0] + ';--g2:' + FCOL[f][1] + '">' +
        '<span class="tb-fbox">' + folderPreview(f,apps) + '</span>' +
        '<span class="tb-name">' + esc(tt(FNAME[f])) + '</span></button>';
    }).join('') + '</div>' + group('apps', en ? 'Apps' : 'Uygulamalar') +
      homeApps().filter(a => !a.id.startsWith('utility-')).map(a =>
      '<button class="tb-fold" type="button" data-home-app="' + a.id + '">' +
      glyph(a, 'tb-glyph') + '<span class="tb-name">' + esc(a.name) + '</span></button>'
    ).join('') + '<a class="tb-fold tb-web-app" href="https://quatrostudios.com/" target="_blank" rel="noopener noreferrer">' +
      '<span class="tb-glyph tb-studio-logo"><img src="img/quatro-studios-launcher.webp" alt="" width="160" height="160" decoding="async"></span><span class="tb-name">' + esc(studioShortcut.name) + '</span></a></div>';
    Productivity.paintTabletWidgets();
  }
  function renderFolder() {
    tfTitle.textContent = tt(FNAME[curFolder]);
    tfGrid.innerHTML = folderApps(curFolder).map((a, i) => '<button class="tf-app" type="button" data-app="' + esc(a.id) + '" style="--d:' + (i * 35) + 'ms">' +
      glyph(a, 'tb-glyph') + '<span class="tb-name">' + esc(a.name) + '</span></button>').join('');
  }
  function openFolder(f, scroll) {
    Productivity.closeTabletDrawer();
    if (curApp) closeApp();
    curFolder = f; renderFolder();
    if (window.Achv) Achv.track('folders', f, FOLDERS.length, 'explorer', FOLDERS);
    tbHome.hidden = false; tbFolder.hidden = false; tbApp.hidden = true;
    tablet.classList.add('in-folder');
    focusQ($('.tf-app', tfGrid));
    if (scroll) showTablet();
  }
  let appCleanupTimer=0, appEntry=null;
  function clearClosedApp(){
    clearTimeout(appCleanupTimer);appCleanupTimer=0;
    if(tbApp.hidden)$$('.tapp',tbView).forEach(sec=>{sec.hidden=true;});
  }
  function closeApp() {
    if (curFolder === 'oyunlar') { Games.stop(); gamesOpen = false; }
    curApp = null; tbApp.hidden = true; tablet.classList.remove('in-app');
    $('#tablet-dev').removeAttribute('data-active-app');
    appEntry?.cancel();appEntry=null;
    if(reduced||root.classList.contains('az')||!tbScreen.classList.contains('unlocked'))clearClosedApp();
    else{clearTimeout(appCleanupTimer);appCleanupTimer=setTimeout(clearClosedApp,172);}
  }
  function showPart(sec, part) {
    $$('[data-part]', sec).forEach(el => { const p = el.getAttribute('data-part').split(' '); el.hidden = !(p.indexOf('*') >= 0 || p.indexOf(part) >= 0); });
    $$('.wrap > *', sec).forEach(el => { if (!el.hasAttribute('data-part')) el.hidden = true; });
  }
  function appName(f, id) { const a = (isHomeApp(f) ? homeApps() : f === 'projeler' ? projectApps() : folderApps(f)).find(x => x.id === id); return a ? a.name : tt(FNAME[f]); }
  function openApp(f, id, scroll) {
    if (f==='utility-clock'||f==='utility-calendar') {
      if (!tbScreen.classList.contains('unlocked')) return;
      const trigger=$('[data-home-app="' + f + '"]',tbScreen);
      if (!trigger) return;
      if (curApp||curFolder) goHome();
      tabletNavigation.remember({
        key:f+'/'+id,label:()=>appName(f,id),
        open:()=>{setHash(f);openApp(f,id);}
      });
      Productivity.openTabletUtilityWindow(f.slice(8),trigger);
      if (scroll) showTablet();
      return;
    }
    Productivity.closeTabletDrawer();
    if (f==='oyunlar' && !Games.supports(id)) {
      setHash('oyunlar');openFolder('oyunlar',scroll);return;
    }
    if (f==='projeler' && !projectApps().some(a=>a.id===id)) {
      setHash('projeler');openFolder('projeler',scroll);return;
    }
    if (f === 'codlab-lite' && !tbScreen.classList.contains('unlocked')) return;
    if (f === 'blog' && id === 'giris') { openFolder('blog', false); location.hash = 'terminal'; return; }
    if (curApp && curFolder === 'oyunlar') { Games.stop(); gamesOpen = false; }
    const switches=!tbApp.hidden&&(curFolder!==f||curApp!==id);
    clearTimeout(appCleanupTimer);appCleanupTimer=0;
    curFolder = f; curApp = id;
    if(f==='blog' && id==='hepsi')window.Achv?.unlock('reader');
    if(f==='yetenekler' && SKILLS.some(g=>g.cat===id))window.Achv?.track('skill-areas',id,3,'skills_map',SKILLS.map(g=>g.cat));
    tabletNavigation.remember({
      key:f+'/'+id,label:()=>appName(f,id),
      open:()=>{target=null;setHash(isHomeApp(f)?f:f+'/'+id);openApp(f,id);}
    });
    $('#tablet-dev').dataset.activeApp=f;
    $$('.tapp', tbView).forEach(sec => { sec.hidden = sec.id !== f; });
    const sec = $('#' + f);
    if(f==='yetenekler')renderSkills();
    if(f==='egitim')renderCourses();
    olderPost = null;
    if (f === 'blog' && id!=='hepsi') fetchOlderPost(id);
    showPart(sec, id);
    tbHome.hidden = true; tbFolder.hidden = true; tbApp.hidden = false;
    tablet.classList.add('in-app'); tablet.classList.remove('in-folder');
    tbTitle.textContent = appName(f, id); labelAppBack(f);
    if (f==='blog') { renderBlog(); if (id==='hepsi') loadPosts(); }
    tbView.scrollTop = 0;
    if(switches&&!reduced&&!root.classList.contains('az')&&typeof tbView.animate==='function'){
      appEntry?.cancel();
      appEntry=tbView.animate([{opacity:.55,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:156,easing:'cubic-bezier(.2,.7,.24,1)'});
    }
    if (f === 'oyunlar') {
      if (!gamesMounted) { Games.mount($('#games-body'), { t: k => tt(k), entrySurfaces: () => [tbApp, tbView], onMenu: () => { setHash('oyunlar'); openFolder('oyunlar'); } }); gamesMounted = true; }
      Games.start(id); gamesOpen = true;
    }
    if (f === 'codlab-lite') window.GKCodlabLite?.render($('#codlab-lite-host'), tabletLang);
    if (f === 'egitim') {
      placeTimeline();
      Achv.track('new-education-apps',id,4,'student',['okul','dersler','sertifika','diller']);
    }
    if (f.startsWith('utility-')) Achv.track('productivity-apps',f,4,'toolkit',Productivity.keys.map(key=>'utility-'+key));
    if (f === 'basarim' && window.Achv) Achv.show();
    if (f === 'ayarlar' && window.Settings) Settings.show();
    if (window.Achv) { if (FOLDERS.includes(f)) Achv.track('folders', f, FOLDERS.length, 'explorer', FOLDERS); if (f === 'oyunlar') Achv.track('games', id, 3, 'gamer'); }
    if (f === 'blog' && target) focusTarget();
    focusQ($('#tb-back'));
    if (scroll) showTablet();
  }
  function goHome() {
    Productivity.closeTabletDrawer();
    if (curApp) closeApp();
    curFolder = null; target = null;
    tbFolder.hidden = true; tbHome.hidden = false; tablet.classList.remove('in-folder', 'in-app');
    Productivity.paintTabletWidgets();
  }
  function goBack() {
    if (curApp && isHomeApp(curFolder)) {
      const app = curFolder;
      setHash('tablet'); goHome(); focusQ($('[data-home-app="' + app + '"]', tbScreen)||$('[data-tablet-dock="' + app.slice(8) + '"]',tbScreen));
    } else if (curApp) { const f = curFolder; setHash(f); openFolder(f); }
    else if (curFolder) { setHash('tablet'); goHome(); focusQ($('.tb-fold', tbGrid)); }
  }
  function tbRefresh() {
    renderHome();
    if (curApp) {
      tbTitle.textContent = appName(curFolder, curApp);
      labelAppBack(curFolder);
      if (curFolder === 'oyunlar') Games.start(curApp);
      if (curFolder === 'codlab-lite') window.GKCodlabLite?.render($('#codlab-lite-host'), tabletLang);
      if (curFolder === 'basarim' && window.Achv) Achv.show();
      if (curFolder === 'ayarlar' && window.Settings) Settings.show();
    }
    else if (curFolder) renderFolder();
  }
  $('#tb-back').addEventListener('click', goBack);
  const tabletNavigation=window.GKDeviceNavigation.install({
    screen:tbScreen,button:$('#tb-homebar'),language:$('#tablet-dev'),
    home:()=>{
      if(Productivity.closeTabletUtilityWindow())return;
      goHome();setHash('tablet');focusQ($('.tb-fold',tbGrid));
    }
  });
  tbScreen.addEventListener('gk:tablet-utility-window-close',e=>{
    if (location.hash==='#utility-'+e.detail.key) try { history.replaceState(null,'','#tablet'); } catch (_) {}
  });
  $('.tb-status-tools',tbScreen).addEventListener('click',e=>{
    const shortcut=e.target.closest('[data-home-app]');
    if(!shortcut||!tbScreen.classList.contains('unlocked'))return;
    const id=shortcut.dataset.homeApp;
    if(location.hash!=='#'+id)setHash(id);
    openApp(id,id);
  });
  tbGrid.addEventListener('click', e => {
    const studio=e.target.closest('.tb-web-app');
    if(studio){
      tabletNavigation.remember({key:'studio',label:()=>studioShortcut.name,open:()=>$('#tb-grid .tb-web-app')?.click()});
      return;
    }
    const direct = e.target.closest('[data-home-app]');
    if (direct) { const id = direct.dataset.homeApp; setHash(id); openApp(id, id); return; }
    const b = e.target.closest('[data-folder]'); if (!b) return;
    const f = b.dataset.folder; setHash(f); openFolder(f);
  });
  tfGrid.addEventListener('click', e => {
    const b = e.target.closest('[data-app]'); if (!b) return;
    const id = b.getAttribute('data-app'); target = null;
    if (curFolder === 'blog' && id === 'giris') { location.hash = 'blog/giris'; return; }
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

  const accountBanner=$('#tb-account-sync'),accountRetry=$('#tb-account-sync-retry');
  const syncWords={
    tr:{loading:'Hesabındaki veriler yükleniyor…',network:'Hesap eşitlemesi tamamlanamadı.',conflict:'Başka bir oturum aynı veriyi güncelledi. Bu oturumdaki değişiklikler kaydedilmedi.',limit:'Bu kayıt eşitleme sınırını aştı.',retry:'Yeniden dene'},
    en:{loading:'Loading your saved account data…',network:'Account sync could not finish.',conflict:'Another session changed the same data. Changes in this session weren’t saved.',limit:'This record exceeded the sync limit.',retry:'Try again'}
  };
  document.addEventListener('gk:account-state-status',({detail})=>{
    const kind=detail?.kind, words=syncWords[tabletLang];
    accountBanner.hidden=!words[kind];
    $('#tb-account-sync-text').textContent=words[kind]||'';
    accountRetry.textContent=words.retry;
    accountRetry.hidden=kind!=='network';
  });
  accountRetry.addEventListener('click',()=>window.GKAccountState?.retry());
  const storyId=id=>typeof id==='string'&&/^[\w-]{1,100}$/u.test(id);
  function paintBlogResume(){
    const box=$('#blog-resume'),link=$('#blog-resume-open'),clear=$('#blog-resume-clear');
    const id=window.GKDeviceAuth.session()?.kind==='member'&&window.GKAccountState?.get('blog','lastArticle','');
    const visible=curFolder==='blog'&&curApp==='hepsi'&&storyId(id);
    box.hidden=!visible;
    if(visible){
      link.href='#yazi-'+encodeURIComponent(id);
      link.textContent=tabletLang==='en'?'Resume your last article':'Son okuduğun yazıya dön';
      clear.textContent=tabletLang==='en'?'Clear':'Temizle';
    }else{link.removeAttribute('href');link.textContent='';clear.textContent='';}
  }
  $('#blog-resume-clear').addEventListener('click',()=>{
    if(window.GKAccountState?.remove('blog','lastArticle'))paintBlogResume();
  });
  document.addEventListener('gk:account-state',()=>{
    rememberBlogArticle();
    paintBlogResume();
  });

  /* ---------- blog (tablette) ---------- */
  let renderedBlog = null;
  function rememberBlogArticle(){
    const id = renderedBlog?.reader?.id;
    const state = window.GKAccountState;
    if(curFolder==='blog'&&curApp===id&&renderedBlog.state==='ok'&&storyId(id)&&
      window.GKDeviceAuth.session()?.kind==='member'&&state?.get('blog','lastArticle','')!==id)state?.set('blog','lastArticle',id);
  }
  function renderBlog() {
    if (curFolder!=='blog'||!curApp||curApp==='giris') return;
    const selected = curApp==='hepsi' ? '' : curApp;
    if (selected&&!publicById.has(selected)&&olderPost?.id!==selected)fetchOlderPost(selected);
    const detail = selected&&olderPost?.id===selected ? olderPost : null;
    const catalogued = selected ? publicById.get(selected) : null;
    const reader = catalogued || (localDels.has(selected)?null:detail?.post) || null;
    const state = selected&&!catalogued ? (detail?.state||'loading') : postsState;
    // Route changes may restore attributes even when the same reader DOM can be reused.
    const readerNav = $('#bl-reader-nav');
    readerNav.dataset.part = selected || '_reader'; readerNav.hidden = !selected;
    $('#bl-tools').hidden = !!selected || !publicArticles.length;
    paintBlogResume();
    const next = {
      selected,state,reader,
      articles:selected?null:publicArticles,
      query:selected?'':blogQ,tag:selected?'':blogTag,lang:tabletLang
    };
    if(renderedBlog && Object.keys(next).every(key=>next[key]===renderedBlog[key])){
      rememberBlogArticle(); return;
    }
    renderedBlog = next;
    const list = $('#post-list'), all=publicArticles;
    const filtering = !selected && (blogTag || blogQ.trim());
    const posts = selected ? (reader?[reader]:[]) : filtering ? all.filter(p => BlogStore.matches(p, blogQ, blogTag)) : all;
    if (!selected) {
      window.GKBlogCommunity?.mount($('#blog-community'),tabletLang,POSTS);
      renderBlogTools(all, posts, filtering);
    }
    list.classList.toggle('bl-index', !selected && posts.length > 0);
    let html = '';
    if (state === 'error') {
      html += '<div class="notice" data-part="*" role="status">' + esc(tt('blog.error')) +
        ' <button class="mini" type="button" data-blog-retry>' + esc(tt('blog.retry')) + '</button></div>';
    }
    if (selected && state === 'ok' && !posts.length) {
      html += '<div class="notice" role="status"><b>' + esc(tt('blog.notfound')) + '</b>' + esc(tt('blog.notfoundSub')) + '</div>';
    } else if (filtering && !posts.length && all.length) {
      html += '<div class="notice"><p>' + esc(tt('blog.noMatch')) + '</p><button class="mini" type="button" data-blog-clear>' + esc(tt('blog.clear')) + '</button></div>';
    } else if (!posts.length) {
      if (state === 'loading') html += '<p class="bl-loading" role="status">' + esc(tt('blog.loading')) + '</p>';
      else if (state === 'ok') html += '<div class="bl-empty"><span aria-hidden="true" class="bl-pen"><svg width="40" height="40" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="M6 41L16 18L32 13L37 18L30 33Z M6 41L22 25M29 11L35 5L44 14L38 20M16 42H42"/><circle cx="24" cy="23" r="3"/></svg></span>' +
        '<p class="empty-t">' + esc(tt('blog.empty')) + '</p><p class="mut">' + esc(tt('blog.emptySub')) + '</p></div>';
    } else if (!selected) {
      html += posts.map((p, index) => {
        const title = BlogStore.firstLine(p.text, 110) || tt('blog.untitled');
        const remainder = p.text.trim().split(/\r?\n/).slice(1).join('\n').replace(/^\s*#[^\n]*$/gm, '');
        const summary = BlogStore.firstLine(remainder, 155);
        const path = '#yazi-' + encodeURIComponent(p.id);
        return '<article class="bl-card" data-post-key="' + esc(p.id) + '"><span class="bl-no" aria-hidden="true">' + String(index + 1).padStart(2,'0') + '</span><div class="bp-when"><time datetime="' + esc(p.date) + '">' + esc(BlogStore.formatStamp(p.date, tabletLang)) +
          '</time><span class="bp-read">' + esc(tt('blog.read').replace('{n}', readMins(p.text))) + '</span></div>' +
          '<h3><a href="' + esc(path) + '">' + esc(title) + '</a></h3>' + (summary ? '<p>' + esc(summary) + '</p>' : '') +
          tagRow(p) + '<div class="bl-actions"><a class="bl-read" href="' + esc(path) + '" aria-label="' + esc(tt('blog.readPost') + ': ' + title) + '">' +
          esc(tt('blog.readPost')) + ' <span aria-hidden="true">→</span></a><span class="bl-like"></span></div></article>';
      }).join('');
    } else {
      html += posts.map(p => '<article class="bp bl-reader" data-id="' + esc(p.id) + '"><div class="bp-meta"><span class="bp-when"><time datetime="' + esc(p.date) + '">' +
        esc(BlogStore.formatStamp(p.date, tabletLang)) + '</time><span class="bp-read">' + esc(tt('blog.read').replace('{n}', readMins(p.text))) + '</span></span><button class="bp-link" type="button" data-link="' + esc(p.id) + '">' + esc(tt('blog.copy')) +
        '</button></div><div class="md">' + renderMarkdown(p.text) + '</div>' + tagRow(p) + '</article>').join('');
    }
    if (list.innerHTML !== html) {
      list.innerHTML = html;
      if (selected) $$('.bl-reader', list).forEach(addToc);
      if (selected && target) focusTarget();
    }
    rememberBlogArticle();
  }
  $('#post-list').addEventListener('click', e => {
    if (e.target.closest('[data-blog-retry]')) {
      if (curApp!=='hepsi' && !publicById.has(curApp)) { fetchOlderPost(curApp,true); renderBlog(); }
      else loadPosts(true);
    }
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
    const sum = document.createElement('summary'); sum.textContent = tt('blog.toc'); box.appendChild(sum);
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
    inp.placeholder = tt('blog.search');
    const count = Object.create(null);
    all.forEach(p => BlogStore.tags(p.text).forEach(x => { count[x] = (count[x] || 0) + 1; }));
    const names = Object.keys(count).sort((a, b) => count[b] - count[a] || a.localeCompare(b, 'tr'));
    if (blogTag && names.indexOf(blogTag) < 0) names.unshift(blogTag);
    box.innerHTML = names.length ? '<button class="bl-tag" type="button" data-tag="" aria-pressed="' + (!blogTag) + '">' + esc(tt('blog.allTags')) + '</button>' +
      names.map(x => '<button class="bl-tag" type="button" data-tag="' + esc(x) + '" aria-pressed="' + (x === blogTag) + '">#' + esc(x) + '<small>' + (count[x] || 0) + '</small></button>').join('') : '';
    out.textContent = all.length ? (filtering ? shown.length + ' / ' + all.length : all.length) + ' ' + tt('blog.posts') : '';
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
    try { navigator.clipboard.writeText(url).then(() => { b.textContent = tt('blog.copied'); setTimeout(() => { b.textContent = tt('blog.copy'); }, 1600); }, () => {}); } catch (x) { /* yok */ }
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
  const tickToggle = $('#tick-toggle'), tickRoot = $('#ticker');
  const tickReduce = matchMedia('(prefers-reduced-motion: reduce)');
  let tickChoice = null;
  function paintTickToggle() {
    const running = tickChoice ?? !(tickReduce.matches || document.documentElement.classList.contains('az'));
    tickRoot.dataset.flow = running ? 'on' : tickChoice === false ? 'paused' : 'off';
    tickRoot.toggleAttribute('data-flow-manual', tickChoice !== null);
    const label = lang === 'en'
      ? (running ? 'Pause announcements' : 'Play announcements')
      : (running ? 'Duyuru akışını duraklat' : 'Duyuru akışını başlat');
    tickToggle.setAttribute('aria-label', label);
    tickToggle.title = label;
    tickToggle.firstElementChild.textContent = running ? '⏸' : '▶';
  }
  tickToggle.addEventListener('click', () => {
    tickChoice = tickRoot.dataset.flow !== 'on';
    if(tickChoice)tview.scrollLeft=0;
    paintTickToggle();
  });
  tickReduce.addEventListener?.('change', paintTickToggle);
  new MutationObserver(paintTickToggle).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  function renderTicker() {
    paintTickToggle();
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
  window.addEventListener('gk:refresh-ticker',renderTicker);
  window.addEventListener('resize', () => { clearTimeout(renderTicker.tm); renderTicker.tm = setTimeout(renderTicker, 250); });

  /* ---------- Blog yayın paneli (#blog/giris; eski #terminal bağlantısı da çalışır) ---------- */
  const term = $('#term');
  let termBuilt = false, termOpen = false, termOpener = null, myPosts = [], registered = null, auth = { passkey: null, password: null };
  const errMsg = e => t('term.err.' + ((e && e.code) || 'http'));
  const FP_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M32 8c-11 0-20 7-22 17"/><path d="M54 25C52 15 43 8 32 8"/><path d="M18 46c-3-5-4-10-4-15 0-10 8-17 18-17s18 7 18 17"/><path d="M50 38c-1 6-3 11-6 15"/><path d="M24 54c-3-5-4-11-4-17 0-7 5-12 12-12s12 5 12 12c0 3 0 6-1 9"/><path d="M40 52c2-5 3-10 3-15"/><path d="M30 57c-3-6-4-13-4-20 0-3 3-6 6-6s6 3 6 6c0 8-2 15-5 21"/><path d="M32 37c0 8-1 15-4 22"/></svg>';

  function log(text, cls) {
    if (cls !== 'ok' && cls !== 'err') return;
    const m = $('#term-msg'); if (!m) return;
    m.className = 'term-msg ' + cls;
    m.textContent = text.replace(/^\[ ?(OK|HATA) ?\] /, '');
  }
  function buildTerm() {
    const copy = lang === 'en' ? {
      tag:'EDITOR', title:'Blog studio', heading:'New post', content:'Post content',
      titleLabel:'Title', titleHint:'Enter a title', help:'You can use Markdown in the post content.',
      recent:'Recent posts', owner:'Site owner'
    } : {
      tag:'YAYIN PANELİ', title:'Blog stüdyosu', heading:'Yeni paylaşım', content:'Yazı içeriği',
      titleLabel:'Başlık', titleHint:'Yazının başlığını gir', help:'Yazı içeriğinde Markdown kullanabilirsin.',
      recent:'Son paylaşımlar', owner:'Site sahibi'
    };
    const pen = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13 6 5 5M4 20l4.5-1 11-11a2 2 0 0 0 0-3l-1.5-1.5a2 2 0 0 0-3 0l-11 11L4 20Z"/><path d="M13 20h7"/></svg>';
    const cross = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    term.innerHTML = '<div class="term-win studio-window"><header class="studio-header"><span class="studio-icon">' + pen + '</span>' +
      '<div class="studio-brand"><span class="studio-kicker">' + esc(copy.tag) + '</span><h2 id="blog-studio-title">' + esc(copy.title) + '</h2></div>' +
      '<button class="studio-close" id="term-close" type="button" aria-label="' + esc(t('term.close')) + '">' + cross + '</button></header><div class="term-scroll studio-scroll">' +
      '<p class="term-msg" id="term-msg" role="status" aria-live="polite"></p>' +
      '<div class="tform fp-login" id="login-form" hidden>' +
      '<button class="fp-btn" id="fp-btn" type="button">' + FP_SVG + '<span id="fp-lbl">' + esc(t('term.fp.login')) + '</span></button>' +
      '<p class="mut fp-note" id="fp-note"></p>' +
      '<form class="pw-form studio-card" id="pw-form" autocomplete="on"><h3>' + esc(copy.owner) + '</h3><input type="text" name="username" value="geylani" autocomplete="username" hidden>' +
      '<label class="sr" for="pw-in" id="pw-lbl">' + esc(t('term.pw.label')) + '</label>' +
      '<input class="tin" id="pw-in" type="password" autocomplete="current-password" maxlength="200" spellcheck="false" placeholder="' + esc(t('term.pw.label')) + '">' +
      '<input class="tin" id="pw-in2" type="password" autocomplete="new-password" maxlength="200" spellcheck="false" hidden aria-label="' + esc(t('term.pw.again')) + '" placeholder="' + esc(t('term.pw.again')) + '">' +
      '<button class="tbtn" id="pw-btn" type="submit">' + esc(t('term.pw.login')) + '</button>' +
      '<p class="mut fp-note" id="pw-note"></p></form></div>' +
      '<form class="tform studio-layout" id="compose-form" hidden><section class="studio-card studio-compose" aria-labelledby="studio-compose-title"><h3 id="studio-compose-title">' + esc(copy.heading) + '</h3>' +
      '<label class="studio-field-label" for="post-title">' + esc(copy.titleLabel) + '</label>' +
      '<input class="tin" id="post-title" type="text" name="post-title" required maxlength="120" placeholder="' + esc(copy.titleHint) + '">' +
      '<label class="studio-field-label" for="post-text">' + esc(copy.content) + '</label><p class="studio-help" id="studio-help">' + esc(copy.help) + '</p>' +
      '<textarea class="tarea" id="post-text" aria-describedby="studio-help post-count" placeholder="' + esc(t('term.placeholder')) + '"></textarea>' +
      '<div class="trow studio-options"><label class="tchk"><input type="checkbox" id="post-announce"><span>' + esc(t('term.announce')) + '</span></label>' +
      '<span class="sp" id="post-count">0 ' + esc(t('term.chars')) + '</span></div>' +
      '<div class="trow studio-actions"><button class="tbtn" id="share-btn" type="submit">' + esc(t('term.share')) + '</button>' +
      '<button class="tbtn ghost" id="note-btn" type="button">' + esc(t('term.note')) + '</button></div></section>' +
      '<section class="studio-card studio-recent" aria-labelledby="studio-recent-title"><h3 id="studio-recent-title">' + esc(copy.recent) + '</h3><ul class="mine" id="my-posts"></ul></section>' +
      '<div class="trow studio-account">' +
      '<button class="tbtn ghost" id="addkey-btn" type="button">' + esc(t('term.fp.add')) + '</button>' +
      '<button class="tbtn ghost" id="setpw-btn" type="button" aria-expanded="false" aria-controls="setpw-form">' + esc(t('term.pw.set')) + '</button>' +
      '<button class="tbtn warn" id="logout-btn" type="button">' + esc(t('term.logout')) + '</button></div>' +
      '</form>' +
      '<form class="tform" id="setpw-form" hidden autocomplete="on"><input type="text" name="username" value="geylani" autocomplete="username" hidden>' +
      '<label class="pl" for="np-in">' + esc(t('term.pw.setIntro')) + '</label>' +
      '<input class="tin" id="np-in" type="password" autocomplete="new-password" maxlength="200" spellcheck="false" placeholder="' + esc(t('term.pw.new')) + '">' +
      '<input class="tin" id="np-in2" type="password" autocomplete="new-password" maxlength="200" spellcheck="false" placeholder="' + esc(t('term.pw.again')) + '" aria-label="' + esc(t('term.pw.again')) + '">' +
      '<div class="trow"><button class="tbtn" type="submit">' + esc(t('term.pw.save')) + '</button><button class="tbtn warn" id="setpw-cancel" type="button">' + esc(t('term.pw.cancel')) + '</button></div></form>' +
      '</div></div>';
    GKPassword.attach($('#pw-in'),lang);
    GKPassword.attach($('#pw-in2'),lang,'confirm');
    GKPassword.attach($('#np-in'),lang,'new');
    GKPassword.attach($('#np-in2'),lang,'confirm');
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
    if(PasskeyBlog.accountOnly){
      const label=lang==='en'?'Blog owner account password':'Blog sahibi hesabının şifresi';
      $('#pw-lbl').textContent=label; $('#pw-in').placeholder=label;
      $('#pw-in2').hidden=true; $('#pw-in').disabled=false; $('#pw-btn').disabled=false;
      $('#pw-note').textContent=lang==='en'?'Only the site owner can publish.':'Yalnızca site sahibi yazı yayımlayabilir.';
      note.textContent='';
      return;
    }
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
  function showCompose() { GKPassword.mask(term); $('#login-form').hidden = true; $('#compose-form').hidden = false; $('#setpw-form').hidden = true; $('#pw-in').value = ''; $('#pw-in2').value = ''; $('#post-title').focus(); renderMine(); updateAuthBtns(); }
  function updateAuthBtns() {
    const b = $('#setpw-btn'); if (!b) return;
    b.textContent = t(auth.password ? 'term.pw.change' : 'term.pw.set');
    $('#addkey-btn').hidden = !PasskeyBlog.supported();
    b.hidden = PasskeyBlog.accountOnly === true;
  }
  let editorViewSequence=0;
  async function showPanel() {
    const view=++editorViewSequence;
    const stillOpen=()=>termOpen&&view===editorViewSequence;
    try{
      if(!PasskeyBlog.session.get()&&!await PasskeyBlog.useDeviceMember()){
        if(stillOpen())showLogin();
        return;
      }
      if(!stillOpen())return;
      const status=await PasskeyBlog.status();
      if(!stillOpen())return;
      applyStatus(status);
      if(status.session){showCompose();refreshMine();}
      else{PasskeyBlog.session.clear();showLogin();}
    }catch(error){
      if(stillOpen()){PasskeyBlog.session.clear();log('[HATA] '+errMsg(error),'err');showLogin();}
    }
  }
  document.addEventListener('gk:device-session',()=>{
    if(!termBuilt||!termOpen||PasskeyBlog.session.get())return;
    if(!$('#compose-form').hidden){
      $('#post-title').value='';
      $('#post-text').value='';
      $('#post-count').textContent='0 '+t('term.chars');
      $('#compose-form').hidden=true;
    }
    void showPanel();
  });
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
    GKPassword.mask(term);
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
    showPanel();
  }
  function closeTerm(fromRoute) {
    if (!termOpen) return;
    GKPassword.mask(term);
    ++editorViewSequence; term.hidden = true; termOpen = false; document.body.style.overflow = '';
    if (!fromRoute && ['#terminal','#blog/giris'].includes(location.hash)) clearHash();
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
      myPosts = BlogStore.normalizePosts(list);
      const changed = replacePosts(myPosts);
      postsState = 'ok'; postsSettledAt = Date.now();
      renderMine(); paintFeed(changed);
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
    const area = $('#post-text'), title = $('#post-title');
    if (!PasskeyBlog.session.get()) { showLogin(); return; }
    const heading = title.value.replace(/[\r\n\u2028\u2029]/g, ' ').trim().slice(0,120);
    const body = area.value.trim();
    if (!heading) { log('[HATA] ' + (lang === 'en' ? 'Enter a title first.' : 'Önce bir başlık gir.'), 'err'); title.focus(); return; }
    if (kind === 'post' && !body) { log('[HATA] ' + t('term.empty'), 'err'); area.focus(); return; }
    const text = heading + (body ? '\n\n' + body : '');
    log('$ publish "' + BlogStore.firstLine(heading, 40) + '"', 'dim');
    log(t('term.sending'), 'dim');
    setBusy(true);
    PasskeyBlog.create(text, kind, kind === 'note' || $('#post-announce').checked).then(post => {
      localAdds = localAdds.concat([post]);
      myPosts = BlogStore.normalizePosts([post].concat(myPosts));
      const changed = replacePosts(myPosts); postsState = 'ok';
      title.value = ''; area.value = ''; $('#post-count').textContent = '0 ' + t('term.chars'); $('#post-announce').checked = false;
      renderMine(); paintFeed(changed);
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
      detailCache.delete(id);
      myPosts = myPosts.filter(p => p.id !== id);
      const changed = replacePosts(myPosts);
      renderMine(); paintFeed(changed);
      log('[ OK ] ' + t('term.deleted'), 'ok');
    }).catch(err => { log('[HATA] ' + errMsg(err), 'err'); onAuthFail(err); }).then(() => setBusy(false));
  }

  /* ---------- yönlendirme ---------- */
  function route() {
    pendingTabletRoute = null;
    if(location.hash.startsWith('#sifre-sifirla=')){
      const recovery=location.hash.slice('#sifre-sifirla='.length);
      history.replaceState(null,'',location.pathname+location.search);
      closeTerm(true);
      window.GKDeviceAuth.openSite({recovery});
      return;
    }
    let h='';try{h=decodeURIComponent(location.hash.slice(1));}catch{clearHash();}
    if (h === 'terminal' || h === 'blog/giris') { openTerm(); return; }
    closeTerm(true);
    const parts = h.split('/');
    if ((h === 'codlab-lite' || (parts[0] === 'araclar' && parts[1] === 'codlab-lite')) && !tbScreen.classList.contains('unlocked')) {
      history.replaceState(null, '', '#tablet');
      goHome(); showTablet(); return;
    }
    if (parts[0] === 'araclar' || isHomeApp(h)) {
      const app = isHomeApp(h) ? h : (isHomeApp(parts[1]) ? parts[1] : '');
      if (parts[0] === 'araclar') history.replaceState(null, '', '#' + (app || 'tablet'));
      if (app) { showTablet(); needTabletAccess(() => openApp(app, app, true)); }
      else { goHome(); showTablet(); }
      return;
    }
    if (h.indexOf('yazi-') === 0) { showTablet(); needTabletAccess(() => { target = h.slice(5); openApp('blog', target, true); }); return; }
    if (FOLDERS.indexOf(parts[0]) >= 0) {
      showTablet();
      needTabletAccess(() => {
        if (parts[1]) { if (curApp !== parts[1]) target = null; openApp(parts[0], parts[1], true); }
        else openFolder(parts[0], true);
      });
      return;
    }
    if (h === 'tablet') { if(!Productivity.closeTabletUtilityWindow())goHome(); showTablet(); return; }
    if (!h) goHome();
  }
  window.addEventListener('hashchange', () => { $('#bar').classList.remove('open'); route(); });
  document.addEventListener('keydown', e => {
    if (gamesOpen && Games.resultOpen()) return;
    if (e.key !== 'Escape') { if (gamesOpen && tabletInView() && tablet.contains(document.activeElement)) Games.key(e); return; }
    if (termOpen) closeTerm(false); else if ((curApp || curFolder) && tablet.contains(document.activeElement)) goBack();
  });

  /* ---------- bölüm dersleri ---------- */
  let coursesMarkupLang=null;
  function renderCourses() {
    if(coursesMarkupLang===tabletLang||typeof COURSES === 'undefined' || !$('#crs-now')) return;
    coursesMarkupLang=tabletLang;
    const li = (c, i) => '<li><span class="crs-order" aria-hidden="true">' + String(i + 1).padStart(2, '0') +
      '</span><div><strong>' + esc(tabletPick(c)) + '</strong><span class="crs-meta"><code>' + esc(c.c) +
      '</code>' + (c.el ? ' <em>' + esc(tt('crs.elective')) + '</em>' : '') + '</span></div></li>';
    $('#crs-now').innerHTML = COURSES.now.map(li).join('');
    $('#crs-done').innerHTML = COURSES.done.map(li).join('');
    $('#crs-count').textContent = new Intl.NumberFormat(tabletLoc()).format(COURSES.done.length);
    $('#crs-learned').innerHTML = COURSES.learned.map(x => '<span class="lchip">' + esc(typeof x === 'string' ? x : tabletPick(x)) + '</span>').join('');
  }

  /* ---------- zaman çizelgesi ---------- */
  function placeTimeline() {
    const now = Date.now();
    const md = new Intl.DateTimeFormat(tabletLoc(), { month:'long', year:'numeric', timeZone:'UTC' });
    $$('#tl [data-when]').forEach(mark => {
      const date = mark.getAttribute('data-when');
      $('time', mark).textContent = md.format(date === 'today' ? now : Date.parse(date));
    });
  }

  /* ---------- Hakkımda: tarayıcı içi Linux masaüstü ---------- */
  window.GKAboutLinux?.init({t, loc, store});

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

  placeTimeline();
  updateClock();
  renderBlog();
  renderTicker();
  loadPosts();
  route();
  const h0 = location.hash.slice(1);
  if (h0 && h0 !== 'terminal' && h0 !== 'tablet' && !isHomeApp(h0) && FOLDERS.indexOf(h0.split('/')[0]) < 0 && h0.indexOf('yazi-') !== 0) { const el = document.getElementById(h0); if (el) el.scrollIntoView(); }
  if (motionPreference && motionPreference.addEventListener) motionPreference.addEventListener('change', event => {
    reduced = event.matches;
  });

}

/* çevrimdışı destek: siteyi bir kez açan, bağlantı kopsa da açabilir */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const cacheAfterPaint=()=> {
    const register=()=>navigator.serviceWorker.register('/sw.js').catch(() => {});
    if('requestIdleCallback' in window)window.requestIdleCallback(register,{timeout:2200});
    else setTimeout(register,800);
  };
  if(document.readyState==='complete')cacheAfterPaint();
  else window.addEventListener('load',cacheAfterPaint,{once:true});
}
