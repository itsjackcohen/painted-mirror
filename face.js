// What a face is doing, from 478 landmarks. The same file measures the painted faces and yours.
// Left and right mean the left and right of the picture, not of the sitter.
export const NAMES = ['yaw', 'pitch', 'roll', 'open', 'width', 'smile', 'browL', 'browR', 'frown', 'eyeL', 'eyeR', 'gazeX', 'gazeY'];
export const WEIGHT = [1.7, 1.1, .7, 2.2, 1.1, 2.0, .9, .9, .7, .8, .8, .45, .3];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a) || 1e-6;
const unit = a => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function readFace(lm, w, h) {                       // lm: [x, y, z] in 0..1 of a w by h picture
  const P = i => [lm[i][0] * w, lm[i][1] * h, lm[i][2] * w];
  const X = unit(sub(P(454), P(234))), y0 = sub(P(152), P(10)), Y = unit(sub(y0, X.map(v => v * dot(y0, X)))), Z = cross(X, Y), o = mid(P(33), P(263));
  const Q = i => { const d = sub(P(i), o); return [dot(d, X), dot(d, Y), dot(d, Z)]; };                 // the face, turned to look straight ahead
  const wide = len(sub(P(454), P(234))), tall = len(y0), eyes = Math.abs(Q(263)[0] - Q(33)[0]) || 1;
  const c = i => Q(i), lipT = c(13), lipB = c(14), cl = c(61), cr = c(291), my = (c(0)[1] + c(17)[1]) / 2;
  const eye = (a, b, t1, b1, t2, b2) => (Math.abs(c(t1)[1] - c(b1)[1]) + Math.abs(c(t2)[1] - c(b2)[1])) / 2 / (Math.hypot(c(a)[0] - c(b)[0], c(a)[1] - c(b)[1]) || 1);
  const brow = (ids, a, b) => ((c(a)[1] + c(b)[1]) / 2 - ids.reduce((s, i) => s + c(i)[1], 0) / ids.length) / eyes;
  const iris = (i, a, b) => { const p = c(i), m = mid(c(a), c(b)), d = Math.abs(c(a)[0] - c(b)[0]) || 1; return [(p[0] - m[0]) / d, (p[1] - m[1]) / d]; };
  const g1 = lm.length > 470 ? iris(468, 33, 133) : [0, 0], g2 = lm.length > 473 ? iris(473, 362, 263) : [0, 0];
  const f = [Math.atan2(X[2], X[0]), Math.atan2(Y[2], Math.hypot(Y[0], Y[1])), Math.atan2(X[1], X[0]),
    Math.max(0, lipB[1] - lipT[1]) / eyes, Math.hypot(cr[0] - cl[0], cr[1] - cl[1]) / eyes, (my - (cl[1] + cr[1]) / 2) / eyes,
    brow([105, 66, 52], 33, 133), brow([334, 296, 282], 362, 263), Math.abs(c(285)[0] - c(55)[0]) / eyes,
    eye(33, 133, 160, 144, 158, 153), eye(362, 263, 385, 380, 387, 373), (g1[0] + g2[0]) / 2, (g1[1] + g2[1]) / 2];
  const e = mid(P(33), P(263)); return { f, x: e[0], y: e[1], tall, wide };
}
export const mirrorFace = r => ({ ...r, f: r.f.map((v, i) => i === 0 || i === 2 || i === 11 ? -v : i === 6 ? r.f[7] : i === 7 ? r.f[6] : i === 9 ? r.f[10] : i === 10 ? r.f[9] : v) });
export const LINES = [[10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10],
  [33, 160, 158, 133, 153, 144, 33], [362, 385, 387, 263, 373, 380, 362], [70, 63, 105, 66, 107], [336, 296, 334, 293, 300], [61, 39, 0, 269, 291, 405, 17, 181, 61], [78, 82, 13, 312, 308, 317, 14, 87, 78], [168, 6, 195, 4], [98, 2, 327]];
