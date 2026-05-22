const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/dashboard/stats
router.get('/stats', auth, async (req, res) => {
  try {
    const [salesResult] = await pool.query(`
      SELECT SUM(total_amount) as total_sales 
      FROM orders 
      WHERE status = 'completed'
    `);
    const totalSales = salesResult[0].total_sales || 0;

    const [productsResult] = await pool.query(`
      SELECT COUNT(*) as available_products 
      FROM products 
      WHERE stock_quantity > 0
    `);
    const availableProducts = productsResult[0].available_products || 0;

    const [deliveriesResult] = await pool.query(`
      SELECT COUNT(*) as pending_deliveries 
      FROM deliveries 
      WHERE status IN ('pending', 'in_transit')
    `);
    const pendingDeliveries = deliveriesResult[0].pending_deliveries || 0;

    const [customersResult] = await pool.query(`
      SELECT COUNT(*) as total_customers 
      FROM customers
    `);
    const totalCustomers = customersResult[0].total_customers || 0;

    const [recentOrders] = await pool.query(`
      SELECT o.id, o.total_amount, o.status, o.order_date,
             c.first_name, c.last_name
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      ORDER BY o.order_date DESC
      LIMIT 5
    `);

    const [salesChart] = await pool.query(`
      SELECT DATE_FORMAT(order_date, '%Y-%m-%d') as date, SUM(total_amount) as amount
      FROM orders
      WHERE status = 'completed'
      GROUP BY DATE(order_date)
      ORDER BY DATE(order_date) ASC
      LIMIT 7
    `);

    res.json({
      summary: {
        totalSales: parseFloat(totalSales),
        availableProducts: parseInt(availableProducts, 10),
        pendingDeliveries: parseInt(pendingDeliveries, 10),
        totalCustomers: parseInt(totalCustomers, 10)
      },
      recentOrders,
      salesChart
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error retrieving dashboard statistics' });
  }
});

module.exports = router;
