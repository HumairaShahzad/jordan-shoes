const express = require('express');
const { db } = require('../db/database');
const { plain } = require('../db/rows');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const result = await db.execute('SELECT id, name, slug FROM categories ORDER BY id');
    res.json(plain(result));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

module.exports = router;