import { readFace, mirrorFace, WEIGHT, LINES } from './face.js';
import { mannequin } from './figure.js';
import { brush } from './brush.js';
import { framed, B, TALLCARD } from './frame.js';
import { readLook, LOOK } from './look.js';
import { plan, plate, hang as put, label, run, film as record, canFilm } from './moment.js';
import { hall as others, ever } from './hall.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(pointer:coarse)').matches;
const pic = $('pic'), lin = $('lines'), yol = $('youlines'), pc = pic.getContext('2d'), room = $('room'), H = 1, TALL = .75; let W = TALL;      // the mirror in its own units: 3 wide and 4 tall for one person, square for several
// joints: 0 nose, then left/right pairs: 1 2 shoulders, 3 4 elbows, 5 6 wrists, 7 8 hips, 9 10 knees, 11 12 ankles
const LIMB = [[1, 3, 1.1], [3, 5, 1.4], [2, 4, 1.1], [4, 6, 1.4], [7, 9, 1], [9, 11, .8], [8, 10, 1], [10, 12, .8]], SWAP = [0, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11], JW = [1, 1.3, 1.3, 1.1, 1.1, 1.4, 1.4, 1.2, 1.2, 1, 1, 1, 1];
const ICON = {
  photo: ['Upload a photo', '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.7" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>'], stop: ['Close', '<path d="M6 6l12 12M18 6L6 18"/>'],
  split: ['Side by side', '<rect x="3" y="5.5" width="8" height="13" rx="1"/><rect x="13" y="5.5" width="8" height="13" rx="1"/>'], large: ['Large painting', '<rect x="5" y="3.5" width="14" height="17" rx="1"/><path d="M12.5 6h4v5h-4z"/>'],
  save: ['Save', '<path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 19.5h14"/>'], share: ['Share', '<path d="M12 15V4M8.2 7.3L12 3.5l3.8 3.8M8 10.5H6v9.5h12v-9.5h-2"/>'], clip: ['Clip', '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M10.2 9.2v5.6l4.6-2.8z"/>'], still: ['Picture', '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.7" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>'], copy: ['Copy', '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.500a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>'], tick: ['Done', '<path d="M5 12.5l4.5 4.5L19 7.500"/>'],
  next: ['Another match', '<path d="M5 12h14M13 6l6 6-6 6"/>'], turn: ['Flip the camera', '<path d="M4.300 11.200A7.800 7.800 0 0 1 18 7.200L20 9.300M20 4.500v4.800h-4.800M19.700 12.800A7.800 7.800 0 0 1 6 16.800L4 14.700M4 19.500v-4.800h4.800"/>'],
  bin: ['Remove', '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7"/>']
};
const icon = (b, n) => { if (b.dataset.icon === n) return; b.dataset.icon = n; b.innerHTML = `<svg class="i" viewBox="0 0 24 24">${ICON[n][1]}</svg>`; b.title = ICON[n][0]; b.setAttribute('aria-label', ICON[n][0]); };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

// What the mirror is looking at: {kind:'body', P:[person, ...]} with people from left to right, or {kind:'face', r:reading, lm:landmarks}
let hall = null, quest = null, lib = [], face = { mean: [], sd: [] }, mode = 'load', view = 'large', U = null, cur = null, shown = [], lastCut = 0, rank = 0, deck = null, wish = [], log = [];
const blobs = [], bmp = new Map(), ROOM = phone ? 22 : 44;
let said = '', hush = 0;
const say = (t, ms) => { clearTimeout(hush); if (ms) hush = setTimeout(() => say(''), ms); if (t === said) return; said = t; if (t) $('say').textContent = t; $('say').classList.toggle('on', !!t); placeSay(); };
const mid = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2, Math.min(p[a][2], p[b][2])], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const one = p => ({ kind: 'body', P: [p] });

// ---------- how alike are two bodies? limb directions first, then proportions, then how the people stand to one another
function feat(p) {
  const out = [], add = (a, b, w) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1e-6; out.push(x / l, y / l, Math.min(a[2], b[2]), w); };
  for (const [a, b, w] of LIMB) add(p[a], p[b], w);
  const s = mid(p, 1, 2), h = mid(p, 7, 8); add(s, h, 1.2); add(p[1], p[2], .5); add(s, p[0], .8); return out;
}
const swapped = p => SWAP.map(i => p[i]);
function fit(us, qs) {                                        // the size and place at which the painted people sit best on the real ones
  let n = 0, ux = 0, uy = 0, qx = 0, qy = 0;
  for (let k = 0; k < us.length; k++) for (let i = 0; i < 13; i++) { const u = us[k][i], q = qs[k][i], w = JW[i] * u[2] * q[2]; n += w; ux += w * u[0]; uy += w * u[1]; qx += w * q[0]; qy += w * q[1]; }
  n = n || 1e-6; ux /= n; uy /= n; qx /= n; qy /= n; let c = 0, vu = 1e-9, vq = 1e-9;
  for (let k = 0; k < us.length; k++) for (let i = 0; i < 13; i++) { const u = us[k][i], q = qs[k][i], w = JW[i] * u[2] * q[2], a = u[0] - ux, b = u[1] - uy, d = q[0] - qx, e = q[1] - qy; c += w * (a * d + b * e); vu += w * (a * a + b * b); vq += w * (d * d + e * e); }
  return { r: c > 0 ? c * c / (vu * vq) : 0, s: Math.sqrt(vu / vq), ux, uy, qx, qy };
}
// ---------- how alike are two faces? your face is read against your own resting face, once the mirror has seen it for a moment
let rest = null, restAt = 0, style = null, myLook = null, lookAt = 0;
function learnLook(src, w, h, lm, now) {                       // a few times a second, eased, since hair does not change with a smile
  if (myLook && now - lookAt < 300) return; lookAt = now; const l = readLook(src, w, h, lm)?.map((v, i) => clamp((v - style.mean[i]) / style.sd[i], -4, 4)); if (l) myLook = myLook ? myLook.map((v, i) => v + (l[i] - v) * .3) : l;
}
const look13 = f => f.map((v, i) => clamp((v - (i > 2 && i < 11 ? rest ? rest[i] : face.mean[i] : i < 3 ? 0 : face.mean[i])) / face.sd[i], -3.2, 3.2));
function learnRest(f, now) {                                  // drifts towards your calm face within narrow limits, so that a long grin never counts as calm
  if (!rest) { rest = [...face.mean]; restAt = now; } const dt = Math.min(.3, (now - restAt) / 1000); restAt = now;
  for (let i = 3; i < 11; i++) { const m = face.mean[i], sd = face.sd[i], up = f[i] > rest[i], lively = i < 6 && up, k = 1 - Math.exp(-dt / (lively ? 30 : i < 6 ? 1.2 : 6)); rest[i] = clamp(rest[i] + (clamp(f[i], m - 1.2 * sd, m + 1.2 * sd) - rest[i]) * k, m - 1.2 * sd, m + (i < 6 ? .5 : 1.2) * sd); }
}

const aim = (k, sw) => {                                       // where the painting wants to go, before the canvas has to fill the frame
  const q = lib[k]; if (q.kind === 'face') { const s = U.r.tall / q.e.tall; return { s, ux: U.r.x, uy: U.r.y, qx: q.e.x, qy: q.e.y, r: 1 }; }
  return fit(sw ? U.P.map((p, i) => sw[i] ? swapped(p) : p) : U.P, q.P);
};
function place(k, f, wide = W) {                              // move and scale the whole painting; the canvas always fills the frame
  const q = lib[k], lo = Math.max(wide / q.w, H / q.h), s = clamp(f.s, lo, lo * (q.kind === 'face' ? 2.1 : 1.8));
  return { s, x: clamp(f.ux - s * f.qx, wide - s * q.w, 0), y: clamp(f.uy - s * f.qy, H - s * q.h, 0) };
}
// Every painted figure is 33 numbers, laid end to end. Comparing a pose with one of them is then a single short sum, so thousands take a fraction of a millisecond
const FL = 33, packs = {};
function pack() { for (const n of Object.keys(groups)) { if (n === 'face') { packs.face = { keys: Int32Array.from(groups.face), z: Float32Array.from(groups.face.flatMap(k => lib[k].z)), look: Float32Array.from(groups.face.flatMap(k => lib[k].look)) }; continue; } const g = groups[n], d = new Float32Array(g.length * n * FL); let o = 0; for (const k of g) for (const f of lib[k].F) for (let i = 0; i < f.length; i += 4) { d[o++] = f[i] * f[i + 2]; d[o++] = f[i + 1] * f[i + 2]; d[o++] = f[i + 2]; } packs[n] = { keys: Int32Array.from(g), d }; } }
function asker(u) { const c = new Float32Array(FL + 1); let b = .01, base = 0; for (let i = 0, o = 0; i < u.length; i += 4) { const w = u[i + 3] * u[i + 2]; b += w; base += .4 * w; c[o++] = -w * u[i]; c[o++] = -w * u[i + 1]; c[o++] = .6 * w; } for (let i = 0; i < FL; i++) c[i] /= b; c[FL] = base / b; return c; }
function dot(c, d, o) { let a = c[FL]; for (let i = 0; i < FL; i++) a += c[i] * d[o + i]; return a; }
let cost = new Float32Array(0), some = new Float32Array(0);
function closest(keys, n, want) { let m = 0; for (let i = 0; i < n; i++) if (!!blobs[keys[i]] === want) some[m++] = cost[i]; const cap = want ? 140 : 60; if (!m) return []; const top = m <= cap ? Infinity : some.subarray(0, m).sort()[cap - 1], out = []; for (let i = 0; i < n && out.length < cap; i++) if (cost[i] <= top && !!blobs[keys[i]] === want) out.push([cost[i], keys[i], null, i]); return out; }
function matches() {                                          // the closest paintings on hand, best first. Closer ones that are not here yet are sent for
  if (!U) return []; const face = U.kind === 'face', G = packs[face ? 'face' : U.P.length]; if (!G) return []; const keys = G.keys, n = keys.length; if (cost.length < n) { cost = new Float32Array(n); some = new Float32Array(n); } let ask = null;
  if (face) { const z = look13(U.r.f), q = G.z; let sum = 0; for (let i = 0; i < 13; i++) sum += WEIGHT[i]; for (let a = 0, o = 0; a < n; a++, o += 13) { let t = 0; for (let i = 0; i < 13; i++) { const d = z[i] - q[o + i]; t += WEIGHT[i] * Math.min(4, d * d); } cost[a] = t / sum; } if (U.look) { const l = U.look, p = G.look; for (let a = 0, o = 0; a < n; a++) { let t = 0; for (let i = 0; i < 24; i++, o++) { const d = p[o] - l[i]; t += LOOK[i] * Math.min(4, d * d); } cost[a] += .42 * t; } } }      // of equally good expressions, the one whose hair, hat or beard is most like yours
  else { ask = U.P.map(p => [asker(feat(p)), asker(feat(swapped(p)))]); const m = ask.length, d = G.d; for (let a = 0, o = 0; a < n; a++) { let t = 0; for (let i = 0; i < m; i++, o += FL) t += Math.min(dot(ask[i][0], d, o), dot(ask[i][1], d, o) + .06); cost[a] = t / m; } }
  if (quest) { const a = keys.indexOf(quest.k); if (a >= 0) { cost[a] *= .7; let r = 0; for (let i = 0; i < n; i++) if (cost[i] < cost[a]) r++; quest.r = r; send(quest.k); } }      // the painting you are after gets a head start
  const finish = l => { for (const e of l) { if (ask) e[2] = ask.map((c, i) => { const o = (e[3] * ask.length + i) * FL; return dot(c[1], G.d, o) + .06 < dot(c[0], G.d, o); }); const f = aim(e[1], e[2]), m = place(e[1], f); e[0] += (face ? 0 : 1.3 * (1 - f.r)) + (face ? .16 : .3) * Math.min(1, Math.abs(Math.log(m.s / f.s))) + (face ? .45 : .7) * Math.min(.6, Math.hypot(m.x + m.s * f.qx - f.ux, m.y + m.s * f.qy - f.uy)); } return l.sort((x, y) => x[0] - y[0]); };
  const here = finish(closest(keys, n, true)), away = finish(closest(keys, n, false)); wish = []; for (const e of away.slice(0, 24)) if (!here.length || e[0] < here[Math.min(3, here.length - 1)][0] - .006) wish.push(e[1]);
  for (const k of wish.slice(0, mode === 'cam' ? 5 : mode === 'show' ? 1 : 8).reverse()) send(k); return here.slice(0, 80);
}

