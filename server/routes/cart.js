const express = require('express');
const { db } = require('../db/database');
const { plain, one } = require('../db/rows');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

async function getCart(userId) {
  const items = plain(await db.execute({
    sql: `
      SELECT ci.id, ci.product_id, ci.size, ci.quantity,
             p.name, p.brand, p.price,
             (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image,
             COALESCE((SELECT stock FROM product_sizes ps
                       WHERE ps.product_id = p.id AND ps.size = ci.size), 0) AS stock
      FROM cart_items ci
      JOIN products p ON p.id = ci.product_id
      WHERE ci.user_id = ?
      ORDER BY ci.id`,
    args: [userId],
  }));
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items, total: Math.round(total * 100) / 100 };
}

// GET /api/cart
router.get('/', async (req, res) => {
  try {
    res.json(await getCart(req.user.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load cart' });
  }
});

// POST /api/cart  { productId, size, quantity }
router.post('/', async (req, res) => {
  try {
    const productId = Number(req.body.productId);
    const size = String(req.body.size || '');
    const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);

    const stockRow = one(await db.execute({
      sql: 'SELECT stock FROM product_sizes WHERE product_id = ? AND size = ?',
      args: [productId, size],
    }));

    if (!stockRow || stockRow.stock < 1) {
      return res.status(400).json({ error: 'This size is out of stock' });
    }

    await db.execute({
      sql: `INSERT INTO cart_items (user_id, product_id, size, quantity)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, product_id, size)
            DO UPDATE SET quantity = MIN(quantity + excluded.quantity, ?)`,
      args: [req.user.id, productId, size, quantity, Number(stockRow.stock)],
    });

    res.status(201).json(await getCart(req.user.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not add to cart' });
  }
});

// PATCH /api/cart/:id  { quantity }
router.patch('/:id', async (req, res) => {
  try {
    const quantity = parseInt(req.body.quantity, 10);
    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: 'Quantity must be at least 1' });
    }

    const item = one(await db.execute({
      sql: `SELECT ci.id, ps.stock FROM cart_items ci
            JOIN product_sizes ps ON ps.product_id = ci.product_id AND ps.size = ci.size
            WHERE ci.id = ? AND ci.user_id = ?`,
      args: [req.params.id, req.user.id],
    }));

    if (!item) return res.status(404).json({ error: 'Cart item not found' });
    if (quantity > Number(item.stock)) {
      return res.status(400).json({ error: `Only ${item.stock} left in stock` });
    }

    await db.execute({
      sql: 'UPDATE cart_items SET quantity = ? WHERE id = ?',
      args: [quantity, item.id],
    });
    res.json(await getCart(req.user.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update cart' });
  }
});

// DELETE /api/cart/:id
router.delete('/:id', async (req, res) => {
  try {
    await db.execute({
      sql: 'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
      args: [req.params.id, req.user.id],
    });
    res.json(await getCart(req.user.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not remove item' });
  }
});

module.exports = router;