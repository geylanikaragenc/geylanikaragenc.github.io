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
  const formatters={tr:makeFormatters('tr-TR'),en:makeFormatters('en-GB')};
  function makeFormatters(l) {
    const time={hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
    return {
      minute:new Intl.DateTimeFormat(l,time),tabletMinute:new Intl.DateTimeFormat(l,{...time,timeZone:'Europe/Istanbul'}),
      day:new Intl.DateTimeFormat(l,{day:'numeric',month:'short'}),number:new Intl.NumberFormat(l)
    };
  }
  const updateText=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
  const updateAttribute=(el,key,v)=>{if(el.getAttribute(key)!==v)el.setAttribute(key,v);};
  const currentScope=()=>window.GKAccountState?window.GKAccountState.scope():'device';
  let summaryCache;
  function invalidateSummary(){summaryCache=null;}
  function readSummary(){
    const scope=currentScope();
    if(summaryCache?.scope===scope)return summaryCache.promise;
    const entry={scope,promise:null};
    entry.promise=Promise.resolve().then(()=>{
      if(currentScope()!==scope)return {};
      return window.GKProductivityNotes?.widgetSummary();
    }).catch(error=>{if(summaryCache===entry)invalidateSummary();throw error;});
    summaryCache=entry;
    return entry.promise;
  }
  // Register invalidation before either device subscribes to these same events.
  document.addEventListener('gk:account-state',invalidateSummary);
  document.addEventListener('gk:productivity-changed',invalidateSummary);
  window.addEventListener('focus',invalidateSummary);
  function widgetValues(locale, summary, includePersonal) {
    const en=locale==='en', now=new Date(), fmt=formatters[locale];
    const daily=includePersonal?(window.GKProductivityTime?.eventCount(now)??0):null;
    return {
      clock:[fmt.minute.format(now),en?'Local time':'Yerel saat'],
      calendar:[fmt.day.format(now),
        daily===null?(en?'Today':'Bugün'):en?(fmt.number.format(daily)+(daily===1?' event today':' events today')):(fmt.number.format(daily)+' etkinlik bugün')],
      todo:[Number.isInteger(summary.todo)?fmt.number.format(summary.todo):'—',en?'Open tasks':'Açık görev'],
      notes:[Number.isInteger(summary.notes)?fmt.number.format(summary.notes):'—',en?'Saved notes':'Kayıtlı not']
    };
  }
  const isUtilityWindow=key=>key==='clock'||key==='calendar';
  function windowMotion(panel){
    let cleanup;
    const cancel=()=>{cleanup?.();cleanup=null;panel?.removeAttribute('data-window-phase');};
    function play(phase,done) {
      cancel();
      if (!panel||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('az')){done?.();return;}
      const finish=()=>{cancel();done?.();};
      const end=event=>{if(event.target===panel&&event.animationName==='gk-window-'+phase)finish();};
      panel.addEventListener('animationend',end);
      panel.addEventListener('animationcancel',end);
      const safety=setTimeout(finish,240);
      cleanup=()=>{clearTimeout(safety);panel.removeEventListener('animationend',end);panel.removeEventListener('animationcancel',end);};
      panel.dataset.windowPhase=phase;
    }
    return {open:()=>play('open'),close:done=>play('close',done),cancel};
  }
  const tablet=document.querySelector('#tablet-dev'), tabletScreen=tablet?.querySelector('.tb-screen');
  let tabletSummary={}, tabletRead=0, releaseDrawer, drawerTrigger=null,drawerClosing=false;
  const railButtons=[...(tabletScreen?.querySelectorAll('[data-tablet-dock]')||[])];
  const statusTools=tabletScreen?.querySelector('.tb-status-tools');
  const drawer=tabletScreen?.querySelector('#tb-productivity-drawer'), drawerClose=drawer?.querySelector('button');
  const drawerTitle=drawer?.querySelector('h2'), drawerBody=drawer?.querySelector('[data-drawer-content]');
  const drawerScroll=drawer?.querySelector('.tb-drawer-scroll'), drawerMotion=windowMotion(drawer);
  const launchKey=trigger=>trigger.dataset.tabletDock||trigger.dataset.homeApp?.slice(8);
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
    const {locale,tools,close}=localeNames(), unlocked=tabletScreen.classList.contains('unlocked');
    const now=new Date(),fmt=formatters[locale],time=fmt.tabletMinute.format(now),day=fmt.day.format(now),atHome=activeHome();
    updateAttribute(statusTools,'aria-label',tools);
    statusTools.querySelectorAll('[data-home-app]').forEach(button=>{
      const key=button.dataset.homeApp.slice(8),label=name(key,locale);
      const value=key==='clock'?time:day;
      updateText(button.querySelector('b'),value);
      updateText(button.querySelector('small'),label);
      updateAttribute(button,'aria-label',label+': '+value);
    });
    railButtons.forEach(button=>{
      const key=button.dataset.tabletDock,c=unlocked?tabletSummary[key==='todo'?'todoTotal':'notes']:null;
      const valid=Number.isInteger(c)&&c>=0;
      const label=name(key,locale),count=valid?fmt.number.format(c):null;
      updateAttribute(button,'aria-label',count===null?label:label+': '+count);
      const dots=button.querySelector('.tb-rail-dots'),wanted=valid?Math.min(c,5):0;
      if(dots.childElementCount!==wanted)dots.replaceChildren(...Array.from({length:wanted},()=>document.createElement('i')));
      if(button.hidden===atHome)button.hidden=!atHome;
    });
    updateAttribute(drawerClose,'aria-label',close);
    if(drawerTrigger)updateText(drawerTitle,name(launchKey(drawerTrigger),locale));
  }
  async function refreshTabletWidgets() {
    if(!tabletScreen?.classList.contains('unlocked'))return;
    const run=++tabletRead;
    try {
      const value=await readSummary();
      if(run===tabletRead&&tabletScreen.classList.contains('unlocked')){tabletSummary=value||{};paintTabletWidgets();}
    } catch { if(run===tabletRead){tabletSummary={};paintTabletWidgets();} }
  }
  function finishTabletDrawer(){
    drawerClosing=false;drawerMotion.cancel();
    drawer.hidden=true;drawer.inert=false;drawer.removeAttribute('data-utility-window');
    releaseDrawer?.();releaseDrawer=null;
  }
  function closeTabletDrawer(restoreFocus=false){
    if(drawerClosing){if(!restoreFocus)finishTabletDrawer();return;}
    if(!drawerTrigger)return;
    const trigger=drawerTrigger,key=launchKey(trigger),isWindow=isUtilityWindow(key);
    drawerTrigger=null;home.inert=false;trigger.setAttribute('aria-expanded','false');
    if(restoreFocus&&activeHome())trigger.focus({preventScroll:true});
    if(restoreFocus){
      if(isWindow)tabletScreen.dispatchEvent(new CustomEvent('gk:tablet-utility-window-close',{detail:{key}}));
      drawer.inert=true;drawerClosing=true;
      drawerMotion.close(finishTabletDrawer);
    }else finishTabletDrawer();
  }
  function openTabletSurface(key,button){
    if(!activeHome()||!button)return;
    if(button===drawerTrigger){drawerClose.focus({preventScroll:true});return;}
    closeTabletDrawer();
    drawerTrigger=button;drawer.dataset.side=key;
    drawer.toggleAttribute('data-utility-window',isUtilityWindow(key));
    drawer.hidden=false;home.inert=true;button.setAttribute('aria-expanded','true');
    paintTabletWidgets();
    releaseDrawer=mount(key,drawerBody,tablet);
    drawerScroll.scrollTop=0;
    drawerClose.focus({preventScroll:true});
    drawerMotion.open();
    window.Achv?.track('productivity-apps','utility-'+key,4,'toolkit',keys.map(k=>'utility-'+k));
  }
  function openTabletUtilityWindow(key,button){if(isUtilityWindow(key))openTabletSurface(key,button);}
  function closeTabletUtilityWindow(){
    if(!drawerTrigger)return false;
    closeTabletDrawer(true);
    return true;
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
      openTabletSurface(button.dataset.tabletDock,button);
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
    const panelScroll=panel.querySelector('.cp-utility-scroll'), motion=windowMotion(panel);
    let trigger,stop,closing=false,summary={};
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
      const en=lang(phone)==='en';
      if(panel.hasAttribute('data-utility-window')){
        back.textContent='×';back.setAttribute('aria-label',en?'Close':'Kapat');
      }else{
        back.textContent=en?'‹ Home':'‹ Ana ekran';back.removeAttribute('aria-label');
      }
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
        updateText(b.querySelector('.cp-widget-main'),value);
        updateText(b.querySelector('.cp-widget-foot'),caption);
      });
    }
    let widgetRead=0;
    async function refreshWidgets(){
      if(!screen.classList.contains('unlocked'))return;
      const run=++widgetRead;
      try{
        const data=await readSummary();
        if(run===widgetRead&&screen.classList.contains('unlocked')){summary=data||{};paintWidgets();}
      }catch{if(run===widgetRead){summary={};paintWidgets();}}
    }
    function finish(){
      motion.cancel();closing=false;
      panel.hidden=true;panel.inert=false;panel.removeAttribute('data-utility-window');delete panel.dataset.utilityKind;
      stop?.();stop=null;
    }
    function close(focus=true,animate=focus){
      if(closing){if(!animate)finish();return;}
      if(!trigger)return;
      const previous=trigger;
      trigger=null;grid.inert=false;previous.setAttribute('aria-expanded','false');
      if(focus)previous.focus({preventScroll:true});
      if(animate){
        panel.inert=true;closing=true;motion.close(finish);
      }else finish();
    }
    grid.addEventListener('click',event=>{
      const btn=event.target.closest('[data-phone-utility]');
      if(!btn||!screen.classList.contains('unlocked'))return;
      const key=btn.dataset.phoneUtility;
      screen.dispatchEvent(new Event('gk:phone-utility-opening'));
      close(false);trigger=btn;
      panel.toggleAttribute('data-utility-window',isUtilityWindow(key));panel.dataset.utilityKind=key;
      labels();panel.hidden=false;grid.inert=true;btn.setAttribute('aria-expanded','true');
      stop=mount(key,content,phone);
      panel.scrollTop=0;if(panelScroll)panelScroll.scrollTop=0;
      back.focus({preventScroll:true});
      motion.open();
    });
    back.addEventListener('click',()=>close());
    screen.addEventListener('gk:phone-home',()=>close(false,true));
    screen.addEventListener('gk:phone-games-opening',()=>close(false));
    window.addEventListener('hashchange',()=>{
      if(!/^#(?:cp-screen|iletisim)(?:[/]|$)/.test(location.hash))close(false);
    });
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
  return {keys,tabletEntries,paintTabletWidgets,closeTabletDrawer,openTabletUtilityWindow,closeTabletUtilityWindow};
})();
