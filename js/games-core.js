/* Mini oyunların kuralları (saf fonksiyonlar, DOM yok). Tarayıcıda window.GamesCore, Node'da module.exports. */
var GamesCore = (function () {
  /* ---------- Şifre Kır ---------- */
  var HACK_WORDS = ['SERVER', 'SOCKET', 'BINARY', 'KERNEL', 'CIPHER', 'PACKET', 'BRIDGE', 'ROUTER', 'BACKUP', 'DOMAIN',
    'ACCESS', 'SCRIPT', 'SYSTEM', 'CRYPTO', 'SECURE', 'BUFFER', 'BOTNET', 'HACKER', 'CONFIG', 'BYPASS', 'TROJAN',
    'SHADOW', 'BEACON', 'VECTOR', 'TUNNEL', 'FILTER', 'SIGNAL', 'UPLOAD', 'BRANCH', 'COMMIT', 'DEPLOY', 'CLIENT',
    'PORTAL', 'REMOTE', 'THREAD', 'STRING', 'OBJECT', 'LAMBDA', 'MODULE', 'SERIAL', 'TOKENS', 'CACHED', 'BREACH', 'HASHED'];
  var HACK_LEVELS = { easy: { words: 6, tries: 5, mult: 1 }, normal: { words: 8, tries: 4, mult: 2 }, hard: { words: 12, tries: 3, mult: 3 } };

  function likeness(a, b) {
    var n = 0;
    for (var i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) n++;
    return n;
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function hackRound(words, n, rand) {
    rand = rand || Math.random;
    var options = shuffle(words, rand).slice(0, n);
    return { secret: options[Math.floor(rand() * options.length)], options: options };
  }

  /* ---------- Paket Yılanı ---------- */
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
    rand = rand || Math.random;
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
    rand = rand || Math.random;
    var y = Math.floor(h / 2), s = { w: w, h: h, snake: [{ x: 4, y: y }, { x: 3, y: y }, { x: 2, y: y }], dir: 'R', bonus: null, score: 0, over: false };
    s.food = freeCell(s, s.snake, [{ x: 5, y: y }], rand);
    return s;
  }

  /* ---------- Güvenlik Duvarı ---------- */
  var FW_WORDS = ['phishing', 'trojan', 'worm', 'ddos', 'botnet', 'rootkit', 'keylogger', 'spyware', 'ransomware', 'exploit',
    'backdoor', 'sqli', 'xss', 'bruteforce', 'spoofing', 'mitm', 'zeroday', 'adware', 'payload', 'malware', 'sniffer', 'csrf',
    'smishing', 'vishing', 'cryptojack', 'wiper', 'dropper', 'rce', 'lfi', 'ssrf', 'clickjack', 'typosquat', 'skimmer', 'beacon'];
  function fwCombo(streak) { return Math.min(5, 1 + Math.floor(streak / 3)); }
  var fwId = 0;
  function fwMatch(threats, typed) {
    var w = String(typed || '').trim().toLowerCase();
    if (!w) return -1;
    for (var i = 0; i < threats.length; i++) if (threats[i].word === w) return i;
    return -1;
  }
  function fwScore(word, combo) { return word.length * 10 * (combo || 1); }
  function fwSpawn(threats, lanes, rand) {
    rand = rand || Math.random;
    var busy = {};
    threats.forEach(function (t) { if (t.x > 70) busy[t.lane] = true; });
    var free = [];
    for (var l = 0; l < lanes; l++) if (!busy[l]) free.push(l);
    if (!free.length) for (var k = 0; k < lanes; k++) free.push(k);
    var lane = free[Math.floor(rand() * free.length)];
    var word = FW_WORDS[Math.floor(rand() * FW_WORDS.length)];
    return { id: ++fwId, lane: lane, x: 100, word: word };
  }

  function snakeLevel(score) { return 1 + Math.floor(score / 5); }
  return { HACK_LEVELS: HACK_LEVELS, fwCombo: fwCombo, snakeLevel: snakeLevel, HACK_WORDS: HACK_WORDS, likeness: likeness, hackRound: hackRound, snakeStep: snakeStep, snakeNew: snakeNew,
    FW_WORDS: FW_WORDS, fwMatch: fwMatch, fwScore: fwScore, fwSpawn: fwSpawn };
})();
if (typeof module !== 'undefined') module.exports = GamesCore;
