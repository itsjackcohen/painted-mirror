// The wooden man on stage: he walks in, looks around, jumps up into his frame, and from then on holds the poses
import { load, Mannequin, V, clamp, walks, walk, body, STAND, lift, blend, shift, spin, lowest, perform, ease, CYCLE } from './mannequin.js';
const { cos, sin, min, max, PI } = Math, T = .21, FLOOR = .965, STEP = 7.35, YAW = .5, SPEED = 2.55, TILT = .17;
const LAND = { yaw: 1.25, y: 1.3, lean: .42, hp: .1, aLs: .75, aRs: .6, aLo: .75, aRo: .8, aLb: .5, aRb: .45, fLf: .06, fRf: -.06, fLa: .34, fRa: .34 };

export async function stage(phone) {
  const canvas = document.createElement('canvas'); canvas.id = 'man'; canvas.setAttribute('aria-hidden', 'true');
  const [geo, w] = await Promise.all([load('mannequin.bin'), fetch('walk.json').then(r => r.json())]); walks(w);
  const m = new Mannequin(canvas, geo, phone ? 4 : 6), night = () => document.documentElement.dataset.theme === 'dark'; let act = null, down = null, want = null, dirty = false, seen = null, slow = 0, fine = 1, prev = 0;
  // put his hips at a point of the canvas, one torso being u pixels long
  const put = (J, px, py, u, tilt, floor, shade) => { m.view(J.h.x - (px - m.w / 2) / u, J.h.y - (J.h.z * sin(tilt) + (m.h / 2 - py) / u) / cos(tilt), u, tilt); m.pose(J); m.light(J.h, floor, shade * (night() ? 1.5 : 1)); m.draw(); };

  // ---------- the opening. o: size() mark() goal() ready() hang() land()
  function open(o) { act = { o, t: 0, a: 0, wait: 0, fly: 0, hung: false, last: 0, skip: false }; }
  function acting(k, dir) {                                    // seconds after he has stopped walking
    const j = PI / 2 - .72 * dir, up = -.5 * k; return {
      yaw: [[0, YAW], [.42, 1.32], [1.95, 1.32], [2.3, j]], y: [[0, 1.79], [2.36, 1.8], [2.7, 1.2], [2.76, 1.2], [2.88, 1.88]], twist: [[.4, 0], [.75, .16], [1, .16], [1.4, -.16], [1.8, -.16], [2.1, 0]],
      hy: [[.12, 0], [.62, .85], [.98, .85], [1.38, -.85], [1.8, -.85], [2.08, up], [2.36, up], [2.7, 0]], hp: [[1.8, 0], [2.08, -.62], [2.4, -.62], [2.7, -.85], [2.88, -.5]], ht: [[1.8, 0], [2.08, .12 * dir], [2.36, 0]],
      lean: [[.98, .02], [1.38, .09], [1.8, .09], [2.08, -.05], [2.36, -.05], [2.7, .64], [2.88, .08]], bL: [[1.02, 0], [1.4, 1], [1.8, 1], [2.1, 0]],
      aLs: [[2.34, .02], [2.7, -1], [2.76, -1], [2.88, 1.5]], aRs: [[2.34, .02], [2.7, -1], [2.76, -1], [2.88, 1.4]], aLb: [[2.34, .28], [2.7, .16], [2.88, .3]], aRb: [[2.34, .28], [2.7, .16], [2.88, .3]], aLo: [[2.05, .13], [2.2, .26], [2.4, .16], [2.88, .22]], aRo: [[2.05, .13], [2.2, .26], [2.4, .16], [2.88, .22]],
      fLl: [[.08, 0], [.2, .1], [.32, 0], [2, 0], [2.1, .08], [2.22, 0]], fRl: [[.22, 0], [.33, .1], [.45, 0], [2.12, 0], [2.22, .08], [2.34, 0]], fLf: [[.3, .05], [2.4, .05], [2.7, .12]], fRf: [[.3, -.05], [2.4, -.05], [2.7, -.1]], fLp: [[2.78, 0], [2.88, -.9]], fRp: [[2.78, 0], [2.88, -.9]]
    };
  }
  const flight = dir => { const j = PI / 2 - .72 * dir; return {
    yaw: [[0, j], [.6, j], [1, LAND.yaw]], lean: [[0, .08], [.42, .75], [.8, .3], [1, LAND.lean]], hp: [[0, -.5], [.4, .5], [1, LAND.hp]], aLs: [[0, 1.5], [.16, 2.5], [.45, .9], [.8, 1.5], [1, LAND.aLs]], aRs: [[0, 1.4], [.16, 2.4], [.45, .9], [.8, 1.4], [1, LAND.aRs]], aLo: [[0, .22], [.5, .2], [1, LAND.aLo]], aRo: [[0, .22], [.5, .2], [1, LAND.aRo]], aLb: [[0, .3], [.42, 1.5], [.8, .4], [1, LAND.aLb]], aRb: [[0, .3], [.42, 1.5], [.8, .4], [1, LAND.aRb]],
    fLl: [[0, 0], [.42, 1.05], [.75, .4], [1, 1.8 - LAND.y]], fRl: [[0, 0], [.42, 1], [.75, .45], [1, 1.8 - LAND.y]], fLf: [[0, -.12], [.42, .5], [1, LAND.fLf]], fRf: [[0, -.3], [.42, .4], [1, LAND.fRf]], fLa: [[0, .2], [1, LAND.fLa]], fRa: [[0, .2], [1, LAND.fRa]], fLp: [[0, -.9], [.6, -.6], [1, 0]], fRp: [[0, -.9], [.6, -.6], [1, 0]] }; };
  const FLIGHT = .68, TAKE = 2.88, HANG = 1.72;
  function play(now) {
    const s = act, o = s.o, dt = min(.07, (now - (s.last || now)) / 1000), [w, h] = o.size(), gap = now - prev; prev = now; if (gap > 30 && gap < 300) { if (++slow === 8 && fine > .5) { fine *= .7; slow = 0; } } else slow = max(0, slow - 1);   // a slow phone gets a softer picture rather than a stuttering one
    const d = fine * min(devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (w * h))); s.last = now; m.size(w, h, d);
    const { mx, fy, u } = o.mark(), g = s.hung ? o.goal() : null, far = (mx / u + 1.2) / cos(YAW), brake = .75, tw = (far - brake) / SPEED + 2 * brake / SPEED; s.t += dt;
    if (s.skip && o.ready()) { if (!s.hung) { s.hung = true; o.hang(); } finish(now); return; }
    const cam = () => m.view(-(mx - w / 2) / u, (fy - h / 2) / (u * cos(TILT)), u, TILT), shade = .42 * (night() ? 1.5 : 1);
    const stroll = t => { const tb = (far - brake) / SPEED, q = clamp((t - tb) / (2 * brake / SPEED), 0, 1), x = t < tb ? SPEED * t : far - brake * (1 - q) ** 2, J = walk(STEP + (x - far) / CYCLE * 24, YAW), left = far - x; return shift(J, V(-left * cos(YAW), -lowest(J), -left * sin(YAW))); };
    if (s.t < tw) { const J = stroll(s.t); cam(); m.pose(J); m.light(J.h, 0, shade); m.draw(); return; }
    const k = g ? clamp((g.cx - mx) / (w * .3), -1, 1) : 1, dir = k < 0 ? -1 : 1;
    if (s.a < HANG && s.a + dt >= HANG && !s.hung) { if (o.ready()) { s.hung = true; o.hang(); s.a += dt; } else s.wait += dt; } else if (s.a < TAKE) s.a += dt;
    if (s.a < TAKE) {
      const p = perform(acting(k, dir), s.a); if (s.wait && s.a < 2.1) p.hy = p.hy - (1 - ease((s.a - 1.8) / .28)) * -.42 * (1 - cos(s.wait * 1.7)) / 1.15; let J = body(p); J = shift(J, V(0, -min(0, lowest(J)), 0)); if (s.a < .3) J = blend(stroll(tw), J, ease(s.a / .3));
      cam(); m.pose(J); m.light(J.h, 0, shade); m.draw(); return;
    }
    s.fly += dt / FLIGHT; const f = min(1, s.fly), J = body({ ...perform(flight(dir), f), x: 0, y: 1.88, air: 1 }), from = [mx, fy - 1.88 * cos(TILT) * u], v = 800 * T * g.s, to = [g.cx, g.top + (FLOOR - LAND.y * T) * 800 * g.s], e = f < .5 ? f * .96 + .02 * f : f - .01 * (1 - f) * 2, pu = u * (v / u) ** ease(f), px = from[0] + (to[0] - from[0]) * e, py = from[1] + (to[1] - from[1]) * e - 4 * min(h * .11, 110) * e * (1 - e);
    if (f >= 1) { finish(now); return; }
    spin(J, -dir * 2 * PI * ease((f - .06) / .8), J.h.clone()); put(J, px, py, pu, TILT + (.1 - TILT) * f, J.h.y - (fy - py) / pu, .42 * clamp(1 - f * 2.6, 0, 1));
  }
  function finish(now) { const o = act.o; act = null; down = { t: now }; want = null; o.land(); }

  // ---------- in his frame
  function inFrame(now, W) {                                    // his feet touch down, he straightens up, and slides into the pose asked for
    const t = down ? (now - down.t) / 1000 : 9; let J = null, hx, hy, unit = T;
    if (want) { J = lift(want); unit = J.unit; hx = J.at.x; hy = -J.at.y; }
    if (t < 1.35 || !J) {
      const rise = {}; for (const k in LAND) rise[k] = k === 'y' ? [[0, LAND.y], [.09, 1.12], [.5, 1.82], [.7, 1.8]] : [[.08, LAND[k]], [.52, { ...STAND, yaw: 1.32 }[k]]]; if (!want) rise.hy = [[.6, 0], [1, Math.sin(now / 900) * .4]];
      const p = perform(rise, t), S = body(p), at = [W / 2, FLOOR - p.y * T], q = want ? ease((t - .42) / .85) : 0; shift(S, S.h.clone().negate()); if (!q) { J = S; hx = at[0]; hy = at[1]; unit = T; } else { J = blend(S, J, q); hx = at[0] + (hx - at[0]) * q; hy = at[1] + (hy - at[1]) * q; unit = T + (unit - T) * q; }
    }
    put(J, hx * m.h, hy * m.h, unit * m.h, .1, lowest(J), .36);
  }
  return {
    canvas, open, get acting() { return !!act; }, skip() { if (act) act.skip = true; }, still() { down = null; },
    card(P, w, h) { const same = seen && seen.w === w && seen.h === h && seen.P.every((p, i) => Math.abs(p[0] - P[i][0]) + Math.abs(p[1] - P[i][1]) < 1e-5); want = P; if (!same) { dirty = [w, h]; seen = { P, w, h }; } }, fresh() { seen = null; },   // draw only when he has moved
    tick(now, W) { if (act) { play(now); return; } const busy = down && now - down.t < 1500; if (!busy && !(dirty || !want)) return; const [w, h] = dirty || [m.w, m.h]; dirty = false; if (canvas.hidden) return; if (w) m.size(w, h, 1); inFrame(now, W); },
    snap(P, w, h, W) { const a = m.w, b = m.h, k = down; want = P; down = null; m.size(w, h, 1); inFrame(0, W); down = k; dirty = [a, b]; return canvas; }
  };
}
