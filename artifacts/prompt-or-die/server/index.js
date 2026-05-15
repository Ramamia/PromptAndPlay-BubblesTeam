import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname  = dirname(fileURLToPath(import.meta.url));
const app        = express();
const SERVER_PORT = 3001;

// ── Item catalogue (mirrors frontend PREMIUM_ITEM_CFG) ───────────────────────
const ITEMS = {
  hearts_3:  { name: '3 Extra Life Matrix',    price: 99,  priceStr: '$0.99', qty: 3,  type: 'hearts'  },
  coins_50:  { name: '50 Cyber Currency Pack',  price: 149, priceStr: '$1.49', qty: 50, type: 'coins'   },
  prompts_4: { name: '4 Core Prompt Decoders',  price: 199, priceStr: '$1.99', qty: 4,  type: 'prompts' },
};

const IS_MOCK = !process.env.STRIPE_SECRET_KEY;
if (IS_MOCK) {
  console.log('[API Server] ⚡ MOCK MODE — Stripe key absent, using sandbox simulator');
}

// ── Webhook (real Stripe path, no-op in mock mode) ────────────────────────────
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  if (IS_MOCK) return res.json({ received: true, mode: 'mock' });

  let stripe;
  try { stripe = new (await import('stripe')).default(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' }); }
  catch { return res.status(500).send('Stripe unavailable'); }

  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
  } catch (err) {
    console.error('[Webhook] Signature failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const { itemId, qty, type } = event.data.object.metadata || {};
    console.log(`[Fulfillment] CLEARED — item:${itemId} qty:${qty} type:${type}`);
  }
  res.json({ received: true });
});

app.use(express.json());

// ── Checkout session ──────────────────────────────────────────────────────────
app.post('/api/create-checkout-session', async (req, res) => {
  const { itemId } = req.body;
  const item = ITEMS[itemId];
  if (!item) return res.status(400).json({ error: `Unknown item: ${itemId}` });

  // ── MOCK MODE: return local sandbox checkout URL ──────────────────────────
  if (IS_MOCK) {
    const params = new URLSearchParams({ item_id: itemId, item_name: item.name, item_price: item.priceStr });
    return res.json({ url: `/mock-checkout.html?${params}`, mode: 'mock' });
  }

  // ── REAL MODE: Stripe hosted checkout ─────────────────────────────────────
  let stripe;
  try {
    const { default: Stripe } = await import('stripe');
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' });
  } catch (err) {
    return res.status(500).json({ error: 'Stripe SDK unavailable: ' + err.message });
  }

  const DOMAIN = process.env.REPL_SLUG
    ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
    : `http://localhost:${process.env.PORT || 5173}`;

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: item.name },
          unit_amount: item.price,
        },
        quantity: 1,
      }],
      success_url: `${DOMAIN}/?payment_status=success&item_id=${itemId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${DOMAIN}/?payment_status=cancelled`,
      metadata:    { itemId, qty: String(item.qty), type: item.type },
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error('[Stripe Error]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ ok: true, mode: IS_MOCK ? 'mock' : 'live' }));

app.listen(SERVER_PORT, () => {
  console.log(`[API Server] Running on port ${SERVER_PORT} (${IS_MOCK ? 'MOCK' : 'LIVE'})`);
});
