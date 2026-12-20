/* Optional, short interface sounds. No media loads, autoplay, or tracking. */
(() => {
  const keys = {site:'gk_site_sounds_v1',tablet:'gk_tablet_sounds_v1',phone:'gk_phone_sounds_v1'};
  const DEFAULT_VOLUME = 22;
  const parseVolume = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(100, Number(v))) : DEFAULT_VOLUME;
  function settings(raw){
    try{const v=JSON.parse(raw||'{}');return {enabled:v.enabled===true,volume:v.volume==null?DEFAULT_VOLUME:parseVolume(v.volume)};}
    catch{return {enabled:false,volume:DEFAULT_VOLUME};}
  }
  const pref={};
  for(const scope of Object.keys(keys)){
    try{pref[scope]=settings(localStorage.getItem(keys[scope]));}catch{pref[scope]=settings();}
  }
  pref.site.enabled=false;
  const scopeFor = node => node?.closest?.('#tablet-dev')?'tablet':node?.closest?.('.cphone')?'phone':'site';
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
  function save(scope) {
    try { localStorage.setItem(keys[scope],JSON.stringify(pref[scope])); } catch (_) {}
    document.dispatchEvent(new CustomEvent('gk:sound-settings',{detail:{scope,...pref[scope]}}));
  }
  function arm() {
    if (!Object.values(pref).some(p=>p.enabled&&p.volume>0) || !Audio || document.hidden) return;
    try {
      if (!context) {
        context = new Audio();
        master = context.createGain();
        master.gain.value = 1;
        master.connect(context.destination);
      }
      if (context.state !== 'running') void context.resume().catch(() => {});
    } catch (_) {}
  }
  function play(name,scope='site') {
    const notes = tones[name], p=pref[scope];
    if (!notes || !p?.enabled || !p.volume || document.hidden || context?.state !== 'running') return;

    const now = performance.now();
    if (now - last < (name === 'tap' ? 120 : 57)) return;
    last = now;
    for (const [note,delay,duration,peak] of notes) {
      const osc = context.createOscillator(), envelope = context.createGain(), start = context.currentTime + .025 + delay;
      osc.type = name === 'launch' ? 'triangle' : 'sine';
      osc.frequency.value = note;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(Math.max(.0001,peak*p.volume/100), start + Math.min(.024,duration*.4));
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      osc.connect(envelope).connect(master);
      osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
      osc.start(start);
      osc.stop(start + duration + .012);
    }
  }
  function toggle(scope,value){if(!Object.hasOwn(pref,scope))return;pref[scope].enabled=value===true;save(scope);if(pref[scope].enabled)arm();}
  window.GKSoundControl = Object.freeze({
    get enabled() { return pref.site.enabled; },
    get volume() { return pref.site.volume; },
    setEnabled(value) { toggle('site',value); },
    setVolume(value) { pref.site.volume=parseVolume(value);save('site'); },
    enabledFor(scope) {return !!pref[scope]?.enabled;},
    setEnabledFor(scope,value) {toggle(scope,value);}
  });
  for(const button of document.querySelectorAll('[data-device-mute]')){
    const scope=button.dataset.deviceMute, frame=button.closest('#tablet-dev,.cphone');
    const paint=()=>{
      const on=!!pref[scope]?.enabled,en=frame.lang==='en';
      const cue=en?(on?'Sound on. Press to mute.':'Sound off. Press to turn on.'):(on?'Ses açık. Kapatmak için bas.':'Ses kapalı. Açmak için bas.');
      button.setAttribute('aria-label',cue);button.title=cue;button.setAttribute('aria-pressed',String(on));
    };
    button.addEventListener('click',()=>{toggle(scope,!pref[scope]?.enabled);paint();if(pref[scope]?.enabled)play('tap',scope);});
    document.addEventListener('gk:sound-settings',paint);
    new MutationObserver(paint).observe(frame,{attributeFilter:['lang']});
    paint();
  }
  document.addEventListener('pointerdown', arm,{capture:true,passive:true});
  document.addEventListener('keydown', event => { if (event.isTrusted && !event.repeat) arm(); },true);
  document.addEventListener('click', event => {
    if (!event.isTrusted || !event.target.closest) return;
    arm(); const scope=scopeFor(event.target);
    if (event.target.closest('#tb-lock .lk-fp,#cp-lock .lk-fp')) play('scan',scope);
    else if (event.target.closest('#tb-key,#cp-power')) play('lock',scope);
    else if (event.target.closest('#tb-grid .tb-fold,#tf-grid .tf-app,.cphone .cp-act,.cphone .cp-widget')) play('tap',scope);
  },true);
  document.addEventListener('gk:audio-cue', event => play(event.detail?.id,event.detail?.scope,event.detail?.kind));
  for (const target of document.querySelectorAll('#tablet-dev .tb-screen,#cp-screen')) {
    let unlocked = target.classList.contains('unlocked');
    new MutationObserver(() => {
      const next = target.classList.contains('unlocked');
      if (next && !unlocked) play('unlock',scopeFor(target));
      unlocked = next;
    }).observe(target,{attributes:true,attributeFilter:['class']});
  }
  window.addEventListener('storage', event => {
    const scope=Object.keys(keys).find(k=>keys[k]===event.key);
    if(!scope)return;
    pref[scope]=settings(event.newValue);
    document.dispatchEvent(new CustomEvent('gk:sound-settings',{detail:{scope,...pref[scope]}}));
  });
})();
