const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  images: [{ type: String }],
  likes: { type: Number, default: 0 },
  reply: { type: String },
}, { timestamps: true });

// Ensure one review per user per restaurant
reviewSchema.index({ user: 1, restaurant: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
