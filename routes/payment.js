const express  = require('express');
const crypto   = require('crypto');
const Razorpay = require('razorpay');
const Order    = require('../models/Order');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ── Validate Razorpay credentials at startup ──────────────────────────────────
const RZP_KEY_ID     = process.env.RAZORPAY_KEY_ID;
const RZP_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

if (!RZP_KEY_ID || !RZP_KEY_SECRET || RZP_KEY_SECRET === 'thiswillbereplacedbyyourrealkey') {
  console.error('❌ [PAYMENT] Razorpay credentials missing or using placeholder values in .env!');
  console.error('   Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from https://dashboard.razorpay.com');
}

const razorpay = new Razorpay({
  key_id:     RZP_KEY_ID,
  key_secret: RZP_KEY_SECRET,
});

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/payment/create-order
   Creates a Razorpay order. Called AFTER the internal order is saved to DB.
   Body: { orderId }  — internal MongoDB order _id
   Returns: { razorpayOrderId, amount, currency, keyId }
───────────────────────────────────────────────────────────────────────────── */
router.post('/create-order', protect, async (req, res) => {
  try {
    const { orderId } = req.body;

    // ── Guard: missing orderId ────────────────────────────────────────────────
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required in request body' });
    }

    // ── Guard: Razorpay credentials not configured ───────────────────────────
    if (!RZP_KEY_ID || !RZP_KEY_SECRET || RZP_KEY_SECRET === 'thiswillbereplacedbyyourrealkey') {
      return res.status(503).json({
        success: false,
        message: 'Payment gateway not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env',
      });
    }

    // ── Fetch internal order ──────────────────────────────────────────────────
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied — not your order' });
    }
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Order is already paid' });
    }

    // ── Convert to paise (₹1 = 100 paise, minimum ₹1) ───────────────────────
    const amountInPaise = Math.round(order.totalAmount * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({ success: false, message: `Amount too low: ₹${order.totalAmount}. Minimum is ₹1.` });
    }

    console.log(`[PAYMENT] Creating Razorpay order: ₹${order.totalAmount} (${amountInPaise} paise) for order ${orderId}`);

    // ── Create Razorpay order ─────────────────────────────────────────────────
    const razorpayOrder = await razorpay.orders.create({
      amount:   amountInPaise,
      currency: 'INR',
      receipt:  `fc_${String(order._id).slice(-12)}`,   // max 40 chars
      notes: {
        orderId:    order._id.toString(),
        userId:     req.user._id.toString(),
        restaurant: order.restaurant.toString(),
      },
    });

    // ── Persist Razorpay order ID ─────────────────────────────────────────────
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    console.log(`[PAYMENT] Razorpay order created: ${razorpayOrder.id}`);

    return res.json({
      success:         true,
      razorpayOrderId: razorpayOrder.id,
      amount:          razorpayOrder.amount,        // paise
      currency:        razorpayOrder.currency,
      keyId:           RZP_KEY_ID,
      order: {
        _id:         order._id,
        totalAmount: order.totalAmount,
      },
    });
  } catch (error) {
    // Razorpay API error — surface the exact Razorpay description
    const rzpMsg = error.error?.description || error.message || 'Razorpay order creation failed';
    const status = error.statusCode === 401
      ? 401   // bad credentials
      : error.statusCode || 500;

    console.error('[PAYMENT] create-order error:', {
      status,
      message: rzpMsg,
      raw: error.error || error.message,
    });

    return res.status(status).json({
      success: false,
      message: status === 401
        ? 'Payment gateway authentication failed. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env'
        : `Payment gateway error: ${rzpMsg}`,
    });
  }
});

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/payment/verify
   Called from frontend after Razorpay payment succeeds.
   Verifies HMAC signature to confirm the payment is genuine.
   Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }
───────────────────────────────────────────────────────────────────────────── */
router.post('/verify', protect, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId) {
      return res.status(400).json({ success: false, message: 'Missing required payment verification fields' });
    }

    // ── HMAC SHA256 signature check ───────────────────────────────────────────
    const expectedSignature = crypto
      .createHmac('sha256', RZP_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      console.warn('[PAYMENT] verify: signature mismatch!', { expected: expectedSignature, received: razorpay_signature });
      await Order.findByIdAndUpdate(orderId, {
        paymentStatus: 'failed',
        $push: { statusHistory: { status: 'placed', note: 'Payment signature verification failed' } },
      });
      return res.status(400).json({ success: false, message: 'Payment verification failed — signature mismatch' });
    }

    // ── Mark order as confirmed & paid ────────────────────────────────────────
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        paymentStatus:     'paid',
        razorpayPaymentId: razorpay_payment_id,
        orderStatus:       'confirmed',
        $push: {
          statusHistory: {
            status: 'confirmed',
            note: `Payment confirmed. Razorpay ID: ${razorpay_payment_id}`,
          },
        },
      },
      { returnDocument: 'after' }
    ).populate('restaurant', 'name');

    console.log(`[PAYMENT] verify: Order ${orderId} marked PAID via ${razorpay_payment_id}`);

    return res.json({
      success: true,
      message: 'Payment verified successfully!',
      order: {
        _id:           order._id,
        paymentStatus: order.paymentStatus,
        orderStatus:   order.orderStatus,
        totalAmount:   order.totalAmount,
      },
    });
  } catch (error) {
    console.error('[PAYMENT] verify error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/payment/refund
   Initiates a full refund for a paid online order.
   Body: { orderId, reason }
───────────────────────────────────────────────────────────────────────────── */
router.post('/refund', protect, async (req, res) => {
  try {
    const { orderId, reason } = req.body;
    const order = await Order.findById(orderId);

    if (!order)  return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (order.paymentStatus !== 'paid') {
      return res.status(400).json({ success: false, message: 'Order is not paid — cannot refund' });
    }
    if (!order.razorpayPaymentId) {
      return res.status(400).json({ success: false, message: 'No Razorpay payment ID on record' });
    }
    if (!['placed', 'confirmed'].includes(order.orderStatus)) {
      return res.status(400).json({ success: false, message: 'Cannot refund an order already in preparation or delivered' });
    }

    const refund = await razorpay.payments.refund(order.razorpayPaymentId, {
      amount: Math.round(order.totalAmount * 100),
      speed:  'normal',
      notes:  { orderId: orderId.toString(), reason: reason || 'Customer requested' },
    });

    order.paymentStatus  = 'refunded';
    order.razorpayRefundId = refund.id;
    order.orderStatus    = 'cancelled';
    order.statusHistory.push({ status: 'cancelled', note: `Refund initiated. ID: ${refund.id}` });
    await order.save();

    console.log(`[PAYMENT] Refund ${refund.id} initiated for order ${orderId}`);

    return res.json({
      success:  true,
      message:  'Refund initiated successfully',
      refundId: refund.id,
      amount:   refund.amount / 100,
    });
  } catch (error) {
    console.error('[PAYMENT] refund error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
