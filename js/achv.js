/* Başarımlar: siteyi gezerken açılan küçük rozetler ve birkaç gizli sürpriz.
   Doğrulanmış hesap kendi rozetlerini kullanır; cihaz geçmişi ayrı kalır. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = () => ((document.getElementById('tablet-dev')||document.documentElement).lang === 'en' ? 'en' : 'tr');
  const T = k => { const D = window.I18N || {}; return ((D[L()] || {})[k]) || ((D.tr || {})[k]) || k; };

  /* sıra görünümdeki sıradır; gizliler açılana kadar ??? görünür */
  const LIST = [
    { id:'files',group:'discovery',ic:'M3 6h7l2 3h9v11H3zM8 14h8' },
    { id:'reader',group:'discovery',ic:'M12 6v14M3 4l9 2 9-2v14l-9 2-9-2z' },
    { id:'tactics',group:'games',ic:'M4 5h16v14H4zM8 10h8M8 14h5' },
    { id:'skills_map',group:'discovery',ic:'M4 16l6-9 5 5 5-8M15 4h5v5' },
    { id: 'explorer', ic: 'M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7z' },
    { id: 'first_flag', ic: 'M5 21V4M5 4h11l-2 4 2 4H5' },
    { id: 'all_flags', ic: 'M4 21V4M4 4h8l-1.5 3L12 10H4M14 6h6l-1.5 3L20 12h-6' },
    { id: 'daily', ic: 'M4 5h16v15H4zM4 9h16M9 3v4M15 3v4M9 14l2 2 4-4' },
    { id: 'streak3', ic: 'M12 3c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-4 0-7z' },
    { id: 'streak7', ic: 'M12 2c1.5 3.5 6 5 6 10a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 0 3 1.5 4 3 4 0-4-1.5-5 0-8z' },
    { id: 'sharp', ic: 'M12 5C6 5 2.5 12 2.5 12S6 19 12 19s9.5-7 9.5-7S18 5 12 5zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z' },
    { id: 'gamer', ic: 'M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.5 1.6L15 14H9l-1.5 1.6A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4zM7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01' },
    { id: 'bilingual', ic: 'M3 5h10M8 3v2M5 5c0 4 3 7 6 8M11 5c0 4-3 7-7 9M13 21l4-10 4 10M14.5 17h5' },
    { id: 'cv', ic: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7' },
    { id:'toolkit',group:'dailyUse',ic:'M3 8h18v12H3zM8 8V4h8v4M3 13h18M10 13v3h4v-3' },
    { id:'quick_note',group:'dailyUse',ic:'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5' },
    { id:'check_off',group:'dailyUse',ic:'M4 5h16v14H4zM8 12l3 3 5-6' },
    { id:'planner',group:'dailyUse',ic:'M4 6h16v14H4zM4 10h16M8 4v4M16 4v4M10 15h4' },
    { id:'student',group:'discovery',ic:'M2 8l10-5 10 5-10 5zM5 11v5l7 4 7-4v-5' },
    { id:'certificate',group:'discovery',ic:'M3 4h18v12H3zM7 8h10M7 12h5M16 16v5l2-1 2 1v-5' },
    { id:'wide_screen',group:'discovery',ic:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' },
    { id:'palette',group:'discovery',ic:'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7c-1.6-1 .2-3.3 2-3.3h2a3 3 0 0 0 3-3c0-4-4-8-9-8ZM7 9h.01M11 7h.01M15 8h.01' },
    { id:'first_victory',group:'games',ic:'M6 4h12v4a6 6 0 0 1-12 0zM6 6H3v2c0 2 1.5 4 4 4M18 6h3v2c0 2-1.5 4-4 4M12 14v5M8 20h8' },
    { id:'arcade_five',group:'games',ic:'M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5 2l-2-2h-4l-2 2a3 3 0 0 1-5-2v-1a4 4 0 0 1 4-4zM8 10v4M6 12h4M16 12h.01M18 13h.01' },
    { id:'record_runner',group:'games',ic:'M4 17l6-6 4 3 6-8M15 6h5v5' },
    { id: 'night', hidden: true, ic: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z' },
    { id: 'sudo', hidden: true, ic: 'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2' },
    { id: 'rm', hidden: true, ic: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6' },
    { id: 'konami', hidden: true, ic: 'M12 4v16M4 12h16M7 7l10 10M17 7L7 17' }
  ];
  const IDS = LIST.map(a => a.id);
  // Retired tools cannot earn new badges. Already earned badges remain in the collection.
  const RETIRED = new Set(['first_flag', 'all_flags', 'daily', 'streak3', 'streak7', 'sudo', 'rm']);
  const KEY = 'gk.achv';
  const ARCADE = ['g2048','mines','sudoku','kelime','blok','yilan','xox','hafiza'];
  const SET_IDS = {
    folders:['yetenekler','projeler','egitim','blog','oyunlar'],
    games:ARCADE.concat(['oltalama','sifre']),
    'games-finished':ARCADE,
    'new-education-apps':['okul','dersler','sertifika','diller'],
    'productivity-apps':['utility-clock','utility-calendar','utility-todo','utility-notes'],
    'skill-areas':['dev','ops','sec','soft']
  };
  const scope = () => window.GKAccountState ? window.GKAccountState.scope() : 'device';
  function clean(o) {
    const got = {}, sets = {};
    for (const id of IDS) {
      const date = o?.got?.[id];
      if (Number.isSafeInteger(date) && date > 0 && date <= 4102444800000) got[id] = date;
    }
    for (const [key, ids] of Object.entries(SET_IDS)) {
      const list = o?.sets?.[key];
      if (Array.isArray(list)) sets[key] = ids.filter(value => list.includes(value));
    }
    return {got, sets};
  }
  function load() {
    const current = scope();
    try {
      if (current === 'device') return clean(JSON.parse(localStorage.getItem(KEY) || '{}'));
      if (current) return clean(window.GKAccountState.get('achievements','state',null));
    } catch (_) { /* malformed data */ }
    return clean(null);
  }
  function save(st) {
    const current = scope();
    if (!current) return false;
    try {
      const state = clean(st);
      if (current === 'device') localStorage.setItem(KEY, JSON.stringify(state));
      else if (window.GKAccountState.set('achievements','state',state) === false) return false;
      return true;
    } catch (_) { return false; }
  }

  /* ---------- bildirim ---------- */
  let toastEl = null, toastTimer = 0, exitTimer = 0, toastScope = scope();
  const queue = [];
  function toast(id) {
    toastScope = scope();
    queue.push(id);
    if (queue.length === 1) nextToast();
  }
  function nextToast() {
    if (!queue.length) return;
    if (!toastEl) {
      toastEl = document.createElement('a');
      toastEl.className = 'ach-toast'; toastEl.href = '#basarim';
      toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      toastEl.hidden = true;
      document.body.appendChild(toastEl);
    }
    const id = queue[0];
    toastEl.innerHTML = '<span class="ach-tic">' + svg(LIST.find(a => a.id === id).ic) + '</span><span><small>' + esc(T('ac.unlocked')) + '</small><b>' + esc(T('ac.' + id)) + '</b></span>';
    toastEl.hidden = false; toastEl.classList.remove('out');
    document.dispatchEvent(new CustomEvent('gk:audio-cue', {detail:{id:'notification',scope:'tablet'}}));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('out');
      exitTimer=setTimeout(() => { toastEl.hidden = true; queue.shift(); nextToast(); }, 300);
    }, 3600);
  }
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';

  /* ---------- açma ---------- */
  function unlock(id, quiet) {
    if (IDS.indexOf(id) < 0) return false;
    const st = load();
    if (st.got[id]) return false;
    st.got[id] = Date.now(); if (!save(st)) return false;
    if (!quiet) toast(id);
    const el = $('#ac-body');
    if (el && !el.closest('[hidden]')) render(el);
    return true;
  }
  function track(set, value, need, id, allowed) {
    if (!Object.hasOwn(SET_IDS,set) || !SET_IDS[set].includes(value)) return;
    const st = load(), old = Array.isArray(st.sets[set]) ? st.sets[set] : [];
    const a = allowed ? old.filter(v => allowed.includes(v)) : old.slice();
    if (!a.includes(value)) a.push(value);
    if (a.length !== old.length || a.some((v,i) => v !== old[i])) { st.sets[set] = a; save(st); }
    if (a.length >= need) unlock(id);
  }

  /* daha önce bulunan bayrakları ve bulmaca serisini sessizce say */
  function sync() {
    if (scope() !== 'device') return;
    try {
      const f = JSON.parse(localStorage.getItem('gk.flags') || '[]');
      if (Array.isArray(f) && f.length) { unlock('first_flag', true); if (f.length >= 6) unlock('all_flags', true); }
      const d = JSON.parse(localStorage.getItem('gk.daily') || '{}');
      if (d && d.best >= 1) unlock('daily', true);
      if (d && d.best >= 3) unlock('streak3', true);
      if (d && d.best >= 7) unlock('streak7', true);
    } catch (e) { /* bozuk kayıt */ }
  }

  /* ---------- sürprizler ---------- */
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let kpos = 0;
  document.addEventListener('keydown', e => {
    const k = String(e.key || '').toLowerCase();
    kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) {
      kpos = 0;
      const root = document.documentElement;
      const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!calm) { root.classList.add('ach-glitch'); setTimeout(() => root.classList.remove('ach-glitch'), 2400); }
      try { console.log('%c↑↑↓↓←→←→BA', 'font:700 18px monospace;color:#f5b638'); } catch (err) { /* konsol yok */ }
      unlock('konami');
    }
  });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (a && /(^|\/)cv\//.test(a.getAttribute('href'))) unlock('cv');
    if (a && /(?:^|\/)sertifika\/[^/]+\.pdf(?:$|[?#])/.test(a.getAttribute('href'))) unlock('certificate');
    if (e.target.closest && e.target.closest('#lang-btn')) unlock('bilingual');
  });

  /* ---------- görünüm ---------- */
  function render(el) {
    const groups=['discovery','dailyUse','games','secrets'];
    const type=a=>a.group||(a.hidden?'secrets':a.id==='gamer'?'games':'discovery');
    const st = load(), shown = LIST.filter(a => !RETIRED.has(a.id) || st.got[a.id]), n = shown.filter(a => st.got[a.id]).length;
    const fmt = ms => { try { return new Date(ms).toLocaleDateString(L() === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
    el.innerHTML =
      '<p class="ac-prog"><b>' + n + ' / ' + shown.length + '</b> ' + esc(T('ac.progress')) + '</p>' +
      '<progress class="ac-bar" max="' + shown.length + '" value="' + n + '"></progress>' +
      groups.map(group=>{
        const members=shown.filter(a=>type(a)===group);
        if(!members.length)return '';
        const earned=members.filter(a=>st.got[a.id]).length;
        return '<section class="ac-category"><h3>'+esc(T('ac.group.'+group))+' <small>'+earned+' / '+members.length+'</small></h3><ul class="ac-grid">'+members.map(a => {
        const got = !!st.got[a.id], secret = a.hidden && !got;
        return '<li class="ac-item' + (got ? ' got' : '') + '">' +
          '<span class="ac-ic">' + svg(secret ? 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5h.01' : a.ic) + '</span>' +
          '<span class="ac-tx"><b>' + esc(secret ? '???' : T('ac.' + a.id)) + '</b><span>' + esc(secret ? T('ac.secret') : T('ac.' + a.id + '.d')) + '</span>' +
          (got ? '<small>' + esc(fmt(st.got[a.id])) + '</small>' : '') + '</span>' +
          '<span class="vh">' + esc(got ? T('ac.done') : T('ac.locked')) + '</span></li>';
      }).join('') + '</ul></section>';}).join('');
  }

  document.addEventListener('toggle',e=>{
    if(!e.target.open)return;
    if(e.target.matches('.cp-certificate-folder'))unlock('files');
    if(e.target.matches('.game-brief'))unlock('tactics');
  },true);

  window.Achv = {
    unlock, track,
    show() { const el = $('#ac-body'); if (el) render(el); },
    list: () => LIST.map(a => a.id),
    _reset() { save({ got: {}, sets: {} }); }
  };
  function refreshScope() {
    if (toastScope !== scope()) {
      clearTimeout(toastTimer);
      clearTimeout(exitTimer);
      queue.length = 0;
      kpos = 0;
      if (toastEl) toastEl.hidden = true;
      toastScope = scope();
    }
    const el = $('#ac-body');
    if (el && !el.closest('[hidden]')) render(el);
  }
  document.addEventListener('gk:account-state', refreshScope);
  document.addEventListener('gk:device-session', () => queueMicrotask(refreshScope));
  sync();
  const h = new Date().getHours();
  const initialScope=scope();
  if (h >= 0 && h < 5) setTimeout(() => { if (scope() === initialScope) unlock('night'); }, 4000);
})();
