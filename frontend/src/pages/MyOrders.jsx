import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiPackage, FiChevronRight, FiClock } from 'react-icons/fi';
import API from '../api/axios';
import './MyOrders.css';

const STATUS_COLORS = {
  placed: 'badge-info',
  confirmed: 'badge-primary',
  preparing: 'badge-warning',
  out_for_delivery: 'badge-warning',
  delivered: 'badge-success',
  cancelled: 'badge-error',
};

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/orders/my').then(({ data }) => setOrders(data.orders)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div className="my-orders-page">
      <div className="container">
        <h1 className="mo-title">My Orders</h1>
        {orders.length === 0 ? (
          <div className="empty-state" style={{ minHeight: '60vh' }}>
            <div className="empty-state-icon"><FiPackage /></div>
            <h3>No orders yet</h3>
            <p>Your order history will appear here</p>
            <Link to="/restaurants" className="btn btn-primary">Start Ordering</Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map(order => (
              <Link key={order._id} to={`/orders/${order._id}`} className="order-card">
                <div className="oc-restaurant">
                  {order.restaurant?.image && <img src={order.restaurant.image} alt={order.restaurant.name} className="oc-img" />}
                  <div className="oc-info">
                    <h3>{order.restaurant?.name}</h3>
                    <p className="oc-items">{order.items.map(i => `${i.name} ×${i.quantity}`).join(', ')}</p>
                    <div className="oc-meta">
                      <FiClock size={12} />
                      <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <div className="oc-right">
                  <span className={`badge ${STATUS_COLORS[order.orderStatus] || 'badge-info'}`}>{order.orderStatus.replace(/_/g, ' ')}</span>
                  <span className="oc-total price">₹{order.totalAmount}</span>
                  <FiChevronRight className="oc-arrow" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrders;
