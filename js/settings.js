/* Site appearance belongs to the menu. Tablet appearance, language and notifications are independent. */
(function () {
  var root = document.documentElement;
  var tablet = document.getElementById('tablet-dev');
  var KEY = 'gk_theme', TAB = 'gk_tablet_theme';
  var prefs = {gk_theme:'siteTheme',gk_tablet_theme:'tabletTheme',gk_wall:'tabletWall'};
  var currentScope = () => window.GKAccountState ? window.GKAccountState.scope() : 'device';
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  var t = function (k) { return k; }, language = () => 'tr', changeLanguage = () => {};
  var body = null;
  var armed = false, armTimer = 0;

  function get(k) {
    var scope=currentScope();
    try { return scope==='device' ? localStorage.getItem(k) : scope ? window.GKAccountState.get('preferences',prefs[k],null) : null; }
    catch (_) { return null; }
  }
  function set(k,v) {
    var scope=currentScope();
    try { if(scope==='device')localStorage.setItem(k,v);else if(scope)window.GKAccountState.set('preferences',prefs[k],v); } catch (_) {}
  }
  function del(k) { try { localStorage.removeItem(k); } catch (_) {} }

  function mode() { var m = get(KEY); return ['light','auto','color-access'].includes(m) ? m : 'dark'; }
  function tabletMode() { var m = get(TAB); return ['light','auto','color-access'].includes(m) ? m : 'dark'; }
  function isLight(m) { return m === 'light' || (m === 'auto' && !!(mq && mq.matches)); }

  function apply() {
    var m = mode(), on = isLight(m), access = m === 'color-access';
    var was = root.classList.contains('light'), wasAccess = root.classList.contains('color-access');
    root.classList.toggle('light', on);
    root.classList.toggle('color-access', access);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) { const color=getComputedStyle(root).getPropertyValue('--neon-bg').trim(); meta.setAttribute('content',color|| (on?'#f6f8f7':'#0c151f')); }
    if (was !== on || wasAccess !== access) { try { window.dispatchEvent(new CustomEvent('gk-theme', { detail: { light: on, mode: m } })); } catch (e) {} }
  }

  /* The wallpaper is a tablet preference only. */
  var WALLS = ['aurora', 'gece', 'gunbatimi', 'orman', 'sade'];
  function wall() { var w = get('gk_wall'); return WALLS.indexOf(w) > 0 ? w : 'aurora'; }
  function applyWall() { var w = wall(); if (!tablet) return; if (w === 'aurora') tablet.removeAttribute('data-wall'); else tablet.setAttribute('data-wall', w); }
  function setWall(w) {
    if (WALLS.indexOf(w) < 0) return false;
    set('gk_wall', w);
    applyWall();
    render();
    return true;
  }

  function setMode(m) {
    if (!['dark','light','auto','color-access'].includes(m)) return;
    set(KEY, m);
    apply();
  }
  function applyTablet(){ const mode=tabletMode(); if(tablet) tablet.dataset.tabTheme=mode==='color-access'?mode:isLight(mode)?'light':'dark'; }
  function setTabletMode(m){
    if (!['dark','light','auto','color-access'].includes(m)) return;
    set(TAB,m);
    applyTablet(); if(m==='color-access')window.Achv?.unlock('palette'); render();
  }
  if (mq) {
    var onOs = function () { if (mode() === 'auto') apply(); if (tabletMode() === 'auto') { applyTablet(); render(); } };
    if (mq.addEventListener) mq.addEventListener('change', onOs); else if (mq.addListener) mq.addListener(onOs);
  }

  /* Bu tarayıcıdaki oyun ve bulmaca verileri. Blog oturumu, dil ve ayarlar silinmez. */
  function dataKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k === 'gk.achv' || k === 'gk.daily' || k === 'gk.flags' || /^gk_best_/.test(k)) out.push(k);
      }
    } catch (e) {}
    return out;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function group(title, lead) {
    var g = el('fieldset', 'st-group');
    g.appendChild(el('legend', 'st-h', title));
    if (lead) g.appendChild(el('p', 'st-lead', lead));
    return g;
  }

  function choices(name, opts, cur, onPick) {
    var row = el('div', 'st-seg');
    opts.forEach(function (o) {
      var lab = el('label', 'st-opt');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = name; inp.value = o.v; inp.checked = o.v === cur;
      inp.addEventListener('change', function () { if (inp.checked) onPick(o.v); });
      lab.appendChild(inp);
      var sp = el('span', '', o.l);
      if (o.sw) { var sw = el('i', 'st-sw st-sw-' + o.v); sw.setAttribute('aria-hidden', 'true'); sp.insertBefore(sw, sp.firstChild); }
      lab.appendChild(sp);
      row.appendChild(lab);
    });
    return row;
  }

  function render() {
    if (!body) body = document.getElementById('st-body');
    if (!body) return;
    var focusName = document.activeElement && document.activeElement.name;
    body.textContent = '';

    var card=el('header','st-private-card');card.append(el('span','st-private-kicker',t('st.device.kicker')),el('h2','',t('st.device.title')),el('p','',t('st.device.help')));body.append(card);
    var g1 = group(t('st.theme'), t('st.themeLead'));
    g1.appendChild(choices('st-theme', [
      { v: 'dark', l: t('st.dark') }, { v: 'light', l: t('st.light') }, { v: 'auto', l: t('st.auto') }, { v: 'color-access', l: t('device.colorAccess') }
    ], tabletMode(), setTabletMode));
    if (tabletMode() === 'auto') g1.appendChild(el('p', 'st-note', t(isLight('auto') ? 'st.autoNowLight' : 'st.autoNowDark')));
    if(tabletMode()==='color-access')g1.appendChild(el('p','st-note',t('device.colorAccessHelp')));
    body.appendChild(g1);

    var gw = group(t('st.wall'), t('st.wallLead'));
    gw.appendChild(choices('st-wall', WALLS.map(function (w) { return { v: w, l: t('st.wall.' + w), sw: true }; }), wall(), setWall));
    body.appendChild(gw);

      var g3 = group(t('st.lang'), null);
    g3.appendChild(choices('st-lang', [
      { v: 'tr', l: 'Türkçe' }, { v: 'en', l: 'English' }
    ], language(), changeLanguage));
    body.appendChild(g3);

    if (currentScope() === 'device') {
    var g4 = group(t('st.data'), t('st.dataLead'));
    var n = dataKeys().length;
    var b = el('button', 'btn st-clear', t(armed ? 'st.clearSure' : 'st.clear'));
    b.type = 'button';
    b.disabled = n === 0;
    b.addEventListener('click', function () {
      if (currentScope() !== 'device') return;
      if (!armed) {
        armed = true; render();
        clearTimeout(armTimer);
        armTimer = setTimeout(function () { armed = false; render(); }, 6000);
        var again = body.querySelector('.st-clear'); if (again) again.focus();
        return;
      }
      clearTimeout(armTimer); armed = false;
      dataKeys().forEach(del);
      render();
      var msg = body.querySelector('.st-msg'); if (msg) msg.textContent = t('st.cleared');
      var nb = body.querySelector('.st-clear'); if (nb) nb.focus();
    });
    if (armed) b.classList.add('st-armed');
    g4.appendChild(b);
    var msg = el('p', 'st-msg', n === 0 ? t('st.empty') : '');
    msg.setAttribute('role', 'status');
    g4.appendChild(msg);
    body.appendChild(g4);
    }

    if (focusName) {
      var back = body.querySelector('input[name="' + focusName + '"]:checked');
      if (back) back.focus();
    }
  }

  apply();
  applyWall();
  applyTablet();
  var hydrated = () => { armed=false; clearTimeout(armTimer); apply(); applyWall(); applyTablet(); render(); };
  document.addEventListener('gk:account-state', hydrated);
  document.addEventListener('gk:device-session', () => queueMicrotask(hydrated));
  window.addEventListener('storage',e=>{ if(currentScope()!=='device')return; if(e.key===TAB) applyTablet(); if(e.key===KEY) apply(); if(e.key==='gk_wall') applyWall(); });
  window.Settings = {
    init: function (o) { if (o?.t) t = o.t; if(o?.language)language=o.language; if(o?.changeLanguage)changeLanguage=o.changeLanguage; },
    show: function () { render(); },
    mode: mode,
    setMode: setMode,
    wall: wall,
    setWall: setWall,
    walls: WALLS,
    _apply: apply
  };
})();
