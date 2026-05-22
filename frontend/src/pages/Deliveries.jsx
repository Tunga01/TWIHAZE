import React, { useState, useEffect } from 'react';
import { Search, Edit2, Calendar, Clipboard, Truck, X, RefreshCw } from 'lucide-react';

export default function Deliveries({ token }) {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentDelivery, setCurrentDelivery] = useState(null);

  // Form states
  const [status, setStatus] = useState('pending');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');

  const fetchDeliveries = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/deliveries', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setDeliveries(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeliveries();
  }, [token]);

  const handleOpenEditModal = (delivery) => {
    setCurrentDelivery(delivery);
    setStatus(delivery.status);
    
    // Format date to YYYY-MM-DD
    let formattedDate = '';
    if (delivery.delivery_date) {
      const d = new Date(delivery.delivery_date);
      const month = '' + (d.getMonth() + 1);
      const day = '' + d.getDate();
      const year = d.getFullYear();
      formattedDate = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
    }
    
    setDeliveryDate(formattedDate);
    setNotes(delivery.notes || '');
    setIsModalOpen(true);
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:5000/api/deliveries/${currentDelivery.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status,
          delivery_date: deliveryDate || null,
          notes
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      setIsModalOpen(false);
      fetchDeliveries();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredDeliveries = deliveries.filter(delivery => {
    const term = search.toLowerCase();
    const customerName = `${delivery.first_name} ${delivery.last_name}`.toLowerCase();
    const orderId = `#${delivery.order_id}`.toLowerCase();
    const address = (delivery.delivery_address || '').toLowerCase();
    const status = (delivery.status || '').toLowerCase();
    return customerName.includes(term) || orderId.includes(term) || address.includes(term) || status.includes(term);
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Delivery Tracking</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Dispatch products, track pending cargo, and log delivery completion dates.
          </p>
        </div>
        <button onClick={fetchDeliveries} className="btn btn-secondary btn-sm" style={{ display: 'flex', gap: '6px' }}>
          <RefreshCw size={16} /> Sync Logs
        </button>
      </div>

      {/* Search Filter */}
      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <div className="search-bar-container" style={{ margin: 0 }}>
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon-inside" />
            <input
              type="text"
              placeholder="Search deliveries by customer name, order number, or address..."
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Table view */}
      {loading && deliveries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
          Loading delivery tracking logs...
        </div>
      ) : filteredDeliveries.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
          <Truck size={40} style={{ color: 'var(--text-light)', marginBottom: '12px' }} />
          <p>No delivery schedules found matching search criteria.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Recipient Customer</th>
                <th>Delivery Address</th>
                <th>Cargo Cost</th>
                <th>Delivery Status</th>
                <th>Schedule Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeliveries.map((delivery) => (
                <tr key={delivery.id}>
                  <td style={{ fontWeight: '600' }}>#{delivery.order_id}</td>
                  <td style={{ fontWeight: '500' }}>
                    {delivery.first_name} {delivery.last_name}
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {delivery.phone}
                    </div>
                  </td>
                  <td>{delivery.delivery_address || '—'}</td>
                  <td style={{ fontWeight: '700', color: 'var(--primary)' }}>
                    {parseFloat(delivery.total_amount).toLocaleString()} RWF
                  </td>
                  <td>
                    <span className={`badge ${
                      delivery.status === 'delivered' ? 'badge-success' :
                      delivery.status === 'in_transit' ? 'badge-info' :
                      delivery.status === 'failed' ? 'badge-danger' : 'badge-warning'
                    }`}>
                      {delivery.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {delivery.delivery_date ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={14} />
                        {new Date(delivery.delivery_date).toLocaleDateString()}
                      </span>
                    ) : (
                      <span style={{ fontStyle: 'italic', color: 'var(--text-light)' }}>Not scheduled</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenEditModal(delivery)}
                      style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}
                    >
                      <Edit2 size={14} /> Edit Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Delivery Modal */}
      {isModalOpen && currentDelivery && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Update Delivery Status (Order #{currentDelivery.order_id})</h3>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveStatus}>
              <div className="modal-body">
                <div style={{
                  padding: '12px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '20px',
                  fontSize: '13px'
                }}>
                  <p><strong>Customer:</strong> {currentDelivery.first_name} {currentDelivery.last_name}</p>
                  <p style={{ marginTop: '4px' }}><strong>Address:</strong> {currentDelivery.delivery_address}</p>
                </div>

                <div className="form-group">
                  <label className="form-label">Delivery Status *</label>
                  <select
                    className="form-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                  >
                    <option value="pending">Pending Dispatch</option>
                    <option value="in_transit">In Transit / Processing</option>
                    <option value="delivered">Delivered Successfully</option>
                    <option value="failed">Failed / Cancelled</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                  <small style={{ color: 'var(--text-light)', display: 'block', marginTop: '4px' }}>
                    Select the actual or scheduled date of shipment completion.
                  </small>
                </div>

                <div className="form-group">
                  <label className="form-label">Dispatch / Delivery Notes</label>
                  <textarea
                    className="form-control"
                    placeholder="Enter notes (e.g. driver name, plate number, receipt verification)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