// ---------- paintings
async function bitmap(k) {
  if (bmp.has(k)) { const b = bmp.get(k); bmp.delete(k); bmp.set(k, b); return b; }
  const b = await createImageBitmap(blobs[k]); bmp.set(k, b); if (bmp.size > ROOM) for (const [o, x] of bmp) if (o !== cur?.k && o !== k) { x.close?.(); bmp.delete(o); break; } return b;
}
let level = .2, jumps = [];
function expose(k, now) {                                     // even out exposure, and never allow more than three big jumps in a second
  const l = lib[k].l; let g = Math.min(1.7, Math.max(.6, (level / l) ** .5)); const last = cur?.lum ?? level;
  jumps = jumps.filter(t => now - t < 1000);
  if (Math.abs(l * g - last) > .09) { if (jumps.length >= 3) g = (last + Math.sign(l * g - last) * .085) / l; else jumps.push(now); }
  level += (l * g - level) * .12; return clamp(g, .3, 2.4);
}
function lay(x, w, b, q, wide = W) {                          // draw one placed painting, w wide
  const u = w / wide, a = [q.m.x * u, q.m.y * u, q.m.s * lib[q.k].w * u, q.m.s * lib[q.k].h * u], g = q.g ** (1 / 2.2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.drawImage(b, ...a);
  if (g < 1) { x.globalAlpha = 1 - g; x.fillStyle = '#000'; x.fillRect(0, 0, w, u); } else if (g > 1.01) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, g - 1); x.drawImage(b, ...a); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
}
let painter = null;                                            // the first painting is painted in front of you; after that they cut
const paint = () => { if (!cur) return; if (painter) painter.again(); else lay(pc, pic.width, cur.b, cur); };
let asked = 0, capT = 0;
async function cut(k, sw) {                                   // hard cut
  const n = ++asked; let b; try { b = await bitmap(k); } catch { blobs[k] = null; return; } if ((n !== asked && cur) || !U) return;
  if ((lib[k].kind === 'face') !== (U.kind === 'face') || (U.kind === 'body' && lib[k].P.length !== U.P.length)) return;
  const now = performance.now(), g = expose(k, now), f = aim(k, sw); cur = { k, sw, b, g, f, lum: lib[k].l * g, m: place(k, f), at: now };
  shown = shown.filter(x => x !== k); shown.push(k); if (shown.length > 30) shown.shift(); lastCut = now; paint();
  if (mode === 'cam' || mode === 'pose') { log.push({ t: now, k, f, g, wide: W }); while (log.length > 2 && now - log[1].t > FILM) log.shift(); }
  clearTimeout(capT); $('cap').classList.add('away'); capT = setTimeout(caption, painter ? 1100 : mode === 'photo' ? 0 : 170);      // never leave the last painting's name under this one
}
function caption() { if (!named) return; const q = lib[cur.k]; $('who').textContent = q.a; $('what').textContent = q.t; $('when').textContent = q.y ? ', ' + q.y : ''; $('cap').href = q.u; $('cap').title = `${q.t}. See it at ${q.c}`; $('cap').style.opacity = ''; $('cap').classList.remove('away'); }
let choosing = false, ahead = false;
async function choose(force) {
  while (force && choosing) await new Promise(r => setTimeout(r, 15));                                  // a photo must get its painting, even if a cut is under way
  if (!U || choosing || !ready) return; const now = performance.now(), hold = calm ? 900 : U.kind === 'face' ? 190 : mode === 'cam' ? 125 : mode === 'show' ? 150 : 105;
  if (!force && now - lastCut < hold) return;
  const m = matches(); if (!m.length) return; choosing = true;
  try {
    if (force) { deck = m; for (rank = 0; rank < Math.min(6, m.length); rank++) { await cut(m[rank][1], m[rank][2]); if (cur?.k === m[rank][1]) break; } return; }
    let best = null, mine = null; const soft = U.kind === 'face' ? .3 : .07;
    for (const e of m.slice(0, 60)) { const i = shown.indexOf(e[1]); if (e[1] === cur?.k) { mine = e[0]; continue; } const c = e[0] + (i < 0 ? 0 : soft * (i + 1) / shown.length); if (!best || c < best[0]) best = [c, e[1], e[2]]; }
    if (mine === null && cur) mine = 9;
    if (!cur || (best && best[0] < mine * (U.kind === 'face' ? .86 : .88) - .004)) await cut(best[1], best[2]);
    else if (mode === 'cam') { const f = aim(cur.k, cur.sw), p = place(cur.k, f); if (Math.hypot(p.x - cur.m.x, p.y - cur.m.y) + Math.abs(p.s - cur.m.s) * lib[cur.k].h * .5 > .05 && now - cur.at > 250) { cur.m = p; cur.f = f; paint(); log.push({ t: now, k: cur.k, f, g: cur.g, wide: W }); } }
  } finally { choosing = false; }
  if (!ahead) { ahead = true; (async () => { for (const e of m.slice(0, 4)) if (!bmp.has(e[1]) && blobs[e[1]]) await bitmap(e[1]).catch(() => { }); ahead = false; })(); }   // get the likeliest next paintings ready, so a cut lands at once
}

