/* Telefon ve tablet için bağımsız oyun oturumları. Kurallar games-core.js'te.
   Hepsi bu site için sıfırdan yazıldı; adlar, görünüm ve kod bize ait. */
var Games = (function () {
  var phoneIds = new Set(['blok','g2048','hafiza','xox','sudoku']);
  function create(surface) {
  var api = null, root = null, active = null, activeId = null, activeLevel, activeScope;
  var C = GamesCore;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var t = function (k) { return api ? api.t(k) : k; };
  var isEn = function () { return t('nav.lang') !== 'English'; };
  var L = function (tr, en) { return isEn() ? en : tr; };
  var scoreIds = ['g2048','mines','sudoku','kelime','blok','yilan','xox','hafiza','oltalama'];
  var progressScope = function () { return window.GKAccountState ? window.GKAccountState.scope() : 'device'; };
  var progressRead = function (key, fallback, decode) {
    var scope = progressScope();
    try {
      if (scope === 'device') {
        var value = localStorage.getItem('gk_best_' + key);
        return value == null ? fallback : decode(value);
      }
      return scope ? window.GKAccountState.get('games', key, fallback) : fallback;
    } catch (_) { return fallback; }
  };
  var progressWrite = function (key, value, encode) {
    var scope = progressScope();
    if (!scope || scope !== activeScope) return;
    try {
      if (scope === 'device') localStorage.setItem('gk_best_' + key, encode(value));
      else window.GKAccountState.set('games', key, value);
    } catch (_) { /* Account adapter can signal its own status. */ }
  };
  var score = function (value) { return Number.isSafeInteger(value) && value >= 0 ? value : 0; };
  var best = function (key, value) {
    if (!scoreIds.includes(key)) return 0; // Never read or store password-tool input.
    if (value === undefined) return score(progressRead(key, 0, Number));
    if (Number.isSafeInteger(value) && value >= 0) progressWrite(key, value, String);
  };
  var inField = function (e) { return e.target && e.target.closest && e.target.closest('input,textarea,select'); };
  var SVG = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var LIST = [
    { id: 'g2048', tone: 'g1', icon: SVG('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M15 15h4v4h-4z"/>') },
    { id: 'mines', tone: 'g3', icon: SVG('<circle cx="12" cy="13" r="6"/><path d="M12 4v3M5.6 6.6l2 2M18.4 6.6l-2 2M3 13h3M18 13h3"/><path d="M10 11h.01"/>') },
    { id: 'sudoku', tone: 'g6', icon: SVG('<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>') },
    { id: 'kelime', tone: 'g4', icon: SVG('<rect x="2.5" y="8" width="5" height="8" rx="1.2"/><rect x="9.5" y="8" width="5" height="8" rx="1.2"/><rect x="16.5" y="8" width="5" height="8" rx="1.2"/><path d="M4 12.5h2M11 12.5h2"/>') },
    { id: 'blok', tone: 'g2', icon: SVG('<path d="M4 14h5v5H4zM9 14h5v5H9zM9 9h5v5H9zM14 4h5v5h-5z"/>') },
    { id: 'yilan', tone: 'g5', icon: SVG('<path d="M4 17c0-3 3-3 3-6s-3-3-3-6"/><path d="M4 17h9a4 4 0 0 0 0-8h-2"/><circle cx="18" cy="6" r="2"/>') },
    { id: 'xox', tone: 'g7', icon: SVG('<path d="M4 4l6 6M10 4l-6 6"/><circle cx="17" cy="17" r="3.5"/><path d="M14 4h6M4 17h6"/>') },
    { id: 'hafiza', tone: 'g8', icon: SVG('<rect x="3" y="4" width="8" height="11" rx="2"/><rect x="13" y="9" width="8" height="11" rx="2"/><path d="M7 8.5v2M17 13.5v2"/>') },
    { id: 'oltalama', tone: 'g9', icon: SVG('<path d="M12 3v10a4 4 0 1 1-4-4"/><path d="M12 3h6"/><path d="M6 19l-2 2"/>') },
    { id: 'sifre', tone: 'g10', icon: SVG('<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>') }
  ];

  var deviceList = LIST.filter(function (game) { return phoneIds.has(game.id) === (surface === 'phone'); });
  var supports = function (id) { return deviceList.some(function (game) { return game.id === id; }); };
  var stageId = surface === 'phone' ? 'cp-game-stage' : 'gm-stage';
  var resultTitleId = stageId+'-result-title', resultMessageId = stageId+'-result-message';
  var GUIDES={
    g2048:['Sayılar','Numbers','Birleşmeye yer açmak için yüksek taşlarını bir köşede tutmayı dene.','Keep your biggest tiles in one corner to leave room for merges.'],
    mines:['Mantık','Logic','Bir sayının gösterdiği komşu mayınları işaretledikten sonra güvenli kareleri aç.','Once the adjacent mines are flagged, open the safe squares around that number.'],
    sudoku:['Mantık','Logic','En az boşluğu olan satır veya kutudan başla.','Start with the row or box that has the fewest empty cells.'],
    kelime:['Kelime','Word','Sık kullanılan farklı harflerle başlayıp ipuçlarına göre daralt.','Open with common, distinct letters, then narrow your choices from the clues.'],
    blok:['Refleks','Arcade','Düz bir yüzey bırakırsan sonraki parçayı yerleştirmek kolaylaşır.','Leave a flat surface so the next piece has more places to land.'],
    yilan:['Refleks','Arcade','Yem uzaktaysa kenarda yer bırak; gövden uzadıkça geniş dönüş yap.','Leave room at the edges and take wider turns as the snake grows.'],
    xox:['Düello','Duel','Merkez ve köşeler birden fazla kazanma çizgisine bağlanır.','The center and corners connect several winning lines.'],
    hafiza:['Hafıza','Memory','İlk turlarda açtığın kartları satır ve sütunuyla hatırla.','Remember each revealed card by its row and column.'],
    oltalama:['Güvenli alışkanlık','Safety habits','Bağlantılara tıklamadan, ekrandaki örneği inceleyerek karar ver.','Inspect the example on screen without following any links.'],
    sifre:['Güvenli alışkanlık','Safety habits','Bu alanda gerçek hesap şifreni kullanma.','Do not enter a real account password here.']
  };

  function mount(el, a) { root = el; api = a; menu(); }
  var result = null;
  var greeting = null, greetingFrame = 0, greetingTimer = 0, greetingRun = 0;
  function clearGreeting() {
    ++greetingRun;
    cancelAnimationFrame(greetingFrame);
    clearTimeout(greetingTimer);
    if (greeting) greeting.remove();
    greeting = null;
  }
  function showGreeting() {
    if (document.hidden) return;
    var header = root.querySelector('.game-title-strip');
    if (!header) return;
    var run = greetingRun;
    var auth = window.GKDeviceAuth, session = auth?.session();
    var ready = function () {
      return run === greetingRun && header.isConnected && !header.closest('[hidden]') &&
        !document.hidden && session === auth?.session();
    };
    var present = function () {
      if (!ready()) return;
      var intro = document.createElement('div'), line = document.createElement('span');
      var name = session?.kind === 'member' ? auth.fullName() : '';
      intro.className = 'game-entry-greeting ready';
      intro.setAttribute('role', 'status');
      intro.lang = isEn() ? 'en' : 'tr';
      intro.append(line);
      line.append(L('Hoş geldin', 'Welcome'));
      if (name) {
        var person = document.createElement('bdi');
        person.textContent = name;
        line.append(', ', person);
      }
      line.append('.');
      greeting = intro;
      header.append(intro);
      greetingTimer = setTimeout(clearGreeting, 1550);
    };
    // Wait for the shell to paint before reading its entry transitions. Resolve
    // interrupted transitions, then verify that this is still the same game/session.
    greetingFrame = requestAnimationFrame(function () {
      greetingFrame = requestAnimationFrame(function () {
        if (!ready()) return;
        var windows = api.entrySurfaces?.() || [];
        var entries = windows.flatMap(function (surface) {return surface?.getAnimations?.() || [];})
          .filter(function (effect) {return effect.playState !== 'finished' && Number.isFinite(effect.effect?.getComputedTiming().endTime);});
        if (entries.length) Promise.allSettled(entries.map(function (effect) {return effect.finished;})).then(present);
        else present();
      });
    });
  }
  document.addEventListener('gk:device-session', clearGreeting);
  window.addEventListener('pagehide', clearGreeting);
  function resultOpen() { return Boolean(result && result.open); }
  function clearResult() {
    if (!result) return;
    var old = result; result = null;
    if (old.open) old.close();
    old.remove();
    if (root) { var trigger = root.querySelector('[data-result]'); if (trigger) trigger.hidden = true; }
  }
  function stop() { clearGreeting(); clearResult(); if (active && active.stop) active.stop(); active = null; activeId = null; activeLevel = undefined; activeScope = undefined; }
  function key(e) {
    if (resultOpen() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || inField(e)) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button,a,summary')) return;
    if (active && active.key) active.key(e);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) clearGreeting();
    if (active && active.visibility) active.visibility(document.hidden);
  });

  function menu() {
    stop();
    root.innerHTML = '<div class="gm-list">' + deviceList.map(function (g) {
      var b = best(g.id);
      return '<article class="gm-card ' + g.tone + '"><div class="gm-ic" aria-hidden="true">' + g.icon + '</div><div class="gm-info"><h3>' + esc(t('g.' + g.id + '.name')) + '</h3>' +
        '<p>' + esc(t('g.' + g.id + '.desc')) + '</p><p class="gm-meta"><span class="gm-chip">' + esc(t('g.' + g.id + '.dur')) + '</span>' + (b && g.id !== 'sifre' && g.id !== 'oltalama' ? '<span class="gm-chip best">★ ' + esc(t('games.best')) + ': ' + b + '</span>' : '') + '</p></div>' +
        '<button class="gm-play" type="button" data-game="' + g.id + '" aria-label="' + esc(t('games.play')) + ': ' + esc(t('g.' + g.id + '.name')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><span>' + esc(t('games.play')) + '</span></button></article>';
    }).join('') + '</div>';
  }

  function frame(id, inner, level) {
    clearResult();
    var item = LIST.find(function (g) { return g.id === id; });
    var guide=GUIDES[id], displayName=t('g.'+id+'.name');
    root.innerHTML = '<div class="gm-top"><button class="mini" type="button" data-menu>' + esc(t('games.back')) + '</button>' +
      '<button class="mini gm-result-link" type="button" data-result hidden>' + esc(L('Sonucu göster', 'Show result')) + '</button></div>'+
      '<div class="gm-term gm-' + id + '" id="' + stageId + '">'+
      '<header class="game-title-strip"><span class="game-emblem" aria-hidden="true">'+(item?.icon||'')+'</span><div><small>'+esc(L(guide[0],guide[1]))+'</small><h3>'+esc(displayName)+'</h3></div></header>'+
      '<div class="game-play-area">'+inner+'</div><details class="game-brief"><summary>'+esc(L('Oyun ipucu','Play tip'))+'</summary><p>'+esc(L(guide[2],guide[3]))+'</p></details></div>';
    var stage = root.querySelector('#'+stageId);
    stage.dataset.tone = item ? item.tone : 'g1';
    stage.dataset.level = level || '';
    stage.dataset.initialBest = best(id);
    if (Number(stage.dataset.initialBest)>0 && id!=='sifre' && id!=='oltalama') {
      var personal = document.createElement('span');
      personal.className='game-personal-best';
      personal.textContent=L('Rekorum','Best')+' · '+stage.dataset.initialBest;
      stage.querySelector('.game-title-strip').append(personal);
    }
    return stage;
  }
  function endScreen(stage, id, score, win, msg, opts) {
    if (progressScope() !== activeScope || !stage.isConnected || !root.contains(stage) || root.querySelector('#'+stageId) !== stage) return;
    clearResult();
    opts = opts || {};
    var prev = Number(stage.dataset.initialBest) || 0, rec = opts.record !== false && score > prev;
    if (opts.record !== false && score > best(id)) best(id, score);
    if (id!=='oltalama' && id!=='sifre') {
      window.Achv?.track('games-finished',id,5,'arcade_five',LIST.slice(0,8).map(g=>g.id));
      if (win&&!opts.draw) window.Achv?.unlock('first_victory');
      if (rec&&prev>0) window.Achv?.unlock('record_runner');
    }
    var outcome = opts.draw ? 'draw' : win ? 'win' : 'loss';
    var title = opts.title || (opts.draw ? L('Berabere', 'Draw') : win ? L('Tebrikler!', 'Well done!') : L('Oyun bitti', 'Game over'));
    var rows = opts.stats || [[t('g.score'), score], [t('games.best'), Math.max(best(id), score)]];
    var dialog = document.createElement('dialog');
    dialog.className = 'gm-result ' + outcome;
    dialog.setAttribute('aria-labelledby', resultTitleId);
    dialog.setAttribute('aria-describedby', resultMessageId);
    dialog.innerHTML = '<div class="gm-result-inner"><button type="button" class="gm-result-x" aria-label="' + esc(L('Sonucu kapat', 'Close result')) +
      '">×</button><p class="gm-result-kicker">' + esc(t('g.' + id + '.name')) + '</p>' +
      '<h3 id="' + resultTitleId + '">' + esc(title) + '</h3><p class="gm-result-message" id="' + resultMessageId + '">' + esc(msg) + '</p>' +
      (rows.length ? '<dl class="gm-result-stats">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
      (rec ? '<p class="gm-result-record">★ ' + esc(t('games.newbest')) + '</p>' : '') +
      '<div class="gm-result-actions">' + (opts.retry === false ? '' : '<button class="tbtn" type="button" data-result-retry>' + esc(opts.action || t('games.again')) + '</button>') +
      '<button class="tbtn ghost" type="button" data-menu>' + esc(t('games.back')) + '</button></div></div>';
    root.appendChild(dialog); result = dialog;
    var trigger = root.querySelector('[data-result]'); trigger.hidden = false;
    dialog.addEventListener('close', function () { if (result === dialog && trigger.isConnected) trigger.focus({preventScroll:true}); });
    dialog.addEventListener('keydown', function (e) { if (e.key === 'Escape') e.stopPropagation(); });
    dialog.querySelector('.gm-result-x').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    var retry = dialog.querySelector('[data-result-retry]');
    if (retry) retry.addEventListener('click', function () {
      if (typeof opts.retry === 'function') { clearResult(); opts.retry(); }
      else start(id, stage.dataset.level);
    });
    dialog.showModal();
    (retry || dialog.querySelector('[data-menu]')).focus({preventScroll:true});
  }
  function syncBest(stage, id, selector, score) {
    if (score > best(id)) best(id, score);
    var el = stage.querySelector(selector);
    if (el) el.textContent = best(id);
  }
  function levels(id, opts) {
    var st = frame(id, '<p class="dim">' + esc(t('g.level.pick')) + '</p><div class="gm-levels">' + opts.map(function (o) {
      return '<button class="gm-level ' + o.k + '" type="button" data-lv="' + o.k + '"><b>' + esc(o.name || t('g.level.' + o.k)) + '</b><span>' + esc(o.info) + '</span></button>';
    }).join('') + '</div>');
    st.addEventListener('click', function (e) { var b = e.target.closest('[data-lv]'); if (b) start(id,b.getAttribute('data-lv')); });
    var f = st.querySelector('[data-lv]'); if (f) f.focus({ preventScroll: true });
    return { stop: function () {} };
  }
  var hud = function (items) { return '<div class="gm-hud">' + items.map(function (x) { return '<span class="gm-chip">' + esc(x[0]) + ': <b id="' + x[1] + '">' + esc(x[2]) + '</b></span>'; }).join('') + '</div>'; };
  var clock = function (secs) { var m = Math.floor(secs / 60), s = secs % 60; return m + ':' + (s < 10 ? '0' : '') + s; };
  function roundClock(node) {
    var elapsed = 0, since = null, timer = 0, started = false;
    var read = function () { return Math.floor((elapsed + (since === null ? 0 : performance.now() - since)) / 1000); };
    var paint = function () { node.textContent = clock(read()); };
    function hide() {
      if (since !== null) elapsed += performance.now() - since;
      since = null; clearInterval(timer); timer = 0; paint();
    }
    function show() {
      if (!started || since !== null || document.hidden) return;
      since = performance.now(); timer = setInterval(paint, 200);
    }
    return { start:function () { if (started) return; started = true; show(); },
      stop:function () { started = false; hide(); return read(); },
      visibility:function (hidden) { if (hidden) hide(); else show(); } };
  }
  function pauseButton() {
    return '<button class="mini gm-pause" type="button" data-round-pause aria-pressed="false" disabled>' + esc(L('Duraklat', 'Pause')) + '</button>';
  }
  function markPause(stage, paused, enable) {
    var b = stage.querySelector('[data-round-pause]');
    b.disabled = !enable;
    b.setAttribute('aria-pressed', String(paused));
    b.textContent = paused ? L('Devam et','Resume') : L('Duraklat','Pause');
  }
  var ARROWS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R' };
  function swipe(el, cb) {
    var sx = 0, sy = 0, pointer = null, gesture = false;
    el.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || e.button !== 0 || e.target.closest('button:not(.ol-card)')) return;
      sx = e.clientX; sy = e.clientY; pointer = e.pointerId; gesture = false;
      if (el.setPointerCapture && !e.target.closest('button')) el.setPointerCapture(pointer);
    });
    el.addEventListener('pointercancel', function () { pointer = null; });
    el.addEventListener('pointerup', function (e) {
      if (pointer !== e.pointerId) return; pointer = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      gesture = true;
      cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
    el.addEventListener('click', function (e) {
      if (gesture && e.detail !== 0) { gesture = false; e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }
  function arrows(attr, kind) {
    return '<div class="gm-pad '+kind+'" role="group" aria-label="' + esc(L('Yön kontrolü', 'Direction controls')) + '">' +
      [['U','↑','Yukarı','Up'],['L','←','Sol','Left'],['D','↓','Aşağı','Down'],['R','→','Sağ','Right']].map(function(a) {
        return '<button class="mini" type="button" '+attr+'="'+a[0]+'" aria-label="'+esc(L(a[2],a[3]))+'">'+a[1]+'</button>';
      }).join('') + '</div>';
  }
  /* ---------- 2048 ---------- */
  function load2048Round() {
    var round = progressRead('round_g2048', null, JSON.parse);
    if (!round || round.v !== 1 || Object.keys(round).length !== 3 ||
      !Array.isArray(round.board) || round.board.length !== 16 ||
      !round.board.every(v => Number.isSafeInteger(v) && v >= 0 && v <= 1073741824 && (!v || (v >= 2 && (v & (v - 1)) === 0))) ||
      !Number.isSafeInteger(round.score) || round.score < 0 ||
      round.board.filter(Boolean).length < 2 || !C.g2CanMove(round.board)) return null;
    return { board:round.board.slice(), score:round.score };
  }
  function g2048() {
    var round = load2048Round();
    var b = round ? round.board : C.g2New(), score = round ? round.score : 0, over = false, won = C.g2Max(b) >= 2048;
    var stage = frame('g2048', hud([[t('g.score'), 'g2-score', 0], [t('games.best'), 'g2-best', best('g2048')]]) +
      '<div class="g2-board" id="g2-board" tabindex="0" role="grid" aria-label="2048"></div><p class="dim" id="g2-msg" aria-live="polite"></p>' +
      arrows('data-g2-dir', 'g2-pad') + '<div class="trow"><button class="tbtn ghost" type="button" id="g2-new">' + esc(L('Yeniden başla', 'Restart')) + '</button></div>' +
      '<p class="dim gm-help">' + esc(L('Ok tuşları, WASD ya da kaydırma. Aynı sayılar birleşip toplanır. 2048 karesine ulaşmayı dene.', 'Arrow keys, WASD or swipe. Equal numbers merge into their sum. Try to reach the 2048 tile.')) + '</p>');
    var board = stage.querySelector('#g2-board');
    var draw = function (fresh, merged) {
      board.innerHTML = b.map(function (v, i) {
        var cls = 'g2-c' + (v ? ' v' + Math.min(v, 4096) : '') + (fresh === i ? ' yeni' : '') + (merged && merged[i] ? ' birles' : '');
        return '<i class="' + cls + '" role="gridcell">' + (v || '') + '</i>';
      }).join('');
      stage.querySelector('#g2-score').textContent = score; syncBest(stage, 'g2048', '#g2-best', score);
    };
    var saveRound = function (value) { progressWrite('round_g2048', value, JSON.stringify); };
    var move = function (d) {
      if (over || progressScope() !== activeScope) return;
      var r = C.g2Move(b, d);
      if (!r.moved) return;
      var merged = {};
      r.board.forEach(function (v, i) { if (v && v !== b[i] && b.indexOf(v) < 0) merged[i] = true; });
      var before = r.board, after = C.g2Add(r.board), fresh = -1;
      after.forEach(function (v, i) { if (v && !before[i]) fresh = i; });
      b = after; score += r.gain; draw(fresh, merged);
      if (!won && C.g2Max(b) >= 2048) { won = true; stage.querySelector('#g2-msg').textContent = L('2048 oldu! İstersen devam edebilirsin.', 'You made 2048! You can keep going.'); }
      if (!C.g2CanMove(b)) {
        over = true;
        saveRound(null);
        endScreen(stage, 'g2048', score, won, won ? L('Harika, 2048 karesine ulaştın!', 'Great, you reached 2048!') : L('Hamle kalmadı.', 'No moves left.'));
      } else if (Number.isSafeInteger(score) && b.every(v=>v<=1073741824)) saveRound({v:1,board:b.slice(),score});
    };
    swipe(board, move);
    stage.addEventListener('click', function(e) { var b = e.target.closest('[data-g2-dir]'); if (b) move(b.dataset.g2Dir); });
    stage.querySelector('#g2-new').addEventListener('click', function () { saveRound(null); start('g2048'); });
    if (round) stage.querySelector('#g2-msg').textContent = L('Kayıtlı oyuna devam ediyorsun.', 'You are continuing your saved game.');
    draw(-1);
    board.focus({ preventScroll: true });
    return { key: function (e) { var d = ARROWS[e.key]; if (d && !inField(e)) { e.preventDefault(); move(d); } } };
  }

  /* ---------- Mayın Tarlası ---------- */
  function mines(level) {
    if (!level) return levels('mines', ['easy', 'normal', 'hard'].map(function (k) { var M = C.MINE_LEVELS[k]; return { k: k, info: M.w + '×' + M.h + ' · ' + M.n + ' ' + L('mayın', 'mines') }; }), mines);
    var M = C.MINE_LEVELS[level], s = C.mnNew(M.w, M.h, M.n), flagMode = false, secs = 0, cur = Math.floor(M.h / 2) * M.w + Math.floor(M.w / 2);
    var stage = frame('mines', hud([[L('Mayın', 'Mines'), 'mn-left', M.n], [L('Süre', 'Time'), 'mn-time', '0:00'], [t('g.level'), 'mn-lv', t('g.level.' + level)]]) +
      '<div class="mn-pan"><div class="mn-board" id="mn-board" role="grid" tabindex="0" style="--w:' + M.w + '"></div></div>' +
      '<div class="trow"><button class="tbtn ghost" type="button" id="mn-mode" aria-pressed="false">⚑ ' + esc(L('Bayrak modu: kapalı', 'Flag mode: off')) + '</button>' +
      (M.w > 9 ? '<button class="mini" type="button" id="mn-zoom" aria-pressed="false">' + esc(L('Kareleri büyüt', 'Enlarge squares')) + '</button>' : '') + '</div>' +
      '<p class="dim gm-help">' + esc(L('Bir kareye dokun ve aç. Sayı, çevresindeki mayın sayısıdır. Mayın olduğunu düşündüğün yere bayrak koy: sağ tık, uzun basma ya da bayrak modu. İlk dokunuş her zaman güvenli. Klavyede oklar, Enter açar, F bayrak koyar.', 'Tap a square to open it. A number counts the mines around it. Flag a square you think hides a mine: right click, long press or flag mode. The first tap is always safe. On a keyboard, arrows move, Enter opens, F flags.')) + '</p>', level);
    var board = stage.querySelector('#mn-board');
    var draw = function () {
      var html = '';
      for (var i = 0; i < M.w * M.h; i++) {
        var cls = 'mn-c', txt = '';
        if (s.open[i]) {
          cls += ' acik';
          if (s.mines && s.mines[i]) { cls += ' mayin' + (i === s.boom ? ' patla' : ''); txt = '✹'; }
          else if (s.count[i]) { cls += ' n' + s.count[i]; txt = s.count[i]; }
        } else if (s.over && s.mines && s.mines[i]) { cls += s.flag[i] ? ' bayrak dogru' : ' mayin goster'; txt = s.flag[i] ? '⚑' : '✹'; }
        else if (s.flag[i]) { cls += ' bayrak' + (s.over ? ' yanlis' : ''); txt = '⚑'; }
        if (i === cur) cls += ' imlec';
        html += '<button type="button" class="' + cls + '" data-i="' + i + '" tabindex="-1" aria-label="' + (Math.floor(i / M.w) + 1) + ',' + (i % M.w + 1) + '">' + txt + '</button>';
      }
      board.innerHTML = html;
      stage.querySelector('#mn-left').textContent = M.n - s.flag.filter(Boolean).length;
    };
    var elapsed = roundClock(stage.querySelector('#mn-time'));
    var finish = function () {
      secs = elapsed.stop();
      var base = { easy: 300, normal: 800, hard: 1800 }[level];
      endScreen(stage, 'mines', s.won ? Math.max(50, base - secs * 2) : 0, s.won, s.won ? L('Tarlayı temizledin!', 'Field cleared!') : L('Bir mayına bastın.', 'You hit a mine.'));
    };
    var act = function (i, flag) {
      if (s.over) return;
      cur = i;
      if (flag) C.mnFlag(s, i);
      else if (s.open[i]) C.mnChord(s, i);
      else C.mnReveal(s, i);
      if (s.mines) elapsed.start();
      draw();
      if (s.over) finish();
    };
    var press = 0, pressed = -1, longDone = false, px = 0, py = 0;
    board.addEventListener('pointerdown', function (e) {
      var c = e.target.closest('[data-i]'); if (!c || e.button === 2) return;
      pressed = +c.getAttribute('data-i'); longDone = false; px = e.clientX; py = e.clientY;
      if (e.pointerType === 'mouse') return;
      clearTimeout(press); press = setTimeout(function () { longDone = true; act(pressed, true); if (navigator.vibrate) navigator.vibrate(15); }, 420);
    });
    board.addEventListener('pointermove', function(e) { if (Math.hypot(e.clientX - px,e.clientY - py)>10) clearTimeout(press); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { board.addEventListener(ev, function () { clearTimeout(press); }); });
    board.addEventListener('click', function (e) { var c = e.target.closest('[data-i]'); if (!c || longDone) { longDone = false; return; } act(+c.getAttribute('data-i'), flagMode); });
    board.addEventListener('contextmenu', function (e) { var c = e.target.closest('[data-i]'); if (!c) return; e.preventDefault(); clearTimeout(press); if (!longDone) act(+c.getAttribute('data-i'), true); });
    stage.querySelector('#mn-mode').addEventListener('click', function () {
      flagMode = !flagMode; this.setAttribute('aria-pressed', String(flagMode)); this.classList.toggle('on', flagMode);
      this.textContent = '⚑ ' + (flagMode ? L('Bayrak modu: açık', 'Flag mode: on') : L('Bayrak modu: kapalı', 'Flag mode: off'));
    });
    var zoom = stage.querySelector('#mn-zoom');
    if (zoom) zoom.addEventListener('click', function () {
      var large = stage.querySelector('.mn-pan').classList.toggle('is-large');
      zoom.setAttribute('aria-pressed',String(large));
      zoom.textContent = large ? L('Ekrana sığdır','Fit to screen') : L('Kareleri büyüt','Enlarge squares');
    });
    draw();
    board.focus({ preventScroll: true });
    return {
      stop: function () { elapsed.stop(); clearTimeout(press); },
      visibility:elapsed.visibility,
      key: function (e) {
        if (inField(e) || s.over) return;
        var d = { ArrowUp: -M.w, ArrowDown: M.w, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d) { e.preventDefault(); var n = cur + d; if (n >= 0 && n < M.w * M.h && !(d === 1 && n % M.w === 0) && !(d === -1 && cur % M.w === 0)) { cur = n; draw(); } return; }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(cur, flagMode); }
        else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); act(cur, true); }
      }
    };
  }

  /* ---------- Sudoku ---------- */
  function sudoku(level) {
    if (!level) return levels('sudoku', ['easy', 'normal', 'hard'].map(function (k) { return { k: k, info: C.SUDOKU_LEVELS[k] + ' ' + L('ipucu rakam', 'given digits') }; }), sudoku);
    var p = C.sdNew(C.SUDOKU_LEVELS[level]), g = p.puzzle.slice(), given = p.puzzle.map(Boolean), sel = given.indexOf(false), secs = 0, hints = 0, done = false;
    var stage = frame('sudoku', hud([[L('Süre', 'Time'), 'sd-time', '0:00'], [t('g.level'), 'sd-lv', t('g.level.' + level)], [L('İpucu', 'Hints'), 'sd-hints', 0]]) +
      '<div class="sd-board" id="sd-board" role="grid" tabindex="0"></div>' +
      '<div class="sd-pad" id="sd-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button class="mini" type="button" data-n="' + n + '">' + n + '</button>'; }).join('') +
      '<button class="mini" type="button" data-n="0" aria-label="' + esc(L('Sil', 'Erase')) + '">⌫</button></div>' +
      '<div class="trow"><button class="tbtn ghost" type="button" id="sd-hint">' + esc(L('Bu kareyi göster', 'Reveal this square')) + '</button></div>' +
      '<p class="dim gm-help">' + esc(L('Her satır, sütun ve 3×3 kutuda 1 ile 9 arası her rakam bir kez olmalı. Bir kare seç, rakama dokun. Çakışan rakamlar kırmızı görünür. Klavyede oklar ve rakam tuşları da çalışır.', 'Every row, column and 3×3 box needs each digit from 1 to 9 once. Pick a square, then a digit. Clashing digits turn red. Arrow and number keys work too.')) + '</p>', level);
    var board = stage.querySelector('#sd-board');
    var elapsed = roundClock(stage.querySelector('#sd-time'));
    var draw = function () {
      var bad = C.sdConflicts(g), sv = g[sel], sr = Math.floor(sel / 9), sc = sel % 9;
      board.innerHTML = g.map(function (v, i) {
        var r = Math.floor(i / 9), c = i % 9, same = sel >= 0 && (r === sr || c === sc || (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3)));
        var cls = 'sd-c' + (given[i] ? ' verili' : '') + (i === sel ? ' secili' : same ? ' hat' : '') + (v && v === sv && i !== sel ? ' ayni' : '') + (bad.indexOf(i) >= 0 && !given[i] ? ' hata' : '') +
          (c % 3 === 2 && c < 8 ? ' sag' : '') + (r % 3 === 2 && r < 8 ? ' alt' : '');
        return '<button type="button" class="' + cls + '" data-i="' + i + '" tabindex="-1" aria-label="' + (r + 1) + ',' + (c + 1) + (v ? ': ' + v : '') + '">' + (v || '') + '</button>';
      }).join('');
    };
    var check = function () {
      if (g.every(function (v, i) { return v === p.solution[i]; })) {
        done = true; secs = elapsed.stop(); draw();
        board.classList.add('tamam');
        var base = { easy: 600, normal: 1200, hard: 2000 }[level];
        endScreen(stage, 'sudoku', Math.max(50, base - secs - hints * 120), true, L('Bulmacayı çözdün!', 'Puzzle solved!'));
      }
    };
    var put = function (n) { if (done || sel < 0 || given[sel]) return; elapsed.start(); g[sel] = n; draw(); check(); };
    board.addEventListener('click', function (e) { var c = e.target.closest('[data-i]'); if (c) { sel = +c.getAttribute('data-i'); draw(); } });
    stage.querySelector('#sd-pad').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (b) put(+b.getAttribute('data-n')); });
    stage.querySelector('#sd-hint').addEventListener('click', function () {
      if (done || sel < 0 || given[sel]) return;
      elapsed.start(); g[sel] = p.solution[sel]; given[sel] = true; hints++; stage.querySelector('#sd-hints').textContent = hints; draw(); check();
    });
    draw();
    board.focus({ preventScroll: true });
    return {
      stop: elapsed.stop, visibility:elapsed.visibility,
      key: function (e) {
        if (inField(e) || done) return;
        var d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d) { e.preventDefault(); var n = sel + d; if (n >= 0 && n < 81 && !(d === 1 && n % 9 === 0) && !(d === -1 && sel % 9 === 0)) { sel = n; draw(); } return; }
        if (/^[1-9]$/.test(e.key)) { e.preventDefault(); put(+e.key); }
        else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); put(0); }
      }
    };
  }

  /* ---------- Kelime Avı ---------- */
  function kelime() {
    var answer = C.kwPick(), rows = [], curW = [], done = false, keyState = {};
    var KB = [['E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'], ['ENTER', 'Z', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç', 'DEL']];
    var stage = frame('kelime', '<div class="kw-grid" id="kw-grid" aria-live="polite"></div><p class="kw-msg" id="kw-msg" aria-live="assertive"></p>' +
      '<div class="kw-kb" id="kw-kb">' + KB.map(function (row) {
        return '<div class="kw-row">' + row.map(function (k) {
          var lbl = k === 'ENTER' ? L('Gir', 'Enter') : k === 'DEL' ? '⌫' : k;
          return '<button type="button" class="kw-k' + (k.length > 1 ? ' genis' : '') + '" data-k="' + k + '"' + (k === 'DEL' ? ' aria-label="' + esc(L('Sil', 'Delete')) + '"' : '') + '>' + esc(lbl) + '</button>';
        }).join('') + '</div>';
      }).join('') + '</div>' +
      '<p class="dim gm-help">' + esc(L('5 harfli Türkçe kelimeyi 6 denemede bul. Turkuaz: harf doğru yerde. Sarı: harf kelimede var, başka yerde. Gri: harf kelimede yok.', 'Find the 5-letter Turkish word in 6 tries. Teal: right letter, right place. Amber: the word has it elsewhere. Grey: not in the word.')) + '</p>');
    var grid = stage.querySelector('#kw-grid'), msg = stage.querySelector('#kw-msg');
    var draw = function (reveal) {
      var html = '';
      for (var r = 0; r < 6; r++) {
        var w = r < rows.length ? rows[r].w : r === rows.length ? curW : [], sc = r < rows.length ? rows[r].s : null;
        html += '<div class="kw-line' + (r === rows.length && !done ? ' aktif' : '') + (reveal === r ? ' cevir' : '') + '">';
        for (var c = 0; c < 5; c++) html += '<span class="kw-cell' + (sc ? ' ' + sc[c] : w[c] ? ' dolu' : '') + '" style="--d:' + c * 90 + 'ms">' + esc(w[c] || '') + '</span>';
        html += '</div>';
      }
      grid.innerHTML = html;
      stage.querySelectorAll('.kw-k').forEach(function (b) { var s = keyState[b.getAttribute('data-k')]; b.className = 'kw-k' + (b.getAttribute('data-k').length > 1 ? ' genis' : '') + (s ? ' ' + s : ''); });
    };
    var shake = function (text) {
      msg.textContent = text;
      var line = grid.querySelector('.kw-line.aktif'); if (line) { line.classList.remove('salla'); void line.offsetWidth; line.classList.add('salla'); }
    };
    var endTimer = 0;
    var rank = { no: 1, near: 2, ok: 3 };
    var press = function (k) {
      if (done) return;
      msg.textContent = '';
      if (k === 'DEL') { curW.pop(); draw(); return; }
      if (k === 'ENTER') {
        if (curW.length < 5) { shake(L('Kelime 5 harf olmalı.', 'The word needs 5 letters.')); return; }
        var w = curW.join(''), s = C.kwScore(w, answer);
        rows.push({ w: curW.slice(), s: s });
        curW.forEach(function (ch, i) { if (!keyState[ch] || rank[s[i]] > rank[keyState[ch]]) keyState[ch] = s[i]; });
        curW = [];
        var win = s.every(function (x) { return x === 'ok'; });
        if (win || rows.length === 6) done = true;
        draw(rows.length - 1);
        if (done) endTimer = setTimeout(function () {
          endScreen(stage, 'kelime', win ? (7 - rows.length) * 20 : 0, win, win ? L('Buldun! Kelime: ', 'Got it! The word: ') + answer : L('Haklar bitti. Kelime: ', 'Out of tries. The word: ') + answer);
        }, 650);
        return;
      }
      if (curW.length < 5) { curW.push(k); draw(); }
    };
    stage.querySelector('#kw-kb').addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) press(b.getAttribute('data-k')); });
    draw();
    return {
      stop: function () { clearTimeout(endTimer); done = true; },
      key: function (e) {
        if (inField(e) || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') { e.preventDefault(); press('ENTER'); return; }
        if (e.key === 'Backspace') { e.preventDefault(); press('DEL'); return; }
        if (e.key.length === 1) {
          var u = C.TR_UP(e.key);
          if (/^[A-ZÇĞİÖŞÜ]$/.test(u) && 'QWX'.indexOf(u) < 0) { e.preventDefault(); press(u); }
        }
      }
    };
  }

  /* ---------- Blok Düşür ---------- */
  function blok() {
    var W = 11, H = 18, s = C.bkNew(W, H), timer = 0, paused = false, started = false;
    var stage = frame('blok', hud([[t('g.score'), 'bk-score', 0], [L('Satır', 'Lines'), 'bk-lines', 0], [t('g.level'), 'bk-level', 1], [t('games.best'), 'bk-best', best('blok')]]) +
      '<div class="bk-wrap"><div class="bk-board" id="bk-board" tabindex="0" role="img" aria-label="' + esc(t('g.blok.name')) + '" style="--w:' + W + '"></div>' +
      '<div class="bk-side"><p class="dim">' + esc(L('Sıradaki', 'Next')) + '</p><div class="bk-next" id="bk-next"></div><p class="dim" id="bk-msg">' + esc(L('Başlamak için bir tuşa bas.', 'Press any control to start.')) + '</p></div></div>' +
      '<div class="bk-pad"><button class="mini" type="button" data-b="L" aria-label="' + esc(L('Sola', 'Left')) + '">◀</button><button class="mini" type="button" data-b="R" aria-label="' + esc(L('Sağa', 'Right')) + '">▶</button>' +
      '<button class="mini" type="button" data-b="T" aria-label="' + esc(L('Döndür', 'Rotate')) + '">⟳</button><button class="mini" type="button" data-b="D" aria-label="' + esc(L('Aşağı', 'Down')) + '">▼</button><button class="mini" type="button" data-b="X" aria-label="' + esc(L('Bırak', 'Drop')) + '">⤓</button></div>' +
      '<div class="trow gm-utility">' + pauseButton() + '</div><p class="dim gm-help">' + esc(L('Sol ve sağ ok yana kaydırır, yukarı ok döndürür, aşağı ok hızlandırır, Boşluk bırakır, P duraklatır. Dolu satırlar silinir; aynı anda ne kadar çok satır, o kadar çok puan.', 'Left and right move, up rotates, down speeds up, Space drops, P pauses. Full rows clear; more rows at once score more.')) + '</p>');
    var board = stage.querySelector('#bk-board'), nextEl = stage.querySelector('#bk-next');
    var draw = function () {
      var cells = s.grid.slice(), ghost = C.bkGhost(s);
      ghost.cells.forEach(function (c) { var y = ghost.y + c[1], x = ghost.x + c[0]; if (y >= 0 && !cells[y * W + x]) cells[y * W + x] = 'gh'; });
      s.cur.cells.forEach(function (c) { var y = s.cur.y + c[1], x = s.cur.x + c[0]; if (y >= 0) cells[y * W + x] = s.cur.kind + ' akt'; });
      board.innerHTML = cells.map(function (k) { return '<i' + (k ? ' class="p-' + k + '"' : '') + '></i>'; }).join('');
      var nc = C.BLOCKS[s.next], nh = '';
      for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) nh += '<i' + (nc.some(function (c) { return c[0] === x && c[1] === y; }) ? ' class="p-' + s.next + '"' : '') + '></i>';
      nextEl.innerHTML = nh;
      stage.querySelector('#bk-score').textContent = s.score; syncBest(stage, 'blok', '#bk-best', s.score);
      stage.querySelector('#bk-lines').textContent = s.lines;
      stage.querySelector('#bk-level').textContent = s.level;
    };
    var after = function () {
      if (s.cleared) { board.classList.remove('sil'); void board.offsetWidth; board.classList.add('sil'); }
      draw();
      if (s.over) { clearTimeout(timer); timer = 0; markPause(stage,false,false); endScreen(stage, 'blok', s.score, false, L('Bloklar tepeye ulaştı.', 'The blocks reached the top.')); }
    };
    var loop = function () { if (paused || s.over) return; C.bkStep(s); after(); if (!s.over) timer = setTimeout(loop, C.bkSpeed(s.level)); };
    var begin = function () { if (!started) { started = true; markPause(stage,false,true); stage.querySelector('#bk-msg').textContent = ''; timer = setTimeout(loop, C.bkSpeed(1)); } };
    var pause = function () {
      if (!started || s.over) return;
      paused = !paused; markPause(stage,paused,true); board.classList.toggle('durdu', paused);
      stage.querySelector('#bk-msg').textContent = paused ? L('Duraklatıldı.', 'Paused.') : '';
      if (!paused) timer = setTimeout(loop, C.bkSpeed(s.level)); else clearTimeout(timer);
    };
    var act = function (a) {
      if (s.over || paused) return;
      begin();
      if (a === 'L') C.bkTry(s, -1, 0); else if (a === 'R') C.bkTry(s, 1, 0); else if (a === 'T') C.bkTry(s, 0, 0, true);
      else if (a === 'D') { if (C.bkTry(s, 0, 1)) s.score += 1; else C.bkStep(s); }
      else if (a === 'X') C.bkDrop(s);
      after();
    };
    stage.querySelector('[data-round-pause]').addEventListener('click', pause);
    stage.querySelector('.bk-pad').addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (b) act(b.getAttribute('data-b')); });
    swipe(board, function (d) { act({ L: 'L', R: 'R', U: 'T', D: 'X' }[d]); });
    board.addEventListener('click', function () { act('T'); });
    draw();
    board.focus({ preventScroll: true });
    return {
      visibility:function(hidden) { if (hidden && started && !paused && !s.over) pause(); },
      stop: function () { clearTimeout(timer); timer = 0; s.over = true; },
      key: function (e) {
        if (inField(e)) return;
        if (e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); return; }
        var a = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'T', ArrowDown: 'D', ' ': 'X', a: 'L', d: 'R', w: 'T', s: 'D' }[e.key];
        if (a) { e.preventDefault(); act(a); }
      }
    };
  }

  /* ---------- Yılan ---------- */
  function yilan() {
    var W = 18, H = 14, s = C.snakeNew(W, H), want = null, timer = 0, started = false, paused = false;
    var stage = frame('yilan', hud([[t('g.score'), 'sn-score', 0], [t('g.level'), 'sn-level', 1], [t('games.best'), 'sn-best', best('yilan')]]) +
      '<div class="sn-board" id="sn-board" tabindex="0" role="img" aria-label="' + esc(t('g.yilan.name')) + '" style="--w:' + W + '"></div><p class="dim" id="sn-msg">' + esc(L('Başlamak için bir yön seç.', 'Pick a direction to start.')) + '</p>' +
      arrows('data-d','sn-pad') + '<div class="trow gm-utility">' + pauseButton() + '</div>' +
      '<p class="dim gm-help">' + esc(L('Ok tuşları, WASD, kaydırma ya da düğmeler. Beyaz yem 1, altın yem 3 puan. Her 5 puanda hız artar. Boşluk ya da P ile duraklat.', 'Arrow keys, WASD, swipe or the buttons. White food is 1 point, gold is 3. Speed rises every 5 points. Space or P pauses.')) + '</p>');
    var board = stage.querySelector('#sn-board');
    var draw = function () {
      var grid = new Array(W * H).fill('');
      if (s.food) grid[s.food.y * W + s.food.x] = 'f';
      if (s.bonus) grid[s.bonus.y * W + s.bonus.x] = 'b';
      s.snake.forEach(function (p, i) { if (p.y >= 0 && p.y < H && p.x >= 0 && p.x < W) grid[p.y * W + p.x] = i === 0 ? 'h' : 'o'; });
      board.innerHTML = grid.map(function (c) { return '<i' + (c ? ' class="' + c + '"' : '') + '></i>'; }).join('');
      stage.querySelector('#sn-score').textContent = s.score; syncBest(stage, 'yilan', '#sn-best', s.score);
      stage.querySelector('#sn-level').textContent = C.snakeLevel(s.score);
    };
    var tick = function () {
      s = C.snakeStep(s, want); want = null; draw();
      if (s.over) { clearInterval(timer); timer = 0; markPause(stage,false,false); endScreen(stage, 'yilan', s.score, !s.food, !s.food ? L('Tüm tahtayı doldurdun!', 'You filled the whole board!') : L('Yılan çarptı!', 'The snake crashed!')); return; }
      var speed = Math.max(75, 150 - s.score * 3);
      if (speed !== tick.speed) { tick.speed = speed; clearInterval(timer); timer = setInterval(tick, speed); }
    };
    var pause = function () {
      if (!started || s.over) return;
      paused = !paused; markPause(stage,paused,true); board.classList.toggle('durdu', paused);
      stage.querySelector('#sn-msg').textContent = paused ? L('Duraklatıldı.', 'Paused.') : '';
      if (paused) { clearInterval(timer); timer = 0; } else timer = setInterval(tick, tick.speed);
    };
    var go = function (d) {
      if (s.over || paused || want) return;
      if (({U:'D',D:'U',L:'R',R:'L'})[s.dir] === d) return;
      want = d;
      if (!started) { started = true; markPause(stage,false,true); stage.querySelector('#sn-msg').textContent = ''; tick.speed = 150; timer = setInterval(tick, 150); }
    };
    stage.querySelector('[data-round-pause]').addEventListener('click', pause);
    stage.addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) go(b.getAttribute('data-d')); });
    swipe(board, go);
    draw();
    board.focus({ preventScroll: true });
    return {
      visibility:function(hidden) { if (hidden && started && !paused && !s.over) pause(); },
      stop: function () { clearInterval(timer); timer = 0; },
      key: function (e) { if (inField(e)) return; if (e.key === ' ' || e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); return; } var d = ARROWS[e.key]; if (d) { e.preventDefault(); go(d); } }
    };
  }

  /* ---------- XOX ---------- */
  function xox(level) {
    if (!level) return levels('xox', [{ k: 'easy', info: L('Bilgisayar arada hata yapar.', 'The computer slips up now and then.') }, { k: 'hard', info: L('Bilgisayar hiç hata yapmaz. Berabere bile başarı.', 'The computer never slips. A draw is a win.') }], xox);
    var hard = level === 'hard', b = new Array(9).fill(''), you = 0, cpu = 0, draws = 0, youStart = true, busy = false, over = false, cpuTimer = 0;
    var stage = frame('xox', hud([[L('Sen (X)', 'You (X)'), 'xo-you', 0], [L('Bilgisayar (O)', 'Computer (O)'), 'xo-cpu', 0], [L('Berabere', 'Draws'), 'xo-draw', 0]]) +
      '<div class="xo-board" id="xo-board" role="grid"></div><p class="xo-msg" id="xo-msg" aria-live="polite"></p>' +
      '<p class="dim gm-help">' + esc(L('Üç işaretini yan yana, alt alta ya da çapraz diz. Turlarda ilk hamle sırayla değişir. Klavyede 1 ile 9 arası tuşlar kareleri seçer.', 'Line up three marks across, down or diagonally. The first move alternates between rounds. Keys 1 to 9 pick squares.')) + '</p>', level);
    var boardEl = stage.querySelector('#xo-board'), msg = stage.querySelector('#xo-msg');
    var draw = function (line) {
      var keep = boardEl.contains(document.activeElement), index = keep ? Number(document.activeElement.dataset.i) : -1;
      boardEl.innerHTML = b.map(function (v, i) {
        return '<button type="button" class="xo-c' + (v ? ' ' + v.toLowerCase() : '') + (line && line.indexOf(i) >= 0 ? ' kazandi' : '') + '" data-i="' + i + '"' + (v || over ? ' disabled' : '') + ' aria-label="' + (i + 1) + (v ? ': ' + v : '') + '">' + (v ? '<span>' + v + '</span>' : '') + '</button>';
      }).join('');
      if (keep && !over) {
        var buttons = Array.from(boardEl.querySelectorAll('button:not(:disabled)'));
        var next = buttons.find(function (b) { return +b.dataset.i >= index; }) || buttons[0];
        if (next) next.focus({preventScroll:true});
      }
    };
    var end = function () {
      var w = C.xoWinner(b); if (!w) return false;
      over = true;
      if (w.who === 'X') { you++; msg.textContent = L('Kazandın!', 'You win!'); if (hard) best('xox', Math.max(best('xox'), you)); }
      else if (w.who === 'O') { cpu++; msg.textContent = L('Bilgisayar kazandı.', 'The computer wins.'); }
      else { draws++; msg.textContent = L('Berabere.', 'Draw.'); }
      stage.querySelector('#xo-you').textContent = you; stage.querySelector('#xo-cpu').textContent = cpu; stage.querySelector('#xo-draw').textContent = draws;
      var message = msg.textContent;
      msg.textContent = '';
      draw(w.line);
      endScreen(stage, 'xox', you, w.who === 'X', message, {
        record:false, draw:w.who !== 'X' && w.who !== 'O',
        stats:[[L('Sen', 'You'),you],[L('Bilgisayar','Computer'),cpu],[L('Berabere','Draws'),draws]],
        retry:round, action:L('Yeni tur','New round')
      });
      return true;
    };
    var cpuMove = function () {
      busy = true; boardEl.setAttribute('aria-busy','true'); msg.textContent = L('Bilgisayar düşünüyor…', 'The computer is thinking…');
      cpuTimer = setTimeout(function () { if (!stage.isConnected || over) return; b[C.xoMove(b, 'O', hard)] = 'O'; busy = false; boardEl.setAttribute('aria-busy','false'); msg.textContent = L('Sıra sende.', 'Your turn.'); draw(); end(); }, 380);
    };
    var play = function (i) { if (busy || over || b[i]) return; b[i] = 'X'; draw(); if (!end()) cpuMove(); };
    var round = function () {
      clearTimeout(cpuTimer); b = new Array(9).fill(''); over = false; busy = false; draw();
      if (youStart) msg.textContent = L('Sıra sende.', 'Your turn.'); else cpuMove();
      youStart = !youStart;
    };
    boardEl.addEventListener('click', function (e) { var c = e.target.closest('[data-i]'); if (c) play(+c.getAttribute('data-i')); });
    round();
    return { stop: function () { over = true; clearTimeout(cpuTimer); }, key: function (e) { if (!inField(e) && /^[1-9]$/.test(e.key)) { e.preventDefault(); play(+e.key - 1); } } };
  }

  /* ---------- Hafıza Kartları ---------- */
  function hafiza(level) {
    if (!level) return levels('hafiza', [{ k: 'easy', info: L('6 çift, 12 kart', '6 pairs, 12 cards') }, { k: 'normal', info: L('8 çift, 16 kart', '8 pairs, 16 cards') }, { k: 'hard', info: L('10 çift, 20 kart', '10 pairs, 20 cards') }], hafiza);
    var pairs = { easy: 6, normal: 8, hard: 10 }[level], deck = C.mmDeck(pairs), open = [], moves = 0, secs = 0, found = 0, turnTimer = 0, lock = false;
    var stage = frame('hafiza', hud([[L('Hamle', 'Moves'), 'mm-moves', 0], [L('Süre', 'Time'), 'mm-time', '0:00'], [L('Çift', 'Pairs'), 'mm-found', '0/' + pairs]]) +
      '<div class="mm-grid c' + pairs + '" id="mm-grid">' + deck.map(function (c, i) {
        return '<button class="mm-card" type="button" data-i="' + i + '" aria-label="' + esc(L('Kart', 'Card')) + ' ' + (i + 1) + '"><span class="mm-in"><span class="mm-back" aria-hidden="true"></span><span class="mm-face">' + c.face + '</span></span></button>';
      }).join('') + '</div><p class="dim gm-help">' + esc(L('İki kart aç. Aynı resimler açık kalır. Az hamle ve kısa süre daha çok puan getirir.', 'Flip two cards. Matching pictures stay open. Fewer moves and less time score more.')) + '</p>', level);
    var grid = stage.querySelector('#mm-grid'), elapsed = roundClock(stage.querySelector('#mm-time'));
    grid.addEventListener('click', function (e) {
      var el = e.target.closest('[data-i]'); if (!el || lock) return;
      var c = deck[+el.getAttribute('data-i')]; if (c.open || c.done) return;
      elapsed.start();
      c.open = true; el.classList.add('acik'); el.setAttribute('aria-label', c.face); open.push({ c: c, el: el });
      if (open.length < 2) return;
      moves++; stage.querySelector('#mm-moves').textContent = moves;
      var a = open[0], b2 = open[1]; open = [];
      if (a.c.face === b2.c.face) {
        a.c.done = b2.c.done = true; a.el.classList.add('tamam'); b2.el.classList.add('tamam'); a.el.disabled = b2.el.disabled = true;
        found++; stage.querySelector('#mm-found').textContent = found + '/' + pairs;
        if (found === pairs) { secs = elapsed.stop(); endScreen(stage, 'hafiza', C.mmScore(pairs, moves, secs), true, L('Hepsini buldun!', 'All pairs found!')); }
      } else {
        lock = true;
        turnTimer = setTimeout(function () {
          a.c.open = b2.c.open = false;
          [a.el, b2.el].forEach(function(el) { el.classList.remove('acik'); el.setAttribute('aria-label', L('Kart', 'Card') + ' ' + (+el.dataset.i + 1)); });
          lock = false;
        }, 700);
      }
    });
    return { stop: function () { elapsed.stop(); clearTimeout(turnTimer); }, visibility:elapsed.visibility };
  }

  /* ---------- Oltalama Kartları: bilgi kartları, test değil ---------- */
  var CATS = { mail: ['E-posta', 'Email'], sms: ['SMS', 'Text'], social: ['Sosyal medya', 'Social media'], phone: ['Telefon', 'Phone call'], web: ['Web sitesi', 'Website'] };
  var CARDS = [
    { c: 'mail', t: ['Benzer alan adı', 'Look-alike domain'], ex: ['Kimden: guvenlik@kuzeybank-destek.com', 'From: security@northbank-support.com'],
      why: ['Kurumlar kendi alan adlarından yazar. Markanın adı adreste geçse bile asıl sahibi @ işaretinden sonraki son kısımdır.', 'Companies write from their own domain. Even if the brand name appears, the real owner is the last part after the @ sign.'],
      chk: ['Adresi tam oku ve kurumun sitesinde yazan adresle karşılaştır. Emin değilsen kurumu bildiğin yoldan ara.', 'Read the whole address and compare it with the one on the company\'s site. If unsure, contact them the way you already know.'] },
    { c: 'mail', t: ['Acele ve korku', 'Urgency and fear'], ex: ['Konu: Hesabınız 24 saat içinde kapatılacak!', 'Subject: Your account will be closed within 24 hours!'],
      why: ['Saldırgan düşünmeden tıklamanı ister. Süre baskısı ve tehdit en sık kullanılan iki yöntemdir.', 'Attackers want you to click without thinking. Time pressure and threats are the two most common tricks.'],
      chk: ['Bir dakika dur. Bağlantıya tıklamadan uygulamayı ya da siteyi kendin açıp hesabına oradan bak.', 'Pause for a minute. Without the link, open the app or site yourself and check your account there.'] },
    { c: 'mail', t: ['Beklenmeyen ek', 'Unexpected attachment'], ex: ['Ek: Fatura_Aralik.pdf.exe', 'Attachment: Invoice_December.pdf.exe'],
      why: ['Dosya adının sonundaki uzantı gerçek türünü gösterir. Belge gibi görünen bir program bilgisayarına zararlı yazılım kurabilir.', 'The last extension shows the real file type. A program dressed up as a document can install malware.'],
      chk: ['Beklemediğin eki açma. Gönderene başka bir yoldan sor ve dosya uzantısının tamamına bak.', 'Don\'t open attachments you didn\'t expect. Ask the sender another way and read the full extension.'] },
    { c: 'mail', t: ['Yönetici taklidi', 'Fake boss'], ex: ['Toplantıdayım, hemen 5 hediye kartı al, kodlarını bana yaz.', 'I\'m in a meeting, buy 5 gift cards now and send me the codes.'],
      why: ['Tanıdık birinin adını kullanıp gizlilik ve acele ister. Hediye kartı kodları geri alınamaz.', 'It borrows a familiar name and asks for secrecy and speed. Gift card codes can\'t be taken back.'],
      chk: ['Kişiyi bildiğin numarasından ara ya da yüz yüze sor. Para veya kod isteyen her mesajı ikinci bir yoldan doğrula.', 'Call the person on a number you know or ask face to face. Confirm any money or code request another way.'] },
    { c: 'sms', t: ['Kargo ücreti tuzağı', 'Parcel fee trap'], ex: ['Kargonuz adres eksikliği nedeniyle bekliyor. 4,90 TL ödeyin: kargo-teslim.top/odeme', 'Your parcel is on hold for a missing address. Pay 0.99: parcel-deliver.top/pay'],
      why: ['Küçük bir ücretle kart bilgini almaya çalışır. Garip uzantılı alan adları ve beklemediğin bir gönderi iki büyük işarettir.', 'A tiny fee is bait to get your card details. Odd domains and a parcel you weren\'t expecting are two big signs.'],
      chk: ['Takip numarasını kargo firmasının resmi uygulamasında ya da sitesinde kendin sorgula.', 'Look up the tracking number yourself in the carrier\'s official app or site.'] },
    { c: 'sms', t: ['Kod isteyen mesaj', 'Someone asks for your code'], ex: ['Yanlışlıkla sana bir kod gitti, bana söyler misin?', 'I sent a code to your number by mistake, can you tell me it?'],
      why: ['Gelen doğrulama kodu hesabının anahtarıdır. Kodu söylediğin kişi hesabına girebilir.', 'A verification code is the key to your account. Whoever gets it can sign in as you.'],
      chk: ['Kodu kimseye söyleme, kurum çalışanı olduğunu söyleyene bile. Mesajda kodun ne için olduğunu oku.', 'Never share a code, even with someone who says they work there. Read what the code is for.'] },
    { c: 'sms', t: ['Kısaltılmış bağlantı', 'Shortened link'], ex: ['Puanların yanacak! Hemen kullan: kisa.link/x7Qa', 'Your points expire today! Use them: shrt.link/x7Qa'],
      why: ['Kısa bağlantı gerçek adresi gizler. Tıklayana kadar nereye gittiğini göremezsin.', 'A short link hides the real address. You can\'t see where it goes until you tap it.'],
      chk: ['Tıklamak yerine uygulamayı kendin aç. Kampanya gerçekse orada da görünür.', 'Open the app yourself instead. If the offer is real, it\'s there too.'] },
    { c: 'social', t: ['Sahte çekiliş', 'Fake giveaway'], ex: ['Tebrikler, telefonu kazandın! Kargo için kart bilgini mesajla gönder.', 'Congrats, you won the phone! Send your card details for shipping.'],
      why: ['Katılmadığın bir çekilişi kazanamazsın. Ödül için para ya da kart bilgisi istenmez.', 'You can\'t win a draw you never entered. Real prizes don\'t ask for money or card details.'],
      chk: ['Hesabın mavi tik, takipçi ve yaşına bak. Markanın resmi sayfasında çekilişi ara.', 'Check the account\'s badge, followers and age. Look for the giveaway on the brand\'s official page.'] },
    { c: 'social', t: ['Ele geçirilmiş arkadaş hesabı', 'Hijacked friend account'], ex: ['Acil bir durum var, 2.000 TL gönderebilir misin? Yarın geri veririm.', 'Something urgent came up, could you send me 100? I\'ll pay you back tomorrow.'],
      why: ['Saldırgan tanıdığının hesabını kullanır, sen de güvenip hızlı davranırsın.', 'The attacker writes from your friend\'s account, so you trust it and act fast.'],
      chk: ['Arkadaşını telefonla ara. Sadece ikinizin bildiği bir şeyi sor.', 'Call your friend. Ask something only the two of you know.'] },
    { c: 'phone', t: ['Sahte yetkili araması', 'Fake official on the phone'], ex: ['Adınız bir soruşturmaya karıştı. Paranızı güvenli hesaba aktarmanız gerekiyor.', 'Your name came up in an investigation. You must move your money to a safe account.'],
      why: ['Gerçek kurumlar telefonda para aktarmanı ya da kimseye söylememeni istemez.', 'Real authorities never ask you to move money by phone or to keep it secret.'],
      chk: ['Telefonu kapat. Kurumu kendi bildiğin resmi numarasından sen ara.', 'Hang up. Call the institution yourself on its official number.'] },
    { c: 'phone', t: ['Banka güvenlik araması', 'Bank security call'], ex: ['Kartınızdan şüpheli işlem var. Telefonunuza gelen kodu okur musunuz?', 'There\'s a suspicious charge on your card. Can you read me the code we just sent?'],
      why: ['Banka seni arasa bile kod, şifre ya da kart numarası sormaz. Ekranda görünen numara da taklit edilebilir.', 'Even when a bank calls, it never asks for codes, passwords or card numbers. The caller ID can be faked.'],
      chk: ['Kapat ve kartının arkasındaki numarayı sen ara.', 'Hang up and call the number on the back of your card.'] },
    { c: 'web', t: ['Kilit simgesi yetmez', 'The padlock isn\'t enough'], ex: ['https://kuzeybank-giris.online', 'https://northbank-login.online'],
      why: ['Kilit ve https yalnızca bağlantının şifreli olduğunu gösterir, sitenin gerçek olduğunu değil. Sahte siteler de kilit alabilir.', 'The padlock and https only mean the connection is encrypted, not that the site is real. Fake sites get padlocks too.'],
      chk: ['Adres çubuğundaki alan adını oku. Önemli sitelere yer imi ya da kendi yazdığın adresle gir.', 'Read the domain in the address bar. Reach important sites from a bookmark or by typing the address.'] },
    { c: 'web', t: ['Sahte giriş sayfası', 'Fake sign-in page'], ex: ['Oturum süreniz doldu. Devam etmek için şifrenizi yeniden girin.', 'Your session expired. Enter your password again to continue.'],
      why: ['Bir bağlantıdan açılan giriş sayfası birebir kopya olabilir. Girdiğin şifre doğrudan saldırgana gider.', 'A sign-in page opened from a link can be a perfect copy. The password you type goes straight to the attacker.'],
      chk: ['Şifre yöneticisi kullan: yanlış alan adında şifreyi kendiliğinden doldurmaz. İki adımlı doğrulamayı aç.', 'Use a password manager: it won\'t fill your password on the wrong domain. Turn on two-step verification.'] },
    { c: 'web', t: ['Karekod tuzağı', 'QR code trap'], ex: ['Park ücretini ödemek için karekodu okutun.', 'Scan the QR code to pay for parking.'],
      why: ['Gerçek karekodun üstüne sahte bir etiket yapıştırılabilir. Okuttuğunda sahte bir ödeme sayfası açılır.', 'A fake sticker can be placed over the real code. Scanning it opens a fake payment page.'],
      chk: ['Okuttuktan sonra açılan adresi kontrol et. Etiket üst üste yapıştırılmış gibi duruyorsa kullanma.', 'Check the address that opens after scanning. Skip codes that look stuck on top of another.'] }
  ];
  function oltalama() {
    var learned = Object.create(null), filter = 'all', idx = 0, flipped = false;
    var saved = progressRead('oltalama_set', [], raw => raw.split(',').filter(k => /^\d+$/.test(k)).map(Number));
    if (Array.isArray(saved)) saved.forEach(k => { if (Number.isInteger(k) && k >= 0 && k < CARDS.length) learned[k] = true; });
    var save = function () { var ks = Object.keys(learned).map(Number); progressWrite('oltalama_set', ks, a => a.join(',')); best('oltalama', ks.length); };
    var lang = isEn() ? 1 : 0;
    var stage = frame('oltalama', '<div class="ol-filt" id="ol-filt" role="group" aria-label="' + esc(L('Kategori', 'Category')) + '"><button type="button" class="gm-chip on" data-f="all" aria-pressed="true">' + esc(L('Tümü', 'All')) + '</button>' +
      Object.keys(CATS).map(function (k) { return '<button type="button" class="gm-chip" data-f="' + k + '" aria-pressed="false">' + esc(CATS[k][lang]) + '</button>'; }).join('') + '</div>' +
      '<div class="ol-prog"><span id="ol-count"></span><span class="ol-bar"><i id="ol-bar"></i></span></div>' +
      '<div class="ol-stage" id="ol-stage"></div>' +
      '<div class="trow ol-nav"><button class="mini" type="button" id="ol-prev" aria-label="' + esc(L('Önceki kart', 'Previous card')) + '">◀</button><span class="dim" id="ol-pos"></span><button class="mini" type="button" id="ol-next" aria-label="' + esc(L('Sonraki kart', 'Next card')) + '">▶</button></div>' +
      '<p class="dim gm-help">' + esc(L('Her kart bir oltalama işaretini anlatır. Karta dokun, arkasında neden şüpheli olduğunu ve nasıl kontrol edeceğini oku. Öğrendiğin kartları işaretle.', 'Each card explains one phishing sign. Tap the card to read why it\'s suspicious and how to check. Mark the ones you\'ve learned.')) + '</p>');
    var list = function () { return CARDS.filter(function (c) { return filter === 'all' || c.c === filter; }); };
    var keyOf = function (c) { return CARDS.indexOf(c); };
    var draw = function () {
      var L2 = list(); if (idx >= L2.length) idx = 0;
      var c = L2[idx], k = keyOf(c), n = Object.keys(learned).length;
      stage.querySelector('#ol-count').textContent = L('Öğrenilen: ', 'Learned: ') + n + '/' + CARDS.length;
      stage.querySelector('#ol-bar').style.width = Math.round(n / CARDS.length * 100) + '%';
      stage.querySelector('#ol-pos').textContent = (idx + 1) + ' / ' + L2.length;
      stage.querySelector('#ol-stage').innerHTML =
        '<button type="button" class="ol-card ' + c.c + (flipped ? ' cevrik' : '') + (learned[k] ? ' ogrenildi' : '') + '" id="ol-card" aria-pressed="' + flipped + '">' +
        '<span class="ol-in"><span class="ol-front"><span class="ol-cat">' + esc(CATS[c.c][lang]) + '</span><b class="ol-t">' + esc(c.t[lang]) + '</b>' +
        '<span class="ol-ex">' + esc(c.ex[lang]) + '</span><span class="ol-tap">' + esc(L('Nasıl anlarım? Dokun', 'How do I spot it? Tap')) + ' ↻</span></span>' +
        '<span class="ol-back"><span class="ol-cat">' + esc(c.t[lang]) + '</span><span class="ol-h">' + esc(L('Neden şüpheli?', 'Why is it suspicious?')) + '</span><span>' + esc(c.why[lang]) + '</span>' +
        '<span class="ol-h">' + esc(L('Nasıl kontrol edersin?', 'How do you check?')) + '</span><span>' + esc(c.chk[lang]) + '</span></span></span></button>' +
        '<div class="trow"><button class="tbtn' + (learned[k] ? ' ghost' : '') + '" type="button" id="ol-learn">' + esc(learned[k] ? L('Öğrendim ✓', 'Learned ✓') : L('Öğrendim', 'Got it')) + '</button></div>';
    };
    var move = function (d) { var n = list().length; idx = (idx + d + n) % n; flipped = false; draw(); };
    stage.addEventListener('click', function (e) {
      var f = e.target.closest('[data-f]');
      if (f) { filter = f.getAttribute('data-f'); idx = 0; flipped = false; stage.querySelectorAll('[data-f]').forEach(function (b) { b.classList.toggle('on', b === f); b.setAttribute('aria-pressed', String(b === f)); }); draw(); return; }
      if (e.target.closest('#ol-card')) { flipped = !flipped; var cd = stage.querySelector('#ol-card'); cd.classList.toggle('cevrik', flipped); cd.setAttribute('aria-pressed', String(flipped)); return; }
      if (e.target.closest('#ol-learn')) {
        var k = keyOf(list()[idx]);
        if (learned[k]) delete learned[k]; else learned[k] = true;
        save();
        if (learned[k] && Object.keys(learned).length < CARDS.length) { move(1); return; }
        draw();
        if (Object.keys(learned).length === CARDS.length) {
          endScreen(stage, 'oltalama', CARDS.length, true, L('Bütün kartları tamamladın.', 'You completed every card.'), {
            record:false, retry:false, stats:[[L('Öğrenilen','Learned'),CARDS.length + '/' + CARDS.length]]
          });
        }
        return;
      }
      if (e.target.closest('#ol-prev')) move(-1);
      else if (e.target.closest('#ol-next')) move(1);
    });
    swipe(stage.querySelector('#ol-stage'), function (d) { if (d === 'L') move(1); else if (d === 'R') move(-1); });
    draw();
    return {
      key: function (e) {
        if (inField(e)) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      }
    };
  }

  /* ---------- Şifre Atölyesi: oluştur ve ölç ---------- */
  function duration(sec) {
    var en = isEn();
    if (sec < 1) return en ? 'instantly' : 'anında';
    var U = [[31536000 * 100, en ? 'centuries' : 'yüzyıl'], [31536000, en ? 'years' : 'yıl'], [2592000, en ? 'months' : 'ay'], [86400, en ? 'days' : 'gün'], [3600, en ? 'hours' : 'saat'], [60, en ? 'minutes' : 'dakika'], [1, en ? 'seconds' : 'saniye']];
    if (sec > 31536000 * 1e9) return en ? 'longer than the age of the universe' : 'evrenin yaşından uzun';
    for (var i = 0; i < U.length; i++) {
      if (sec >= U[i][0]) {
        var v = sec / U[i][0];
        if (i === 0 && v >= 1000) { var y = sec / 31536000; return (y >= 1e6 ? (y >= 1e9 ? Math.round(y / 1e9) + (en ? ' billion' : ' milyar') : Math.round(y / 1e6) + (en ? ' million' : ' milyon')) : Math.round(y / 1e3) + (en ? ' thousand' : ' bin')) + (en ? ' years' : ' yıl'); }
        if (i === 0) return Math.round(v) + (en ? ' centuries' : ' yüzyıl');
        return Math.round(v) + ' ' + U[i][1];
      }
    }
    return '';
  }
  var LVL = [['Çok zayıf', 'Very weak'], ['Zayıf', 'Weak'], ['Orta', 'Fair'], ['Güçlü', 'Strong'], ['Çok güçlü', 'Very strong']];
  var WARN = {
    common: ['Çok kullanılan bir şifre ya da parçası var.', 'It contains a very common password.'],
    name: ['Bir isim içeriyor, kolay tahmin edilir.', 'It contains a name, which is easy to guess.'],
    word: ['Sözlükte bulunan kelimeler var; kelime sayısını artır.', 'It uses dictionary words; add more words.'],
    repeat: ['Aynı karakter üst üste tekrarlanıyor.', 'The same character repeats in a row.'],
    sequence: ['abcd ya da 1234 gibi sıralı karakterler var.', 'It has runs like abcd or 1234.'],
    keyboard: ['qwerty gibi klavye dizisi var.', 'It has a keyboard pattern like qwerty.'],
    year: ['Bir yıl içeriyor; doğum yılı gibi bilgiler ilk denenenlerdendir.', 'It contains a year; birth years are among the first guesses.'],
    short: ['Kısa. En az 12, tercihen 16 karakter kullan.', 'It\'s short. Use at least 12, ideally 16 characters.'],
    variety: ['Büyük harf, rakam ya da sembol ekleyerek çeşitlendir.', 'Mix in capitals, digits or symbols.']
  };
  function meter(a) {
    var lang = isEn() ? 1 : 0;
    if (!a.len) return '<p class="dim">' + esc(L('Bir şifre yaz, gücünü burada gör.', 'Type a password to see its strength here.')) + '</p>';
    var rows = [[L('İnternetten giriş denemesi (saniyede 10)', 'Online guessing (10 per second)'), C.RATES.online],
      [L('Yavaş saklanmış parola (saniyede 10 bin)', 'Slow-hashed password (10 thousand per second)'), C.RATES.slow],
      [L('Hızlı saklanmış, güçlü donanımla (saniyede 10 milyar)', 'Fast hash on strong hardware (10 billion per second)'), C.RATES.fast]];
    return '<div class="pw-meter l' + a.level + '"><div class="pw-bars">' + [0, 1, 2, 3, 4].map(function (i) { return '<i' + (i <= a.level ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
      '<p class="pw-level">' + esc(LVL[a.level][lang]) + ' <span class="dim">· ' + Math.round(a.bits) + ' bit · ' + a.len + ' ' + esc(L('karakter', 'characters')) + '</span></p>' +
      '<p class="pw-h">' + esc(L('Tahmini kırılma süresi', 'Estimated time to crack')) + '</p><ul class="pw-times">' + rows.map(function (r) {
        return '<li><span>' + esc(r[0]) + '</span><b>' + esc(duration(C.pwCrackSeconds(a.bits, r[1]))) + '</b></li>';
      }).join('') + '</ul>' +
      (a.warn.length ? '<ul class="pw-warn">' + a.warn.map(function (w) { return '<li>' + esc(WARN[w][lang]) + '</li>'; }).join('') + '</ul>' : '<p class="ok">' + esc(L('Bilinen bir kalıp bulamadım.', 'I found no known pattern.')) + '</p>') + '</div>';
  }
  function sifre() {
    var o = { length: 16, lower: true, upper: true, digit: true, symbol: true, noLookalike: false, mode: 'chars', words: 6, sep: '-', num: true };
    var chk = function (k, lbl) { return '<label class="pw-opt"><input type="checkbox" data-o="' + k + '"' + (o[k] ? ' checked' : '') + '> ' + esc(lbl) + '</label>'; };
    var stage = frame('sifre', '<div class="pw-tabs" role="tablist"><button type="button" role="tab" class="gm-chip on" data-tab="gen" aria-selected="true">' + esc(L('Şifre oluştur', 'Generate')) + '</button>' +
      '<button type="button" role="tab" class="gm-chip" data-tab="test" aria-selected="false">' + esc(L('Şifremi ölç', 'Check a password')) + '</button></div>' +
      '<section class="pw-pane" id="pw-gen">' +
      '<div class="pw-out"><input class="tin" id="pw-out" readonly spellcheck="false" autocomplete="off" aria-label="' + esc(L('Oluşturulan şifre', 'Generated password')) + '">' +
      '<button class="tbtn" type="button" id="pw-copy">' + esc(L('Kopyala', 'Copy')) + '</button><button class="tbtn ghost" type="button" id="pw-again" aria-label="' + esc(L('Yeni şifre', 'New password')) + '">↻</button></div>' +
      '<div class="pw-modes" role="radiogroup"><label class="pw-opt"><input type="radio" name="pw-mode" value="chars" checked> ' + esc(L('Karışık karakter', 'Random characters')) + '</label>' +
      '<label class="pw-opt"><input type="radio" name="pw-mode" value="words"> ' + esc(L('Kelime dizisi (akılda kalır)', 'Word phrase (easy to remember)')) + '</label></div>' +
      '<div id="pw-chars"><label class="pw-range">' + esc(L('Uzunluk', 'Length')) + ' <b id="pw-len">16</b><input type="range" min="8" max="64" value="16" id="pw-lenr"></label>' +
      '<div class="pw-opts">' + chk('lower', L('Küçük harf', 'Lowercase')) + chk('upper', L('Büyük harf', 'Uppercase')) + chk('digit', L('Rakam', 'Digits')) + chk('symbol', L('Sembol', 'Symbols')) + chk('noLookalike', L('Karışan karakterleri çıkar (O 0 l 1)', 'Skip look-alikes (O 0 l 1)')) + '</div></div>' +
      '<div id="pw-words" hidden><label class="pw-range">' + esc(L('Kelime sayısı', 'Words')) + ' <b id="pw-wn">6</b><input type="range" min="4" max="10" value="6" id="pw-wr"></label>' +
      '<div class="pw-opts"><label class="pw-opt">' + esc(L('Ayraç', 'Separator')) + ' <select id="pw-sep"><option value="-">-</option><option value=".">.</option><option value="_">_</option><option value=" ">' + esc(L('boşluk', 'space')) + '</option></select></label>' + chk('num', L('Sonuna sayı ekle', 'Add a number')) + '</div></div>' +
      '<div id="pw-genmeter"></div><p class="dim pw-note">' + esc(L('Şifre bu cihazda, tarayıcının güvenli rastgele sayı üreticisiyle oluşturulur. Hiçbir yere gönderilmez ve kaydedilmez.', 'Passwords are made on this device with the browser\'s secure random generator. Nothing is sent or stored.')) + '</p></section>' +
      '<section class="pw-pane" id="pw-test" hidden><div class="pw-out"><input class="tin" id="pw-check-input" type="password" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="' + esc(L('Bir şifre yaz', 'Type a password')) + '" aria-label="' + esc(L('Ölçülecek şifre', 'Password to check')) + '">' +
      '<button class="tbtn ghost" type="button" id="pw-eye" aria-pressed="false">' + esc(L('Göster', 'Show')) + '</button></div><div id="pw-testmeter"></div>' +
      '<p class="dim pw-note">' + esc(L('Yazdığın şifre bu cihazdan çıkmaz, hiçbir yere gönderilmez. Yine de gerçek şifren yerine ona benzer bir örnek denemeni öneririm. Süreler kaba bir tahmindir.', 'What you type never leaves this device. Still, try something similar instead of your real password. Times are rough estimates.')) + '</p></section>');
    var out = stage.querySelector('#pw-out'), inp = stage.querySelector('#pw-check-input');
    var gen = function () {
      out.value = o.mode === 'words' ? C.pwPassphrase(o.words, o.sep, o.num) : C.pwGenerate(o);
      stage.querySelector('#pw-genmeter').innerHTML = meter(C.pwAnalyze(out.value));
      stage.querySelector('#pw-copy').textContent = L('Kopyala', 'Copy');
    };
    stage.addEventListener('input', function (e) {
      var el = e.target;
      if (el.id === 'pw-lenr') { o.length = +el.value; stage.querySelector('#pw-len').textContent = el.value; gen(); }
      else if (el.id === 'pw-wr') { o.words = +el.value; stage.querySelector('#pw-wn').textContent = el.value; gen(); }
      else if (el.id === 'pw-check-input') stage.querySelector('#pw-testmeter').innerHTML = meter(C.pwAnalyze(el.value));
    });
    stage.addEventListener('change', function (e) {
      var el = e.target;
      if (el.hasAttribute('data-o')) {
        o[el.getAttribute('data-o')] = el.checked;
        if (!o.lower && !o.upper && !o.digit && !o.symbol) { o.lower = true; stage.querySelector('[data-o="lower"]').checked = true; }
        gen();
      } else if (el.name === 'pw-mode') { o.mode = el.value; stage.querySelector('#pw-chars').hidden = o.mode !== 'chars'; stage.querySelector('#pw-words').hidden = o.mode !== 'words'; gen(); }
      else if (el.id === 'pw-sep') { o.sep = el.value; gen(); }
    });
    stage.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-tab]');
      if (tab) {
        var k = tab.getAttribute('data-tab');
        stage.querySelectorAll('[data-tab]').forEach(function (b) { b.classList.toggle('on', b === tab); b.setAttribute('aria-selected', String(b === tab)); });
        stage.querySelector('#pw-gen').hidden = k !== 'gen'; stage.querySelector('#pw-test').hidden = k !== 'test';
        if (k === 'test') inp.focus({ preventScroll: true });
        return;
      }
      if (e.target.closest('#pw-again')) gen();
      else if (e.target.closest('#pw-copy')) {
        var b = stage.querySelector('#pw-copy'), ok = function () { b.textContent = L('Kopyalandı ✓', 'Copied ✓'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(ok, function () { out.select(); });
        else { out.select(); try { document.execCommand('copy'); ok(); } catch (er) {} }
      } else if (e.target.closest('#pw-eye')) {
        var eye = stage.querySelector('#pw-eye'), show = inp.type === 'password';
        inp.type = show ? 'text' : 'password'; eye.textContent = show ? L('Gizle', 'Hide') : L('Göster', 'Show'); eye.setAttribute('aria-pressed', String(show));
      }
    });
    gen();
    stage.querySelector('#pw-testmeter').innerHTML = meter(C.pwAnalyze(''));
    return { stop: function () { if (inp) inp.value = ''; if (out) out.value = ''; } };
  }

  var GAMES = { g2048: g2048, mines: mines, sudoku: sudoku, kelime: kelime, blok: blok, yilan: yilan, xox: xox, hafiza: hafiza, oltalama: oltalama, sifre: sifre };
  function start(id, level, opts) {
    if (!root || !supports(id)) return false;
    var nextId = id;
    var entering = nextId !== activeId && !opts?.quiet;
    stop();
    activeId = nextId;
    activeLevel = level || undefined;
    activeScope = progressScope();
    active = GAMES[activeId](activeLevel);
    if (entering) showGreeting();
    return true;
  }
  function refreshScope() {
    if (!root) return;
    if (activeId && activeScope !== progressScope()) start(activeId, activeLevel, {quiet:true});
    else if (!activeId && !root.closest('[hidden]')) menu();
  }
  document.addEventListener('gk:account-state', refreshScope);
  document.addEventListener('gk:device-session', () => queueMicrotask(refreshScope));

  document.addEventListener('click', function (e) {
    if (!root || !root.contains(e.target)) return;
    if (e.target.closest('[data-result]')) { if (result && !result.open) result.showModal(); return; }
    var g = e.target.closest('[data-game]');
    if (g && !root.closest('[hidden],[inert]')) { start(g.getAttribute('data-game')); return; }
    if (e.target.closest('[data-menu]')) { if (api && api.onMenu) { stop(); api.onMenu(); } else menu(); }
  });

  return { mount: mount, menu: menu, stop: stop, key: key, resultOpen: resultOpen, start: start, supports: supports, list: function () { return deviceList.slice(); } };
  }
  return Object.assign(create('tablet'), {createPhone: () => create('phone')});
})();
