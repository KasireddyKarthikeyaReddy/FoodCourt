import { Link } from 'react-router-dom';
import { FiTrash2, FiPlus, FiMinus, FiShoppingCart, FiArrowRight, FiArrowLeft } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import './Cart.css';

const Cart = () => {
  const { cart, restaurantName, restaurantId, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();

  if (cart.length === 0) return (
    <div className="cart-page">
      <div className="container">
        <div className="empty-state" style={{ minHeight: '70vh' }}>
          <div className="empty-state-icon"><FiShoppingCart /></div>
          <h3>Your cart is empty</h3>
          <p>Add some delicious items from our restaurants</p>
          <Link to="/restaurants" className="btn btn-primary">Browse Restaurants <FiArrowRight /></Link>
        </div>
      </div>
    </div>
  );

  const deliveryFee = 40;
  const tax = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + deliveryFee + tax;

  return (
    <div className="cart-page">
      <div className="container cart-container">
        {/* Cart Header */}
        <div className="cart-page-header">
          <h1>Your Cart</h1>
          <p>From <span className="cart-restaurant-name">{restaurantName}</span></p>
        </div>

        <div className="cart-layout">
          {/* Cart Items */}
          <div className="cart-items-section">
            <div className="cart-items-header">
              <span>{cart.length} item{cart.length > 1 ? 's' : ''}</span>
              <button className="btn btn-ghost btn-sm" onClick={clearCart}>
                <FiTrash2 /> Clear Cart
              </button>
            </div>
            <div className="cart-items-list">
              {cart.map(item => (
                <div key={item._id} className="cart-item">
                  <img src={item.image} alt={item.name} className="ci-img" />
                  <div className="ci-info">
                    <h3 className="ci-name">{item.name}</h3>
                    <p className="ci-price price">₹{item.price} per item</p>
                  </div>
                  <div className="ci-actions">
                    <div className="qty-selector">
                      <button className="qty-btn" onClick={() => updateQuantity(item._id, item.quantity - 1)}>
                        <FiMinus size={14} />
                      </button>
                      <span className="qty-val">{item.quantity}</span>
                      <button className="qty-btn" onClick={() => updateQuantity(item._id, item.quantity + 1)}>
                        <FiPlus size={14} />
                      </button>
                    </div>
                    <span className="ci-total price">₹{item.price * item.quantity}</span>
                    <button className="btn btn-ghost btn-icon ci-remove" onClick={() => removeFromCart(item._id)}>
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <Link to={`/restaurants/${restaurantId}`} className="btn btn-secondary">
              <FiArrowLeft /> Add More Items
            </Link>
          </div>

          {/* Order Summary */}
          <div className="cart-summary">
            <div className="cart-summary-card card">
              <h3>Order Summary</h3>
              <div className="summary-lines">
                <div className="summary-line">
                  <span>Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
                  <span>₹{cartTotal}</span>
                </div>
                <div className="summary-line">
                  <span>Delivery Fee</span>
                  <span>₹{deliveryFee}</span>
                </div>
                <div className="summary-line">
                  <span>GST (5%)</span>
                  <span>₹{tax}</span>
                </div>
                <div className="summary-line summary-total">
                  <span>Total</span>
                  <span className="price">₹{grandTotal}</span>
                </div>
              </div>
              <Link to="/checkout" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                Proceed to Checkout <FiArrowRight />
              </Link>
              <p className="summary-note">🔒 Secure checkout powered by Razorpay</p>
            </div>

            {/* Promo */}
            <div className="promo-card">
              <h4>🏷️ Have a Promo Code?</h4>
              <div className="promo-input-row">
                <input type="text" className="form-input" placeholder="Enter code" />
                <button className="btn btn-outline btn-sm">Apply</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
