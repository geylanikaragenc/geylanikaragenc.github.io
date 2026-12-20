(() => {
  const KEY = 'gk_productivity_time_v1';
  const scope=()=>window.GKAccountState?window.GKAccountState.scope(): 'device';
  const member=key=>typeof key==='string'&&key!==''&&key!=='device'&&key!=='loading'&&key!=='unknown';
  const list=(value,max)=>Array.isArray(value)?value.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).slice(0,max):[];
  const text=(v,limit=80)=>typeof v==='string'?v.slice(0,limit):'';
  const alarmData=(alarms)=>list(alarms,30).filter(a=>typeof a.id==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)).map(a=>({
    id:a.id,time:a.time,label:text(a.label),enabled:a.enabled===true,locale:a.locale==='en'?'en':'tr',scope:a.scope==='phone'?'phone':'tablet'
  }));
  const eventData=(events)=>list(events,200).filter(e=>typeof e.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.day)).map(e=>({
    id:e.id,day:e.day,title:text(e.title),time:typeof e.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)?e.time:''
  }));
  function readDevice() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
  function read(key) {
    const legacy=key==='device'?readDevice():{},cloud=member(key)?window.GKAccountState:null;
    const clock=cloud?.get('clock','data',{})||legacy,calendar=cloud?.get('calendar','data',[])||legacy.events;
    const savedAlarms=alarmData(clock.alarms);
    if(key==='device'){
      for(const a of savedAlarms)a.next=legacy.alarms?.find?.(old=>old?.id===a.id)?.next;
    }
    return {
      alarms:savedAlarms,events:eventData(calendar),
      stopwatch:{run:Number(legacy.stopwatch?.run)||0,total:Number(legacy.stopwatch?.total)||0,
        laps:Array.isArray(legacy.stopwatch?.laps)?legacy.stopwatch.laps.filter(Number.isFinite).slice(0,50):[]},
      timer:{end:Number(legacy.timer?.end)||0,left:Number(legacy.timer?.left)||0,locale:legacy.timer?.locale,scope:legacy.timer?.scope,span:Number(legacy.timer?.span)||0},
      zones:Array.isArray(clock.zones)?clock.zones.filter(x=>typeof x==='string').slice(0,9):[]
    };
  }
  let stateScope=scope(),state=read(stateScope);
  function save(part) {
    const stored=store(part);
    if(part!=='calendar'&&(stored||!part))scheduleAlerts();
    return stored;
  }
  function store(part) {
    if(scope()!==stateScope)return false;
    try {
      if(stateScope==='device')localStorage.setItem(KEY,JSON.stringify(state));
      else if(member(stateScope)&&part==='clock')return window.GKAccountState.set('clock','data',{alarms:alarmData(state.alarms),zones:state.zones.slice()})!==false;
      else if(member(stateScope)&&part==='calendar')return window.GKAccountState.set('calendar','data',eventData(state.events))!==false;
      return true;
    }catch(_){return false;}
  }
  const loading=key=>!member(key)&&key!=='device';
  const strings={
    tr:{clock:'Saat',calendar:'Takvim',alarms:'Alarmlar',stopwatch:'Kronometre',timer:'Sayaç',world:'Dünya saati',
      local:'Yerel saat',alarmTime:'Alarm saati',alarmName:'Alarm adı',optional:'İsteğe bağlı',addAlarm:'Alarm ekle',
      alarmNote:'Alarmlar her gün yerel saatte çalar. Site sekmesi kapalıyken çalışmaz; arka planda gecikebilir.',
      timerNote:'Sayaç sekme açıkken bildirim verir. Site sesleri kapalıysa veya tarayıcı sesi engellerse ekranda uyarı görünür.',
      alarm:'Alarm',ready:'Saat geldi',timerDone:'Sayaç tamamlandı',edit:'Düzenle',remove:'Sil',on:'Açık',off:'Kapalı',
      save:'Kaydet',cancel:'Vazgeç',emptyAlarm:'Henüz alarm yok.',start:'Başlat',pause:'Duraklat',reset:'Sıfırla',lap:'Tur',laps:'Turlar',
      minutes:'Dakika',seconds:'Saniye',invalidTimer:'En az bir saniye gir.',city:'Şehir seç',addCity:'Şehir ekle',
      cityEmpty:'Henüz şehir eklenmedi.',today:'Bugün',prev:'Önceki ay',next:'Sonraki ay',selectDate:'Tarih seç',
      dayEvents:'Günün etkinlikleri',emptyEvents:'Bu tarihte etkinlik yok.',eventTitle:'Etkinlik adı',eventTime:'Saat',
      addEvent:'Etkinlik ekle',allDay:'Tüm gün',dismiss:'Kapat',limit:'Kayıt sınırına ulaşıldı.',required:'Bu alanı doldur.',
      newAlarm:'Yeni alarm',newEvent:'Yeni etkinlik',addZone:'Yeni şehir',custom:'Süreyi seç',featured:'Yerel zaman',sound:'Alarm ve sayaç sesi',calendarNote:'Doğrulanmış hesapla etkinlikler hesabına kaydedilir. Harici takvimlere bağlanılmaz.',loading:'Hesap verileri yükleniyor…',saveError:'Değişiklik kaydedilemedi. Yeniden dene.'},
    en:{clock:'Clock',calendar:'Calendar',alarms:'Alarms',stopwatch:'Stopwatch',timer:'Timer',world:'World clock',
      local:'Local time',alarmTime:'Alarm time',alarmName:'Alarm label',optional:'Optional',addAlarm:'Add alarm',
      alarmNote:'Alarms repeat daily in local time. They do not work when the site tab is closed and may be delayed in the background.',
      timerNote:'The timer alerts while the tab is open. If site sounds are off or the browser blocks audio, an on-screen alert still appears.',
      alarm:'Alarm',ready:'It’s time',timerDone:'Timer finished',edit:'Edit',remove:'Delete',on:'On',off:'Off',
      save:'Save',cancel:'Cancel',emptyAlarm:'No alarms yet.',start:'Start',pause:'Pause',reset:'Reset',lap:'Lap',laps:'Laps',
      minutes:'Minutes',seconds:'Seconds',invalidTimer:'Enter at least one second.',city:'Choose city',addCity:'Add city',
      cityEmpty:'No cities added yet.',today:'Today',prev:'Previous month',next:'Next month',selectDate:'Select date',
      dayEvents:'Events for this day',emptyEvents:'No events on this date.',eventTitle:'Event title',eventTime:'Time',
      addEvent:'Add event',allDay:'All day',dismiss:'Dismiss',limit:'You’ve reached the record limit.',required:'Fill in this field.',
      newAlarm:'New alarm',newEvent:'New event',addZone:'New city',custom:'Choose duration',featured:'Local time',sound:'Alarm and timer sound',calendarNote:'Events are saved to your verified account. No external calendar is connected.',loading:'Loading account data…',saveError:'The change was not saved. Try again.'}
  };
  const zones={
    'Europe/Istanbul':['İstanbul','Istanbul'],'Europe/London':['Londra','London'],'Europe/Berlin':['Berlin','Berlin'],
    'America/New_York':['New York','New York'],'America/Los_Angeles':['Los Angeles','Los Angeles'],
    'Asia/Tokyo':['Tokyo','Tokyo'],'Asia/Dubai':['Dubai','Dubai'],'Asia/Singapore':['Singapur','Singapore'],
    'Australia/Sydney':['Sidney','Sydney']
  };
  const lang=x=>x==='en'?'en':'tr';
  const intl=x=>lang(x)==='en'?'en-GB':'tr-TR';
  const tr=(locale,key)=>strings[lang(locale)][key];
  const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const btn=(text,fn,cls='gkt-btn')=>{const e=node('button',cls,text);e.type='button';if(fn)e.addEventListener('click',fn);return e;};
  const field=(type,label,opts={})=>{const wrap=node('label','gkt-field'), e=Object.assign(node('input'),{type,...opts});wrap.append(node('span','',label),e);return [wrap,e];};
  const submit=text=>Object.assign(btn(text,null,'gkt-btn gkt-primary'),{type:'submit'});
  const two=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
  const userText=s=>String(s||'').trim().slice(0,80);
  const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  const timeFormatters=new Map();
  function formatter(locale,kind,zone) {
    const key=locale+':'+kind+':'+(zone||'');
    if(!timeFormatters.has(key)){
      const opts=kind==='time'?{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}
        :kind==='world-date'?{weekday:'short',month:'short',day:'numeric'}:{weekday:'long',month:'long',day:'numeric'};
      timeFormatters.set(key,new Intl.DateTimeFormat(intl(locale),{...opts,...(zone?{timeZone:zone}:{})}));
    }
    return timeFormatters.get(key);
  }
  const writeText=(element,value)=>{if(element.textContent!==value)element.textContent=value;};
  const fmtDuration=(ms,centi=false)=>{
    const n=Math.max(0,ms), s=centi?Math.floor(n/1000):Math.ceil(n/1000);
    const h=Math.floor(s/3600), m=Math.floor(s%3600/60);
    return (h?two(h)+':':'')+two(m)+':'+two(s%60)+(centi?'.'+two(Math.floor(n%1000/10)):'');
  };
  const knownTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  function nextAlarm(time, now=Date.now()) {
    if(!knownTime(time))return 0;
    const d=new Date(now), [h,m]=time.split(':').map(Number);
    d.setHours(h,m,0,0);if(d.getTime()<=now){d.setDate(d.getDate()+1);d.setHours(h,m,0,0);}
    return d.getTime();
  }
  let notices;
  function notify(locale,title,description,scope='tablet') {
    if(!document.body)return;
    if(!notices){notices=node('div','gkt-notices');document.body.append(notices);}
    const card=node('section','gkt-notice'), copy=node('div','gkt-notice-copy');
    copy.setAttribute('role','alert');copy.append(node('b','',title));if(description)copy.append(node('p','',description));
    card.append(copy,btn(tr(locale,'dismiss'),()=>card.remove()));notices.append(card);
    while(notices.children.length>5)notices.firstElementChild.remove();
    document.dispatchEvent(new CustomEvent('gk:audio-cue',{detail:{id:'notification',scope}}));
  }
  const changeSubscribers=new Set(),reloadSubscribers=new Set();
  function swapScope(force=false) {
    const next=scope();
    if(!force&&next===stateScope)return;
    const previous=stateScope,old=state,incoming=read(next);
    const signature=x=>JSON.stringify([alarmData(x.alarms),x.events,x.zones]);
    if(next===previous&&signature(old)===signature(incoming))return;
    stateScope=next;state=incoming;
    // A same-account refresh updates its saved settings without stopping its live session.
    if(next===previous&&member(next)){
      state.timer=old.timer;state.stopwatch=old.stopwatch;
      for(const a of state.alarms){
        const earlier=old.alarms.find(v=>v.id===a.id&&v.enabled===a.enabled&&v.time===a.time);
        if(earlier)a.next=earlier.next;
      }
    }else notices?.replaceChildren();
    reloadSubscribers.forEach(render=>render());
  }
  let alarmWake;
  function scheduleAlerts() {
    clearTimeout(alarmWake);alarmWake=undefined;
    if(loading(stateScope))return;
    const now=Date.now(),next=state.alarms.reduce((at,a)=>{
      if(!a.enabled||!knownTime(a.time))return at;
      if(!Number.isFinite(a.next)||a.next<=0)a.next=nextAlarm(a.time,now);
      return Math.min(at,a.next);
    },state.timer.end||Infinity);
    if(Number.isFinite(next))alarmWake=setTimeout(due,Math.min(60000,Math.max(0,next-now)));
  }
  document.addEventListener('gk:account-state',()=>{swapScope(true);due();});
  function due() {
    swapScope();
    if(loading(stateScope)){scheduleAlerts();return;}
    const now=Date.now();let changed=false,timerExpired=false;
    for(const a of state.alarms){
      if(!knownTime(a.time)||!a.enabled)continue;
      if(!Number.isFinite(a.next)||a.next<=0){a.next=nextAlarm(a.time,now);changed=true;continue;}
      if(now>=a.next){
        if(now-a.next<120000)notify(a.locale,tr(a.locale,'alarm'),a.label||a.time,a.scope);
        a.next=nextAlarm(a.time,now);changed=true;
      }
    }
    if(state.timer.end && state.timer.end<=now){
      state.timer.end=state.timer.left=state.timer.span=0;timerExpired=changed=true;
      notify(state.timer.locale,tr(state.timer.locale,'timerDone'),null,state.timer.scope);
    }
    if(changed)store();
    scheduleAlerts();
    if(timerExpired)for(const update of changeSubscribers)update();
  }
  // Keep deadline alerts independent of the visible clock. With no active alarm
  // or countdown there is no periodic work at all.
  due();
  window.addEventListener('pageshow',due);
  window.addEventListener('focus',due);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)due();});

  function analog() {
    const dial=node('div','gkt-dial');dial.setAttribute('aria-hidden','true');
    for(let i=0;i<60;i++){
      const tick=node('span','gkt-dial-tick'+(i%5?'':' gkt-dial-major'));
      tick.style.setProperty('--tick',i*6+'deg');dial.append(tick);
    }
    ['12','3','6','9'].forEach((n,i)=>{const label=node('span','gkt-dial-number',n);label.dataset.quarter=i;dial.append(label);});
    const hands=['hour','minute','second'].map(kind=>node('span','gkt-hand gkt-hand-'+kind));
    dial.append(...hands,node('span','gkt-dial-pivot'));
    return {dial, draw(d){const h=d.getHours()%12, m=d.getMinutes(), sec=d.getSeconds();
      [h*30+m/2,m*6+sec/10,sec*6].forEach((a,i)=>hands[i].style.setProperty('--hand',a+'deg'));}};
  }
  function ring(count){
    const dial=node('div','gkt-ring'), face=node('div','gkt-ring-face');
    face.append(count);dial.append(face);return dial;
  }
  const closeOnEscape=(scope,fn)=>scope.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.stopPropagation();event.preventDefault();fn();}
  });
  function buildClock(root,locale) {
    const soundScope=root.closest('.cphone')?'phone':'tablet';
    const t=k=>tr(locale,k), app=node('section','gkt gkt-clock');
    const navigation=node('div','gkt-tabs');
    navigation.setAttribute('role','group');navigation.setAttribute('aria-label',t('clock'));
    const pane=node('div','gkt-panel'), heading=node('h2','gkt-title',t('clock'));
    let active='alarms', alarmId, addAlarm=false, customTimer=false, addZone=false, updateView=()=>{}, repaint=()=>{};
    const alert=node('p','gkt-error');alert.setAttribute('aria-live','polite');
    const tabs={};let displayWake;
    function paintVisible() {
      clearTimeout(displayWake);displayWake=undefined;
      if(document.hidden||!app.isConnected)return;
      repaint();
      if(active==='stopwatch'&&!state.stopwatch.run)return;
      if(active==='timer'&&!state.timer.end)return;
      const pace=active==='stopwatch'?50:active==='timer'?250:1000;
      displayWake=setTimeout(paintVisible,pace-Date.now()%pace);
    }
    function draw(focusTarget) {
      for(const [k,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(k===active));
      pane.replaceChildren();repaint=()=>{};alert.textContent='';
      if(active==='alarms')drawAlarms();
      if(active==='stopwatch')drawStopwatch();
      if(active==='timer')drawTimer();
      if(active==='world')drawWorld();
      paintVisible();
      if(focusTarget)pane.querySelector(focusTarget)?.focus();
    }
    for(const k of ['alarms','stopwatch','timer','world']){
      tabs[k]=btn(t(k),()=>{active=k;alarmId=null;addAlarm=customTimer=addZone=false;draw();},'gkt-btn');
      navigation.append(tabs[k]);
    }
    app.append(heading,navigation,pane,alert);root.replaceChildren(app);
    function drawAlarms() {
      const current=state.alarms.find(a=>a.id===alarmId);
      const summary=node('div','gkt-summary gkt-feature'), clock=node('b','gkt-counter');
      const copy=node('div','gkt-feature-copy'), date=node('span','gkt-note'), face=analog();
      copy.append(node('span','gkt-feature-tag',t('featured')),clock,date);
      summary.append(copy,face.dial);
      const timeFmt=formatter(locale,'time'),dateFmt=formatter(locale,'long-date');let lastDay;
      repaint=()=>{
        const now=new Date(),day=iso(now);
        face.draw(now);writeText(clock,timeFmt.format(now));
        if(day!==lastDay){lastDay=day;writeText(date,dateFmt.format(now));}
      };
      const bar=node('div','gkt-panel-head');
      const barTitle=node('h3','gkt-sub',t('alarms'));
      const newAlarm=btn('+ '+t('newAlarm'),()=>{addAlarm=true;alarmId=null;draw('input[type=time]');},'gkt-btn gkt-primary gkt-create');
      bar.append(barTitle,newAlarm);
      const form=node('form','gkt-sheet gkt-form');
      const [timeLabel,time]=field('time',t('alarmTime'),{required:true,value:current?.time||''});
      const [nameLabel,name]=field('text',t('alarmName'),{maxLength:80,value:current?.label||'',placeholder:t('optional')});
      const actions=node('div','gkt-actions');actions.append(submit(t(current?'save':'addAlarm')));
      const cancel=()=>{addAlarm=false;alarmId=null;draw('.gkt-create');};
      actions.append(btn(t('cancel'),cancel));closeOnEscape(form,cancel);
      form.append(node('h4','gkt-sub',t(current?'edit':'newAlarm')),timeLabel,nameLabel,actions);
      form.addEventListener('submit',e=>{
        e.preventDefault();if(!knownTime(time.value))return;
        if(!current&&state.alarms.length>=30){alert.textContent=t('limit');return;}
        const entry={id:current?.id||uid(),time:time.value,label:userText(name.value),enabled:current?.enabled??true,next:nextAlarm(time.value),locale,scope:soundScope};
        const before=state.alarms.slice();
        if(current)state.alarms[state.alarms.indexOf(current)]=entry;else state.alarms.push(entry);
        if(!save('clock')){state.alarms=before;alert.textContent=t('saveError');return;}
        addAlarm=false;alarmId=null;draw('.gkt-create');
      });
      const list=node('div','gkt-list');
      for(const a of state.alarms.filter(a=>knownTime(a.time)).sort((a,b)=>a.time.localeCompare(b.time))){
        const row=node('div','gkt-item gkt-alarm-row'), nameLine=node('span','gkt-item-copy');
        nameLine.append(node('b','',a.time));if(a.label)nameLine.append(node('small','',a.label));
        const controls=node('div','gkt-actions');
        const toggle=btn(t(a.enabled?'on':'off'),()=>{
          const before={...a};
          a.enabled=!a.enabled;
          if(a.enabled){a.next=nextAlarm(a.time);a.locale=locale;}
          if(!save('clock')){Object.assign(a,before);alert.textContent=t('saveError');return;}toggle.textContent=t(a.enabled?'on':'off');toggle.setAttribute('aria-pressed',String(a.enabled));
        });
        toggle.setAttribute('aria-pressed',String(!!a.enabled));
        toggle.setAttribute('aria-label',a.time+' · '+t('alarm'));
        controls.append(toggle,btn(t('edit'),()=>{alarmId=a.id;draw('input[type=time]');}),
          btn(t('remove'),()=>{const before=state.alarms;state.alarms=before.filter(item=>item!==a);if(!save('clock')){state.alarms=before;alert.textContent=t('saveError');return;}alarmId=null;addAlarm=false;draw('.gkt-create');}));
        row.append(nameLine,controls);list.append(row);
      }
      if(!list.children.length)list.append(node('p','gkt-note',t('emptyAlarm')));
      pane.append(summary,bar);if(current||addAlarm)pane.append(form);pane.append(list,node('p','gkt-note',t('alarmNote')));
    }
    function drawStopwatch() {
      const s=state.stopwatch, count=node('output','gkt-counter'), actions=node('div','gkt-actions');
      count.setAttribute('role','timer');count.setAttribute('aria-live','off');count.setAttribute('aria-label',t('stopwatch'));
      const value=()=>s.total+(s.run?Math.max(0,Date.now()-s.run):0);
      const face=ring(count);
      repaint=()=>{const ms=value();count.textContent=fmtDuration(ms,true);face.style.setProperty('--gkt-fill',ms%60000/600+'%');};
      actions.append(btn(t(s.run?'pause':'start'),()=>{
        if(s.run){s.total=value();s.run=0;}else s.run=Date.now();save();draw('.gkt-actions button');
      },'gkt-btn gkt-primary'));
      const lap=btn(t('lap'),()=>{if(s.run&&s.laps.length<50){s.laps.push(value());save();draw('.gkt-lap');}},'gkt-btn gkt-lap');
      lap.disabled=!s.run||s.laps.length>=50;
      actions.append(lap,btn(t('reset'),()=>{s.total=s.run=0;s.laps=[];save();draw('.gkt-actions button');}));
      const list=node('ol','gkt-list gkt-laps');
      s.laps.forEach((value,i)=>list.append(node('li','gkt-item',t('lap')+' '+(i+1)+' · '+fmtDuration(value,true)+' · +'+fmtDuration(value-(s.laps[i-1]||0),true))));
      const label=node('h3','gkt-sub',t('laps'));
      pane.append(face,actions);
      if(s.laps.length)pane.append(label,list);
    }
    function drawTimer() {
      const s=state.timer, count=node('output','gkt-counter');
      count.setAttribute('role','timer');count.setAttribute('aria-live','off');count.setAttribute('aria-label',t('timer'));
      const current=()=>s.end?Math.max(0,s.end-Date.now()):s.left;
      const face=ring(count);
      repaint=()=>{const ms=current();writeText(count,fmtDuration(ms));face.style.setProperty('--gkt-fill',Math.min(100,100*ms/(s.span||ms||1))+'%');};
      const actions=node('div','gkt-actions');
      const start=duration=>{
        s.end=Date.now()+duration;s.left=0;s.span=duration;s.locale=locale;s.scope=soundScope;
        customTimer=false;save();draw('.gkt-actions button');
      };
      pane.append(face);
      if(s.end||s.left){
        actions.append(btn(t(s.end?'pause':'start'),()=>{
          if(s.end){s.left=current();s.end=0;}else{s.end=Date.now()+s.left;s.left=0;s.locale=locale;s.scope=soundScope;}
          save();draw('.gkt-actions button');
        },'gkt-btn gkt-primary'),
        btn(t('reset'),()=>{s.end=s.left=s.span=0;save();draw('.gkt-custom');}));
        pane.append(actions);
      }else{
        const presets=node('div','gkt-presets');
        for(const mins of [1,5,15,25])presets.append(btn(mins+' '+(locale==='tr'?'dk':'min'),()=>start(mins*60000)));
        presets.append(btn(t('custom'),()=>{customTimer=true;draw('input');},'gkt-btn gkt-custom'));
        pane.append(presets);
        if(customTimer){
          const form=node('form','gkt-sheet gkt-form');
          const [ml,m]=field('number',t('minutes'),{min:'0',max:'999',step:'1',value:'5',inputMode:'numeric'});
          const [sl,sec]=field('number',t('seconds'),{min:'0',max:'59',step:'1',value:'0',inputMode:'numeric'});
          const box=node('div','gkt-cols');box.append(ml,sl);
          const reset=node('div','gkt-actions'),cancel=()=>{customTimer=false;draw('.gkt-custom');};
          reset.append(submit(t('start')),btn(t('cancel'),cancel));closeOnEscape(form,cancel);
          form.append(box,reset);
          form.addEventListener('submit',e=>{
            e.preventDefault();
            const duration=(Number(m.value)*60+Number(sec.value))*1000;
            if(!Number.isFinite(duration)||duration<1000){alert.textContent=t('invalidTimer');m.focus();return;}
            start(duration);
          });
          pane.append(form);
        }
      }
      pane.append(node('p','gkt-note',t('timerNote')));
    }
    function drawWorld() {
      const list=node('div','gkt-world-deck'), times=[];
      const box=(name,z)=>{
        const row=node('div','gkt-world-card'), label=node('span','gkt-item-copy'), time=node('b','gkt-world-time');
        const offset=node('small','gkt-note');label.append(node('span','gkt-feature-tag',name),time,offset);
        times.push([time,formatter(locale,'time',z),offset,formatter(locale,'world-date',z)]);row.append(label);
        if(z)row.append(btn(t('remove'),()=>{const before=state.zones;state.zones=before.filter(x=>x!==z);if(!save('clock')){state.zones=before;alert.textContent=t('saveError');return;}draw('.gkt-new-zone');}));
        list.append(row);
      };
      box(t('local'));for(const z of state.zones)if(zones[z])box(zones[z][locale==='en'?1:0],z);
      const form=node('form','gkt-card gkt-form'), lab=node('label','gkt-field'), select=node('select');
      lab.append(node('span','',t('city')),select);
      for(const [z,names] of Object.entries(zones))if(!state.zones.includes(z)){
        const opt=node('option','',names[locale==='en'?1:0]);opt.value=z;select.append(opt);
      }
      const add=submit(t('addCity'));add.disabled=!select.options.length;select.disabled=add.disabled;
      const cancel=()=>{addZone=false;draw('.gkt-new-zone');};
      const worldActions=node('div','gkt-actions');worldActions.append(add,btn(t('cancel'),cancel));closeOnEscape(form,cancel);
      form.className='gkt-sheet gkt-form';form.append(lab,worldActions);
      form.addEventListener('submit',e=>{e.preventDefault();if(zones[select.value]&&!state.zones.includes(select.value)){state.zones.push(select.value);if(!save('clock')){state.zones.pop();alert.textContent=t('saveError');return;}addZone=false;draw('.gkt-new-zone');}});
      const create=btn('+ '+t('addZone'),()=>{addZone=true;draw('select');},'gkt-btn gkt-primary gkt-new-zone');
      create.disabled=!select.options.length;
      pane.append(list,create);if(addZone)pane.append(form);
      repaint=()=>{const now=new Date();for(const [value,timeFmt,offset,dateFmt] of times){
        writeText(value,timeFmt.format(now));writeText(offset,dateFmt.format(now));
      }};
    }
    updateView=()=>{if(active==='timer')draw();};
    changeSubscribers.add(updateView);
    draw();
    document.addEventListener('visibilitychange',paintVisible);
    return ()=>{clearTimeout(displayWake);document.removeEventListener('visibilitychange',paintVisible);changeSubscribers.delete(updateView);};
  }

  function buildCalendar(root,locale) {
    const t=k=>tr(locale,k), app=node('section','gkt gkt-calendar');
    let selected=new Date(),month=new Date(selected.getFullYear(),selected.getMonth(),1), editing, composing=false;
    const heading=node('h2','gkt-title',t('calendar'));
    const contents=node('div','gkt-panel');app.append(heading,contents);root.replaceChildren(app);
    const formats=new Map();
    const dateFmt=(date,o)=>{
      const key=JSON.stringify(o);
      if(!formats.has(key))formats.set(key,new Intl.DateTimeFormat(intl(locale),o));
      return formats.get(key).format(date);
    };
    function draw(focusSelector) {
      contents.replaceChildren();
      const head=node('div','gkt-month');
      const prev=btn('‹',()=>move(-1,'[data-prev]')), next=btn('›',()=>move(1,'[data-next]'));
      prev.dataset.prev='';next.dataset.next='';
      prev.setAttribute('aria-label',t('prev'));next.setAttribute('aria-label',t('next'));
      const monthName=node('b','',dateFmt(month,{month:'long',year:'numeric'}));
      monthName.setAttribute('aria-live','polite');head.append(prev,monthName,next);
      const today=btn(t('today'),()=>{selected=new Date();month=new Date(selected.getFullYear(),selected.getMonth(),1);editing=null;composing=false;draw('[data-today]');});today.dataset.today='';
      const [pickLabel,pick]=field('date',t('selectDate'),{value:iso(selected),min:'1900-01-01',max:'2100-12-31'});
      pick.addEventListener('change',()=>{
        if(!/^\d{4}-\d{2}-\d{2}$/.test(pick.value)||!pick.checkValidity())return;
        const [y,m,d]=pick.value.split('-').map(Number);choose(new Date(y,m-1,d),'.gkt-calendar-picker summary');
      });
      const bar=node('div','gkt-calendar-tools'), picker=node('details','gkt-calendar-picker'), go=node('summary','gkt-btn',t('selectDate'));
      picker.append(go,pickLabel);bar.append(today,picker);
      const days=node('div','gkt-days');
      for(let i=0;i<7;i++)days.append(node('span','gkt-weekday',dateFmt(new Date(2024,0,1+i),{weekday:'short'})));
      const first=(month.getDay()+6)%7, count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(), selectedIso=iso(selected);
      for(let i=0;i<first;i++)days.append(node('span','gkt-blank'));
      const todayIso=iso(new Date());
      for(let d=1;d<=count;d++){
        const date=new Date(month.getFullYear(),month.getMonth(),d), ref=iso(date), cell=btn(String(d),()=>choose(date,'[data-day="'+ref+'"]'),'gkt-day');
        cell.dataset.day=ref;
        cell.setAttribute('aria-pressed',String(ref===selectedIso));
        cell.setAttribute('aria-label',dateFmt(date,{dateStyle:'full'}));
        if(ref===todayIso)cell.setAttribute('aria-current','date');
        if(state.events.some(x=>x.day===ref))cell.classList.add('has-events');
        cell.addEventListener('keydown',e=>{
          const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
          if(!step)return;
          e.preventDefault();const nextDate=new Date(date);nextDate.setDate(date.getDate()+step);
          choose(nextDate,'[data-day="'+iso(nextDate)+'"]');
        });
        days.append(cell);
      }
      const current=state.events.find(x=>x.id===editing && x.day===selectedIso);
      const agenda=node('section','gkt-agenda'), monthPane=node('section','gkt-month-pane'), layout=node('div','gkt-calendar-layout');
      const eventsHeading=node('h3','gkt-sub',t('dayEvents')+' · '+dateFmt(selected,{day:'numeric',month:'long'}));
      const list=node('div','gkt-list');
      const events=state.events.filter(x=>x.day===selectedIso).sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
      for(const event of events){
        const row=node('div','gkt-item'), label=node('span','gkt-item-copy'), actions=node('div','gkt-actions');
        label.append(node('b','',event.title),node('small','',event.time||t('allDay')));
        actions.append(btn(t('edit'),()=>{editing=event.id;draw('.gkt-event-title');}),btn(t('remove'),()=>{
          const before=state.events;state.events=before.filter(x=>x!==event);editing=null;composing=false;if(!save('calendar')){state.events=before;draw('.gkt-new-event');return;}document.dispatchEvent(new Event('gk:productivity-changed'));draw('.gkt-new-event');
        }));
        row.append(label,actions);list.append(row);
      }
      if(!events.length)list.append(node('p','gkt-note',t('emptyEvents')));
      const form=node('form','gkt-sheet gkt-form'), actions=node('div','gkt-actions'), error=node('p','gkt-error');
      error.setAttribute('aria-live','polite');
      const [tl,title]=field('text',t('eventTitle'),{required:true,maxLength:80,value:current?.title||'',className:'gkt-event-title'});
      const [wl,when]=field('time',t('eventTime')+' · '+t('optional'),{value:current?.time||''});
      actions.append(submit(t(current?'save':'addEvent')));
      const cancel=()=>{editing=null;composing=false;draw('.gkt-new-event');};
      actions.append(btn(t('cancel'),cancel));closeOnEscape(form,cancel);
      form.append(tl,wl,actions,error);
      form.addEventListener('submit',e=>{
        e.preventDefault();const v=userText(title.value);
        if(!v){error.textContent=t('required');title.focus();return;}
        if(!current&&state.events.length>=200){error.textContent=t('limit');return;}
        const event={id:current?.id||uid(),day:selectedIso,title:v,time:knownTime(when.value)?when.value:''};
        const before=state.events.slice();
        if(current)state.events[state.events.indexOf(current)]=event;else state.events.push(event);
        if(!save('calendar')){state.events=before;error.textContent=t('saveError');return;}
        editing=null;composing=false;window.Achv?.unlock('planner');document.dispatchEvent(new Event('gk:productivity-changed'));draw('.gkt-new-event');
      });
      const create=btn('+ '+t('newEvent'),()=>{composing=true;editing=null;draw('.gkt-event-title');},'gkt-btn gkt-primary gkt-new-event');
      monthPane.append(head,bar,days);
      agenda.append(eventsHeading,create,list);
      if(current||composing)agenda.append(form);
      layout.append(monthPane,agenda);
      contents.append(layout,node('p','gkt-note',t('calendarNote')));
      if(focusSelector)contents.querySelector(focusSelector)?.focus();
    }
    function choose(date,focus) {
      if(date.getFullYear()<1900||date.getFullYear()>2100)return;
      selected=date;month=new Date(date.getFullYear(),date.getMonth(),1);editing=null;composing=false;draw(focus);
    }
    function move(step,focus) {
      const date=new Date(month.getFullYear(),month.getMonth()+step,1);
      choose(date,focus);
    }
    draw();
    return ()=>{};
  }
  window.GKProductivityTime = {
    eventCount(day) {if(scope()!==stateScope)return 0;return state.events.filter(event=>event.day===iso(day)).length;},
    render(id,root,locale='tr') {
      if(!root || !['clock','calendar'].includes(id))return ()=>{};
      let cleanup;
      function mount(){
        cleanup?.();cleanup=null;
        if(loading(stateScope)){root.replaceChildren(node('p','gkt-note',tr(locale,'loading')));return;}
        cleanup=id==='clock'?buildClock(root,lang(locale)):buildCalendar(root,lang(locale));
      }
      reloadSubscribers.add(mount);mount();
      return ()=>{reloadSubscribers.delete(mount);cleanup?.();};
    }
  };
})();
