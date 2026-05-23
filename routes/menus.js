const express = require('express');
const MenuItem = require('../models/MenuItem');
const Restaurant = require('../models/Restaurant');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route GET /api/menus/:restaurantId
router.get('/:restaurantId', async (req, res) => {
  try {
    const { category } = req.query;
    const query = { restaurant: req.params.restaurantId, isAvailable: true };
    if (category) query.category = category;
    const items = await MenuItem.find(query).sort({ isPopular: -1, category: 1 });
    const categories = [...new Set(items.map(i => i.category))];
    res.json({ success: true, count: items.length, categories, items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/menus
router.post('/', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.body.restaurant);
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });
    if (restaurant.vendor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const item = await MenuItem.create(req.body);
    res.status(201).json({ success: true, item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/menus/:id
router.put('/:id', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    let item = await MenuItem.findById(req.params.id).populate({ path: 'restaurant', select: 'vendor' });
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
    if (item.restaurant.vendor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    item = await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/menus/:id
router.delete('/:id', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id).populate({ path: 'restaurant', select: 'vendor' });
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found' });
    if (item.restaurant.vendor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await MenuItem.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Menu item deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
