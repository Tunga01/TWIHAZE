import React, { useState, useEffect } from 'react';
import { DollarSign, Package, Users, Truck, ArrowRight, RefreshCw } from 'lucide-react';

export default function Dashboard({ token }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:5000/api/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch dashboard stats');
      }
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
          <RefreshCw className="animate-spin" size={32} style={{ margin: '0 auto 16px', animation: 'spin 1.5s linear infinite' }} />
          <p>Loading cooperative analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', borderRadius: 'var(--radius-md)' }}>
        <p>Error: {error}</p>
        <button onClick={fetchStats} className="btn btn-primary btn-sm" style={{ marginTop: '10px' }}>Try Again</button>
      </div>
    );
  }

  const { summary, recentOrders, salesChart } = stats || {
    summary: { totalSales: 0, availableProducts: 0, pendingDeliveries: 0, totalCustomers: 0 },
    recentOrders: [],
    salesChart: []
  };

  // Find max sales amount in chart for scaling the bar chart
  const maxAmount = salesChart.length > 0 ? Math.max(...salesChart.map(s => s.amount), 1) : 1;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Twihaze mu biribwa cooperative, Cyinzuzi, Rulindo
          </p>
        </div>
        <button onClick={fetchStats} className="btn btn-secondary btn-sm" style={{ display: 'flex', gap: '6px' }}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="dashboard-grid">
        <div className="card stat-card">
          <div className="stat-icon success">
            <DollarSign size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{summary.totalSales.toLocaleString()} RWF</span>
            <span className="stat-label">Total Sales</span>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon primary">
            <Package size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{summary.availableProducts}</span>
            <span className="stat-label">Available Products</span>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon warning">
            <Truck size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{summary.pendingDeliveries}</span>
            <span className="stat-label">Pending Deliveries</span>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon danger">
            <Users size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{summary.totalCustomers}</span>
            <span className="stat-label">Total Customers</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '28px', marginTop: '32px' }}>
        {/* Sales Chart Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Sales Trend (Last 7 Days)</h3>
          
          {salesChart.length === 0 ? (
            <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', minHeight: '220px' }}>
              No completed sales records to display chart
            </div>
          ) : (
            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '220px' }}>
              <div style={{ display: 'flex', height: '180px', alignItems: 'flex-end', gap: '16px', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
                {salesChart.map((item, idx) => {
                  const percent = (item.amount / maxAmount) * 100;
                  return (
                    <div key={idx} style={{ flex: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div style={{ fontSize: '10px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                        {item.amount > 1000 ? `${(item.amount / 1000).toFixed(1)}k` : item.amount}
                      </div>
                      <div style={{
                        width: '100%',
                        height: `${Math.max(percent, 8)}%`,
                        background: 'linear-gradient(180deg, var(--primary) 0%, #818cf8 100%)',
                        borderRadius: '4px 4px 0 0',
                        transition: 'height 0.5s ease',
                      }} title={`${item.amount} RWF`} />
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: '16px', paddingTop: '8px' }}>
                {salesChart.map((item, idx) => (
                  <div key={idx} style={{ flex: '1', textAlign: 'center', fontSize: '11px', color: 'var(--text-light)', fontWeight: '500' }}>
                    {item.date.substring(5)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Orders Card */}
        <div className="card">
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Recent Orders</h3>
          
          {recentOrders.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '40px 0' }}>No orders placed yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {recentOrders.map((order) => (
                <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <p style={{ fontWeight: '600', fontSize: '14px' }}>{order.first_name} {order.last_name}</p>
                    <p style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                      {new Date(order.order_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>
                      {parseFloat(order.total_amount).toLocaleString()} RWF
                    </p>
                    <span className={`badge ${
                      order.status === 'completed' ? 'badge-success' :
                      order.status === 'processing' ? 'badge-info' :
                      order.status === 'cancelled' ? 'badge-danger' : 'badge-warning'
                    }`} style={{ fontSize: '10px', padding: '2px 6px', marginTop: '4px' }}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
