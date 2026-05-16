import express from 'express';

const app         = express();
const SERVER_PORT = 3001;

app.use(express.json());

// ── Item catalogue (mirrors frontend PREMIUM_ITEM_CFG) ───────────────────────
const ITEMS = {
  hearts_3:  { name: '3 Extra Life Matrix',   priceStr: '$0.99' },
  coins_50:  { name: '50 Cyber Currency Pack', priceStr: '$1.49' },
  prompts_4: { name: '4 Core Prompt Decoders', priceStr: '$1.99' },
};

// ── Checkout session — always returns mock sandbox URL ────────────────────────
app.post('/api/create-checkout-session', (req, res) => {
  const { itemId } = req.body;
  const item = ITEMS[itemId];
  if (!item) return res.status(400).json({ error: `Unknown item: ${itemId}` });

  const params = new URLSearchParams({
    item_id:    itemId,
    item_name:  item.name,
    item_price: item.priceStr,
  });
  res.json({ url: `/mock-checkout.html?${params}`, mode: 'mock' });
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ ok: true, mode: 'mock' }));

app.listen(SERVER_PORT, () => {
  console.log(`[API Server] Running on port ${SERVER_PORT} (MOCK)`);
});