// ---------- the line figure: ink on an empty wall, white over a picture
const HAND = [5, 6, 11, 12, 0, 3, 4, 9, 10]; let held = -1, grip = 0, ink = '#1d1c1b';
let frozen = null;                                              // set while the finished picture is up
const posing = () => mode === 'show' || mode === 'pose';
const wooden = (c, x, dx = 0) => { const u = c.height; mannequin(x, U.P[0].map(p => [(p[0] + dx) * u, p[1] * u]), document.documentElement.dataset.theme === 'dark' ? '#0009' : '#2a251f4d'); };
function lines() {                                             // the mannequin stands in the empty frame; over a painting there are only handles, so that nothing covers it
  for (const c of [lin, yol]) {
    const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (!U || (frozen && (c === lin || !posing()))) continue;
    if (c === lin) { if (mode === 'load') { if (man === null) wooden(c, x); } else if (posing() && view === 'large' && !painter) handles(x, c.width, U.P[0]); continue; }
    if (posing()) { if (video) continue; if (man) man.card(U.P[0], c.width, c.height); else wooden(c, x); if (view === 'split') touch(x, c.width, U.P[0]); }
    else if (mode !== 'load') { if (U.kind === 'face') features(x, c.width); else U.P.forEach(p => figure(x, c.width, p)); }
  }
}
const scale = w => Math.max(w / 800, (w < 260 ? .34 : .5) * Math.min(2, devicePixelRatio || 1));
function handles(x, w, body) {                                 // five soft handles on the painting; the bones show only while you pull one
  const u = w / W, q = scale(w); if (held >= 0) { x.globalAlpha = grip; figure(x, w, body); x.globalAlpha = 1; }
  for (const i of [0, 5, 6, 11, 12]) { const [px, py] = body[i], r = (11 + (i === held ? 8 * grip : 0)) * q; x.shadowColor = '#0008'; x.shadowBlur = 12 * q; x.shadowOffsetY = 2 * q; x.beginPath(); x.arc(px * u, py * u, r, 0, 7); x.fillStyle = i === held ? '#fff' : '#ffffffd0'; x.fill(); x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetY = 0; }
  pulse(x, w, body, '#fff');
}
function touch(x, w, body) {                                   // on the mannequin itself, only the hand you hold lights up
  const u = w / W, q = scale(w); if (held >= 0 && held !== 7) { const p = body[held]; x.beginPath(); x.arc(p[0] * u, p[1] * u, (22 + 12 * grip) * q, 0, 7); x.strokeStyle = ink; x.globalAlpha = .55 * grip; x.lineWidth = 3 * q; x.stroke(); x.globalAlpha = 1; } pulse(x, w, body, ink);
}
function pulse(x, w, body, col) { if (mode !== 'show' || said !== hint || calm) return; const u = w / W, q = scale(w), t = (performance.now() / 1400) % 1, p = body[6]; x.beginPath(); x.arc(p[0] * u, p[1] * u, (14 + 38 * t) * q, 0, 7); x.strokeStyle = col; x.globalAlpha = (1 - t) * .8; x.lineWidth = 4 * q; x.stroke(); x.globalAlpha = 1; }
function features(x, w) {                                     // the face as the mirror reads it
  const u = w / W, L = U.lm, q = scale(w); x.lineJoin = x.lineCap = 'round';
  for (const [c, t] of [['#0000004a', 5], ['#fff', 2.4]]) { x.strokeStyle = c; x.lineWidth = t * q; x.beginPath(); for (const l of LINES) l.forEach((i, n) => n ? x.lineTo(L[i][0] * u, L[i][1] * u) : x.moveTo(L[i][0] * u, L[i][1] * u)); x.stroke(); }
}
function figure(x, w, body) {                                  // thin white bones, over a picture
  const u = w / W, q = scale(w), a0 = x.globalAlpha, P = body.map(p => [p[0] * u, p[1] * u, p[2]]), s = mid(P, 1, 2), seg = [[P[1], P[2]], [P[7], P[8]], [P[1], P[7]], [P[2], P[8]], ...LIMB.map(([a, b]) => [P[a], P[b]]), [s, P[0]]]; x.lineCap = x.lineJoin = 'round';
  for (const [c, t] of [['#00000052', 9], ['#fff', 4]]) { x.strokeStyle = c; x.lineWidth = t * q; x.beginPath(); for (const [a, b] of seg) if (Math.min(a[2], b[2]) > .4) { x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke(); }
  x.fillStyle = '#fff'; for (const p of P) if (p[2] > .4) { x.beginPath(); x.arc(p[0], p[1], 5 * q, 0, 7); x.fill(); } x.globalAlpha = a0;
}
const T = .21, LEN = { arm: .62 * T, fore: .56 * T, thigh: .88 * T, shin: .86 * T };
function proportion() {                                       // give the figure its full limb lengths back before it is posed by hand
  const B = U.P[0], go = (a, b, l) => { const x = B[b][0] - B[a][0], y = B[b][1] - B[a][1], d = Math.hypot(x, y) || 1; return [B[a][0] + x / d * l, B[a][1] + y / d * l, 1]; };
  for (const o of [0, 1]) { B[3 + o] = go(1 + o, 3 + o, LEN.arm); B[5 + o] = go(3 + o, 5 + o, LEN.fore); B[9 + o] = go(7 + o, 9 + o, LEN.thigh); B[11 + o] = go(9 + o, 11 + o, LEN.shin); } B.forEach(p => p[2] = 1);
}
function reach(B, a, b, c, l1, l2, x, y) {                    // two-bone reach: a stays put, c goes to the finger, b bends the way it already bends
  let dx = x - B[a][0], dy = y - B[a][1], d = Math.hypot(dx, dy) || 1e-6; const side = Math.sign((B[b][0] - B[a][0]) * dy - (B[b][1] - B[a][1]) * dx) || 1; dx /= d; dy /= d;
  const D = Math.max(Math.min(d, l1 + l2 - .001), Math.abs(l1 - l2) + .001), m = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  B[b] = [B[a][0] + dx * m + dy * h * side, B[a][1] + dy * m - dx * h * side, 1]; B[c] = [B[a][0] + dx * D, B[a][1] + dy * D, 1];
}
function drag(i, x, y) {
  const B = U.P[0];
  if (i === 5 || i === 6) reach(B, i - 4, i - 2, i, LEN.arm, LEN.fore, x, y); else if (i >= 11) reach(B, i - 4, i - 2, i, LEN.thigh, LEN.shin, x, y);
  else if (i === 0) { const s = mid(B, 1, 2), d = Math.hypot(x - s[0], y - s[1]) || 1, l = clamp(d, .32 * T, .6 * T); B[0] = [s[0] + (x - s[0]) / d * l, s[1] + (y - s[1]) / d * l, 1]; }
  else if (i === 3 || i === 4 || i === 9 || i === 10) { const a = i - 2, c = i + 2, l = i < 5 ? LEN.arm : LEN.thigh, d = Math.hypot(x - B[a][0], y - B[a][1]) || 1, o = [B[c][0] - B[i][0], B[c][1] - B[i][1]]; B[i] = [B[a][0] + (x - B[a][0]) / d * l, B[a][1] + (y - B[a][1]) / d * l, 1]; B[c] = [B[i][0] + o[0], B[i][1] + o[1], 1]; }
  else { const h = mid(B, 7, 8), s = mid(B, 1, 2), dx = x - (h[0] + s[0]) / 2, dy = y - (h[1] + s[1]) / 2; U.P[0] = B.map(p => [p[0] + dx, p[1] + dy, 1]); }
}
const at = e => { const r = e.target.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
function grab(x, y, touch, on) {                               // which joint is under the finger, on the painting or on the man himself. A fingertip needs the same room however small he is drawn
  if (!U || U.kind !== 'body' || !posing() || frozen) return -1; const B = U.P[0], tall = on.getBoundingClientRect().height || 1; let b = -1, d = clamp((touch ? 24 : 14) / tall, touch ? .08 : .05, .15); for (const i of HAND) { const e = Math.hypot(B[i][0] - x, B[i][1] - y) * (i === 0 || i === 5 || i === 6 || i > 10 ? .8 : 1); if (e < d) { d = e; b = i; } }
  const small = on === yol && view === 'large', h = mid(B, 7, 8), s = mid(B, 1, 2), o = Math.hypot((h[0] + s[0]) / 2 - x, (h[1] + s[1]) / 2 - y); if (small && o < .1 && !(b === 5 || b === 6)) return -1; if (b < 0 && !small && o < .09) b = 7; return b;      // in the small picture his chest moves the picture, everything else moves him
}
let poke = null;                                               // a press only becomes a pull once it moves, so that a tap stays a tap
for (const c of [lin, yol]) {
  c.addEventListener('pointerdown', e => { const [x, y] = at(e), i = grab(x, y, e.pointerType !== 'mouse', c); if (i < 0 || held >= 0) return; e.stopPropagation(); poke = { i, c, x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { const [x, y] = at(e); if (poke?.c === c && held < 0) { if (Math.hypot(e.clientX - poke.x, e.clientY - poke.y) < 4 || !posing() || U?.kind !== 'body') return; engage(); held = poke.i; grip = 0; deck = null; c.classList.add('drag'); if (mode !== 'pose') { shape(TALL); U = one(U.P[0].map(p => [...p])); proportion(); setMode('pose'); } rank = 0; say(''); } if (held < 0) { c.classList.toggle('near', grab(x, y, false, c) >= 0); return; } if (poke?.c !== c) return; drag(held, clamp(x, 0, W), clamp(y, 0, H)); lines(); choose(); });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { const tap = poke?.c === c && held < 0; if (poke?.c === c) poke = null; if (tap && c === yol && t === 'pointerup') look(view === 'large' ? 'split' : 'large'); if (held >= 0) { held = -1; c.classList.remove('drag'); lines(); if (mode === 'pose') settle().then(() => mode === 'pose' && held < 0 && choose()); } });
}
lin.addEventListener('click', () => { if (mode === 'photo' && !frozen) another(); });

// ---------- arrival: a figure walks into the empty frame as the first paintings come in. Its walk is the average of every walker measured in the paintings
let WALK = null, come = 0, walkX = -.12, phase = 40, begun = 0;
function stride(x) { const f = ((phase % 360) + 360) % 360 / 15, i = Math.floor(f), t = f - i, a = WALK.w[i % 24], b = WALK.w[(i + 1) % 24], k = .68 / 1000; return Array.from({ length: 13 }, (_, j) => [x + (a[2 * j] + (b[2 * j] - a[2 * j]) * t) * k, .52 + (a[2 * j + 1] + (b[2 * j + 1] - a[2 * j + 1]) * t) * k, 1]); }
function arrive(now, dt) {
  if (!WALK) return; begun = begun || now; const goal = -.12 + .495 * Math.max(come, .82 * (1 - Math.exp((begun - now) / 9000))), v = calm ? 0 : Math.min(.52, Math.max(0, goal - walkX) * 3.2);
  if (calm) walkX = .375; walkX += v * dt; phase += v * dt / (.6 * .68) * 360; U = one(stride(walkX)); lines();
  if (ready && come >= 1 && walkX > .355) { from = U.P[0]; setMode('show'); say(hint); }
}
let reel = [], t0 = 0, from = null;
const ease = x => x * x * (3 - 2 * x), hint = 'Drag a hand, or turn on the camera';
function stance(p) { const s = mid(p, 1, 2), h = mid(p, 7, 8), l = Math.hypot(s[0] - h[0], s[1] - h[1]) || 1, k = T / l, ys = p.map(a => a[1]), c = (Math.min(...ys) + Math.max(...ys)) / 2, cx = (s[0] + h[0]) / 2; return p.map(a => [(a[0] - cx) * k + W / 2, (a[1] - c) * k + .54, 1]); }
function dance(now) { const step = 2100, go = 1150, n = reel.length; if (!n) return; const t = calm ? 0 : Math.max(0, now - t0) / step, j = Math.floor(t), i = j % n, f = calm ? 1 : ease(Math.min(1, (t % 1) * step / go)), a = j === 0 && from ? from : reel[(i + n - 1) % n], b = reel[i]; U = one(a.map((p, q) => [p[0] + (b[q][0] - p[0]) * f, p[1] + (b[q][1] - p[1]) * f, 1])); }

// ---------- two framed cards that move like objects
const card = () => ({ x: 0, y: 0, s: .1, o: 0, r: 0, vx: 0, vy: 0, vs: 0, vo: 0, vr: 0, tx: 0, ty: 0, ts: .1, to: 0, still: false }), A = { paint: card(), you: card() }; let corner = [1, 0], placed = false, pull = null;
const wideCard = () => 800 * W + 2 * B, CH = TALLCARD; let hung = false;   // the frames go up only when there is something to put in them
function shape(w) {                                            // the frame opens into a square when somebody joins, and closes again when they leave
  if (w === W) return; const d = (w - W) / 2; W = w; dress(); if (cur) { cur.f = { ...cur.f, ux: cur.f.ux + d }; cur.m = place(cur.k, cur.f); } arrange(); paint();
}
function dress() { room.style.setProperty('--W', W); $('ring').setAttribute('viewBox', `0 0 ${800 * W} 800`); for (const q of document.querySelectorAll('#ring rect')) q.setAttribute('width', 800 * W - 10); }
function arrange() {
  const cd = wideCard(), vw = room.clientWidth, vh = room.clientHeight, p = A.paint, y = A.you, has = mode !== 'load' || !!man; low = vh < 520 && vw > vh * 1.2; document.body.classList.toggle('low', low); document.body.dataset.view = view;      // low: a phone on its side, where the controls stand in a column on the right
  const bar = $('bar'), key = $('go').offsetHeight || 68, words = parseFloat(getComputedStyle($('cap')).fontSize) * 2.7 + 4, big = view === 'large', st = getComputedStyle(bar), safe = low ? 0 : parseFloat(st.bottom) || 34, side = low ? key + 2 * (parseFloat(st.right) || 14) : 0, left = low && big ? 226 : 0, edge = low ? 14 : Math.max(10, vw * .035), room2 = low ? 0 : clamp(vh * .027, 14, 30);
  const top = low ? big ? 12 : 50 : 46 + clamp((vh - 720) * .03, 0, 16), foot = low ? big ? 12 : words + 20 : 13 + words + room2 + key + safe, aw = vw - left - side - (low ? big ? 0 : 2 * edge : 2 * edge), ah = Math.max(150, vh - top - foot), midX = left + (vw - left - side) / 2;
  if (view === 'large') {
    p.ts = Math.min(aw / cd, ah / CH, 1.3); p.tx = midX - cd * p.ts / 2; p.ty = top + (ah - CH * p.ts) / 2; const s = p.ts * clamp(104 / (cd * p.ts), .29, .36), m = p.ts * B + Math.max(7, p.ts * 14);
    if (has) { y.ts = s; y.tx = corner[0] ? p.tx + cd * p.ts - cd * s - m : p.tx + m; y.ty = corner[1] ? p.ty + CH * p.ts - CH * s - m : p.ty + m; y.to = 1; } else { y.ts = .06; y.tx = midX - 19; y.ty = vh - safe - 60; y.to = 0; }
  } else {
    const g = clamp(vw * .022, 10, 34), row = Math.min((aw - g) / (2 * cd), ah / CH, 1.15), col = Math.min(aw / cd, (ah - g) / (2 * CH), 1.15); stacked = W > TALL && col > row; p.ts = y.ts = stacked ? col : row; y.to = 1; const w = 2 * cd * p.ts + g, h = 2 * CH * p.ts + g;
    if (stacked) { p.tx = y.tx = midX - cd * p.ts / 2; y.ty = top + (ah - h) / 2; p.ty = y.ty + CH * p.ts + g; } else { y.tx = midX - w / 2; p.tx = y.tx + cd * p.ts + g; p.ty = y.ty = top + (ah - CH * p.ts) / 2; }
  }
  if (frozen) { const { p: q } = frozen, pad = low ? 12 : clamp(vh * .032, 14, 40), head = !low && hall?.on ? Math.max(0, 54 - pad) : 0, room4 = low ? 0 : key + safe + 10, z = Math.min((vw - side - Math.max(16, vw * .05)) / q.W, (vh - 2 * pad - head - room4) / q.H, 1.05), x0 = (vw - side - q.W * z) / 2, y0 = pad + head + (vh - 2 * pad - head - room4 - q.H * z) / 2; $('rare').style.transform = `translate(-50%,${y0 - 13}px) translateY(-100%)`; frozen.at = [x0, y0, z]; p.ts = y.ts = z; y.tx = x0 + q.L * z; p.tx = x0 + q.R * z; p.ty = y.ty = y0 + q.top * z; y.to = 1; Object.assign($('print').style, { width: q.W * z + 'px', height: q.H * z + 'px', transform: `translate(${x0}px,${y0}px)` }); }
  p.to = hung ? 1 : 0; if (!hung) y.to = 0; for (const c of [p, y]) c.still = false; if (!placed) { placed = true; for (const c of [p, y]) Object.assign(c, { x: c.tx, y: c.ty, s: c.ts, o: c.to }); }
  const cw = cd * p.ts, wide = cw >= 300 || view === 'large' || stacked; room.dataset.view = view; const aside = low && big, under = low && !big; $('cap').classList.toggle('right', view === 'split' && !wide && !under); $('cap').style.transform = aside ? `translate(max(18px, env(safe-area-inset-left, 0px)),${vh - (hall?.on ? 56 : $('credit').offsetHeight) - 26}px) translateY(-100%)` : `translate(${(wide || under ? p.tx + 3 : y.tx)}px,${p.ty + CH * p.ts + 13}px)`; $('cap').style.width = (aside ? p.tx - 40 : under ? vw - side - p.tx - 12 : wide ? cw - 6 : vw - side - 2 * y.tx) + 'px';
  const d = Math.min(2, devicePixelRatio || 1), r = Math.max(120, Math.round(800 * W * p.ts * d)), ry = Math.max(120, Math.round(800 * W * (y.to ? y.ts : p.ts) * d)), tall = v => Math.round(v / W);
  if (pic.width !== r || pic.height !== tall(r)) { for (const c of [pic, lin]) { c.width = r; c.height = tall(r); } paint(); } if (yol.width !== ry || yol.height !== tall(ry)) { yol.width = ry; yol.height = tall(ry); } lines(); placeSay();
}
let stacked = false, low = false;
function placeSay() {                                          // the hint sits low on the picture you can touch, or above the pair when there is room there
  const p = A.paint, y = A.you, cd = wideCard(), both = view === 'split' && !stacked, above = both && p.ty > 106, c = above ? p : both ? y : p, x = above ? (p.tx + cd * p.ts + y.tx) / 2 : c.tx + cd / 2 * c.ts;
  const q = $('say'); q.style.setProperty('--fit', (above ? 400 : Math.max(132, (cd - 2 * B) * c.ts - 14)) + 'px'); q.style.width = ''; if (q.firstChild && q.offsetHeight > 48) { const g = document.createRange(); g.selectNodeContents(q); const L = [...g.getClientRects()], w = Math.max(0, ...L.map(v => v.width)); if (L.length > 1 && w) q.style.width = Math.ceil(w) + 2 * parseFloat(getComputedStyle(q).paddingLeft) + 2 + 'px'; }      // on two lines, it hugs its words
  q.style.transform = `translate(calc(${x}px - 50%),${above ? p.ty - 16 : c.ty + (CH - B) * c.ts - clamp(c.ts * 26, 7, 16)}px) translateY(-100%)`;
}
function move(dt) {
  for (const n of ['paint', 'you']) {
    const c = A[n]; if (c.still) continue; const k = calm ? 4000 : 230, z = calm ? 130 : 25; let e = 0;
    for (const [a, v, t] of [['x', 'vx', 'tx'], ['y', 'vy', 'ty'], ['s', 'vs', 'ts'], ['o', 'vo', 'to']]) { if (pull && n === 'you' && (a === 'x' || a === 'y')) continue; for (let i = 0; i < 4; i++) { c[v] += ((c[t] - c[a]) * k - c[v] * z) * dt / 4; c[a] += c[v] * dt / 4; } e += Math.abs(c[t] - c[a]) * (a === 's' || a === 'o' ? 600 : 1) + Math.abs(c[v]) * (a === 's' || a === 'o' ? 60 : .1); }
    if (e < .4 && !pull) { c.still = true; for (const [a, t] of [['x', 'tx'], ['y', 'ty'], ['s', 'ts'], ['o', 'to']]) c[a] = c[t]; c.vx = c.vy = c.vs = c.vo = 0; }
    if (c.r || c.vr) { for (let i = 0; i < 4; i++) { c.vr += (-c.r * 150 - c.vr * 4.6) * dt / 4; c.r += c.vr * dt / 4; } if (Math.abs(c.r) + Math.abs(c.vr) * .1 < .02) c.r = c.vr = 0; else c.still = false; }
    const el = $(n), half = wideCard() / 2; el.style.transform = `translate3d(${c.x}px,${c.y}px,0) scale(${Math.max(.01, c.s)})` + (c.r ? ` translate(${half}px,0) rotate(${c.r}deg) translate(${-half}px,0)` : ''); el.style.opacity = clamp(c.o, 0, 1); el.style.visibility = c.o < .02 ? 'hidden' : 'visible';
  }
}
{
  const y = $('you'), c = A.you;                              // flick the small picture to any corner; tap it to stand side by side
  y.addEventListener('pointerdown', e => { if (mode === 'load' || held >= 0 || frozen) return; pull = { x: e.clientX, y: e.clientY, ox: c.x, oy: c.y, t: performance.now(), far: 0 }; c.vx = c.vy = 0; y.setPointerCapture(e.pointerId); });
  y.addEventListener('pointermove', e => { if (!pull) return; const dx = e.clientX - pull.x, dy = e.clientY - pull.y, now = performance.now(), dt = Math.max(8, now - pull.t) / 1000; pull.far = Math.max(pull.far, Math.hypot(dx, dy)); if (view === 'split') return; const nx = pull.ox + dx, ny = pull.oy + dy; c.vx = .6 * c.vx + .4 * (nx - c.x) / dt; c.vy = .6 * c.vy + .4 * (ny - c.y) / dt; c.x = nx; c.y = ny; c.still = false; pull.t = now; });
  const end = () => { if (!pull) return; const tap = pull.far < 7; pull = null; if (tap) look(view === 'large' ? 'split' : 'large'); else if (view === 'large') { const p = A.paint; corner = [c.x + wideCard() / 2 * c.s + c.vx * .18 > p.tx + wideCard() / 2 * p.ts ? 1 : 0, c.y + CH / 2 * c.s + c.vy * .18 > p.ty + CH / 2 * p.ts ? 1 : 0]; arrange(); } };
  y.addEventListener('pointerup', end); y.addEventListener('pointercancel', end);
}

// ---------- trackers, loaded only when they are needed: one for bodies, one for faces
let waiting = false, V = null, files = null; const T1 = {}, arc = f => $('arc').style.strokeDashoffset = 1 - f, load = {}, told1 = () => waiting && arc(.04 + .92 * ((load.wasm || 0) * .4 + (load.pose || 0) * .35 + (load.face || 0) * .25));
// Each reader works in the background, away from the page (reader.js). Where a browser cannot do that, the same readers run in the page itself
function worker(url) {
  const w = new Worker(url), wait = new Map(); let n = 0; w.onmessage = ({ data: d }) => { if (d.load) { load[d.load] = d.f; told1(); return; } const q = wait.get(d.id); wait.delete(d.id); d.bad ? q[1](Error(d.bad)) : q[0](d.r); }; w.onerror = e => { e.preventDefault?.(); for (const q of wait.values()) q[1](Error(e.message || 'worker')); wait.clear(); };
  return (job, d = {}, t = []) => new Promise((r, j) => { wait.set(++n, [r, j]); w.postMessage({ id: n, job, ...d }, t); });
}
const within = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(Error('slow')), ms))]), ways = {};
const small = {}, shrink = (key, src, w, h, most) => { const k = Math.min(1, most / Math.max(w, h)), c = small[key] ??= new OffscreenCanvas(1, 1), a = Math.round(w * k), b = Math.round(h * k); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } c.getContext('2d').drawImage(src, 0, 0, a, b); return c.transferToImageBitmap(); };
const seers = () => ways.body ??= (async () => {               // look(which, picture, w, h, now): 'solo' follows one person quickly; 'many' looks for up to four; 'photo' takes its time
  try { if (!window.OffscreenCanvas) throw 0; const ask = worker('reader.js'); await within(ask('start'), 90000); return { warm: which => ask('warm', { which }), look: (which, src, w, h, t) => { const image = shrink('body', src, w, h, which === 'solo' ? 640 : which === 'many' ? 960 : 1600); return ask('body', { which, image, t }, [image]); } }; } catch (e) { console.warn(e); }
  const make = which => bodies(which, which === 'photo' ? 'IMAGE' : 'VIDEO', which === 'solo' ? 1 : 4); await make('solo'); return { warm: make, look: async (which, src, w, h, t) => { const l = await make(which); return (which === 'photo' ? l.detect(src) : l.detectForVideo(src, t)).landmarks; } };
})().catch(e => { ways.body = null; throw e; });
const facers = () => ways.face ??= (async () => {
  try { if (!window.OffscreenCanvas) throw 0; const ask = worker('face/reader.js'); await within(ask('start'), 90000); return (src, w, h, fresh) => { const image = shrink('face', src, w, h, 720); return ask('face', { image, fresh }, [image]); }; } catch (e) { console.warn(e); }
  await faces(); return (src, w, h, fresh) => { if (fresh) mesh.reset(); return readFaceOf(src, w, h); };
})().catch(e => { ways.face = null; throw e; });
let seer = null, facer = null; const readers = async () => { [seer, facer] = await Promise.all([seers(), facers()]); };
async function bytes(u, key, total) { const r = await fetch(u); if (!r.ok) throw Error('load'); const rd = r.body.getReader(), parts = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; load[key] = Math.min(1, n / total); told1(); } return new Uint8Array(await new Blob(parts).arrayBuffer()); }
async function bodies(kind, run, num) {
  if (T1[kind]) return T1[kind];
  if (!V) { const [m, wasm] = [bytes('track/pose.task', 'pose', 5777746), bytes('track/vision_wasm_internal.wasm', 'wasm', 9437184)]; V = await import('./track/vision.mjs'); files = { model: await m, wasm: URL.createObjectURL(new Blob([await wasm], { type: 'application/wasm' })) }; }
  const make = delegate => V.PoseLandmarker.createFromOptions({ wasmLoaderPath: new URL('track/vision_wasm_internal.js', document.baseURI).href, wasmBinaryPath: files.wasm }, { canvas: document.createElement('canvas'), baseOptions: { modelAssetBuffer: files.model.slice(), delegate }, runningMode: run, numPoses: num, minPoseDetectionConfidence: num > 1 ? .4 : .5 });   // a canvas of our own: Safari refuses the hidden one it would make itself
  try { T1[kind] = await make('CPU'); } catch { T1[kind] = await make('GPU'); } return T1[kind];
}
let mesh = null, meshGot = null;
async function faces() {
  if (mesh) return mesh;                                     // it keeps to its own small page, because the two readers use the same global names
  const f = document.createElement('iframe'); f.src = 'face/frame.html'; f.title = 'Face reader'; f.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
  await new Promise((r, j) => { f.onload = r; f.onerror = j; document.body.append(f); }); if (!f.contentWindow.FaceMesh) throw Error('face');
  const m = new f.contentWindow.FaceMesh({ locateFile: f => f }); m.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: .5, minTrackingConfidence: .5, useCpuInference: true }); m.onResults(r => meshGot = r.multiFaceLandmarks?.[0] || null); await m.initialize(); load.face = 1; return mesh = m;
}
const still0 = document.createElement('canvas');
async function readFaceOf(src, w, h) {                         // hand it a small still: quicker to read, and a video from this page means nothing to its own page
  const k = Math.min(1, 720 / Math.max(w, h)); still0.width = Math.round(w * k); still0.height = Math.round(h * k); still0.getContext('2d').drawImage(src, 0, 0, still0.width, still0.height);
  meshGot = null; await mesh.send({ image: still0 }); return meshGot && meshGot.map(p => [p.x, p.y, p.z]);
}
const slowLine = () => { const c = navigator.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')); };
function warmUp() { if (!ways.body && !slowLine() && window.OffscreenCanvas) readers().then(() => seer.warm('many')).catch(() => { }); }   // after the opening, get the readers ready, so that the camera answers at once

const MP = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const map = (vw, vh, flip, z = 1) => { const k = Math.max(W / vw, H / vh) * z, ox = (W - vw * k) / 2, oy = (H - vh * k) / 2; return { k, f: (x, y) => [(flip ? 1 - x : x) * vw * k + ox, y * vh * k + oy] }; };   // camera picture to mirror, cropped to the mirror's shape
function body(lm, M, flip) { const p = MP.map(i => { const a = lm[i], b = M.f(a.x, a.y), inside = a.x > -.03 && a.x < 1.03 && a.y > -.03 && a.y < 1.03; return [b[0], b[1], inside ? clamp(((a.visibility ?? 1) - .25) / .5, 0, 1) : 0]; }); return flip ? swapped(p) : p; }   // in a mirror, left and right change places
function headOf(lm, vw, vh) { const d = Math.hypot((lm[7].x - lm[8].x) * vw, (lm[7].y - lm[8].y) * vh), e = Math.hypot((lm[2].x - lm[5].x) * vw, (lm[2].y - lm[5].y) * vh), m = Math.hypot(((lm[2].x + lm[5].x) / 2 - (lm[9].x + lm[10].x) / 2) * vw, ((lm[2].y + lm[5].y) / 2 - (lm[9].y + lm[10].y) / 2) * vh); return Math.max(d * 1.25, e * 2.6, m * 2.6); }   // about chin to hairline
function faceState(lm, vw, vh, M, flip) { const r = readFace(lm, vw, vh), g = flip ? mirrorFace(r) : r, c = M.f(r.x / vw, r.y / vh); return { kind: 'face', r: { ...g, x: c[0], y: c[1], tall: r.tall * M.k }, lm: lm.map(p => M.f(p[0], p[1])) }; }
function people(all, vw, vh, M, flip, wide) {                       // everyone who is really taking part, from left to right
  const L = all.map(lm => { const p = body(lm, M, flip), s = mid(p, 1, 2), h = mid(p, 7, 8), size = Math.max(Math.hypot(s[0] - h[0], s[1] - h[1]), Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1])); return { p, size, x: s[0], ok: s[2] > .4 && (wide || (s[0] > -.02 && s[0] < W + .02)), lm }; }).filter(o => o.ok), big = Math.max(0, ...L.map(o => o.size));
  const keep = []; for (const o of L.sort((a, b) => b.size - a.size)) if (o.size > big * .38 && !keep.some(k => Math.abs(k.x - o.x) < .3 * Math.min(k.size, o.size) && Math.hypot(k.p[0][0] - o.p[0][0], k.p[0][1] - o.p[0][1]) < .4 * o.size)) keep.push(o); return keep.slice(0, 4).sort((a, b) => a.x - b.x);
}

