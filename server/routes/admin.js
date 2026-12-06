const express = require('express');
const seed = require('../db/seed');
const db = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Every route in this file is admin-only
router.use(requireAuth, requireAdmin);

// POST /api/admin/seed
router.post('/seed', (req, res) => {
  try {
    const result = seed();
    res.json({ message: 'Sample data loaded', ...result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load sample data' });
  }
});

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const sales = db.prepare(`
    SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
    FROM orders WHERE status != 'cancelled'
  `).get();

  const byStatus = db.prepare(`
    SELECT status, COUNT(*) AS count FROM orders GROUP BY status
  `).all();

  const lowStock = db.prepare(`
    SELECT p.id, p.name, ps.size, ps.stock
    FROM product_sizes ps JOIN products p ON p.id = ps.product_id
    WHERE ps.stock <= 2
    ORDER BY ps.stock, p.name
    LIMIT 10
  `).all();

  const products = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  const customers = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").get().n;

  res.json({
    orders: sales.orders,
    revenue: Math.round(sales.revenue * 100) / 100,
    products,
    customers,
    byStatus,
    lowStock,
  });
});

// ---------- Product management ----------

function validateProduct(body) {
  const { name, brand, price, category, sizes } = body;
  if (!name || !brand || price === undefined || !category) {
    return 'Name, brand, price and category are required';
  }
  if (Number(price) < 0 || Number.isNaN(Number(price))) {
    return 'Price must be a positive number';
  }
  if (!Array.isArray(sizes) || sizes.length === 0) {
    return 'At least one size is required';
  }
  return null;
}

function saveSizesAndImages(productId, sizes, images) {
  db.prepare('DELETE FROM product_sizes WHERE product_id = ?').run(productId);
  db.prepare('DELETE FROM product_images WHERE product_id = ?').run(productId);

  const insertSize = db.prepare('INSERT INTO product_sizes (product_id, size, stock) VALUES (?, ?, ?)');
  for (const s of sizes) {
    insertSize.run(productId, String(s.size), Math.max(0, parseInt(s.stock, 10) || 0));
  }

  const insertImage = db.prepare('INSERT INTO product_images (product_id, url, position) VALUES (?, ?, ?)');
  (images || []).forEach((url, i) => insertImage.run(productId, url, i));
}

// GET /api/admin/products  (includes stock for every size, used by the admin list)
router.get('/products', (req, res) => {
  const products = db.prepare(`
    SELECT p.id, p.name, p.brand, p.price, c.slug AS category,
           (SELECT COALESCE(SUM(stock), 0) FROM product_sizes WHERE product_id = p.id) AS totalStock
    FROM products p JOIN categories c ON c.id = p.category_id
    ORDER BY p.id DESC
  `).all();
  res.json(products);
});

// POST /api/admin/products
router.post('/products', (req, res) => {
  const error = validateProduct(req.body);
  if (error) return res.status(400).json({ error });

  const { name, brand, description, price, category, sizes, images } = req.body;
  const cat = db.prepare('SELECT id FROM categories WHERE slug = ?').get(category);
  if (!cat) return res.status(400).json({ error: 'Unknown category' });

  const create = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO products (name, brand, description, price, category_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(name.trim(), brand.trim(), description || '', Number(price), cat.id);
    saveSizesAndImages(result.lastInsertRowid, sizes, images);
    return result.lastInsertRowid;
  });

  res.status(201).json({ id: create(), message: 'Product created' });
});

// PUT /api/admin/products/:id
router.put('/products/:id', (req, res) => {
  const error = validateProduct(req.body);
  if (error) return res.status(400).json({ error });

  const { name, brand, description, price, category, sizes, images } = req.body;
  const cat = db.prepare('SELECT id FROM categories WHERE slug = ?').get(category);
  if (!cat) return res.status(400).json({ error: 'Unknown category' });

  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Product not found' });

  const update = db.transaction(() => {
    db.prepare(`
      UPDATE products SET name = ?, brand = ?, description = ?, price = ?, category_id = ?
      WHERE id = ?
    `).run(name.trim(), brand.trim(), description || '', Number(price), cat.id, req.params.id);
    saveSizesAndImages(req.params.id, sizes, images);
  });

  update();
  res.json({ message: 'Product updated' });
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    // order_items references products, so past orders block deletion
    res.status(409).json({
      error: 'This product appears in past orders and cannot be deleted. Set its stock to 0 instead.',
    });
  }
});

module.exports = router;