(() => {
  'use strict';
  let serial = 0;
  const conceal = new WeakMap();
  function mask(root = document) {
    root.querySelectorAll('.gk-secret input[type=text]').forEach(input => conceal.get(input)?.());
  }
  function attach(input, lang, kind = 'password') {
    if (conceal.has(input)) return input.parentNode;
    input.id ||= 'gk-password-' + (++serial);
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('autocorrect', 'off');
    const box = document.createElement('span');
    box.className = 'gk-secret';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gk-eye';
    button.setAttribute('aria-controls', input.id);
    button.innerHTML = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12C6 3 18 3 22 12C18 21 6 21 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="gk-eye-slash" d="M3 3L21 21"/></svg>';
    const tr = {password:'Şifreyi',new:'Yeni şifreyi',confirm:'Şifre onayını'}[kind];
    const en = {password:'password',new:'new password',confirm:'password confirmation'}[kind];
    function display(visible) {
      input.type = visible ? 'text' : 'password';
      button.title = lang === 'en' ? (visible ? 'Hide ' : 'Show ') + en : tr + (visible ? ' gizle' : ' göster');
      button.setAttribute('aria-label', button.title);
      button.setAttribute('aria-pressed', String(visible));
    }
    conceal.set(input, () => display(false));
    display(false);
    button.addEventListener('mousedown', e => e.preventDefault());
    button.addEventListener('click', () => {
      if (input.disabled || input.hidden) return;
      const {selectionStart, selectionEnd, selectionDirection} = input;
      display(input.type === 'password');
      if (selectionStart !== null) input.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
    });
    input.replaceWith(box);
    box.append(input, button);
    return box;
  }
  document.addEventListener('submit', e => mask(e.target), true);
  document.addEventListener('invalid', e => { if (e.target.form) mask(e.target.form); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) mask(); });
  window.addEventListener('pagehide', () => mask());
  window.GKPassword = Object.freeze({attach, mask});
})();
