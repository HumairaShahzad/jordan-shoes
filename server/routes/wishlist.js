const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/wishlist
router.get('/', (req, res) => {
  const items = db.prepare(`
    SELECT p.id, p.name, p.brand, p.price,
           (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image
    FROM wishlist w JOIN products p ON p.id = w.product_id
    WHERE w.user_id = ?
  `).all(req.user.id);
  res.json(items);
});

// POST /api/wishlist  { productId }
router.post('/', (req, res) => {
  db.prepare('INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)')
    .run(req.user.id, Number(req.body.productId));
  res.status(201).json({ ok: true });
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', (req, res) => {
  db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?')
    .run(req.user.id, req.params.productId);
  res.json({ ok: true });
});

module.exports = router;