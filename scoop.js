// Buy us an ice cream: pick the scoops, watch them stack, pay without leaving the page
const $ = id => document.getElementById(id), card = $('ice-cream'), pay = $('scoop-pay'), till = $('till'), cone = $('cone-art');
const LINKS = ['https://buy.stripe.com/8x23cwaVV8FPbNB5vv8bS01', 'https://buy.stripe.com/9B6fZiaVVf4dcRF7DD8bS02', 'https://buy.stripe.com/aFa14oe87g8h04T0bb8bS03'], WORD = ['One scoop', 'Two scoops', 'Three scoops']; let n = 1, key = null, shop = null, Stripe = null;
function pick(k) { n = k; cone.dataset.n = k; card.querySelectorAll('input').forEach((e, i) => { e.checked = i + 1 === k; }); pay.textContent = `${WORD[k - 1]} · $${3 * k}`; pay.href = LINKS[k - 1]; if (shop) serve(); }
card.addEventListener('change', e => pick(+e.target.value)); cone.addEventListener('click', () => pick(n % 3 + 1));
const lib = () => Stripe ? Promise.resolve() : new Promise((r, j) => { const s = document.createElement('script'); s.src = 'https://js.stripe.com/v3/'; s.onload = () => { Stripe = window.Stripe(key); r(); }; s.onerror = j; document.head.append(s); });
const secret = async () => { const r = await fetch('/api/scoop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scoops: n }) }), o = await r.json(); if (!o.secret) throw Error('till'); return o.secret; };
let turn = 0;
async function serve() {                                       // the till, right here in the card
  const my = ++turn; card.classList.add('paying'); shop?.destroy(); shop = null; try { await lib(); const s = await Stripe.initEmbeddedCheckout({ clientSecret: await secret(), onComplete: thanks }); if (my !== turn) { s.destroy(); return; } shop = s; s.mount('#till'); } catch (e) { console.warn(e); if (my !== turn) return; key = null; card.classList.remove('paying'); pop(); }
}
function pop() { const w = 460, h = Math.min(780, screen.availHeight - 60), o = open(LINKS[n - 1], 'scoop', `popup,width=${w},height=${h},left=${Math.round(screenX + (outerWidth - w) / 2)},top=${Math.round(screenY + Math.max(20, (outerHeight - h) / 2))}`); if (!o) location.href = LINKS[n - 1]; }
function thanks() { turn++; setTimeout(() => { shop?.destroy(); shop = null; card.classList.remove('paying'); card.classList.add('done'); $('scoop-word').textContent = 'Thank you! That one’s delicious.'; card.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 1200); }
pay.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; if (key) { e.preventDefault(); serve(); } else if (matchMedia('(pointer:fine) and (min-width:700px)').matches) { e.preventDefault(); pop(); } });
fetch('/api/scoop').then(r => r.ok ? r.json() : null).then(o => { key = o?.key || null; }).catch(() => { });
pick(2); if (/[?&]thanks=1/.test(location.search)) { card.classList.add('done'); $('scoop-word').textContent = 'Thank you! That one’s delicious.'; }
