const express = require('express');
const { db } = require('../db/database');
const { plain, one } = require('../db/rows');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const ORDER_STATUSES = ['placed', 'shipped', 'delivered', 'cancelled'];

// POST /api/orders  { fullName, address }  (checkout)
router.post('/', requireAuth, async (req, res) => {
  const { fullName, address } = req.body;
  if (!fullName || !address) {
    return res.status(400).json({ error: 'Name and address are required' });
  }

  try {
    const cart = plain(await db.execute({
      sql: `SELECT ci.product_id, ci.size, ci.quantity, p.name, p.price
            FROM cart_items ci JOIN products p ON p.id = ci.product_id
            WHERE ci.user_id = ?`,
      args: [req.user.id],
    }));

    if (cart.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty' });
    }

    const total = Math.round(cart.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;

    // Check stock for every item before changing anything
    for (const item of cart) {
      const row = one(await db.execute({
        sql: 'SELECT stock FROM product_sizes WHERE product_id = ? AND size = ?',
        args: [item.product_id, item.size],
      }));
      if (!row || Number(row.stock) < item.quantity) {
        return res.status(400).json({ error: `Not enough stock for ${item.name} (size ${item.size})` });
      }
    }

    // Everything below runs as one transaction: all changes succeed, or none do
    const statements = [
      {
        sql: 'INSERT INTO orders (user_id, total, full_name, address) VALUES (?, ?, ?, ?)',
        args: [req.user.id, total, fullName.trim(), address.trim()],
      },
    ];
    const tx = await db.transaction('write');
    try {
      const orderResult = await tx.execute(statements[0]);
      const orderId = Number(orderResult.lastInsertRowid);

      for (const item of cart) {
        await tx.execute({
          sql: `INSERT INTO order_items (order_id, product_id, name, size, price, quantity)
                VALUES (?, ?, ?, ?, ?, ?)`,
          args: [orderId, item.product_id, item.name, item.size, item.price, item.quantity],
        });
        await tx.execute({
          sql: 'UPDATE product_sizes SET stock = stock - ? WHERE product_id = ? AND size = ?',
          args: [item.quantity, item.product_id, item.size],
        });
      }

      await tx.execute({
        sql: 'DELETE FROM cart_items WHERE user_id = ?',
        args: [req.user.id],
      });

      await tx.commit();
      res.status(201).json({ orderId, message: 'Order placed' });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not place your order' });
  }
});

// GET /api/orders  (current user's order history)
router.get('/', requireAuth, async (req, res) => {
  try {
    const orders = plain(await db.execute({
      sql: 'SELECT id, total, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC',
      args: [req.user.id],
    }));
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load orders' });
  }
});

// GET /api/orders/admin/all  (admin: every order)
router.get('/admin/all', requireAuth, requireAdmin, async (req, res) => {
  try {
    const orders = plain(await db.execute(`
      SELECT o.id, o.total, o.status, o.full_name, o.created_at, u.email
      FROM orders o JOIN users u ON u.id = o.user_id
      ORDER BY o.id DESC
    `));
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load orders' });
  }
});

// PATCH /api/orders/:id/status  { status }  (admin)
router.patch('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const result = await db.execute({
      sql: 'UPDATE orders SET status = ? WHERE id = ?',
      args: [status, req.params.id],
    });
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update status' });
  }
});

module.exports = router;