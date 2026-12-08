const express = require('express');
const { db } = require('../db/database');
const { plain, one } = require('../db/rows');
const seed = require('../db/seed');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Every route in this file is admin-only
router.use(requireAuth, requireAdmin);

// POST /api/admin/seed
router.post('/seed', async (req, res) => {
  try {
    const result = await seed();
    res.json({ message: 'Sample data loaded', ...result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load sample data' });
  }
});

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const sales = one(await db.execute(`
      SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
      FROM orders WHERE status != 'cancelled'
    `));
    const byStatus = plain(await db.execute(
      'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
    ));
    const lowStock = plain(await db.execute(`
      SELECT p.id, p.name, ps.size, ps.stock
      FROM product_sizes ps JOIN products p ON p.id = ps.product_id
      WHERE ps.stock <= 2
      ORDER BY ps.stock, p.name
      LIMIT 10
    `));
    const products = Number(one(await db.execute('SELECT COUNT(*) AS n FROM products')).n);
    const customers = Number(one(await db.execute(
      "SELECT COUNT(*) AS n FROM users WHERE role = 'customer'"
    )).n);

    res.json({
      orders: Number(sales.orders),
      revenue: Math.round(Number(sales.revenue) * 100) / 100,
      products,
      customers,
      byStatus: byStatus.map((s) => ({ status: s.status, count: Number(s.count) })),
      lowStock,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load stats' });
  }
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

// Builds the statements that replace a product's sizes and images
function sizeAndImageStatements(productId, sizes, images) {
  const statements = [
    { sql: 'DELETE FROM product_sizes WHERE product_id = ?', args: [productId] },
    { sql: 'DELETE FROM product_images WHERE product_id = ?', args: [productId] },
  ];
  for (const s of sizes) {
    statements.push({
      sql: 'INSERT INTO product_sizes (product_id, size, stock) VALUES (?, ?, ?)',
      args: [productId, String(s.size), Math.max(0, parseInt(s.stock, 10) || 0)],
    });
  }
  (images || []).forEach((url, i) => {
    statements.push({
      sql: 'INSERT INTO product_images (product_id, url, position) VALUES (?, ?, ?)',
      args: [productId, url, i],
    });
  });
  return statements;
}

// GET /api/admin/products
router.get('/products', async (req, res) => {
  try {
    const products = plain(await db.execute(`
      SELECT p.id, p.name, p.brand, p.price, c.slug AS category,
             (SELECT COALESCE(SUM(stock), 0) FROM product_sizes WHERE product_id = p.id) AS totalStock
      FROM products p JOIN categories c ON c.id = p.category_id
      ORDER BY p.id DESC
    `));
    res.json(products.map((p) => ({ ...p, totalStock: Number(p.totalStock) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load products' });
  }
});

// POST /api/admin/products
router.post('/products', async (req, res) => {
  const error = validateProduct(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const { name, brand, description, price, category, sizes, images } = req.body;
    const cat = one(await db.execute({
      sql: 'SELECT id FROM categories WHERE slug = ?',
      args: [category],
    }));
    if (!cat) return res.status(400).json({ error: 'Unknown category' });

    const tx = await db.transaction('write');
    try {
      const result = await tx.execute({
        sql: 'INSERT INTO products (name, brand, description, price, category_id) VALUES (?, ?, ?, ?, ?)',
        args: [name.trim(), brand.trim(), description || '', Number(price), cat.id],
      });
      const productId = Number(result.lastInsertRowid);
      for (const st of sizeAndImageStatements(productId, sizes, images)) {
        await tx.execute(st);
      }
      await tx.commit();
      res.status(201).json({ id: productId, message: 'Product created' });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create product' });
  }
});

// PUT /api/admin/products/:id
router.put('/products/:id', async (req, res) => {
  const error = validateProduct(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const { name, brand, description, price, category, sizes, images } = req.body;
    const cat = one(await db.execute({
      sql: 'SELECT id FROM categories WHERE slug = ?',
      args: [category],
    }));
    if (!cat) return res.status(400).json({ error: 'Unknown category' });

    const exists = one(await db.execute({
      sql: 'SELECT id FROM products WHERE id = ?',
      args: [req.params.id],
    }));
    if (!exists) return res.status(404).json({ error: 'Product not found' });

    const tx = await db.transaction('write');
    try {
      await tx.execute({
        sql: `UPDATE products SET name = ?, brand = ?, description = ?, price = ?, category_id = ?
              WHERE id = ?`,
        args: [name.trim(), brand.trim(), description || '', Number(price), cat.id, req.params.id],
      });
      for (const st of sizeAndImageStatements(req.params.id, sizes, images)) {
        await tx.execute(st);
      }
      await tx.commit();
      res.json({ message: 'Product updated' });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update product' });
  }
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', async (req, res) => {
  try {
    const result = await db.execute({
      sql: 'DELETE FROM products WHERE id = ?',
      args: [req.params.id],
    });
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    // order_items references products, so past orders block deletion
    res.status(409).json({
      error: 'This product appears in past orders and cannot be deleted. Set its stock to 0 instead.',
    });
  }
});

module.exports = router;