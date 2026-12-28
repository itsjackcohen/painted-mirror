// What a head looks like around the face: hair, hat, beard, collar, all measured against that person's own cheeks, plus a few proportions of the face.
// The same file measures the painted heads and yours. It only settles which of several equally good expressions to show, and nothing of it is kept
const E = 56, CW = 150, CH = 190, OX = 75, OY = 82;            // the head is drawn upright and small: E pixels from hairline to chin, its middle at OX, OY
export const LOOK = [1.4, .6, 1.1, 1.1, 1.2, .9, 1.3, .9, .8, .4, .5, .6, .5, .2, .35, .35, .35, .2, .9, .6, .5, .4, .2, .3].map((v, i, l) => v / l.reduce((a, b) => a + b));      // how much each one counts
let c = null, x = null;
const SKIN = [50, 280, 101, 330, 118, 347, 205, 425, 4, 5];
export function readLook(src, sw, sh, lm) {                    // lm: [x, y, z] in 0..1 of src, which is sw by sh
  if (!c) { c = window.OffscreenCanvas ? new OffscreenCanvas(CW, CH) : document.createElement('canvas'); c.width = CW; c.height = CH; x = c.getContext('2d', { willReadFrequently: true }); }
  const P = i => [lm[i][0] * sw, lm[i][1] * sh, lm[i][2] * sw], len = (i, j) => { const a = P(i), b = P(j); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, tall = len(10, 152) || 1, wide = len(234, 454) || 1;
  const e1 = P(33), e2 = P(263), r = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]), top = P(10), chin = P(152), mx = (top[0] + chin[0]) / 2, my = (top[1] + chin[1]) / 2, k = E / tall, cs = Math.cos(-r) * k, sn = Math.sin(-r) * k;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CW, CH); x.setTransform(cs, sn, -sn, cs, OX - (cs * mx - sn * my), OY - (sn * mx + cs * my)); x.imageSmoothingQuality = 'medium'; x.drawImage(src, 0, 0, sw, sh);
  const D = x.getImageData(0, 0, CW, CH).data, at = i => { const p = P(i); return [cs * p[0] - sn * p[1] + OX - (cs * mx - sn * my), sn * p[0] + cs * p[1] + OY - (sn * mx + cs * my)]; };
  const patch = (px, py, s = 2) => { let R = 0, G = 0, B = 0, n = 0; for (let j = Math.round(py) - s; j <= py + s; j++) for (let i = Math.round(px) - s; i <= px + s; i++) { if (i < 0 || j < 0 || i >= CW || j >= CH) continue; const o = (j * CW + i) * 4; if (D[o + 3] < 200) continue; R += D[o]; G += D[o + 1]; B += D[o + 2]; n++; } return n < 4 ? null : [R / n, G / n, B / n]; };
  const lin = v => (v / 255) ** 2.2, light = q => .2126 * lin(q[0]) + .7152 * lin(q[1]) + .0722 * lin(q[2]), warm = q => (q[0] - q[2]) / (q[0] + q[1] + q[2] + 30) * 3;
  const cheeks = SKIN.map(i => patch(...at(i), 1)).filter(Boolean).sort((a, b) => light(a) - light(b)), skin = cheeks[cheeks.length >> 1]; if (!skin) return null; const l0 = light(skin), w0 = warm(skin);
  const tell = pts => { let l = 0, w = 0, n = 0; for (const [a, b, s, g = 1] of pts) { const q = patch(a, b, s); if (!q) continue; l += g * Math.max(-3.2, Math.min(1.3, Math.log((light(q) + .008) / (l0 + .008)))); w += g * (warm(q) - w0); n += g; } return n ? [l / n, w / n] : [NaN, NaN]; };
  const yaw = Math.atan2(P(454)[2] - P(234)[2], P(454)[0] - P(234)[0]), gl = Math.max(.15, 1 + 1.6 * yaw), gr = Math.max(.15, 1 - 1.6 * yaw), pair = (a, b, dx, dy, s = 2) => { const p = at(a), q = at(b); return [[p[0] - dx * E, p[1] + dy * E, s, gl], [q[0] + dx * E, q[1] + dy * E, s, gr]]; }, up = (i, d, s = 2) => { const p = at(i); return [p[0], p[1] - d * E, s]; }, on = (...l) => l.map(i => [...at(i), 1]);
  const areas = [[up(10, .08), up(10, .14), up(109, .1), up(338, .1), up(67, .1), up(297, .1)], [up(10, .27, 3), up(109, .24, 3), up(338, .24, 3)], pair(127, 356, .09, -.06), pair(234, 454, .1, .05), pair(172, 397, .13, 0), pair(172, 397, .12, .27, 3),
    on(199, 175, 200, 208, 428), on(164, 167, 393), on(136, 365, 135, 364, 210, 430), [up(152, -.15), up(152, -.2)], [up(152, -.4, 3)], on(151, 108, 337)].map(tell);
  return [...areas.map(a => a[0]), ...areas.slice(0, 6).map(a => a[1]), wide / tall, len(172, 397) / wide, len(168, 2) / tall, len(133, 362) / wide, len(61, 291) / wide, len(0, 17) / tall].map(v => Number.isFinite(v) ? v : 0);
}
