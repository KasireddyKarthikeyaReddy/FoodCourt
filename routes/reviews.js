const express = require('express');
const Review = require('../models/Review');
const Restaurant = require('../models/Restaurant');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route GET /api/reviews/:restaurantId
router.get('/:restaurantId', async (req, res) => {
  try {
    const reviews = await Review.find({ restaurant: req.params.restaurantId }).populate('user', 'name avatar').sort('-createdAt');
    res.json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/reviews
router.post('/', protect, async (req, res) => {
  try {
    const { restaurant, rating, comment } = req.body;
    const existing = await Review.findOne({ user: req.user._id, restaurant });
    if (existing) return res.status(400).json({ success: false, message: 'You have already reviewed this restaurant' });
    const review = await Review.create({ user: req.user._id, restaurant, rating, comment });
    // Update restaurant rating
    const reviews = await Review.find({ restaurant });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    await Restaurant.findByIdAndUpdate(restaurant, { rating: Math.round(avgRating * 10) / 10, reviewCount: reviews.length });
    const populated = await Review.findById(review._id).populate('user', 'name avatar');
    res.status(201).json({ success: true, review: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route DELETE /api/reviews/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const restaurantId = review.restaurant;
    await Review.findByIdAndDelete(req.params.id);
    const reviews = await Review.find({ restaurant: restaurantId });
    const avgRating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    await Restaurant.findByIdAndUpdate(restaurantId, { rating: Math.round(avgRating * 10) / 10, reviewCount: reviews.length });
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
