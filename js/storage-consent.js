/* Optional account-sync consent. No account requests or app-data access here. */
(() => {
  'use strict';
  const q=id=>document.getElementById(id),key='gk_storage_consent_v1';
  const banner=q('gks-banner'),settings=q('gks-settings'),controls=q('gks-settings-controls');
  const toggle=q('gks-manage'),settingsDialog=q('site-settings');
  const stateLine=q('gks-preference-state'),announcement=q('gks-announcement');
  const copy={
    tr:{
      notice:'Hesap gizlilik bildirimi',optional:'İsteğe bağlı',title:'Hesap eşitleme izni',settings:'Veri izni',manage:'İzni yönet',details:'Neler eşitlenir?',
      summary:'İzin verirsen, giriş yaptığında uygulama verilerin Supabase’te hesabına kaydedilir. İzin vermeden de siteyi kullanabilirsin.',
      data:'Not metinleri, yapılacaklar, takvim etkinlikleri, alarm ve dünya saati ayarları, oyun ilerlemesi, başarımlar, görünüm tercihleri ve son okuduğun Blog yazısının kimliği eşitlenebilir. Not fotoğrafları yalnızca bu tarayıcıda kalır.',
      auth:'Oturum açarken kullandığın hesap doğrulaması bu izinden ayrıdır.',
      revoke:'Tercihini Ayarlar → Veri izni bölümünden değiştirebilirsin. İzni geri almak yeni eşitlemeyi durdurur; daha önce hesabına kaydedilen verileri silmez.',
      allow:'İzin ver',decline:'Şimdilik hayır',withdraw:'İzni geri al',
      undecided:'Bu sekmede hesap eşitleme izni henüz verilmedi.',
      yes:'Bu sekmede hesap eşitlemesine izin verildi.',
      no:'Bu sekmede hesap eşitlemesine izin verilmedi.'
    },
    en:{
      notice:'Account privacy notice',optional:'Optional',title:'Account sync permission',settings:'Data permission',manage:'Manage permission',details:'What syncs?',
      summary:'If you allow sync, app data is saved to your Supabase account when you sign in. You can use the site without allowing it.',
      data:'This can include note text, tasks, calendar events, alarm and world clock settings, game progress, achievements, display preferences, and the ID of the last Blog article you read. Note photos stay in this browser.',
      auth:'Account verification for signing in is separate from this permission.',
      revoke:'You can change your choice under Settings → Data permission. Withdrawing permission stops further sync; it does not delete data already saved to your account.',
      allow:'Allow',decline:'Not now',withdraw:'Withdraw permission',
      undecided:'Account sync has not been allowed in this tab.',
      yes:'Account sync is allowed in this tab.',
      no:'Account sync is not allowed in this tab.'
    }
  };
  const words=()=>copy[document.documentElement.lang.startsWith('en')?'en':'tr'];
  let selected=null;
  try {const stored=sessionStorage.getItem(key);if(stored==='yes'||stored==='no')selected=stored;}catch{}
  let suppress=false,manual=false,hadMember=window.GKDeviceAuth?.session()?.kind==='member',returnTo=null;
  const statusCopy=()=>words()[selected||'undecided'];
  const render=()=>{
    const ui=words();
    for(const host of [banner,settings]){
      if(!host)continue;
      host.querySelectorAll('[data-gks-text]').forEach(el=>{el.textContent=ui[el.dataset.gksText];});
      host.querySelectorAll('[data-gks-text=notice]').forEach(link=>{
        link.href=document.documentElement.lang.startsWith('en')?'yasal/uyelik/#english':'yasal/uyelik/';
      });
      host.querySelectorAll('[data-gks-choice]').forEach(btn=>{
        btn.textContent=btn.dataset.gksChoice==='yes'?ui.allow:(selected==='yes'?ui.withdraw:ui.decline);
      });
    }
    if(stateLine)stateLine.textContent=statusCopy();
    if(banner)banner.hidden=!(manual||(selected===null&&!suppress));
  };
  function setSettings(open){
    if(!controls||!toggle)return;
    controls.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  }
  function open(){
    if(settingsDialog?.open){
      setSettings(true);render();controls?.querySelector('[data-gks-choice]')?.focus({preventScroll:true});return;
    }
    returnTo=document.activeElement;manual=true;render();
    if(!banner?.hidden&&banner?.getClientRects().length)banner.querySelector('[data-gks-choice]')?.focus({preventScroll:true});
  }
  function choose(choice,initiator){
    if(choice!==null&&choice!=='yes'&&choice!=='no')return;
    const changed=selected!==choice,hadFocus=initiator&&document.activeElement===initiator;
    const inSettings=initiator&&settings?.contains(initiator);
    selected=choice;manual=false;
    try {if(choice===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,choice);}catch{}
    if(inSettings)setSettings(false);
    render();
    if(initiator&&announcement)announcement.textContent=statusCopy();
    if(hadFocus){
      const target=inSettings?toggle:(returnTo&&returnTo.isConnected&&!banner?.contains(returnTo)?returnTo:document.querySelector('#bar .logo'));
      target?.focus({preventScroll:true});
    }
    returnTo=null;
    if(changed)document.dispatchEvent(new CustomEvent('gk:storage-consent',{detail:{choice}}));
  }
  for(const host of [banner,settings]){
    if(!host)continue;
    host.querySelectorAll('[data-gks-choice]').forEach(btn=>{
      btn.addEventListener('click',event=>{
        if(event.isTrusted)choose(btn.dataset.gksChoice,btn);
      });
    });
  }
  toggle?.addEventListener('click',()=>setSettings(controls?.hidden));
  settingsDialog?.addEventListener('close',()=>setSettings(false));
  document.addEventListener('gk:device-session',event=>{
    const member=event.detail?.kind==='member';
    if(hadMember&&!member){suppress=true;choose(null);if(announcement)announcement.textContent='';}
    else if(member){suppress=false;render();}
    hadMember=member;
  });
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.GKStorageConsent=Object.freeze({choice:()=>selected,open});
  render();
})();
