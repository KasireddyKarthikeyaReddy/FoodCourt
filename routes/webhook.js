/**
 * Webhook-only router — receives raw body (no express.json parsing)
 * Mounted BEFORE express.json() in server.js for correct HMAC verification
 */
const express = require('express');
const crypto  = require('crypto');
const Order   = require('../models/Order');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const signature  = req.headers['x-razorpay-signature'];
    const webhookBody = req.body; // raw Buffer

    if (!signature || !webhookBody) {
      return res.status(400).json({ success: false, message: 'Missing signature or body' });
    }

    // Verify HMAC signature against raw body
    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(webhookBody)
      .digest('hex');

    if (expectedSig !== signature) {
      console.warn('⚠️  Invalid webhook signature');
      return res.status(400).json({ success: false, message: 'Invalid signature' });
    }

    const event = JSON.parse(webhookBody);
    console.log('📦 Webhook event:', event.event);

    if (event.event === 'payment.captured') {
      const payment  = event.payload.payment.entity;
      const orderId  = payment.notes?.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, {
          paymentStatus:     'paid',
          razorpayPaymentId: payment.id,
          orderStatus:       'confirmed',
          $push: { statusHistory: { status: 'confirmed', note: `Webhook: payment captured. ID: ${payment.id}` } },
        });
        console.log(`✅ Webhook: Order ${orderId} marked paid`);
      }
    }

    if (event.event === 'payment.failed') {
      const payment = event.payload.payment.entity;
      const orderId = payment.notes?.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, {
          paymentStatus: 'failed',
          $push: { statusHistory: { status: 'placed', note: `Webhook: payment failed` } },
        });
      }
    }

    if (event.event === 'refund.processed') {
      const refund  = event.payload.refund.entity;
      const orderId = refund.notes?.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, {
          paymentStatus: 'refunded',
          orderStatus:   'cancelled',
          $push: { statusHistory: { status: 'cancelled', note: `Webhook: refund ₹${refund.amount / 100}` } },
        });
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ success: false });
  }
});

module.exports = router;