// ---------- camera
let crowds = false, zoom = 1, video = null, stream = null, lost = 0, quiet = 0, noCam = false, rear = false, cams = 0, eye = 0, rung = -1, crowd = false, probe = 0, near = false, nearT = 0, seen = -1, busy = false, count = 1, countT = 0;
const sorry = 'The camera reader couldn’t start in this browser. You can still drag the figure.';
async function startCam() {
  if (stream || waiting || mode === 'load' || noCam) return;
  waiting = true; engage(); state('wait'); arc(.04); say('Your picture stays on this device'); arrange();
  try { stream = await lens(); }
  catch (e) { waiting = false; blind(); state('off'); arrange(); say(e?.name === 'NotFoundError' ? 'No camera found. Take or choose a photo instead.' : 'The camera is blocked for this page. Allow it in your browser, or tap again to take a photo.', 7000); return; }
  try {
    video = await glass(stream); $('photoview').hidden = true; $('youglass').prepend(video); if (man) man.canvas.hidden = true; zoom = 1; show(video); arrange();
    told1(); await readers(); if (!stream) return; arc(1); U = null; rest = myLook = null; zoom = 1; quiet = 0; log = []; crowd = near = false; count = 1; shape(TALL); setMode('cam'); state('on'); awake(true); lost = performance.now(); say(quest ? quest.tip : rear ? 'Point it at somebody' : 'Make a face, or step back and strike a pose', quest ? 7000 : 5000); if (quest) quest.at = performance.now() + 5500; if (phone) navigator.mediaDevices.enumerateDevices().then(l => { cams = l.filter(d => d.kind === 'videoinput').length; fifth(); }).catch(() => { });
    seer.warm('many').then(() => crowds = true).catch(() => { });
  } catch (e) { stopCam(); say(sorry, 6000); } finally { waiting = false; arrange(); }
}
async function lens() { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: rear ? 'environment' : 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }), f = s.getVideoTracks()[0]?.getSettings?.().facingMode; if (f) rear = f === 'environment'; eye++; return s; }      // what comes back can be the other camera, if there is only one
async function glass(s) { const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = s; v.className = rear ? 'rear' : ''; await v.play(); return v; }
// An iPhone's cameras lie on their sides, and its own video display can turn the picture without turning the box it is in, which squashes everybody. So on those the video stays out of sight,
// and every new frame of it is drawn on a canvas instead: the same upright picture that the readers get
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let drawn = -1;
function camera(x, w, h) { const a = video.videoWidth, b = video.videoHeight, k = Math.max(w / a, h / b) * zoom; x.setTransform(1, 0, 0, 1, 0, 0); if (zoom < 1) { x.fillStyle = '#1d1c1b'; x.fillRect(0, 0, w, h); } if (!rear) x.setTransform(-1, 0, 0, 1, w, 0); x.drawImage(video, (w - a * k) / 2, (h - b * k) / 2, a * k, b * k); x.setTransform(1, 0, 0, 1, 0, 0); }
function show(v) { const c = $('camview'), fit = () => v === video && v.videoWidth && frameVideo(v.videoWidth, v.videoHeight); fit(); v.onresize = fit; v.classList.toggle('under', APPLE); c.hidden = !APPLE; drawn = -1; }
function redraw() {                                            // called with every turn of the page's clock while the camera is on
  if (!video || !APPLE || frozen || video.readyState < 2 || !video.videoWidth) return; const c = $('camview'), fresh = c.width !== yol.width || c.height !== yol.height; if (!fresh && drawn === video.currentTime) return; if (fresh) { c.width = yol.width; c.height = yol.height; } drawn = video.currentTime; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; camera(x, c.width, c.height);
}
async function turn() {                                        // the other side of the phone. That picture is not a mirror, so it is shown the right way round
  if (!stream || waiting || frozen || mode !== 'cam') return; waiting = true; const was = rear; rear = !was; eye++; ringTo(0); stream.getTracks().forEach(t => t.stop()); $('youglass').animate([{ scale: '1 1' }, { scale: '0 1' }, { scale: '1 1' }], { duration: calm ? 1 : 460, easing: 'ease-in-out' });
  try { let s; try { s = await lens(); } catch { rear = was; s = await lens(); } if (!video) { s.getTracks().forEach(t => t.stop()); return; } stream = s; const v = await glass(s); if (!video) return; video.srcObject = null; video.replaceWith(v); video = v; seen = -1; rest = myLook = U = null; tape = []; log = []; quiet = 0; crowd = near = false; count = 1; zoom = 1; shape(TALL); show(v); lost = performance.now(); if (rear === was) { cams = 1; fifth(); say('This is the only camera here', 3000); } else say(rear ? 'Point it at somebody' : 'Make a face, or step back and strike a pose', 4000); }
  catch (e) { console.warn(e); stopCam(); say('The camera stopped. Tap it to start again.', 5000); } finally { waiting = false; }
}
let lamp = null, away = 0;                                      // while the camera is on the screen stays awake; and if you leave the page for a minute, the camera goes off by itself
const awake = async on => { try { if (!on) { const l = lamp; lamp = null; await l?.release(); } else if (!lamp && navigator.wakeLock && document.visibilityState === 'visible') { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => lamp = null); } } catch { } };
document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.visibilityState === 'hidden') { if (stream) away = setTimeout(stopCam, 60000); } else if (stream) awake(true); });
function stopCam() { awake(false); clearTimeout(away); stream?.getTracks().forEach(t => t.stop()); stream = null; video?.remove(); video = null; $('camview').hidden = true; quest = null; state('off'); rung = -1; ringTo(0); back(); }
const state = s => { room.dataset.cam = s; const x = s === 'on' || mode === 'photo', own = mode === 'photo' && s !== 'on' && s !== 'wait'; room.dataset.own = own; $('go').title = s === 'on' || own ? 'Make a picture of this' : 'Use the camera'; $('go').setAttribute('aria-label', $('go').title); $('goword').textContent = s === 'on' ? 'Keep' : own ? 'Share' : noCam ? 'Take photo' : 'Camera'; icon($('side'), x ? 'stop' : 'photo'); $('sideword').textContent = x ? 'Close' : 'Upload'; $('photo').hidden = x || s === 'wait'; $('side').tabIndex = x ? 0 : -1; $('snap').hidden = !noCam || s === 'wait' || own; $('go').tabIndex = noCam && !own ? -1 : 0; };
function widen(who, vw, vh) {                                 // several people rarely fit a tall frame, so step back until they all do
  let z = 1; if (who.length > 1) { const need = Math.max(...who.map(o => Math.abs(o.x - W / 2) + o.size * .62)); z = clamp(W / 2 / need, Math.min(W / vw, H / vh) / Math.max(W / vw, H / vh), 1); }
  if (Math.abs(z - zoom) > (z < zoom ? .015 : .07) || (z === 1 && zoom !== 1)) zoom = Math.abs(z - zoom) < .02 ? z : zoom + (z - zoom) * .3; frameVideo(vw, vh);
}
function frameVideo(vw, vh) { const M = map(vw, vh, false, zoom), [x, y] = M.f(0, 0); Object.assign(video.style, { width: vw * M.k * 800 + 'px', height: vh * M.k * 800 + 'px', left: `calc(50% + ${(x - W / 2) * 800}px)`, top: y * 800 + 'px' }); }
const blind = () => { noCam = true; $('go').tabIndex = -1; }, ringTo = f => { for (const r of document.querySelectorAll('#ring rect')) r.style.strokeDashoffset = 1 - f; $('ring').style.opacity = f > 0 && f < 1 ? 1 : 0; };
function blend(old, p) { return old.map((a, i) => { const d = Math.hypot(p[i][0] - a[0], p[i][1] - a[1]), k = Math.min(1, .35 + d * 14); return [a[0] + (p[i][0] - a[0]) * k, a[1] + (p[i][1] - a[1]) * k, a[2] + (p[i][2] - a[2]) * .4]; }); }
let stir = 1, tape = [], reelT = 0; const TAPE = 40;
function roll(now) {                                           // the last three seconds of you, small, for the clip. They never leave this page
  if (now - reelT < 66 || !video || video.readyState < 2) return; reelT = now; if (tape.length && tape[0].wide !== W) tape = []; const f = tape.length >= TAPE ? tape.shift() : { c: document.createElement('canvas') }, h = 560, w = Math.round(h * W); if (f.c.width !== w || f.c.height !== h) { f.c.width = w; f.c.height = h; } f.t = now; f.wide = W;
  camera(f.c.getContext('2d'), w, h); tape.push(f);
}
async function see(now) {
  roll(now);
  if (busy || !video || !seer || video.readyState < 2 || seen === video.currentTime) return; seen = video.currentTime; busy = true;
  try {
    const vw = video.videoWidth, vh = video.videoHeight, mine = eye, flip = !rear, many = crowds, early = near && count === 1 ? facer(video, vw, vh) : null, gone = () => !stream || mode !== 'cam' || !!frozen || eye !== mine; early?.catch(() => { }); let M = map(vw, vh, flip);
    let all; if (crowd && many) all = await seer.look('many', video, vw, vh, now); else { all = await seer.look('solo', video, vw, vh, now); if (many && now - probe > 1100) { probe = now; const a = await seer.look('many', video, vw, vh, now); if (people(a, vw, vh, M, flip, true).length > 1) { crowd = true; all = a; } } }
    let who = people(all || [], vw, vh, M, flip, crowd); if (who.length === 1 && crowd) who = who.filter(o => o.x > -.02 && o.x < W + .02); if (gone()) return;
    if (!who.length) { ringTo(0); quiet = 0; if (now - lost > 900) { say(rear ? 'Nobody there yet' : 'Step into view'); rest = myLook = null; } return; } lost = now;
    // how many people, once it has been steady for a moment
    if (who.length === count) countT = now; else if (now - countT > (who.length > count ? 250 : 700)) { count = who.length; countT = now; U = null; if (count === 1) crowd = false; shape(count > 1 ? 1 : TALL); return; }
    if (who.length !== count) return; widen(who, vw, vh);
    let still = 1;
    if (count === 1) {                                        // close up, the mirror reads your face; further back, your body
      const o = who[0], big = headOf(o.lm, vw, vh) * M.k, hands = Math.max(o.p[5][2], o.p[6][2]) > .5, want = quest ? big > (quest.w[4] === 'face' ? .12 : .42) : big > .3 || (big > .17 && !hands); if (want === near) nearT = now; else if (now - nearT > (U ? 450 : 0)) { near = want; nearT = now; U = null; }
      if (near) {
        const lm = await (early || facer(video, vw, vh)); if (gone()) return; if (!lm) { near = false; return; }
        const s = faceState(lm, vw, vh, M, flip); learnRest(s.r.f, now); learnLook(video, vw, vh, lm, now); s.look = myLook;
        if (U?.kind === 'face') { const a = U.r, b = s.r; let mv = Math.hypot(a.x - b.x, a.y - b.y) * 2; b.f = a.f.map((v, i) => { const d = Math.abs(b.f[i] - v) / (face.sd[i] || 1); mv += d * .012; return v + (b.f[i] - v) * Math.min(1, .3 + d * .5); }); for (const n of ['x', 'y', 'tall']) b[n] = a[n] + (b[n] - a[n]) * .5; still = mv; }
        U = s;
      }
    }
    if (count > 1 || !near) { if (zoom !== 1) M = map(vw, vh, flip, zoom); const P = who.map(o => zoom === 1 ? o.p : body(o.lm, M, flip)); if (U?.kind === 'body' && U.P.length === P.length) { let mv = 0, n = 0; U.P.forEach((a, k) => a.forEach((j, i) => { mv += Math.hypot(P[k][i][0] - j[0], P[k][i][1] - j[1]) * Math.min(j[2], P[k][i][2]); n++; })); still = mv / n * 5.7; U = { kind: 'body', P: U.P.map((a, k) => blend(a, P[k])) }; } else U = { kind: 'body', P }; }
    if (!U) return; stir += (Math.min(still, .4) - stir) * .3; if (stir < (count > 1 ? .062 : .045)) quiet = quiet || now;   // judged over half a second, since nobody stands like a statue
    else { quiet = 0; if (cur?.k !== rung) rung = -1; } if (said === 'Step into view' || said === 'Nobody there yet') say(''); if (quest && now > quest.at && said !== 'Hold it') { quest.at = now + 700; say(hall.heat(quest.r ?? 9999, quest.w, U)); }
    choose(); lines(); const f = !quiet || !cur || cur.k === rung || (quest && cur.k !== quest.k) ? 0 : Math.min(1, (now - Math.max(quiet + 350, cur.at + 450)) / 1300); ringTo(Math.max(0, f)); if (f > .12 && f < 1) say('Hold it'); else if (said === 'Hold it') say(''); if (f >= 1) { rung = cur.k; keep(); }
  } catch (e) { console.warn(e); } finally { busy = false; }
}

