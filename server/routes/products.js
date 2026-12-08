const express = require('express');
const { db } = require('../db/database');
const { plain, one } = require('../db/rows');

const router = express.Router();

const SORT_OPTIONS = {
  newest: 'p.id DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  name: 'p.name ASC',
};

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const {
      category, brand, minPrice, maxPrice, size, search,
      sort = 'newest', page = 1, limit = 12,
    } = req.query;

    const where = [];
    const params = [];

    if (category) { where.push('c.slug = ?'); params.push(category); }
    if (brand) { where.push('p.brand = ?'); params.push(brand); }
    if (minPrice) { where.push('p.price >= ?'); params.push(Number(minPrice)); }
    if (maxPrice) { where.push('p.price <= ?'); params.push(Number(maxPrice)); }
    if (search) {
      where.push('(p.name LIKE ? OR p.brand LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (size) {
      where.push(`EXISTS (
        SELECT 1 FROM product_sizes s
        WHERE s.product_id = p.id AND s.size = ? AND s.stock > 0
      )`);
      params.push(String(size));
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * pageSize;
    const fromSql = `FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`;

    const count = one(await db.execute({
      sql: `SELECT COUNT(*) AS total ${fromSql}`,
      args: params,
    }));
    const total = Number(count.total);

    const rows = plain(await db.execute({
      sql: `
        SELECT p.id, p.name, p.brand, p.price,
          c.slug AS category,
          (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image
        ${fromSql}
        ORDER BY ${orderBy}
        LIMIT ? OFFSET ?`,
      args: [...params, pageSize, offset],
    }));

    res.json({
      data: rows,
      page: pageNum,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

// GET /api/products/meta/filters
router.get('/meta/filters', async (req, res) => {
  try {
    const brands = plain(await db.execute('SELECT DISTINCT brand FROM products ORDER BY brand'))
      .map((r) => r.brand);
    const sizes = plain(await db.execute('SELECT DISTINCT size FROM product_sizes ORDER BY CAST(size AS INTEGER)'))
      .map((r) => r.size);
    res.json({ brands, sizes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load filters' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = one(await db.execute({
      sql: `SELECT p.id, p.name, p.brand, p.description, p.price, c.slug AS category
            FROM products p JOIN categories c ON c.id = p.category_id
            WHERE p.id = ?`,
      args: [req.params.id],
    }));

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.images = plain(await db.execute({
      sql: 'SELECT url FROM product_images WHERE product_id = ? ORDER BY position',
      args: [product.id],
    })).map((r) => r.url);

    product.sizes = plain(await db.execute({
      sql: 'SELECT size, stock FROM product_sizes WHERE product_id = ? ORDER BY CAST(size AS INTEGER)',
      args: [product.id],
    }));

    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load product' });
  }
});

module.exports = router;