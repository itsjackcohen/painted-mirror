// Opens a till for one, two or three scoops, so that paying can happen inside the page. Needs STRIPE_KEY (a restricted key that may only write Checkout Sessions) and STRIPE_PUBLIC_KEY
const PRICE = 'price_1UrU1DJQNj6Q0O835t9xlk3K', { STRIPE_KEY: key, STRIPE_PUBLIC_KEY: open } = process.env, say = (o, status = 200, keep = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': keep } });
export const GET = () => say({ key: key && open ? open : null }, 200, 'public, max-age=60');
export async function POST(request) {
  if (!key || !open) return say({ error: 'closed' }, 503);
  const { scoops } = await request.json().catch(() => ({})), n = Math.min(3, Math.max(1, Math.round(Number(scoops)) || 1));
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Stripe-Version': '2024-06-20', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ mode: 'payment', ui_mode: 'embedded', redirect_on_completion: 'if_required', return_url: 'https://www.thepaintedmirror.com/about?thanks=1#ice-cream', 'line_items[0][price]': PRICE, 'line_items[0][quantity]': String(n), submit_type: 'pay', 'payment_method_types[0]': 'card', 'payment_method_types[1]': 'link', 'payment_intent_data[description]': 'Ice cream (The Painted Mirror)', 'metadata[site]': 'thepaintedmirror.com' }) }), o = await r.json().catch(() => ({}));
  if (!r.ok || !o.client_secret) { console.error('till', r.status, o.error?.code, o.error?.message); return say({ error: 'till' }, 502); } return say({ secret: o.client_secret });
}
