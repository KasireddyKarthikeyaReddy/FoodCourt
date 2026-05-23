import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiPackage, FiCheckCircle, FiTruck, FiHome, FiClock } from 'react-icons/fi';
import API from '../api/axios';
import './OrderTracking.css';

const STATUS_STEPS = [
  { key: 'placed', label: 'Order Placed', icon: '📋', desc: 'Your order has been received' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅', desc: 'Restaurant confirmed your order' },
  { key: 'preparing', label: 'Preparing', icon: '👨‍🍳', desc: 'Your food is being prepared' },
  { key: 'out_for_delivery', label: 'On the Way', icon: '🛵', desc: 'Your order is out for delivery' },
  { key: 'delivered', label: 'Delivered', icon: '🎉', desc: 'Enjoy your meal!' },
];

const OrderTracking = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await API.get(`/orders/${id}`);
        setOrder(data.order);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchOrder();
    // Poll every 30 seconds for live updates
    const interval = setInterval(fetchOrder, 30000);
    return () => clearInterval(interval);
  }, [id]);

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!order) return <div className="empty-state" style={{ minHeight: '80vh' }}><h3>Order not found</h3><Link to="/orders" className="btn btn-primary">My Orders</Link></div>;

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.key === order.orderStatus);
  const isCancelled = order.orderStatus === 'cancelled';
  const currentStep = STATUS_STEPS[currentStepIndex] || STATUS_STEPS[0];

  return (
    <div className="ot-page">
      <div className="container ot-container">
        {/* Header */}
        <div className="ot-header">
          <div>
            <h1>Track Order</h1>
            <p className="ot-id">Order ID: <span>#{id.slice(-8).toUpperCase()}</span></p>
          </div>
          <div className="ot-placed">
            <FiClock size={14} />
            <span>{new Date(order.createdAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="ot-layout">
          <div className="ot-main">
            {/* Status Card */}
            <div className={`ot-status-card ${isCancelled ? 'cancelled' : ''}`}>
              {isCancelled ? (
                <div className="cancelled-state">
                  <span className="cancelled-icon">❌</span>
                  <h2>Order Cancelled</h2>
                  <p>Your order was cancelled. Any payment will be refunded.</p>
                </div>
              ) : (
                <>
                  <div className="current-status">
                    <span className="current-icon">{currentStep.icon}</span>
                    <div>
                      <h2>{currentStep.label}</h2>
                      <p>{currentStep.desc}</p>
                    </div>
                  </div>
                  {/* Progress Bar */}
                  <div className="ot-progress">
                    <div className="progress-bar-bg">
                      <div className="progress-bar-fill" style={{ width: `${((currentStepIndex + 1) / STATUS_STEPS.length) * 100}%` }} />
                    </div>
                    <div className="status-track">
                      {STATUS_STEPS.map((step, idx) => (
                        <div key={step.key} className={`status-step ${idx <= currentStepIndex ? 'done' : ''} ${idx === currentStepIndex ? 'active' : ''}`}>
                          <div className="step-icon">{step.icon}</div>
                          <div className="step-label">{step.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Order Items */}
            <div className="ot-items-card">
              <h3>Items Ordered</h3>
              <div className="ot-items">
                {order.items.map((item, i) => (
                  <div key={i} className="ot-item">
                    {item.image && <img src={item.image} alt={item.name} className="ot-item-img" />}
                    <div className="ot-item-info">
                      <p className="ot-item-name">{item.name}</p>
                      <p className="ot-item-qty">×{item.quantity}</p>
                    </div>
                    <span className="price">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="ot-total">
                <span>Total Paid</span>
                <span className="price" style={{ fontSize: '1.2rem' }}>₹{order.totalAmount}</span>
              </div>
            </div>

            {/* Status History */}
            <div className="ot-history-card">
              <h3>Status History</h3>
              <div className="ot-history">
                {order.statusHistory?.slice().reverse().map((h, i) => (
                  <div key={i} className="ot-history-item">
                    <div className="ot-history-dot" />
                    <div>
                      <p className="ot-history-status">{h.status.replace(/_/g, ' ')}</p>
                      {h.note && <p className="ot-history-note">{h.note}</p>}
                      <p className="ot-history-time">{new Date(h.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="ot-sidebar">
            <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h4 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}><FiHome /> Delivery Address</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6 }}>
                  {order.deliveryAddress?.street}, {order.deliveryAddress?.city} - {order.deliveryAddress?.pincode}
                </p>
              </div>
              <div>
                <h4 style={{ marginBottom: 12 }}>Payment</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{order.paymentMethod}</span>
                  <span className={`badge ${order.paymentStatus === 'paid' ? 'badge-success' : 'badge-warning'}`}>{order.paymentStatus}</span>
                </div>
              </div>
              <div>
                <h4 style={{ marginBottom: 12 }}>Restaurant</h4>
                <Link to={`/restaurants/${order.restaurant?._id}`} style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>
                  {order.restaurant?.name}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
