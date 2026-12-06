const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/', (req, res) => {
  const categories = db.prepare('SELECT id, name, slug FROM categories ORDER BY id').all();
  res.json(categories);
});

module.exports = router;