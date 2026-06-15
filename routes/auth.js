const express = require('express');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const OTP     = require('../models/OTP');
const { protect }       = require('../middleware/auth');
const { sendOTPEmail }  = require('../utils/email');

const router = express.Router();

// ── Helpers ───────────────────────────────────────────────────────────────────

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

const generate6DigitOTP = () =>
  String(Math.floor(100000 + Math.random() * 900000));

const OTP_EXPIRY_MS   = 5 * 60 * 1000;   // 5 minutes
const RESEND_COOLDOWN = 60 * 1000;        // 1 minute between resends
const MAX_ATTEMPTS    = 5;

// Basic email format validation
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/auth/send-otp
   Body: { email, name }
   Generates OTP, stores in DB, sends email. Rate-limited: 1 per 60 s.
───────────────────────────────────────────────────────────────────────────── */
router.post('/send-otp', async (req, res) => {
  const { email, name } = req.body;
  console.log(`[send-otp] Request received for email: ${email}`);

  // ── Input validation ──────────────────────────────────────────────────────
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    // ── Block if email already registered ────────────────────────────────────
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      console.log(`[send-otp] Email already registered: ${normalizedEmail}`);
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists. Please log in instead.',
      });
    }

    // ── Rate limit: 1 OTP per 60 seconds per email ───────────────────────────
    const existing = await OTP.findOne({ email: normalizedEmail });
    if (existing) {
      const elapsed = Date.now() - new Date(existing.lastSentAt).getTime();
      if (elapsed < RESEND_COOLDOWN) {
        const remaining = Math.ceil((RESEND_COOLDOWN - elapsed) / 1000);
        console.log(`[send-otp] Rate limited for ${normalizedEmail}, ${remaining}s remaining`);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remaining} seconds before requesting another OTP.`,
          retryAfter: remaining,
        });
      }
    }

    // ── Generate OTP ──────────────────────────────────────────────────────────
    const otp       = generate6DigitOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    // ── Upsert OTP record ─────────────────────────────────────────────────────
    await OTP.findOneAndUpdate(
      { email: normalizedEmail },
      { otp, expiresAt, attempts: 0, lastSentAt: new Date() },
      { upsert: true, new: true }
    );
    console.log(`[send-otp] OTP generated and stored for ${normalizedEmail}. Expires: ${expiresAt.toISOString()}`);

    // ── Send email ────────────────────────────────────────────────────────────
    await sendOTPEmail(normalizedEmail, otp, name || 'there');

    console.log(`[send-otp] ✅ OTP sent successfully to ${normalizedEmail}`);
    return res.json({
      success: true,
      message: 'OTP sent to your email address. Valid for 5 minutes.',
    });

  } catch (error) {
    console.error('[send-otp] ❌ Error:', error.message);

    // Provide a clear message if the email service itself is misconfigured
    let userMessage = 'Failed to send OTP. Please try again.';
    if (error.code === 'EAUTH' || error.responseCode === 535) {
      userMessage = 'Email service configuration error. Please contact support.';
    } else if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT') {
      userMessage = 'Email service is temporarily unavailable. Please try again shortly.';
    } else if (error.message?.includes('not configured')) {
      userMessage = 'Email service is not configured on this server. Please contact support.';
    }

    return res.status(500).json({ success: false, message: userMessage });
  }
});

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/auth/verify-otp
   Body: { email, otp }
   Verifies OTP. Returns a short-lived verification token (10 min).
───────────────────────────────────────────────────────────────────────────── */
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  console.log(`[verify-otp] Verification attempt for email: ${email}`);

  if (!email || !otp) {
    return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    const record = await OTP.findOne({ email: normalizedEmail });

    if (!record) {
      console.log(`[verify-otp] No OTP record found for ${normalizedEmail}`);
      return res.status(400).json({
        success: false,
        message: 'No OTP found for this email. Please request a new one.',
      });
    }

    // Check expiry
    if (new Date() > new Date(record.expiresAt)) {
      await OTP.deleteOne({ email: normalizedEmail });
      console.log(`[verify-otp] OTP expired for ${normalizedEmail}`);
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.',
      });
    }

    // Check max attempts
    if (record.attempts >= MAX_ATTEMPTS) {
      await OTP.deleteOne({ email: normalizedEmail });
      console.log(`[verify-otp] Too many attempts for ${normalizedEmail}`);
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Please request a new OTP.',
      });
    }

    // Compare OTP (string comparison)
    if (record.otp !== String(otp).trim()) {
      await OTP.findOneAndUpdate({ email: normalizedEmail }, { $inc: { attempts: 1 } });
      const remaining = MAX_ATTEMPTS - (record.attempts + 1);
      console.log(`[verify-otp] Wrong OTP for ${normalizedEmail}. ${remaining} attempts remaining.`);
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      });
    }

    // ✅ OTP is valid — issue short-lived verification token
    const verificationToken = jwt.sign(
      { email: normalizedEmail, verified: true },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    await OTP.deleteOne({ email: normalizedEmail });
    console.log(`[verify-otp] ✅ OTP verified for ${normalizedEmail}`);

    return res.json({
      success: true,
      message: 'OTP verified successfully!',
      verificationToken,
    });

  } catch (error) {
    console.error('[verify-otp] ❌ Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'OTP verification failed. Please try again.',
    });
  }
});

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/auth/register
   Body: { name, email, password, role, phone, verificationToken }
   Requires valid verificationToken from /verify-otp.
───────────────────────────────────────────────────────────────────────────── */
router.post('/register', async (req, res) => {
  const { name, email, password, role, phone, address, verificationToken } = req.body;
  console.log(`[register] Registration attempt for email: ${email}`);

  // ── Input validation ──────────────────────────────────────────────────────
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required.',
    });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters.',
    });
  }

  // ── Require verification token ─────────────────────────────────────────────
  if (!verificationToken) {
    return res.status(403).json({
      success: false,
      message: 'Email verification is required before registration.',
    });
  }

  try {
    // ── Validate verification token ────────────────────────────────────────
    let decoded;
    try {
      decoded = jwt.verify(verificationToken, process.env.JWT_SECRET);
    } catch (jwtErr) {
      console.log(`[register] Invalid or expired verification token: ${jwtErr.message}`);
      return res.status(403).json({
        success: false,
        message: 'Verification token is invalid or expired. Please verify your OTP again.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (decoded.email !== normalizedEmail || !decoded.verified) {
      return res.status(403).json({
        success: false,
        message: 'Verification token does not match this email address.',
      });
    }

    // ── Final duplicate check ──────────────────────────────────────────────
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // ── Create user ────────────────────────────────────────────────────────
    const user = await User.create({
      name:     name.trim(),
      email:    normalizedEmail,
      password,
      role:     role || 'customer',
      phone:    phone || '',
      address:  address || '',
    });

    const token = generateToken(user._id);
    console.log(`[register] ✅ User created: ${normalizedEmail} (role: ${user.role})`);

    return res.status(201).json({
      success: true,
      token,
      user: {
        _id:   user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
        phone: user.phone,
        avatar: user.avatar,
      },
    });

  } catch (error) {
    console.error('[register] ❌ Error:', error.message);
    // Handle MongoDB duplicate key (race condition)
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
});

/* ─────────────────────────────────────────────────────────────────────────────
   POST /api/auth/login
───────────────────────────────────────────────────────────────────────────── */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password.' });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact support.' });
    }
    const token = generateToken(user._id);
    console.log(`[login] ✅ Login successful: ${email}`);
    return res.json({
      success: true,
      token,
      user: {
        _id:   user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
        phone: user.phone,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error('[login] ❌ Error:', error.message);
    return res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
  }
});

/* ─────────────────────────────────────────────────────────────────────────────
   GET /api/auth/me
───────────────────────────────────────────────────────────────────────────── */
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

/* ─────────────────────────────────────────────────────────────────────────────
   PUT /api/auth/profile
───────────────────────────────────────────────────────────────────────────── */
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, phone, address, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, address, avatar },
      { new: true, runValidators: true }
    ).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    console.error('[profile] ❌ Error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
