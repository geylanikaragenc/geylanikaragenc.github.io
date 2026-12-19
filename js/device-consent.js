/* Sole owner of the optional device display preference. No device data is read here. */
(() => {
  const KEY = 'gk_device_display_v1';
  const root = document.documentElement;
  const panel = document.getElementById('device-consent');
  const title = document.getElementById('device-consent-title');
  const info = document.getElementById('device-consent-info');
  const note = document.getElementById('device-consent-note');
  const launcher = document.getElementById('device-preferences');
  const allow = document.getElementById('device-allow');
  const decline = document.getElementById('device-decline');
  const copy = {
    tr: {
      title: 'İsteğe bağlı: Cihaz durumu',
      info: 'İzin verirsen, tarayıcın desteklediğinde pil yüzdesi, şarj durumu, çevrimiçi veya çevrimdışı olduğun ve bağlantı türün sitenin cihaz göstergelerinde görünür. Bu özellik IP adresini veya ağ adını okumaz.',
      note: 'Bu bilgiler gönderilmez veya kaydedilmez. Tarayıcında yalnızca seçimin hatırlanır. İzin vermezsen göstergelerde yalnızca sanal örnek değerler görünür. İznini Gizlilik tercihleri’nden geri alabilirsin.',
      allow: 'Cihaz durumunu göster', decline: 'İzin vermeden devam et', revoke: 'İzni geri al', keep: 'Göstermeye devam et', preferences: 'Gizlilik tercihleri'
    },
    en: {
      title: 'Optional: Device status',
      info: 'If you allow it and your browser supports it, the site’s device indicators show your battery level, charging status, whether you’re online, and your connection type. This feature does not read your IP address or network name.',
      note: 'These readings are not sent or saved. Only your choice is remembered in this browser. If you decline, the indicators show simulated values only. You can withdraw permission in Privacy preferences.',
      allow: 'Show device status', decline: 'Continue without access', revoke: 'Withdraw permission', keep: 'Keep showing device status', preferences: 'Privacy preferences'
    }
  };
  const normalize = choice => choice === 'yes' || choice === 'no' ? choice : null;
  let choice = null;
  try { choice = normalize(localStorage.getItem(KEY)); } catch (e) { /* No stored preference. */ }
  Object.defineProperty(window, 'GKDeviceConsent', {
    value: Object.freeze({ get allowed() { return choice === 'yes'; } }),
    writable: false, configurable: false
  });

  function paint() {
    const text = root.lang.startsWith('en') ? copy.en : copy.tr;
    title.textContent = text.title;
    info.textContent = text.info;
    note.textContent = text.note;
    allow.textContent = choice === 'yes' ? text.keep : text.allow;
    decline.textContent = choice === 'yes' ? text.revoke : text.decline;
    launcher.textContent = text.preferences;
  }
  function show(open, focus) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    if (focus) (open ? title : launcher).focus({ preventScroll: true });
  }
  function notify() {
    document.dispatchEvent(new CustomEvent('gk:device-consent', { detail: { allowed: window.GKDeviceConsent.allowed } }));
  }
  let opener = null;
  const restore = () => { if (opener) opener.focus({ preventScroll: true }); opener = null; };
  function choose(next) {
    choice = next;
    try { localStorage.setItem(KEY, choice); } catch (e) { /* Current page still observes the choice. */ }
    show(false, false);
    restore();
    paint();
    notify();
  }
  allow.addEventListener('click', () => choose('yes'));
  decline.addEventListener('click', () => choose('no'));
  launcher.addEventListener('click', () => {
    if (!panel.hidden && opener === launcher) { show(false, false); restore(); return; }
    opener = launcher;
    show(true, true);
  });
  document.addEventListener('gk:open-device-preferences', event => {
    opener = event.detail?.returnTo instanceof HTMLElement ? event.detail.returnTo : launcher;
    show(true, true);
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    show(false, false);
    restore();
  });
  window.addEventListener('storage', event => {
    if (event.key !== KEY && event.key !== null) return;
    try { if (event.storageArea !== localStorage) return; } catch (e) { return; }
    choice = normalize(event.newValue);
    paint();
    if (!opener && !panel.contains(document.activeElement)) show(choice === null, false);
    notify();
  });
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['lang'] });
  paint();
  launcher.hidden = false;
  show(choice === null, false);
})();
