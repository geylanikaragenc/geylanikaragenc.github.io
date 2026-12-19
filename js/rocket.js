/* A back-to-top control with a decorative, interruptible flight. */
(() => {
  const link = document.getElementById('top-rocket');
  const top = document.getElementById('top');
  const scene = document.getElementById('rocket-scene');
  const moon = scene.querySelector('.rocket-moon');
  const ship = scene.querySelector('.rocket-flight');
  const fire = scene.querySelector('.rocket-fire');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const mix = (a, b, x) => a + (b - a) * x;
  let flight = 0, moonFrame = 0, landed = false;
  function syncLabel() {
    link.setAttribute('aria-label', document.documentElement.lang.startsWith('en') ? 'Fly back to the top' : 'Roketle başa dön');
  }
  syncLabel();
  new MutationObserver(syncLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  function clear() {
    cancelAnimationFrame(flight);
    cancelAnimationFrame(moonFrame);
    flight = moonFrame = 0;
    landed = false;
    scene.hidden = true;
    moon.style.opacity = '0';
    ship.style.opacity = '0';
    link.removeAttribute('data-flight');
  }
  function jump(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  function focusTop() {
    if (!top.hasAttribute('tabindex')) top.setAttribute('tabindex', '-1');
    top.focus({ preventScroll: true });
  }
  function hideMoonOnScroll() {
    moonFrame = 0;
    if (!landed) return;
    const p = clamp((window.scrollY - 16) / Math.max(180, innerHeight * .55));
    moon.style.opacity = String(1 - ease(p));
    moon.style.transform = 'translate(-50%,-50%) scale(' + (1 + p * .86) + ')';
    if (p === 1) clear();
  }
  window.addEventListener('scroll', () => {
    if (landed && !moonFrame) moonFrame = requestAnimationFrame(hideMoonOnScroll);
  }, { passive: true });
  for (const event of ['wheel', 'touchmove']) {
    window.addEventListener(event, () => { if (flight) clear(); }, { passive: true });
  }
  window.addEventListener('keydown', event => {
    if (flight && ['Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) clear();
  });
  if (motion.addEventListener) motion.addEventListener('change', () => {
    if (motion.matches) { const inFlight = !!flight; clear(); if (inFlight) jump(0); }
  });
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (flight) return;
    const keyboard = event.detail === 0;
    clear();
    if (motion.matches) { jump(0); if (keyboard) focusTop(); return; }
    const r = link.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const startScroll = window.scrollY;
    const travel = Math.min(1120, 740 + startScroll * .20);
    const start = performance.now();
    let landingSound = false;
    scene.hidden = false;
    document.dispatchEvent(new CustomEvent('gk:audio-cue', {detail:{id:'launch'}}));
    const landingY = cy - moon.getBoundingClientRect().height * .37 - 31;
    link.setAttribute('data-flight', '');
    function frame(now) {
      const elapsed = now - start;
      const lift = clamp(elapsed / 220);
      const onward = clamp((elapsed - 180) / travel);
      const settle = clamp((elapsed - 180 - travel - 130) / 410);
      const course = ease(onward), dock = ease(settle);
      const flame = (lift < 1 ? lift : onward < .80 ? 1 : clamp((1 - onward) / .20)) * (0.88 + Math.sin(elapsed * .071) * .12);
      const arc = Math.sin(onward * Math.PI) * Math.min(96, innerHeight * .17);
      const sx = mix(mix(x, cx, course), x, dock);
      const sy = mix(mix(y - 18 * Math.sin(onward * Math.PI) - 8 * lift, landingY, course) - arc, y, dock);
      const size = mix(.60 + .91 * ease(lift), .60, dock);
      const tilt = -28 * Math.sin(onward * Math.PI) * (1 - dock);
      ship.style.transform = 'translate(' + (sx - 32) + 'px,' + (sy - 32) + 'px) rotate(' + tilt + 'deg) scale(' + size + ')';
      ship.style.opacity = '1';
      fire.style.opacity = String(flame);
      fire.style.transform = 'scaleY(' + (.55 + flame * .60) + ')';
      const reveal = ease(clamp((onward - .54) / .46));
      moon.style.opacity = String(reveal);
      moon.style.transform = 'translate(-50%,-50%) scale(' + (.72 + .28 * reveal) + ')';
      jump(startScroll * (1 - course));
      if (onward === 1 && !landingSound) {
        landingSound = true;
        document.dispatchEvent(new CustomEvent('gk:audio-cue', {detail:{id:'land'}}));
      }
      if (settle < 1) flight = requestAnimationFrame(frame);
      else {
        flight = 0;
        landed = true;
        ship.style.opacity = '0';
        link.removeAttribute('data-flight');
        if (keyboard) focusTop();
      }
    }
    flight = requestAnimationFrame(frame);
  });
})();