// ---------- a photo
async function useFile(f) {
  if (!f || mode === 'load' || waiting) return; if (stream) stopCam(); const im = new Image(), url = URL.createObjectURL(f); im.src = url;
  try { await im.decode(); } catch { say('That file couldn’t be opened as a picture.', 5000); return; } waiting = true; engage(); state('wait'); arc(.04); say('');
  try {
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    told1(); await readers(); const vw = c.width, vh = c.height, seenHere = await seer.look('photo', c, vw, vh); let who = people(seenHere, vw, vh, { k: 1 / vh, f: (x, y) => [x * W, y] }, false), S = null; waiting = false;
    const big = who.length === 1 ? headOf(who[0].lm, vw, vh) / vh : 0, hands = who.length === 1 && Math.max(who[0].p[5][2], who[0].p[6][2]) > .5;
    if (who.length < 2 && (!who.length || big > .19 || (big > .12 && !hands))) { const lm = await facer(c, vw, vh, true); if (lm) { shape(TALL); const r = readFace(lm, vw, vh), M = frameOf(c, [[r.x - r.tall * .55, r.y - r.tall * .55], [r.x + r.tall * .55, r.y + r.tall * .75]], .46); rest = myLook = null; S = faceState(lm, vw, vh, M, false); learnLook(c, vw, vh, lm, 0); S.look = myLook; } }
    if (S || who.length) shape(!S && who.length > 1 ? 1 : TALL); if (!S && who.length) { const pts = who.flatMap(o => MP.map(i => o.lm[i]).filter(a => a.x > 0 && a.x < 1 && a.y > 0 && a.y < 1 && (a.visibility ?? 1) > .4).map(a => [a.x * vw, a.y * vh])), M = frameOf(c, [[Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1]))], [Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]], .78); S = { kind: 'body', P: who.map(o => body(o.lm, M, false)) }; }
    if (!S) { setMode(mode); state('off'); say('No face or body found. Try a clearer photo.', 6000); return; }
    setMode('photo'); U = S; $('photoview').hidden = false; shown = []; lines(); state('wait'); arc(.96); await settle(); if (mode === 'photo') await choose(true); state('off'); if (mode !== 'photo') return; if (cur) count1(cur.k); say(phone ? 'Tap the painting for another match' : 'Click the painting for another match', 4500);
  } catch (e) { console.warn(e); waiting = false; state('off'); arrange(); say(sorry, 6000); }
}
function frameOf(c, [[x0, y0], [x1, y1]], share) {            // crop the photo around the people and draw it into the frame
  const cover = Math.max(W / c.width, H / c.height), k0 = Math.min(Math.max(cover, share * .8 * H / (y1 - y0 + 1)), share * H / (y1 - y0 + 1), .88 * W / (x1 - x0 + 1)), k = k0 > cover * .84 ? Math.max(k0, cover) : k0, keep = (o, d, D) => d > D ? clamp(o, D - d, 0) : (D - d) / 2, ox = keep(W / 2 - k * (x0 + x1) / 2, k * c.width, W), oy = keep(H * .5 - k * (y0 + y1) / 2, k * c.height, H);
  const v = $('photoview'), g = v.getContext('2d'), u = 1000; v.width = 1000 * W; v.height = 1000; g.fillStyle = '#1d1c1b'; g.fillRect(0, 0, v.width, v.height); g.drawImage(c, ox * u, oy * u, c.width * k * u, c.height * k * u); return { k, f: (x, y) => [x * c.width * k + ox, y * c.height * k + oy] };
}
for (const i of ['photo', 'snap']) $(i).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; useFile(f); });
{
  let depth = 0; const has = e => [...(e.dataTransfer?.types || [])].includes('Files'), over = on => room.classList.toggle('over', on);   // or drop it anywhere, or paste it
  addEventListener('dragenter', e => { if (has(e) && !$('wall').open) { e.preventDefault(); depth++; over(true); say('Drop your photo'); } }); addEventListener('dragover', e => has(e) && e.preventDefault());
  addEventListener('dragleave', e => { if (has(e) && --depth <= 0) { depth = 0; over(false); say(mode === 'show' ? hint : ''); } });
  addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); depth = 0; over(false); say(''); if (!$('wall').open) useFile([...e.dataTransfer.files].find(f => f.type.startsWith('image/')) || e.dataTransfer.files[0]); });
  addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f && !$('wall').open) useFile(f); });
}

