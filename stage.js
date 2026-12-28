// The wooden man. He enters as a film rendered in Blender, laid over the page so that he lands in his own frame; from then on he is drawn live and holds the poses.
// Where the film cannot play, the same performance is drawn live from the same movements
import { load, Mannequin, V, clamp, lift, blend, lowest, ease } from './mannequin.js';
import { reel } from './film.js';
const FILM = false;                                            // the rendered film joins as soon as it is finished; until then the same acting is drawn live
const { cos, sin, min, max, sqrt } = Math, T = .21, FLOOR = .965, TILT = .17, VIEW = 5.3, DIST = 110 / 36 * VIEW;
const spot = (x, y, z) => { const k = DIST / (DIST - y * sin(TILT) - z * cos(TILT)); return [.5 + x * k / VIEW, .5 - (y * cos(TILT) - z * sin(TILT)) * k / VIEW]; };      // a point, measured from the middle of his window, to its place in that window
const SOLE = spot(-.75, -2.03, 0), HIPS = spot(-.35, .25, 0);  // what the camera kept still: the floor under him, and in the air his hips
async function acting() {                                     // every joint of every frame
  const r = await fetch('acting.bin'); if (!r.ok) throw Error('acting ' + r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), A = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), T = (b.byteLength - 4 - n) / 2, F = T / 348, lo = new Uint8Array(b, 4 + n, T), hi = new Uint8Array(b, 4 + n + T, T), J = {}; A.m = new Int16Array(T);
  for (let x = 0, o = 0; x < 348; x++) { const k = x % 12 < 9 ? 8 : 1; for (let f = 0, p = 0, d = 0; f < F; f++, o++) { const v = lo[o] | hi[o] << 8; d = d + (v & 1 ? -(v + 1 >> 1) : v >> 1) << 16 >> 16; p = p + d << 16 >> 16; A.m[f * 348 + x] = max(-32767, min(32767, p * k)); } }      // each number is told as how much its change changed since the frame before
  for (const k in A.end) J[k] = V(...A.end[k]); A.end = J; return A;
}
const mirrored = J => { const K = {}; for (const k in J) { const o = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; K[o] = J[k].clone(); K[o].x *= -1; } return K; };

