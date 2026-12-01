/* Sağdan açılan mini oyunlar: Şifre Kır, Paket Yılanı, Güvenlik Duvarı. Kurallar games-core.js'te. */
var Games = (function () {
  var api = null, root = null, active = null;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var t = function (k) { return api ? api.t(k) : k; };
  var best = function (k, v) {
    try { if (v === undefined) return Number(localStorage.getItem('gk_best_' + k)) || 0; localStorage.setItem('gk_best_' + k, String(v)); } catch (e) { return 0; }
  };
  var LIST = [
    { id: 'hack', icon: '&gt;_' },
    { id: 'snake', icon: '@·' },
    { id: 'fw', icon: '|&lt;' }
  ];

  function mount(el, a) { root = el; api = a; menu(); }
  function stop() { if (active && active.stop) active.stop(); active = null; }
  function key(e) { if (active && active.key) active.key(e); }

  function menu() {
    stop();
    root.innerHTML = '<p class="gm-cmd"><span class="pr">$</span> ls ~/oyunlar</p><div class="gm-list">' + LIST.map(function (g) {
      var b = best(g.id);
      return '<article class="gm-card"><div class="gm-ic" aria-hidden="true">' + g.icon + '</div><div class="gm-info"><h3>' + esc(t('g.' + g.id + '.name')) + '</h3>' +
        '<p>' + esc(t('g.' + g.id + '.desc')) + '</p><p class="gm-meta">' + esc(t('g.' + g.id + '.dur')) + (b ? ' · ' + esc(t('games.best')) + ': ' + b : '') + '</p></div>' +
        '<button class="tbtn" type="button" data-game="' + g.id + '">' + esc(t('games.play')) + '</button></article>';
    }).join('') + '</div>';
  }

  function frame(id, inner) {
    root.innerHTML = '<div class="gm-top"><button class="mini" type="button" data-menu>' + esc(t('games.back')) + '</button>' +
      '<span class="gm-title">' + esc(t('g.' + id + '.name')) + '</span></div><div class="gm-term" id="gm-stage">' + inner + '</div>';
    return root.querySelector('#gm-stage');
  }
  function endScreen(stage, id, score, msgKey, extra) {
    var prev = best(id), rec = score > prev;
    if (rec) best(id, score);
    var box = document.createElement('div');
    box.className = 'gm-end';
    box.innerHTML = '<p class="' + (msgKey.indexOf('win') >= 0 || msgKey === 'g.hack.granted' ? 'ok' : 'err') + '">' + esc(t(msgKey)) + (extra ? ' ' + esc(extra) : '') + '</p>' +
      '<p>' + esc(t('g.score')) + ': <b>' + score + '</b>' + (rec && score > 0 ? ' <span class="ok">' + esc(t('games.newbest')) + '</span>' : ' · ' + esc(t('games.best')) + ': ' + Math.max(prev, score)) + '</p>' +
      '<div class="trow"><button class="tbtn" type="button" data-again="' + id + '">' + esc(t('games.again')) + '</button><button class="tbtn ghost" type="button" data-menu>' + esc(t('games.back')) + '</button></div>';
    stage.appendChild(box);
    var again = box.querySelector('[data-again]'); if (again) again.focus();
  }

  /* ---------- Şifre Kır ---------- */
  function hack() {
    var JUNK = '!@#$%^&*()[]{}<>?/\\|;:=+-_~';
    var round = GamesCore.hackRound(GamesCore.HACK_WORDS, 8);
    var tries = 4, hintUsed = false, done = false, removed = {};
    var junk = function (n) { var s = ''; for (var i = 0; i < n; i++) s += JUNK[Math.floor(Math.random() * JUNK.length)]; return s; };
    var lines = round.options.map(function (w, i) {
      var addr = '0x' + (0xF4A0 + i * 12).toString(16).toUpperCase();
      return '<p class="hk-line"><span class="dim">' + addr + '</span> <span class="hk-j">' + esc(junk(2 + Math.floor(Math.random() * 5))) + '</span>' +
        '<button class="hk-word" type="button" data-w="' + w + '">' + w + '</button><span class="hk-j">' + esc(junk(2 + Math.floor(Math.random() * 5))) + '</span></p>';
    }).join('');
    var stage = frame('hack', '<p class="ok">GK-SEC TERMLINK v1.0</p><p class="dim">' + esc(t('g.hack.help')) + '</p>' +
      '<p class="hk-tries">' + esc(t('g.hack.tries')) + ': <span id="hk-tries"></span></p><div class="hk-dump">' + lines + '</div>' +
      '<div class="trow"><button class="tbtn ghost" type="button" id="hk-hint">' + esc(t('g.hack.hint')) + '</button></div><div class="gm-log" id="hk-log" aria-live="polite"></div>');
    var log = function (txt, cls) { var p = document.createElement('p'); if (cls) p.className = cls; p.textContent = txt; stage.querySelector('#hk-log').appendChild(p); };
    var drawTries = function () { stage.querySelector('#hk-tries').textContent = '■ '.repeat(tries) + '□ '.repeat(4 - tries); };
    drawTries();
    var finish = function (win) {
      done = true;
      stage.querySelectorAll('.hk-word,#hk-hint').forEach(function (b) { b.disabled = true; });
      endScreen(stage, 'hack', win ? tries * 25 + (hintUsed ? 0 : 25) : 0, win ? 'g.hack.granted' : 'g.hack.locked', win ? '' : round.secret);
    };
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('.hk-word');
      if (b && !done && !b.disabled) {
        var w = b.getAttribute('data-w');
        log('> ' + w);
        if (w === round.secret) { log(t('g.hack.granted'), 'ok'); finish(true); return; }
        tries -= 1; b.disabled = true; b.classList.add('miss'); drawTries();
        log(t('g.hack.denied') + '. ' + t('g.hack.like') + ': ' + GamesCore.likeness(w, round.secret) + '/' + w.length, 'err');
        if (tries <= 0) finish(false);
        return;
      }
      if (e.target.closest('#hk-hint') && !hintUsed && !done) {
        hintUsed = true; e.target.closest('#hk-hint').disabled = true;
        var duds = Array.prototype.filter.call(stage.querySelectorAll('.hk-word:not([disabled])'), function (x) { return x.getAttribute('data-w') !== round.secret && !removed[x.getAttribute('data-w')]; });
        if (duds.length) { var d = duds[Math.floor(Math.random() * duds.length)]; removed[d.getAttribute('data-w')] = 1; d.disabled = true; d.classList.add('dud'); log(t('g.hack.dud') + ': ' + d.getAttribute('data-w'), 'dim'); }
      }
    });
    return { stop: function () {} };
  }

  /* ---------- Paket Yılanı ---------- */
  function snake() {
    var W = 22, H = 14, s = GamesCore.snakeNew(W, H), want = null, timer = 0, started = false;
    var stage = frame('snake', '<div class="gm-hud"><span>' + esc(t('g.score')) + ': <b id="sn-score">0</b></span><span>' + esc(t('games.best')) + ': ' + best('snake') + '</span></div>' +
      '<pre class="sn-board" id="sn-board" tabindex="0" aria-label="' + esc(t('g.snake.name')) + '"></pre><p class="dim" id="sn-msg">' + esc(t('g.snake.start')) + '</p>' +
      '<div class="sn-pad" aria-label="Yön"><button class="mini" type="button" data-d="U" aria-label="Yukarı">▲</button><button class="mini" type="button" data-d="L" aria-label="Sol">◀</button>' +
      '<button class="mini" type="button" data-d="D" aria-label="Aşağı">▼</button><button class="mini" type="button" data-d="R" aria-label="Sağ">▶</button></div>' +
      '<p class="dim gm-help">' + esc(t('g.snake.help')) + '</p>');
    var board = stage.querySelector('#sn-board');
    var draw = function () {
      var grid = [];
      for (var y = 0; y < H; y++) { grid.push([]); for (var x = 0; x < W; x++) grid[y].push('<span class="d">·</span>'); }
      if (s.food) grid[s.food.y][s.food.x] = '<span class="f">*</span>';
      if (s.bonus) grid[s.bonus.y][s.bonus.x] = '<span class="b">$</span>';
      s.snake.forEach(function (p, i) { if (p.y >= 0 && p.y < H && p.x >= 0 && p.x < W) grid[p.y][p.x] = i === 0 ? '<span class="h">@</span>' : '<span class="o">o</span>'; });
      board.innerHTML = '┌' + '─'.repeat(W) + '┐\n' + grid.map(function (r) { return '│' + r.join('') + '│'; }).join('\n') + '\n└' + '─'.repeat(W) + '┘';
      stage.querySelector('#sn-score').textContent = s.score;
    };
    var tick = function () {
      s = GamesCore.snakeStep(s, want); want = null; draw();
      if (s.over) { clearInterval(timer); timer = 0; stage.querySelector('#sn-msg').textContent = t('g.snake.over'); endScreen(stage, 'snake', s.score, 'g.snake.over'); return; }
      var speed = Math.max(75, 140 - s.score * 3);
      if (speed !== tick.speed) { tick.speed = speed; clearInterval(timer); timer = setInterval(tick, speed); }
    };
    var go = function (d) {
      if (s.over) return;
      want = d;
      if (!started) { started = true; stage.querySelector('#sn-msg').textContent = ''; tick.speed = 140; timer = setInterval(tick, 140); }
    };
    var KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R' };
    stage.addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) go(b.getAttribute('data-d')); });
    var sx = 0, sy = 0;
    board.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    board.addEventListener('pointerup', function (e) {
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
    draw();
    board.focus();
    return {
      stop: function () { clearInterval(timer); timer = 0; },
      key: function (e) { var d = KEYS[e.key]; if (d && !e.target.closest('input,textarea')) { e.preventDefault(); go(d); } }
    };
  }

  /* ---------- Güvenlik Duvarı ---------- */
  function firewall() {
    var LANES = 4, DURATION = 45, lives = 3, score = 0, threats = [], raf = 0, last = 0, elapsed = 0, spawnIn = 0.4, over = false;
    var stage = frame('fw', '<div class="gm-hud"><span>' + esc(t('g.score')) + ': <b id="fw-score">0</b></span><span>' + esc(t('g.fw.time')) + ': <b id="fw-time">' + DURATION + '</b></span>' +
      '<span>' + esc(t('g.fw.lives')) + ': <b id="fw-lives" class="ok">███</b></span></div>' +
      '<div class="fw-field" id="fw-field" aria-hidden="true"><div class="fw-wall"></div>' + Array.from({ length: LANES }, function () { return '<div class="fw-lane"></div>'; }).join('') + '</div>' +
      '<form class="fw-form" id="fw-form" autocomplete="off"><label class="pr" for="fw-input">$ block</label>' +
      '<input class="tin" id="fw-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="' + esc(t('g.fw.ph')) + '"></form>' +
      '<p class="dim gm-help">' + esc(t('g.fw.help')) + '</p>');
    var field = stage.querySelector('#fw-field'), input = stage.querySelector('#fw-input');
    var lanes = field.querySelectorAll('.fw-lane');
    var hud = function () {
      stage.querySelector('#fw-score').textContent = score;
      stage.querySelector('#fw-time').textContent = Math.max(0, Math.ceil(DURATION - elapsed));
      var l = stage.querySelector('#fw-lives'); l.textContent = '█'.repeat(lives) + '░'.repeat(3 - lives); l.className = lives > 1 ? 'ok' : 'err';
    };
    var remove = function (th, cls) {
      threats = threats.filter(function (x) { return x !== th; });
      th.el.classList.add(cls);
      setTimeout(function () { th.el.remove(); }, 320);
    };
    var tryBlock = function () {
      var i = GamesCore.fwMatch(threats, input.value);
      if (i < 0) return false;
      var th = threats[i]; score += GamesCore.fwScore(th.word); remove(th, 'hit'); input.value = ''; hud();
      return true;
    };
    var end = function (msg) {
      if (over) return; over = true; cancelAnimationFrame(raf); input.disabled = true;
      threats.forEach(function (th) { th.el.remove(); }); threats = [];
      endScreen(stage, 'fw', score, msg);
    };
    var loop = function (now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; elapsed += dt;
      spawnIn -= dt;
      if (spawnIn <= 0) {
        var th = GamesCore.fwSpawn(threats, LANES);
        th.v = 8 + elapsed * 0.22;
        th.el = document.createElement('span'); th.el.className = 'fw-t'; th.el.textContent = th.word;
        lanes[th.lane].appendChild(th.el);
        threats.push(th);
        spawnIn = Math.max(0.85, 1.7 - elapsed * 0.02);
      }
      threats.slice().forEach(function (th) {
        th.x -= th.v * dt; th.el.style.left = th.x + '%';
        if (th.x <= 0) { lives -= 1; remove(th, 'breach'); field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); }
      });
      hud();
      if (lives <= 0) return end('g.fw.down');
      if (elapsed >= DURATION) return end('g.fw.over');
      raf = requestAnimationFrame(loop);
    };
    input.addEventListener('input', tryBlock);
    stage.querySelector('#fw-form').addEventListener('submit', function (e) { e.preventDefault(); if (!tryBlock()) { input.classList.remove('nope'); void input.offsetWidth; input.classList.add('nope'); } });
    input.focus();
    raf = requestAnimationFrame(loop);
    return { stop: function () { cancelAnimationFrame(raf); over = true; } };
  }

  var GAMES = { hack: hack, snake: snake, fw: firewall };
  function start(id) { stop(); active = GAMES[id](); }

  document.addEventListener('click', function (e) {
    if (!root || !root.contains(e.target)) return;
    var g = e.target.closest('[data-game],[data-again]');
    if (g) { start(g.getAttribute('data-game') || g.getAttribute('data-again')); return; }
    if (e.target.closest('[data-menu]')) menu();
  });

  return { mount: mount, menu: menu, stop: stop, key: key };
})();
