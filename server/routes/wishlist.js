const express = require('express');
const { db } = require('../db/database');
const { plain } = require('../db/rows');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/wishlist
router.get('/', async (req, res) => {
  try {
    const items = plain(await db.execute({
      sql: `SELECT p.id, p.name, p.brand, p.price,
              (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image
            FROM wishlist w JOIN products p ON p.id = w.product_id
            WHERE w.user_id = ?`,
      args: [req.user.id],
    }));
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load wishlist' });
  }
});

// POST /api/wishlist  { productId }
router.post('/', async (req, res) => {
  try {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)',
      args: [req.user.id, Number(req.body.productId)],
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update wishlist' });
  }
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', async (req, res) => {
  try {
    await db.execute({
      sql: 'DELETE FROM wishlist WHERE user_id = ? AND product_id = ?',
      args: [req.user.id, req.params.productId],
    });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update wishlist' });
  }
});

module.exports = router;