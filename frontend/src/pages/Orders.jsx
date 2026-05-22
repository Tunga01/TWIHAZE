import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, Eye, X, FileText, ShoppingBag, CheckCircle, RefreshCw } from 'lucide-react';

export default function Orders({ token }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cart state
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [cart, setCart] = useState([]); // [{product_id, name, price, quantity, max_stock}]

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [invoiceData, setInvoiceData] = useState(null); // {order, items, delivery}

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Orders
      const resOrders = await fetch('http://localhost:5000/api/orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const dataOrders = await resOrders.json();
      if (!resOrders.ok) throw new Error(dataOrders.message);
      setOrders(dataOrders);

      // 2. Fetch Customers
      const resCustomers = await fetch('http://localhost:5000/api/customers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const dataCustomers = await resCustomers.json();
      if (!resCustomers.ok) throw new Error(dataCustomers.message);
      setCustomers(dataCustomers);

      // 3. Fetch Products
      const resProducts = await fetch('http://localhost:5000/api/products');
      const dataProducts = await resProducts.json();
      if (!resProducts.ok) throw new Error(dataProducts.message);
      setProducts(dataProducts);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleOpenCreateWorkspace = () => {
    setSelectedCustomerId('');
    setCart([]);
    setIsCreateOpen(true);
  };

  const handleAddToCart = (product) => {
    if (product.stock_quantity <= 0) {
      alert('Product is out of stock!');
      return;
    }

    const existingIndex = cart.findIndex(item => item.product_id === product.id);
    if (existingIndex > -1) {
      const updatedCart = [...cart];
      if (updatedCart[existingIndex].quantity >= product.stock_quantity) {
        alert(`Cannot add more. Only ${product.stock_quantity} available in stock.`);
        return;
      }
      updatedCart[existingIndex].quantity += 1;
      setCart(updatedCart);
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        quantity: 1,
        max_stock: product.stock_quantity
      }]);
    }
  };

  const handleUpdateQty = (productId, newQty) => {
    const qty = parseInt(newQty, 10);
    if (isNaN(qty) || qty <= 0) return;

    const item = cart.find(i => i.product_id === productId);
    if (qty > item.max_stock) {
      alert(`Only ${item.max_stock} available in stock.`);
      return;
    }

    setCart(cart.map(i => i.product_id === productId ? { ...i, quantity: qty } : i));
  };

  const handleRemoveFromCart = (productId) => {
    setCart(cart.filter(i => i.product_id !== productId));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      alert('Please select a customer.');
      return;
    }
    if (cart.length === 0) {
      alert('Please add at least one product to the cart.');
      return;
    }

    const payload = {
      customer_id: parseInt(selectedCustomerId, 10),
      items: cart.map(i => ({ product_id: i.product_id, quantity: i.quantity }))
    };

    try {
      const response = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      alert('Order placed successfully!');
      setIsCreateOpen(false);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleOpenInvoice = async (orderId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/orders/${orderId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setInvoiceData(data);
      setIsInvoiceOpen(true);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!window.confirm('Are you sure you want to cancel and delete this order? Associated product stock will be restored.')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/orders/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Management</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Process product sales, manage pending orders, and generate invoices.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreateWorkspace}>
          <ShoppingBag size={18} /> Place Order
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
          Loading order files...
        </div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
          <p>No orders recorded in the system.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer Name</th>
                <th>Total Cost</th>
                <th>Order Status</th>
                <th>Order Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td style={{ fontWeight: '600' }}>#{order.id}</td>
                  <td>{order.first_name} {order.last_name}</td>
                  <td style={{ fontWeight: '700', color: 'var(--primary)' }}>
                    {parseFloat(order.total_amount).toLocaleString()} RWF
                  </td>
                  <td>
                    <span className={`badge ${
                      order.status === 'completed' ? 'badge-success' :
                      order.status === 'processing' ? 'badge-info' :
                      order.status === 'cancelled' ? 'badge-danger' : 'badge-warning'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {new Date(order.order_date).toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenInvoice(order.id)}
                        style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}
                      >
                        <FileText size={14} /> Invoice
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteOrder(order.id)}
                        style={{ padding: '6px' }}
                        title="Cancel Order"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Place Order Modal / Workspace */}
      {isCreateOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '960px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Place New Order</h3>
              <button className="modal-close" onClick={() => setIsCreateOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ padding: '24px' }}>
              <div className="order-workspace">
                
                {/* Left Side: Product Picker */}
                <div>
                  <h4 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>1. Select Products</h4>
                  <div className="product-selector-grid">
                    {products.map((product) => (
                      <div
                        key={product.id}
                        className={`product-select-card ${cart.some(i => i.product_id === product.id) ? 'selected' : ''}`}
                        onClick={() => handleAddToCart(product)}
                      >
                        <p style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>{product.name}</p>
                        <p style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '13px' }}>
                          {parseFloat(product.price).toLocaleString()} RWF
                        </p>
                        <p style={{ fontSize: '11px', color: 'var(--text-light)', marginTop: '4px' }}>
                          Stock: {product.stock_quantity}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Side: Customer & Checkout Cart */}
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '24px', display: 'flex', flexDirection: 'column' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>2. Order Details</h4>
                  
                  {/* Customer Select */}
                  <div className="form-group">
                    <label className="form-label">Select Customer *</label>
                    <select
                      className="form-control"
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      required
                    >
                      <option value="">-- Choose Customer --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Cart List */}
                  <div style={{ flexGrow: 1, marginTop: '12px', minHeight: '200px', display: 'flex', flexDirection: 'column' }}>
                    <h5 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      Shopping Cart ({cart.length} items)
                    </h5>
                    
                    <div style={{ overflowY: 'auto', flexGrow: 1, maxHeight: '260px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px', backgroundColor: '#f8fafc' }}>
                      {cart.length === 0 ? (
                        <p style={{ color: 'var(--text-light)', textAlign: 'center', marginTop: '40px', fontSize: '13px' }}>
                          No products selected. Click products on the left to add.
                        </p>
                      ) : (
                        cart.map((item) => (
                          <div key={item.product_id} className="cart-item">
                            <div style={{ maxWidth: '60%' }}>
                              <p style={{ fontWeight: '600', fontSize: '13px' }}>{item.name}</p>
                              <p style={{ fontSize: '11px', color: 'var(--text-light)' }}>
                                {item.price.toLocaleString()} RWF each
                              </p>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <input
                                type="number"
                                className="form-control"
                                style={{ width: '60px', padding: '4px 6px', textAlign: 'center' }}
                                value={item.quantity}
                                onChange={(e) => handleUpdateQty(item.product_id, e.target.value)}
                                min="1"
                                max={item.max_stock}
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveFromCart(item.product_id)}
                                style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div style={{ borderTop: '2px solid var(--border)', marginTop: '16px', paddingTop: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '16px', marginBottom: '16px' }}>
                        <span>Total:</span>
                        <span style={{ color: 'var(--primary)' }}>{cartTotal.toLocaleString()} RWF</span>
                      </div>
                      
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ width: '100%' }}
                        onClick={handlePlaceOrder}
                        disabled={cart.length === 0 || !selectedCustomerId}
                      >
                        <CheckCircle size={16} /> Submit Order
                      </button>
                    </div>

                  </div>
                </div>

              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Details Modal */}
      {isInvoiceOpen && invoiceData && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Order Invoice</h3>
              <button className="modal-close" onClick={() => setIsInvoiceOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" id="printable-invoice">
              <div className="invoice-container">
                <div className="invoice-header">
                  <div>
                    <h2 className="invoice-title">TWIHAZE MU BIRIBWA</h2>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Cyinzuzi Sector, Rulindo District<br />
                      Northern Province, Rwanda<br />
                      Modern Agriculture Cooperative
                    </p>
                  </div>
                  <div className="invoice-meta">
                    <h3 style={{ fontWeight: '700', color: 'var(--text-primary)' }}>INVOICE</h3>
                    <p style={{ marginTop: '4px' }}>
                      <strong>Order #:</strong> {invoiceData.order.id}<br />
                      <strong>Date:</strong> {new Date(invoiceData.order.order_date).toLocaleDateString()}<br />
                      <strong>Status:</strong> <span style={{ textTransform: 'uppercase', fontWeight: '600' }}>{invoiceData.order.status}</span>
                    </p>
                  </div>
                </div>

                <div className="invoice-details">
                  <div className="invoice-col">
                    <h4>Billed To (Customer):</h4>
                    <p style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                      {invoiceData.order.first_name} {invoiceData.order.last_name}
                    </p>
                    <p>{invoiceData.order.phone || 'No phone'}</p>
                    <p>{invoiceData.order.email || ''}</p>
                  </div>
                  <div className="invoice-col">
                    <h4>Delivery Destination:</h4>
                    <p>{invoiceData.delivery ? invoiceData.delivery.delivery_address : invoiceData.order.customer_address}</p>
                    {invoiceData.delivery && (
                      <p style={{ marginTop: '4px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                        <strong>Delivery Status:</strong> {invoiceData.delivery.status}
                      </p>
                    )}
                  </div>
                </div>

                <table className="invoice-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Item / Product</th>
                      <th style={{ textAlign: 'right' }}>Price</th>
                      <th style={{ textAlign: 'center' }}>Qty</th>
                      <th style={{ textAlign: 'right' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.items.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ borderBottom: '1px solid #f1f5f9' }}>{item.product_name}</td>
                        <td style={{ textAlign: 'right', borderBottom: '1px solid #f1f5f9' }}>
                          {parseFloat(item.unit_price).toLocaleString()} RWF
                        </td>
                        <td style={{ textAlign: 'center', borderBottom: '1px solid #f1f5f9' }}>{item.quantity}</td>
                        <td style={{ textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontWeight: '600' }}>
                          {(item.unit_price * item.quantity).toLocaleString()} RWF
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="invoice-total-row">
                  <span style={{ marginRight: '16px' }}>Total Amount Paid:</span>
                  <span style={{ color: 'var(--primary)', fontSize: '18px' }}>
                    {parseFloat(invoiceData.order.total_amount).toLocaleString()} RWF
                  </span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={handlePrint}>
                Print Invoice
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setIsInvoiceOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
