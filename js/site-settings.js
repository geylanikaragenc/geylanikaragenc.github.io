(() => {
  const q = id => document.getElementById(id);
  const dlg = q('site-settings'), launcher = q('site-settings-open'), menu = q('menu-btn');
  const language = q('ss-language'), theme = q('ss-theme'), notes = q('ss-notices');
  const sound = q('ss-sound'), volume = q('ss-volume'), output = q('ss-volume-value');
  const root = document.documentElement, noteKey = 'gk_notifications';
  const words = {
    tr: {
      nav: 'Ayarlar', title:'Site ayarları', close:'Kapat', display:'Görünüm ve dil', language:'Site dili', theme:'Site teması', light:'Açık', dark:'Koyu', system:'Cihaza göre',
      independent:'İletişim telefonunun dili ve görünümü kendi ayarlarından değiştirilir.', notices:'Bildirimler', showNotices:'Tablet duyurularını göster', noticeNote:'Yalnızca tabletin içindeki duyuruları etkiler. Tarayıcı bildirimi gönderilmez.',
      sound:'Ses', soundEnable:'Arayüz seslerini aç', volume:'Ses düzeyi', privacy:'Gizlilik', managePrivacy:'Cihaz verisi iznini yönet', permissionOn:'Cihaz durumu verilerine izin verildi.', permissionOff:'Cihaz durumu verilerine izin verilmedi.',
      account:'Hesap', guest:'Gerçek üyelik henüz etkin değil. Bu sekmeyi misafir olarak kullanıyorsun.', guestNote:'Misafir oturumunu bitirdiğinde yalnızca tablet ve telefondaki adların silinir. Skorların ve diğer tercihlerin kalır.', end:'Misafir oturumunu bitir', ended:'Adların silindi. Tablet ve telefon yeniden kilitlendi.'
    },
    en: {
      nav:'Settings', title:'Site settings', close:'Close', display:'Appearance and language', language:'Site language', theme:'Site theme', light:'Light', dark:'Dark', system:'Follow device',
      independent:'The contact phone has its own language and appearance settings.', notices:'Notifications', showNotices:'Show tablet announcements', noticeNote:'This affects announcements inside the tablet only. No browser notifications are sent.',
      sound:'Sound', soundEnable:'Turn on interface sounds', volume:'Volume', privacy:'Privacy', managePrivacy:'Manage device data permission', permissionOn:'Device status data is allowed.', permissionOff:'Device status data is not allowed.',
      account:'Account', guest:'Membership is not enabled yet. You’re using this tab as a guest.', guestNote:'Ending your guest session clears only the names on the tablet and phone. Your scores and other preferences are kept.', end:'End guest session', ended:'Your names were cleared. The tablet and phone were locked again.'
    }
  };
  let notices = true, ended = false;
  let returnTo = launcher, openingPrivacy = false;
  try { notices = localStorage.getItem(noteKey) !== 'off'; } catch (_) { /* Default on. */ }
  function paintNotices() {
    const lockNotice = document.querySelector('#tb-lock .lk-notes'), homeNotice = q('tb-announcements');
    notes.checked = notices;
    lockNotice.hidden = homeNotice.hidden = !notices;
    if (!notices) homeNotice.open = false;
  }
  function paintSound() {
    const controller = window.GKSoundControl;
    sound.disabled = !controller;
    sound.checked = !!controller?.enabled;
    volume.disabled = !controller;
    const n = Number(controller?.volume ?? 22);
    volume.value = String(n);
    output.value = n + '%';
  }
  function paint() {
    const lang = root.lang.startsWith('en') ? 'en' : 'tr', ui = words[lang];
    launcher.textContent = ui.nav;
    dlg.querySelectorAll('[data-ss]').forEach(el => { el.textContent = ui[el.dataset.ss]; });
    language.value = lang;
    theme.value = window.Settings?.mode() || 'dark';
    q('ss-privacy-status').textContent = ui[window.GKDeviceConsent?.allowed ? 'permissionOn' : 'permissionOff'];
    q('ss-message').textContent = ended ? ui.ended : '';
    paintSound();
  }
  launcher.addEventListener('click', () => {
    if (dlg.open) return;
    returnTo = menu.getAttribute('aria-expanded') === 'true' ? menu : launcher;
    if (returnTo === menu) menu.click();
    ended = false;
    paint();
    dlg.showModal();
    q('ss-close').focus({ preventScroll:true });
  });
  q('ss-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    if (!openingPrivacy) returnTo.focus({ preventScroll:true });
    openingPrivacy = false;
  });
  language.addEventListener('change', () => { if (language.value !== root.lang) q('lang-btn').click(); });
  theme.addEventListener('change', () => window.Settings?.setMode(theme.value));
  notes.addEventListener('change', () => {
    notices = notes.checked;
    try { localStorage.setItem(noteKey, notices ? 'on' : 'off'); } catch (_) { /* Current tab still changes. */ }
    paintNotices();
  });
  window.addEventListener('storage', event => {
    if (event.key !== noteKey && event.key !== null) return;
    notices = event.newValue !== 'off';
    paintNotices();
  });
  q('ss-device').addEventListener('click', () => {
    openingPrivacy = true;
    dlg.close();
    document.dispatchEvent(new CustomEvent('gk:open-device-preferences', { detail: { returnTo } }));
  });
  sound.addEventListener('change', () => { window.GKSoundControl?.setEnabled(sound.checked); paintSound(); });
  volume.addEventListener('input', () => { window.GKSoundControl?.setVolume(Number(volume.value)); paintSound(); });
  q('ss-end-guest').addEventListener('click', () => {
    document.dispatchEvent(new Event('gk:end-guest'));
    ended = true;
    paint();
  });
  document.addEventListener('gk:device-consent', paint);
  document.addEventListener('gk:sound-settings', paintSound);
  new MutationObserver(paint).observe(root, { attributes:true, attributeFilter:['lang'] });
  launcher.hidden = false;
  paintNotices();
  paint();
})();
