import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiCreditCard, FiTruck } from 'react-icons/fi';
import API from '../api/axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Checkout.css';

// ── Payment method list ────────────────────────────────────────────────────────
const PAYMENT_METHODS = [
  { id: 'COD',        label: 'Cash on Delivery',   icon: '💵', desc: 'Pay when your order arrives',   online: false },
  { id: 'UPI',        label: 'UPI Payment',         icon: '📱', desc: 'GPay, PhonePe, Paytm, BHIM',   online: true  },
  { id: 'Card',       label: 'Credit / Debit Card', icon: '💳', desc: 'Visa, Mastercard, RuPay',       online: true  },
  { id: 'NetBanking', label: 'Net Banking',          icon: '🏦', desc: 'All major banks supported',     online: true  },
  { id: 'Wallet',     label: 'Mobile Wallet',        icon: '👛', desc: 'Paytm, Mobikwik, Freecharge',   online: true  },
  { id: 'EMI',        label: 'EMI / Pay Later',      icon: '📅', desc: 'No-cost EMI on select cards',   online: true  },
];

// Map payment IDs → Razorpay's method keys
const RAZORPAY_METHOD_MAP = {
  UPI: 'upi', Card: 'card', NetBanking: 'netbanking', Wallet: 'wallet', EMI: 'emi',
};

// ── Load Razorpay checkout.js only once ──────────────────────────────────────
const loadRazorpayScript = () =>
  new Promise(resolve => {
    if (window.Razorpay) return resolve(true);            // already loaded
    if (document.getElementById('razorpay-script')) {     // tag exists, wait
      document.getElementById('razorpay-script').addEventListener('load', () => resolve(true));
      return;
    }
    const script   = document.createElement('script');
    script.id      = 'razorpay-script';
    script.src     = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload  = () => resolve(true);
    script.onerror = () => { console.error('[Checkout] Razorpay script failed to load'); resolve(false); };
    document.body.appendChild(script);
  });

