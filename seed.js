require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Restaurant = require('./models/Restaurant');
const MenuItem = require('./models/MenuItem');

const seed = async () => {
  await connectDB();

  // Clear existing data
  await User.deleteMany();
  await Restaurant.deleteMany();
  await MenuItem.deleteMany();

  console.log('🧹 Cleared existing data');

  // Create users
  const admin = await User.create({ name: 'Admin User', email: 'admin@foodcourt.com', password: 'admin123', role: 'admin' });
  const vendor1 = await User.create({ name: 'Ravi Kumar', email: 'vendor1@foodcourt.com', password: 'vendor123', role: 'vendor' });
  const vendor2 = await User.create({ name: 'Priya Sharma', email: 'vendor2@foodcourt.com', password: 'vendor123', role: 'vendor' });
  const vendor3 = await User.create({ name: 'Chen Wei', email: 'vendor3@foodcourt.com', password: 'vendor123', role: 'vendor' });
  const customer = await User.create({ name: 'Test Customer', email: 'customer@foodcourt.com', password: 'customer123', role: 'customer' });

  console.log('👤 Created users');

  // Create restaurants
  const restaurants = await Restaurant.insertMany([
    {
      name: 'Spice Garden',
      description: 'Authentic South Indian cuisine with a modern twist. Famous for our crispy dosas and aromatic biryanis.',
      cuisine: ['South Indian', 'Kerala'],
      image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600',
      coverImage: 'https://images.unsplash.com/photo-1567337710282-00832b415979?w=1200',
      address: 'Food Court, Block A, Downtown Mall',
      phone: '+91 98765 43210',
      email: 'spicegarden@foodcourt.com',
      openingHours: '8:00 AM - 10:00 PM',
      priceRange: '$$',
      rating: 4.5,
      reviewCount: 128,
      isFeatured: true,
      vendor: vendor1._id,
      tags: ['Dosa', 'Biryani', 'Idli', 'Veg'],
      deliveryTime: '20-30 mins',
      minOrder: 100,
    },
    {
      name: 'Dragon Palace',
      description: 'Authentic Chinese and Pan-Asian cuisine. From dim sum to Peking duck, experience the best of the Orient.',
      cuisine: ['Chinese', 'Thai', 'Asian'],
      image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600',
      coverImage: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=1200',
      address: 'Food Court, Block B, Downtown Mall',
      phone: '+91 98765 43211',
      email: 'dragonpalace@foodcourt.com',
      openingHours: '11:00 AM - 11:00 PM',
      priceRange: '$$$',
      rating: 4.3,
      reviewCount: 89,
      isFeatured: true,
      vendor: vendor3._id,
      tags: ['Noodles', 'Dim Sum', 'Fried Rice', 'Non-Veg'],
      deliveryTime: '25-35 mins',
      minOrder: 150,
    },
    {
      name: 'Burger Barn',
      description: 'Juicy gourmet burgers made with fresh ingredients. The best fast food experience in town!',
      cuisine: ['Fast Food', 'American', 'Burgers'],
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
      coverImage: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=1200',
      address: 'Food Court, Block C, Downtown Mall',
      phone: '+91 98765 43212',
      email: 'burgerbarn@foodcourt.com',
      openingHours: '10:00 AM - 12:00 AM',
      priceRange: '$',
      rating: 4.1,
      reviewCount: 256,
      isFeatured: true,
      vendor: vendor2._id,
      tags: ['Burgers', 'Fries', 'Shakes', 'Fast Food'],
      deliveryTime: '15-25 mins',
      minOrder: 80,
    },
    {
      name: 'Pizza Piazza',
      description: 'Wood-fired pizzas with hand-tossed dough and gourmet toppings. Taste the Italian way!',
      cuisine: ['Italian', 'Pizza'],
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600',
      coverImage: 'https://images.unsplash.com/photo-1571997478779-2adcbbe9ab2f?w=1200',
      address: 'Food Court, Block D, Downtown Mall',
      phone: '+91 98765 43213',
      email: 'pizzapiazza@foodcourt.com',
      openingHours: '11:00 AM - 11:00 PM',
      priceRange: '$$',
      rating: 4.6,
      reviewCount: 312,
      isFeatured: false,
      vendor: vendor2._id,
      tags: ['Pizza', 'Pasta', 'Garlic Bread', 'Italian'],
      deliveryTime: '20-30 mins',
      minOrder: 120,
    },
    {
      name: 'The Kebab House',
      description: 'Succulent kebabs and grilled specialties from the Mughal kitchen. A carnivore\'s paradise.',
      cuisine: ['Mughlai', 'North Indian', 'Grills'],
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600',
      coverImage: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=1200',
      address: 'Food Court, Block E, Downtown Mall',
      phone: '+91 98765 43214',
      email: 'kebabhouse@foodcourt.com',
      openingHours: '12:00 PM - 11:00 PM',
      priceRange: '$$$',
      rating: 4.7,
      reviewCount: 178,
      isFeatured: true,
      vendor: vendor1._id,
      tags: ['Kebab', 'Biryani', 'Tandoor', 'Non-Veg'],
      deliveryTime: '30-45 mins',
      minOrder: 200,
    },
    {
      name: 'Green Bowl',
      description: 'Healthy salads, wraps and smoothie bowls. Fuel your day the healthy way!',
      cuisine: ['Healthy', 'Salads', 'Vegan'],
      image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600',
      coverImage: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200',
      address: 'Food Court, Block F, Downtown Mall',
      phone: '+91 98765 43215',
      email: 'greenbowl@foodcourt.com',
      openingHours: '7:00 AM - 9:00 PM',
      priceRange: '$$',
      rating: 4.4,
      reviewCount: 95,
      isFeatured: false,
      vendor: vendor2._id,
      tags: ['Salad', 'Vegan', 'Healthy', 'Smoothie'],
      deliveryTime: '10-20 mins',
      minOrder: 80,
    },
  ]);

  console.log('🏪 Created restaurants');

  // Create menu items for Spice Garden
  await MenuItem.insertMany([
    { restaurant: restaurants[0]._id, name: 'Masala Dosa', description: 'Crispy rice crepe filled with spiced potato masala, served with sambar and chutneys', price: 89, image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400', category: 'Breakfast', isVeg: true, isPopular: true, rating: 4.8 },
    { restaurant: restaurants[0]._id, name: 'Chicken Biryani', description: 'Aromatic basmati rice cooked with tender chicken and whole spices', price: 249, image: 'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=400', category: 'Main Course', isVeg: false, isPopular: true, rating: 4.7 },
    { restaurant: restaurants[0]._id, name: 'Idli Sambar', description: 'Soft steamed rice cakes served with hot sambar and coconut chutney (4 pieces)', price: 69, image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400', category: 'Breakfast', isVeg: true, rating: 4.5 },
    { restaurant: restaurants[0]._id, name: 'Mutton Curry', description: 'Slow-cooked tender mutton in a rich spiced gravy', price: 349, image: 'https://images.unsplash.com/photo-1545247181-516773cae754?w=400', category: 'Main Course', isVeg: false, rating: 4.6 },
    { restaurant: restaurants[0]._id, name: 'Filter Coffee', description: 'Traditional South Indian filter coffee with frothy milk', price: 39, image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400', category: 'Beverages', isVeg: true, rating: 4.9 },
    { restaurant: restaurants[0]._id, name: 'Veg Uttapam', description: 'Thick rice pancake topped with onions, tomatoes and mixed vegetables', price: 99, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400', category: 'Breakfast', isVeg: true, rating: 4.3 },
  ]);

  // Create menu items for Dragon Palace
  await MenuItem.insertMany([
    { restaurant: restaurants[1]._id, name: 'Chicken Fried Rice', description: 'Wok-tossed rice with chicken, eggs and vegetables in savory sauce', price: 199, image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400', category: 'Rice & Noodles', isVeg: false, isPopular: true, rating: 4.5 },
    { restaurant: restaurants[1]._id, name: 'Dim Sum Basket', description: 'Assorted steamed dumplings with ginger soy dipping sauce (8 pcs)', price: 249, image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400', category: 'Starters', isVeg: false, isPopular: true, rating: 4.7 },
    { restaurant: restaurants[1]._id, name: 'Veg Hakka Noodles', description: 'Stir-fried noodles with fresh vegetables in spicy garlic sauce', price: 169, image: 'https://images.unsplash.com/photo-1555126634-323283e090fa?w=400', category: 'Rice & Noodles', isVeg: true, rating: 4.4 },
    { restaurant: restaurants[1]._id, name: 'Kung Pao Chicken', description: 'Classic Sichuan-style spicy chicken with peanuts and chillies', price: 299, image: 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?w=400', category: 'Main Course', isVeg: false, rating: 4.6 },
    { restaurant: restaurants[1]._id, name: 'Spring Rolls (Veg)', description: 'Crispy fried rolls stuffed with cabbage, carrots and noodles (6 pcs)', price: 149, image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=400', category: 'Starters', isVeg: true, rating: 4.3 },
  ]);

  // Create menu items for Burger Barn
  await MenuItem.insertMany([
    { restaurant: restaurants[2]._id, name: 'Classic Beef Burger', description: 'Juicy beef patty with lettuce, tomato, pickles and our secret sauce', price: 199, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', category: 'Burgers', isVeg: false, isPopular: true, rating: 4.6 },
    { restaurant: restaurants[2]._id, name: 'Crispy Chicken Burger', description: 'Golden fried chicken fillet with coleslaw and spicy mayo', price: 179, image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=400', category: 'Burgers', isVeg: false, isPopular: true, rating: 4.5 },
    { restaurant: restaurants[2]._id, name: 'Veggie Burger', description: 'Grilled black bean and corn patty with avocado and fresh veggies', price: 149, image: 'https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=400', category: 'Burgers', isVeg: true, rating: 4.2 },
    { restaurant: restaurants[2]._id, name: 'Loaded Fries', description: 'Crispy fries topped with cheese sauce, jalapenos and ranch drizzle', price: 129, image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=400', category: 'Sides', isVeg: true, isPopular: true, rating: 4.4 },
    { restaurant: restaurants[2]._id, name: 'Chocolate Shake', description: 'Thick and creamy Belgian chocolate milkshake', price: 119, image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400', category: 'Beverages', isVeg: true, rating: 4.7 },
  ]);

  // Menu items for Pizza Piazza
  await MenuItem.insertMany([
    { restaurant: restaurants[3]._id, name: 'Margherita Pizza', description: 'Classic tomato base, fresh mozzarella, and basil leaves (12 inch)', price: 299, image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', category: 'Pizzas', isVeg: true, isPopular: true, rating: 4.7 },
    { restaurant: restaurants[3]._id, name: 'Pepperoni Pizza', description: 'Loaded with crispy pepperoni slices on classic tomato sauce (12 inch)', price: 399, image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400', category: 'Pizzas', isVeg: false, isPopular: true, rating: 4.8 },
    { restaurant: restaurants[3]._id, name: 'Pasta Arrabiata', description: 'Penne pasta in spicy tomato garlic sauce with fresh herbs', price: 219, image: 'https://images.unsplash.com/photo-1598866594230-a7c12756260f?w=400', category: 'Pasta', isVeg: true, rating: 4.5 },
    { restaurant: restaurants[3]._id, name: 'Garlic Bread', description: 'Toasted baguette with garlic herb butter and melted cheese (4 pcs)', price: 129, image: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=400', category: 'Sides', isVeg: true, rating: 4.6 },
  ]);

  // Menu items for Kebab House
  await MenuItem.insertMany([
    { restaurant: restaurants[4]._id, name: 'Chicken Tikka', description: 'Tender chicken marinated in yogurt and spices, grilled in tandoor (6 pcs)', price: 279, image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400', category: 'Grills', isVeg: false, isPopular: true, rating: 4.8 },
    { restaurant: restaurants[4]._id, name: 'Seekh Kebab', description: 'Minced lamb mixed with herbs and grilled on skewers (4 pcs)', price: 299, image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400', category: 'Grills', isVeg: false, isPopular: true, rating: 4.7 },
    { restaurant: restaurants[4]._id, name: 'Veg Kebab Platter', description: 'Mix of paneer tikka, mushroom and vegetable kebabs (8 pcs)', price: 249, image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400', category: 'Grills', isVeg: true, rating: 4.5 },
    { restaurant: restaurants[4]._id, name: 'Mutton Biryani', description: 'Slow-cooked dum biryani with tender mutton and saffron rice', price: 399, image: 'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=400', category: 'Biryani', isVeg: false, rating: 4.9 },
    { restaurant: restaurants[4]._id, name: 'Naan Bread', description: 'Freshly baked soft naan from the tandoor (2 pieces)', price: 49, image: 'https://images.unsplash.com/photo-1601050690117-94f5f7a78b0b?w=400', category: 'Breads', isVeg: true, rating: 4.6 },
  ]);

  // Menu items for Green Bowl
  await MenuItem.insertMany([
    { restaurant: restaurants[5]._id, name: 'Avocado Buddha Bowl', description: 'Quinoa, avocado, edamame, cucumber, carrots and tahini dressing', price: 219, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400', category: 'Bowls', isVeg: true, isPopular: true, rating: 4.7 },
    { restaurant: restaurants[5]._id, name: 'Greek Salad', description: 'Fresh cucumbers, tomatoes, olives, feta cheese with herb vinaigrette', price: 179, image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400', category: 'Salads', isVeg: true, rating: 4.5 },
    { restaurant: restaurants[5]._id, name: 'Mango Smoothie Bowl', description: 'Blended mango, banana topped with granola, chia seeds and fresh fruits', price: 199, image: 'https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=400', category: 'Bowls', isVeg: true, isPopular: true, rating: 4.8 },
    { restaurant: restaurants[5]._id, name: 'Green Detox Juice', description: 'Spinach, cucumber, apple, ginger and lemon fresh pressed juice', price: 99, image: 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=400', category: 'Juices', isVeg: true, rating: 4.4 },
    { restaurant: restaurants[5]._id, name: 'Chicken Caesar Wrap', description: 'Grilled chicken, romaine lettuce, parmesan and caesar dressing in a whole wheat wrap', price: 199, image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400', category: 'Wraps', isVeg: false, rating: 4.6 },
  ]);

  console.log('🍽️  Created menu items');
  console.log('\n✅ Seed complete! Demo credentials:');
  console.log('   Admin:    admin@foodcourt.com / admin123');
  console.log('   Vendor:   vendor1@foodcourt.com / vendor123');
  console.log('   Customer: customer@foodcourt.com / customer123');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
