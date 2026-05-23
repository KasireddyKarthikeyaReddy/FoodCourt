import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiStar, FiClock, FiMapPin, FiPhone, FiPlus, FiMinus, FiShoppingCart, FiInfo } from 'react-icons/fi';
import API from '../api/axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './RestaurantDetail.css';

const StarDisplay = ({ rating }) => (
  <div className="stars">
    {[1,2,3,4,5].map(s => <span key={s} className={`star ${s <= Math.round(rating) ? '' : 'star-empty'}`}>★</span>)}
  </div>
);

const RestaurantDetail = () => {
  const { id } = useParams();
  const { addToCart, cart, restaurantId } = useCart();
  const { isAuthenticated } = useAuth();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [activeTab, setActiveTab] = useState('menu');
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await API.get(`/restaurants/${id}`);
        setRestaurant(data.restaurant);
        setMenuItems(data.menuItems);
        setReviews(data.reviews);
        const cats = [...new Set(data.menuItems.map(i => i.category))];
        if (cats.length > 0) setActiveCategory(cats[0]);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [id]);

  const categories = [...new Set(menuItems.map(i => i.category))];
  const filteredItems = activeCategory ? menuItems.filter(i => i.category === activeCategory) : menuItems;

  const getQty = (itemId) => {
    if (restaurantId !== id) return 0;
    return cart.find(c => c._id === itemId)?.quantity || 0;
  };

  const handleAddReview = async () => {
    if (!isAuthenticated) return;
    setSubmitting(true);
    try {
      const { data } = await API.post('/reviews', { restaurant: id, ...reviewForm });
      setReviews(prev => [data.review, ...prev]);
      setReviewForm({ rating: 5, comment: '' });
    } catch (err) { console.error(err); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!restaurant) return <div className="empty-state"><h3>Restaurant not found</h3></div>;

  const { name, coverImage, image, cuisine, rating: avgRating, reviewCount, deliveryTime, priceRange, address, phone, description, openingHours, isOpen, tags } = restaurant;

  return (
    <div className="rd-page">
      {/* Cover Image */}
      <div className="rd-cover">
        <img src={coverImage || image} alt={name} className="rd-cover-img" />
        <div className="rd-cover-overlay" />
        <div className="container rd-cover-content">
          <div className="rd-badges">
            {isOpen ? <span className="badge badge-success">● Open Now</span> : <span className="badge badge-error">● Closed</span>}
            {tags?.slice(0, 3).map(t => <span key={t} className="tag">{t}</span>)}
          </div>
          <h1 className="rd-name">{name}</h1>
          <div className="rd-meta">
            <span className="rd-rating"><FiStar fill="currentColor" /> {avgRating?.toFixed(1)} <span>({reviewCount} reviews)</span></span>
            <span><FiClock /> {deliveryTime}</span>
            <span><FiMapPin /> {address}</span>
            <span className="rd-price">{priceRange}</span>
          </div>
          <div className="rd-cuisine-list">
            {cuisine.map(c => <span key={c}>{c}</span>)}
          </div>
        </div>
      </div>

      <div className="container rd-body">
        <div className="rd-main">
          {/* Tabs */}
          <div className="rd-tabs">
            {['menu', 'about', 'reviews'].map(tab => (
              <button key={tab} className={`rd-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)} {tab === 'reviews' && `(${reviewCount})`}
              </button>
            ))}
          </div>

          {/* Menu Tab */}
          {activeTab === 'menu' && (
            <div className="rd-menu">
              {/* Category Nav */}
              <div className="category-nav">
                {categories.map(cat => (
                  <button key={cat} className={`category-nav-btn ${activeCategory === cat ? 'active' : ''}`} onClick={() => setActiveCategory(cat)}>
                    {cat}
                  </button>
                ))}
              </div>

              {/* Menu Items */}
              <div className="menu-items-list">
                {filteredItems.map(item => {
                  const qty = getQty(item._id);
                  return (
                    <div key={item._id} className="menu-item-card">
                      <div className="mic-content">
                        <div className="mic-top">
                          <div className={`veg-indicator ${item.isVeg ? 'veg' : 'non-veg'}`} title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} />
                          {item.isPopular && <span className="badge badge-warning">🔥 Popular</span>}
                        </div>
                        <h3 className="mic-name">{item.name}</h3>
                        <p className="mic-desc">{item.description}</p>
                        <div className="mic-footer">
                          <span className="price">₹{item.price}</span>
                          <span className="mic-time"><FiClock size={12} /> {item.prepTime}</span>
                        </div>
                      </div>
                      <div className="mic-right">
                        <img src={item.image} alt={item.name} className="mic-img" loading="lazy" />
                        {qty === 0 ? (
                          <button className="btn btn-primary btn-sm mic-add-btn" onClick={() => addToCart(item, id, name)}>
                            <FiPlus /> Add
                          </button>
                        ) : (
                          <div className="qty-selector mic-qty">
                            <button className="qty-btn" onClick={() => addToCart({ ...item, quantity: -1 }, id, name)}>−</button>
                            <span className="qty-val">{qty}</span>
                            <button className="qty-btn" onClick={() => addToCart(item, id, name)}>+</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* About Tab */}
          {activeTab === 'about' && (
            <div className="rd-about">
              <div className="about-card">
                <h3>About {name}</h3>
                <p>{description}</p>
              </div>
              <div className="about-info-grid">
                <div className="about-info-item"><FiClock /> <div><b>Opening Hours</b><p>{openingHours}</p></div></div>
                <div className="about-info-item"><FiMapPin /> <div><b>Location</b><p>{address}</p></div></div>
                <div className="about-info-item"><FiPhone /> <div><b>Phone</b><p>{phone}</p></div></div>
                <div className="about-info-item"><FiInfo /> <div><b>Price Range</b><p>{priceRange}</p></div></div>
              </div>
            </div>
          )}

          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <div className="rd-reviews">
              {isAuthenticated && (
                <div className="review-form">
                  <h3>Write a Review</h3>
                  <div className="review-stars">
                    {[1,2,3,4,5].map(s => (
                      <button key={s} className={`review-star ${s <= reviewForm.rating ? 'active' : ''}`} onClick={() => setReviewForm(p => ({ ...p, rating: s }))}>★</button>
                    ))}
                  </div>
                  <textarea className="form-input" rows={4} placeholder="Share your experience..." value={reviewForm.comment} onChange={e => setReviewForm(p => ({ ...p, comment: e.target.value }))} />
                  <button className="btn btn-primary" onClick={handleAddReview} disabled={submitting || !reviewForm.comment}>{submitting ? 'Submitting...' : 'Submit Review'}</button>
                </div>
              )}
              <div className="reviews-list">
                {reviews.length === 0 ? (
                  <div className="empty-state"><div className="empty-state-icon">💬</div><h3>No reviews yet</h3><p>Be the first to review!</p></div>
                ) : reviews.map(r => (
                  <div key={r._id} className="review-card">
                    <div className="review-header">
                      <div className="reviewer-avatar">{r.user?.name?.[0]?.toUpperCase()}</div>
                      <div>
                        <p className="reviewer-name">{r.user?.name}</p>
                        <StarDisplay rating={r.rating} />
                      </div>
                      <span className="review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="review-comment">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar - Cart summary */}
        <div className="rd-sidebar">
          <div className="cart-sidebar card">
            <h3>Your Order</h3>
            {cart.length === 0 || restaurantId !== id ? (
              <div className="cart-sidebar-empty">
                <FiShoppingCart size={32} opacity={0.3} />
                <p>Add items to get started</p>
              </div>
            ) : (
              <>
                <div className="cart-sidebar-items">
                  {cart.map(item => (
                    <div key={item._id} className="cs-item">
                      <span className="cs-name">{item.name}</span>
                      <span className="cs-qty">×{item.quantity}</span>
                      <span className="price">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
                <div className="cs-total">
                  <span>Total</span>
                  <span className="price">₹{cart.reduce((s, i) => s + i.price * i.quantity, 0)}</span>
                </div>
                <Link to="/cart" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  View Cart <FiShoppingCart />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantDetail;
