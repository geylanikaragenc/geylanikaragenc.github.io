(() => {
  const surfaces = [...document.querySelectorAll('[data-device-status]')].map(el => ({
    el,
    language: el.closest('.cphone,#tablet-dev') || document.documentElement,
    network: el.querySelector('[data-device-net]'),
    charge: el.querySelector('.device-charge'),
    battery: el.querySelector('[data-device-battery]'),
    name: el.querySelector('[data-device-name]'),
    panel: el.querySelector('[data-device-panel]'),
    panelTitle: el.querySelector('[data-device-panel-title]'),
    panelCopy: el.querySelector('[data-device-panel-copy]'),
    toggle: el.querySelector('[data-device-toggle]'),
    mock: { connected:true, charging:false, level:el.closest('.cphone') ? .64 : .76 },
    active: null
  }));
  if (!surfaces.length) return;
  const labels = {
    tr: { online:'Çevrimiçi', offline:'Çevrimdışı', unknown:'Bağlantı —',
      wifi:'Wi-Fi', cellular:'Mobil', ethernet:'Kablolu', bluetooth:'Bluetooth', wimax:'WiMAX',
      onlineHelp:'Tarayıcı çevrimdışı görünmüyor. Bağlantı türü bilinmiyor.',
      offlineHelp:'Tarayıcı çevrimdışı olduğunu bildiriyor.',
      networkName:'Ağ adı bilinmiyor', nameHelp:'Tarayıcı ağın adını paylaşmıyor.',
      virtual:'Sanal', virtualWifi:'Sanal Wi-Fi', virtualOffline:'Sanal ağ kapalı', ownDevice:'Kendi cihazın',
      virtualCharge:'Sanal şarj', virtualNetHelp:'Bu bağlantı sanaldır. Gerçek cihazının ağı okunmaz.',
      virtualBatHelp:'Bu değer örnek amaçlıdır. Gerçek pil bilgisi okunmaz.',
      connect:'Sanal ağa bağlan', disconnect:'Sanal bağlantıyı kes',
      startCharging:'Sanal şarjı başlat', stopCharging:'Sanal şarjı durdur', connection:'Bağlantı',
      battery:'Pil', batteryNo:'Tarayıcı pil bilgisini paylaşmıyor.',
      charging:'Şarj oluyor' },
    en: { online:'Online', offline:'Offline', unknown:'Network —',
      wifi:'Wi-Fi', cellular:'Mobile', ethernet:'Wired', bluetooth:'Bluetooth', wimax:'WiMAX',
      onlineHelp:'The browser appears online. Connection type is unavailable.',
      offlineHelp:'The browser reports being offline.',
      networkName:'Network name unavailable', nameHelp:'The browser does not provide the network name.',
      virtual:'Virtual', virtualWifi:'Virtual Wi-Fi', virtualOffline:'Virtual network off', ownDevice:'Your device',
      virtualCharge:'Virtual battery', virtualNetHelp:'This is a simulated connection. Your real network is not read.',
      virtualBatHelp:'This is an illustrative level. Your real battery is not read.',
      connect:'Connect virtually', disconnect:'Disconnect virtually',
      startCharging:'Start virtual charging', stopCharging:'Stop virtual charging', connection:'Connection',
      battery:'Battery', batteryNo:'The browser does not provide battery information.',
      charging:'Charging' }
  };
  const types = new Set(['wifi', 'cellular', 'ethernet', 'bluetooth', 'wimax']);
  let allowed = false, revision = 0, connection, battery;
  function render() {
    const online = allowed ? navigator.onLine : undefined;
    const type = allowed ? connection?.type : undefined;
    const offline = online === false || type === 'none';
    const knownType = !offline && types.has(type);
    const validLevel = allowed && typeof battery?.level === 'number' && Number.isFinite(battery.level) && battery.level >= 0 && battery.level <= 1;
    const charging = validLevel && battery.charging === true;
    for (const item of surfaces) {
      const lang = item.language.lang === 'en' ? 'en' : 'tr';
      const words = labels[lang];
      const level = !allowed ? item.mock.level : validLevel ? battery.level : null;
      const isCharging = !allowed ? item.mock.charging : charging;
      const percent = level === null ? '—' : new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { style:'percent' }).format(level);
      const network = !allowed ? item.mock.connected ? words.wifi : words.offline : offline ? words.offline : knownType ? words[type] : online === true ? words.online : words.unknown;
      const networkHelp = !allowed ? item.mock.connected ? words.virtualWifi : words.virtualOffline : offline ? words.offlineHelp : knownType ? words[type] : online === true ? words.onlineHelp : words.unknown;
      const batteryHelp = level === null ? words.batteryNo : (allowed ? words.battery : words.virtualCharge) + ': ' + percent + (isCharging ? ' · ' + words.charging : '');
      item.network.textContent = network;
      item.network.title = networkHelp;
      item.network.setAttribute('aria-label', (allowed ? words.connection : words.virtualWifi) + ': ' + network);
      item.name.textContent = allowed ? words.networkName : words.virtual;
      item.name.title = allowed ? words.nameHelp : words.virtualNetHelp;
      item.battery.textContent = level === null ? words.battery + ' —' : percent;
      item.charge.title = batteryHelp;
      item.charge.setAttribute('aria-label', batteryHelp);
      item.el.style.setProperty('--battery-fill', level === null ? '0%' : level * 100 + '%');
      item.el.classList.toggle('is-charging', isCharging);
      item.el.classList.toggle('has-battery', level !== null);
      item.el.classList.toggle('is-virtual', !allowed);
      if (!item.active) continue;
      const isNet = item.active === 'network';
      item.panelTitle.textContent = isNet ? (allowed ? words.connection : words.ownDevice) : (allowed ? words.battery : words.virtualCharge);
      item.panelCopy.textContent = isNet
        ? networkHelp + ' · ' + (allowed ? words.networkName : words.virtualNetHelp)
        : batteryHelp + (allowed ? '' : ' · ' + words.virtualBatHelp);
      item.toggle.hidden = allowed;
      item.toggle.textContent = isNet ? (item.mock.connected ? words.disconnect : words.connect) : (item.mock.charging ? words.stopCharging : words.startCharging);
    }
  }
  function openPanel(item, kind, focusTrigger = false) {
    const previous = item.active;
    item.active = kind;
    item.panel.hidden = !kind;
    item.network.setAttribute('aria-expanded', String(kind === 'network'));
    item.charge.setAttribute('aria-expanded', String(kind === 'battery'));
    if (!kind && focusTrigger && previous) item[previous === 'network' ? 'network' : 'charge'].focus({ preventScroll:true });
  }
  for (const item of surfaces) {
    for (const [kind, trigger] of [['network', item.network], ['battery', item.charge]]) {
      trigger.addEventListener('click', () => {
        openPanel(item, item.active === kind ? null : kind);
        render();
      });
    }
    item.toggle.addEventListener('click', () => {
      if (allowed || !item.active) return;
      if (item.active === 'network') item.mock.connected = !item.mock.connected;
      else item.mock.charging = !item.mock.charging;
      render();
    });
    item.el.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !item.active) return;
      event.preventDefault();
      event.stopPropagation();
      openPanel(item, null, true);
    });
  }
  document.addEventListener('click', event => {
    for (const item of surfaces) if (item.active && !event.composedPath().includes(item.el)) openPanel(item, null);
  });
  render();
  for (const target of new Set(surfaces.map(item => item.language))) {
    new MutationObserver(render).observe(target, { attributes:true, attributeFilter:['lang'] });
  }
  function setConsent(value) {
    if (value === allowed) return;
    allowed = value;
    for (const item of surfaces) openPanel(item, null);
    const current = ++revision;
    if (!allowed) {
      window.removeEventListener('online', render);
      window.removeEventListener('offline', render);
      connection?.removeEventListener?.('change', render);
      battery?.removeEventListener?.('levelchange', render);
      battery?.removeEventListener?.('chargingchange', render);
      connection = battery = undefined;
      render();
      return;
    }

    connection = navigator.connection;
    window.addEventListener('online', render);
    window.addEventListener('offline', render);
    connection?.addEventListener?.('change', render);
    render();

    // Read the browser's status only to paint the mock devices; no fetch, storage or analytics.
    if (typeof navigator.getBattery === 'function') {
      Promise.resolve().then(() => {
        if (allowed && current === revision) return navigator.getBattery();
      }).then(result => {
        if (!allowed || current !== revision) return;
        battery = result;
        battery?.addEventListener?.('levelchange', render);
        battery?.addEventListener?.('chargingchange', render);
        render();
      }).catch(() => { /* Unsupported or blocked: retain the unavailable state. */ });
    }
  }
  document.addEventListener('gk:device-consent', () => setConsent(window.GKDeviceConsent?.allowed === true));
  setConsent(window.GKDeviceConsent?.allowed === true);
})();
