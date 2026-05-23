import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiStar, FiClock, FiTruck } from 'react-icons/fi';
import API from '../api/axios';
import RestaurantCard from '../components/RestaurantCard';
import './Home.css';

const CATEGORIES = [
  { name: 'South Indian', emoji: '🥘', color: '#ff6b35' },
  { name: 'Chinese', emoji: '🥢', color: '#ef476f' },
  { name: 'Fast Food', emoji: '🍔', color: '#ffd166' },
  { name: 'Italian', emoji: '🍕', color: '#06d6a0' },
  { name: 'Mughlai', emoji: '🍖', color: '#118ab2' },
  { name: 'Healthy', emoji: '🥗', color: '#8338ec' },
];

const STATS = [
  { icon: '🏪', value: '50+', label: 'Restaurants' },
  { icon: '⭐', value: '4.8', label: 'Avg Rating' },
  { icon: '🚀', value: '30 min', label: 'Avg Delivery' },
  { icon: '😊', value: '10K+', label: 'Happy Customers' },
];

const Home = () => {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const { data } = await API.get('/restaurants?featured=true&limit=6');
        setFeatured(data.restaurants);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-gradient" />
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />
        </div>
        <div className="container hero-content">
          <div className="hero-text animate-slide-up">
            <span className="hero-tagline">🎉 Free delivery on first order!</span>
            <h1>
              Discover & Order <br />
              <span className="text-gradient">Delicious Food</span> <br />
              Near You
            </h1>
            <p>Explore hundreds of restaurants, browse curated menus, and get fresh food delivered right to your table or doorstep.</p>
            <div className="hero-actions">
              <Link to="/restaurants" className="btn btn-primary btn-lg">
                Explore Restaurants <FiArrowRight />
              </Link>
              <Link to="/register" className="btn btn-secondary btn-lg">
                Become a Vendor
              </Link>
            </div>
          </div>
          <div className="hero-visual animate-float">
            <div className="hero-img-wrap">
              <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600" alt="Delicious food spread" className="hero-img" />
              <div className="hero-float-card">
                <span className="hero-float-icon">⭐</span>
                <div>
                  <p className="hero-float-value">4.9 Rating</p>
                  <p className="hero-float-label">from 10k+ reviews</p>
                </div>
              </div>
              <div className="hero-float-card hero-float-card-2">
                <span className="hero-float-icon">🚀</span>
                <div>
                  <p className="hero-float-value">30 min</p>
                  <p className="hero-float-label">avg delivery time</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="stats-bar">
          <div className="container stats-inner">
            {STATS.map((s, i) => (
              <div key={i} className="stat-item">
                <span className="stat-icon">{s.icon}</span>
                <div>
                  <p className="stat-value">{s.value}</p>
                  <p className="stat-label">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="section categories-section">
        <div className="container">
          <div className="section-header">
            <h2>Browse by <span className="text-gradient">Cuisine</span></h2>
            <p>Choose from a wide variety of cuisines from around the world</p>
            <div className="section-divider" />
          </div>
          <div className="categories-grid">
            {CATEGORIES.map(cat => (
              <Link key={cat.name} to={`/restaurants?cuisine=${encodeURIComponent(cat.name)}`} className="category-card" style={{ '--cat-color': cat.color }}>
                <div className="cat-emoji">{cat.emoji}</div>
                <span className="cat-name">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="section featured-section">
        <div className="container">
          <div className="section-header-row">
            <div>
              <h2>Featured <span className="text-gradient">Restaurants</span></h2>
              <p>Handpicked top-rated restaurants just for you</p>
            </div>
            <Link to="/restaurants" className="btn btn-outline">View All <FiArrowRight /></Link>
          </div>
          {loading ? (
            <div className="grid grid-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 320, borderRadius: 'var(--radius-lg)' }} />
              ))}
            </div>
          ) : (
            <div className="grid grid-3">
              {featured.map(r => <RestaurantCard key={r._id} restaurant={r} />)}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="section how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>How It <span className="text-gradient">Works</span></h2>
            <p>Order your favourite food in 3 simple steps</p>
            <div className="section-divider" />
          </div>
          <div className="steps-grid">
            {[
              { step: '01', icon: '🔍', title: 'Browse Restaurants', desc: 'Explore a wide range of restaurants and cuisines near you.' },
              { step: '02', icon: '🛒', title: 'Add to Cart', desc: 'Choose your favourite dishes and add them to your cart.' },
              { step: '03', icon: '🚀', title: 'Fast Delivery', desc: 'Track your order in real-time as it speeds to your doorstep.' },
            ].map((s, i) => (
              <div key={i} className={`step-card animate-slide-up delay-${i + 1}`}>
                <div className="step-number">{s.step}</div>
                <div className="step-icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta-banner">
            <div className="cta-content">
              <span className="cta-tag">🏪 For Restaurant Owners</span>
              <h2>Grow Your Restaurant Business with Us</h2>
              <p>Join 50+ restaurants on our platform. Reach thousands of customers, manage orders online, and grow your revenue.</p>
              <Link to="/register" className="btn btn-primary btn-lg">Join as Vendor <FiArrowRight /></Link>
            </div>
            <div className="cta-image">
              <img src="https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=500" alt="Restaurant kitchen" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
