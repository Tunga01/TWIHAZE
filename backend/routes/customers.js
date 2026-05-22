const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/customers (Retrieve all customers)
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM customers ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving customers' });
  }
});

// GET /api/customers/:id (Retrieve specific customer)
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving customer' });
  }
});

// POST /api/customers (Create customer)
router.post('/', auth, async (req, res) => {
  const { first_name, last_name, email, phone, address } = req.body;
  if (!first_name || !last_name) {
    return res.status(400).json({ message: 'First name and last name are required' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO customers (first_name, last_name, email, phone, address) VALUES (?, ?, ?, ?, ?)',
      [first_name, last_name, email, phone, address]
    );

    res.status(201).json({
      message: 'Customer created successfully',
      customerId: result.insertId,
      customer: {
        id: result.insertId,
        first_name,
        last_name,
        email,
        phone,
        address
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating customer' });
  }
});

// PUT /api/customers/:id (Update customer)
router.put('/:id', auth, async (req, res) => {
  const { first_name, last_name, email, phone, address } = req.body;
  if (!first_name || !last_name) {
    return res.status(400).json({ message: 'First name and last name are required' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM customers WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    await pool.query(
      'UPDATE customers SET first_name = ?, last_name = ?, email = ?, phone = ?, address = ? WHERE id = ?',
      [first_name, last_name, email, phone, address, req.params.id]
    );

    res.json({
      message: 'Customer updated successfully',
      customer: {
        id: req.params.id,
        first_name,
        last_name,
        email,
        phone,
        address
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating customer' });
  }
});

// DELETE /api/customers/:id (Delete customer)
router.delete('/:id', auth, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json({ message: 'Customer deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error deleting customer' });
  }
});

module.exports = router;
