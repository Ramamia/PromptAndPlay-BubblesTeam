import express from 'express';
import Stripe from 'stripe';

const app = express();
const SERVER_PORT = 3001;

const ITEMS = {
  hearts_3:  { name: '3 Extra Life Matrix',   price: 99,  qty: 3,  type: 'hearts'  },
  coins_50:  { name: '50 Cyber Currency Pack', price: 149, qty: 50, type: 'coins'   },
  prompts_4: { name: '4 Core Prompt Decoders', price: 199, qty: 4,  type: 'prompts' },
};

// Webhook MUST come before express.json() — needs raw body
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const key     = process.env.STRIPE_SECRET_KEY;
  const whSec   = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !whSec) return res.status(500).send('Stripe not configured');

  const stripe = new Stripe(key, { apiVersion: '2024-06-20' });
  const sig    = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, whSec);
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

app.post('/api/create-checkout-session', async (req, res) => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return res.status(500).json({ error: 'Stripe not configured. Connect Stripe via Replit Integrations.' });
  }

  const stripe = new Stripe(key, { apiVersion: '2024-06-20' });
  const { itemId } = req.body;
  const item = ITEMS[itemId];
  if (!item) return res.status(400).json({ error: `Unknown item: ${itemId}` });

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
      metadata: { itemId, qty: String(item.qty), type: item.type },
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error('[Stripe Error]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(SERVER_PORT, () => {
  console.log(`[API Server] Running on port ${SERVER_PORT}`);
});
