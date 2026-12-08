const bcrypt = require('bcryptjs');
const { db } = require('./database');

const CATEGORIES = [
  { name: 'Men', slug: 'men' },
  { name: 'Women', slug: 'women' },
  { name: 'Kids', slug: 'kids' },
];

const PRODUCTS = [
  { name: 'Air Classic Runner', brand: 'Jordan', category: 'men', price: 129.99,
    description: 'Lightweight everyday runner with responsive cushioning.',
    sizes: { '7': 5, '8': 8, '9': 10, '10': 6, '11': 3 } },
  { name: 'Retro High Court', brand: 'Jordan', category: 'men', price: 189.99,
    description: 'Classic high-top silhouette with premium leather.',
    sizes: { '8': 4, '9': 7, '10': 9, '11': 2 } },
  { name: 'Flight Lite Trainer', brand: 'Nike', category: 'men', price: 110.00,
    description: 'Breathable mesh upper for long training sessions.',
    sizes: { '7': 3, '8': 6, '9': 6, '10': 4 } },
  { name: 'Court Slide Pro', brand: 'Adidas', category: 'men', price: 59.99,
    description: 'Comfortable slide for post-game recovery.',
    sizes: { '8': 10, '9': 10, '10': 5 } },

  { name: 'Aura Walk Sneaker', brand: 'Jordan', category: 'women', price: 119.99,
    description: 'Soft, cushioned sneaker made for all-day wear.',
    sizes: { '5': 4, '6': 6, '7': 8, '8': 5 } },
  { name: 'Bloom Low Top', brand: 'Converse', category: 'women', price: 84.99,
    description: 'Clean low-top canvas with a timeless look.',
    sizes: { '5': 7, '6': 6, '7': 5, '8': 3 } },
  { name: 'Velvet Platform', brand: 'Puma', category: 'women', price: 139.00,
    description: 'Elevated platform sole with a bold finish.',
    sizes: { '6': 2, '7': 4, '8': 4 } },
  { name: 'Studio Trainer X', brand: 'Nike', category: 'women', price: 99.50,
    description: 'Flexible trainer built for studio workouts.',
    sizes: { '5': 5, '6': 5, '7': 6, '8': 4 } },

  { name: 'Mini Hoop Kicks', brand: 'Jordan', category: 'kids', price: 64.99,
    description: 'Durable kids sneaker with easy hook-and-loop closure.',
    sizes: { '1': 6, '2': 8, '3': 7, '4': 5 } },
  { name: 'Sprint Jr Runner', brand: 'Adidas', category: 'kids', price: 54.99,
    description: 'Light and flexible running shoe for active kids.',
    sizes: { '2': 5, '3': 6, '4': 6, '5': 4 } },
  { name: 'Rainbow Glide', brand: 'Puma', category: 'kids', price: 49.99,
    description: 'Colorful everyday shoe with a grippy outsole.',
    sizes: { '1': 4, '2': 4, '3': 5 } },
  { name: 'Mini Retro Hi', brand: 'Converse', category: 'kids', price: 59.00,
    description: 'Scaled-down high-top for little feet.',
    sizes: { '2': 3, '3': 4, '4': 4, '5': 2 } },
];

async function seed() {
  await db.batch([
    'DELETE FROM order_items',
    'DELETE FROM orders',
    'DELETE FROM cart_items',
    'DELETE FROM wishlist',
    'DELETE FROM product_sizes',
    'DELETE FROM product_images',
    'DELETE FROM products',
    'DELETE FROM categories',
  ], 'write');

  const categoryIds = {};
  for (const c of CATEGORIES) {
    const r = await db.execute({
      sql: 'INSERT INTO categories (name, slug) VALUES (?, ?)',
      args: [c.name, c.slug],
    });
    categoryIds[c.slug] = Number(r.lastInsertRowid);
  }

  for (const p of PRODUCTS) {
    const r = await db.execute({
      sql: 'INSERT INTO products (name, brand, description, price, category_id) VALUES (?, ?, ?, ?, ?)',
      args: [p.name, p.brand, p.description, p.price, categoryIds[p.category]],
    });
    const productId = Number(r.lastInsertRowid);

    const label = encodeURIComponent(p.name);
    await db.execute({
      sql: 'INSERT INTO product_images (product_id, url, position) VALUES (?, ?, ?)',
      args: [productId, `https://placehold.co/800x800?text=${label}`, 0],
    });
    await db.execute({
      sql: 'INSERT INTO product_images (product_id, url, position) VALUES (?, ?, ?)',
      args: [productId, `https://placehold.co/800x800?text=${label}+Side`, 1],
    });

    for (const [size, stock] of Object.entries(p.sizes)) {
      await db.execute({
        sql: 'INSERT INTO product_sizes (product_id, size, stock) VALUES (?, ?, ?)',
        args: [productId, size, stock],
      });
    }
  }

  const adminHash = bcrypt.hashSync('admin123', 10);
  await db.execute({
    sql: `INSERT OR IGNORE INTO users (name, email, password_hash, role)
          VALUES ('Store Admin', 'admin@jordan.local', ?, 'admin')`,
    args: [adminHash],
  });

  return { categories: CATEGORIES.length, products: PRODUCTS.length };
}

module.exports = seed;

if (require.main === module) {
  require('dotenv').config();
  const { init } = require('./database');
  init()
    .then(() => seed())
    .then((result) => {
      console.log(`Sample data loaded: ${result.products} products in ${result.categories} categories.`);
      console.log('Admin login: admin@jordan.local / admin123');
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}