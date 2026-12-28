// The first painting is painted: a warm underpainting goes on in broad strokes, and the colours follow the same brush
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
export function brush(W, draw, seed = 7, wait = 0) {                     // draw(x, w): lays the finished painting on a canvas w wide
  const R = rnd(seed), N = 7, h = 900, w = Math.round(900 * W), mask = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineCap = 'round'; x.strokeStyle = '#000'; return x; }, A = mask(), B = mask(), lay = document.createElement('canvas'), under = document.createElement('canvas'), tmp = document.createElement('canvas');
  const stroke = i => {                                        // one sweep across the canvas, alternately from the left and from the right
    const y = (i + .5) / N * h, tilt = h * (.05 + .05 * R()), bow = h * (.03 + .05 * R()) * (R() < .5 ? -1 : 1), rev = i % 2, wide = h / N * 1.75, n = 78, hairs = Array.from({ length: n }, (_, k) => { const o = (k + R()) / n - .5, edge = Math.abs(o) * 2; return { o: o * wide, a: (.5 + .5 * R()) * (edge > .82 ? .7 : 1), t: wide / n * (1 + 1.9 * R()), s: -.05 + .07 * R() + edge * .035, e: 1.05 - .1 * R() * R() - edge * .05, dry: R() < .16 ? .35 + .5 * R() : 2, wob: R() * 6, lag: .1 * edge * edge + .09 * R() * R() + .025 * Math.sin(k * .55) + .025 }; });
    const at = (p, q) => { const u = rev ? 1 - p : p, x = -w * .1 + u * w * 1.2, yy = y + (u - .5) * -tilt * 2 + Math.sin(u * 3.14) * bow; return [x, yy + q.o + Math.sin(p * 5 + q.wob) * 2]; }; return { hairs, at, done: [0, 0] };
  }, S = Array.from({ length: N }, (_, i) => stroke(i)), GAP = .17, LONG = .44, LAG = .4, ALL = (N - 1) * GAP + LONG + LAG;
  const pull = (x, s, m, p) => { const p0 = s.done[m]; if (p <= p0) return; s.done[m] = p; const n = Math.max(1, Math.ceil((p - p0) * 14)); for (const q of s.hairs) { const a = Math.max(p0 - q.lag, q.s), b = Math.min(p - q.lag, q.e); if (b <= a) continue; x.globalAlpha = p > q.dry ? q.a * .25 : q.a; x.lineWidth = q.t; x.beginPath(); x.moveTo(...s.at(a, q)); for (let i = 1; i <= n; i++) x.lineTo(...s.at(a + (b - a) * i / n, q)); x.stroke(); } };
  let start = 0, size = 0;
  function layers(cw, ch) { size = cw; for (const c of [lay, under, tmp]) { c.width = cw; c.height = ch; } draw(lay.getContext('2d'), cw); const x = under.getContext('2d'); x.drawImage(lay, 0, 0); x.globalCompositeOperation = 'color'; x.fillStyle = '#a4703c'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'screen'; x.fillStyle = '#4a3119'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'source-over'; }
  return {
    again() { size = 0; },
    frame(x, now) {                                            // true once the painting is finished
      const c = x.canvas; start = start || now + wait * 1000; if (now < start) return false; const t = (now - start) / 1000; if (size !== c.width) layers(c.width, c.height); const fill = ease((t - ALL + .1) / .35); if (fill >= 1) { x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.drawImage(lay, 0, 0); return true; }
      S.forEach((s, i) => { pull(A, s, 0, ease((t - i * GAP) / LONG) * 1.3); pull(B, s, 1, ease((t - LAG - i * GAP) / LONG) * 1.3); });
      const y = tmp.getContext('2d'); y.globalCompositeOperation = 'copy'; y.drawImage(lay, 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(B.canvas, 0, 0, tmp.width, tmp.height);
      x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.drawImage(under, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(A.canvas, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; x.drawImage(tmp, 0, 0); if (fill > 0) { x.globalAlpha = fill; x.drawImage(lay, 0, 0); x.globalAlpha = 1; } return false;
    }
  };
}
