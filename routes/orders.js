const express = require('express');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// ─── IMPORTANT: Specific named routes MUST come before /:id ───────────────────

// @route GET /api/orders/my - Current user's orders
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('restaurant', 'name image')
      .sort('-createdAt');
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders/vendor/all - Vendor sees their restaurant orders
router.get('/vendor/all', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    const restaurants = await Restaurant.find({ vendor: req.user._id }).select('_id');
    const restaurantIds = restaurants.map(r => r._id);
    const orders = await Order.find({ restaurant: { $in: restaurantIds } })
      .populate('user', 'name email phone')
      .populate('restaurant', 'name')
      .sort('-createdAt');
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders/admin/all - Admin sees all orders
router.get('/admin/all', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { orderStatus: status } : {};
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'name email')
      .populate('restaurant', 'name')
      .sort('-createdAt')
      .skip(skip)
      .limit(parseInt(limit));
    res.json({ success: true, count: orders.length, total, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Dynamic :id routes AFTER named routes ────────────────────────────────────

// @route POST /api/orders - Customer places an order
router.post('/', protect, async (req, res) => {
  try {
    const { restaurant, items, deliveryAddress, paymentMethod, specialInstructions, grandTotal } = req.body;

    // Use grandTotal from frontend (includes delivery + GST) if provided,
    // else fall back to items-only total (COD, etc.)
    const itemsTotal  = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee = 40;
    const tax         = Math.round(itemsTotal * 0.05);
    const totalAmount = grandTotal || (itemsTotal + deliveryFee + tax);

    const order = await Order.create({
      user: req.user._id,
      restaurant,
      items,
      totalAmount,
      deliveryAddress,
      paymentMethod,
      specialInstructions,
      statusHistory: [{ status: 'placed', note: 'Order received' }],
    });
    const populatedOrder = await Order.findById(order._id)
      .populate('restaurant', 'name image')
      .populate('user', 'name email');
    res.status(201).json({ success: true, order: populatedOrder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/orders/:id - Single order
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('restaurant', 'name image address phone')
      .populate('user', 'name email phone')
      .populate('items.menuItem', 'name image');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (
      order.user._id.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin' &&
      req.user.role !== 'vendor'
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/orders/:id/status - Vendor/Admin update order status
router.put('/:id/status', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    const { orderStatus, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    order.orderStatus = orderStatus;
    order.statusHistory.push({ status: orderStatus, note: note || '' });
    if (orderStatus === 'paid') order.paymentStatus = 'paid';
    await order.save();
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/orders/:id/cancel - Customer cancels order
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (!['placed', 'confirmed'].includes(order.orderStatus)) {
      return res.status(400).json({ success: false, message: 'Order cannot be cancelled at this stage' });
    }
    order.orderStatus = 'cancelled';
    order.statusHistory.push({ status: 'cancelled', note: 'Cancelled by customer' });
    await order.save();
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
