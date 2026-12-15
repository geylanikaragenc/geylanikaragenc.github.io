/* Oyunlar klasöründeki uygulamaların kuralları (saf fonksiyonlar, DOM yok).
   Tarayıcıda window.GamesCore, Node'da module.exports. Hepsi bu site için sıfırdan yazıldı. */
var GamesCore = (function () {
  var rnd = function (rand) { return rand || Math.random; };
  function shuffle(arr, rand) {
    rand = rnd(rand);
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- 2048 ---------- */
  function g2Empty(b) { var e = []; for (var i = 0; i < 16; i++) if (!b[i]) e.push(i); return e; }
  function g2Add(b, rand) {
    rand = rnd(rand);
    var e = g2Empty(b); if (!e.length) return b;
    var n = b.slice(); n[e[Math.floor(rand() * e.length)]] = rand() < 0.9 ? 2 : 4; return n;
  }
  function g2New(rand) { return g2Add(g2Add(new Array(16).fill(0), rand), rand); }
  /* bir satırı sola kaydırır: [2,2,4,0] -> [4,4,0,0], kazanç 4 */
  function g2Line(line) {
    var v = line.filter(Boolean), out = [], gain = 0;
    for (var i = 0; i < v.length; i++) {
      if (v[i] === v[i + 1]) { out.push(v[i] * 2); gain += v[i] * 2; i++; } else out.push(v[i]);
    }
    while (out.length < 4) out.push(0);
    return { line: out, gain: gain };
  }
  var G2IDX = {
    L: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]],
    R: [[3, 2, 1, 0], [7, 6, 5, 4], [11, 10, 9, 8], [15, 14, 13, 12]],
    U: [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15]],
    D: [[12, 8, 4, 0], [13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3]]
  };
  function g2Move(b, dir) {
    var n = b.slice(), gain = 0;
    G2IDX[dir].forEach(function (idx) {
      var r = g2Line(idx.map(function (i) { return b[i]; }));
      gain += r.gain;
      idx.forEach(function (i, k) { n[i] = r.line[k]; });
    });
    var moved = n.some(function (v, i) { return v !== b[i]; });
    return { board: n, moved: moved, gain: gain };
  }
  function g2CanMove(b) { return ['L', 'R', 'U', 'D'].some(function (d) { return g2Move(b, d).moved; }); }
  function g2Max(b) { return Math.max.apply(null, b); }

  /* ---------- Mayın Tarlası ---------- */
  var MINE_LEVELS = { easy: { w: 9, h: 9, n: 10 }, normal: { w: 12, h: 12, n: 22 }, hard: { w: 16, h: 16, n: 40 } };
  function mnNeighbors(w, h, i) {
    var x = i % w, y = Math.floor(i / w), out = [];
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      var nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx);
    }
    return out;
  }
  function mnNew(w, h, n) {
    return { w: w, h: h, n: n, mines: null, open: new Array(w * h).fill(false), flag: new Array(w * h).fill(false), count: null, over: false, won: false, boom: -1 };
  }
  /* mayınlar ilk dokunuştan sonra yerleşir: ilk açılan kare ve komşuları her zaman güvenli */
  function mnPlace(s, first, rand) {
    var safe = [first].concat(mnNeighbors(s.w, s.h, first)), cells = [];
    for (var i = 0; i < s.w * s.h; i++) if (safe.indexOf(i) < 0) cells.push(i);
    var pick = shuffle(cells, rand).slice(0, s.n), mines = new Array(s.w * s.h).fill(false);
    pick.forEach(function (i) { mines[i] = true; });
    s.mines = mines;
    s.count = mines.map(function (m, i) { return mnNeighbors(s.w, s.h, i).filter(function (j) { return mines[j]; }).length; });
  }
  function mnCheck(s) {
    if (!s.mines || s.over) return;
    for (var i = 0; i < s.open.length; i++) if (!s.mines[i] && !s.open[i]) return;
    s.over = true; s.won = true;
  }
  function mnReveal(s, i, rand) {
    if (s.over || s.open[i] || s.flag[i]) return s;
    if (!s.mines) mnPlace(s, i, rand);
    if (s.mines[i]) { s.over = true; s.boom = i; s.open[i] = true; return s; }
    var stack = [i];
    while (stack.length) {
      var c = stack.pop();
      if (s.open[c] || s.flag[c]) continue;
      s.open[c] = true;
      if (s.count[c] === 0) mnNeighbors(s.w, s.h, c).forEach(function (j) { if (!s.open[j] && !s.mines[j]) stack.push(j); });
    }
    mnCheck(s);
    return s;
  }
  /* açık bir sayıya dokununca, etrafında o kadar bayrak varsa kalan komşuları açar */
  function mnChord(s, i, rand) {
    if (s.over || !s.open[i] || !s.count || !s.count[i]) return s;
    var nb = mnNeighbors(s.w, s.h, i);
    var flags = nb.filter(function (j) { return s.flag[j]; }).length;
    if (flags !== s.count[i]) return s;
    nb.forEach(function (j) { if (!s.open[j] && !s.flag[j]) mnReveal(s, j, rand); });
    return s;
  }
  function mnFlag(s, i) { if (!s.over && !s.open[i]) s.flag[i] = !s.flag[i]; return s; }

  /* ---------- Sudoku ---------- */
  var SUDOKU_LEVELS = { easy: 40, normal: 32, hard: 27 };
  function sdOk(g, i, v) {
    var r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3;
    for (var k = 0; k < 9; k++) {
      if (g[r * 9 + k] === v && r * 9 + k !== i) return false;
      if (g[k * 9 + c] === v && k * 9 + c !== i) return false;
      var bi = (br + Math.floor(k / 3)) * 9 + bc + k % 3;
      if (g[bi] === v && bi !== i) return false;
    }
    return true;
  }
  function sdFill(g, rand) {
    var i = g.indexOf(0); if (i < 0) return true;
    var vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
    for (var k = 0; k < 9; k++) { if (sdOk(g, i, vals[k])) { g[i] = vals[k]; if (sdFill(g, rand)) return true; g[i] = 0; } }
    return false;
  }
  /* çözüm sayısını en fazla limit kadar sayar (tek çözüm kontrolü) */
  function sdCount(g, limit) {
    var best = -1, bestN = 10;
    for (var i = 0; i < 81; i++) {
      if (g[i]) continue;
      var n = 0; for (var v = 1; v <= 9; v++) if (sdOk(g, i, v)) n++;
      if (n < bestN) { bestN = n; best = i; if (n <= 1) break; }
    }
    if (best < 0) return 1;
    if (bestN === 0) return 0;
    var total = 0;
    for (var v2 = 1; v2 <= 9 && total < limit; v2++) {
      if (!sdOk(g, best, v2)) continue;
      g[best] = v2; total += sdCount(g, limit - total); g[best] = 0;
    }
    return total;
  }
  function sdNew(clues, rand) {
    var sol = new Array(81).fill(0); sdFill(sol, rand);
    var puz = sol.slice(), order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rand), filled = 81;
    for (var k = 0; k < order.length && filled > clues; k++) {
      var i = order[k], keep = puz[i];
      puz[i] = 0;
      if (sdCount(puz.slice(), 2) !== 1) puz[i] = keep; else filled--;
    }
    return { puzzle: puz, solution: sol };
  }
  function sdConflicts(g) {
    var bad = [];
    for (var i = 0; i < 81; i++) if (g[i] && !sdOk(g, i, g[i])) bad.push(i);
    return bad;
  }

  /* ---------- Kelime Avı: 5 harfli Türkçe kelime, 6 hak ---------- */
  var TR_UP = function (s) { return String(s).toLocaleUpperCase('tr-TR'); };
  var KELIME = ('KALEM KİTAP MASAL BAHÇE DENİZ ELMAS GÜNEŞ ÇİÇEK ORMAN KARGA ŞEKER TAVUK ARMUT KİRAZ BİBER LİMON KAVUN SALÇA SOFRA TABAK ' +
    'KAŞIK ÇATAL KAPAK DOLAP PERDE LAMBA YATAK RADYO SAHİL YAYLA TARLA ÇAYIR NEHİR BULUT KAYIK LİMAN KÖPRÜ SOKAK CADDE MEYVE ' +
    'SEBZE ÇORBA KEBAP BÖREK SİMİT KAHVE AYRAN ASLAN ZEBRA PANDA KOALA TİLKİ GEYİK KUMRU SERÇE MARTI BALIK YUNUS SINIF SİLGİ ' +
    'DÜNYA EVREN ROKET ROBOT SABAH AKŞAM ÖĞLEN HAFTA YARIN BUGÜN SAKİN NAZİK CESUR KİBAR TATLI ACELE YAVAŞ HIZLI GÜZEL TEMİZ ' +
    'SEPET ÇANTA CEKET ÇORAP BOYUN KOLAY ZORLU BEYAZ SİYAH YEŞİL MÜZİK ŞARKI DAVUL GİTAR KEMAN SAHNE RESİM FIRÇA ROMAN TARİH ' +
    'ANKET CEVAP FİKİR SEVGİ HUZUR GURUR MERAK HAYAL ZAFER SARAY PAZAR FIRIN KASAP MANAV TERZİ ŞEHİR BAHAR SICAK SOĞUK DUMAN ' +
    'BUHAR KÖMÜR TAHTA DEMİR BAKIR GÜMÜŞ ALTIN ÇELİK KAĞIT KAZAK YELEK PALTO BEBEK ÇOCUK KOMŞU TEYZE KUZEN DÜĞÜN NİŞAN TATİL ' +
    'RAHAT ÖRNEK PROJE HEDEF İNSAN KURAL BİLGİ BİLİM DENEY KİMYA FİZİK HÜCRE TOHUM FİDAN GÖVDE BUDAK KİLİT DUVAR TAVAN ZEMİN ' +
    'ÇEKİÇ PENSE TÜRKÜ SEÇİM KARAR SABIR ŞAHİN DOĞAN KABAK HAVUÇ SOĞAN MARUL TUZLU KEKİK SEHPA EKRAN KOYUN ÖRDEK HİNDİ KUMAŞ ' +
    'PAMUK KETEN PİLOT ASKER POLİS ÇARŞI HAMAM ÇEŞME KONAK DOLMA SARMA KÖFTE PİLAV HELVA LOKUM ÇAMUR KATIR BÖCEK SİNEK ŞAPKA ' +
    'KUPON BİLET DURAK TAKSİ VAPUR METRO MOTOR TEKNE DALGA PASTA BALON DAVET KONUK GÖLGE SESLİ KORKU GÜVEN KADER BAĞIŞ').split(/\s+/).filter(Boolean);
  /* her harf için: 'ok' doğru yerde, 'near' kelimede var ama başka yerde, 'no' yok. Tekrarlı harfler doğru sayılır. */
  function kwScore(guess, answer) {
    var g = Array.from(TR_UP(guess)), a = Array.from(TR_UP(answer)), res = g.map(function () { return 'no'; }), left = {};
    a.forEach(function (ch, i) { if (g[i] === ch) res[i] = 'ok'; else left[ch] = (left[ch] || 0) + 1; });
    g.forEach(function (ch, i) { if (res[i] !== 'ok' && left[ch]) { res[i] = 'near'; left[ch]--; } });
    return res;
  }
  function kwPick(rand) { rand = rnd(rand); return KELIME[Math.floor(rand() * KELIME.length)]; }

  /* ---------- Blok Düşür: 11x18 alan, 3 ve 4 karelik kendi parça setimiz ---------- */
  var BLOCKS = {
    i3: [[0, 0], [1, 0], [2, 0]],
    v3: [[0, 0], [0, 1], [1, 1]],
    o4: [[0, 0], [1, 0], [0, 1], [1, 1]],
    t4: [[0, 0], [1, 0], [2, 0], [1, 1]],
    l4: [[0, 0], [0, 1], [0, 2], [1, 2]],
    j4: [[1, 0], [1, 1], [1, 2], [0, 2]],
    s4: [[1, 0], [2, 0], [0, 1], [1, 1]],
    z4: [[0, 0], [1, 0], [1, 1], [2, 1]],
    i4: [[0, 0], [1, 0], [2, 0], [3, 0]]
  };
  var BLOCK_KEYS = Object.keys(BLOCKS);
  function bkNorm(cells) {
    var mx = Math.min.apply(null, cells.map(function (c) { return c[0]; })), my = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
    return cells.map(function (c) { return [c[0] - mx, c[1] - my]; });
  }
  function bkRotate(cells) { return bkNorm(cells.map(function (c) { return [-c[1], c[0]]; })); }
  function bkPiece(kind, w) {
    var cells = BLOCKS[kind], width = Math.max.apply(null, cells.map(function (c) { return c[0]; })) + 1;
    return { kind: kind, cells: cells.map(function (c) { return c.slice(); }), x: Math.floor((w - width) / 2), y: 0 };
  }
  function bkFits(s, p) {
    return p.cells.every(function (c) {
      var x = p.x + c[0], y = p.y + c[1];
      return x >= 0 && x < s.w && y < s.h && (y < 0 || !s.grid[y * s.w + x]);
    });
  }
  function bkBag(rand) { return shuffle(BLOCK_KEYS, rand); }
  function bkNew(w, h, rand) {
    var s = { w: w, h: h, grid: new Array(w * h).fill(''), score: 0, lines: 0, level: 1, over: false, cleared: 0, bag: bkBag(rand) };
    s.cur = bkPiece(s.bag.shift(), w);
    s.next = s.bag.shift();
    return s;
  }
  function bkTry(s, dx, dy, rot) {
    if (s.over) return false;
    var cells = rot ? bkRotate(s.cur.cells) : s.cur.cells;
    var kicks = rot ? [0, -1, 1, -2, 2] : [0];
    for (var k = 0; k < kicks.length; k++) {
      var q = { kind: s.cur.kind, cells: cells, x: s.cur.x + dx + kicks[k], y: s.cur.y + dy };
      if (bkFits(s, q)) { s.cur = q; return true; }
    }
    return false;
  }
  var BK_POINTS = [0, 40, 100, 300, 1200];
  function bkLock(s, rand) {
    s.cur.cells.forEach(function (c) {
      var x = s.cur.x + c[0], y = s.cur.y + c[1];
      if (y >= 0) s.grid[y * s.w + x] = s.cur.kind;
      else s.over = true;
    });
    var cleared = 0;
    for (var y = s.h - 1; y >= 0; y--) {
      var full = true;
      for (var x = 0; x < s.w; x++) if (!s.grid[y * s.w + x]) { full = false; break; }
      if (full) { s.grid.splice(y * s.w, s.w); for (var k = 0; k < s.w; k++) s.grid.unshift(''); cleared++; y++; }
    }
    if (cleared) { s.lines += cleared; s.score += BK_POINTS[Math.min(4, cleared)] * s.level; s.level = 1 + Math.floor(s.lines / 8); }
    s.cleared = cleared;
    if (s.over) return s;
    s.cur = bkPiece(s.next, s.w);
    if (!s.bag.length) s.bag = bkBag(rand);
    s.next = s.bag.shift();
    if (!bkFits(s, s.cur)) s.over = true;
    return s;
  }
  /* bir adım aşağı; yer kalmadıysa parçayı yerleştirir */
  function bkStep(s, rand) { if (s.over) return s; s.cleared = 0; if (!bkTry(s, 0, 1)) bkLock(s, rand); return s; }
  function bkDrop(s, rand) { if (s.over) return s; var n = 0; while (bkTry(s, 0, 1)) n++; s.score += n * 2; return bkLock(s, rand); }
  function bkGhost(s) { var p = { kind: s.cur.kind, cells: s.cur.cells, x: s.cur.x, y: s.cur.y }; while (bkFits(s, { cells: p.cells, x: p.x, y: p.y + 1 })) p.y++; return p; }
  function bkSpeed(level) { return Math.max(110, 720 - (level - 1) * 70); }

  /* ---------- Yılan ---------- */
  var DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  var OPP = { U: 'D', D: 'U', L: 'R', R: 'L' };
  var same = function (a, b) { return a && b && a.x === b.x && a.y === b.y; };
  function freeCell(s, snake, avoid, rand) {
    var free = [];
    for (var y = 0; y < s.h; y++) for (var x = 0; x < s.w; x++) {
      var c = { x: x, y: y };
      if (snake.some(function (p) { return same(p, c); })) continue;
      if (avoid.some(function (p) { return same(p, c); })) continue;
      free.push(c);
    }
    return free.length ? free[Math.floor(rand() * free.length)] : null;
  }
  function snakeStep(s, want, rand) {
    rand = rnd(rand);
    if (s.over) return s;
    var dir = want && DIRS[want] && want !== OPP[s.dir] ? want : s.dir;
    var d = DIRS[dir], head = { x: s.snake[0].x + d[0], y: s.snake[0].y + d[1] };
    var next = { w: s.w, h: s.h, dir: dir, food: s.food, bonus: s.bonus ? { x: s.bonus.x, y: s.bonus.y, ttl: s.bonus.ttl } : null, score: s.score, over: false };
    if (head.x < 0 || head.y < 0 || head.x >= s.w || head.y >= s.h) { next.snake = s.snake; next.over = true; return next; }
    var ateFood = same(head, s.food), ateBonus = same(head, next.bonus);
    var body = (ateFood || ateBonus) ? s.snake : s.snake.slice(0, -1);
    if (body.some(function (p) { return same(p, head); })) { next.snake = s.snake; next.over = true; return next; }
    next.snake = [head].concat(body);
    if (ateBonus) { next.score += 3; next.bonus = null; }
    else if (next.bonus) { next.bonus.ttl -= 1; if (next.bonus.ttl <= 0) next.bonus = null; }
    if (ateFood) {
      next.score += 1;
      next.food = freeCell(s, next.snake, next.bonus ? [next.bonus] : [], rand);
      if (!next.bonus && rand() < 0.25) {
        var b = freeCell(s, next.snake, [next.food], rand);
        if (b) next.bonus = { x: b.x, y: b.y, ttl: 28 };
      }
    }
    if (!next.food) next.over = true;
    return next;
  }
  function snakeNew(w, h, rand) {
    rand = rnd(rand);
    var y = Math.floor(h / 2), s = { w: w, h: h, snake: [{ x: 4, y: y }, { x: 3, y: y }, { x: 2, y: y }], dir: 'R', bonus: null, score: 0, over: false };
    s.food = freeCell(s, s.snake, [{ x: 5, y: y }], rand);
    return s;
  }
  function snakeLevel(score) { return 1 + Math.floor(score / 5); }

  /* ---------- XOX ---------- */
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function xoWinner(b) {
    for (var i = 0; i < LINES.length; i++) { var l = LINES[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { who: b[l[0]], line: l }; }
    return b.every(Boolean) ? { who: 'draw', line: [] } : null;
  }
  function xoMinimax(b, me, turn, depth) {
    var w = xoWinner(b);
    if (w) return w.who === 'draw' ? 0 : (w.who === me ? 10 - depth : depth - 10);
    var other = turn === 'X' ? 'O' : 'X', best = turn === me ? -99 : 99;
    for (var i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = turn; var v = xoMinimax(b, me, other, depth + 1); b[i] = '';
      best = turn === me ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  /* zor: hiç kaybetmez; kolay: çoğunlukla rastgele, arada en iyi hamle */
  function xoMove(b, me, hard, rand) {
    rand = rnd(rand);
    var free = []; for (var i = 0; i < 9; i++) if (!b[i]) free.push(i);
    if (!free.length) return -1;
    if (!hard && rand() < 0.65) return free[Math.floor(rand() * free.length)];
    var other = me === 'X' ? 'O' : 'X', bestV = -99, picks = [], g = b.slice();
    free.forEach(function (i) {
      g[i] = me; var v = xoMinimax(g, me, other, 1); g[i] = '';
      if (v > bestV) { bestV = v; picks = [i]; } else if (v === bestV) picks.push(i);
    });
    return picks[Math.floor(rand() * picks.length)];
  }

  /* ---------- Hafıza Kartları ---------- */
  var EMOJI = ['🍉', '🚀', '🎧', '🌵', '🐙', '🍩', '🦊', '⚽', '🎲', '🌙', '🍄', '🐢', '🎈', '🧩', '🦉', '🍋'];
  function mmDeck(pairs, rand) {
    var pick = shuffle(EMOJI, rand).slice(0, pairs);
    return shuffle(pick.concat(pick), rand).map(function (e, i) { return { id: i, face: e, open: false, done: false }; });
  }
  function mmScore(pairs, moves, secs) { return Math.max(10, pairs * 120 - Math.max(0, moves - pairs) * 15 - secs * 2); }

  /* ---------- Şifre Atölyesi: üretici ve güç ölçer ---------- */
  var SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digit: '0123456789', symbol: '!@#$%^&*()-_=+[]{};:,.?/~' };
  var LOOKALIKE = /[O0oIl1|]/g;
  /* 0..n-1 arası eşit dağılımlı tam sayı; tarayıcının güvenli rastgele üreticisiyle */
  function cryptoInt(n) {
    var c = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : null;
    if (!c) throw new Error('no crypto');
    var lim = Math.floor(4294967296 / n) * n, buf = new Uint32Array(1);
    do { c.getRandomValues(buf); } while (buf[0] >= lim);
    return buf[0] % n;
  }
  function pwGenerate(o, randInt) {
    randInt = randInt || cryptoInt;
    var len = Math.max(8, Math.min(64, o.length | 0 || 16)), sets = [];
    ['lower', 'upper', 'digit', 'symbol'].forEach(function (k) { if (o[k]) sets.push(o.noLookalike ? SETS[k].replace(LOOKALIKE, '') : SETS[k]); });
    if (!sets.length) sets.push(SETS.lower);
    var all = sets.join(''), out = sets.map(function (set) { return set[randInt(set.length)]; });
    while (out.length < len) out.push(all[randInt(all.length)]);
    for (var i = out.length - 1; i > 0; i--) { var j = randInt(i + 1); var t = out[i]; out[i] = out[j]; out[j] = t; }
    return out.join('');
  }
  var PHRASE_WORDS = KELIME.map(function (w) { return w.toLocaleLowerCase('tr-TR'); });
  /* kelime listesi kısa olduğu için her kelimenin baş harfi de rastgele büyük ya da küçük olur */
  function pwPassphrase(n, sep, addNum, randInt) {
    randInt = randInt || cryptoInt;
    var words = [];
    for (var i = 0; i < Math.max(3, Math.min(10, n | 0)); i++) {
      var w = PHRASE_WORDS[randInt(PHRASE_WORDS.length)];
      words.push(randInt(2) ? w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1) : w);
    }
    if (addNum) words.push(String(randInt(90) + 10));
    return words.join(sep == null ? '-' : sep);
  }
  function log2(x) { return Math.log(x) / Math.LN2; }
  function pwPhraseBits(n, addNum) { n = Math.max(3, Math.min(10, n | 0)); return n * (log2(PHRASE_WORDS.length) + 1) + (addNum ? log2(90) : 0); }
  function pwGenBits(o) {
    var pool = 0;
    ['lower', 'upper', 'digit', 'symbol'].forEach(function (k) { if (o[k]) pool += (o.noLookalike ? SETS[k].replace(LOOKALIKE, '') : SETS[k]).length; });
    return (o.length | 0 || 16) * log2(pool || 26);
  }

  var COMMON = ['123456', '123456789', '12345678', '12345', '1234567', '111111', '000000', '123123', '654321', 'qwerty', 'qwertyuiop', 'asdfgh', 'zxcvbn',
    'password', 'passw0rd', 'parola', 'sifre', 'şifre', 'admin', 'root', 'letmein', 'welcome', 'iloveyou', 'seviyorum', 'askim', 'aşkım', 'canim', 'canım',
    'dragon', 'monkey', 'football', 'futbol', 'galatasaray', 'fenerbahce', 'fenerbahçe', 'besiktas', 'beşiktaş', 'trabzonspor', 'istanbul', 'ankara', 'izmir', 'turkiye', 'türkiye',
    'abc123', 'sunshine', 'princess', 'superman', 'batman', 'master', 'shadow', 'freedom', 'hello', 'merhaba', 'selam', 'login', 'test', 'deneme', 'gizli', 'secret'];
  var NAMES = ['ahmet', 'mehmet', 'mustafa', 'ayse', 'ayşe', 'fatma', 'emre', 'zeynep', 'elif', 'murat', 'yusuf', 'ibrahim', 'hasan', 'huseyin', 'hüseyin', 'ozan', 'deniz', 'burak', 'merve', 'esra', 'kemal', 'john', 'michael', 'david', 'sarah', 'maria'];
  var KEYROWS = ['qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç', '1234567890'];
  function poolSize(p) {
    var n = 0;
    if (/[a-zçğıöşü]/.test(p)) n += 26;
    if (/[A-ZÇĞİÖŞÜ]/.test(p)) n += 26;
    if (/[0-9]/.test(p)) n += 10;
    if (/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ]/.test(p)) n += 33;
    return Math.max(n, 10);
  }
  var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' };
  function unleet(s) { return s.replace(/[013457@$!]/g, function (c) { return LEET[c]; }); }
  /* Parolanın yaklaşık tahmin edilme zorluğu (bit). Bilinen kalıplar bulunduğunda (yaygın parola, isim, kelime,
     tekrar, sıra, klavye dizisi, yıl) o kısım çok daha az bit sayılır. Sonuç tahmindir, garanti değildir. */
  function pwAnalyze(pw) {
    var p = String(pw || ''), chars = Array.from(p), len = chars.length, warn = [];
    if (!len) return { bits: 0, level: 0, warn: [], len: 0, pool: 0 };
    var low = p.toLocaleLowerCase('tr-TR'), plain = unleet(low), pool = poolSize(p);
    var raw = len * log2(pool), covered = 0, patternBits = 0;
    var mark = function (n, b, code) { covered += n; patternBits += b; if (warn.indexOf(code) < 0) warn.push(code); };
    var hit = COMMON.concat(NAMES).filter(function (w) { return w.length >= 4 && plain.indexOf(w) >= 0; })
      .sort(function (a, b) { return b.length - a.length; })[0];
    if (hit) mark(hit.length, log2(COMMON.indexOf(hit) >= 0 ? 200 : 2000) + (plain !== low ? 1 : 0), COMMON.indexOf(hit) >= 0 ? 'common' : 'name');
    var used = hit ? plain.replace(hit, ' ') : plain, words = 0;
    PHRASE_WORDS.forEach(function (w) { if (words < 10 && used.indexOf(w) >= 0) { used = used.replace(w, ' '); words++; mark(5, log2(PHRASE_WORDS.length) + 1, 'word'); } });
    if (words >= 2) {
      var seps = used.replace(/[\sa-z0-9çğıöşü]/g, '');
      if (seps.length && /^(.)\1*$/.test(seps)) mark(seps.length, log2(33), 'word');
    }
    var run = 1, maxRun = 1;
    for (var i = 1; i < len; i++) { if (chars[i] === chars[i - 1]) { run++; maxRun = Math.max(maxRun, run); } else run = 1; }
    if (maxRun >= 3) mark(maxRun - 1, log2(maxRun), 'repeat');
    var seq = 1, maxSeq = 1;
    for (var k = 1; k < len; k++) { var d = p.charCodeAt(k) - p.charCodeAt(k - 1); if (d === 1 || d === -1) { seq++; maxSeq = Math.max(maxSeq, seq); } else seq = 1; }
    if (maxSeq >= 4) mark(maxSeq - 1, 3, 'sequence');
    KEYROWS.forEach(function (row) {
      for (var a = 0; a + 4 <= row.length; a++) { if (low.indexOf(row.slice(a, a + 4)) >= 0) { mark(3, 4, 'keyboard'); break; } }
    });
    if (/(19[5-9]\d|20[0-4]\d)/.test(low)) mark(3, log2(100), 'year');
    if (len < 10) warn.push('short');
    if (pool <= 36 && len < 14) warn.push('variety');
    covered = Math.min(len, covered);
    var bits = Math.max(0, Math.min(raw, (len - covered) * log2(pool) + patternBits));
    var level = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
    return { bits: Math.round(bits * 10) / 10, level: level, warn: warn, len: len, pool: pool };
  }
  /* ortalama kırılma süresi (saniye): olası tahminlerin yarısı / saniyedeki tahmin sayısı */
  var RATES = { online: 10, slow: 1e4, fast: 1e10 };
  function pwCrackSeconds(bits, rate) { return Math.pow(2, Math.max(0, bits - 1)) / rate; }

  return {
    shuffle: shuffle,
    g2New: g2New, g2Add: g2Add, g2Move: g2Move, g2Line: g2Line, g2CanMove: g2CanMove, g2Max: g2Max,
    MINE_LEVELS: MINE_LEVELS, mnNew: mnNew, mnReveal: mnReveal, mnFlag: mnFlag, mnChord: mnChord, mnNeighbors: mnNeighbors,
    SUDOKU_LEVELS: SUDOKU_LEVELS, sdNew: sdNew, sdOk: sdOk, sdCount: sdCount, sdConflicts: sdConflicts,
    KELIME: KELIME, kwScore: kwScore, kwPick: kwPick, TR_UP: TR_UP,
    BLOCKS: BLOCKS, bkNew: bkNew, bkTry: bkTry, bkStep: bkStep, bkDrop: bkDrop, bkFits: bkFits, bkRotate: bkRotate, bkGhost: bkGhost, bkSpeed: bkSpeed, bkLock: bkLock,
    snakeNew: snakeNew, snakeStep: snakeStep, snakeLevel: snakeLevel,
    xoWinner: xoWinner, xoMove: xoMove,
    EMOJI: EMOJI, mmDeck: mmDeck, mmScore: mmScore,
    pwGenerate: pwGenerate, pwPassphrase: pwPassphrase, pwAnalyze: pwAnalyze, pwCrackSeconds: pwCrackSeconds,
    pwPhraseBits: pwPhraseBits, pwGenBits: pwGenBits, RATES: RATES, SETS: SETS
  };
})();
if (typeof module !== 'undefined') module.exports = GamesCore;
