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

  /* ---------- Güvenlik Duvarı (dokunarak) ---------- */
  var FW_BAD = ['DDoS', 'SQLi', 'XSS', 'Trojan', 'Worm', 'Rootkit', 'Botnet', 'Ransomware', 'Keylogger', 'Spyware', 'Exploit', 'Backdoor', 'MITM', 'Brute force', 'Spoofing', 'RCE', 'CSRF', 'Payload'];
  var FW_GOOD = ['HTTPS :443', 'DNS :53', 'SSH :22', 'NTP :123', 'SMTP :587', 'IMAP :993', 'HTTP :80', 'DHCP :67', 'VPN :1194', 'LDAP :636'];
  function fwCombo(streak) { return Math.min(5, 1 + Math.floor(streak / 3)); }
  function fwScore(bad, combo) { return bad ? 10 * (combo || 1) : 0; }
  var fwId = 0;
  function fwSpawn(threats, lanes, rand, badRatio) {
    rand = rand || Math.random;
    var busy = {};
    threats.forEach(function (t) { if (t.x > 72) busy[t.lane] = true; });
    var free = [];
    for (var l = 0; l < lanes; l++) if (!busy[l]) free.push(l);
    if (!free.length) for (var k = 0; k < lanes; k++) free.push(k);
    var lane = free[Math.floor(rand() * free.length)];
    var bad = rand() < (badRatio == null ? 0.65 : badRatio);
    var pool = bad ? FW_BAD : FW_GOOD;
    return { id: ++fwId, lane: lane, x: 100, word: pool[Math.floor(rand() * pool.length)], bad: bad };
  }
  /* sonuç: block = zararlıyı durdurdun, fp = temiz paketi durdurdun (yanlış alarm) */
  function fwTap(th) { return th.bad ? 'block' : 'fp'; }
  /* duvara ulaşan paket: zararlıysa sızma, temizse sorun yok */
  function fwReach(th) { return th.bad ? 'breach' : 'pass'; }

  /* ---------- Şifre Gücü ---------- */
  var COMMON = ['123456', 'password', 'qwerty', '111111', 'abc123', 'sifre', 'parola', 'iloveyou', 'admin', 'letmein', 'galatasaray', 'fenerbahce', 'besiktas', 'welcome', 'dragon', 'monkey'];
  function pwStrength(pw) {
    var p = String(pw), low = p.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (COMMON.some(function (c) { return low.indexOf(c) >= 0; }) && p.length < 14) return 0;
    if (/^(.)\1+$/.test(p) || /^(0123|1234|2345|abcd)/i.test(p)) return 0;
    var cls = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(function (r) { return r.test(p); }).length;
    var words = p.split(/[-_ .]/).filter(function (w) { return w.length >= 3; }).length;
    if (p.length >= 16 || (words >= 4 && p.length >= 18)) return 2;
    if (p.length >= 12 && cls >= 3) return 2;
    if (p.length >= 9 && cls >= 2) return 1;
    return 0;
  }

  /* ---------- Saldırgan Avı ---------- */
  function huntPick(n, busy, rand) {
    rand = rand || Math.random;
    var free = [];
    for (var i = 0; i < n; i++) if (!busy[i]) free.push(i);
    if (!free.length) return -1;
    return free[Math.floor(rand() * free.length)];
  }

  function snakeLevel(score) { return 1 + Math.floor(score / 5); }
  return { HACK_LEVELS: HACK_LEVELS, fwCombo: fwCombo, snakeLevel: snakeLevel, HACK_WORDS: HACK_WORDS, likeness: likeness, hackRound: hackRound, snakeStep: snakeStep, snakeNew: snakeNew,
    FW_BAD: FW_BAD, FW_GOOD: FW_GOOD, fwScore: fwScore, fwSpawn: fwSpawn, fwTap: fwTap, fwReach: fwReach, pwStrength: pwStrength, huntPick: huntPick };
})();
if (typeof module !== 'undefined') module.exports = GamesCore;
