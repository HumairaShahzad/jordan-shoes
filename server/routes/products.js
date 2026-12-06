const express = require('express');
const db = require('../db/database');

const router = express.Router();

const SORT_OPTIONS = {
  newest: 'p.id DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  name: 'p.name ASC',
};

// GET /api/products?category=men&brand=Nike&minPrice=50&maxPrice=150&size=9&search=air&sort=price_asc&page=1&limit=12
router.get('/', (req, res) => {
  const {
    category, brand, minPrice, maxPrice, size, search,
    sort = 'newest', page = 1, limit = 12,
  } = req.query;

  const where = [];
  const params = {};

  if (category) { where.push('c.slug = @category'); params.category = category; }
  if (brand) { where.push('p.brand = @brand'); params.brand = brand; }
  if (minPrice) { where.push('p.price >= @minPrice'); params.minPrice = Number(minPrice); }
  if (maxPrice) { where.push('p.price <= @maxPrice'); params.maxPrice = Number(maxPrice); }
  if (search) {
    where.push('(p.name LIKE @search OR p.brand LIKE @search)');
    params.search = `%${search}%`;
  }
  if (size) {
    where.push(`EXISTS (
      SELECT 1 FROM product_sizes s
      WHERE s.product_id = p.id AND s.size = @size AND s.stock > 0
    )`);
    params.size = String(size);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const offset = (pageNum - 1) * pageSize;

  const fromSql = `FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`;

  const { total } = db.prepare(`SELECT COUNT(*) AS total ${fromSql}`).get(params);

  const rows = db.prepare(`
    SELECT
      p.id, p.name, p.brand, p.price,
      c.slug AS category,
      (SELECT url FROM product_images WHERE product_id = p.id ORDER BY position LIMIT 1) AS image
    ${fromSql}
    ORDER BY ${orderBy}
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit: pageSize, offset });

  res.json({
    data: rows,
    page: pageNum,
    limit: pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  });
});

// GET /api/products/:id  (full detail with images and sizes)
router.get('/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.id, p.name, p.brand, p.description, p.price, c.slug AS category
    FROM products p JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
  `).get(req.params.id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  product.images = db.prepare(
    'SELECT url FROM product_images WHERE product_id = ? ORDER BY position'
  ).all(product.id).map((r) => r.url);

  product.sizes = db.prepare(
    'SELECT size, stock FROM product_sizes WHERE product_id = ? ORDER BY size'
  ).all(product.id);

  res.json(product);
});

// GET /api/products/meta/filters  (brands and sizes for the filter sidebar)
router.get('/meta/filters', (req, res) => {
  const brands = db.prepare('SELECT DISTINCT brand FROM products ORDER BY brand').all()
    .map((r) => r.brand);
  const sizes = db.prepare('SELECT DISTINCT size FROM product_sizes ORDER BY size').all()
    .map((r) => r.size);
  res.json({ brands, sizes });
});

module.exports = router;