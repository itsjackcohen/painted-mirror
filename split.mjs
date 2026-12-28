// The list of paintings goes out in two parts: what matching needs, tightly packed (index.bin), and what captions need (words.json), which can follow a moment later
import fs from 'fs'; import z from 'zlib'; const dir = process.argv[2] || 'next', L = JSON.parse(fs.readFileSync(dir + '/paintings.json')), head = L.shift();
const br = b => z.brotliCompressSync(b, { params: { [z.constants.BROTLI_PARAM_QUALITY]: 6 } }).length, zig = v => v < 0 ? -2 * v - 1 : 2 * v, lo = [], hi = [], put = v => { v = zig(v); if (v > 65535 || v !== Math.round(v)) throw Error('number ' + v); lo.push(v & 255); hi.push(v >> 8); };
const n = L.length, id = Buffer.from(L.map(r => r.i).join(''), 'hex'); if (id.length !== 5 * n) throw Error('ids'); const reel = head.reel;
// one kind of number at a time; joints as steps from the joint before them on the body
for (const r of L) put(r.w); for (const r of L) put(Math.round(r.l * 1000)); for (const r of L) put(r.e ? 0 : r.p.length / 39);
const faces = L.filter(r => r.e), F = L.filter(r => r.p).flatMap(r => { const o = []; for (let i = 0; i < r.p.length; i += 39) o.push(r.p.slice(i, i + 39)); return o; }), from = [-1, 0, 1, 1, 2, 3, 4, 1, 2, 7, 8, 9, 10];
for (let c = 0; c < 16; c++) for (const r of faces) put(r.e[c]);
for (let j = 0; j < 13; j++) for (let c = 0; c < 3; c++) for (const p of F) put(p[j * 3 + c] - (c < 2 && j ? p[from[j] * 3 + c] : 0));
const looks = JSON.parse(fs.readFileSync(dir + '/looks.json')); for (let c = 0; c < 24; c++) for (const r of faces) put(looks.z[r.i]?.[c] ?? 0);      // what each head looks like (look.js), in 25ths of the usual spread
const H = JSON.stringify({ ...head, look: { mean: looks.mean, sd: looks.sd }, n, faces: faces.length, figures: F.length, words: L.length }), h = Buffer.alloc(4 + H.length + 3 & ~3, 32); h.writeUInt32LE(h.length - 4, 0); h.write(H, 4); const all = Buffer.concat([h, id, Buffer.from(lo), Buffer.from(hi)]); fs.writeFileSync(dir + '/index.bin', all);
const C = [...new Set(L.map(r => r.c))], W = { places: C, a: L.map(r => r.a), t: L.map(r => r.t), y: L.map(r => r.y), c: L.map(r => C.indexOf(r.c)), u: L.map(r => r.u) }, w = Buffer.from(JSON.stringify(W)); fs.writeFileSync(dir + '/words.json', w);
console.log('list', br(fs.readFileSync(dir + '/paintings.json')), '→ index', all.length, br(all), 'words', w.length, br(w), 'figures', F.length, 'faces', faces.length, 'kept', L.filter(r => Object.keys(r).some(k => !'i a t y c u w l p e'.split(' ').includes(k))).length);
