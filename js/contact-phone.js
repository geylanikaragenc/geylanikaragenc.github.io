(() => {
  const phone = document.querySelector('#iletisim .cphone');
  if (!phone) return;
  const q = selector => phone.querySelector(selector);
  const all = selector => [...phone.querySelectorAll(selector)];
  const read = (key, fallback) => {
    try { return localStorage.getItem('gk_contact_' + key) || fallback; }
    catch (_) { return fallback; }
  };
  const save = (key, value) => {
    try { localStorage.setItem('gk_contact_' + key, value); } catch (_) { /* optional */ }
  };
  let lang = read('lang', 'tr') === 'en' ? 'en' : 'tr';
  const tr = key => (I18N[lang] && I18N[lang][key]) || I18N.tr[key] || key;
  const clock = q('.lk-clock'), date = q('.lk-date'), statusClock = q('.cp-time');
  const lock = q('#cp-lock'), screen = q('#cp-screen'), hint = q('.lk-hint');
  const form = q('#cp-name-form'), input = q('#cp-name-input'), nameError = q('#cp-name-error');
  const welcome = q('#cp-welcome'), hello = q('#cp-hello'), fingerprint = q('.lk-fp');
  const nameKey = 'gk_contact_visitor_name';
  const cleanName = value => value.replace(/[\u202a-\u202e\u2066-\u2069]/g, '').trim().replace(/\s+/g, ' ').slice(0, 32);
  let visitorName = '';
  try {
    if (performance.getEntriesByType?.('navigation')[0]?.type === 'reload') {
      visitorName = cleanName(sessionStorage.getItem(nameKey) || '');
    } else sessionStorage.removeItem(nameKey);
  } catch (_) { /* Keep the chosen name in the current page only. */ }
  let copyMessage = '', copyTimer, scanTint, scanEnd, welcomeTimer;
  function setPrefs() {
    phone.lang = lang;
    all('[data-phone-i18n]').forEach(el => { el.textContent = tr(el.dataset.phoneI18n); });
    all('[data-phone-label]').forEach(el => { el.setAttribute('aria-label', tr(el.dataset.phoneLabel)); });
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
    phone.dataset.theme = value === 'light' ? 'light' : 'dark';
    all('[name="cp-theme"]').forEach(el => { el.checked = el.value === phone.dataset.theme; });
  }
  setPrefs();
  setTheme(read('theme', 'dark'));
  setInterval(updateClock, 20000);

  const setHint = key => {
    hint.dataset.phoneI18n = key;
    hint.textContent = tr(key);
  };
  const focus = el => el.focus({ preventScroll:true });
  const motionReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('az');
  function resetInput() {
    input.value = '';
    input.removeAttribute('aria-invalid');
    nameError.textContent = '';
  }
  function clearOpening() {
    clearTimeout(scanTint);
    clearTimeout(scanEnd);
    clearTimeout(welcomeTimer);
    lock.classList.remove('scan', 'ok');
    lock.removeAttribute('data-stage');
    setHint('lock.hint');
    form.hidden = true;
    welcome.hidden = true;
    hello.textContent = '';
    resetInput();
  }
  function openPhone() {
    form.hidden = true;
    resetInput();
    lock.dataset.stage = 'welcome';
    hello.textContent = tr('contact.welcome').replace('{name}', () => visitorName);
    welcome.hidden = false;
    focus(hello);
    welcomeTimer = setTimeout(() => {
      clearOpening();
      lock.hidden = true;
      screen.classList.add('unlocked');
      focus(q('.cp-act'));
    }, motionReduced() ? 500 : 1000);
  }
  fingerprint.addEventListener('click', () => {
    if (lock.classList.contains('scan') || lock.dataset.stage) return;
    const reduced = motionReduced();
    lock.classList.add('scan');
    setHint('lock.scanning');
    scanTint = setTimeout(() => { lock.classList.add('ok'); setHint('lock.ok'); }, reduced ? 60 : 950);
    scanEnd = setTimeout(() => {
      clearOpening();
      if (visitorName) { openPhone(); return; }
      lock.dataset.stage = 'name';
      form.hidden = false;
      focus(input);
    }, reduced ? 140 : 1500);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.hidden) return;
    const entered = cleanName(input.value);
    if (!entered) {
      input.setAttribute('aria-invalid', 'true');
      nameError.textContent = tr('contact.nameError');
      focus(input);
      return;
    }
    visitorName = entered;
    try { sessionStorage.setItem(nameKey, visitorName); } catch (_) { /* optional */ }
    openPhone();
  });
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    nameError.textContent = '';
  });
  const cancelOpening = () => { clearOpening(); focus(fingerprint); };
  q('#cp-name-cancel').addEventListener('click', cancelOpening);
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

  const apps = all('.cp-acts details');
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
  const soundToggle=q('#cp-sound');
  const paintPhoneSound=()=>{if(soundToggle)soundToggle.checked=!!window.GKSoundControl?.enabledFor('phone');};
  paintPhoneSound();
  document.addEventListener('gk:sound-settings',paintPhoneSound);
  q('#cp-settings').addEventListener('change', ({ target }) => {
    if (target.name === 'cp-lang') {
      lang = target.value === 'en' ? 'en' : 'tr';
      save('lang', lang);
      setPrefs();
    } else if (target.name === 'cp-theme') {
      setTheme(target.value);
      save('theme', phone.dataset.theme);
    } else if (target === soundToggle) {
      window.GKSoundControl?.setEnabledFor('phone',target.checked);
    }
  });
  const reveal = q('#phone-btn');
  let counter = 0;
  function lockPhone(moveFocus) {
    counter++;
    apps.forEach(app => { app.open = false; });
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
  q('#cp-home-lock').addEventListener('click', () => lockPhone(true));
  document.addEventListener('gk:end-guest', () => {
    visitorName = '';
    try { sessionStorage.removeItem(nameKey); } catch (_) { /* in-memory guest cleared */ }
    lockPhone(phone.contains(document.activeElement));
  });
  reveal.addEventListener('click', () => showPhoneNumber(true));
  function showPhoneNumber(moveFocus) {
    if (q('#phone-slot a[href^="tel:"]')) return;
    const n = '51 94 477 3350'.split('').reverse().join('');
    const slot = q('#phone-slot');
    const number = document.createElement('a'), copy = document.createElement('button');
    number.href = 'tel:+9' + n.replace(/\s/g, '');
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
