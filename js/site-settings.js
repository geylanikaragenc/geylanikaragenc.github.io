(() => {
  const q = id => document.getElementById(id);
  const dlg = q('site-settings'), launcher = q('site-settings-open'), menu = q('menu-btn');
  const language = q('ss-language'), theme = q('ss-theme'), notes = q('ss-notices');
  const root = document.documentElement, noteKey = 'gk_site_notifications';
  const words = {
    tr: {
      nav: 'Ayarlar', title:'Site ayarları', close:'Kapat', display:'Görünüm ve dil', language:'Site dili', theme:'Site teması', light:'Açık', dark:'Koyu', system:'Cihaza göre', colorAccess:'Renk körü modu', colorHelp:'Mavi ve sarı vurgular yüksek kontrastla kullanılır. Bağlantılar alt çizgiyle de ayırt edilir.',
      independent:'Tablet ve telefonun dilini ve temasını kendi ayarlarından değiştirebilirsin.', notices:'Bildirimler', showNotices:'Site duyuru bandını göster', noticeNote:'Yalnızca sitenin üstündeki duyuru bandını etkiler.',
      sound:'Ses', soundEnable:'Site seslerini aç', volume:'Ses düzeyi', privacy:'Gizlilik', managePrivacy:'Cihaz ve tarayıcı tercihleri', simulated:'Sanal cihazlar Wi-Fi veya pil izni istemez.',
      account:'Profil ve hesap'
    },
    en: {
      nav:'Settings', title:'Site settings', close:'Close', display:'Appearance and language', language:'Site language', theme:'Site theme', light:'Light', dark:'Dark', system:'Follow device', colorAccess:'Color vision mode', colorHelp:'High-contrast blue and yellow accents are used. Links are also identified by underlines.',
      independent:'Choose the tablet and phone language and theme in their own settings.', notices:'Notifications', showNotices:'Show site announcements', noticeNote:'This only affects the announcement strip at the top of the site.',
      sound:'Sound', soundEnable:'Turn on site sounds', volume:'Volume', privacy:'Privacy', managePrivacy:'Device and browser preferences', simulated:'The phone and tablet show simulated device information only. No Wi-Fi or battery permissions are requested.',
      account:'Profile and account'
    }
  };
  let notices = true, ended = false, signoutFailed = false;
  let returnTo = launcher;
  const currentScope=()=>window.GKAccountState ? window.GKAccountState.scope() : 'device';
  function rereadNotices(){
    const scope=currentScope();
    try {
      const value=scope==='device' ? localStorage.getItem(noteKey) : scope ? window.GKAccountState.get('preferences','siteNotices','on') : 'on';
      notices=value!=='off';
    }catch(_){notices=true;}
  }
  rereadNotices();
  function paintNotices() {
    const ticker=q('ticker');
    notes.checked=notices;
    ticker.hidden=!notices;
    if(notices)window.dispatchEvent(new Event('gk:refresh-ticker'));
  }
  function paint() {
    const lang = root.lang.startsWith('en') ? 'en' : 'tr', ui = words[lang];
    launcher.setAttribute('aria-label', ui.nav);
    dlg.querySelectorAll('[data-ss]').forEach(el => { el.textContent = ui[el.dataset.ss]; });
    language.value = lang;
    theme.value = window.Settings?.mode() || 'dark';
    q('ss-color-help').hidden = theme.value !== 'color-access';
    q('ss-privacy-status').textContent = ui.simulated;
    const access=window.GKDeviceAuth.session();
    const accountText = lang === 'en' ? {
      member:'Signed in on this site, tablet and phone.',none:'Sign in to view and edit your profile.',disabled:'Account sign-in is unavailable in this preview.',done:'Session ended. Both devices are locked.',failure:'The page session ended. The account service could not confirm sign-out.',exit:'Sign out'
    } : {
      member:'Site, tablet ve telefonda giriş yapıldı.',none:'Profilini görmek ve düzenlemek için giriş yap.',disabled:'Bu önizlemede hesap girişi kapalı.',done:'Oturum sona erdi. İki cihaz da kilitlendi.',failure:'Sayfadaki oturum sona erdi. Hesap hizmeti çıkışı doğrulayamadı.',exit:'Çıkış yap'
    };
    q('ss-message').textContent = signoutFailed ? accountText.failure : ended ? accountText.done : '';
    q('ss-access').textContent = access ? accountText[access.kind] : window.GKDeviceAuth.enabled ? accountText.none : accountText.disabled;
    const start=q('ss-signin');
    start.hidden=!!access||!window.GKDeviceAuth.enabled;
    start.textContent=lang==='en'?'Sign in':'Giriş yap';
    const end=q('ss-signout');
    end.hidden=!access;
    if(access?.kind==='member')end.textContent=accountText.exit;

  }
  launcher.addEventListener('click', () => {
    if (dlg.open) return;
    returnTo = menu.getAttribute('aria-expanded') === 'true' ? menu : launcher;
    if (returnTo === menu) menu.click();
    ended = false; signoutFailed = false;
    paint();
    dlg.showModal();
    q('ss-close').focus({ preventScroll:true });
  });
  q('ss-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    returnTo.focus({ preventScroll:true });
  });
  language.addEventListener('change', () => { if (language.value !== root.lang) q('lang-btn').click(); });
  theme.addEventListener('change', () => { window.Settings?.setMode(theme.value); paint(); });
  window.addEventListener('gk-theme', paint);
  notes.addEventListener('change', () => {
    notices = notes.checked;
    const scope=currentScope(),value=notices?'on':'off';
    try {
      if(scope==='device')localStorage.setItem(noteKey,value);
      else if(scope)window.GKAccountState.set('preferences','siteNotices',value);
    }catch(_){ /* Current tab still changes. */ }
    paintNotices();
  });
  window.addEventListener('storage', event => {
    if(currentScope()!=='device'||(event.key!==noteKey&&event.key!==null))return;
    notices = event.newValue !== 'off';
    paintNotices();
  });


  q('ss-signin').addEventListener('click', () => {
    dlg.close();
    queueMicrotask(()=>window.GKDeviceAuth.openSite({returnTo:launcher}));
  });
  q('ss-signout').addEventListener('click', async () => {
    const ok=await window.GKDeviceAuth.signOut();
    ended=ok; signoutFailed=!ok; paint();
    q('ss-close').focus({preventScroll:true});
  });
  function applyAccountPreferences(){rereadNotices();paintNotices();paint();}
  document.addEventListener('gk:account-state',applyAccountPreferences);
  document.addEventListener('gk:device-session', () => { ended=false; signoutFailed=false; queueMicrotask(applyAccountPreferences); });

  new MutationObserver(paint).observe(root, { attributes:true, attributeFilter:['lang'] });
  launcher.hidden = false;
  paintNotices();
  paint();
})();
