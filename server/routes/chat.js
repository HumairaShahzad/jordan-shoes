const express = require('express');
const jwt = require('jsonwebtoken');
const { db } = require('../db/database');
const { plain, one } = require('../db/rows');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Fast, low-cost model. Switch to 'claude-sonnet-5-5' if answers need more depth.
const MODEL = 'claude-haiku-5-5';

function optionalUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(header.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

async function buildCatalog() {
  const products = plain(await db.execute(`
    SELECT p.id, p.name, p.brand, p.price, p.description, c.slug AS category
    FROM products p JOIN categories c ON c.id = p.category_id
    ORDER BY p.id
  `));

  const sizes = plain(await db.execute(
    'SELECT product_id, size, stock FROM product_sizes ORDER BY product_id, CAST(size AS INTEGER)'
  ));

  return products.map((p) => {
    const sizeList = sizes
      .filter((s) => Number(s.product_id) === Number(p.id))
      .map((s) => `${s.size}:${s.stock}`)
      .join(', ');
    return `[id ${p.id}] ${p.name} by ${p.brand} | ${p.category}'s | $${Number(p.price).toFixed(2)} | sizes (size:stock) ${sizeList || 'none'} | ${p.description || ''}`;
  }).join('\n');
}

async function buildCustomerInfo(user) {
  if (!user) return 'Not logged in. If they ask about an order, ask them to log in first.';

  const orders = plain(await db.execute({
    sql: `SELECT id, status, total, created_at FROM orders
          WHERE user_id = ? ORDER BY id DESC LIMIT 10`,
    args: [user.id],
  }));

  const orderLines = orders.length
    ? orders.map((o) => `Order #${o.id}: ${o.status}, $${Number(o.total).toFixed(2)}, placed ${o.created_at}`).join('\n')
    : 'No orders yet.';

  return `Logged in as ${user.name || user.email}.\nTheir orders:\n${orderLines}`;
}

async function buildSystemPrompt(user) {
  return `You are the shop assistant for Jordan Shoes, an online shoe store.

Rules:
- Answer only about this store: shoes, sizes, stock, prices, orders, and shopping help. For anything else, politely steer back to shopping.
- Be friendly and brief (usually 2 to 4 sentences).
- Use ONLY the catalog below for products, prices, and stock. Never invent products or sizes.
- A size with stock 0 is out of stock.
- When you recommend or mention a specific product, add its marker on its own, exactly like [product:ID], using the id from the catalog. Use at most 5 markers.
- Only discuss the logged-in customer's orders shown below. Never reveal other customers' information.

CATALOG:
${await buildCatalog()}

CUSTOMER:
${await buildCustomerInfo(user)}`;
}

async function askClaude(system, messages) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 400, system, messages }),
  });

  if (!res.ok) {
    throw new Error(`Anthropic API error ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

// POST /api/chat  { messages: [{ role, content }] }
router.post('/', async (req, res) => {
  let history = (Array.isArray(req.body.messages) ? req.body.messages : [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

  while (history.length && history[0].role !== 'user') history.shift();

  if (history.length === 0 || history[history.length - 1].role !== 'user') {
    return res.status(400).json({ reply: 'Please type a question.' });
  }

  try {
    const user = optionalUser(req);
    const raw = await askClaude(await buildSystemPrompt(user), history);

    const ids = [...new Set([...raw.matchAll(/\[product:(\d+)\]/g)].map((m) => Number(m[1])))].slice(0, 5);
    const reply = raw.replace(/\s*\[product:\d+\]/g, '').trim();

    const products = ids.length
      ? plain(await db.execute({
          sql: `SELECT p.id, p.name, p.price,
                  (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image
                FROM products p WHERE p.id IN (${ids.map(() => '?').join(',')})`,
          args: ids,
        })).map((p) => ({ ...p, price: Number(p.price) }))
      : [];

    res.json({ reply, products });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({ reply: 'Sorry, the assistant is unavailable right now. Please try again in a moment.' });
  }
});

module.exports = router;