export async function stage(phone, plain) {
  const canvas = document.createElement('canvas'); canvas.id = 'man'; canvas.setAttribute('aria-hidden', 'true'); const line = navigator.connection, thin = !!line && (line.saveData || /2g|3g/.test(line.effectiveType || ''));
  let film = null, late = false;
  const [geo, A] = await Promise.all([load('mannequin.bin'), acting()]), m = new Mannequin(canvas, geo, phone ? 4 : 6), night = () => document.documentElement.dusk ?? 0, N = A.n, FPS = A.fps, HANG = A.thud - 4;
  let act = null, down = null, want = null, dirty = false, seen = null, slow = 0, fine = 1, prev = 0, side = 1, box = [0, 0];
  // the film is fetched once everything else is here, and only if this line brings it in about a second; otherwise the same performance is drawn live, at once
  if (FILM && !plain && !thin) {
    const stop = new AbortController(), t0 = performance.now(); let got = 0, all = 1, tell = () => { }, over = false;
    const coming = reel(phone ? 'walk-in-s.mp4' : 'walk-in.mp4', stop.signal, (n, m) => { got = n; all = m; tell(); }).then(f => { if (late) f.end(); else film = f; }).catch(e => { if (e?.name !== 'AbortError') console.warn(e); }).finally(() => { over = true; tell(); });
    while (!over) { await new Promise(r => { tell = r; setTimeout(r, 120); }); const t = performance.now() - t0, left = got ? t * (all - got) / got : 1e4; if (!over && (t > 2200 || (t > 260 && got < all && t + left > 1700))) { late = true; stop.abort(); break; } }
  }
  const put = (J, px, py, u, floor, shade) => { m.view(J.h.x - (px - m.w / 2) / u, J.h.y - (J.h.z * sin(.1) + (m.h / 2 - py) / u) / cos(.1), u, .1); m.pose(J); m.light(J.h, floor, shade * (1 + .5 * night()), side); m.draw(); };      // his hips at a point of the canvas, one torso being u pixels long
  function strike(n) {                                         // one moment of the performance, on the live figure
    const i = clamp(Math.floor(n), 0, N - 1), j = min(N - 1, i + 1), f = n < A.go && j >= A.go || n < A.land && j >= A.land ? 0 : n - i, c = 348, a = i * c, b = j * c, q = 1 / 32767, g = k => (A.m[a + k] + (A.m[b + k] - A.m[a + k]) * f) * q;
    A.parts.forEach((p, x) => { const k = x * 12, e = m.parts[p].matrix; e.set(g(k), g(k + 3), g(k + 6), g(k + 9) * 6, g(k + 1), g(k + 4), g(k + 7), g(k + 10) * 6, g(k + 2), g(k + 5), g(k + 8), g(k + 11) * 6, 0, 0, 0, 1); m.parts[p].matrixWorldNeedsUpdate = true; });
  }
  // ---------- the opening. o: size() mark() goal() ready() hang() land() still()
  function open(o) { late = true; act = { o, n: 0, film, on: 0, hung: false, landed: false, last: 0, skip: false }; }
  function begin(s, w) {                                       // start him just outside the page, however wide it is
    const { mx, u, flip } = s.M, x0 = -(flip ? w - mx : mx) / u - 1.9; let n = 0; while (n < A.go && A.root[2 * n] < x0) n++; s.n = n; side = flip ? -1 : 1; s.on = 1;
    if (s.film) s.film.seek(n / FPS + .002).then(() => s.film.video.play()).then(() => { s.on = 2; }, () => { s.film = null; film?.end(); film = null; s.on = 2; }); else s.on = 2;
  }
  function play(now) {
    const s = act, o = s.o, dt = min(.07, (now - (s.last || now)) / 1000), gap = now - prev; prev = now; s.last = now;
    if (s.skip && !s.landed) { if (!o.ready()) { if (s.film && !s.film.video.paused && s.hung) s.film.video.pause(); } else { if (!s.hung) { s.hung = true; o.hang(); } s.landed = true; finish(now, true); o.land(); return; } }
    let [w, h] = s.landed ? box : o.size(); if (!w) return; if (!s.landed) s.M = o.mark(); if (!s.on) begin(s, w); if (s.on < 2) return;
    const flip = side < 0, live = !s.film, cv = live ? canvas : s.film.canvas; if (cv !== s.cv) { s.cv = cv; o.show(cv); } cv.style.transform = flip ? 'scaleX(-1)' : '';
    // he loses sharpness only if the machine truly cannot keep up; a steady 30 frames a second is fine
    if (live) { if (!s.wait) s.n = min(N - 1, s.n + dt * FPS); if (gap > 46 && gap < 300) { if (++slow >= 12 && fine > .66) { fine *= .82; slow = 0; } } else slow = max(0, slow - 1); } else { const n = s.film.take(); if (n >= 0) s.n = n; if (s.film.video.ended) s.n = N - 1; }
    if (s.n >= HANG && !s.hung) { if (o.ready()) { s.hung = true; s.wait = false; o.hang(); if (!live) s.film.video.play().catch(() => { }); } else if (!s.wait) { s.wait = true; if (!live) s.film.video.pause(); } }
    if (s.n >= A.land && !s.landed) { s.landed = true; o.land(); [w, h] = box; if (!w) return; }
    // where the page wants him: the floor under him, or his hips in the air; and how long one torso is
    const n = Math.floor(s.n), dpr = s.landed ? 1 : min(devicePixelRatio || 1, 2, sqrt(4.5e6 / (w * h))), air = n >= A.go && n < A.land; let x, y, U, shade = .42;
    if (s.landed) { x = w / 2; y = FLOOR * h; U = T * h; }
    else {
      const M = s.M, mx = flip ? w - M.mx : M.mx, k = min(n, A.go - 1), rx = A.root[2 * k], rz = A.root[2 * k + 1]; x = mx + rx * M.u; y = M.fy + rz * sin(TILT) * M.u; U = M.u * (1 + .035 * rz);
      if (air) {
        const g = o.goal(), t = clamp((s.n - A.go + 1) / (A.land - A.go + 1), 0, 1), v = 800 * T * g.s, hip = (i, u) => { const a = spot(A.hip[3 * i] - .75, A.hip[3 * i + 1] - 2.03, A.hip[3 * i + 2]); return [(a[0] - SOLE[0]) * VIEW * u, (a[1] - SOLE[1]) * VIEW * u]; }, p = hip(A.go - 1, U), q = hip(A.land, v), x0 = x + p[0], y0 = y + p[1], x1 = (flip ? w - g.cx : g.cx) + q[0], y1 = g.top + FLOOR * 800 * g.s + q[1], D = y0 - y1, H = max(D, 0) + min(h * .11, 110), G = 2 * (sqrt(H) + sqrt(H - D)) ** 2; x = x0 + (x1 - x0) * t; y = y0 - sqrt(2 * G * H) * t + G * t * t / 2; U = U * (v / U) ** ease(t); shade *= clamp(1 - (s.n - A.go) / 4, 0, 1);
      }
    }
    if (!live) { const at = air ? HIPS : SOLE, S = VIEW * U * dpr; s.film.draw(x * dpr - at[0] * S, y * dpr - at[1] * S, S, Math.round(w * dpr), Math.round(h * dpr), night()); }
    else { m.size(w, h, dpr * (s.landed ? 1 : fine)); strike(s.n); m.view(-(x - w / 2) / U, -(h / 2 - y) / U / cos(TILT), U, TILT); const i = 3 * n; m.light(air ? V() : V(A.hip[i] - A.root[2 * n], A.hip[i + 1], A.hip[i + 2] - A.root[2 * n + 1]), air ? -A.hip[i + 1] : 0, shade * (1 + .5 * night()), 1); m.draw(); }
    if (s.n >= N - 1) finish(now);
  }
  function finish(now, at) {                                   // the film ends on a pose; the live figure takes it up from there
    const s = act, f = s.film; act = null; canvas.style.transform = ''; down = { t: now, J: side < 0 ? mirrored(A.end) : A.end }; seen = null; dirty = box[0] ? box : false; if (f) { if (at) f.end(); else { inFrame(now); f.canvas.classList.add('bye'); setTimeout(() => f.end(), 260); } film = null; } s.o.show(canvas);
  }
  // ---------- in his frame
  function inFrame(now) {
    const W = m.w / m.h, t = down ? (now - down.t) / 1000 : 9; let J = null, hx, hy, unit = T; if (want) { J = lift(want); unit = J.unit; hx = J.at.x; hy = -J.at.y; }
    if (t < 1 || !J) { const E = (down || { J: A.end }).J, S = {}, q = want ? ease(t / .95) : 0, ax = W / 2 + E.h.x * T, ay = FLOOR - E.h.y * T; for (const k in E) S[k] = /headup|face|toe|sole|fin|palm/.test(k) ? E[k].clone() : E[k].clone().sub(E.h); if (!q) { J = S; hx = ax; hy = ay; unit = T; } else { J = blend(S, J, q); hx = ax + (hx - ax) * q; hy = ay + (hy - ay) * q; unit = T + (unit - T) * q; } }
    put(J, hx * m.h, hy * m.h, unit * m.h, lowest(J), .36);
  }
  return {
    canvas, open, get acting() { return !!act && !act.landed; }, get film() { return !!act?.film; }, get at() { return act && act.n; }, skip() { if (act) act.skip = true; }, rest() { if (act?.landed) finish(performance.now(), true); down = null; },
    card(P, w, h) { box = [w, h]; const same = seen && seen.w === w && seen.h === h && seen.P.every((p, i) => Math.abs(p[0] - P[i][0]) + Math.abs(p[1] - P[i][1]) < 1e-5); want = P; if (!same) { dirty = [w, h]; seen = { P, w, h }; } }, fresh() { seen = null; },   // draw only when he has moved
    tick(now) { if (act) { play(now); return; } const busy = down && now - down.t < 1100; if (!busy && !dirty) return; const [w, h] = dirty || [m.w, m.h]; dirty = false; if (canvas.hidden || !w) return; m.size(w, h, 1); inFrame(now); },
    snap(P, w, h) { const k = down, o = box; want = P; down = null; m.size(w, h, 1); inFrame(0); down = k; dirty = o[0] ? o : false; return canvas; }
  };
}
