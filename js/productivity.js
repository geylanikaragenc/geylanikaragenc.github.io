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
  function widgetValues(locale, summary, includePersonal) {
    const en=locale==='en', l=en?'en-GB':'tr-TR', now=new Date();
    const num=new Intl.NumberFormat(l);
    const daily=includePersonal?(window.GKProductivityTime?.eventCount(now)??0):null;
    return {
      clock:[new Intl.DateTimeFormat(l,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now),en?'Local time':'Yerel saat'],
      calendar:[new Intl.DateTimeFormat(l,{day:'numeric',month:'short'}).format(now),
        daily===null?(en?'Today':'Bugün'):en?(num.format(daily)+(daily===1?' event today':' events today')):(num.format(daily)+' etkinlik bugün')],
      todo:[Number.isInteger(summary.todo)?num.format(summary.todo):'—',en?'Open tasks':'Açık görev'],
      notes:[Number.isInteger(summary.notes)?num.format(summary.notes):'—',en?'Saved notes':'Kayıtlı not']
    };
  }
  const tablet=document.querySelector('#tablet-dev'), tabletScreen=tablet?.querySelector('.tb-screen');
  let tabletSummary={}, tabletRead=0, releaseDrawer, drawerTrigger=null;
  const railButtons=[...(tabletScreen?.querySelectorAll('[data-tablet-dock]')||[])];
  const statusTools=tabletScreen?.querySelector('.tb-status-tools');
  const drawer=tabletScreen?.querySelector('#tb-productivity-drawer'), drawerClose=drawer?.querySelector('button');
  const drawerTitle=drawer?.querySelector('h2'), drawerBody=drawer?.querySelector('[data-drawer-content]');
  const home=tabletScreen?.querySelector('#tb-home'), folder=tabletScreen?.querySelector('#tb-folder');
  const activeHome=()=>tabletScreen?.classList.contains('unlocked')&&!home.hidden&&folder.hidden;
  const localeNames=()=>{
    const locale=lang(tablet),en=locale==='en';
    return {locale,en,tools:en?'Tablet widgets':'Tablet widget’ları',close:en?'Close':'Kapat'};
  };
  statusTools?.querySelectorAll('[data-home-app]').forEach(button=>{
    const key=button.dataset.homeApp.slice(8);
    button.innerHTML=apps[key][3]+'<span class="tb-status-widget-copy"><b></b><small></small></span>';
  });
  railButtons.forEach(button=>{
    button.innerHTML=apps[button.dataset.tabletDock][3]+'<span class="tb-rail-dots" aria-hidden="true"></span>';
  });
  function paintTabletWidgets() {
    if(!tabletScreen)return;
    const {locale,en,tools,close}=localeNames(), unlocked=tabletScreen.classList.contains('unlocked');
    const values=widgetValues(locale,unlocked?tabletSummary:{},unlocked);
    const time=new Intl.DateTimeFormat(en?'en-GB':'tr-TR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'}).format(new Date());
    statusTools.setAttribute('aria-label',tools);
    statusTools.querySelectorAll('[data-home-app]').forEach(button=>{
      const key=button.dataset.homeApp.slice(8),label=name(key,locale);
      button.querySelector('b').textContent=key==='clock'?time:values[key][0];
      button.querySelector('small').textContent=label;
      button.setAttribute('aria-label',label+': '+button.querySelector('b').textContent);
    });
    railButtons.forEach(button=>{
      const key=button.dataset.tabletDock,c=unlocked?tabletSummary[key==='todo'?'todoTotal':'notes']:null;
      const valid=Number.isInteger(c)&&c>=0;
      const label=name(key,locale),count=valid?new Intl.NumberFormat(en?'en-GB':'tr-TR').format(c):null;
      button.setAttribute('aria-label',count===null?label:label+': '+count);
      button.querySelector('.tb-rail-dots').replaceChildren(...Array.from({length:valid?Math.min(c,5):0},()=>document.createElement('i')));
      button.hidden=!activeHome();
    });
    drawerClose.setAttribute('aria-label',close);
    if(drawerTrigger)drawerTitle.textContent=name(drawerTrigger.dataset.tabletDock,locale);
  }
  async function refreshTabletWidgets() {
    if(!tabletScreen?.classList.contains('unlocked'))return;
    const run=++tabletRead;
    try {
      const value=await window.GKProductivityNotes?.widgetSummary();
      if(run===tabletRead&&tabletScreen.classList.contains('unlocked')){tabletSummary=value||{};paintTabletWidgets();}
    } catch { if(run===tabletRead){tabletSummary={};paintTabletWidgets();} }
  }
  function closeTabletDrawer(restoreFocus=false){
    if(!drawerTrigger)return;
    const trigger=drawerTrigger;drawerTrigger=null;
    drawer.hidden=true;home.inert=false;
    trigger.setAttribute('aria-expanded','false');
    releaseDrawer?.();releaseDrawer=null;
    if(restoreFocus&&activeHome())trigger.focus({preventScroll:true});
  }
  if(tabletScreen){
    const pathChanged=()=>{
      if(!tabletScreen.classList.contains('unlocked')){++tabletRead;tabletSummary={};}
      if(!activeHome())closeTabletDrawer();
      paintTabletWidgets();refreshTabletWidgets();
    };
    const observer=new MutationObserver(pathChanged);
    observer.observe(tabletScreen,{attributeFilter:['class']});
    observer.observe(home,{attributeFilter:['hidden']});
    observer.observe(folder,{attributeFilter:['hidden']});
    railButtons.forEach(button=>button.addEventListener('click',()=>{
      if(!activeHome())return;
      if(button===drawerTrigger){closeTabletDrawer(true);return;}
      closeTabletDrawer();
      const key=button.dataset.tabletDock;
      drawerTrigger=button;drawer.dataset.side=key;drawer.hidden=false;home.inert=true;
      button.setAttribute('aria-expanded','true');paintTabletWidgets();
      releaseDrawer=mount(key,drawerBody,tablet);
      drawer.querySelector('.tb-drawer-scroll').scrollTop=0;
      drawerClose.focus({preventScroll:true});
      window.Achv?.track('productivity-apps','utility-'+key,4,'toolkit',keys.map(k=>'utility-'+k));
    }));
    drawerClose.addEventListener('click',()=>closeTabletDrawer(true));
    drawer.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!event.defaultPrevented){
        event.preventDefault();event.stopPropagation();closeTabletDrawer(true);
      }
    });
    const update=()=>{paintTabletWidgets();refreshTabletWidgets();};
    document.addEventListener('gk:productivity-changed',update);
    document.addEventListener('gk:account-state',()=>{++tabletRead;tabletSummary={};update();});
    window.addEventListener('focus',update);
    new MutationObserver(paintTabletWidgets).observe(tablet,{attributeFilter:['lang']});
    setInterval(()=>{if(!document.hidden&&tabletScreen.classList.contains('unlocked'))paintTabletWidgets();},12000);
  }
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
    const accountChanged=()=>{currentLang=null;paint();};
    const isNotes=key==='notes'||key==='todo';
    if(isNotes)document.addEventListener('gk:account-state',accountChanged);
    return ()=>{observer.disconnect();document.removeEventListener('gk:account-state',accountChanged);if(typeof cleanup==='function')cleanup();host.replaceChildren();};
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
      const values=widgetValues(lang(phone),summary,true);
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
    document.addEventListener('gk:account-state',()=>{++widgetRead;summary={};paintWidgets();refreshWidgets();});
    window.addEventListener('focus',()=>{paintWidgets();refreshWidgets();});
    setInterval(()=>{if(!document.hidden&&screen.classList.contains('unlocked'))paintWidgets();},12000);
    labels();
  }
  return {keys,tabletEntries,paintTabletWidgets,closeTabletDrawer};
})();