// ---------- keep a painting, with the picture of you that it answered
const kept = [];
function snapYou() { const c = document.createElement('canvas'); const w = c.width = 1000 * W; c.height = 1000; const x = c.getContext('2d'); if (mode === 'cam' && video) { x.fillStyle = '#1d1c1b'; x.fillRect(0, 0, w, 1000); camera(x, w, 1000); return c; } if (mode === 'photo') { x.drawImage($('photoview'), 0, 0, w, 1000); return c; } if (posing()) { const g = x.createRadialGradient(w / 2, 300, 0, w / 2, 300, 900); g.addColorStop(0, css('--wall')); g.addColorStop(1, css('--wallm')); x.fillStyle = g; x.fillRect(0, 0, w, 1000); if (man) x.drawImage(man.snap(U.P[0], w, 1000), 0, 0); else wooden(c, x); return c; } return null; }
const tint = () => ({ wall: css('--wall'), mid: css('--wallm'), low: css('--wall2'), ink: css('--ink'), dim: css('--dim'), shade: document.documentElement.dataset.theme === 'dark' ? '#000000' : '#2a251f' });
const nameOf = q => [q.a, q.t + (q.y ? ', ' + q.y : '')], whoOf = o => o.n ? `${o.who}, ${ever(o.n)}` : o.who, HOME = 'thepaintedmirror.com';
function printOf(o, k, base) {                                 // the finished picture
  const p = plan(o.wide), col = tint(), c = document.createElement('canvas'), b = base || plate(p, k, col), x = c.getContext('2d'); c.width = b.width; c.height = b.height; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0); put(x, p, k, p.L, (x, w, h) => x.drawImage(o.you, 0, 0, w, h)); put(x, p, k, p.R, (x, w, h) => x.drawImage(o.pic, 0, 0, w, h)); label(x, p, k, col, p.L, whoOf(o), HOME); label(x, p, k, col, p.R, ...nameOf(lib[o.k]), true); return c;
}
function keep() {                                              // both pictures stop, come together, and become one
  if (!cur || mode === 'load' || frozen || painter || !named) return; const now = performance.now(), c = document.createElement('canvas'); c.width = 1000 * W; c.height = 1000; lay(c.getContext('2d'), c.width, cur.b, cur);
  const o = { k: cur.k, wide: W, pic: c, you: snapYou(), who: posing() ? 'Wooden figure' : count > 1 || (U.kind === 'body' && U.P.length > 1) ? 'Us' : 'You' }, same = kept.findIndex(a => a.k === cur.k); if (same >= 0) kept.splice(same, 1); kept.unshift(o); if (kept.length > (phone ? 16 : 40)) kept.pop();
  o.n = !posing() && hall?.had(cur.k) || 0; const cuts = script(now); frozen = { o, p: plan(W), cuts, tape: mode === 'cam' ? tape : [], end: now, kind: 'picture' }; tape = []; video?.pause(); ringTo(0); say(''); document.body.classList.add('still'); arrange(); lines(); const me = frozen, develop = () => { const big = printOf(o, 1.25); me.big = big; me.file = new Promise(r => big.toBlob(r, 'image/jpeg', .93)); if (me.kind === 'picture') picture(); };
  $('rare').className = ''; setTimeout(() => { if (frozen !== me) return; develop(); document.body.classList.add('printed'); if (mode === 'cam') idle(me.star ? 12000 : 7000); }, calm ? 30 : 640);
  if (!posing()) count1(cur.k, me).then(n => { if (!n || frozen !== me) return; const late = me.big && o.n !== n; o.n = n; if (late) develop(); });
}
async function count1(k, me) {                                 // tell the wall, and say how many people have had this one before you
  const p = U.kind === 'body' ? U.P.length : 1, n = await hall?.mine(k, p) || 0; if (n && me && frozen === me) { const b = hall.boast(k, n, p), r = $('rare'); r.textContent = b.text; if (b.star) { me.star = true; if ($('backarc').getAnimations().length) idle(12000); } r.className = b.text ? 'on' + (b.star ? ' star' : '') : ''; } if (quest?.k === k) quest = null; return n;
}
function script(now) {                                         // which paintings the clip shows, and when, in seconds before the end
  if (mode === 'cam') { const from = Math.max(now - 2900, tape[0]?.t ?? now), L = log.filter((e, i) => e.wide === W && (log[i + 1]?.t ?? 1e15) > from && blobs[e.k]).slice(-18); if (now - from > 900 && L.length > 1) return { len: (now - from) / 1000, list: L.map(e => ({ k: e.k, g: e.g, m: place(e.k, e.f), t: Math.max(0, (e.t - from) / 1000) })) }; }
  const l = lib[cur.k].l * cur.g, near = matches().filter(e => e[1] !== cur.k).slice(0, 5).reverse(); const list = near.map((e, i) => ({ k: e[1], g: clamp(l / lib[e[1]].l, .5, 1.9), m: place(e[1], aim(e[1], e[2])), t: i * .24 })); list.push({ k: cur.k, g: cur.g, m: cur.m, t: list.length * .24 }); return { len: list.length * .24 - .24 + .02, list };
}
let nap = 0;                                                   // standing back from the camera, nobody can press a button, so the mirror takes up again by itself
function idle(ms) { clearTimeout(nap); const h = $('backarc'); h.getAnimations().forEach(a => a.cancel()); if (!ms) return; h.animate([{ strokeDashoffset: 0, opacity: 1 }, { strokeDashoffset: 1, opacity: 1 }], { duration: ms }); nap = setTimeout(resume, ms); }
function buttons() { const s = frozen; if (!s) return; const film = s.kind === 'clip', send = $('send'); icon(send, s.done ? 'tick' : phone ? 'share' : 'save'); $('sendword').textContent = s.done || (phone ? 'Share' : 'Save'); send.disabled = film && !s.clip; icon($('kind'), film ? 'still' : 'clip'); $('kindword').textContent = film ? 'Picture' : 'Clip'; send.setAttribute('aria-label', $('sendword').textContent + (film ? ' the clip' : ' the picture')); $('kind').setAttribute('aria-label', film ? 'Show the picture' : 'Show the clip'); $('kindslot').hidden = !canFilm(); $('copyslot').hidden = phone || film || !window.ClipboardItem || !navigator.clipboard?.write; }
function told(t) { const s = frozen; if (!s) return; s.done = t; buttons(); setTimeout(() => { if (frozen === s) { s.done = ''; buttons(); } }, 1800); }
async function clip() {                                        // your last three seconds beside the paintings that answered them, then the match
  const s = frozen, { p, o, cuts: q } = s, v = $('print'), k = 1280 / p.W, x = v.getContext('2d'), HOLD = 2.4, col = tint(), base = plate(p, k, col); s.kind = 'clip'; s.playing?.stop(); buttons(); idle(0);
  try { for (const e of q.list) await bitmap(e.k); } catch { } if (frozen !== s || s.kind !== 'clip') return; v.width = base.width; v.height = base.height; x.imageSmoothingQuality = 'high'; const from = s.end - q.len * 1000;
  const frame = t => { x.drawImage(base, 0, 0); const over = t >= q.len; let f = null; if (!over) for (const a of s.tape) { if ((a.t - from) / 1000 <= t) f = a; else { f = f || a; break; } } put(x, p, k, p.L, (x, w, h) => x.drawImage(f ? f.c : o.you, 0, 0, w, h)); let e = q.list[0]; for (const a of q.list) if (a.t <= t) e = a; put(x, p, k, p.R, (x, w, h) => { const b = !over && bmp.get(e.k); if (b) lay(x, w, b, e, o.wide); else x.drawImage(o.pic, 0, 0, w, h); }); if (over) { const a = ease(Math.min(1, (t - q.len) / .4)); label(x, p, k, col, p.L, whoOf(o), HOME, false, a); label(x, p, k, col, p.R, ...nameOf(lib[o.k]), true, a); } };
  const go = tick => { s.playing = run(frame, q.len + HOLD, tick); return s.playing.over; }; frame(0);
  if (!s.clip) { const arc = $('sendarc'); try { s.clip = await record(v, () => go(f => arc.style.strokeDashoffset = 1 - f)); } catch (e) { console.warn(e); } arc.style.strokeDashoffset = 1; if (frozen !== s) return; if (!s.clip && s.kind === 'clip') { s.kind = 'picture'; picture(); told('No clip here'); return; } buttons(); }
  while (frozen === s && s.kind === 'clip') { if (!await go()) break; await new Promise(r => setTimeout(r, 500)); }
}
function picture() { const s = frozen, v = $('print'); s.kind = 'picture'; s.playing?.stop(); v.width = s.big.width; v.height = s.big.height; v.getContext('2d').drawImage(s.big, 0, 0); buttons(); }
$('kind').onclick = () => { if (!frozen?.big) return; if (frozen.kind === 'clip') picture(); else clip(); };
$('send').onclick = async () => { const s = frozen; if (!s?.big) return; idle(0); const film = s.kind === 'clip', b = film ? s.clip : await s.file; if (b && await give(b, 'The Painted Mirror.' + (film ? b.type.includes('mp4') ? 'mp4' : 'webm' : 'jpg'))) told(phone ? 'Shared' : 'Saved'); };
$('copy').onclick = async () => { const s = frozen; if (!s?.big) return; idle(0); try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => s.big.toBlob(r, 'image/png')) })]); $('copyword').textContent = 'Copied'; } catch { $('copyword').textContent = 'Not allowed'; } setTimeout(() => $('copyword').textContent = 'Copy', 1800); };
$('back').onclick = () => resume();
for (const t of ['pointermove', 'pointerdown', 'keydown']) addEventListener(t, e => { if (frozen && e.isTrusted) idle(0); }, { passive: true });
function resume() {                                            // back to the mirror; the print goes to your wall
  const s = frozen; if (!s) return; frozen = null; idle(0); s.playing?.stop(); s.tape = null; quiet = 0; stir = 1; const printed = document.body.classList.contains('printed'); document.body.classList.remove('still', 'printed'); video?.play().catch(() => { }); lost = performance.now(); log = []; man?.fresh(); arrange(); pile(); lines();
  if (!printed) return; const f = document.createElement('div'), g = document.createElement('canvas'), [x0, y0, z] = s.at, w = s.p.W * z, r = $('pile').getBoundingClientRect(), o = room.getBoundingClientRect(); f.id = 'fly'; g.width = 640; g.height = Math.round(640 * s.p.H / s.p.W); g.getContext('2d').drawImage(s.big, 0, 0, g.width, g.height); f.style.width = w + 'px'; f.append(g); room.append(f);
  f.animate([{ transform: `translate(${x0}px,${y0}px)`, opacity: 1 }, { transform: `translate(${r.left - o.left}px,${r.top - o.top + 10}px) scale(${42 / w})`, opacity: 1 }], { duration: calm ? 1 : 560, easing: 'cubic-bezier(.45,0,.2,1)' }).finished.catch(() => { }).then(() => { f.remove(); $('pile').animate([{ scale: 1.18 }, { scale: 1 }], { duration: 320, easing: 'ease-out' }); });
}
function pile() { const b = $('pile'), k = kept[0]; b.classList.toggle('off', !k); b.setAttribute('aria-label', `Kept paintings, ${kept.length}`); if (!k) return; let c = b.firstElementChild; if (!c) { c = document.createElement('canvas'); c.width = 126; c.height = Math.round(126 * CH / (600 + 2 * B)); b.append(c); } setTimeout(() => { const t = document.createElement('canvas'), x = c.getContext('2d'); t.width = 300; t.height = 400; t.getContext('2d').drawImage(k.pic, (k.pic.width - 750) / 2, 0, 750, 1000, 0, 0, 300, 400); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(framed(t, 456), 0, 0, c.width, c.height); }, c.dataset.on ? 560 : 0); c.dataset.on = 1; }

