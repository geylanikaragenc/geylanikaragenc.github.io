/* Tabletteki mini oyunlar. Kurallar games-core.js'te. */
var Games = (function () {
  var api = null, root = null, active = null;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var t = function (k) { return api ? api.t(k) : k; };
  var best = function (k, v) {
    try { if (v === undefined) return Number(localStorage.getItem('gk_best_' + k)) || 0; localStorage.setItem('gk_best_' + k, String(v)); } catch (e) { return 0; }
  };
  var SVG = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var LIST = [
    { id: 'hack', tone: 'g1', icon: SVG('<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>') },
    { id: 'snake', tone: 'g2', icon: SVG('<path d="M4 17c0-3 3-3 3-6s-3-3-3-6"/><path d="M4 17h9a4 4 0 0 0 0-8h-2"/><circle cx="18" cy="6" r="2"/>') },
    { id: 'fw', tone: 'g3', icon: SVG('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>') },
    { id: 'phish', tone: 'g4', icon: SVG('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/><path d="M17 15l4 4"/>') },
    { id: 'match', tone: 'g5', icon: SVG('<rect x="3" y="4" width="8" height="11" rx="2"/><rect x="13" y="9" width="8" height="11" rx="2"/><path d="M7 8.5v2M17 13.5v2"/>') },
    { id: 'pass', tone: 'g6', icon: SVG('<path d="M4 12h3M9 12h3M14 12h3"/><rect x="2.5" y="7" width="19" height="10" rx="3"/><path d="M19.5 12h.01"/>') },
    { id: 'hunt', tone: 'g7', icon: SVG('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/><path d="M11 8v3l2 2"/>') }
  ];
  var isEn = function () { return t('nav.lang') !== 'English'; };

  function mount(el, a) { root = el; api = a; menu(); }
  function stop() { if (active && active.stop) active.stop(); active = null; }
  function key(e) { if (active && active.key) active.key(e); }

  function menu() {
    stop();
    root.innerHTML = '<div class="gm-list">' + LIST.map(function (g) {
      var b = best(g.id);
      return '<article class="gm-card ' + g.tone + '"><div class="gm-ic" aria-hidden="true">' + g.icon + '</div><div class="gm-info"><h3>' + esc(t('g.' + g.id + '.name')) + '</h3>' +
        '<p>' + esc(t('g.' + g.id + '.desc')) + '</p><p class="gm-meta"><span class="gm-chip">' + esc(t('g.' + g.id + '.dur')) + '</span>' + (b ? '<span class="gm-chip best">★ ' + esc(t('games.best')) + ': ' + b + '</span>' : '') + '</p></div>' +
        '<button class="gm-play" type="button" data-game="' + g.id + '" aria-label="' + esc(t('games.play')) + ': ' + esc(t('g.' + g.id + '.name')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><span>' + esc(t('games.play')) + '</span></button></article>';
    }).join('') + '</div>';
  }

  function frame(id, inner) {
    root.innerHTML = '<div class="gm-top"><button class="mini" type="button" data-menu>' + esc(t('games.back')) + '</button>' +
      '<span class="gm-title">' + esc(t('g.' + id + '.name')) + '</span></div><div class="gm-term gm-' + id + '" id="gm-stage">' + inner + '</div>';
    return root.querySelector('#gm-stage');
  }
  function endScreen(stage, id, score, msgKey, extra) {
    var prev = best(id), rec = score > prev;
    if (rec) best(id, score);
    var box = document.createElement('div');
    box.className = 'gm-end' + (rec && score > 0 ? ' rekor' : '');
    box.innerHTML = '<p class="' + (msgKey.indexOf('win') >= 0 || msgKey === 'g.hack.granted' || msgKey === 'g.fw.over' || msgKey === 'g.hunt.win' ? 'ok' : 'err') + '">' + esc(t(msgKey)) + (extra ? ' ' + esc(extra) : '') + '</p>' +
      '<p>' + esc(t('g.score')) + ': <b>' + score + '</b>' + (rec && score > 0 ? ' <span class="ok">' + esc(t('games.newbest')) + '</span>' : ' · ' + esc(t('games.best')) + ': ' + Math.max(prev, score)) + '</p>' +
      '<div class="trow"><button class="tbtn" type="button" data-again="' + id + '">' + esc(t('games.again')) + '</button><button class="tbtn ghost" type="button" data-menu>' + esc(t('games.back')) + '</button></div>';
    stage.appendChild(box);
    var again = box.querySelector('[data-again]'); if (again) again.focus();
  }

  /* ---------- Şifre Kır ---------- */
  function hack(level) {
    if (!level) {
      var st = frame('hack', '<p class="dim">' + esc(t('g.level.pick')) + '</p><div class="gm-levels">' + ['easy', 'normal', 'hard'].map(function (k) {
        var L = GamesCore.HACK_LEVELS[k];
        return '<button class="gm-level ' + k + '" type="button" data-lv="' + k + '"><b>' + esc(t('g.level.' + k)) + '</b><span>' + L.words + ' ' + esc(t('g.hack.words')) + ' · ' + L.tries + ' ' + esc(t('g.hack.triesn')) + ' · x' + L.mult + '</span></button>';
      }).join('') + '</div>');
      st.addEventListener('click', function (e) { var b = e.target.closest('[data-lv]'); if (b) { stop(); active = hack(b.getAttribute('data-lv')); } });
      return { stop: function () {} };
    }
    var LV = GamesCore.HACK_LEVELS[level];
    var JUNK = '!@#$%^&*()[]{}<>?/\\|;:=+-_~';
    var round = GamesCore.hackRound(GamesCore.HACK_WORDS, LV.words);
    var tries = LV.tries, hintUsed = false, done = false, removed = {};
    var junk = function (n) { var s = ''; for (var i = 0; i < n; i++) s += JUNK[Math.floor(Math.random() * JUNK.length)]; return s; };
    var lines = round.options.map(function (w, i) {
      var addr = '0x' + (0xF4A0 + i * 12).toString(16).toUpperCase();
      return '<p class="hk-line"><span class="dim">' + addr + '</span> <span class="hk-j">' + esc(junk(2 + Math.floor(Math.random() * 5))) + '</span>' +
        '<button class="hk-word" type="button" data-w="' + w + '">' + w + '</button><span class="hk-j">' + esc(junk(2 + Math.floor(Math.random() * 5))) + '</span></p>';
    }).join('');
    var stage = frame('hack', '<p class="ok">GK-SEC TERMLINK v1.0</p><p class="dim">' + esc(t('g.hack.help')) + '</p>' +
      '<p class="gm-hud"><span class="hk-tries gm-chip">' + esc(t('g.hack.tries')) + ' <span id="hk-tries" class="gm-dots"></span></span><span class="gm-chip">' + esc(t('g.level.' + level)) + ' · x' + LV.mult + '</span></p><div class="hk-dump">' + lines + '</div>' +
      '<div class="trow"><button class="tbtn ghost" type="button" id="hk-hint">' + esc(t('g.hack.hint')) + '</button></div><div class="gm-log" id="hk-log" aria-live="polite"></div>');
    var log = function (txt, cls) { var p = document.createElement('p'); if (cls) p.className = cls; p.textContent = txt; stage.querySelector('#hk-log').appendChild(p); };
    var drawTries = function () { var el = stage.querySelector('#hk-tries'); el.innerHTML = ''; for (var i = 0; i < LV.tries; i++) { var d = document.createElement('i'); d.className = 'gm-dot' + (i < tries ? ' on' : '') + (tries <= 1 ? ' low' : ''); el.appendChild(d); } };
    drawTries();
    var finish = function (win) {
      done = true;
      stage.querySelectorAll('.hk-word,#hk-hint').forEach(function (b) { b.disabled = true; });
      endScreen(stage, 'hack', win ? (tries * 25 + (hintUsed ? 0 : 25)) * LV.mult : 0, win ? 'g.hack.granted' : 'g.hack.locked', win ? '' : round.secret);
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
    var stage = frame('snake', '<div class="gm-hud"><span class="gm-chip">' + esc(t('g.score')) + ': <b id="sn-score">0</b></span><span class="gm-chip">' + esc(t('g.level')) + ': <b id="sn-level">1</b></span><span class="gm-chip">' + esc(t('games.best')) + ': ' + best('snake') + '</span></div>' +
      '<div class="sn-board" id="sn-board" tabindex="0" role="img" aria-label="' + esc(t('g.snake.name')) + '" style="--w:' + W + '"></div><p class="dim" id="sn-msg">' + esc(t('g.snake.start')) + '</p>' +
      '<div class="sn-pad" aria-label="Yön"><button class="mini" type="button" data-d="U" aria-label="Yukarı">▲</button><button class="mini" type="button" data-d="L" aria-label="Sol">◀</button>' +
      '<button class="mini" type="button" data-d="D" aria-label="Aşağı">▼</button><button class="mini" type="button" data-d="R" aria-label="Sağ">▶</button></div>' +
      '<p class="dim gm-help">' + esc(t('g.snake.help')) + '</p>');
    var board = stage.querySelector('#sn-board');
    var draw = function () {
      var grid = [];
      for (var i = 0; i < W * H; i++) grid.push('');
      if (s.food) grid[s.food.y * W + s.food.x] = 'f';
      if (s.bonus) grid[s.bonus.y * W + s.bonus.x] = 'b';
      s.snake.forEach(function (p, i) { if (p.y >= 0 && p.y < H && p.x >= 0 && p.x < W) grid[p.y * W + p.x] = i === 0 ? 'h h-' + s.dir : 'o'; });
      board.innerHTML = grid.map(function (c) { return '<i' + (c ? ' class="' + c + '"' : '') + '></i>'; }).join('');
      stage.querySelector('#sn-score').textContent = s.score;
      var lv = GamesCore.snakeLevel(s.score), le = stage.querySelector('#sn-level');
      if (String(lv) !== le.textContent) { le.textContent = lv; if (lv > 1) { board.classList.remove('seviye'); void board.offsetWidth; board.classList.add('seviye'); } }
    };
    var tick = function () {
      s = GamesCore.snakeStep(s, want); want = null; draw();
      if (s.over) { clearInterval(timer); timer = 0; stage.querySelector('#sn-msg').textContent = t('g.snake.over'); endScreen(stage, 'snake', s.score, 'g.snake.over'); return; }
      var speed = Math.max(75, 140 - s.score * 3);
      if (speed !== tick.speed) { tick.speed = speed; clearInterval(timer); timer = setInterval(tick, speed); }
    };
    var paused = false;
    var pause = function () {
      if (!started || s.over) return;
      paused = !paused;
      if (paused) { clearInterval(timer); timer = 0; stage.querySelector('#sn-msg').textContent = t('g.paused'); board.classList.add('durdu'); }
      else { stage.querySelector('#sn-msg').textContent = ''; board.classList.remove('durdu'); timer = setInterval(tick, tick.speed); }
    };
    var go = function (d) {
      if (s.over || paused) return;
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
      key: function (e) { if ((e.key === ' ' || e.key === 'p' || e.key === 'P') && !e.target.closest('input,textarea')) { e.preventDefault(); pause(); return; } var d = KEYS[e.key]; if (d && !e.target.closest('input,textarea')) { e.preventDefault(); go(d); } }
    };
  }

  /* ---------- Güvenlik Duvarı: zararlı paketlere dokun, temizleri geçir ---------- */
  function firewall() {
    var LANES = 4, DURATION = 45, lives = 3, score = 0, streak = 0, nextPatch = 200, threats = [], raf = 0, last = 0, elapsed = 0, spawnIn = 0.4, over = false;
    var stage = frame('fw', '<div class="gm-hud"><span class="gm-chip">' + esc(t('g.score')) + ': <b id="fw-score">0</b></span><span class="gm-chip">' + esc(t('g.fw.time')) + ': <b id="fw-time">' + DURATION + '</b></span>' +
      '<span class="gm-chip">' + esc(t('g.fw.lives')) + ': <b id="fw-lives" class="gm-dots"></b></span><span class="gm-chip combo" id="fw-combo">x1</span></div>' +
      '<div class="fw-legend"><span class="fw-k bad">' + esc(t('g.fw.bad')) + '</span><span class="fw-k good">' + esc(t('g.fw.good')) + '</span></div>' +
      '<div class="fw-field" id="fw-field"><div class="fw-wall" aria-hidden="true"></div>' + Array.from({ length: LANES }, function () { return '<div class="fw-lane"></div>'; }).join('') + '</div>' +
      '<p class="fw-msg" id="fw-msg" aria-live="polite"></p><p class="dim gm-help">' + esc(t('g.fw.help')) + '</p>');
    var field = stage.querySelector('#fw-field'), lanes = field.querySelectorAll('.fw-lane'), msg = stage.querySelector('#fw-msg');
    var flash = function (k, cls) { msg.textContent = t(k); msg.className = 'fw-msg ' + cls; };
    var hud = function () {
      stage.querySelector('#fw-score').textContent = score;
      stage.querySelector('#fw-time').textContent = Math.max(0, Math.ceil(DURATION - elapsed));
      var cb = stage.querySelector('#fw-combo'), cv = GamesCore.fwCombo(streak); cb.textContent = 'x' + cv; cb.classList.toggle('on', cv > 1);
      var l = stage.querySelector('#fw-lives'); l.innerHTML = ''; for (var i = 0; i < 3; i++) { var d = document.createElement('i'); d.className = 'gm-dot' + (i < lives ? ' on' : '') + (lives <= 1 ? ' low' : ''); l.appendChild(d); }
    };
    var shake = function () { field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); };
    var remove = function (th, cls) {
      threats = threats.filter(function (x) { return x !== th; });
      th.el.disabled = true; th.el.classList.add(cls);
      setTimeout(function () { th.el.remove(); }, 320);
    };
    var tap = function (th) {
      if (over || threats.indexOf(th) < 0) return;
      if (GamesCore.fwTap(th) === 'block') {
        streak += 1; score += GamesCore.fwScore(true, GamesCore.fwCombo(streak)); remove(th, 'hit'); flash('g.fw.blocked', 'ok');
        if (score >= nextPatch) { nextPatch += 200; if (lives < 3) { lives += 1; field.classList.remove('yama'); void field.offsetWidth; field.classList.add('yama'); flash('g.fw.patched', 'ok'); } }
      } else { lives -= 1; streak = 0; remove(th, 'fp'); shake(); flash('g.fw.fp', 'err'); }
      hud();
      if (lives <= 0) end('g.fw.down');
    };
    var end = function (k) {
      if (over) return; over = true; cancelAnimationFrame(raf);
      threats.forEach(function (th) { th.el.remove(); }); threats = [];
      endScreen(stage, 'fw', score, k);
    };
    var loop = function (now) {
      if (over) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; elapsed += dt;
      spawnIn -= dt;
      if (spawnIn <= 0) {
        var th = GamesCore.fwSpawn(threats, LANES);
        th.v = 9 + elapsed * 0.25;
        th.el = document.createElement('button'); th.el.type = 'button'; th.el.className = 'fw-t ' + (th.bad ? 'bad' : 'good'); th.el.textContent = th.word;
        th.el.addEventListener('pointerdown', (function (x) { return function (e) { e.preventDefault(); tap(x); }; })(th));
        th.el.addEventListener('keydown', (function (x) { return function (e) { if (e.key === 'Enter') { e.preventDefault(); tap(x); } }; })(th));
        lanes[th.lane].appendChild(th.el);
        threats.push(th);
        spawnIn = Math.max(0.6, 1.4 - elapsed * 0.018);
      }
      threats.slice().forEach(function (th) {
        th.x -= th.v * dt; th.el.style.left = th.x + '%';
        if (th.x <= 0) {
          if (GamesCore.fwReach(th) === 'breach') { lives -= 1; streak = 0; remove(th, 'breach'); shake(); flash('g.fw.breach', 'err'); }
          else { score += 2; remove(th, 'pass'); }
        }
      });
      hud();
      if (lives <= 0) return end('g.fw.down');
      if (elapsed >= DURATION) return end('g.fw.over');
      raf = requestAnimationFrame(loop);
    };
    hud();
    raf = requestAnimationFrame(loop);
    return { stop: function () { cancelAnimationFrame(raf); over = true; } };
  }

  /* ---------- Saldırı ve Savunma: hafıza eşleştirme ---------- */
  var PAIRS = {
    tr: [['Oltalama', 'Farkındalık eğitimi'], ['DDoS', 'Trafik sınırlama'], ['SQL enjeksiyonu', 'Parametreli sorgu'], ['Kaba kuvvet', 'İki adımlı doğrulama'], ['Fidye yazılımı', 'Çevrimdışı yedek'], ['XSS', 'Çıktıyı kodlama'], ['Ortadaki adam', 'TLS şifreleme'], ['Keylogger', 'Antivirüs ve EDR']],
    en: [['Phishing', 'Awareness training'], ['DDoS', 'Rate limiting'], ['SQL injection', 'Parameterized query'], ['Brute force', 'Two-factor auth'], ['Ransomware', 'Offline backup'], ['XSS', 'Output encoding'], ['Man in the middle', 'TLS encryption'], ['Keylogger', 'Antivirus and EDR']]
  };
  function match() {
    var pairs = PAIRS[isEn() ? 'en' : 'tr'].slice().sort(function () { return Math.random() - 0.5; }).slice(0, 6);
    var cards = [];
    pairs.forEach(function (p, i) { cards.push({ k: i, txt: p[0], side: 'atk' }); cards.push({ k: i, txt: p[1], side: 'def' }); });
    cards.sort(function () { return Math.random() - 0.5; });
    var open = [], found = 0, moves = 0, t0 = Date.now(), lock = false, timer = 0;
    var stage = frame('match', '<div class="gm-hud"><span class="gm-chip">' + esc(t('g.match.moves')) + ': <b id="mt-moves">0</b></span><span class="gm-chip">' + esc(t('g.fw.time')) + ': <b id="mt-time">0</b></span><span class="gm-chip"><b id="mt-found">0</b>/' + pairs.length + '</span></div>' +
      '<div class="mt-grid" id="mt-grid">' + cards.map(function (c, i) { return '<button class="mt-card" type="button" data-i="' + i + '" aria-label="' + esc(t('g.match.card')) + ' ' + (i + 1) + '"><span class="mt-back" aria-hidden="true">?</span><span class="mt-face ' + c.side + '">' + esc(c.txt) + '</span></button>'; }).join('') + '</div>' +
      '<p class="dim gm-help">' + esc(t('g.match.help')) + '</p>');
    var grid = stage.querySelector('#mt-grid');
    timer = setInterval(function () { stage.querySelector('#mt-time').textContent = Math.floor((Date.now() - t0) / 1000); }, 500);
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.mt-card'); if (!b || lock || b.classList.contains('up')) return;
      b.classList.add('up'); b.setAttribute('aria-label', cards[+b.getAttribute('data-i')].txt); open.push(b);
      if (open.length < 2) return;
      moves += 1; stage.querySelector('#mt-moves').textContent = moves;
      var A = cards[+open[0].getAttribute('data-i')], B = cards[+open[1].getAttribute('data-i')];
      if (A.k === B.k && A.side !== B.side) {
        open.forEach(function (x) { x.classList.add('ok'); x.disabled = true; }); open = []; found += 1;
        stage.querySelector('#mt-found').textContent = found;
        if (found === pairs.length) {
          clearInterval(timer);
          var secs = Math.floor((Date.now() - t0) / 1000), score = Math.max(10, 300 - (moves - pairs.length) * 15 - secs * 2);
          endScreen(stage, 'match', score, 'g.match.win');
        }
      } else {
        lock = true; open.forEach(function (x) { x.classList.add('no'); });
        setTimeout(function () { open.forEach(function (x) { x.classList.remove('up', 'no'); x.setAttribute('aria-label', t('g.match.card')); }); open = []; lock = false; }, 800);
      }
    });
    return { stop: function () { clearInterval(timer); } };
  }

  /* ---------- Şifre Gücü ---------- */
  var PWS = [
    { p: '123456', l: 0, tr: 'Dünyada en çok kullanılan şifre, saniyeler içinde kırılır.', en: 'The most used password in the world, cracked in seconds.' },
    { p: 'galatasaray1905', l: 0, tr: 'Takım adı ve kuruluş yılı sözlük saldırısında ilk denenenlerdendir.', en: 'A team name plus its founding year is among the first guesses.' },
    { p: 'P@ssw0rd', l: 0, tr: 'Harfi sembolle değiştirmek bilinen bir hiledir ve 8 karakter kısa.', en: 'Swapping letters for symbols is a known trick, and 8 characters is short.' },
    { p: 'Ankara1923', l: 1, tr: 'İki karakter türü var ama şehir ve yıl tahmin edilebilir.', en: 'Two kinds of characters, but a city and a year are guessable.' },
    { p: 'Mavi.Deniz-Kitap-Saat', l: 2, tr: 'Dört rastgele kelimeden oluşan uzun parola hem güçlü hem akılda kalır.', en: 'Four random words make a long passphrase that is strong and easy to remember.' },
    { p: 'G7#kq!m2Vz9w', l: 2, tr: '12 karakter, dört türün hepsi ve rastgele: şifre yöneticisi tarzı.', en: '12 random characters using all four kinds: password manager style.' },
    { p: 'Kedi2024', l: 0, tr: 'Kısa ve evcil hayvan adı ile yıl: kolay tahmin edilir.', en: 'Short, a pet name and a year: easy to guess.' },
    { p: 'kahve.sabah.71', l: 1, tr: 'Fena değil ama kısa ve tek tür harf ağırlıklı; birkaç kelime daha ekle.', en: 'Not bad, but short; add a few more words.' },
    { p: 'qwerty123', l: 0, tr: 'Klavye sırası ve ardışık sayılar zayıflığın tanımıdır.', en: 'Keyboard order and sequential numbers are the definition of weak.' },
    { p: 'Gunes-Bulut-Yagmur-Kar-9', l: 2, tr: 'Uzunluk en önemli etkendir: 24 karakterlik parola çok güçlüdür.', en: 'Length matters most: a 24-character passphrase is very strong.' },
    { p: 'Istanbul34!', l: 1, tr: 'Üç tür karakter var ama şehir ve plaka kodu tahmin edilebilir.', en: 'Three kinds of characters, but a city and its plate code are guessable.' },
    { p: 'aaaaaaaa', l: 0, tr: 'Tek karakterin tekrarı anında kırılır.', en: 'A single repeated character falls instantly.' }
  ];
  function pass() {
    var items = PWS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 8), i = 0, score = 0, streak = 0, en = isEn();
    var LV = ['g.pass.weak', 'g.pass.mid', 'g.pass.strong'];
    var stage = frame('pass', '<div class="gm-hud"><span class="gm-chip">' + esc(t('g.score')) + ': <b id="pw-score">0</b></span><span class="gm-chip"><b id="pw-n">1</b>/' + items.length + '</span></div><div id="pw-card"></div><p class="dim gm-help">' + esc(t('g.pass.help')) + '</p>');
    var card = stage.querySelector('#pw-card');
    var show = function () {
      stage.querySelector('#pw-n').textContent = i + 1;
      card.innerHTML = '<div class="pw-box"><span class="pw-lbl">' + esc(t('g.pass.label')) + '</span><code class="pw-val">' + esc(items[i].p) + '</code><span class="pw-meter" id="pw-meter"><i></i><i></i><i></i></span></div>' +
        '<div class="trow pw-ans">' + LV.map(function (k, n) { return '<button class="tbtn pw-b l' + n + '" type="button" data-pw="' + n + '">' + esc(t(k)) + '</button>'; }).join('') + '</div><p class="ph-why" id="pw-why" aria-live="polite"></p>';
    };
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pw]');
      if (b) {
        var it = items[i], ok = +b.getAttribute('data-pw') === it.l;
        card.querySelectorAll('[data-pw]').forEach(function (x) { x.disabled = true; });
        if (ok) { streak += 1; score += 10 * Math.min(3, streak); } else streak = 0;
        var m = card.querySelector('#pw-meter'); m.className = 'pw-meter on l' + it.l;
        var w = card.querySelector('#pw-why'); w.className = 'ph-why ' + (ok ? 'ok' : 'err');
        w.textContent = (ok ? t('g.phish.right') : t('g.phish.wrong') + ' ' + t(LV[it.l]) + '.') + ' ' + (en ? it.en : it.tr);
        stage.querySelector('#pw-score').textContent = score;
        var nx = document.createElement('button'); nx.className = 'tbtn'; nx.type = 'button'; nx.setAttribute('data-next', ''); nx.textContent = i + 1 < items.length ? t('g.pass.next') : t('g.phish.finish');
        card.appendChild(nx); nx.focus();
        return;
      }
      if (e.target.closest('[data-next]')) { i += 1; if (i < items.length) show(); else { card.innerHTML = ''; endScreen(stage, 'pass', score, score >= 120 ? 'g.pass.win' : 'g.phish.end'); } }
    });
    show();
    return { stop: function () {} };
  }

  /* ---------- Saldırgan Avı: sunuculardaki izinsiz girişleri yakala ---------- */
  function hunt() {
    var N = 9, DURATION = 30, lives = 3, score = 0, streak = 0, elapsed = 0, last = 0, raf = 0, spawnIn = 0.5, over = false, pops = {};
    var SRV = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="7" rx="2"/><circle cx="8" cy="6.5" r="1"/><circle cx="8" cy="17.5" r="1"/></svg>';
    var stage = frame('hunt', '<div class="gm-hud"><span class="gm-chip">' + esc(t('g.score')) + ': <b id="hn-score">0</b></span><span class="gm-chip">' + esc(t('g.fw.time')) + ': <b id="hn-time">' + DURATION + '</b></span><span class="gm-chip">' + esc(t('g.fw.lives')) + ': <b id="hn-lives" class="gm-dots"></b></span><span class="gm-chip combo" id="hn-combo">x1</span></div>' +
      '<div class="hn-grid" id="hn-grid">' + Array.from({ length: N }, function (_, i) { return '<button class="hn-srv" type="button" data-s="' + i + '" aria-label="' + esc(t('g.hunt.server')) + ' ' + (i + 1) + '">' + SRV + '<span class="hn-pop" aria-hidden="true"></span><span class="hn-name">srv-0' + (i + 1) + '</span></button>'; }).join('') + '</div>' +
      '<p class="fw-msg" id="hn-msg" aria-live="polite"></p><p class="dim gm-help">' + esc(t('g.hunt.help')) + '</p>');
    var grid = stage.querySelector('#hn-grid'), btns = grid.querySelectorAll('.hn-srv'), msg = stage.querySelector('#hn-msg');
    var hud = function () {
      stage.querySelector('#hn-score').textContent = score;
      stage.querySelector('#hn-time').textContent = Math.max(0, Math.ceil(DURATION - elapsed));
      var cb = stage.querySelector('#hn-combo'), cv = GamesCore.fwCombo(streak); cb.textContent = 'x' + cv; cb.classList.toggle('on', cv > 1);
      var l = stage.querySelector('#hn-lives'); l.innerHTML = ''; for (var i = 0; i < 3; i++) { var d = document.createElement('i'); d.className = 'gm-dot' + (i < lives ? ' on' : '') + (lives <= 1 ? ' low' : ''); l.appendChild(d); }
    };
    var clear = function (i) { delete pops[i]; btns[i].classList.remove('evil', 'admin', 'got', 'miss'); btns[i].querySelector('.hn-pop').textContent = ''; };
    var flash = function (k, cls) { msg.textContent = t(k); msg.className = 'fw-msg ' + cls; };
    var end = function (k) { if (over) return; over = true; cancelAnimationFrame(raf); Object.keys(pops).forEach(clear); endScreen(stage, 'hunt', score, k); };
    grid.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.hn-srv'); if (!b || over) return; e.preventDefault();
      var i = +b.getAttribute('data-s'), p = pops[i]; if (!p || p.done) return;
      p.done = true;
      if (p.evil) { streak += 1; score += 10 * GamesCore.fwCombo(streak); b.classList.add('got'); flash('g.hunt.got', 'ok'); }
      else { lives -= 1; streak = 0; b.classList.add('miss'); flash('g.hunt.admin', 'err'); }
      p.ttl = Math.min(p.ttl, 0.3); hud();
      if (lives <= 0) end('g.hunt.down');
    });
    var loop = function (now) {
      if (over) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; elapsed += dt; spawnIn -= dt;
      if (spawnIn <= 0) {
        var i = GamesCore.huntPick(N, pops);
        if (i >= 0) {
          var evil = Math.random() < 0.72;
          pops[i] = { evil: evil, ttl: Math.max(0.75, 1.6 - elapsed * 0.03), done: false };
          btns[i].classList.add(evil ? 'evil' : 'admin'); btns[i].querySelector('.hn-pop').textContent = evil ? t('g.hunt.intruder') : t('g.hunt.adminl');
        }
        spawnIn = Math.max(0.35, 0.9 - elapsed * 0.018);
      }
      Object.keys(pops).forEach(function (k) {
        var p = pops[k]; p.ttl -= dt;
        if (p.ttl <= 0) { if (p.evil && !p.done) { lives -= 1; streak = 0; flash('g.hunt.escaped', 'err'); } clear(k); }
      });
      hud();
      if (lives <= 0) return end('g.hunt.down');
      if (elapsed >= DURATION) return end('g.hunt.win');
      raf = requestAnimationFrame(loop);
    };
    hud(); raf = requestAnimationFrame(loop);
    return { stop: function () { over = true; cancelAnimationFrame(raf); } };
  }

  /* ---------- Oltalama Avı ---------- */
  var PHISH = {
    tr: [
      { f: 'destek@paypa1-guvenlik.com', s: 'Hesabınız askıya alındı! 24 saat içinde doğrulayın', b: 'Hesabınızı kurtarmak için hemen giriş yapın.', p: 1, w: 'Gönderen adresinde l yerine 1 var ve acele ettiriyor.' },
      { f: 'bildirim@github.com', s: 'Yeni bir SSH anahtarı eklendi', b: 'Bu siz değilseniz hesap ayarlarınızdan anahtarı kaldırın.', p: 0, w: 'Resmî alan adı, bağlantı istemiyor, sizi ayarlara yönlendiriyor.' },
      { f: 'kargo@ptt-teslimat-ucret.net', s: 'Paketiniz teslim edilemedi', b: 'Gümrük ücreti olan 12,90 TL\'yi ödemek için tıklayın.', p: 1, w: 'Resmî olmayan alan adı ve küçük bir ödeme isteği klasik bir tuzaktır.' },
      { f: 'ik@sirketiniz.com.tr', s: 'Ocak bordronuz hazır', b: 'Bordronuzu her zamanki İK portalından görüntüleyebilirsiniz.', p: 0, w: 'Bağlantı vermiyor, bildiğiniz portala yönlendiriyor.' },
      { f: 'it-destek@sirketiniz-it.com', s: 'Şifreniz bugün sona eriyor', b: 'Şifrenizi korumak için mevcut şifrenizi bu forma yazın.', p: 1, w: 'Hiçbir BT ekibi mevcut şifrenizi formla istemez.' },
      { f: 'no-reply@accounts.google.com', s: 'Yeni cihazdan oturum açıldı', b: 'Bu sizseniz bir şey yapmanıza gerek yok.', p: 0, w: 'Gerçek alan adı, sizden bir şey istemiyor.' },
      { f: 'ceo.ozel@gmail.com', s: 'Acil ve gizli: hediye kartı lazım', b: 'Toplantıdayım, 5 adet hediye kartı alıp kodlarını bana gönder.', p: 1, w: 'Kişisel adresten gelen acil para isteği: CEO dolandırıcılığı.' },
      { f: 'fatura@turkcell.com.tr', s: 'Aralık faturanız', b: 'Faturanızı uygulamadan ya da resmî siteden görüntüleyebilirsiniz.', p: 0, w: 'Resmî alan adı, ödeme bağlantısı dayatmıyor.' },
      { f: 'odul@cekilis-kazandiniz.xyz', s: 'Tebrikler! iPhone kazandınız', b: 'Ödülünüzü almak için kart bilgilerinizi girin.', p: 1, w: 'Katılmadığınız çekiliş ve kart bilgisi isteği.' },
      { f: 'guvenlik@ziraatbank.com.tr.hesap-onay.com', s: 'Hesap doğrulama', b: 'Müşteri numaranızı ve şifrenizi girerek hesabınızı onaylayın.', p: 1, w: 'Gerçek alan adı sondaki hesap-onay.com; başı sadece süs.' }
    ],
    en: [
      { f: 'support@paypa1-security.com', s: 'Your account is suspended! Verify within 24 hours', b: 'Sign in now to recover your account.', p: 1, w: 'The sender uses 1 instead of l and rushes you.' },
      { f: 'notifications@github.com', s: 'A new SSH key was added', b: 'If this was not you, remove the key from your account settings.', p: 0, w: 'Official domain, no link to click, points you to your settings.' },
      { f: 'parcel@post-delivery-fee.net', s: 'Your parcel could not be delivered', b: 'Click to pay the customs fee of 1.99 EUR.', p: 1, w: 'An unofficial domain asking for a small payment is a classic trap.' },
      { f: 'hr@yourcompany.com', s: 'Your January payslip is ready', b: 'You can view it in the usual HR portal.', p: 0, w: 'No link; it sends you to a portal you already know.' },
      { f: 'it-support@yourcompany-it.com', s: 'Your password expires today', b: 'Type your current password in this form to keep it.', p: 1, w: 'No IT team asks for your current password in a form.' },
      { f: 'no-reply@accounts.google.com', s: 'New sign-in from a device', b: 'If this was you, you do not need to do anything.', p: 0, w: 'Real domain, and it asks nothing of you.' },
      { f: 'ceo.private@gmail.com', s: 'Urgent and confidential: need gift cards', b: 'I am in a meeting, buy 5 gift cards and send me the codes.', p: 1, w: 'An urgent money request from a personal address: CEO fraud.' },
      { f: 'billing@vodafone.com', s: 'Your December bill', b: 'You can view your bill in the app or on the official site.', p: 0, w: 'Official domain, no forced payment link.' },
      { f: 'prize@you-won-now.xyz', s: 'Congratulations! You won an iPhone', b: 'Enter your card details to claim your prize.', p: 1, w: 'A draw you never entered, asking for card details.' },
      { f: 'security@bank.com.account-verify.com', s: 'Account verification', b: 'Confirm your account by entering your customer number and password.', p: 1, w: 'The real domain is account-verify.com at the end; the start is decoration.' }
    ]
  };
  function phish() {
    var items = PHISH[isEn() ? 'en' : 'tr'].slice().sort(function () { return Math.random() - 0.5; }), i = 0, score = 0, streak = 0;
    var stage = frame('phish', '<div class="gm-hud"><span class="gm-chip">' + esc(t('g.score')) + ': <b id="ph-score">0</b></span><span class="gm-chip"><b id="ph-n">1</b>/' + items.length + '</span></div><div id="ph-card"></div><p class="dim gm-help">' + esc(t('g.phish.help')) + '</p>');
    var card = stage.querySelector('#ph-card');
    var show = function () {
      var m = items[i];
      stage.querySelector('#ph-n').textContent = i + 1;
      card.innerHTML = '<article class="ph-mail"><p class="ph-from">' + esc(t('g.phish.from')) + ': <b>' + esc(m.f) + '</b></p><h4>' + esc(m.s) + '</h4><p>' + esc(m.b) + '</p></article>' +
        '<div class="trow ph-ans"><button class="tbtn" type="button" data-ph="0">' + esc(t('g.phish.safe')) + '</button><button class="tbtn ghost" type="button" data-ph="1">' + esc(t('g.phish.phish')) + '</button></div><p class="ph-why" id="ph-why" aria-live="polite"></p>';
    };
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ph]');
      if (b) {
        var m = items[i], ok = +b.getAttribute('data-ph') === m.p;
        card.querySelectorAll('[data-ph]').forEach(function (x) { x.disabled = true; });
        if (ok) { streak += 1; score += 10 * Math.min(3, streak); } else streak = 0;
        card.querySelector('.ph-mail').classList.add(ok ? 'dogru' : 'yanlis');
        var w = card.querySelector('#ph-why'); w.className = 'ph-why ' + (ok ? 'ok' : 'err');
        w.textContent = (ok ? t('g.phish.right') : t('g.phish.wrong')) + ' ' + m.w;
        stage.querySelector('#ph-score').textContent = score;
        var nx = document.createElement('button'); nx.className = 'tbtn'; nx.type = 'button'; nx.setAttribute('data-next', ''); nx.textContent = i + 1 < items.length ? t('g.phish.next') : t('g.phish.finish');
        card.appendChild(nx); nx.focus();
        return;
      }
      if (e.target.closest('[data-next]')) {
        i += 1;
        if (i < items.length) show(); else { card.innerHTML = ''; endScreen(stage, 'phish', score, score >= 150 ? 'g.phish.win' : 'g.phish.end'); }
      }
    });
    show();
    return { stop: function () {} };
  }

  var GAMES = { hack: hack, snake: snake, fw: firewall, phish: phish, match: match, pass: pass, hunt: hunt };
  function start(id) { stop(); active = GAMES[id](); }

  document.addEventListener('click', function (e) {
    if (!root || !root.contains(e.target)) return;
    var g = e.target.closest('[data-game],[data-again]');
    if (g) { start(g.getAttribute('data-game') || g.getAttribute('data-again')); return; }
    if (e.target.closest('[data-menu]')) { if (api && api.onMenu) { stop(); api.onMenu(); } else menu(); }
  });

  return { mount: mount, menu: menu, stop: stop, key: key, start: start, list: function () { return LIST; } };
})();
