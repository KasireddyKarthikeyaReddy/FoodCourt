import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  FiShoppingCart, FiUser, FiMenu, FiX,
  FiLogOut, FiSettings, FiPackage, FiHome, FiList, FiGrid
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target))
        setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleLogout = () => { logout(); navigate('/'); };

  const navLinks = [
    { to: '/', label: 'Home', icon: <FiHome size={16} /> },
    { to: '/restaurants', label: 'Restaurants', icon: <FiList size={16} /> },
  ];
  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : 'navbar--top'}`}>
      <div className="navbar__inner">

        {/* ── LEFT: Logo ── */}
        <Link to="/" className="navbar__logo" aria-label="FoodCourt home">
          <span className="navbar__logo-icon">🍽️</span>
          <span className="navbar__logo-text">
            Food<span className="navbar__logo-accent">Court</span>
          </span>
        </Link>

        {/* ── CENTER: Nav Links ── */}
        <nav className="navbar__links" aria-label="Main navigation">
          {navLinks.map(l => (
            <Link
              key={l.to}
              to={l.to}
              className={`navbar__link ${isActive(l.to) ? 'navbar__link--active' : ''}`}
            >
              {l.label}
            </Link>
          ))}
          {user?.role === 'vendor' && (
            <Link
              to="/vendor"
              className={`navbar__link ${isActive('/vendor') ? 'navbar__link--active' : ''}`}
            >
              Dashboard
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`navbar__link ${isActive('/admin') ? 'navbar__link--active' : ''}`}
            >
              Admin
            </Link>
          )}
        </nav>

        {/* ── RIGHT: Actions ── */}
        <div className="navbar__actions">
          {/* Cart */}
          <Link to="/cart" className="navbar__icon-btn" aria-label={`Cart (${cartCount} items)`}>
            <FiShoppingCart size={19} />
            {cartCount > 0 && (
              <span className="navbar__badge">{cartCount > 9 ? '9+' : cartCount}</span>
            )}
          </Link>

          {/* Auth section */}
          {isAuthenticated ? (
            <div className="navbar__user" ref={userMenuRef}>
              <button
                className="navbar__avatar-btn"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-label="User menu"
                aria-expanded={userMenuOpen}
              >
                {user?.avatar
                  ? <img src={user.avatar} alt={user.name} className="navbar__avatar-img" />
                  : <span className="navbar__avatar-initials">{user?.name?.[0]?.toUpperCase()}</span>
                }
              </button>

              {userMenuOpen && (
                <div className="navbar__dropdown animate-scale-in" role="menu">
                  <div className="navbar__dropdown-header">
                    <p className="navbar__dropdown-name">{user?.name}</p>
                    <p className="navbar__dropdown-role">{user?.role}</p>
                  </div>
                  <div className="navbar__dropdown-body">
                    <Link to="/profile" className="navbar__dropdown-item" role="menuitem">
                      <FiUser size={14} /> Profile
                    </Link>
                    <Link to="/orders" className="navbar__dropdown-item" role="menuitem">
                      <FiPackage size={14} /> My Orders
                    </Link>
                    {user?.role === 'vendor' && (
                      <Link to="/vendor" className="navbar__dropdown-item" role="menuitem">
                        <FiGrid size={14} /> Vendor Dashboard
                      </Link>
                    )}
                    {user?.role === 'admin' && (
                      <Link to="/admin" className="navbar__dropdown-item" role="menuitem">
                        <FiSettings size={14} /> Admin Panel
                      </Link>
                    )}
                    <div className="navbar__dropdown-divider" />
                    <button
                      className="navbar__dropdown-item navbar__dropdown-item--danger"
                      onClick={handleLogout}
                      role="menuitem"
                    >
                      <FiLogOut size={14} /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="navbar__auth-btns">
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}

          {/* Hamburger */}
          <button
            className="navbar__hamburger"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>
      </div>

      {/* ── Mobile Menu ── */}
      <div className={`navbar__mobile ${mobileOpen ? 'navbar__mobile--open' : ''}`} aria-hidden={!mobileOpen}>
        <div className="navbar__mobile-inner">
          <div className="navbar__mobile-links">
            {navLinks.map(l => (
              <Link
                key={l.to}
                to={l.to}
                className={`navbar__mobile-link ${isActive(l.to) ? 'navbar__mobile-link--active' : ''}`}
              >
                {l.icon} {l.label}
              </Link>
            ))}
            <Link to="/cart" className="navbar__mobile-link">
              <FiShoppingCart size={16} /> Cart
              {cartCount > 0 && <span className="navbar__badge navbar__badge--inline">{cartCount}</span>}
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/orders" className="navbar__mobile-link"><FiPackage size={16} /> My Orders</Link>
                <Link to="/profile" className="navbar__mobile-link"><FiUser size={16} /> Profile</Link>
                {user?.role === 'vendor' && (
                  <Link to="/vendor" className="navbar__mobile-link"><FiGrid size={16} /> Dashboard</Link>
                )}
                {user?.role === 'admin' && (
                  <Link to="/admin" className="navbar__mobile-link"><FiSettings size={16} /> Admin</Link>
                )}
              </>
            ) : null}
          </div>

          <div className="navbar__mobile-footer">
            {isAuthenticated ? (
              <>
                <div className="navbar__mobile-user">
                  <div className="navbar__mobile-avatar">
                    {user?.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="navbar__mobile-user-name">{user?.name}</p>
                    <p className="navbar__mobile-user-role">{user?.role}</p>
                  </div>
                </div>
                <button className="navbar__mobile-logout" onClick={handleLogout}>
                  <FiLogOut size={16} /> Logout
                </button>
              </>
            ) : (
              <div className="navbar__mobile-auth">
                <Link to="/login" className="btn btn-secondary" style={{ justifyContent: 'center' }}>Login</Link>
                <Link to="/register" className="btn btn-primary" style={{ justifyContent: 'center' }}>Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
