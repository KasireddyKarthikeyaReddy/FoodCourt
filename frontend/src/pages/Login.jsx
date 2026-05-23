import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const Login = () => {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(form.email, form.password);
    if (result.success) {
      if (result.role === 'admin') navigate('/admin');
      else if (result.role === 'vendor') navigate('/vendor');
      else navigate('/');
    }
  };

  const fillDemo = (role) => {
    const creds = {
      customer: { email: 'customer@foodcourt.com', password: 'customer123' },
      vendor: { email: 'vendor1@foodcourt.com', password: 'vendor123' },
      admin: { email: 'admin@foodcourt.com', password: 'admin123' },
    };
    setForm(creds[role]);
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>
      <div className="auth-card animate-scale-in">
        <div className="auth-brand">🍽️</div>
        <h1>Welcome Back</h1>
        <p className="auth-sub">Sign in to continue to FoodCourt</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-icon-wrap">
              <FiMail className="input-icon" />
              <input id="login-email" type="email" className="form-input input-with-icon" placeholder="you@email.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-icon-wrap">
              <FiLock className="input-icon" />
              <input id="login-password" type={showPw ? 'text' : 'password'} className="form-input input-with-icon input-with-right" placeholder="••••••••" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
              <button type="button" className="input-right-btn" onClick={() => setShowPw(!showPw)}>{showPw ? <FiEyeOff /> : <FiEye />}</button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-demo">
          <p>Quick Demo Login:</p>
          <div className="auth-demo-btns">
            <button onClick={() => fillDemo('customer')} className="btn btn-ghost btn-sm">👤 Customer</button>
            <button onClick={() => fillDemo('vendor')} className="btn btn-ghost btn-sm">🏪 Vendor</button>
            <button onClick={() => fillDemo('admin')} className="btn btn-ghost btn-sm">⚙️ Admin</button>
          </div>
        </div>

        <p className="auth-switch">Don't have an account? <Link to="/register">Sign Up</Link></p>
      </div>
    </div>
  );
};

export default Login;
