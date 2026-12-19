/* Decorative back-to-top flight; the link remains useful without animation or JS. */
(() => {
  const link = document.getElementById('top-rocket');
  const top = document.getElementById('top');
  const scene = document.getElementById('rocket-scene');
  if (!link || !top || !scene) return;
  const moon = scene.querySelector('.rocket-moon');
  const ship = scene.querySelector('.rocket-flight');
  const fire = scene.querySelector('.rocket-fire');
  if (!moon || !ship || !fire) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const out = x => 1 - Math.pow(1 - x, 3);
  const mix = (a, b, t) => a + (b - a) * t;
  const curve = (a, b, c, t) => mix(mix(a, b, t), mix(b, c, t), t);
  const iconScale = .58, flightScale = 1.52, moonRestOpacity = .64;
  let flight = 0, moonFrame = 0, landed = false, keyboard = false, phase = '';
  const cue = id => document.dispatchEvent(new CustomEvent('gk:audio-cue', { detail: { id } }));
  const jump = y => window.scrollTo({ top:y, behavior:'instant' });

  function label() {
    link.setAttribute('aria-label', document.documentElement.lang.startsWith('en') ? 'Fly back to the top' : 'Roketle başa dön');
  }
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });

  function setPhase(value) {
    if (phase === value) return;
    phase = value;
    if (value) scene.dataset.phase = value;
    else delete scene.dataset.phase;
  }
  function reset() {
    cancelAnimationFrame(flight);
    cancelAnimationFrame(moonFrame);
    flight = moonFrame = 0; landed = false;
    scene.hidden = true;
    setPhase('');
    moon.style.opacity = '0';
    ship.style.opacity = '0';
    fire.style.opacity = '0';
    link.removeAttribute('data-flight');
  }
  function focusTop() {
    if (!top.hasAttribute('tabindex')) top.setAttribute('tabindex', '-1');
    top.focus({ preventScroll:true });
  }
  function placeMoon(size, opacity, offset = 0) {
    moon.style.opacity = String(opacity);
    moon.style.transform = 'translate(-50%,-50%) translateY(' + offset + 'px) scale(' + size + ')';
  }
  function placeShip(x, y, size, angle, flame, elapsed) {
    ship.style.transform = 'translate(' + (x - 32) + 'px,' + (y - 32) + 'px) rotate(' + angle + 'deg) scale(' + size + ')';
    ship.style.opacity = '1';
    fire.style.opacity = String(flame);
    fire.style.transform = 'scaleY(' + (.56 + flame * (.55 + .12 * Math.sin(elapsed * .075))) + ')';
  }
  function shrinkMoon() {
    moonFrame = 0;
    if (!landed) return;
    const page = document.scrollingElement || document.documentElement;
    const span = Math.max(1, page.scrollHeight - page.clientHeight);
    const ratio = clamp(page.scrollTop / span);
    // A retained Moon becomes smaller as you progress down the page, not larger.
    if (ratio >= .992) { reset(); return; }
    placeMoon(1 - .90 * ratio, moonRestOpacity * (1 - ratio), -Math.min(82, scene.clientHeight * .13) * ratio);
  }
  window.addEventListener('scroll', () => {
    if (landed && !moonFrame) moonFrame = requestAnimationFrame(shrinkMoon);
  }, { passive:true });
  for (const event of ['wheel', 'touchmove']) {
    window.addEventListener(event, () => { if (flight) reset(); }, { passive:true });
  }
  window.addEventListener('keydown', event => {
    if (flight && ['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) reset();
  });
  window.addEventListener('resize', () => {
    if (flight) { reset(); jump(0); if (keyboard) focusTop(); }
    else if (landed && !moonFrame) moonFrame = requestAnimationFrame(shrinkMoon);
  }, { passive:true });
  if (motion.addEventListener) motion.addEventListener('change', () => {
    if (!motion.matches) return;
    const active = !!flight;
    reset();
    if (active) { jump(0); if (keyboard) focusTop(); }
  });

  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (flight) return;
    keyboard = event.detail === 0;
    reset();
    if (motion.matches) { jump(0); if (keyboard) focusTop(); return; }

    const corner = link.getBoundingClientRect();
    const x = corner.left + corner.width / 2, y = corner.top + corner.height / 2;
    const scrollStart = window.scrollY;
    scene.hidden = false;
    placeMoon(1,0);
    const height = scene.clientHeight, width = scene.clientWidth;
    const cx = width / 2, cy = height / 2;
    // Point (32,57) is the base of the ship icon; the Moon's solid rim is 49 of its 128 units.
    const rim = cy - moon.getBoundingClientRect().height * 49 / 128;
    const seat = rim - 25 * flightScale + 1;
    const approachX = cx + Math.min(40, width * .12);
    const approachY = Math.max(42, seat - Math.min(84, height * .13));
    const rise = Math.min(1040, 680 + scrollStart * .12);
    const igniteEnd = 190, riseEnd = igniteEnd + rise, touchDown = riseEnd + 610;
    const dockStart = touchDown + 510, done = dockStart + 560;
    const start = performance.now();
    let announcedLanding = false;

    link.setAttribute('data-flight', '');
    setPhase('ignite');
    placeShip(x,y,iconScale,0,.65,0);
    cue('launch');

    function frame(now) {
      const elapsed = now - start;
      if (elapsed < igniteEnd) {
        const t = ease(clamp(elapsed / igniteEnd));
        placeShip(x - 6 * t, y - 14 * t, mix(iconScale,.89,t),-7 * t,.7 + .3 * t,elapsed);
      } else if (elapsed < riseEnd) {
        setPhase('ascent');
        const t = ease(clamp((elapsed - igniteEnd) / rise));
        jump(scrollStart * (1 - t));
        placeShip(curve(x - 6,x - Math.min(90,width*.24),approachX,t),
          curve(y - 14,y - height*.52,approachY,t),mix(.89,flightScale,t),
          -7 * (1 - t) - 27 * Math.sin(Math.PI * t),1,elapsed);
      } else if (elapsed < touchDown) {
        setPhase('descent');
        const t = clamp((elapsed - riseEnd) / (touchDown - riseEnd));
        if (window.scrollY !== 0) jump(0);
        const reveal = ease(clamp(t / .64));
        placeMoon(mix(.56,1,reveal),reveal);
        const drift = ease(clamp((t - .09) / .91));
        placeShip(mix(approachX,cx,drift),mix(approachY,seat,drift),flightScale,
          9 * Math.sin(Math.PI * t), (1 - ease(clamp((t - .15) / .77))) * .48,elapsed);
      } else if (elapsed < dockStart) {
        setPhase('landed');
        placeMoon(1,1);
        placeShip(cx,seat,flightScale,0,0,elapsed);
      } else {
        setPhase('return');
        const t = ease(clamp((elapsed - dockStart)/(done - dockStart)));
        placeMoon(1,mix(1,moonRestOpacity,t));
        placeShip(curve(cx,cx + Math.min(width * .33,120),x,t),
          curve(seat,seat - 45,y,t),mix(flightScale,iconScale,out(t)),24 * Math.sin(Math.PI * t),0,elapsed);
      }
      if (elapsed >= touchDown && !announcedLanding) { announcedLanding = true; cue('land'); }
      if (elapsed < done) flight = requestAnimationFrame(frame);
      else {
        flight = 0;
        landed = true;
        setPhase('rest');
        ship.style.opacity = '0';
        link.removeAttribute('data-flight');
        if (keyboard) focusTop();
      }
    }
    flight = requestAnimationFrame(frame);
  });
})();
