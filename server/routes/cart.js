const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const CART_QUERY = `
  SELECT ci.id, ci.product_id, ci.size, ci.quantity,
         p.name, p.brand, p.price,
         (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image,
         COALESCE((SELECT stock FROM product_sizes ps
                   WHERE ps.product_id = p.id AND ps.size = ci.size), 0) AS stock
  FROM cart_items ci
  JOIN products p ON p.id = ci.product_id
  WHERE ci.user_id = ?
  ORDER BY ci.id
`;

function getCart(userId) {
  const items = db.prepare(CART_QUERY).all(userId);
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items, total: Math.round(total * 100) / 100 };
}

// GET /api/cart
router.get('/', (req, res) => {
  res.json(getCart(req.user.id));
});

// POST /api/cart  { productId, size, quantity }
router.post('/', (req, res) => {
  const productId = Number(req.body.productId);
  const size = String(req.body.size || '');
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);

  const stockRow = db.prepare(
    'SELECT stock FROM product_sizes WHERE product_id = ? AND size = ?'
  ).get(productId, size);

  if (!stockRow || stockRow.stock < 1) {
    return res.status(400).json({ error: 'This size is out of stock' });
  }

  db.prepare(`
    INSERT INTO cart_items (user_id, product_id, size, quantity)
    VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id, product_id, size)
    DO UPDATE SET quantity = MIN(quantity + excluded.quantity, ?)
  `).run(req.user.id, productId, size, quantity, stockRow.stock);

  res.status(201).json(getCart(req.user.id));
});

// PATCH /api/cart/:id  { quantity }
router.patch('/:id', (req, res) => {
  const quantity = parseInt(req.body.quantity, 10);
  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: 'Quantity must be at least 1' });
  }

  const item = db.prepare(`
    SELECT ci.id, ps.stock FROM cart_items ci
    JOIN product_sizes ps ON ps.product_id = ci.product_id AND ps.size = ci.size
    WHERE ci.id = ? AND ci.user_id = ?
  `).get(req.params.id, req.user.id);

  if (!item) return res.status(404).json({ error: 'Cart item not found' });
  if (quantity > item.stock) {
    return res.status(400).json({ error: `Only ${item.stock} left in stock` });
  }

  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(quantity, item.id);
  res.json(getCart(req.user.id));
});

// DELETE /api/cart/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  res.json(getCart(req.user.id));
});

module.exports = router;