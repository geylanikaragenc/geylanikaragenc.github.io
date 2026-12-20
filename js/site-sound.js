/* Original synthesized themes and short interface sounds; no streams or media files. */
(() => {
  'use strict';
  const scopes=['site','tablet','phone'], masterKey='gk_global_audio_v2';
  const volumeKeys={site:'gk_site_sounds_v1',tablet:'gk_tablet_sounds_v1',phone:'gk_phone_sounds_v1'};
  const DEFAULT_VOLUME=22;
  const parseVolume=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(100,Number(v))):DEFAULT_VOLUME;
  function loadSound(scope){
    try {
      const v=JSON.parse(localStorage.getItem(volumeKeys[scope])||'{}');
      return {effects:v?.enabled===true,volume:v?.volume==null?DEFAULT_VOLUME:parseVolume(v.volume)};
    }catch {return {effects:false,volume:DEFAULT_VOLUME};}
  }
  const initial=Object.fromEntries(scopes.map(scope=>[scope,loadSound(scope)]));
  const volume=Object.fromEntries(scopes.map(scope=>[scope,initial[scope].volume]));
  const effectsEnabled=Object.fromEntries(scopes.map(scope=>[scope,initial[scope].effects]));
  let enabled=true;
  try {enabled=localStorage.getItem(masterKey)!=='off';}catch{}
  const Audio=window.AudioContext||window.webkitAudioContext;
  const scopeFor=node=>node?.closest?.('#tablet-dev')?'tablet':node?.closest?.('.cphone')?'phone':'site';
  const frames={tablet:document.querySelector('#tablet-dev'),phone:document.querySelector('#iletisim .cphone')};
  const screens={tablet:frames.tablet?.querySelector('.tb-screen'),phone:frames.phone?.querySelector('#cp-screen')};
  const cursor={site:0,tablet:0,phone:0},recent=[];
  let context,master,readyByGesture=false,suspended=false,resuming=null,pausing=null,run=null,last=-Infinity;
  const effects=new Set();
  const tones={
    tap:[[620,0,.045,.021]],scan:[[410,0,.07,.029],[560,.09,.085,.025]],
    unlock:[[540,0,.13,.028],[715,.075,.15,.027],[850,.17,.15,.018]],
    lock:[[460,0,.075,.023],[335,.075,.13,.02]],
    launch:[[245,0,.16,.045],[337,.08,.19,.035],[490,.18,.26,.028]],
    land:[[528,0,.15,.027],[660,.09,.25,.021]],
    notification:[[698,0,.12,.024],[875,.095,.15,.02]]
  };
  // MIDI pitch, duration in beats, optional quiet harmony. The three authored
  // phrases differ in contour, register, tempo and color; all include silence.
  const scores={
    site:{beat:.82,peak:.035,part:[
      [67,1,48],[69,1],[71,1],[76,1],[null,1],[74,1],[71,1],[69,1,50],
      [67,2],[64,1],[67,1],[72,1,48],[71,1],[67,2],[null,2],
      [64,1,52],[67,1],[69,2],[null,1],[67,1],[62,1,50],[64,2],[null,2]
    ]},
    tablet:{beat:.71,peak:.031,part:[
      [62,1,45],[65,1],[69,2],[67,1],[65,1],[null,1],[62,1,50],
      [64,1],[67,1],[72,2],[69,1],[67,1],[65,2,46],[null,2],
      [69,1],[72,1],[74,1],[72,1],[69,2,45],[67,1],[65,1],[62,2],[null,2]
    ]},
    phone:{beat:.78,peak:.033,part:[
      [79,1,53],[76,1],[74,1],[72,2],[null,1],[74,1],[76,1,48],
      [81,1],[79,1],[76,2],[74,1],[71,1],[72,2,53],[null,2],
      [76,1],[74,1],[72,1],[69,2,45],[null,1],[71,1],[72,2],[null,2]
    ]}
  };
  const frequency=midi=>440*2**((midi-69)/12);
  const active=()=>readyByGesture&&enabled&&!document.hidden&&!suspended;
  function fullyInUse(scope){
    const frame=frames[scope];
    if(!frame)return false;
    if(frame.hasAttribute('data-tb-fullscreen')||frame.hasAttribute('data-cp-fullscreen'))return true;
    const r=frame.getBoundingClientRect(),top=document.getElementById('bar')?.getBoundingClientRect().bottom||0;
    const shown=Math.min(innerHeight,r.bottom)-Math.max(top,r.top);
    return r.width>0&&shown>=Math.min(74,Math.max(1,r.height*.22));
  }
  const siteDialogs=[document.getElementById('site-auth'),document.getElementById('site-settings')].filter(Boolean);
  const wanted=()=>siteDialogs.some(dialog=>dialog.open)?'site':recent.findLast(fullyInUse)||'site';
  function enter(scope){
    if(scope==='site')recent.length=0;
    else {leave(scope,false);recent.push(scope);}
    syncTheme();
  }
  function leave(scope,update=true){
    const i=recent.indexOf(scope);
    if(i>=0)recent.splice(i,1);
    if(update)syncTheme();
  }
  function linkedScope(node){
    const link=node?.closest?.('a[href^="#"]');
    const path=link?.hash||'';
    if(/^#(?:tablet|blog|oyunlar|projeler|yetenekler|egitim|utility-[\w-]+)(?:[/]|$)/.test(path))return 'tablet';
    if(/^#(?:cp-screen|iletisim)(?:[/]|$)/.test(path))return 'phone';
    return null;
  }
  function tone(table,bus,note,start,duration,peak,shape='sine'){
    const osc=context.createOscillator(),env=context.createGain();
    osc.type=shape;osc.frequency.value=note;
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(Math.max(.0001,peak),start+Math.min(.05,duration*.28));
    env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(env).connect(bus);
    function cleanup(){
      try {osc.disconnect();env.disconnect();}catch{}
      table.delete(osc);
    }
    table.add(osc);osc.onended=cleanup;
    osc.start(start);osc.stop(start+duration+.012);
  }
  function stopOscillators(list){
    for(const osc of list){
      try {osc.stop();osc.disconnect();}catch{}
    }
    list.clear();
  }
  function stopTheme(){
    if(!run)return;
    const previous=run;run=null;
    clearTimeout(previous.timer);stopOscillators(previous.notes);
    try {previous.bus.disconnect();}catch{}
  }
  function queuePhrase(current) {
    if(run!==current||!active()||context.state!=='running')return;
    const score=scores[current.scope],now=context.currentTime;
    if(current.next<now)current.next=now+.04;
    const [lead,beats,bass]=score.part[cursor[current.scope]];
    const at=current.next,end=score.beat*beats;
    if(lead!==null){
      const weight=volume[current.scope]/100;
      tone(current.notes,current.bus,frequency(lead),at,end*.79,score.peak*weight,current.scope==='tablet'?'triangle':'sine');
      if(bass!==undefined)tone(current.notes,current.bus,frequency(bass),at,end*.94,.009*weight);
    }
    cursor[current.scope]=(cursor[current.scope]+1)%score.part.length;
    current.next=at+end;
    current.timer=setTimeout(()=>queuePhrase(current),Math.max(120,(current.next-context.currentTime-.08)*1000));
  }
  function syncTheme(){
    const scope=wanted();
    if(!active()||context?.state!=='running'||!volume[scope]){stopTheme();return;}
    if(run?.scope===scope)return;
    stopTheme(); // Disconnect the previous bus before the next theme is scheduled.
    const bus=context.createGain();bus.connect(master);
    run={scope,bus,notes:new Set(),next:context.currentTime+.055,timer:0};
    queuePhrase(run);
  }
  function arm(){
    if(!active()||!Audio||pausing)return;
    try{
      if(!context){
        context=new Audio();
        master=context.createGain();
        master.gain.value=1;master.connect(context.destination);
      }
      master.gain.value=1;
      if(context.state==='running'){syncTheme();return;}
      if(!resuming){
        resuming=Promise.resolve(context.resume()).then(syncTheme).catch(()=>{})
          .finally(()=>{resuming=null;if(!active())pause();});
      }
    }catch{}
  }
  function pause(){
    stopTheme();stopOscillators(effects);
    if(master)master.gain.value=0;
    if(context?.state==='running'&&!pausing){
      pausing=Promise.resolve(context.suspend()).catch(()=>{})
        .finally(()=>{pausing=null;if(active())arm();});
    }
  }
  function play(name,scope='site'){
    const notes=tones[name],weight=volume[scope]/100;
    if(!notes||!weight||!effectsEnabled[scope]||!active()||context?.state!=='running')return;
    const time=performance.now();
    if(time-last<(name==='tap'?120:57))return;
    last=time;
    const now=context.currentTime;
    for(const [note,delay,duration,peak] of notes){
      tone(effects,master,note,now+.025+delay,duration,peak*weight,name==='launch'?'triangle':'sine');
    }
  }
  function changed(scope){
    document.dispatchEvent(new CustomEvent('gk:sound-settings',{detail:{scope,enabled,volume:volume[scope]}}));
  }
  function setEnabled(value,scope='site',persist=true){
    enabled=value===true;
    if(persist){
      try{localStorage.setItem(masterKey,enabled?'on':'off');}catch{}
      // Keep the existing per-device effect and alarm preference. An explicit
      // re-enable on that device can still opt its short cues back in.
      if(enabled){effectsEnabled[scope]=true;saveEffectPreference(scope);}
    }
    if(enabled)arm();else pause();
    changed(scope);
  }
  function saveEffectPreference(scope){
    try{localStorage.setItem(volumeKeys[scope],JSON.stringify({enabled:effectsEnabled[scope],volume:volume[scope]}));}catch{}
  }
  function setVolume(value){
    volume.site=parseVolume(value);
    saveEffectPreference('site');
    if(run?.scope==='site')stopTheme();
    syncTheme();changed('site');
  }
  window.GKSoundControl=Object.freeze({
    get enabled(){return enabled;},
    get volume(){return volume.site;},
    setEnabled(value){setEnabled(value);},
    setVolume,
    enabledFor(scope){return scopes.includes(scope)&&enabled;},
    setEnabledFor(scope,value){if(scopes.includes(scope))setEnabled(value,scope);}
  });
  for(const button of document.querySelectorAll('[data-device-mute]')){
    const scope=button.dataset.deviceMute,frame=frames[scope]||document.documentElement;
    const paint=()=>{
      const en=(frame.lang||document.documentElement.lang).startsWith('en');
      const cue=en?(enabled?'Mute sound on all surfaces':'Turn on sound on all surfaces')
        :(enabled?'Her yerde sesi kapat':'Her yerde sesi aç');
      button.setAttribute('aria-label',cue);button.title=cue;button.setAttribute('aria-pressed',String(enabled));
    };
    button.addEventListener('click',event=>{
      if(!event.isTrusted)return;
      readyByGesture=true;
      if(document.hasFocus())suspended=false;
      if(!enabled)enter(scope);
      setEnabled(!enabled,scope);
      if(enabled)play('tap',scope);
    });
    document.addEventListener('gk:sound-settings',paint);
    new MutationObserver(paint).observe(frame,{attributeFilter:['lang']});
    paint();
  }
  function gesture(event,move=true){
    if(!event.isTrusted||event.repeat||event.metaKey||event.ctrlKey||event.altKey||event.target?.closest?.('[data-device-mute]'))return;
    readyByGesture=true;
    if(document.hasFocus())suspended=false;
    if(move&&!event.target.closest?.('#site-auth,#site-settings'))enter(linkedScope(event.target)||scopeFor(event.target));
    arm();
  }
  // Pointerup also covers browsers that grant activation only after a touch ends.
  document.addEventListener('pointerdown',event=>gesture(event),{capture:true,passive:true});
  document.addEventListener('pointerup',event=>gesture(event,false),{capture:true,passive:true});
  document.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '||event.key==='Tab')gesture(event,event.key!=='Tab');
  },true);
  document.addEventListener('click',event=>{
    if(!event.isTrusted||!event.target.closest)return;
    gesture(event);
    const scope=scopeFor(event.target);
    if(event.target.closest('#tb-lock .lk-fp,#cp-lock .lk-fp'))play('scan',scope);
    else if(event.target.closest('#tb-key,#cp-power')){play('lock',scope);leave(scope);}
    else if(event.target.closest('#tb-grid .tb-fold,#tf-grid .tf-app,.cphone .cp-act,.cphone .cp-widget,.tb-status-widget,.tb-side-rail'))play('tap',scope);
  },true);
  document.addEventListener('gk:audio-cue',e=>play(e.detail?.id,e.detail?.scope));
  const modalObserver=new MutationObserver(syncTheme);
  siteDialogs.forEach(dialog=>modalObserver.observe(dialog,{attributeFilter:['open']}));
  for(const scope of ['tablet','phone']){
    const screen=screens[scope];
    if(!screen)continue;
    let unlocked=screen.classList.contains('unlocked');
    new MutationObserver(()=>{
      const next=screen.classList.contains('unlocked');
      if(next&&!unlocked)play('unlock',scope);
      if(!next&&unlocked)leave(scope);
      unlocked=next;
    }).observe(screen,{attributeFilter:['class']});
  }
  let viewportCheck=0;
  const queueViewport=()=>{
    if(!active()||!recent.length||viewportCheck)return;
    viewportCheck=requestAnimationFrame(()=>{viewportCheck=0;syncTheme();});
  };
  window.addEventListener('scroll',queueViewport,{passive:true});
  window.addEventListener('resize',queueViewport,{passive:true});
  document.addEventListener('fullscreenchange',queueViewport);
  window.addEventListener('blur',()=>{suspended=true;pause();});
  window.addEventListener('focus',()=>{suspended=false;arm();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else {suspended=!document.hasFocus();arm();}});
  window.addEventListener('pagehide',()=>{suspended=true;pause();});
  window.addEventListener('pageshow',()=>{suspended=!document.hasFocus();arm();});
  window.addEventListener('storage',e=>{
    if(e.key===masterKey){setEnabled(e.newValue!=='off','site',false);return;}
    const scope=scopes.find(s=>volumeKeys[s]===e.key);
    if(!scope)return;
    const next=loadSound(scope),oldVolume=volume[scope];
    volume[scope]=next.volume;effectsEnabled[scope]=next.effects;
    if(run?.scope===scope&&oldVolume!==next.volume)stopTheme();
    syncTheme();changed(scope);
  });
})();
