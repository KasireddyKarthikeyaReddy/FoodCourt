import { useState } from 'react';
import { FiUser, FiPhone, FiMapPin, FiSave } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import './Profile.css';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    await updateProfile(form);
    setSaving(false);
  };

  return (
    <div className="profile-page">
      <div className="container profile-container">
        <h1>My Profile</h1>
        <div className="profile-layout">
          {/* Avatar Card */}
          <div className="profile-avatar-card card">
            <div className="big-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <h3 className="profile-name">{user?.name}</h3>
            <p className="profile-email">{user?.email}</p>
            <span className={`badge ${user?.role === 'admin' ? 'badge-error' : user?.role === 'vendor' ? 'badge-warning' : 'badge-success'}`}>{user?.role}</span>
          </div>

          {/* Edit Form */}
          <div className="profile-form-card card">
            <h3>Edit Profile</h3>
            <form onSubmit={handleSave} className="profile-form">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div className="input-icon-wrap">
                  <FiUser className="input-icon" />
                  <input id="profile-name" type="text" className="form-input input-with-icon" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <div className="input-icon-wrap">
                  <FiPhone className="input-icon" />
                  <input id="profile-phone" type="tel" className="form-input input-with-icon" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <div className="input-icon-wrap">
                  <FiMapPin className="input-icon" />
                  <input id="profile-address" type="text" className="form-input input-with-icon" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="Your delivery address" />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <FiSave /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
