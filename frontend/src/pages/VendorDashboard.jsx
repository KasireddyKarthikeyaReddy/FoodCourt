import { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiPackage, FiImage, FiSave, FiX } from 'react-icons/fi';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Dashboard.css';

const emptyItem = { name: '', description: '', price: '', category: '', image: '', isVeg: false, isAvailable: true, isPopular: false, prepTime: '15-20 mins' };

const VendorDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('menu');
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState(emptyItem);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: rData } = await API.get('/restaurants');
      // toString() required: vendor is a populated object { _id, name, email }, not a plain string
      const myRestaurant = rData.restaurants.find(r =>
        r.vendor?._id?.toString() === user._id?.toString() ||
        r.vendor?.toString()      === user._id?.toString()
      );
      if (myRestaurant) {
        setRestaurant(myRestaurant);
        const [menuRes, orderRes] = await Promise.all([
          API.get(`/menus/${myRestaurant._id}`),
          API.get('/orders/vendor/all'),
        ]);
        setMenuItems(menuRes.data.items);
        setOrders(orderRes.data.orders);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openAddModal = () => { setEditingItem(null); setItemForm({ ...emptyItem, restaurant: restaurant?._id }); setShowItemModal(true); };
  const openEditModal = (item) => { setEditingItem(item); setItemForm({ ...item, price: item.price.toString() }); setShowItemModal(true); };

  const handleSaveItem = async () => {
    // Form validation
    if (!itemForm.name.trim())        return toast.error('Item name is required');
    if (!itemForm.description.trim()) return toast.error('Description is required');
    if (!itemForm.price || parseFloat(itemForm.price) <= 0) return toast.error('Please enter a valid price');
    if (!itemForm.category.trim())    return toast.error('Category is required');
    if (!itemForm.image.trim())       return toast.error('Image URL is required');
    if (!restaurant?._id)             return toast.error('No restaurant linked to your account');

    try {
      const payload = {
        ...itemForm,
        price:      parseFloat(itemForm.price),
        restaurant: restaurant._id,
      };
      if (editingItem) {
        await API.put(`/menus/${editingItem._id}`, payload);
        toast.success('Menu item updated! ✅');
      } else {
        await API.post('/menus', payload);
        toast.success('Menu item added! ✅');
      }
      setShowItemModal(false);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error saving item';
      console.error('[VendorDashboard] Save item error:', msg);
      toast.error(msg);
    }
  };

  const handleDeleteItem = async (id) => {
    if (!confirm('Delete this menu item?')) return;
    try { await API.delete(`/menus/${id}`); toast.success('Item deleted'); fetchData(); }
    catch (err) { toast.error('Failed to delete'); }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      await API.put(`/orders/${orderId}/status`, { orderStatus: status, note: `Updated by vendor` });
      toast.success('Order status updated');
      fetchData();
    } catch (err) { toast.error('Failed to update'); }
  };

  const stats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter(o => ['placed', 'confirmed'].includes(o.orderStatus)).length,
    revenue: orders.filter(o => o.orderStatus === 'delivered').reduce((s, o) => s + o.totalAmount, 0),
    menuItems: menuItems.length,
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dash-header">
          <div>
            <h1>Vendor Dashboard</h1>
            <p>{restaurant?.name || 'No restaurant linked yet'}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="dash-stats">
          {[
            { label: 'Total Orders', value: stats.totalOrders, icon: '📦', color: 'var(--primary)' },
            { label: 'Pending Orders', value: stats.pendingOrders, icon: '⏳', color: 'var(--accent-gold)' },
            { label: 'Revenue', value: `₹${stats.revenue}`, icon: '💰', color: 'var(--success)' },
            { label: 'Menu Items', value: stats.menuItems, icon: '🍽️', color: 'var(--accent-blue)' },
          ].map((s, i) => (
            <div key={i} className="dash-stat-card" style={{ '--stat-color': s.color }}>
              <span className="dash-stat-icon">{s.icon}</span>
              <div>
                <p className="dash-stat-value">{s.value}</p>
                <p className="dash-stat-label">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="dash-tabs">
          <button className={`rd-tab ${activeTab === 'menu' ? 'active' : ''}`} onClick={() => setActiveTab('menu')}>Menu Items ({menuItems.length})</button>
          <button className={`rd-tab ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>Orders ({orders.length})</button>
        </div>

        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div className="dash-section">
            <div className="dash-section-header">
              <h3>Menu Items</h3>
              <button className="btn btn-primary" onClick={openAddModal}><FiPlus /> Add Item</button>
            </div>
            {menuItems.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">🍽️</div><h3>No menu items yet</h3><button className="btn btn-primary" onClick={openAddModal}>Add Your First Item</button></div>
            ) : (
              <div className="menu-items-grid">
                {menuItems.map(item => (
                  <div key={item._id} className="vendor-item-card">
                    <img src={item.image} alt={item.name} className="vi-img" />
                    <div className="vi-body">
                      <div className="vi-header">
                        <div className={`veg-indicator ${item.isVeg ? 'veg' : 'non-veg'}`} />
                        <h4 className="vi-name">{item.name}</h4>
                        {item.isPopular && <span className="badge badge-warning">🔥</span>}
                      </div>
                      <p className="vi-cat">{item.category}</p>
                      <p className="price vi-price">₹{item.price}</p>
                      <div className="vi-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(item)}><FiEdit2 /> Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteItem(item._id)}><FiTrash2 /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="dash-section">
            <h3 className="dash-section-header">Incoming Orders</h3>
            {orders.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">📦</div><h3>No orders yet</h3></div>
            ) : (
              <div className="vendor-orders">
                {orders.map(order => (
                  <div key={order._id} className="vendor-order-card">
                    <div className="vo-left">
                      <p className="vo-id">#{order._id.slice(-6).toUpperCase()}</p>
                      <p className="vo-customer">{order.user?.name} ({order.user?.phone})</p>
                      <p className="vo-items">{order.items.map(i => `${i.name}×${i.quantity}`).join(', ')}</p>
                      <p className="price" style={{ marginTop: 6 }}>₹{order.totalAmount}</p>
                    </div>
                    <div className="vo-right">
                      <span className={`badge ${order.orderStatus === 'delivered' ? 'badge-success' : order.orderStatus === 'cancelled' ? 'badge-error' : 'badge-warning'}`}>{order.orderStatus.replace(/_/g, ' ')}</span>
                      {!['delivered', 'cancelled'].includes(order.orderStatus) && (
                        <select className="form-select" style={{ width: 'auto', fontSize: '0.8rem' }} value={order.orderStatus} onChange={e => handleUpdateOrderStatus(order._id, e.target.value)}>
                          <option value="placed">Placed</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="preparing">Preparing</option>
                          <option value="out_for_delivery">Out for Delivery</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancel</option>
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add/Edit Modal */}
        {showItemModal && (
          <div className="modal-overlay" onClick={() => setShowItemModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editingItem ? 'Edit Menu Item' : 'Add Menu Item'}</h3>
                <button className="btn btn-ghost btn-icon" onClick={() => setShowItemModal(false)}><FiX /></button>
              </div>
              <div className="modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={itemForm.name} onChange={e => setItemForm(p => ({ ...p, name: e.target.value }))} placeholder="Item name" /></div>
                  <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" rows={2} value={itemForm.description} onChange={e => setItemForm(p => ({ ...p, description: e.target.value }))} placeholder="Brief description" /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group"><label className="form-label">Price (₹)</label><input className="form-input" type="number" value={itemForm.price} onChange={e => setItemForm(p => ({ ...p, price: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Category</label><input className="form-input" value={itemForm.category} onChange={e => setItemForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Starters" /></div>
                  </div>
                  <div className="form-group"><label className="form-label">Image URL</label><input className="form-input" value={itemForm.image} onChange={e => setItemForm(p => ({ ...p, image: e.target.value }))} placeholder="https://..." /></div>
                  <div style={{ display: 'flex', gap: 20 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: 'var(--text-secondary)' }}><input type="checkbox" checked={itemForm.isVeg} onChange={e => setItemForm(p => ({ ...p, isVeg: e.target.checked }))} /> Vegetarian</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: 'var(--text-secondary)' }}><input type="checkbox" checked={itemForm.isPopular} onChange={e => setItemForm(p => ({ ...p, isPopular: e.target.checked }))} /> Popular</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowItemModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSaveItem}><FiSave /> Save Item</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorDashboard;
