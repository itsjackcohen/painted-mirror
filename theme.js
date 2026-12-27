// Light or dark: starts from the device's own setting, and remembers your choice if you make one.
(() => {
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)'), KEY = 'mirror-theme', kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', MOON = '<path d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8 8 0 1 0 9.8 9.8z"/>';
  const button = () => document.getElementById('theme');
  function dress() { const dark = root.dataset.theme === 'dark', b = button(), m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#2b2724' : '#f4f3f1'; if (b) { b.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${dark ? SUN : MOON}</svg>`; b.title = dark ? 'Light' : 'Dark'; b.setAttribute('aria-label', dark ? 'Switch to light' : 'Switch to dark'); } }
  function set(t) { root.dataset.theme = t; dress(); dispatchEvent(new Event('themechange')); }
  root.dataset.theme = kept() || (night.matches ? 'dark' : 'light');
  night.addEventListener('change', () => kept() || set(night.matches ? 'dark' : 'light'));
  addEventListener('storage', e => e.key === KEY && e.newValue && set(e.newValue));
  addEventListener('DOMContentLoaded', () => { dress(); button()?.addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(KEY, t); } catch { }
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => set(t)); else set(t);
  }); });
})();
