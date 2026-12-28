// What is being matched, and how often. It keeps which painting it was, when, and how many people were in the picture. Nothing about who they are, and never a photo.
// Needs REDIS_URL. Without it, or when the database is full or away, it answers { off: true } and the page simply does not show the line.
import net from 'node:net'; import tls from 'node:tls'; import { IDS } from './_ids.mjs';
const { REDIS_URL } = process.env, WANTED = ['3713fde74b', '6c5f2fe036', 'a0d06f0250', 'f8b154645b', '8f0e29f58d', '3ac9c021cb', '10db9630a9', '6caaa32710', 'da4e022d0e', '995802d222', 'd208ec708b', 'be45ab886d'];
const known = id => { for (let a = IDS.indexOf(id); a >= 0; a = IDS.indexOf(id, a + 1)) if (a % 10 === 0) return true; return false; };

// ---------- just enough Redis: one connection, several commands at a time, let go of when nobody needs it, since the free plan allows only 30
let line = null; const pack = a => `*${a.length}\r\n` + a.map(v => `$${Buffer.byteLength(String(v))}\r\n${v}\r\n`).join('');
function reply(b, o) {                                         // [value, where the next one starts], or null while more is on its way
  const e = b.indexOf('\r\n', o); if (e < 0) return null; const kind = b[o], s = b.toString('utf8', o + 1, e), at = e + 2;
  if (kind === 43) return [s, at]; if (kind === 45) return [Error(s), at]; if (kind === 58) return [+s, at];
  if (kind === 36) return +s < 0 ? [null, at] : b.length < at + +s + 2 ? null : [b.toString('utf8', at, at + +s), at + +s + 2];
  if (kind === 42) { const out = []; let p = at; for (let i = 0; i < +s; i++) { const r = reply(b, p); if (!r) return null; out.push(r[0]); p = r[1]; } return [out, p]; } throw Error('reply');
}
function dial() {
  const u = new URL(REDIS_URL), safe = u.protocol === 'rediss:', to = { host: u.hostname, port: +u.port || 6379, ...(safe ? { servername: u.hostname } : {}) }, s = safe ? tls.connect(to) : net.connect(to), wait = []; let got = Buffer.alloc(0), rest = 0;
  const me = { dead: false, end(e = Error('closed')) { if (me.dead) return; me.dead = true; if (line === me) line = null; s.destroy(); for (const w of wait.splice(0)) w.no(e); }, ask(list) { clearTimeout(rest); return new Promise((ok, no) => { const w = { n: list.length, out: [], ok, no }; wait.push(w); s.write(list.map(pack).join('')); }); } };
  s.setNoDelay(true); s.on('error', me.end); s.on('close', () => me.end());
  s.on('data', d => { got = Buffer.concat([got, d]); let o = 0; try { for (let r; wait.length && (r = reply(got, o)); o = r[1]) { const w = wait[0]; w.out.push(r[0]); if (w.out.length === w.n) { wait.shift(); w.ok(w.out); } } } catch (e) { me.end(e); return; } got = got.subarray(o); if (!wait.length) { rest = setTimeout(() => me.end(), 5000); rest.unref?.(); } });
  if (u.password) me.ask([['AUTH', decodeURIComponent(u.username) || 'default', decodeURIComponent(u.password)]]).then(([r]) => r instanceof Error && me.end(r), () => { }); return me;
}
async function ask(list) {                                     // a line that has gone quiet can be dead without saying so, so a second try gets a new one
  for (let n = 0; ; n++) { line ??= dial(); const mine = line; let t; try { const out = await Promise.race([mine.ask(list), new Promise((_, no) => { t = setTimeout(() => no(Error('slow')), 1800); })]), bad = out.find(v => v instanceof Error); if (bad) throw bad; return out; } catch (e) { mine.end(e); if (n || /^(OOM|WRONG|NOAUTH|ERR)/.test(e.message)) throw e; } finally { clearTimeout(t); } }
}

// ---------- the wall
const say = (o, status = 200, keep = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': keep } });
let live = { at: 0, list: [] }, tally = { at: 0, got: {} };
const read = L => L.map(v => v.split('.')).filter(v => v.length === 3).map(([i, t, p]) => [i, +t, +p]);
export async function GET(request) {                           // the last dozen matches, and the count for each of the most wanted. Kept for a few seconds here and on Vercel's edge, so a crowd costs no more than a handful of visitors
  if (!REDIS_URL) return say({ off: true }, 200, 'public, max-age=0, s-maxage=300'); const now = Date.now(), dry = new URL(request.url, 'http://x').searchParams.has('try') ? 'try:' : '';
  try {
    if (dry) { const [l, g] = await ask([['LRANGE', 'try:live', 0, 11], ['HMGET', 'try:got', ...WANTED]]); return say({ live: read(l), got: Object.fromEntries(WANTED.map((w, i) => [w, +g[i] || 0])) }); }
    const a = now - live.at > 14000, b = now - tally.at > 90000, todo = []; if (a) todo.push(['LRANGE', 'live', 0, 11]); if (b) todo.push(['HMGET', 'got', ...WANTED]);
    if (todo.length) { const out = await ask(todo); if (a) live = { at: now, list: read(out[0]) }; if (b) { const g = out.at(-1); tally = { at: now, got: Object.fromEntries(WANTED.map((w, i) => [w, +g[i] || 0])) }; } }
    return say({ live: live.list, got: tally.got }, 200, 'public, max-age=0, s-maxage=15, stale-while-revalidate=60');
  } catch (e) { console.error('wall', e.message); return say({ off: true }, 200, 'public, max-age=0, s-maxage=60'); }
}
const seen = new Map();                                        // at most 20 matches a minute from one address. The address is only held in memory for that minute
function often(request) { const who = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim(), now = Date.now(); if (seen.size > 5000) for (const [k, v] of seen) if (now > v.until) seen.delete(k); const v = seen.get(who); if (!v || now > v.until) { seen.set(who, { n: 1, until: now + 60000 }); return false; } return ++v.n > 20; }
export async function POST(request) {                          // someone got a painting; the answer is how many people have now
  if (!REDIS_URL) return say({ off: true }); const from = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') || request.headers.get('host'); if (!from || URL.parse(from)?.host !== host) return say({ error: 'elsewhere' }, 403);
  const { i, p } = await request.json().catch(() => ({})), dry = new URL(request.url, 'http://x').searchParams.has('try') ? 'try:' : '', n = Math.min(4, Math.max(1, Math.round(Number(p)) || 1)); if (typeof i !== 'string' || !/^[0-9a-f]{10}$/.test(i) || !known(i)) return say({ error: 'painting' }, 400);
  if (often(request)) return say({ error: 'often' }, 429); const t = Math.floor(Date.now() / 1000);
  try {
    const list = [['HINCRBY', dry + 'got', i, 1], ['LPUSH', dry + 'live', `${i}.${t}.${n}`]]; if (dry || Math.random() < .08) list.push(['LTRIM', dry + 'live', 0, 39]); if (dry) list.push(['EXPIRE', 'try:got', 600], ['EXPIRE', 'try:live', 600]); const [count] = await ask(list);
    if (!dry) { live.list = [[i, t, n], ...live.list].slice(0, 12); if (i in tally.got) tally.got[i] = count; } return say({ n: count });
  } catch (e) { console.error('wall', e.message); return say({ off: true }); }
}
