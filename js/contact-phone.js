(() => {
  const phone = document.querySelector('#iletisim .cphone');
  if (!phone) return;
  const q = selector => phone.querySelector(selector);
  const all = selector => [...phone.querySelectorAll(selector)];
  const preferenceKeys={lang:'phoneLang',theme:'phoneTheme'};
  const currentScope=()=>window.GKAccountState ? window.GKAccountState.scope() : 'device';
  const read=(key,fallback)=>{
    const scope=currentScope();
    try {
      if(scope==='device')return localStorage.getItem('gk_contact_'+key)||fallback;
      return scope ? window.GKAccountState.get('preferences',preferenceKeys[key],fallback) : fallback;
    } catch (_) { return fallback; }
  };
  const save=(key,value)=>{
    const scope=currentScope();
    try {
      if(scope==='device')localStorage.setItem('gk_contact_'+key,value);
      else if(scope)window.GKAccountState.set('preferences',preferenceKeys[key],value);
    } catch (_) { /* optional */ }
  };
  let lang = read('lang', 'tr') === 'en' ? 'en' : 'tr';
  const tr = key => (I18N[lang] && I18N[lang][key]) || I18N.tr[key] || key;
  const clock = q('.lk-clock'), date = q('.lk-date'), statusClock = q('.cp-time');
  const lock = q('#cp-lock'), screen = q('#cp-screen'), hint = q('.lk-hint');
  const authHost = q('#cp-name-form');
  let stopPhoneAuth;
  const welcome = q('#cp-welcome'), hello = q('#cp-hello'), fingerprint = q('.lk-fp');
  const welcomeName=q('#cp-welcome-name'), welcomeDetail=q('#cp-welcome-detail');
  hello.setAttribute('aria-describedby','cp-welcome-name cp-welcome-detail');
  let copyMessage = '', copyTimer, scanTint, scanEnd, welcomeTimer;
  function setPrefs() {
    phone.lang = lang;
    all('[data-phone-i18n]').forEach(el => { el.textContent = tr(el.dataset.phoneI18n); });
    all('[data-phone-label]').forEach(el => { el.setAttribute('aria-label', tr(el.dataset.phoneLabel)); });
    all('.cp-email-copy').forEach(button=>{
      const type=button.closest('.cp-email-entry').firstElementChild.textContent;
      button.setAttribute('aria-label',type+' · '+tr('contact.copy'));
    });
    all('[name="cp-lang"]').forEach(el => { el.checked = el.value === lang; });
    q('#copy-status').textContent = copyMessage ? tr(copyMessage) : '';
    updateClock();
  }
  function updateClock() {
    const now = new Date(), locale = lang === 'en' ? 'en-GB' : 'tr-TR';
    const at = opts => new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'Europe/Istanbul' }).format(now);
    clock.textContent = statusClock.textContent = at({ hour:'2-digit', minute:'2-digit' });
    date.textContent = at({ weekday:'long', day:'numeric', month:'long' });
  }
  function setTheme(value) {
    phone.dataset.theme = ['light','color-access'].includes(value) ? value : 'dark';
    q('#cp-color-note').hidden = phone.dataset.theme!=='color-access';
    all('[name="cp-theme"]').forEach(el => { el.checked = el.value === phone.dataset.theme; });
  }
  function applyAccountPreferences() {
    lang=read('lang','tr')==='en'?'en':'tr';
    setPrefs();
    setTheme(read('theme','dark'));
  }
  applyAccountPreferences();
  document.addEventListener('gk:account-state',applyAccountPreferences);
  document.addEventListener('gk:device-session',()=>queueMicrotask(applyAccountPreferences));
  setInterval(updateClock, 20000);

  const setHint = key => {
    hint.dataset.phoneI18n = key;
    hint.textContent = tr(key);
  };
  const focus = el => el.focus({ preventScroll:true });
  const motionReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('az');
  function clearOpening() {
    clearTimeout(scanTint);
    clearTimeout(scanEnd);
    clearTimeout(welcomeTimer);
    lock.classList.remove('scan', 'ok');
    lock.removeAttribute('data-stage');
    setHint('lock.hint');
    stopPhoneAuth?.(); stopPhoneAuth = null;
    authHost.hidden = true;
    welcome.hidden = true;
    hello.textContent = '';
    welcomeName.textContent = '';
    welcomeName.hidden = true;
    welcomeDetail.textContent = '';
  }
  function openPhone() {
    stopPhoneAuth?.(); stopPhoneAuth = null;
    authHost.hidden = true;
    lock.dataset.stage = 'welcome';
    const member=window.GKDeviceAuth.session()?.kind==='member';
    const name=member?window.GKDeviceAuth.fullName():'';
    hello.textContent = lang === 'en' ? 'Welcome.' : 'Hoş geldin.';
    welcomeName.textContent = name;
    welcomeName.hidden = !name;
    welcomeDetail.textContent = lang === 'en'
      ? 'My contact details and apps are at your fingertips.'
      : 'İletişim bilgilerim ve uygulamalar bir dokunuş uzağında.';
    welcome.hidden = false;
    focus(hello);
    welcomeTimer = setTimeout(() => {
      clearOpening();
      lock.hidden = true;
      screen.classList.add('unlocked');
      focus(q('.cp-widget')||q('.cp-act'));
    }, motionReduced() ? 650 : 1750);
  }
  fingerprint.addEventListener('click', () => {
    if (lock.classList.contains('scan') || lock.dataset.stage) return;
    const reduced = motionReduced();
    lock.classList.add('scan');
    setHint('lock.scanning');
    scanTint = setTimeout(() => { lock.classList.add('ok'); setHint('lock.ok'); }, reduced ? 60 : 950);
    scanEnd = setTimeout(() => {
      clearOpening();
      if (window.GKDeviceAuthConfig.publicGuest || window.GKDeviceAuth.session()?.kind === "member") { openPhone(); return; }
      lock.dataset.stage = 'name';
      authHost.hidden = false;
      stopPhoneAuth = window.GKDeviceAuth.present(authHost, { lang, onAuthorized:openPhone, onCancel:cancelOpening });
    }, reduced ? 140 : 1500);
  });
  const cancelOpening = () => { clearOpening(); focus(fingerprint); };
  lock.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || (!lock.dataset.stage && !lock.classList.contains('scan'))) return;
    event.preventDefault();
    event.stopPropagation();
    cancelOpening();
  });
  window.addEventListener('pagehide', () => {
    const opening = lock.dataset.stage || lock.classList.contains('scan');
    if (opening) clearOpening();
  });

  const apps = all('.cp-acts > details');
  const phoneNavigation=window.GKDeviceNavigation.install({
    screen,button:q('#cp-homebar'),language:phone,
    home:()=>{
      apps.forEach(app=>{app.open=false;});
      screen.dispatchEvent(new Event('gk:phone-home'));
      focus(q('.cp-widget')||q('.cp-act'));
    }
  });
  // Phone games and tablet games share a score adapter, not a live game instance.
  const phoneGames=Games.createPhone(), gameGrid=q('.cp-acts');
  const gameLauncher=document.createElement('button'), gamePanel=document.createElement('section');
  const gameChoices=document.createElement('div');
  gameChoices.className='cp-game-choices';
  gameLauncher.className='cp-act cp-games-launcher';gameLauncher.type='button';
  gameLauncher.setAttribute('aria-controls','cp-games');gameLauncher.setAttribute('aria-expanded','false');
  gameLauncher.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 8h8c1.9 0 3.2 1.1 3.7 2.8l1.1 3.5c.6 2-1.4 3.5-3 2.3l-2.5-2H8.7l-2.5 2c-1.6 1.2-3.6-.3-3-2.3l1.1-3.5C4.8 9.1 6.1 8 8 8Z"/><path d="M7 11v3m-1.5-1.5h3m7.5-.5h.1m1.9 1.5h.1"/></svg><span></span>';
  gameGrid.append(gameLauncher);
  gamePanel.id='cp-games';gamePanel.className='cp-utility cp-games-panel';gamePanel.hidden=true;
  gamePanel.setAttribute('role','region');gamePanel.setAttribute('aria-labelledby','cp-games-title');
  gamePanel.innerHTML='<header class="cp-utility-head"><h2 class="cp-utility-title" id="cp-games-title"></h2><button class="cp-utility-back" type="button">×</button></header><div class="cp-utility-scroll"><div class="cp-games-host" data-games-host></div></div>';
  screen.insertBefore(gamePanel,q('#cp-homebar'));
  const gameClose=gamePanel.querySelector('header button'), gameTitle=gamePanel.querySelector('h2');
  const gameScroll=gamePanel.querySelector('.cp-utility-scroll'), gameHost=gamePanel.querySelector('[data-games-host]');
  let gameAnimation=null,gameOpen=false,currentGame=null;
  const gamesTitle=()=>tr('games.title');
  const paintGames=()=>{
    gameTitle.textContent=gamesTitle();gameLauncher.lastElementChild.textContent=gamesTitle();
    const close=tr('kvkk.close');gameClose.setAttribute('aria-label',close);gameClose.title=close;
    for(const b of gameChoices.children)b.lastElementChild.textContent=tr('g.'+b.dataset.game+'.name');
  };
  for(const game of phoneGames.list()){
    const b=document.createElement('button');b.type='button';b.className='cp-game-tile';b.dataset.game=game.id;b.dataset.tone=game.tone;
    b.innerHTML=game.icon+'<span></span>';
    gameChoices.append(b);
  }
  const animateGames=(opening,finish)=>{
    gameAnimation?.cancel();gameAnimation=null;
    if(motionReduced()||typeof gamePanel.animate!=='function'){finish?.();return;}
    const closed={opacity:0,transform:'translateY(6px) scale(.982)'},open={opacity:1,transform:'none'};
    const a=gameAnimation=gamePanel.animate(opening?[closed,open]:[open,closed],{duration:opening?154:125,easing:'ease-out'});
    a.finished.then(()=>{if(gameAnimation===a){gameAnimation=null;finish?.();}},()=>{});
  };
  function showGameChoices(returnTo){
    currentGame=null;phoneGames.stop();
    gameHost.replaceChildren(gameChoices);gameScroll.scrollTop=0;
    (returnTo&&gameChoices.querySelector('[data-game="'+returnTo+'"]')||gameChoices.firstElementChild)?.focus({preventScroll:true});
  }
  function closeGames(restoreFocus=false,withMotion=restoreFocus){
    if(!gameOpen){if(!withMotion&&gameAnimation){gameAnimation.cancel();gameAnimation=null;gamePanel.hidden=true;gamePanel.inert=false;gameHost.replaceChildren();}return;}
    gameOpen=false;currentGame=null;phoneGames.stop();
    gameGrid.inert=false;gamePanel.inert=true;gameLauncher.setAttribute('aria-expanded','false');
    if(restoreFocus)focus(gameLauncher);
    const finish=()=>{gamePanel.hidden=true;gamePanel.inert=false;gameHost.replaceChildren();};
    if(withMotion)animateGames(false,finish);else{gameAnimation?.cancel();gameAnimation=null;finish();}
  }
  function openGames(id){
    if(!screen.classList.contains('unlocked'))return;
    screen.dispatchEvent(new Event('gk:phone-games-opening'));
    apps.forEach(app=>{app.open=false;});
    if(!gameOpen){
      gameOpen=true;gamePanel.hidden=false;gamePanel.inert=false;gameGrid.inert=true;
      gameLauncher.setAttribute('aria-expanded','true');
      phoneGames.mount(gameHost,{t:tr,entrySurfaces:()=>[gamePanel],onMenu:()=>showGameChoices(currentGame)});
      animateGames(true);
    }
    if(id&&phoneGames.supports(id)){phoneGames.start(id);rememberGame(id);}
    else showGameChoices();
    phoneNavigation.remember({key:'phone-games',label:gamesTitle,icon:()=>gameLauncher.querySelector('svg').cloneNode(true),open:()=>openGames()});
  }
  function rememberGame(id){
    currentGame=id;gameScroll.scrollTop=0;focus(gameClose);
    window.Achv?.track('games',id,3,'gamer');
    phoneNavigation.remember({key:'phone-game-'+id,label:()=>tr('g.'+id+'.name'),open:()=>openGames(id)});
  }
  gameChoices.addEventListener('click',event=>{
    const choice=event.target.closest('[data-game]');
    if(gameOpen&&choice){phoneGames.start(choice.dataset.game);rememberGame(choice.dataset.game);}
  });
  gameLauncher.addEventListener('click',()=>openGames());
  gameClose.addEventListener('click',()=>closeGames(true));
  gamePanel.addEventListener('keydown',event=>{
    if(!gameOpen||phoneGames.resultOpen()||event.defaultPrevented)return;
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeGames(true);}
    else phoneGames.key(event);
  });
  screen.addEventListener('gk:phone-home',()=>closeGames(false,true));
  screen.addEventListener('gk:phone-utility-opening',()=>closeGames());
  window.addEventListener('hashchange',()=>{if(!/^#(?:cp-screen|iletisim)(?:[/]|$)/.test(location.hash))closeGames();});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting&&!phone.hasAttribute('data-cp-fullscreen'))closeGames();
  }).observe(phone);
  new MutationObserver(paintGames).observe(phone,{attributeFilter:['lang']});
  paintGames();

  screen.addEventListener('click',event=>{
    const app=event.target.closest('.cp-widget,.cp-acts>a.cp-act');
    if(!app)return;
    phoneNavigation.remember({
      key:app.dataset.phoneUtility||app.href,
      label:()=>app.getAttribute('aria-label')||app.textContent.trim(),
      icon:()=>app.querySelector('svg')?.cloneNode(true),open:()=>app.click()
    });
  });
  for (const app of apps) {
    const trigger = app.querySelector('summary');
    const panel = app.querySelector('.cp-mail-panel');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'cp-panel-close';
    close.dataset.phoneI18n = 'kvkk.close';
    close.textContent = tr('kvkk.close');
    const dismiss = () => {
      app.open = false;
      trigger.focus({ preventScroll:true });
    };
    close.addEventListener('click', dismiss);
    panel.prepend(close);
    app.addEventListener('toggle', () => {
      if (!app.open) return;
      apps.forEach(other => { if (other !== app) other.open = false; });
      if (app.id === 'cp-dial') showPhoneNumber(false);
      phoneNavigation.remember({
        key:app.id,label:()=>trigger.textContent.trim(),icon:()=>trigger.querySelector('svg')?.cloneNode(true),
        open:()=>{app.open=true;requestAnimationFrame(()=>focus(app.querySelector('.cp-panel-close')));}
      });
    });
    app.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !app.open) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    });
  }
  document.addEventListener('click', event => {
    apps.forEach(app => { if (app.open && !event.composedPath().includes(app)) app.open = false; });
  });
  q('#cp-settings').addEventListener('change', ({ target }) => {
    if (target.name === 'cp-lang') {
      lang = target.value === 'en' ? 'en' : 'tr';
      save('lang', lang);
      setPrefs();
      } else if (target.name === 'cp-theme') {
      setTheme(target.value);
      save('theme', phone.dataset.theme);
    }
  });
  const reveal = q('#phone-btn');
  let counter = 0;
  function lockPhone(moveFocus) {
    counter++;
    apps.forEach(app => { app.open = false; });
    closeGames();
    clearTimeout(copyTimer);
    copyMessage = '';
    q('#copy-status').textContent = '';
    q('#phone-slot').replaceChildren(reveal);
    reveal.textContent = tr('contact.phoneBtn');
    screen.classList.remove('unlocked');
    clearOpening();
    lock.hidden = false;
    if (moveFocus) focus(fingerprint);
  }
  q('#cp-power').addEventListener('click', () => {
    if(!screen.classList.contains('unlocked')&&!lock.dataset.stage&&!lock.classList.contains('scan')){
      focus(fingerprint);
    }else lockPhone(true);
  });
  document.addEventListener('gk:device-session', event => {
    if (!event.detail) lockPhone(phone.contains(document.activeElement));
  });
  reveal.addEventListener('click', () => showPhoneNumber(true));
  const numberDisplay='51 94 477 3350'.split('').reverse().join('');
  const phoneDigits='9'+numberDisplay.replace(/\s/g,'');
  q('#cp-whatsapp').href='https://wa.me/'+phoneDigits;
  for(const action of all('.cp-email-copy')){
    action.addEventListener('click',async()=>{
      const address=action.closest('.cp-email-entry').querySelector('.cp-email-address').textContent.trim();
      let message='contact.copied';
      try{await navigator.clipboard.writeText(address);}
      catch{
        const saved=document.getSelection();
        const range=document.createRange();range.selectNodeContents(action.closest('.cp-email-entry').querySelector('.cp-email-address'));
        saved.removeAllRanges();saved.addRange(range);
        message='contact.copyFail';
      }
      q('#copy-status').textContent=tr(message);
      action.textContent=tr(message);
      setTimeout(()=>{action.textContent=tr('contact.copy');},1600);
    });
  }
  function showPhoneNumber(moveFocus) {
    if (q('#phone-slot a[href^="tel:"]')) return;
    const n = numberDisplay;
    const slot = q('#phone-slot');
    const number = document.createElement('a'), copy = document.createElement('button');
    number.href = 'tel:+' + phoneDigits;
    number.textContent = n;
    copy.className = 'mini';
    copy.type = 'button';
    copy.dataset.copy = n;
    copy.dataset.phoneI18n = 'contact.copy';
    copy.textContent = tr('contact.copy');
    slot.replaceChildren(number, copy);
    if (moveFocus) number.focus();
    copy.addEventListener('click', async () => {
      const attempt = counter;
      let result;
      try { await navigator.clipboard.writeText(n); result = 'contact.copied'; }
      catch (_) { result = 'contact.copyFail'; }
      if (attempt !== counter) return;
      copyMessage = result;
      q('#copy-status').textContent = tr(copyMessage);
      copy.dataset.phoneI18n = copyMessage;
      copy.textContent = tr(copyMessage);
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyMessage = '';
        copy.dataset.phoneI18n = 'contact.copy';
        copy.textContent = tr('contact.copy');
      }, 1800);
    });
  }
})();
