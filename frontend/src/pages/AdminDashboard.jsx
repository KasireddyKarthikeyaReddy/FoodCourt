import { useState, useEffect } from 'react';
import { FiUsers, FiTrash2, FiToggleLeft, FiToggleRight } from 'react-icons/fi';
import API from '../api/axios';
import toast from 'react-hot-toast';
import './Dashboard.css';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [statsRes, usersRes, restaurantsRes, ordersRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/users'),
        API.get('/admin/restaurants'),
        API.get('/orders/admin/all'),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users);
      setRestaurants(restaurantsRes.data.restaurants);
      setOrders(ordersRes.data.orders);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleToggleUser = async (userId, isActive) => {
    try { await API.put(`/admin/users/${userId}`, { isActive: !isActive }); toast.success('Updated'); fetchAll(); }
    catch { toast.error('Failed'); }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Delete this user?')) return;
    try { await API.delete(`/admin/users/${userId}`); toast.success('Deleted'); fetchAll(); }
    catch { toast.error('Failed'); }
  };

  const handleToggleFeatured = async (restaurantId, isFeatured) => {
    try { await API.put(`/admin/restaurants/${restaurantId}/feature`, { isFeatured: !isFeatured }); toast.success('Updated'); fetchAll(); }
    catch { toast.error('Failed'); }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dash-header">
          <h1>Admin Dashboard</h1>
          <p>Platform management & analytics</p>
        </div>

        {stats && (
          <div className="dash-stats">
            {[
              { label: 'Total Users', value: stats.totalUsers, icon: '👤', color: 'var(--accent-blue)' },
              { label: 'Restaurants', value: stats.totalRestaurants, icon: '🏪', color: 'var(--primary)' },
              { label: 'Total Orders', value: stats.totalOrders, icon: '📦', color: 'var(--accent-purple)' },
              { label: 'Revenue', value: `₹${stats.totalRevenue?.toLocaleString()}`, icon: '💰', color: 'var(--success)' },
            ].map((s, i) => (
              <div key={i} className="dash-stat-card" style={{ '--stat-color': s.color }}>
                <span className="dash-stat-icon">{s.icon}</span>
                <div><p className="dash-stat-value">{s.value}</p><p className="dash-stat-label">{s.label}</p></div>
              </div>
            ))}
          </div>
        )}

        <div className="dash-tabs">
          {['stats', 'users', 'restaurants', 'orders'].map(tab => (
            <button key={tab} className={`rd-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {activeTab === 'users' && (
          <div className="dash-section">
            <h3 className="dash-section-header">All Users ({users.length})</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{u.email}</td>
                      <td><span className={`badge ${u.role === 'admin' ? 'badge-error' : u.role === 'vendor' ? 'badge-warning' : 'badge-info'}`}>{u.role}</span></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-error'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => handleToggleUser(u._id, u.isActive)}>{u.isActive ? <FiToggleRight size={14} /> : <FiToggleLeft size={14} />}</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u._id)}><FiTrash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'restaurants' && (
          <div className="dash-section">
            <h3 className="dash-section-header">All Restaurants ({restaurants.length})</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Restaurant</th><th>Vendor</th><th>Rating</th><th>Featured</th><th>Actions</th></tr></thead>
                <tbody>
                  {restaurants.map(r => (
                    <tr key={r._id}>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><img src={r.image} alt={r.name} style={{ width: 40, height: 36, objectFit: 'cover', borderRadius: 6 }} /><strong>{r.name}</strong></div></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{r.vendor?.name}</td>
                      <td><span style={{ color: 'var(--accent-gold)' }}>⭐ {r.rating}</span></td>
                      <td><span className={`badge ${r.isFeatured ? 'badge-warning' : 'badge-info'}`}>{r.isFeatured ? '⭐ Featured' : 'Normal'}</span></td>
                      <td><button className="btn btn-secondary btn-sm" onClick={() => handleToggleFeatured(r._id, r.isFeatured)}>{r.isFeatured ? 'Unfeature' : '⭐ Feature'}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="dash-section">
            <h3 className="dash-section-header">All Orders ({orders.length})</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Order ID</th><th>Customer</th><th>Restaurant</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o._id}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>#{o._id.slice(-8).toUpperCase()}</td>
                      <td style={{ fontSize: '0.875rem' }}>{o.user?.name}</td>
                      <td style={{ fontSize: '0.875rem' }}>{o.restaurant?.name}</td>
                      <td><span className="price">₹{o.totalAmount}</span></td>
                      <td><span className={`badge ${o.paymentStatus === 'paid' ? 'badge-success' : 'badge-warning'}`}>{o.paymentStatus}</span></td>
                      <td><span className={`badge ${o.orderStatus === 'delivered' ? 'badge-success' : o.orderStatus === 'cancelled' ? 'badge-error' : 'badge-info'}`}>{o.orderStatus.replace(/_/g, ' ')}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'stats' && stats && (
          <div className="dash-section" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ marginBottom: 20 }}>Quick Overview</h3>
              {[
                { label: 'Pending Orders', value: stats.pendingOrders, color: 'var(--accent-gold)' },
                { label: 'Active Users', value: users.filter(u => u.isActive).length, color: 'var(--success)' },
                { label: 'Vendors', value: users.filter(u => u.role === 'vendor').length, color: 'var(--primary)' },
                { label: 'Featured Restaurants', value: restaurants.filter(r => r.isFeatured).length, color: 'var(--accent-purple)' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{item.label}</span>
                  <span style={{ fontWeight: 700, color: item.color, fontSize: '1.1rem' }}>{item.value}</span>
                </div>
              ))}
            </div>
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ marginBottom: 20 }}>Order Status Breakdown</h3>
              {['placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'].map(status => {
                const count = orders.filter(o => o.orderStatus === status).length;
                const pct = orders.length ? Math.round((count / orders.length) * 100) : 0;
                return (
                  <div key={status} style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.85rem' }}>
                      <span style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>{status.replace(/_/g, ' ')}</span>
                      <span style={{ fontWeight: 600 }}>{count}</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--border)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg, var(--primary), var(--accent-gold))', borderRadius: 'var(--radius-full)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
