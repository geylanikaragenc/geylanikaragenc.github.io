/* Decorative device status only. Do not read or fingerprint the visitor's hardware. */
(() => {
  'use strict';
  const tr = {
    virtual:'Sanal', offline:'Kapalı', connected:'Bağlı', wifi:'Wi-Fi', battery:'Pil',
    settings:'Cihaz hakkında', virtualWifi:'Sanal Wi-Fi', virtualBattery:'Sanal pil', deviceId:'Cihaz kimliği',
    wifiName:'Ağ adı (SSID)', mac:'Wi-Fi MAC adresi', model:'Model adı', status:'Durum', level:'Pil düzeyi',
    charging:'Şarj oluyor', idle:'Şarj olmuyor', connect:'Sanal ağa bağlan', disconnect:'Sanal bağlantıyı kes',
    startCharging:'Sanal şarjı başlat', stopCharging:'Sanal şarjı durdur',
    note:'Kimlik, Wi-Fi ve MAC simülasyondur. Hesabın açıksa iki cihazda aynı sanal kimlik görünür; gerçek cihaz bilgisi okunmaz.',
    phone:'Sanal Telefon', tablet:'Sanal Tablet', accountName:'Hesap adı ve soyadı', accountEmail:'Hesap e-postası'
  };
  const en = {
    virtual:'Virtual', offline:'Off', connected:'Connected', wifi:'Wi-Fi', battery:'Battery',
    settings:'About device', virtualWifi:'Virtual Wi-Fi', virtualBattery:'Virtual battery', deviceId:'Device ID',
    wifiName:'Network name (SSID)', mac:'Wi-Fi MAC address', model:'Model name', status:'Status', level:'Battery level',
    charging:'Charging', idle:'Not charging', connect:'Connect to virtual network', disconnect:'Disconnect virtual network',
    startCharging:'Start virtual charging', stopCharging:'Stop virtual charging',
    note:'The ID, Wi-Fi and MAC are simulated. Both devices show the same virtual identity when signed in. Real device information is not read.',
    phone:'Virtual Phone', tablet:'Virtual Tablet', accountName:'Account full name', accountEmail:'Account email'
  };
  const surfaces = [...document.querySelectorAll('[data-device-status]')].map(el => {
    const phone = !!el.closest('.cphone');
    const language = el.closest('.cphone,#tablet-dev');
    return {
      el, phone, language,
      settings: document.querySelector(phone ? '#cp-settings [data-virtual-about]' : '#ayarlar [data-virtual-about]'),
      network: el.querySelector('[data-device-net]'),
      charge: el.querySelector('[data-device-charge]'),
      battery: el.querySelector('[data-device-battery]'),
      badge: el.querySelector('[data-device-name]'),
      panel: el.querySelector('[data-device-panel]'),
      panelTitle: el.querySelector('[data-device-panel-title]'),
      panelCopy: el.querySelector('[data-device-panel-copy]'),
      panelRows: el.querySelector('[data-device-panel-rows]'),
      toggle: el.querySelector('[data-device-toggle]'),
      active: null, identity:null, privateOpen:false, privateVersion:0
    };
  });
  let aliasVersion=0;
  function guestAlias(){
    const values=crypto.getRandomValues(new Uint8Array(10));
    const words=[...values].map(n=>n.toString(16).padStart(2,'0').toUpperCase());
    const code=words.slice(0,5).join('');
    return {id:'GK-'+code,ssid:'Sanal_GK_'+code.slice(0,6),mac:['02',...words.slice(5)].join(':')};
  }
  let guest=guestAlias(),shownMember=false;
  function displayAlias(alias){
    for(const item of surfaces)Object.assign(item.mock,alias);
  }
  function reset(){
    for(const item of surfaces){
      item.mock={...guest,connected:true,charging:false,level:item.phone?.64:.76};
      openPanel(item,null);
    }
  }
  async function syncAlias(){
    const ticket=++aliasVersion;
    const auth=window.GKDeviceAuth,member=auth?.session()?.kind==='member';
    if(!member&&shownMember){guest=guestAlias();reset();}
    shownMember=member;
    if(!member){displayAlias(guest);render();return;}
    try{
      const alias=await auth.virtualIdentity?.();
      if(ticket!==aliasVersion||!alias||auth.session()?.kind!=='member')return;
      displayAlias(alias);render();
    }catch{/* Display neutral virtual values if modern browser support is unavailable. */}
  }
  function rows(list, pairs) {
    list.replaceChildren(...pairs.map(([label,value]) => {
      const row = document.createElement('div'), term = document.createElement('dt'), data = document.createElement('dd');
      term.textContent = label;
      data.textContent = value;
      data.dir = 'auto';
      row.append(term,data);
      return row;
    }));
  }
  function render() {
    for (const item of surfaces) {
      const english = item.language.lang === 'en';
      const w = english ? en : tr;
      const m = item.mock;
      const percent = new Intl.NumberFormat(english ? 'en-GB' : 'tr-TR', {style:'percent'}).format(m.level);
      const wifiStatus = m.connected ? w.connected : w.offline;
      const model = item.phone ? w.phone : w.tablet;
      const details = [[w.model,model],[w.deviceId,m.id],[w.mac,m.mac],[w.wifiName,m.ssid]];
      item.network.textContent = m.connected ? w.wifi : w.offline;
      item.network.title = w.virtualWifi;
      item.network.setAttribute('aria-label', w.virtualWifi + ': ' + wifiStatus);
      item.badge.textContent = w.virtual;
      item.badge.title = w.note;
      item.battery.textContent = percent;
      item.charge.title = w.virtualBattery + ': ' + percent;
      item.charge.setAttribute('aria-label', item.charge.title);
      item.el.style.setProperty('--battery-fill', m.level * 100 + '%');
      item.el.classList.toggle('is-charging', m.charging);
      item.el.classList.add('has-battery','is-virtual');
      item.settings.querySelector('[data-virtual-title]').textContent = w.settings;
      item.settings.querySelector('[data-virtual-note]').textContent = w.note;
      const account=item.privateOpen&&aboutVisible(item)?item.identity:null;
      const privateRows=account?[
        ...(account.name?[[w.accountName,account.name]]:[]),[w.accountEmail,account.email]
      ]:[];
      rows(item.settings.querySelector('[data-virtual-rows]'),[...details,...privateRows]);
      if (!item.active) continue;
      const isNet = item.active === 'network';
      item.panelTitle.textContent = isNet ? w.virtualWifi : w.virtualBattery;
      item.panelCopy.textContent = w.note;
      rows(item.panelRows, isNet ? [[w.wifiName,m.ssid],[w.status,wifiStatus],[w.mac,m.mac]]
        : [[w.level,percent],[w.status,m.charging ? w.charging : w.idle],...details]);
      item.toggle.textContent = isNet ? (m.connected ? w.disconnect : w.connect) : (m.charging ? w.stopCharging : w.startCharging);
    }
  }
  function openPanel(item, kind, focusTrigger = false) {
    const previous = item.active;
    item.active = kind;
    item.panel.hidden = !kind;
    item.network.setAttribute('aria-expanded', String(kind === 'network'));
    item.charge.setAttribute('aria-expanded', String(kind === 'battery'));
    if (!kind && focusTrigger && previous) item[previous === 'network' ? 'network' : 'charge'].focus({preventScroll:true});
  }
  function aboutVisible(item) {
    const screen=item.el.closest(item.phone?'.cp-screen':'.tb-screen');
    return screen?.classList.contains('unlocked')===true && !item.settings.closest('[hidden]') &&
      (!item.phone || item.settings.closest('details')?.open===true);
  }
  function dropIdentity(item) {
    item.privateVersion++; item.privateOpen=false; item.identity=null;
  }
  function refreshIdentity(item){
    const auth=window.GKDeviceAuth, visible=aboutVisible(item), member=auth?.session()?.kind==='member';
    if(!visible||!member){
      if(item.privateOpen||item.identity){dropIdentity(item);render();}
      return;
    }
    if(item.privateOpen)return;
    item.privateOpen=true;
    const ticket=++item.privateVersion;
    auth.account().then(account=>{
      if(item.privateVersion!==ticket||!aboutVisible(item)||auth.session()?.kind!=='member'||!auth.isCurrentMember(account.id))return;
      item.identity={name:typeof account.name==='string'?account.name:'',email:typeof account.email==='string'?account.email:''};
      if(!item.identity.email){item.identity=null;return;}
      render();
    }).catch(()=>{/* Account metadata is optional; never show unverified or stale values. */});
  }
  for (const item of surfaces) {
    const update=()=>refreshIdentity(item);
    const visibilityObserver=new MutationObserver(update);
    for(let parent=item.settings;parent&&parent!==document.body;parent=parent.parentElement){
      visibilityObserver.observe(parent,{attributes:true,attributeFilter:['hidden','open']});
    }
    const screen=item.el.closest(item.phone?'.cp-screen':'.tb-screen');
    if(screen)visibilityObserver.observe(screen,{attributes:true,attributeFilter:['class','hidden']});
    if(item.phone)item.settings.closest('details')?.addEventListener('toggle',update);
    for (const [kind,trigger] of [['network',item.network],['battery',item.charge]]) {
      trigger.addEventListener('click', () => {
        openPanel(item, item.active === kind ? null : kind);
        render();
      });
    }
    item.toggle.addEventListener('click', () => {
      if (item.active === 'network') item.mock.connected = !item.mock.connected;
      else if (item.active === 'battery') item.mock.charging = !item.mock.charging;
      render();
    });
    item.el.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !item.active) return;
      event.preventDefault();
      event.stopPropagation();
      openPanel(item, null, true);
    });
    new MutationObserver(render).observe(item.language, { attributes:true, attributeFilter:['lang'] });
  }
  document.addEventListener('click', event => {
    for (const item of surfaces) if (item.active && !event.composedPath().includes(item.el)) openPanel(item, null);
  });
  document.addEventListener('gk:device-session', () => {
    for(const item of surfaces)dropIdentity(item);
    void syncAlias();
    render();
    for(const item of surfaces)refreshIdentity(item);
  });
  window.addEventListener('pagehide',()=>{for(const item of surfaces)dropIdentity(item);render();});
  window.addEventListener('pageshow',()=>{for(const item of surfaces)refreshIdentity(item);});
  reset();
  void syncAlias();
})();
