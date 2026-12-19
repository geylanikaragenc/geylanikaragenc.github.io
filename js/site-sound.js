/* Optional, short interface sounds. No media loads, autoplay, or tracking. */
(() => {
  const KEY = 'gk_site_sounds_v1';
  const DEFAULT_VOLUME = 22;
  const parseVolume = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(100, Number(v))) : DEFAULT_VOLUME;
  let enabled = false, volume = DEFAULT_VOLUME;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    enabled = saved.enabled === true;
    volume = saved.volume == null ? DEFAULT_VOLUME : parseVolume(saved.volume);
  } catch (_) { /* Memory fallback. */ }
  let context, master, last = -Infinity;
  const Audio = window.AudioContext || window.webkitAudioContext;
  const tones = {
    tap: [[620,0,.045,.021]],
    scan: [[410,0,.07,.029],[560,.09,.085,.025]],
    unlock: [[540,0,.13,.028],[715,.075,.15,.027],[850,.17,.15,.018]],
    lock: [[460,0,.075,.023],[335,.075,.13,.02]],
    launch: [[245,0,.16,.045],[337,.08,.19,.035],[490,.18,.26,.028]],
    land: [[528,0,.15,.027],[660,.09,.25,.021]],
    notification: [[698,0,.12,.024],[875,.095,.15,.02]]
  };
  function levels() {
    if (context && master) master.gain.setTargetAtTime(enabled ? volume / 100 : 0, context.currentTime, .02);
  }
  function save() {
    try { localStorage.setItem(KEY,JSON.stringify({enabled,volume})); } catch (_) { /* Memory fallback. */ }
    levels();
    document.dispatchEvent(new CustomEvent('gk:sound-settings',{detail:{enabled,volume}}));
  }
  function arm() {
    if (!enabled || volume <= 0 || !Audio || document.hidden) return;
    try {
      if (!context) {
        context = new Audio();
        master = context.createGain();
        master.gain.value = volume / 100;
        master.connect(context.destination);
      }
      if (context.state !== 'running') void context.resume().catch(() => {});
    } catch (_) {}
  }
  function play(name) {
    const notes = tones[name];
    if (!notes || !enabled || !volume || document.hidden || context?.state !== 'running') return;
    if (name === 'notification') {
      try { if (localStorage.getItem('gk_notifications') === 'off') return; } catch (_) {}
    }
    const now = performance.now();
    if (now - last < (name === 'tap' ? 120 : 57)) return;
    last = now;
    for (const [note,delay,duration,peak] of notes) {
      const osc = context.createOscillator(), envelope = context.createGain(), start = context.currentTime + .025 + delay;
      osc.type = name === 'launch' ? 'triangle' : 'sine';
      osc.frequency.value = note;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(peak, start + Math.min(.024,duration*.4));
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      osc.connect(envelope).connect(master);
      osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
      osc.start(start);
      osc.stop(start + duration + .012);
    }
  }
  window.GKSoundControl = Object.freeze({
    get enabled() { return enabled; },
    get volume() { return volume; },
    setEnabled(value) { enabled = value === true; save(); if (enabled) arm(); },
    setVolume(value) { volume = parseVolume(value); save(); }
  });
  document.addEventListener('pointerdown', arm,{capture:true,passive:true});
  document.addEventListener('keydown', event => { if (event.isTrusted && !event.repeat) arm(); },true);
  document.addEventListener('click', event => {
    if (!event.isTrusted || !event.target.closest) return;
    arm();
    if (event.target.closest('#tb-lock .lk-fp,#cp-lock .lk-fp')) play('scan');
    else if (event.target.closest('#tb-lockbtn,#cp-home-lock')) play('lock');
    else if (event.target.closest('#tb-grid .tb-fold,#tf-grid .tf-app,.cphone .cp-act')) play('tap');
  },true);
  document.addEventListener('gk:audio-cue', event => play(event.detail?.id));
  for (const target of document.querySelectorAll('#tablet-dev .tb-screen,#cp-screen')) {
    let unlocked = target.classList.contains('unlocked');
    new MutationObserver(() => {
      const next = target.classList.contains('unlocked');
      if (next && !unlocked) play('unlock');
      unlocked = next;
    }).observe(target,{attributes:true,attributeFilter:['class']});
  }
  window.addEventListener('storage', event => {
    if (event.key !== KEY) return;
    try {
      const saved = JSON.parse(event.newValue || '{}');
      enabled = saved.enabled === true;
      volume = saved.volume == null ? DEFAULT_VOLUME : parseVolume(saved.volume);
      levels();
      document.dispatchEvent(new CustomEvent('gk:sound-settings',{detail:{enabled,volume}}));
    } catch (_) {}
  });
})();
