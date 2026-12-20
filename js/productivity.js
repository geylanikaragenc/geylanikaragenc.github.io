const Productivity = (() => {
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
  const apps = {
    notes: ['Notlar','Notes',['#d48936','#78321a'],icon('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8m-8 4h5"/>')],
    todo: ['Yapılacaklar','To-Do',['#299d82','#125050'],icon('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m7 9 1 1 2-2m2 1h5m-10 6 1 1 2-2m2 1h5"/>')],
    clock: ['Saat','Clock',['#4b7fdc','#283979'],icon('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>')],
    calendar: ['Takvim','Calendar',['#cd6382','#7a2748'],icon('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h2m3 0h2m3 0h1m-11 3h2m3 0h2"/>')]
  };
  const keys=['clock','calendar','todo','notes'];
  const lang=root=>root.lang==='en'?'en':'tr';
  const name=(key,locale)=>apps[key][locale==='en'?1:0];
  const tabletEntries=locale=>keys.map(key=>({id:'utility-'+key,name:name(key,locale),c:apps[key][2],ic:apps[key][3]}));
  function mount(key,host,langRoot) {
    const module = (key==='notes'||key==='todo') ? window.GKProductivityNotes : window.GKProductivityTime;
    let cleanup, currentLang;
    function paint() {
      const locale=lang(langRoot);
      if (locale===currentLang) return;
      currentLang=locale;
      if (typeof cleanup==='function') cleanup();
      host.replaceChildren();
      if (module) cleanup=module.render(key,host,locale);
      else host.textContent=locale==='en'?'This app could not be loaded.':'Bu uygulama yüklenemedi.';
    }
    paint();
    const observer=new MutationObserver(paint);
    observer.observe(langRoot,{attributeFilter:['lang']});
    return ()=>{observer.disconnect();if(typeof cleanup==='function')cleanup();host.replaceChildren();};
  }
  document.querySelectorAll('[data-utility-mount]').forEach(host=>{
    const pane=host.closest('.tapp');
    let stop;
    new MutationObserver(()=>{
      if(pane.hidden){stop?.();stop=null;}
      else if(!stop)stop=mount(host.dataset.utilityMount,host,host.closest('#tablet-dev')||document.documentElement);
    }).observe(pane,{attributeFilter:['hidden']});
  });
  const phone=document.querySelector('#iletisim .cphone');
  if(phone){
    const screen=phone.querySelector('.cp-screen'), grid=phone.querySelector('.cp-acts'), panel=phone.querySelector('#cp-utility');
    const back=panel.querySelector('button'), title=panel.querySelector('h2'), content=panel.querySelector('[data-utility-content]');
    let trigger,stop, summary={};
    const widgets=document.createElement('div');
    widgets.className='cp-widgets';
    widgets.setAttribute('role','group');
    grid.prepend(widgets);
    const labels=()=>{
      const locale=lang(phone);
      widgets.setAttribute('aria-label',locale==='en'?'Phone widgets':'Telefon widget’ları');
      widgets.querySelectorAll('[data-phone-utility]').forEach(el=>{
        const label=name(el.dataset.phoneUtility,locale);
        el.setAttribute('aria-label',label);
        el.querySelector('.cp-widget-label').textContent=label;
      });
      paintWidgets();
      back.textContent=lang(phone)==='en'?'‹ Home':'‹ Ana ekran';
      if(trigger)title.textContent=name(trigger.dataset.phoneUtility,lang(phone));
    };
    keys.forEach(key=>{
      const button=document.createElement('button');
      button.type='button';button.className='cp-widget';button.dataset.phoneUtility=key;
      button.setAttribute('aria-controls','cp-utility');button.setAttribute('aria-expanded','false');
      button.style.setProperty('--widget-top',apps[key][2][0]);
      button.style.setProperty('--widget-base',apps[key][2][1]);
      button.innerHTML='<span class="cp-widget-top">'+apps[key][3]+'<span class="cp-widget-label"></span></span>'+
        '<strong class="cp-widget-main"></strong><small class="cp-widget-foot"></small>';
      widgets.append(button);
    });
    function paintWidgets(){
      const locale=lang(phone), en=locale==='en', l=en?'en-GB':'tr-TR', now=new Date();
      const num=new Intl.NumberFormat(l);
      const daily=window.GKProductivityTime?.eventCount(now)??0;
      const total=summary.todo, notes=summary.notes;
      const values={
        clock:[new Intl.DateTimeFormat(l,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now),en?'Local time':'Yerel saat'],
        calendar:[new Intl.DateTimeFormat(l,{day:'numeric',month:'short'}).format(now),
          en?(num.format(daily)+(daily===1?' event today':' events today')):(num.format(daily)+' etkinlik bugün')],
        todo:[Number.isInteger(total)?num.format(total):'—',en?'Open tasks':'Açık görev'],
        notes:[Number.isInteger(notes)?num.format(notes):'—',en?'Saved notes':'Kayıtlı not']
      };
      widgets.querySelectorAll('[data-phone-utility]').forEach(b=>{
        const [value,caption]=values[b.dataset.phoneUtility];
        b.querySelector('.cp-widget-main').textContent=value;
        b.querySelector('.cp-widget-foot').textContent=caption;
      });
    }
    let widgetRead=0;
    async function refreshWidgets(){
      if(!screen.classList.contains('unlocked'))return;
      const run=++widgetRead;
      try{
        const data=await window.GKProductivityNotes?.widgetSummary();
        if(run===widgetRead&&screen.classList.contains('unlocked')){summary=data||{};paintWidgets();}
      }catch{if(run===widgetRead){summary={};paintWidgets();}}
    }
    function close(focus=true) {
      if(!trigger)return;
      panel.hidden=true;grid.inert=false;trigger.setAttribute('aria-expanded','false');
      stop?.();stop=null;
      if(focus)trigger.focus({preventScroll:true});
      trigger=null;
    }
    grid.addEventListener('click',event=>{
      const btn=event.target.closest('[data-phone-utility]');
      if(!btn||!screen.classList.contains('unlocked'))return;
      close(false);trigger=btn;
      labels();panel.hidden=false;grid.inert=true;btn.setAttribute('aria-expanded','true');
      stop=mount(btn.dataset.phoneUtility,content,phone);
      panel.scrollTop=0;back.focus({preventScroll:true});
    });
    back.addEventListener('click',()=>close());
    screen.addEventListener('gk:phone-home',()=>close(false));
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();close();}});
    new MutationObserver(()=>{
      if(!screen.classList.contains('unlocked')){close(false);summary={};++widgetRead;paintWidgets();}
      else {paintWidgets();refreshWidgets();}
    }).observe(screen,{attributeFilter:['class']});
    new MutationObserver(labels).observe(phone,{attributeFilter:['lang']});
    document.addEventListener('gk:productivity-changed',()=>{paintWidgets();refreshWidgets();});
    window.addEventListener('focus',()=>{paintWidgets();refreshWidgets();});
    setInterval(()=>{if(!document.hidden&&screen.classList.contains('unlocked'))paintWidgets();},12000);
    labels();
  }
  return {keys,tabletEntries};
})();
