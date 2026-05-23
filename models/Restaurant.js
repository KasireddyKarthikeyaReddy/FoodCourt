const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  cuisine: { type: [String], required: true },
  image: { type: String, required: true },
  coverImage: { type: String },
  address: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  openingHours: { type: String, default: '9:00 AM - 10:00 PM' },
  priceRange: { type: String, enum: ['$', '$$', '$$$', '$$$$'], default: '$$' },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  isOpen: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tags: { type: [String], default: [] },
  deliveryTime: { type: String, default: '30-45 mins' },
  minOrder: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Restaurant', restaurantSchema);