// ── Component ─────────────────────────────────────────────────────────────────
const Checkout = () => {
  const { cart, restaurantId, cartTotal, clearCart } = useCart();
  const { user }  = useAuth();
  const navigate  = useNavigate();

  const [step, setStep]                   = useState(1);
  const [submitting, setSubmitting]       = useState(false);
  const [orderId, setOrderId]             = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null); // 'success' | 'failed'
  const [address, setAddress]             = useState({ street: '', city: '', pincode: '' });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Pricing (matches backend calculation)
  const deliveryFee = 40;
  const tax         = Math.round(cartTotal * 0.05);
  const grandTotal  = cartTotal + deliveryFee + tax;

  // Pre-load Razorpay SDK when component mounts
  useEffect(() => { loadRazorpayScript(); }, []);

  // ── Step 1 validation ──────────────────────────────────────────────────────
  const handleContinueToPayment = () => {
    if (!address.street.trim() || !address.city.trim() || !address.pincode.trim()) {
      toast.error('Please fill in your complete delivery address');
      return;
    }
    if (!/^\d{6}$/.test(address.pincode)) {
      toast.error('Please enter a valid 6-digit PIN code');
      return;
    }
    setStep(2);
  };

  // ── Build order payload ────────────────────────────────────────────────────
  const buildOrderPayload = () => ({
    restaurant:          restaurantId,
    items:               cart.map(i => ({
      menuItem: i._id, name: i.name, price: i.price, quantity: i.quantity, image: i.image || '',
    })),
    deliveryAddress:     address,
    paymentMethod,
    specialInstructions,
    grandTotal,           // ← send full amount (items + delivery + tax) to backend
  });

  // ── COD flow ──────────────────────────────────────────────────────────────
  const handleCODOrder = async () => {
    setSubmitting(true);
    try {
      console.log('[Checkout] Placing COD order, grandTotal:', grandTotal);
      const { data } = await API.post('/orders', buildOrderPayload());
      console.log('[Checkout] COD order created:', data.order._id);
      setOrderId(data.order._id);
      setPaymentStatus('success');
      clearCart();
      setStep(3);
      toast.success('Order placed! 🎉 Pay on delivery.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to place order';
      console.error('[Checkout] COD order error:', msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Online payment flow (Razorpay) ────────────────────────────────────────
  const handleOnlinePayment = async () => {
    setSubmitting(true);

    // Step A: load Razorpay SDK
    console.log('[Checkout] Loading Razorpay SDK...');
    const sdkReady = await loadRazorpayScript();
    if (!sdkReady) {
      toast.error('Could not load payment gateway. Check your internet connection.');
      setSubmitting(false);
      return;
    }
    console.log('[Checkout] Razorpay SDK ready:', !!window.Razorpay);

    let internalOrderId = null;
    try {
      // Step B: create internal order in our DB
      console.log('[Checkout] Creating internal order, grandTotal:', grandTotal);
      const { data: orderData } = await API.post('/orders', buildOrderPayload());
      internalOrderId = orderData.order._id;
      console.log('[Checkout] Internal order created:', internalOrderId, '| totalAmount stored:', orderData.order.totalAmount);

      // Step C: create Razorpay order via our backend
      console.log('[Checkout] Requesting Razorpay order for internal order:', internalOrderId);
      const { data: payData } = await API.post('/payment/create-order', { orderId: internalOrderId });
      console.log('[Checkout] Razorpay order response:', {
        razorpayOrderId: payData.razorpayOrderId,
        amount:          payData.amount,        // paise
        amountInRupees:  payData.amount / 100,
        keyId:           payData.keyId,
        currency:        payData.currency,
      });

      // Step D: open Razorpay checkout modal
      const options = {
        key:         payData.keyId,
        amount:      payData.amount,                // paise
        currency:    payData.currency || 'INR',
        name:        'FoodCourt',
        description: `Order #${String(internalOrderId).slice(-6).toUpperCase()}`,
        order_id:    payData.razorpayOrderId,
        prefill: {
          name:    user?.name  || '',
          email:   user?.email || '',
          contact: user?.phone || '',
        },
        // Pre-select the chosen payment method tab
        ...(RAZORPAY_METHOD_MAP[paymentMethod] && {
          method: { [RAZORPAY_METHOD_MAP[paymentMethod]]: true },
        }),
        theme: { color: '#ff6b35' },
        modal: {
          ondismiss: () => {
            console.log('[Checkout] Razorpay modal dismissed by user');
            toast('Payment cancelled. Your order is saved — you can retry.', { icon: 'ℹ️' });
            setSubmitting(false);
          },
        },

        // ── Step E: payment success handler ──────────────────────────────────
        handler: async (response) => {
          console.log('[Checkout] Payment success response:', response);
          try {
            const { data: verifyData } = await API.post('/payment/verify', {
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              orderId:             internalOrderId,
            });
            console.log('[Checkout] Verification result:', verifyData);
            setOrderId(internalOrderId);
            setPaymentStatus('success');
            clearCart();
            setStep(3);
            toast.success('Payment successful! Order confirmed 🎉');
          } catch (verifyErr) {
            console.error('[Checkout] Verification failed:', verifyErr.response?.data);
            setOrderId(internalOrderId);
            setPaymentStatus('failed');
            setStep(3);
            toast.error('Payment received but verification failed. Contact support with your order ID.');
          }
          setSubmitting(false);
        },
      };

      const rzp = new window.Razorpay(options);

      // ── Step E-alt: payment failure inside modal ───────────────────────────
      rzp.on('payment.failed', async (response) => {
        console.error('[Checkout] Razorpay payment.failed event:', response.error);
        const errMsg = response.error?.description || response.error?.reason || 'Payment declined';
        setOrderId(internalOrderId);
        setPaymentStatus('failed');
        setStep(3);
        setSubmitting(false);
        toast.error(`Payment failed: ${errMsg}`);
      });

      rzp.open();
    } catch (err) {
      // Surface the exact backend error message instead of generic "Failed"
      const serverMsg = err.response?.data?.message;
      const errMsg    = serverMsg || err.message || 'Failed to initiate payment';
      console.error('[Checkout] Online payment setup error:', {
        status:  err.response?.status,
        message: errMsg,
        raw:     err.response?.data,
      });
      toast.error(errMsg, { duration: 6000 });
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = () => {
    if (!cart.length) { toast.error('Your cart is empty'); return; }
    if (paymentMethod === 'COD') handleCODOrder();
    else handleOnlinePayment();
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="checkout-page">
      <div className="container checkout-container">
        <h1 className="checkout-title">Checkout</h1>

        {/* Progress steps */}
        <div className="checkout-steps">
          {['Delivery', 'Payment', 'Confirm'].map((label, i) => {
            const s = i + 1;
            return (
              <div key={s} className={`checkout-step ${step >= s ? 'done' : ''} ${step === s ? 'active' : ''}`}>
                <div className="cs-num">{step > s ? '✓' : s}</div>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">

            {/* ── Step 1: Address ── */}
            {step === 1 && (
              <div className="checkout-card animate-slide-up">
                <h2><FiMapPin /> Delivery Address</h2>
                <div className="checkout-form">
                  <div className="form-group">
                    <label className="form-label">Street Address *</label>
                    <input id="co-street" type="text" className="form-input"
                      placeholder="House/Flat No., Street, Area"
                      value={address.street}
                      onChange={e => setAddress(p => ({ ...p, street: e.target.value }))} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input id="co-city" type="text" className="form-input"
                        placeholder="Your city"
                        value={address.city}
                        onChange={e => setAddress(p => ({ ...p, city: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">PIN Code *</label>
                      <input id="co-pin" type="text" className="form-input"
                        placeholder="6-digit PIN" maxLength={6}
                        value={address.pincode}
                        onChange={e => setAddress(p => ({ ...p, pincode: e.target.value.replace(/\D/g, '') }))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Special Instructions (Optional)</label>
                    <textarea className="form-input" rows={3}
                      placeholder="E.g: Leave at door, extra napkins..."
                      value={specialInstructions}
                      onChange={e => setSpecialInstructions(e.target.value)} />
                  </div>
                  <button className="btn btn-primary" onClick={handleContinueToPayment}>
                    Continue to Payment →
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 2: Payment ── */}
            {step === 2 && (
              <div className="checkout-card animate-slide-up">
                <h2><FiCreditCard /> Payment Method</h2>
                <div className="payment-methods">
                  {PAYMENT_METHODS.map(pm => (
                    <label key={pm.id} className={`payment-option ${paymentMethod === pm.id ? 'active' : ''}`}>
                      <input type="radio" name="payment" value={pm.id}
                        checked={paymentMethod === pm.id}
                        onChange={() => setPaymentMethod(pm.id)} />
                      <span className="pm-icon">{pm.icon}</span>
                      <div className="pm-info">
                        <p className="pm-label">{pm.label}</p>
                        <p className="pm-desc">{pm.desc}</p>
                      </div>
                      <div className="pm-right">
                        {pm.online && <span className="pm-badge">Razorpay</span>}
                        {paymentMethod === pm.id && <span className="pm-check">✓</span>}
                      </div>
                    </label>
                  ))}
                </div>

                {/* Sandbox test card notice */}
                <div className="sandbox-notice">
                  🧪 <strong>Sandbox Mode</strong> — Use Razorpay test card:{' '}
                  <code>4111 1111 1111 1111</code> | Expiry: any future date | CVV: any 3 digits
                </div>

                <div className="checkout-nav">
                  <button className="btn btn-secondary" onClick={() => setStep(1)}>← Back</button>
                  <button
                    id="btn-place-order"
                    className="btn btn-primary"
                    onClick={handlePlaceOrder}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <><span className="btn-spinner" /> Processing…</>
                    ) : paymentMethod === 'COD' ? (
                      '🎉 Place Order'
                    ) : (
                      `💳 Pay ₹${grandTotal}`
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 3: Result ── */}
            {step === 3 && (
              <div className={`checkout-card animate-scale-in ${paymentStatus === 'failed' ? 'order-failed' : 'order-success'}`}>
                {paymentStatus === 'success' ? (
                  <>
                    <div className="success-icon">🎉</div>
                    <h2>Order Placed Successfully!</h2>
                    <p>Your order has been received and will be prepared shortly.</p>
                    <div className="success-btns">
                      <button className="btn btn-primary" onClick={() => navigate(`/orders/${orderId}`)}>
                        <FiTruck /> Track Order
                      </button>
                      <button className="btn btn-secondary" onClick={() => navigate('/restaurants')}>
                        Order More
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="success-icon">❌</div>
                    <h2>Payment Failed</h2>
                    <p>Your order is saved. You can retry payment or choose a different method.</p>
                    {orderId && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>Order ID: {orderId}</p>}
                    <div className="success-btns">
                      <button className="btn btn-primary" onClick={() => { setStep(2); setPaymentStatus(null); }}>
                        Retry Payment
                      </button>
                      <button className="btn btn-secondary" onClick={() => navigate(`/orders/${orderId}`)}>
                        View Order
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Order Summary Sidebar ── */}
          {step < 3 && (
            <div className="checkout-summary">
              <div className="card" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                  Order Summary
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                  {cart.map(item => (
                    <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      <span>{item.name} × {item.quantity}</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    <span>Subtotal</span><span>₹{cartTotal}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    <span>Delivery</span><span>₹{deliveryFee}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    <span>GST (5%)</span><span>₹{tax}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    <span>Total</span>
                    <span className="price" style={{ fontSize: '1.15rem' }}>₹{grandTotal}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkout;
