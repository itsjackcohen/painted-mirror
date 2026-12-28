// Light or dark: starts from the device's own setting, and remembers your choice if you make one. The change is a slow dusk or dawn, never a switch
(() => {
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)'), calm = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'mirror-theme', LONG = 1150, kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const COLOURS = ['--wall', '--wallm', '--wall2', '--ink', '--on', '--dim', '--key', '--key2', '--sh', '--say', '--line', '--field'], NUMBERS = ['--lb', '--ls']; let soft = !!window.CSS?.registerProperty;
  for (const [l, syntax, initialValue] of [[COLOURS, '<color>', '#808080'], [NUMBERS, '<number>', '1']]) for (const name of l) try { CSS.registerProperty({ name, syntax, inherits: true, initialValue }); } catch { soft = false; }      // once the browser knows these are colours, it can move them smoothly
  const button = () => document.getElementById('theme'), clamp = v => Math.min(1, Math.max(0, v)), ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, part = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); }; let at = 0, run = 0;
  // the sun and the moon are one drawing: the rays draw in, the disc grows, and a shadow slides across it. t: 0 is the sun, 1 the moon
  function sky(t) {
    const R = 4 + 4.1 * part(t, .12, .85), r = 7.1, d = (R + r) + (6.1 - (R + r)) * part(t, .22, 1), q = .7071, bx = 12 + d * q, by = 12 - d * q; let disc;
    if (d >= R + r - .02) disc = `M${12 - R} 12a${R} ${R} 0 1 1 ${2 * R} 0a${R} ${R} 0 1 1 ${-2 * R} 0z`;
    else { const a = (d * d + R * R - r * r) / (2 * d), h = Math.sqrt(Math.max(0, R * R - a * a)), x = 12 + a * q, y = 12 - a * q, p = [x - h * q, y - h * q], k = [x + h * q, y + h * q]; disc = `M${k[0].toFixed(2)} ${k[1].toFixed(2)}A${r} ${r} 0 ${a > d ? 1 : 0} 1 ${p[0].toFixed(2)} ${p[1].toFixed(2)}A${R.toFixed(2)} ${R.toFixed(2)} 0 ${a > 0 ? 1 : 0} 0 ${k[0].toFixed(2)} ${k[1].toFixed(2)}z`; }
    let rays = ''; const s = 1 - part(t, 0, .42), turn = 55 * part(t, 0, .6); if (s > .02) for (let i = 0; i < 8; i++) { const g = (i * 45 + turn) * Math.PI / 180, a = 5.2 + 1.9 * s, b = a + 2 * s; rays += `M${(12 + a * Math.cos(g)).toFixed(2)} ${(12 + a * Math.sin(g)).toFixed(2)}L${(12 + b * Math.cos(g)).toFixed(2)} ${(12 + b * Math.sin(g)).toFixed(2)}`; }
    return [disc, rays, s];
  }
  function draw() {                                            // the button shows where a tap would take you: the moon by day, the sun by night
    const b = button(), m = document.querySelector('meta[name=theme-color]'), c = [[244, 43], [243, 39], [241, 36]].map(([x, y]) => Math.round(x + (y - x) * at)); if (m) m.content = `rgb(${c})`; if (!b) return;
    if (!b.firstElementChild) b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path/><path/></svg>'; const [d, r, o] = sky(1 - at), [p, q] = b.querySelectorAll('path'); p.setAttribute('d', d); q.setAttribute('d', r || 'M0 0'); q.style.opacity = o; const dark = root.dataset.theme === 'dark'; b.title = dark ? 'Light' : 'Dark'; b.setAttribute('aria-label', dark ? 'Switch to light' : 'Switch to dark');
  }
  const tell = n => dispatchEvent(new Event(n)), goal = () => root.dataset.theme === 'dark' ? 1 : 0;
  function set(t, slow) {
    cancelAnimationFrame(run); if (slow && soft && !calm.matches) { root.style.transition = [...COLOURS, ...NUMBERS].map(n => `${n} ${LONG}ms cubic-bezier(.45,.05,.3,1)`).join(','); root.classList.add('turning'); void root.offsetWidth; } else slow = false;
    root.dataset.theme = t; const from = at, to = goal(), t0 = performance.now(), len = LONG * Math.max(.45, Math.abs(to - from)); tell('themechange');
    if (!slow) { root.dusk = at = to; draw(); tell('dusk'); return; }
    (function step(now) { const k = clamp((now - t0) / len); root.dusk = at = from + (to - from) * ease(k); draw(); tell('dusk'); if (k < 1) run = requestAnimationFrame(step); else { root.style.transition = ''; root.classList.remove('turning'); tell('themechange'); } })(t0);
  }
  const st = document.createElement('style'); st.textContent = '.turning *{transition-property:transform,translate,scale,rotate,opacity,visibility!important}#theme svg{overflow:visible}#theme:active svg{transform:scale(.86)}#theme svg{transition:transform .35s cubic-bezier(.3,1.6,.5,1)}'; document.head.append(st);
  root.dataset.theme = kept() || (night.matches ? 'dark' : 'light'); root.dusk = at = goal();
  night.addEventListener('change', () => kept() || set(night.matches ? 'dark' : 'light', true));
  addEventListener('storage', e => e.key === KEY && e.newValue && set(e.newValue, true));
  addEventListener('DOMContentLoaded', () => { draw(); button()?.addEventListener('click', () => { const t = goal() ? 'light' : 'dark'; try { localStorage.setItem(KEY, t); } catch { } set(t, true); }); });
})();
