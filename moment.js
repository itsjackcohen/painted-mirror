// The moment: you and the painting that answered you, side by side in one finished picture, or a short clip of how it came about
import { framed, B, TALLCARD as FH } from './frame.js';
const TYPE = '-apple-system,BlinkMacSystemFont,"Helvetica Neue","Segoe UI",Arial,sans-serif';
export const plan = wide => { const fw = 800 * wide + 2 * B, mx = 116, top = 104, g = 60; return { wide, fw, top, W: 2 * fw + g + 2 * mx, H: top + FH + 206, L: mx, R: mx + fw + g }; };   // everything in the same units as the frames on the page
export function plate(p, k, col) {                            // the wall with two empty frames on it
  const c = document.createElement('canvas'), x = c.getContext('2d'), w = c.width = Math.round(p.W * k / 2) * 2, h = c.height = Math.round(p.H * k / 2) * 2, g = x.createRadialGradient(w / 2, h * .3, 0, w / 2, h * .3, w * .8); g.addColorStop(0, col.wall); g.addColorStop(.5, col.mid); g.addColorStop(1, col.low); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const empty = document.createElement('canvas'); empty.width = 800 * p.wide; empty.height = 800; const e = empty.getContext('2d'); e.fillStyle = '#1d1c1b'; e.fillRect(0, 0, empty.width, 800); const f = framed(empty, FH * k);
  for (const l of [p.L, p.R]) { for (const [b, y, a] of [[70, 44, '66'], [16, 10, '55'], [4, 2, '55']]) { x.save(); x.shadowColor = col.shade + a; x.shadowBlur = b * k; x.shadowOffsetY = y * k; x.fillStyle = '#3a2817'; x.fillRect((l + 3) * k, (p.top + 3) * k, (p.fw - 6) * k, (FH - 6) * k); x.restore(); } x.drawImage(f, l * k, p.top * k); } return c;
}
export function hang(x, p, k, l, put) {                        // one picture in its frame, with the shadow the frame throws on it
  const a = (l + B) * k, t = (p.top + B) * k, w = 800 * p.wide * k, h = 800 * k; x.save(); x.beginPath(); x.rect(a, t, w, h); x.clip(); x.translate(a, t); put(x, w, h); x.setTransform(1, 0, 0, 1, a, t);
  let g = x.createLinearGradient(0, 0, 0, 16 * k); g.addColorStop(0, '#0000008a'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, w, 16 * k); g = x.createLinearGradient(0, 0, 11 * k, 0); g.addColorStop(0, '#00000060'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 11 * k, h); x.restore();
}
export function label(x, p, k, col, l, name, line, it, a = 1) { // a museum label: who, and what
  const fit = (t, f) => { x.font = f; while (x.measureText(t).width > (p.fw - 8) * k && t.length > 4) t = t.slice(0, -2).trimEnd() + '…'; return t; }, y = p.top + FH; x.globalAlpha = a; x.fillStyle = col.ink; x.fillText(fit(name, `600 ${38 * k}px ${TYPE}`), (l + 4) * k, (y + 78) * k); x.fillStyle = col.dim; x.fillText(fit(line, `${it ? 'italic ' : ''}${35 * k}px ${TYPE}`), (l + 4) * k, (y + 126) * k); x.globalAlpha = 1;
}
const KINDS = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
export const canFilm = () => !!window.MediaRecorder && !!HTMLCanvasElement.prototype.captureStream && KINDS.some(t => MediaRecorder.isTypeSupported(t));
export function run(paint, len, tick) {                       // plays paint(seconds) once; resolves true at the end, or false if stopped
  let dead = false, end; const over = new Promise(r => end = r), t0 = performance.now(); (function f() { if (dead) return; const t = (performance.now() - t0) / 1000; paint(Math.min(t, len)); tick?.(Math.min(1, t / len)); if (t >= len) { dead = true; end(true); return; } requestAnimationFrame(f); })(); return { over, stop() { if (!dead) { dead = true; end(false); } } };
}
export async function film(canvas, play) {                     // records the canvas while play() runs on it
  const type = KINDS.find(t => MediaRecorder.isTypeSupported(t)), s = canvas.captureStream(30), rec = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 9e6 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data); const done = new Promise((r, j) => { rec.onstop = r; rec.onerror = j; }); rec.start(400);
  const whole = await play(); if (whole) await new Promise(r => setTimeout(r, 120)); if (rec.state !== 'inactive') rec.stop(); await done; s.getTracks().forEach(t => t.stop()); return whole && parts.length ? new Blob(parts, { type: type.split(';')[0] }) : null;
}