// ---------- the wall of kept pictures, and the last ten seconds as a film
const FILM = 10000; let reelOn = null;
const film = () => {
  if (log.length < 8) return null; const end = Math.min(performance.now(), log.at(-1).t + 500), a = Math.max(log[0].t, end - FILM), L = log.filter((e, i) => (log[i + 1]?.t ?? 1e15) > a && blobs[e.k]), wide = L.some(e => e.wide > TALL) ? 1 : TALL;
  return end - a < 2500 ? null : { wide, cuts: L.map(e => ({ k: e.k, g: e.g, m: place(e.k, { ...e.f, ux: e.f.ux + (wide - e.wide) / 2 }, wide), t: Math.max(0, e.t - a) })), len: end - a };
};
function play(F, x, w, loop, done) {                          // hard cuts at the times they happened
  let i = -1, start = performance.now(), dead = false, busy = false, last = null;
  (function f() {
    if (dead) return; let t = performance.now() - start; if (t >= F.len) { if (!loop) { done?.(); return; } start = performance.now(); t = 0; i = -1; }
    let n = i; while (F.cuts[n + 1] && F.cuts[n + 1].t <= t) n++; const e = F.cuts[Math.max(0, n)]; if (n !== i && bmp.has(e.k)) { i = n; last = e; lay(x, w, bmp.get(e.k), e, F.wide); } else if (!loop && last && bmp.has(last.k)) lay(x, w, bmp.get(last.k), last, F.wide);
    if (!busy) { const c = F.cuts.slice(Math.max(0, n), n + 5).find(e => !bmp.has(e.k)); if (c) { busy = true; bitmap(c.k).catch(() => { }).then(() => busy = false); } } requestAnimationFrame(f);
  })(); return () => dead = true;
}
const btn = (n, fn, label) => { const b = document.createElement('button'); b.className = 'key'; icon(b, n); if (label) { b.title = label; b.setAttribute('aria-label', label); } b.onclick = () => fn(b); return b; };
const words = (tag, a, b) => { const d = document.createElement(tag), x = document.createElement('b'), y = document.createElement('span'); x.textContent = a; y.textContent = b; d.append(x, y); return d; };
const hangAs = (it, wide, n) => { it.style.setProperty('--cw', (800 * wide + 2 * B) / CH); it.style.setProperty('--k', wide > TALL ? n > 1 ? .78 : .86 : 1); };
const inFrame = c => { const d = document.createElement('div'), f = document.createElement('div'); d.className = 'hung'; f.className = 'frame'; f.append(document.createElement('i')); d.append(c, f); return d; };
function openWall() {
  const row = $('row'); row.replaceChildren(); reelOn?.(); reelOn = null; $('foot').textContent = 'Only on this device, until you close the page.';
  const F = film(); if (F) { const it = document.createElement('figure'), two = document.createElement('div'), c = document.createElement('canvas'), cp = document.createElement('figcaption'); it.className = 'it solo'; two.className = 'two'; hangAs(it, F.wide, 1); c.width = 480; c.height = Math.round(480 / F.wide); two.append(inFrame(c)); cp.append(words('div', `Your last ${Math.round(F.len / 1000)} seconds`, 'A film of hard cuts'), btn('save', b => saveFilm(F, b), 'Save the film')); it.append(two, cp); row.append(it); reelOn = play(F, c.getContext('2d'), 480, true); }
  for (const o of kept) { const q = lib[o.k], it = document.createElement('figure'), two = document.createElement('div'), cp = document.createElement('figcaption'), a = words('a', q.a, q.t + (q.y ? ', ' + q.y : '')); it.className = 'it' + (o.you ? '' : ' solo'); two.className = 'two'; hangAs(it, o.wide, o.you ? 2 : 1); if (o.you) two.append(inFrame(o.you)); two.append(inFrame(o.pic)); a.href = q.u; a.target = '_blank'; a.rel = 'noopener'; cp.append(a, btn('save', () => savePicture(o), 'Save this picture'), btn('bin', () => { kept.splice(kept.indexOf(o), 1); it.remove(); pile(); if (!kept.length && !F) $('wall').close(); })); it.append(two, cp); row.append(it); }
  $('wall').showModal(); row.scrollLeft = 0; if (F && kept.length) requestAnimationFrame(() => row.children[1].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }));
}
$('wall').addEventListener('close', () => { reelOn?.(); reelOn = null; });
const css = n => { const d = document.createElement('i'); d.style.color = `var(${n})`; room.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
async function savePicture(o) { give(await new Promise(r => printOf(o, 1.25).toBlob(r, 'image/jpeg', .93)), 'The Painted Mirror.jpg'); }
async function saveFilm(F, b) {
  if (b.dataset.p) return; const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); if (!type) { $('foot').textContent = 'This browser can’t make films. Try Safari or Chrome.'; return; }
  b.dataset.p = 1; $('foot').textContent = 'Making the film. Keep this page open.'; reelOn?.();
  try {
    for (const e of F.cuts.slice(0, 4)) await bitmap(e.k); const c = document.createElement('canvas'); c.width = 1080; c.height = Math.round(1080 / F.wide); const x = c.getContext('2d'); lay(x, 1080, bmp.get(F.cuts[0].k), F.cuts[0], F.wide);
    const s = c.captureStream(30), rec = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 12e6 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data); const over = new Promise(r => rec.onstop = r); rec.start(500);
    const t = performance.now(), iv = setInterval(() => b.style.setProperty('--p', Math.min(100, (performance.now() - t) / F.len * 100)), 80); await new Promise(r => play(F, x, 1080, false, r)); clearInterval(iv); rec.stop(); await over; s.getTracks().forEach(k => k.stop());
    const blob = new Blob(parts, { type: type.split(';')[0] }); delete b.dataset.p; $('foot').textContent = 'The film is ready.'; const again = b.cloneNode(true); again.title = 'Save the film'; again.onclick = () => give(blob, `The Painted Mirror.${type.includes('mp4') ? 'mp4' : 'webm'}`); b.replaceWith(again); if (!phone) again.click(); else { $('foot').textContent = 'The film is ready. Tap the arrow again to save it.'; }
    const v = again.closest('.it')?.querySelector('canvas'); if (v && $('wall').open) reelOn = play(F, v.getContext('2d'), 480, true);
  } catch { delete b.dataset.p; $('foot').textContent = 'The film couldn’t be made in this browser.'; }
}
async function give(blob, name) {                              // the phone's own share sheet can save to Photos; elsewhere it downloads
  const f = new File([blob], name, { type: blob.type }); if (phone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e?.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); $('foot').textContent = 'Saved to your downloads.'; return true;
}

// ---------- controls
let first = true, man, boot = 0, reelK = [];                                              // when the first painting appears, the mannequin steps aside into its own small picture
function setMode(m) { mode = m; rank = 0; deck = null; if (m !== 'show' && painter) { painter = null; paint(); } if (man) { if (m !== 'show' && m !== 'load') man.rest(); man.canvas.hidden = m === 'cam' || m === 'photo'; man.fresh(); } if (m !== 'photo') $('photoview').hidden = true; fifth(); $('you').classList.toggle('free', m === 'cam' || m === 'photo'); if (m === 'show') t0 = performance.now(); viewWord(); if (first && m !== 'load') { first = false; if (!man) Object.assign(A.you, { x: A.paint.x, y: A.paint.y, s: A.paint.s, o: 1 }); } arrange(); }
const fifth = () => { const f = mode === 'cam' && cams > 1; $('next').classList.toggle('off', !f && mode !== 'photo' && mode !== 'pose'); icon($('next'), f ? 'turn' : 'next'); $('nextword').textContent = f ? 'Flip' : 'Next'; };
const viewWord = () => { icon($('copy'), 'copy'); icon($('view'), view === 'large' ? 'split' : 'large'); $('viewword').textContent = view === 'large' ? 'Side by side' : 'Large'; };
function look(v) { view = v; viewWord(); arrange(); store.set('mirror-view', v); }
function back() { shape(TALL); from = U?.kind === 'body' && U.P.length === 1 && U.P[0].every(p => p[2] > .4) ? U.P[0] : null; if (!from) U = one(reel[0]); setMode('show'); state('off'); say(hint); }
const another = () => { if (!U) return; deck ??= matches(); if (!deck.length) return; rank = (rank + 1) % Math.min(40, deck.length); cut(deck[rank][1], deck[rank][2]); };
$('go').onclick = () => stream || mode === 'photo' ? keep() : startCam(); $('side').onclick = () => stream ? stopCam() : mode === 'photo' && back(); $('view').onclick = () => look(view === 'large' ? 'split' : 'large'); $('next').onclick = () => mode === 'cam' ? turn() : another(); $('pile').onclick = openWall; $('shut').onclick = () => $('wall').close();
addEventListener('keydown', e => { if ($('wall').open || $('most').open || e.metaKey || e.ctrlKey || e.altKey) return; if (frozen) { if (e.key === 'Escape' || e.key === 'k') resume(); return; } if (e.key === 'v') $('view').click(); else if (e.key === 'ArrowRight' && (mode === 'photo' || mode === 'pose')) another(); else if (e.key === 'k' && mode !== 'load') keep(); else if (e.key === 'Escape' && (stream || mode === 'photo' || mode === 'pose')) stream ? stopCam() : back(); });
$('row').addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && e.target === $('row')) { e.preventDefault(); $('row').scrollBy({ left: d * innerWidth * .6, behavior: 'smooth' }); } });
if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('full').hidden = true; }); }
const shade = () => { ink = css('--ink'); man?.fresh(); lines(); }; addEventListener('themechange', shade); addEventListener('dusk', () => { man?.fresh(); if (posing()) lines(); });

