// The list of paintings goes out in parts. index.bin and words.json hold the first 2,500 or so, spread as widely as possible; more-1.bin, words-1.json and so on hold the rest and load after the opening.
// The .bin files are what matching needs, tightly packed; the words are what captions need. node split.mjs folder
import fs from 'fs'; import z from 'zlib'; const dir = process.argv[2] || 'next', ALL = JSON.parse(fs.readFileSync(dir + '/paintings.json')), head = ALL.shift(), looks = JSON.parse(fs.readFileSync(dir + '/looks.json')), FIRST = 2500, PART = 1500;
const br = b => z.brotliCompressSync(b, { params: { [z.constants.BROTLI_PARAM_QUALITY]: 6 } }).length, zig = v => v < 0 ? -2 * v - 1 : 2 * v, from = [-1, 0, 1, 1, 2, 3, 4, 1, 2, 7, 8, 9, 10];
// who comes in the first part: the opening pictures and the widest spread, then a fair share of figures, groups and faces, always the same ones for the same list
const must = [...new Set([...head.reel, ...head.base])], left = ALL.map((r, k) => k).filter(k => !must.includes(k)).sort((a, b) => ALL[a].i < ALL[b].i ? -1 : 1), order = [...must.sort((a, b) => a - b), ...left], now = order.map(k => ALL[k]), at = new Map(order.map((k, i) => [k, i])); head.reel = head.reel.map(k => at.get(k)); head.base = head.base.map(k => at.get(k));
function pack(L, extra) {
  const lo = [], hi = [], put = v => { v = zig(v); if (v > 65535 || v !== Math.round(v)) throw Error('number ' + v); lo.push(v & 255); hi.push(v >> 8); }, n = L.length, id = Buffer.from(L.map(r => r.i).join(''), 'hex'); if (id.length !== 5 * n) throw Error('ids');
  // one kind of number at a time; joints as steps from the joint before them on the body
  for (const r of L) put(r.w); for (const r of L) put(Math.round(r.l * 1000)); for (const r of L) put(r.e ? 0 : r.p.length / 39);
  const faces = L.filter(r => r.e), F = L.filter(r => r.p).flatMap(r => { const o = []; for (let i = 0; i < r.p.length; i += 39) o.push(r.p.slice(i, i + 39)); return o; });
  for (let c = 0; c < 16; c++) for (const r of faces) put(r.e[c]);
  for (let j = 0; j < 13; j++) for (let c = 0; c < 3; c++) for (const p of F) put(p[j * 3 + c] - (c < 2 && j ? p[from[j] * 3 + c] : 0));
  for (let c = 0; c < 24; c++) for (const r of faces) { if (!looks.z[r.i]) lost.add(r.i); put(looks.z[r.i]?.[c] ?? 0); }      // what each head looks like (look.js), in 25ths of the usual spread
  const H = JSON.stringify({ ...extra, n, faces: faces.length, figures: F.length }), h = Buffer.alloc(4 + H.length + 3 & ~3, 32); h.writeUInt32LE(h.length - 4, 0); h.write(H, 4); return Buffer.concat([h, id, Buffer.from(lo), Buffer.from(hi)]);
}
const lost = new Set(), words = L => { const C = [...new Set(L.map(r => r.c))]; return Buffer.from(JSON.stringify({ places: C, a: L.map(r => r.a), t: L.map(r => r.t), y: L.map(r => r.y), c: L.map(r => C.indexOf(r.c)), u: L.map(r => r.u) })); }, cut = [now.slice(0, FIRST)];
for (let i = FIRST; i < now.length; i += PART) cut.push(now.slice(i, i + PART)); if (cut.length > 1 && cut.at(-1).length < 300) cut.at(-2).push(...cut.pop());
for (const f of fs.readdirSync(dir)) if (/^(more|words)-\d+\.(bin|json)$/.test(f) && +f.match(/\d+/)[0] >= cut.length) fs.unlinkSync(dir + '/' + f);      // parts of an older, longer list
cut.forEach((L, i) => { const b = pack(L, i ? {} : { ...head, look: { mean: looks.mean, sd: looks.sd }, more: cut.length - 1 }), w = words(L); fs.writeFileSync(dir + (i ? `/more-${i}.bin` : '/index.bin'), b); fs.writeFileSync(dir + (i ? `/words-${i}.json` : '/words.json'), w); console.log(i ? 'part ' + i : 'first', L.length, 'paintings,', br(b), 'bytes to match,', br(w), 'bytes of words'); });
if (lost.size) console.log('faces without a look:', lost.size);
