(() => {
  const KEY = 'gk_productivity_time_v1';
  function getStored() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
  const stored=getStored();
  const cleanList=key=>Array.isArray(stored[key]) ? stored[key].filter(x=>x && typeof x==='object').slice(0,200) : [];
  const state={
    alarms:cleanList('alarms'),events:cleanList('events'),
    stopwatch:{run:Number(stored.stopwatch?.run)||0,total:Number(stored.stopwatch?.total)||0,
      laps:Array.isArray(stored.stopwatch?.laps) ? stored.stopwatch.laps.filter(Number.isFinite).slice(0,50) : []},
    timer:{end:Number(stored.timer?.end)||0,left:Number(stored.timer?.left)||0,locale:stored.timer?.locale},
    zones:Array.isArray(stored.zones) ? stored.zones.filter(x=>typeof x==='string').slice(0,9) : []
  };
  function save() { try { localStorage.setItem(KEY,JSON.stringify(state)); } catch (_) { /* private mode */ } }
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
      sound:'Alarm ve sayaç sesi',calendarNote:'Etkinlikler bu tarayıcıda saklanır. Takvim, harici hesaplara bağlanmaz.'},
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
      sound:'Alarm and timer sound',calendarNote:'Events stay in this browser. The calendar doesn’t connect to external accounts.'}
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
  const formatTime=(d,l,zone)=>new Intl.DateTimeFormat(intl(l),{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',...(zone?{timeZone:zone}:{})}).format(d);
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
  function notify(locale,title,description) {
    if(!document.body)return;
    if(!notices){notices=node('div','gkt-notices');document.body.append(notices);}
    const card=node('section','gkt-notice'), copy=node('div','gkt-notice-copy');
    copy.setAttribute('role','alert');copy.append(node('b','',title));if(description)copy.append(node('p','',description));
    card.append(copy,btn(tr(locale,'dismiss'),()=>card.remove()));notices.append(card);
    while(notices.children.length>5)notices.firstElementChild.remove();
    document.dispatchEvent(new CustomEvent('gk:audio-cue',{detail:{id:'notification'}}));
  }
  const changeSubscribers=new Set();
  function due() {
    const now=Date.now();let changed=false,timerExpired=false;
    for(const a of state.alarms){
      if(!knownTime(a.time)||!a.enabled)continue;
      if(!Number.isFinite(a.next)||a.next<=0){a.next=nextAlarm(a.time,now);changed=true;continue;}
      if(now>=a.next){
        if(now-a.next<120000)notify(a.locale,tr(a.locale,'alarm'),a.label||a.time);
        a.next=nextAlarm(a.time,now);changed=true;
      }
    }
    if(state.timer.end && state.timer.end<=now){
      state.timer.end=state.timer.left=0;timerExpired=changed=true;
      notify(state.timer.locale,tr(state.timer.locale,'timerDone'));
    }
    if(changed)save();
    if(timerExpired)for(const update of changeSubscribers)update();
  }
  // One scheduler per document, irrespective of whether Clock is mounted.
  setInterval(due,500);
  window.addEventListener('pageshow',due);

  function buildClock(root,locale) {
    const t=k=>tr(locale,k), app=node('section','gkt gkt-clock');
    const navigation=node('div','gkt-tabs');
    navigation.setAttribute('role','group');navigation.setAttribute('aria-label',t('clock'));
    const pane=node('div','gkt-panel'), heading=node('h2','gkt-title',t('clock'));
    let active='alarms', alarmId, updateView=()=>{}, repaint=()=>{};
    const alert=node('p','gkt-error');alert.setAttribute('aria-live','polite');
    const tabs={};
    function draw(focusTarget) {
      for(const [k,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(k===active));
      pane.replaceChildren();repaint=()=>{};alert.textContent='';
      if(active==='alarms')drawAlarms();
      if(active==='stopwatch')drawStopwatch();
      if(active==='timer')drawTimer();
      if(active==='world')drawWorld();
      if(focusTarget)pane.querySelector(focusTarget)?.focus();
    }
    for(const k of ['alarms','stopwatch','timer','world']){
      tabs[k]=btn(t(k),()=>{active=k;alarmId=null;draw();},'gkt-btn');
      navigation.append(tabs[k]);
    }
    app.append(heading,navigation,pane,alert);root.replaceChildren(app);
    function drawAlarms() {
      const current=state.alarms.find(a=>a.id===alarmId);
      const summary=node('div','gkt-card gkt-summary'), clock=node('b','gkt-counter');
      summary.append(node('span','',t('local')),clock);
      repaint=()=>{clock.textContent=formatTime(new Date(),locale);};repaint();
      const form=node('form','gkt-card gkt-form');
      const [timeLabel,time]=field('time',t('alarmTime'),{required:true,value:current?.time||''});
      const [nameLabel,name]=field('text',t('alarmName'),{maxLength:80,value:current?.label||'',placeholder:t('optional')});
      const actions=node('div','gkt-actions');actions.append(submit(t(current?'save':'addAlarm')));
      if(current)actions.append(btn(t('cancel'),()=>{alarmId=null;draw('input[type=time]');}));
      form.append(timeLabel,nameLabel,actions);
      form.addEventListener('submit',e=>{
        e.preventDefault();if(!knownTime(time.value))return;
        if(!current&&state.alarms.length>=30){alert.textContent=t('limit');return;}
        const entry={id:current?.id||uid(),time:time.value,label:userText(name.value),enabled:current?.enabled??true,next:nextAlarm(time.value),locale};
        if(current)state.alarms[state.alarms.indexOf(current)]=entry;else state.alarms.push(entry);
        alarmId=null;save();draw('input[type=time]');
      });
      const list=node('div','gkt-list');
      for(const a of state.alarms.filter(a=>knownTime(a.time)).sort((a,b)=>a.time.localeCompare(b.time))){
        const row=node('div','gkt-item'), nameLine=node('span','gkt-item-copy');
        nameLine.append(node('b','',a.time));if(a.label)nameLine.append(node('small','',a.label));
        const controls=node('div','gkt-actions');
        const toggle=btn(t(a.enabled?'on':'off'),()=>{
          a.enabled=!a.enabled;
          if(a.enabled){a.next=nextAlarm(a.time);a.locale=locale;}
          save();toggle.textContent=t(a.enabled?'on':'off');toggle.setAttribute('aria-pressed',String(a.enabled));
        });
        toggle.setAttribute('aria-pressed',String(!!a.enabled));
        toggle.setAttribute('aria-label',a.time+' · '+t('alarm'));
        controls.append(toggle,btn(t('edit'),()=>{alarmId=a.id;draw('input[type=time]');}),
          btn(t('remove'),()=>{state.alarms=state.alarms.filter(item=>item!==a);alarmId=null;save();draw('input[type=time]');}));
        row.append(nameLine,controls);list.append(row);
      }
      if(!list.children.length)list.append(node('p','gkt-note',t('emptyAlarm')));
      pane.append(summary,node('p','gkt-note',t('alarmNote')),form,list);
    }
    function drawStopwatch() {
      const s=state.stopwatch, count=node('output','gkt-counter'), actions=node('div','gkt-actions');
      count.setAttribute('role','timer');count.setAttribute('aria-live','off');count.setAttribute('aria-label',t('stopwatch'));
      const value=()=>s.total+(s.run?Math.max(0,Date.now()-s.run):0);
      repaint=()=>{count.textContent=fmtDuration(value(),true);};repaint();
      actions.append(btn(t(s.run?'pause':'start'),()=>{
        if(s.run){s.total=value();s.run=0;}else s.run=Date.now();save();draw('.gkt-actions button');
      },'gkt-btn gkt-primary'));
      const lap=btn(t('lap'),()=>{if(s.run&&s.laps.length<50){s.laps.push(value());save();draw('.gkt-lap');}},'gkt-btn gkt-lap');
      lap.disabled=!s.run||s.laps.length>=50;
      actions.append(lap,btn(t('reset'),()=>{s.total=s.run=0;s.laps=[];save();draw('.gkt-actions button');}));
      const list=node('ol','gkt-list gkt-laps');
      s.laps.forEach((value,i)=>list.append(node('li','gkt-item',t('lap')+' '+(i+1)+' · '+fmtDuration(value,true)+' · +'+fmtDuration(value-(s.laps[i-1]||0),true))));
      const label=node('h3','gkt-sub',t('laps'));
      pane.append(count,actions);
      if(s.laps.length)pane.append(label,list);
    }
    function drawTimer() {
      const s=state.timer, count=node('output','gkt-counter');
      count.setAttribute('role','timer');count.setAttribute('aria-live','off');count.setAttribute('aria-label',t('timer'));
      const current=()=>s.end?Math.max(0,s.end-Date.now()):s.left;
      repaint=()=>{count.textContent=fmtDuration(current());};repaint();
      const actions=node('div','gkt-actions');
      if(s.end||s.left){
        actions.append(btn(t(s.end?'pause':'start'),()=>{
          if(s.end){s.left=current();s.end=0;}else{s.end=Date.now()+s.left;s.left=0;s.locale=locale;}
          save();draw('.gkt-actions button');
        },'gkt-btn gkt-primary'),
        btn(t('reset'),()=>{s.end=s.left=0;save();draw('input');}));
        pane.append(count,actions);
      }else{
        const form=node('form','gkt-card gkt-form');
        const [ml,m]=field('number',t('minutes'),{min:'0',max:'999',step:'1',value:'5',inputMode:'numeric'});
        const [sl,sec]=field('number',t('seconds'),{min:'0',max:'59',step:'1',value:'0',inputMode:'numeric'});
        const box=node('div','gkt-cols');box.append(ml,sl);
        const reset=node('div','gkt-actions');reset.append(submit(t('start')));
        form.append(box,reset);
        form.addEventListener('submit',e=>{
          e.preventDefault();
          const duration=(Number(m.value)*60+Number(sec.value))*1000;
          if(!Number.isFinite(duration)||duration<1000){alert.textContent=t('invalidTimer');m.focus();return;}
          s.end=Date.now()+duration;s.left=0;s.locale=locale;save();draw('.gkt-actions button');
        });
        pane.append(count,form);
      }
      pane.append(node('p','gkt-note',t('timerNote')));
    }
    function drawWorld() {
      const list=node('div','gkt-list'), times=[];
      const box=(name,z)=>{
        const row=node('div','gkt-item'), label=node('span','gkt-item-copy'), time=node('b','gkt-world-time');
        label.append(node('span','',name),time);times.push([time,z]);row.append(label);
        if(z)row.append(btn(t('remove'),()=>{state.zones=state.zones.filter(x=>x!==z);save();draw('select');}));
        list.append(row);
      };
      box(t('local'));for(const z of state.zones)if(zones[z])box(zones[z][locale==='en'?1:0],z);
      const form=node('form','gkt-card gkt-form'), lab=node('label','gkt-field'), select=node('select');
      lab.append(node('span','',t('city')),select);
      for(const [z,names] of Object.entries(zones))if(!state.zones.includes(z)){
        const opt=node('option','',names[locale==='en'?1:0]);opt.value=z;select.append(opt);
      }
      const add=submit(t('addCity'));add.disabled=!select.options.length;select.disabled=add.disabled;
      form.append(lab,add);
      form.addEventListener('submit',e=>{e.preventDefault();if(zones[select.value]&&!state.zones.includes(select.value)){state.zones.push(select.value);save();draw('select');}});
      pane.append(list,form);
      repaint=()=>{const now=new Date();for(const [e,z] of times)e.textContent=formatTime(now,locale,z);};repaint();
    }
    updateView=()=>{if(active==='timer')draw();};
    changeSubscribers.add(updateView);
    draw();
    const ticker=setInterval(()=>repaint(),50);
    return ()=>{clearInterval(ticker);changeSubscribers.delete(updateView);};
  }

  function buildCalendar(root,locale) {
    const t=k=>tr(locale,k), app=node('section','gkt gkt-calendar');
    let selected=new Date(),month=new Date(selected.getFullYear(),selected.getMonth(),1), editing;
    const heading=node('h2','gkt-title',t('calendar'));
    const contents=node('div','gkt-panel');app.append(heading,contents);root.replaceChildren(app);
    const dateFmt=(date,o)=>new Intl.DateTimeFormat(intl(locale),o).format(date);
    function draw(focusSelector) {
      contents.replaceChildren();
      const head=node('div','gkt-month');
      const prev=btn('‹',()=>move(-1,'[data-prev]')), next=btn('›',()=>move(1,'[data-next]'));
      prev.dataset.prev='';next.dataset.next='';
      prev.setAttribute('aria-label',t('prev'));next.setAttribute('aria-label',t('next'));
      const monthName=node('b','',dateFmt(month,{month:'long',year:'numeric'}));
      monthName.setAttribute('aria-live','polite');head.append(prev,monthName,next);
      const today=btn(t('today'),()=>{selected=new Date();month=new Date(selected.getFullYear(),selected.getMonth(),1);editing=null;draw('[data-today]');});today.dataset.today='';
      const [pickLabel,pick]=field('date',t('selectDate'),{value:iso(selected),min:'1900-01-01',max:'2100-12-31'});
      pick.addEventListener('change',()=>{
        if(!/^\d{4}-\d{2}-\d{2}$/.test(pick.value)||!pick.checkValidity())return;
        const [y,m,d]=pick.value.split('-').map(Number);choose(new Date(y,m-1,d),'input[type=date]');
      });
      const bar=node('div','gkt-calendar-tools');bar.append(today,pickLabel);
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
      const eventsHeading=node('h3','gkt-sub',t('dayEvents')+' · '+dateFmt(selected,{day:'numeric',month:'long'}));
      const list=node('div','gkt-list');
      const events=state.events.filter(x=>x.day===selectedIso).sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
      for(const event of events){
        const row=node('div','gkt-item'), label=node('span','gkt-item-copy'), actions=node('div','gkt-actions');
        label.append(node('b','',event.title),node('small','',event.time||t('allDay')));
        actions.append(btn(t('edit'),()=>{editing=event.id;draw('.gkt-event-title');}),btn(t('remove'),()=>{
          state.events=state.events.filter(x=>x!==event);editing=null;save();draw('.gkt-event-title');
        }));
        row.append(label,actions);list.append(row);
      }
      if(!events.length)list.append(node('p','gkt-note',t('emptyEvents')));
      const form=node('form','gkt-card gkt-form'), actions=node('div','gkt-actions'), error=node('p','gkt-error');
      error.setAttribute('aria-live','polite');
      const [tl,title]=field('text',t('eventTitle'),{required:true,maxLength:80,value:current?.title||'',className:'gkt-event-title'});
      const [wl,when]=field('time',t('eventTime')+' · '+t('optional'),{value:current?.time||''});
      actions.append(submit(t(current?'save':'addEvent')));
      if(current)actions.append(btn(t('cancel'),()=>{editing=null;draw('.gkt-event-title');}));
      form.append(tl,wl,actions,error);
      form.addEventListener('submit',e=>{
        e.preventDefault();const v=userText(title.value);
        if(!v){error.textContent=t('required');title.focus();return;}
        if(!current&&state.events.length>=200){error.textContent=t('limit');return;}
        const event={id:current?.id||uid(),day:selectedIso,title:v,time:knownTime(when.value)?when.value:''};
        if(current)state.events[state.events.indexOf(current)]=event;else state.events.push(event);
        editing=null;save();draw('.gkt-event-title');
      });
      contents.append(head,bar,days,eventsHeading,list,form,node('p','gkt-note',t('calendarNote')));
      if(focusSelector)contents.querySelector(focusSelector)?.focus();
    }
    function choose(date,focus) {
      if(date.getFullYear()<1900||date.getFullYear()>2100)return;
      selected=date;month=new Date(date.getFullYear(),date.getMonth(),1);editing=null;draw(focus);
    }
    function move(step,focus) {
      const date=new Date(month.getFullYear(),month.getMonth()+step,1);
      choose(date,focus);
    }
    draw();
    return ()=>{};
  }
  window.GKProductivityTime = {
    render(id,root,locale='tr') {
      if(!root || !['clock','calendar'].includes(id))return ()=>{};
      return id==='clock'?buildClock(root,lang(locale)):buildCalendar(root,lang(locale));
    }
  };
})();
