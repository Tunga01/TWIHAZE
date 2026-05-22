const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/'));
  },
  filename: function(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function(req, file, cb) {
    const filetypes = /jpeg|jpg|png|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (jpg, jpeg, png, webp) are allowed!'));
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// GET /api/products (with search and stock filters)
router.get('/', async (req, res) => {
  const { search, inStock } = req.query;
  let sql = 'SELECT * FROM products';
  const params = [];

  if (search || inStock === 'true') {
    sql += ' WHERE';
    const conditions = [];
    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (inStock === 'true') {
      conditions.push('stock_quantity > 0');
    }
    sql += ' ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY created_at DESC';

  try {
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving products' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving product' });
  }
});

// POST /api/products (Create product)
router.post('/', auth, upload.single('image'), async (req, res) => {
  const { name, description, price, stock_quantity } = req.body;
  if (!name || !price) {
    return res.status(400).json({ message: 'Name and price are required fields' });
  }

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const stock = stock_quantity ? parseInt(stock_quantity, 10) : 0;
  const parsedPrice = parseFloat(price);

  try {
    const [result] = await pool.query(
      'INSERT INTO products (name, description, price, stock_quantity, image_url) VALUES (?, ?, ?, ?, ?)',
      [name, description, parsedPrice, stock, imageUrl]
    );

    res.status(201).json({
      message: 'Product created successfully',
      productId: result.insertId,
      product: {
        id: result.insertId,
        name,
        description,
        price: parsedPrice,
        stock_quantity: stock,
        image_url: imageUrl
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating product' });
  }
});

// PUT /api/products/:id (Update product)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  const { name, description, price, stock_quantity } = req.body;
  if (!name || !price) {
    return res.status(400).json({ message: 'Name and price are required' });
  }

  const stock = stock_quantity ? parseInt(stock_quantity, 10) : 0;
  const parsedPrice = parseFloat(price);

  try {
    const [existing] = await pool.query('SELECT image_url FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let imageUrl = existing[0].image_url;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    await pool.query(
      'UPDATE products SET name = ?, description = ?, price = ?, stock_quantity = ?, image_url = ? WHERE id = ?',
      [name, description, parsedPrice, stock, imageUrl, req.params.id]
    );

    res.json({
      message: 'Product updated successfully',
      product: {
        id: req.params.id,
        name,
        description,
        price: parsedPrice,
        stock_quantity: stock,
        image_url: imageUrl
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating product' });
  }
});

// DELETE /api/products/:id (Delete product)
router.delete('/:id', auth, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error deleting product' });
  }
});

module.exports = router;
