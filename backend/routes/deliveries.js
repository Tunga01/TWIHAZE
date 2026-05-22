const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/deliveries (List all deliveries with order & customer information)
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT d.*, 
             o.total_amount, o.order_date, o.status as order_status,
             c.first_name, c.last_name, c.phone, c.address as customer_address
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      JOIN customers c ON o.customer_id = c.id
      ORDER BY d.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving deliveries' });
  }
});

// PUT /api/deliveries/:id (Update delivery status, date, notes)
router.put('/:id', auth, async (req, res) => {
  const { status, delivery_date, notes } = req.body;
  if (!status) {
    return res.status(400).json({ message: 'Status is required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [deliveries] = await conn.query('SELECT order_id FROM deliveries WHERE id = ?', [req.params.id]);
    if (deliveries.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Delivery record not found' });
    }

    const orderId = deliveries[0].order_id;
    const formattedDate = delivery_date || null;

    await conn.query(
      'UPDATE deliveries SET status = ?, delivery_date = ?, notes = ? WHERE id = ?',
      [status, formattedDate, notes || null, req.params.id]
    );

    let orderStatus = 'pending';
    if (status === 'delivered') {
      orderStatus = 'completed';
    } else if (status === 'in_transit') {
      orderStatus = 'processing';
    } else if (status === 'failed') {
      orderStatus = 'cancelled';
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [orderStatus, orderId]);

    await conn.commit();

    res.json({
      message: 'Delivery status updated successfully',
      delivery: {
        id: req.params.id,
        order_id: orderId,
        status,
        delivery_date: formattedDate,
        notes
      }
    });

  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Error updating delivery status' });
  } finally {
    conn.release();
  }
});

module.exports = router;
