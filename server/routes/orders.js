const express = require('express');
const db = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const ORDER_STATUSES = ['placed', 'shipped', 'delivered', 'cancelled'];

// POST /api/orders  { fullName, address }  (checkout)
router.post('/', requireAuth, (req, res) => {
  const { fullName, address } = req.body;
  if (!fullName || !address) {
    return res.status(400).json({ error: 'Name and address are required' });
  }

  const cart = db.prepare(`
    SELECT ci.product_id, ci.size, ci.quantity, p.name, p.price
    FROM cart_items ci JOIN products p ON p.id = ci.product_id
    WHERE ci.user_id = ?
  `).all(req.user.id);

  if (cart.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }

  const checkout = db.transaction(() => {
    const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const order = db.prepare(
      'INSERT INTO orders (user_id, total, full_name, address) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, Math.round(total * 100) / 100, fullName.trim(), address.trim());

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, name, size, price, quantity)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const reduceStock = db.prepare(`
      UPDATE product_sizes SET stock = stock - ?
      WHERE product_id = ? AND size = ? AND stock >= ?
    `);

    for (const item of cart) {
      const updated = reduceStock.run(item.quantity, item.product_id, item.size, item.quantity);
      if (updated.changes === 0) {
        throw new Error(`Not enough stock for ${item.name} (size ${item.size})`);
      }
      insertItem.run(order.lastInsertRowid, item.product_id, item.name, item.size, item.price, item.quantity);
    }

    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    return order.lastInsertRowid;
  });

  try {
    const orderId = checkout();
    res.status(201).json({ orderId, message: 'Order placed' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/orders  (current user's order history)
router.get('/', requireAuth, (req, res) => {
  const orders = db.prepare(
    'SELECT id, total, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC'
  ).all(req.user.id);
  res.json(orders);
});

// GET /api/orders/admin/all  (admin: every order)
router.get('/admin/all', requireAuth, requireAdmin, (req, res) => {
  const orders = db.prepare(`
    SELECT o.id, o.total, o.status, o.full_name, o.created_at, u.email
    FROM orders o JOIN users u ON u.id = o.user_id
    ORDER BY o.id DESC
  `).all();
  res.json(orders);
});

// PATCH /api/orders/:id/status  { status }  (admin)
router.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
  res.json({ ok: true });
});

module.exports = router;