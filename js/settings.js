/* Araçlar > Ayarlar: tema (koyu, açık, cihaza göre), hareketi azalt, dil ve bu tarayıcıdaki
   oyun verilerini silme. Tercihler yalnızca bu tarayıcıda (localStorage) tutulur.
   Tema sınıfı sayfa çizilmeden önce early.js tarafından konur; burası değişiklikleri uygular. */
(function () {
  var root = document.documentElement;
  var KEY = 'gk_theme';
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  var t = function (k) { return k; };
  var body = null;
  var armed = false, armTimer = 0;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function mode() { var m = get(KEY); return m === 'light' || m === 'auto' ? m : 'dark'; }
  function isLight(m) { return m === 'light' || (m === 'auto' && !!(mq && mq.matches)); }

  function apply() {
    var on = isLight(mode());
    var was = root.classList.contains('light');
    root.classList.toggle('light', on);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', on ? '#f3f7f6' : '#061215');
    if (was !== on) { try { window.dispatchEvent(new CustomEvent('gk-theme', { detail: { light: on } })); } catch (e) {} }
  }

  /* tablet duvar kâğıdı: aurora varsayılan, öbürleri <html data-wall="..."> ile */
  var WALLS = ['aurora', 'gece', 'gunbatimi', 'orman', 'sade'];
  function wall() { var w = get('gk_wall'); return WALLS.indexOf(w) > 0 ? w : 'aurora'; }
  function applyWall() { var w = wall(); if (w === 'aurora') root.removeAttribute('data-wall'); else root.setAttribute('data-wall', w); }
  function setWall(w) {
    if (WALLS.indexOf(w) < 0) return false;
    if (w === 'aurora') del('gk_wall'); else set('gk_wall', w);
    applyWall();
    render();
    return true;
  }

  function setMode(m) {
    if (m === 'dark') del(KEY); else set(KEY, m);
    apply();
    render();
  }

  if (mq) {
    var onOs = function () { if (mode() === 'auto') { apply(); render(); } };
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

    var g1 = group(t('st.theme'), t('st.themeLead'));
    g1.appendChild(choices('st-theme', [
      { v: 'dark', l: t('st.dark') }, { v: 'light', l: t('st.light') }, { v: 'auto', l: t('st.auto') }
    ], mode(), setMode));
    if (mode() === 'auto') g1.appendChild(el('p', 'st-note', t(isLight('auto') ? 'st.autoNowLight' : 'st.autoNowDark')));
    body.appendChild(g1);

    var gw = group(t('st.wall'), t('st.wallLead'));
    gw.appendChild(choices('st-wall', WALLS.map(function (w) { return { v: w, l: t('st.wall.' + w), sw: true }; }), wall(), setWall));
    body.appendChild(gw);

    var g2 = group(t('st.motion'), t('st.motionLead'));
    var osRed = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var az = root.classList.contains('az');
    g2.appendChild(choices('st-motion', [
      { v: 'on', l: t('st.motionNormal') }, { v: 'off', l: t('st.motionLess') }
    ], osRed || az ? 'off' : 'on', function (v) {
      var btn = document.getElementById('hareket-btn');
      var want = v === 'off';
      if (want !== root.classList.contains('az') && btn && !btn.hidden) btn.click();
      render();
    }));
    if (osRed) {
      g2.querySelectorAll('input').forEach(function (i) { i.disabled = true; });
      g2.appendChild(el('p', 'st-note', t('st.motionOs')));
    }
    body.appendChild(g2);

    var g3 = group(t('st.lang'), null);
    g3.appendChild(choices('st-lang', [
      { v: 'tr', l: 'Türkçe' }, { v: 'en', l: 'English' }
    ], root.lang === 'en' ? 'en' : 'tr', function (v) {
      var btn = document.getElementById('lang-btn');
      if (btn && root.lang !== v) btn.click();
    }));
    body.appendChild(g3);

    var g4 = group(t('st.data'), t('st.dataLead'));
    var n = dataKeys().length;
    var b = el('button', 'btn st-clear', t(armed ? 'st.clearSure' : 'st.clear'));
    b.type = 'button';
    b.disabled = n === 0;
    b.addEventListener('click', function () {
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

    if (focusName) {
      var back = body.querySelector('input[name="' + focusName + '"]:checked');
      if (back) back.focus();
    }
  }

  apply();
  applyWall();
  window.Settings = {
    init: function (o) { if (o && o.t) t = o.t; },
    show: function () { render(); },
    mode: mode,
    setMode: setMode,
    wall: wall,
    setWall: setWall,
    walls: WALLS,
    _apply: apply
  };
})();
