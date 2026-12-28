// Everybody else at the mirror: the line that says what somebody just matched, how rare your own painting is, and the most wanted
export const WANTED = [      // id, name, how to say who it is, what to do, how it is read ('face', or how many people it takes), and whether to stand back
  ['3713fde74b', 'the Mona Lisa', 'her', 'Almost smile. Give nothing away.', 'face'],
  ['6c5f2fe036', 'the Girl with a Pearl Earring', 'her', 'Look back over your shoulder, lips just apart. A towel on your head helps.', 'face'],
  ['8f0e29f58d', 'the yawning Ducreux', 'him', 'Yawn. The biggest one you have.', 'face'],
  ['f8b154645b', 'the Desperate Man', 'him', 'Eyes wide. Both hands in your hair.', 'face'],
  ['a0d06f0250', 'the Laughing Cavalier', 'him', 'Chin up, turn a little, and look very pleased with yourself.', 'face'],
  ['3ac9c021cb', 'Beethoven', 'him', 'Scowl as if somebody talked through your symphony.', 'face'],
  ['10db9630a9', 'Van Gogh', 'him', 'Turn a little and look worried. A beard helps.', 'face'],
  ['da4e022d0e', 'the Milkmaid', 'her', 'Stand back. Pour from a jug that isn’t there, and watch every drop.', 1],
  ['6caaa32710', 'the Blue Boy', 'him', 'Stand back until your shoes show. One hand on your hip.', 1],
  ['995802d222', 'the Sower', 'him', 'Stand back, take a huge stride, and throw seed across the room.', 1],
  ['d208ec708b', 'the Angelus', 'them', 'Bring one friend. Heads down, hands together.', 2],
  ['be45ab886d', 'the Gleaners', 'them', 'Bring two friends. Bend right down and pick something up.', 3]];
const MASTERS = Object.fromEntries('Rembrandt|Vincent van Gogh=Van Gogh|Pierre-Auguste Renoir|Francisco de Goya|Edgar Degas|Frans Hals|Titian|Edvard Munch|Anthony van Dyck=Van Dyck|Sir Anthony van Dyck=Van Dyck|Jan Steen|Jan Havicksz. Steen|Camille Pissarro|Winslow Homer|John Singer Sargent|Édouard Manet|Amedeo Modigliani|Thomas Gainsborough|Paul Gauguin|Paul Cézanne|Paul Cezanne=Cézanne|Jean-François Millet|Gustave Courbet|Peter Paul Rubens|Jean-Auguste-Dominique Ingres|Berthe Morisot|William-Adolphe Bouguereau|Élisabeth Vigée Le Brun=Vigée Le Brun|Diego Velázquez|Jacques-Louis David|Lucas Cranach the Elder=Cranach|Sir Joshua Reynolds|Joshua Reynolds|William Hogarth|Mary Cassatt|El Greco=El Greco|Albrecht Dürer|Judith Leyster|Bronzino|Henri de Toulouse-Lautrec=Toulouse-Lautrec|Gustave Caillebotte|Hans Holbein the Younger=Holbein|Raphael|Jean-Baptiste-Camille Corot|Camille Corot|François Boucher|James McNeill Whistler|Jacopo Tintoretto|Joaquín Sorolla|Claude Monet|Jan van Eyck=Van Eyck|Jean-Antoine Watteau|Sandro Botticelli|Eugène Delacroix|Giovanni Bellini|Honoré Daumier|Pieter Bruegel the Elder=Bruegel|Johannes Vermeer|Giorgione|Ernst Ludwig Kirchner|Henri Matisse|John Everett Millais|Félix Vallotton|Bartolomé Esteban Murillo|Georges Seurat|Artemisia Gentileschi|Caravaggio|Théodore Géricault|Jean Honoré Fragonard|Leonardo da Vinci=Leonardo|Jean Siméon Chardin|Jean-Baptiste-Siméon Chardin|Rogier van der Weyden=Van der Weyden|Édouard Vuillard|Giovanni Battista Tiepolo|Egon Schiele|Gustav Klimt|Wassily Kandinsky|Hieronymus Bosch|Ilya Repin|Helene Schjerfbeck|Thomas Eakins|Hans Memling|Parmigianino|Pontormo|Paolo Veronese|Sofonisba Anguissola|Franz Marc|Dante Gabriel Rossetti|John William Waterhouse|Paul Signac'.split('|').map(s => { const [a, b] = s.split('='); return [a, b || a.split(' ').at(-1)]; }));
const HOPS = ['One', 'Two', 'Three', 'Four'], count = n => n.toLocaleString('en-US'), nth = n => count(n) + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const ever = n => n === 1 ? 'the first ever' : `the ${nth(n)} ever`;
export const master = a => MASTERS[a] || '';
export function age(y) {                                       // when a painting is from, in as few words as possible
  const c = y.match(/(\d{2})th[- ]century/), m = y.match(/\b(1[2-9]\d\d)(s?)(?:[–-](\d{2,4})\b)?/); if (!m) return c ? `the ${c[1] - 1}00s` : ''; if (m[2]) return `the ${m[1]}s`;
  const to = m[3] ? +(m[1].slice(0, 4 - m[3].length) + m[3]) : +m[1]; return to - m[1] > 15 ? `the ${m[1].slice(0, 2)}00s` : m[1];
}
export function line(q, p, seed) {                             // "Someone matched a Renoir". The same match always reads the same way
  const w = WANTED.find(w => w[0] === q.i), who = p > 1 ? HOPS[p - 1] + ' people' : 'Someone'; if (w) return `${who} got ${w[1]}`; const m = MASTERS[q.a];
  if (m) { const a = (/^[AEIOU]/.test(m) ? 'an ' : 'a ') + m; return p > 1 ? `${who} ${['matched ', 'turned into '][seed % 2]}${a}` : [`Someone matched ${a}`, `Someone turned into ${a}`, `Someone just met their ${m}`][seed % 3]; }
  const y = age(q.y), what = q.kind === 'face' ? 'a portrait' : 'a painting'; if (!y) return `${who} matched an old ${what.slice(2)}`; return q.kind === 'face' && p < 2 ? [`Someone matched a portrait from ${y}`, `Someone found their face in ${y}`][seed % 2] : `${who} matched ${what} from ${y}`;
}
export const when = s => s < 60 ? 'Just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`;
const fame = (w, n) => n ? n === 1 ? `Only one person ever got ${w[1]}` : n < 1000 ? `Only ${n} people ever got ${w[1]}` : `${count(n)} people got ${w[1]}` : `Nobody has matched ${w[1]} yet`;

