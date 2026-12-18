/* Girişteki canlı ağ: düğümler yavaşça süzülür, yakın olanlar bağlanır, paketler bağlantılar
   üzerinde gezer. İmleç bir düğüm gibi davranır; tıklayınca o noktadan bir "ping" yayılır. */
function initNetwork(canvas, opts) {
  opts = opts || {};
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return null;
  var host = canvas.parentElement;
  var css = getComputedStyle(document.documentElement);
  var AQUA = css.getPropertyValue('--aqua').trim() || '#56e0cb';
  var CORAL = css.getPropertyValue('--coral').trim() || '#ff6b5a';
  var MUT = css.getPropertyValue('--mut').trim() || '#93b2ac';
  window.addEventListener('gk-theme', function () {
    var c = getComputedStyle(document.documentElement);
    AQUA = c.getPropertyValue('--aqua').trim() || AQUA; CORAL = c.getPropertyValue('--coral').trim() || CORAL; MUT = c.getPropertyValue('--mut').trim() || MUT;
  });
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, LINK = 140, nodes = [], packets = [], rings = [];
  var ptr = { x: -9999, y: -9999, on: false };
  var running = false, inView = true, raf = 0, last = 0, seed = 20251;

  function rnd() { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }

  function build() {
    seed = 20251;
    var n = Math.round(Math.max(40, Math.min(100, W * H / 13000)));
    nodes = [];
    for (var i = 0; i < n; i++) {
      nodes.push({ x: rnd() * W, y: rnd() * H, vx: (rnd() - .5) * .22, vy: (rnd() - .5) * .22, hub: rnd() < .13, flash: 0 });
    }
    packets = []; rings = [];
    LINK = Math.max(110, Math.min(175, W / 8.5));
    if (opts.reduced) for (var k = 0; k < 14; k++) spawn(Math.floor(rnd() * nodes.length), rnd());
  }

  function size() {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    draw();
  }

  function near(i) {
    var a = nodes[i], out = [];
    for (var j = 0; j < nodes.length; j++) {
      if (j === i) continue;
      var dx = nodes[j].x - a.x, dy = nodes[j].y - a.y;
      if (dx * dx + dy * dy < LINK * LINK) out.push(j);
    }
    return out;
  }

  function spawn(from, t) {
    var nb = near(from);
    if (!nb.length) return;
    var to = nb[Math.floor(rnd() * nb.length)];
    packets.push({ a: from, b: to, t: t || 0, v: .006 + rnd() * .008, c: rnd() < .1 ? CORAL : AQUA });
  }

  function nearest(x, y) {
    var best = 0, bd = Infinity;
    for (var i = 0; i < nodes.length; i++) {
      var dx = nodes[i].x - x, dy = nodes[i].y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function step(dt) {
    var k = dt / 16.7;
    for (var i = 0; i < nodes.length; i++) {
      var p = nodes[i];
      if (ptr.on) {
        var dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120 && d2 > 1) { var f = (1 - Math.sqrt(d2) / 120) * .05; p.vx += dx * f / 40; p.vy += dy * f / 40; }
      }
      p.vx *= .985; p.vy *= .985;
      var sp = Math.abs(p.vx) + Math.abs(p.vy);
      if (sp < .08) { p.vx += (rnd() - .5) * .04; p.vy += (rnd() - .5) * .04; }
      p.x += p.vx * k; p.y += p.vy * k;
      if (p.x < 0 || p.x > W) { p.vx *= -1; p.x = Math.max(0, Math.min(W, p.x)); }
      if (p.y < 0 || p.y > H) { p.vy *= -1; p.y = Math.max(0, Math.min(H, p.y)); }
      if (p.flash > 0) p.flash = Math.max(0, p.flash - .03 * k);
    }
    if (packets.length < nodes.length * .4 && rnd() < .2 * k) spawn(Math.floor(rnd() * nodes.length));
    for (var q = packets.length - 1; q >= 0; q--) {
      var pk = packets[q];
      pk.t += pk.v * k;
      if (pk.t >= 1) { nodes[pk.b].flash = 1; packets.splice(q, 1); if (rnd() < .45) spawn(pk.b); }
    }
    for (var r = rings.length - 1; r >= 0; r--) { rings[r].r += 2.2 * k; if (rings[r].r > rings[r].max) rings.splice(r, 1); }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = .8;
    ctx.strokeStyle = MUT;
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          ctx.globalAlpha = (1 - Math.sqrt(d2) / LINK) * .38;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (ptr.on) {
      ctx.strokeStyle = AQUA;
      for (var m = 0; m < nodes.length; m++) {
        var n = nodes[m], ex = n.x - ptr.x, ey = n.y - ptr.y, dd = Math.sqrt(ex * ex + ey * ey);
        if (dd < 170) { ctx.globalAlpha = (1 - dd / 170) * .75; ctx.beginPath(); ctx.moveTo(ptr.x, ptr.y); ctx.lineTo(n.x, n.y); ctx.stroke(); }
      }
    }
    for (var s = 0; s < nodes.length; s++) {
      var o = nodes[s];
      ctx.globalAlpha = .55 + o.flash * .45;
      ctx.fillStyle = o.flash > .05 ? AQUA : MUT;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.hub ? 2.8 : 1.6, 0, 6.283); ctx.fill();
      if (o.hub) { ctx.globalAlpha = .35; ctx.strokeStyle = MUT; ctx.beginPath(); ctx.arc(o.x, o.y, 7, 0, 6.283); ctx.stroke(); }
      if (o.flash > .05) { ctx.globalAlpha = o.flash * .35; ctx.fillStyle = AQUA; ctx.beginPath(); ctx.arc(o.x, o.y, 4 + o.flash * 6, 0, 6.283); ctx.fill(); }
    }
    ctx.lineWidth = 2;
    for (var u = 0; u < packets.length; u++) {
      var pk = packets[u], A = nodes[pk.a], B = nodes[pk.b];
      var x = A.x + (B.x - A.x) * pk.t, y = A.y + (B.y - A.y) * pk.t;
      var t0 = Math.max(0, pk.t - .12), x0 = A.x + (B.x - A.x) * t0, y0 = A.y + (B.y - A.y) * t0;
      ctx.globalAlpha = .5; ctx.strokeStyle = pk.c;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = pk.c;
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.283); ctx.fill();
    }
    ctx.lineWidth = 1.2;
    for (var v = 0; v < rings.length; v++) {
      var g = rings[v];
      ctx.globalAlpha = (1 - g.r / g.max) * .8; ctx.strokeStyle = AQUA;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.283); ctx.stroke();
    }
    if (ptr.on) {
      ctx.globalAlpha = 1; ctx.fillStyle = AQUA;
      ctx.beginPath(); ctx.arc(ptr.x, ptr.y, 3.2, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    var dt = last ? Math.min(48, now - last) : 16.7;
    last = now;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running || opts.reduced || !inView || document.hidden) return; running = true; last = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  host.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var p = local(e); ptr.x = p.x; ptr.y = p.y; ptr.on = true;
    if (opts.reduced) draw();
  });
  host.addEventListener('pointerleave', function () { ptr.on = false; if (opts.reduced) draw(); });
  host.addEventListener('click', function (e) {
    if (e.target.closest('a,button')) return;
    var p = local(e), from = nearest(p.x, p.y);
    rings.push({ x: p.x, y: p.y, r: 4, max: 160 });
    nodes[from].flash = 1;
    for (var i = 0; i < 6; i++) spawn(from);
    if (opts.reduced) { rings = []; draw(); }
  });

  if ('ResizeObserver' in window) { var netResize = new ResizeObserver(size); netResize.observe(canvas); }
  else window.addEventListener('resize', size);
  if ('IntersectionObserver' in window) {
    var netSeen = new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) start(); else stop(); });
    netSeen.observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

  size();
  start();
  return { start: start, stop: stop };
}
