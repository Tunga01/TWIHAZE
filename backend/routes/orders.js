const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/orders (List all orders with customer details)
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT o.*, 
             c.first_name, c.last_name, c.email, c.phone, c.address as customer_address
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      ORDER BY o.order_date DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving orders' });
  }
});

// GET /api/orders/:id (Retrieve specific order with items and customer details for invoice)
router.get('/:id', auth, async (req, res) => {
  try {
    const [orders] = await pool.query(`
      SELECT o.*, 
             c.first_name, c.last_name, c.email, c.phone, c.address as customer_address
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.id = ?
    `, [req.params.id]);

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const [items] = await pool.query(`
      SELECT oi.*, p.name as product_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `, [req.params.id]);

    const [deliveries] = await pool.query(`
      SELECT * FROM deliveries WHERE order_id = ?
    `, [req.params.id]);

    res.json({
      order: orders[0],
      items,
      delivery: deliveries.length > 0 ? deliveries[0] : null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving order details' });
  }
});

// POST /api/orders (Place new order with items)
router.post('/', auth, async (req, res) => {
  const { customer_id, items } = req.body; // items: [{product_id, quantity}]
  
  if (!customer_id || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Customer ID and at least one item are required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [customers] = await conn.query('SELECT address FROM customers WHERE id = ?', [customer_id]);
    if (customers.length === 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'Invalid Customer ID' });
    }
    const deliveryAddress = customers[0].address || 'No address specified';

    let totalAmount = 0;
    const orderItemsToInsert = [];

    for (const item of items) {
      const { product_id, quantity } = item;
      if (!product_id || !quantity || quantity <= 0) {
        await conn.rollback();
        return res.status(400).json({ message: 'Invalid product details or quantity' });
      }

      const [products] = await conn.query(
        'SELECT name, price, stock_quantity FROM products WHERE id = ? FOR UPDATE',
        [product_id]
      );

      if (products.length === 0) {
        await conn.rollback();
        return res.status(400).json({ message: `Product ID ${product_id} not found` });
      }

      const product = products[0];

      if (product.stock_quantity < quantity) {
        await conn.rollback();
        return res.status(400).json({ 
          message: `Insufficient stock for product '${product.name}'. Available: ${product.stock_quantity}, Requested: ${quantity}` 
        });
      }

      const itemCost = product.price * quantity;
      totalAmount += itemCost;

      orderItemsToInsert.push({
        product_id,
        quantity,
        unit_price: product.price
      });

      const newStock = product.stock_quantity - quantity;
      await conn.query('UPDATE products SET stock_quantity = ? WHERE id = ?', [newStock, product_id]);
    }

    const [orderResult] = await conn.query(
      'INSERT INTO orders (customer_id, total_amount, status) VALUES (?, ?, ?)',
      [customer_id, totalAmount, 'pending']
    );
    const orderId = orderResult.insertId;

    for (const orderItem of orderItemsToInsert) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, orderItem.product_id, orderItem.quantity, orderItem.unit_price]
      );
    }

    await conn.query(
      'INSERT INTO deliveries (order_id, delivery_address, status) VALUES (?, ?, ?)',
      [orderId, deliveryAddress, 'pending']
    );

    await conn.commit();

    res.status(201).json({
      message: 'Order placed successfully',
      orderId,
      totalAmount
    });

  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Error placing order, transaction rolled back' });
  } finally {
    conn.release();
  }
});

// DELETE /api/orders/:id (Delete/Cancel order)
router.delete('/:id', auth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [items] = await conn.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [req.params.id]);
    
    if (items.length > 0) {
      for (const item of items) {
        await conn.query(
          'UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }
    }

    const [result] = await conn.query('DELETE FROM orders WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    await conn.commit();
    res.json({ message: 'Order cancelled and stock restored successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Error deleting order' });
  } finally {
    conn.release();
  }
});

module.exports = router;