// ---------- hang the paintings: a first room at once; after that, whatever suits the pose jumps the queue
const groups = { face: [] }, asking = [], line = [], arrivals = []; let ready = 0, base = [], wake = () => { }, asked0 = 0, quota = 48; const most = phone ? 700 : 2600;
const file = k => `p/${lib[k].i}.webp`;
async function fetchOne(k) { asking[k] = 1; try { const r = await fetch(file(k)); if (!r.ok) throw 0; blobs[k] = await r.blob(); asking[k] = 2; ready++; } catch { asking[k] = 0; await new Promise(r => setTimeout(r, 1500)); } for (const f of arrivals.splice(0)) f(); }
const send = k => { if (asking[k] || ready >= most) return; const i = line.indexOf(k); if (i >= 0) line.splice(i, 1); line.push(k); if (line.length > 36) line.shift(); wake(); };
async function porter() { for (; ;) { let k = line.pop(); while (k === undefined && base.length && asked0 < quota) { k = base.shift(); if (asking[k]) k = undefined; else asked0++; } if (k === undefined || ready >= most) { await new Promise(r => { const w = wake; wake = () => { w(); r(); }; }); continue; } if (!asking[k]) await fetchOne(k); } }
function engage() { if (quota < 120) { quota = 120; for (let i = 0; i < 6; i++) wake(); } }   // somebody is here: now fetch a wider choice; the closest to what they do are sent for as they do it
async function settle() { for (let i = 0, t = performance.now(); i < 4 && performance.now() - t < 5000; i++) { matches(); const need = wish.slice(0, 8).filter(k => asking[k] !== 2); if (!need.length || ready >= most) return; while (need.some(k => asking[k] !== 2) && performance.now() - t < 5000) await new Promise(r => { arrivals.push(r); setTimeout(r, 400); }); } }   // for a pose that holds still: wait a moment for the closest paintings of all
const got = async (u, as) => { for (let i = 0; ; i++) try { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return await r[as](); } catch (e) { if (i > 3) throw e; await new Promise(r => setTimeout(r, 700 * 2 ** i)); } };      // a dropped line is worth a few more tries
const ON = [-1, 0, 1, 1, 2, 3, 4, 1, 2, 7, 8, 9, 10];           // each joint is told as a step from the one before it on the body
let named = false;
function take(B) {                                             // unpack one part of the list and put it behind what is already here
  const h = new DataView(B).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, h))), N = head.n, id = new Uint8Array(B, 4 + h, 5 * N), at = 4 + h + 5 * N, half = (B.byteLength - at) / 2, lo = new Uint8Array(B, at, half), hi = new Uint8Array(B, at + half, half), k0 = lib.length; if (head.face) { face = head.face; style = head.look; }
  let o = 0; const next = () => { const v = lo[o] | hi[o++] << 8; return v & 1 ? -(v + 1 >> 1) : v >> 1; }, hex = v => v.toString(16).padStart(2, '0'), run = n => Int32Array.from({ length: n }, next), w = run(N), l = run(N), many = run(N), E = Array.from({ length: 16 }, () => run(head.faces)), Q = [];      // one kind of number after another: packed that way they travel in a third of the space
  for (let j = 0; j < 13; j++) for (let c = 0; c < 3; c++) { const a = run(head.figures), p = c < 2 && j ? Q[ON[j] * 3 + c] : null; if (p) for (let i = 0; i < a.length; i++) a[i] += p[i]; Q.push(a); }
  const K = Array.from({ length: 24 }, () => run(head.faces)); let e = 0, f = 0; for (let i = 0; i < N; i++) {
    const k = k0 + i, o = { i: Array.from(id.subarray(5 * i, 5 * i + 5), hex).join(''), a: '', t: '', y: '', c: '', u: '', l: l[i] / 1000, w: w[i], h: 1000 };
    if (!many[i]) { o.kind = 'face'; o.e = { x: E[0][e], y: E[1][e], tall: E[2][e] }; o.z = E.slice(3).map((v, i) => clamp((v[e] / 1000 - (i < 3 ? 0 : face.mean[i])) / face.sd[i], -3.2, 3.2)); o.look = K.map(v => v[e] / 25); e++; groups.face.push(k); }
    else { o.kind = 'body'; o.P = []; for (let n = 0; n < many[i]; n++, f++) { const p = []; for (let j = 0; j < 39; j += 3) p.push([Q[j][f], Q[j + 1][f], Q[j + 2][f] / 9]); o.P.push(p); } o.F = o.P.map(p => Float32Array.from(feat(p))); (groups[many[i]] ??= []).push(k); } lib.push(o);
  } return head;
}
function sign(w, k0) { w.a.forEach((a, i) => { const q = lib[k0 + i]; q.a = a; q.t = w.t[i]; q.y = w.y[i]; q.c = w.places[w.c[i]]; q.u = w.u[i]; }); }
async function theRest(parts) {                              // painters, titles and years follow once the first paintings are here, and then the rest of the collection, one part at a time
  try { sign(await got('words.json', 'json'), 0); } catch (e) { console.warn(e); } named = true; if (cur && $('cap').classList.contains('away')) caption();
  for (let n = 1; n <= parts; n++) try { const [w, B] = await Promise.all([got(`words-${n}.json`, 'json'), got(`more-${n}.bin`, 'arrayBuffer')]); while (mode === 'load') await new Promise(r => setTimeout(r, 500)); await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 })); const k0 = lib.length; take(B); sign(w, k0); pack(); } catch (e) { console.warn(e); break; }
}
async function hang() {                                       // the figure comes first; the paintings load while he walks
  const B = await got('index.bin', 'arrayBuffer'); lib = []; const head = take(B); come = .3;
  pack(); reelK = head.reel; reel = head.reel.map(k => stance(lib[k].P[0])); let n = 0; await Promise.race([staged, new Promise(r => setTimeout(r, 6000))]); await Promise.all(head.reel.slice(0, 4).map(k => fetchOne(k).then(() => come = .3 + .68 * ++n / 4))); await bitmap(head.reel[0]); come = 1; theRest(head.more || 0).then(meet);
  base = navigator.connection?.saveData ? head.base.slice(0, 60) : head.base.slice(); for (let i = 0; i < 6; i++) porter();
}
function meet() {                                              // everybody else, once this visitor has their paintings and the show is over
  if (mode === 'load') { setTimeout(meet, 600); return; } hall = others({ lib: () => lib, woke: arrange, store, file, inFrame, hangAs, hunt(k, w) { quest = { k, w, tip: w[3], at: performance.now() + 5500, r: 9999 }; send(k); if (stream && mode === 'cam') say(w[3], 7000); else if (noCam) { quest = null; say(w[3], 7000); } else startCam(); } });
}
// ---------- the opening: the wooden man walks in, the frames go up, and he jumps into his own
const here = () => come >= 1 && ready > 0;
function hangUp() {                                            // both frames drop onto their nails
  if (hung) return; hung = true; placed = false; arrange(); document.body.classList.remove('dawn'); for (const n of ['paint', 'you']) { $(n).classList.add('hang'); $(n).addEventListener('animationend', () => $(n).classList.remove('hang'), { once: true }); }
}
async function landed() {                                      // he is in: the frame swings, he takes his first pose, and that painting gets painted
  first = false; $('youglass').prepend(man.canvas, ...document.querySelectorAll('#reel')); A.you.vr = calm ? 0 : (A.you.tx > room.clientWidth / 2 ? 1 : -1) * 62; A.you.still = false; document.body.classList.remove('acting'); from = null; U = one(reel[0]); if (!calm) painter = brush(W, (x, w) => lay(x, w, cur.b, cur), 7, .32); setMode('show'); await cut(reelK[0], null); if (calm) { say(hint); setTimeout(warmUp, 1200); }
}
const scene = {
  size: () => [room.clientWidth, room.clientHeight], ready: here, hang: hangUp, land: () => { landed(); },
  mark() { const w = room.clientWidth, h = room.clientHeight, flip = !(view === 'large' && corner[0]), u = Math.min(h * .56, w * 1.02) / 4.1, d = Math.min(w * (flip ? .4 : .36), 3.9 * u); return { flip, mx: flip ? w - d : d, fy: h - Math.max(44, h * .1), u }; },      // he always enters from the side away from his frame
  show: c => { if (!first) $('youglass').prepend(c); else room.append(c); },
  goal() { const y = A.you; return { s: y.ts, cx: y.tx + wideCard() / 2 * y.ts, top: y.ty + B * y.ts }; }
};
function enter(now, dt) {
  boot = boot || now; if (man === undefined && now - boot > 9000 && here()) man = null;                    // slow line: do not keep anybody waiting for the show
  if (man === null) { if (!hung) { document.body.classList.remove('acting'); hangUp(); } arrive(now, dt); return; }
  if (!man || man.acting) return; if (calm || again) { if (here()) { hangUp(); landed(); } return; } man.open(scene);
}
const again = document.referrer.startsWith(location.origin + '/about') && performance.getEntriesByType('navigation')[0]?.type !== 'reload';      // back from the other page: he is already in his frame
const staged = import('./stage.js').then(m => m.stage(phone, calm || again)).then(m => { if (man === null) return; man = m; m.canvas.addEventListener('webglcontextlost', () => { const was = m.acting; m.canvas.remove(); man = null; if (!was) lines(); }); }).catch(e => { console.warn(e); man = null; });
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => man?.acting && man.skip());

let was = 0;
function loop(now) {
  const dt = Math.min(.05, (now - was) / 1000 || .016); was = now;
  if (document.visibilityState === 'visible') { move(dt); redraw(); if (held >= 0 && grip < 1) grip = Math.min(1, grip + dt * 7); if (!$('wall').open && !$('most').open && !frozen) { if (mode === 'load') enter(now, dt); else if (mode === 'show' && held < 0) { dance(now); lines(); if (!painter) choose(); } else if (mode === 'cam') see(now); } if (painter && cur && painter.frame(pc, now)) { painter = null; if (mode === 'show') say(hint); setTimeout(warmUp, 1200); } man?.tick(now); }
  requestAnimationFrame(loop);
}
if (store.get('mirror-view') === 'split') view = 'split';
dress(); state('off'); shade(); setMode('load'); new ResizeObserver(arrange).observe(room); requestAnimationFrame(loop); got('walk.json', 'json').then(w => WALK = w).catch(() => { });
if (!navigator.mediaDevices?.getUserMedia) { blind(); state('off'); }
hang().catch(() => { if (!ready) say('The paintings couldn’t be loaded. Try reloading the page.'); });
window.__mirror = { get man() { return man; }, get painter() { return painter; }, get still() { return frozen; }, get tape() { return tape; }, get seer() { return seer; }, get ways() { return ways; }, resume, clip, get U() { return U; }, set U(v) { U = v; }, get cur() { return cur; }, get hall() { return hall; }, get quest() { return quest; }, get rear() { return rear; }, turn, get mode() { return mode; }, get log() { return log; }, get ready() { return ready; }, get lib() { return lib; }, get near() { return near; }, get count() { return count; }, matches, choose, lines, keep, openWall, look, settle, setMode, groups, A };
