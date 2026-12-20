(() => {
  let style = 'js';
  try {
    const mode = localStorage.getItem('gk_theme');
    if (mode === 'color-access') style += ' color-access';
    if (mode === 'light' || (mode === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches)) style += ' light';
  } catch (_) { /* Storage is optional. */ }
  document.documentElement.className = style;
})();
