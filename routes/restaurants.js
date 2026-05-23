const express = require('express');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');
const Review = require('../models/Review');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route GET /api/restaurants
router.get('/', async (req, res) => {
  try {
    const { cuisine, rating, price, search, featured, page = 1, limit = 12 } = req.query;
    const query = {};
    if (cuisine) query.cuisine = { $in: [cuisine] };
    if (rating) query.rating = { $gte: parseFloat(rating) };
    if (price) query.priceRange = price;
    if (featured === 'true') query.isFeatured = true;
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { cuisine: { $in: [new RegExp(search, 'i')] } },
      { tags: { $in: [new RegExp(search, 'i')] } },
    ];
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Restaurant.countDocuments(query);
    const restaurants = await Restaurant.find(query).populate('vendor', 'name email').skip(skip).limit(parseInt(limit)).sort({ isFeatured: -1, rating: -1 });
    res.json({ success: true, count: restaurants.length, total, pages: Math.ceil(total / limit), restaurants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/restaurants/:id
router.get('/:id', async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate('vendor', 'name email');
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });
    const menuItems = await MenuItem.find({ restaurant: restaurant._id, isAvailable: true });
    const reviews = await Review.find({ restaurant: restaurant._id }).populate('user', 'name avatar').sort('-createdAt').limit(10);
    res.json({ success: true, restaurant, menuItems, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/restaurants - Vendor/Admin only
router.post('/', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    req.body.vendor = req.user._id;
    const restaurant = await Restaurant.create(req.body);
    res.status(201).json({ success: true, restaurant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route PUT /api/restaurants/:id
router.put('/:id', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    let restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });
    if (restaurant.vendor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this restaurant' });
    }
    restaurant = await Restaurant.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, restaurant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/restaurants/:id
router.delete('/:id', protect, authorize('vendor', 'admin'), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });
    if (restaurant.vendor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await Restaurant.findByIdAndDelete(req.params.id);
    await MenuItem.deleteMany({ restaurant: req.params.id });
    res.json({ success: true, message: 'Restaurant deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
