require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');
const helmet  = require('helmet');
const connectDB = require('./config/db');
const { verifyEmailConfig } = require('./utils/email');

// ── Connect to MongoDB ────────────────────────────────────────────────────────
connectDB();

// ── Verify email configuration on startup ────────────────────────────────────
verifyEmailConfig();

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
// Allowed origins: local dev + any configured production origins
const rawOrigins = process.env.ALLOWED_ORIGINS || '';
const extraOrigins = rawOrigins.split(',').map(o => o.trim()).filter(Boolean);

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',  // Vite fallback when 5173 is occupied
  'http://localhost:5175',  // Vite fallback when 5174 is occupied
  'http://localhost:3000',
  'https://food-court-opal-psi.vercel.app',
  ...extraOrigins,
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    console.warn(`[CORS] Blocked origin: ${origin}`);
    callback(new Error(`CORS: origin '${origin}' is not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Webhook must receive raw body BEFORE express.json() ──────────────────────
app.use(
  '/api/payment/webhook',
  express.raw({ type: 'application/json' }),
  require('./routes/webhook')
);

// ── Standard middleware ───────────────────────────────────────────────────────
app.use(morgan('dev'));
app.use(helmet({
  // Allow inline scripts/styles (required for some React setups)
  contentSecurityPolicy: false,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Static files ─────────────────────────────────────────────────────────────
app.use('/uploads', express.static('uploads'));

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',        require('./routes/auth'));
app.use('/api/restaurants', require('./routes/restaurants'));
app.use('/api/menus',       require('./routes/menus'));
app.use('/api/orders',      require('./routes/orders'));
app.use('/api/reviews',     require('./routes/reviews'));
app.use('/api/admin',       require('./routes/admin'));
app.use('/api/payment',     require('./routes/payment'));

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) =>
  res.json({
    success: true,
    message: '🍕 FoodCourt API is running!',
    env: process.env.NODE_ENV,
    emailConfigured: !!(process.env.RESEND_API_KEY),
    timestamp: new Date().toISOString(),
  })
);

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` })
);

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Global Error]', err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 FoodCourt API running on http://localhost:${PORT}`);
  console.log(`   NODE_ENV  : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Email     : ${process.env.RESEND_API_KEY ? '✅ Resend configured' : '⚠️  RESEND_API_KEY not set'}`);

  console.log(`   MongoDB   : ${process.env.MONGO_URI ? '✅ configured' : '❌ NOT SET'}`);
});