export function hall(app) {                                    // app: what the page lends it, see app.js
  const $ = id => document.getElementById(id), WALL = 'api/wall' + (new URLSearchParams(location.search).has('try') ? '?try' : ''); let on = false, live = [], got = {}, mine = {}, beat = 0, turn = 0, polls = 0, at = 0, now = null;
  try { mine = JSON.parse(app.store.get('mirror-got')) || {}; } catch { }
  const index = () => { const L = app.lib(); if (index.n !== L.length) { index.n = L.length; index.m = new Map(L.map((q, k) => [q.i, k])); } return index.m; }, find = i => { const k = index().get(i); return k === undefined ? null : app.lib()[k]; };
  async function look() {
    try { const r = await fetch(WALL), d = await r.json(); if (!r.ok || d.off) throw 0; live = d.live; got = d.got; if (!on) { on = true; document.body.classList.add('hall'); app.woke(); } } catch { if (!polls) return; } polls++; if (!beat) tell();
  }
  // ---------- one line at a time: what somebody just matched, and now and then how few have ever got one of the most wanted
  function pick() {
    const s = Date.now() / 1000, L = live.filter(([i, t, p]) => s - t < 86400 && find(i)?.a && !mine[i]), odd = turn++ % 3 === 2 || !L.length;
    if (odd) { const w = WANTED[(Math.floor(at++ * 1)) % WANTED.length], n = got[w[0]] || 0; return { star: true, what: fame(w, n) }; }
    const e = L[(turn - 1 - Math.floor(turn / 3)) % Math.min(L.length, 4)]; return { t: e[1], what: line(find(e[0]), e[2], e[1] + parseInt(e[0].slice(0, 4), 16)) };
  }
  function tell() {                                            // on a small screen it takes turns with the line about Jack and Mateus; on a big one there is room for both
    const b = $('live'), small = () => getComputedStyle(b).getPropertyValue('--turns').trim() === '1'; clearTimeout(beat); if (!on) return;
    if (now && small()) { now = null; b.classList.remove('on'); document.body.classList.remove('tag'); beat = setTimeout(tell, 6500); return; }
    b.classList.remove('on'); beat = setTimeout(() => { now = pick(); $('livewhen').textContent = now.star ? '' : when(Math.max(0, Date.now() / 1000 - now.t)); $('livewhat').textContent = now.what; b.classList.toggle('star', !!now.star); b.classList.add('on'); document.body.classList.add('tag'); beat = setTimeout(tell, 7500); }, now ? 450 : 0);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && polls) look(); });
  setTimeout(function again() { const idle = document.visibilityState !== 'visible' || polls === 0; (idle ? Promise.resolve() : look()).finally(() => setTimeout(again, polls < 20 ? 20000 : 60000)); }, 20000);

  // ---------- the painting you got: how many people have had it before you
  async function mineNow(k, people) {
    if (!on) return 0; const i = app.lib()[k].i; if (mine[i]) return mine[i]; 
    try { const r = await fetch(WALL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ i, p: people }) }), { n } = await r.json(); if (!n) return 0; mine[i] = n; got[i] = Math.max(got[i] || 0, n); const keys = Object.keys(mine); if (keys.length > 600) delete mine[keys.find(k => !WANTED.some(w => w[0] === k))]; app.store.set('mirror-got', JSON.stringify(mine)); return n; } catch { return 0; }
  }
  const boast = (k, n, p) => { const w = WANTED.find(w => w[0] === app.lib()[k].i), b = n - 1, had = b === 1 ? 'Only one person had before.' : b < 1000 ? `Only ${b} people had before.` : `${count(b)} people had before.`; return w ? { star: true, text: `You got ${w[1]}! ${b ? had : 'Nobody had before.'}` } : { text: b ? b === 1 ? 'Only one person has matched this painting before' : b < 1000 ? `Only ${b} people have matched this painting before` : '' : `You’re the first ${p > 1 ? '' : 'person '}ever to get this painting` }; };

  // ---------- the most wanted, in black and white until you get them
  function open() {
    const row = $('wantrow'), had = WANTED.filter(w => mine[w[0]]).length; row.replaceChildren(); $('wantn').textContent = had ? `${had} of ${WANTED.length}` : '';
    for (const w of WANTED) {
      const q = find(w[0]); if (!q) continue; const n = Math.max(got[w[0]] || 0, mine[w[0]] || 0), it = document.createElement('figure'), pic = document.createElement('img'), cp = document.createElement('figcaption'), el = (t, c, s) => { const e = document.createElement(t); e.className = c; e.textContent = s; return e; };
      it.className = 'it solo want' + (mine[w[0]] ? ' won' : ''); pic.src = app.file(index().get(w[0])); pic.alt = q.t; pic.loading = 'lazy'; pic.decoding = 'async'; const x = q.kind === 'face' ? q.e.x : (Math.min(...q.P.flat().map(p => p[0])) + Math.max(...q.P.flat().map(p => p[0]))) / 2, wide = q.kind !== 'face' && q.P.length > 1 ? 1 : .75, crop = q.w / q.h; if (crop > wide) pic.style.objectPosition = `${Math.min(100, Math.max(0, (x / q.w - wide / crop / 2) / (1 - wide / crop) * 100))}% 0`;
      app.hangAs(it, wide, 1); const go = el('button', 'go', mine[w[0]] ? 'Again' : `Get ${w[2]}`); go.onclick = () => { $('most').close(); app.hunt(index().get(w[0]), w); };
      const say = document.createElement('div'); say.append(el('b', '', w[1][0].toUpperCase() + w[1].slice(1)), el('span', '', `${q.a}${q.y ? ', ' + q.y : ''}`)); cp.append(say, go, el('p', '', w[3]), el('span', 'tally', mine[w[0]] ? `You got ${w[2]}. ${n > 1 ? `So did ${count(n - 1)} other${n > 2 ? 's' : ''}.` : 'Nobody else has.'}` : n ? `${count(n)} ${n === 1 ? 'person has' : 'people have'} matched ${w[2]}` : `Nobody has matched ${w[2]} yet`)); it.append(app.inFrame(pic), cp); row.append(it);
    }
    $('most').showModal(); row.scrollLeft = 0; look();
  }
  $('live').onclick = open; $('mostshut').onclick = () => $('most').close(); setTimeout(look, 300);
  // while you are after one of them: how close you are, in words
  const heat = (r, w, U) => { const face = w[4] === 'face'; if (!U) return ''; if (face && U.kind !== 'face') return 'Come closer. It’s all in the face'; if (!face && U.kind === 'face') return 'Stand back until we can see all of you'; if (!face && U.P.length !== w[4]) return U.P.length < w[4] ? `This one takes ${['', '', 'two', 'three'][w[4]]} people` : `Only ${['', 'one of you', 'two of you'][w[4]]} for this one`; return r === 0 ? 'That’s it. Hold still' : r < 6 ? 'So close' : r < 40 ? 'Very warm' : r < 200 ? 'Warm' : r < 900 ? 'Cold' : 'Ice cold'; };
  return { get on() { return on; }, mine: mineNow, had: k => mine[app.lib()[k]?.i] || 0, boast, open, heat, look, state: () => ({ live, got, mine, now }) };
}
