const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const OTP = require('../models/OTP');
const { protect } = require('../middleware/auth');
const { sendOTPEmail } = require('../utils/email');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

const generate6DigitOTP = () =>
  String(Math.floor(100000 + Math.random() * 900000));

const OTP_EXPIRY_MS   = 5 * 60 * 1000;   // 5 minutes
const RESEND_COOLDOWN = 60 * 1000;        // 1 minute between resend requests
const MAX_ATTEMPTS    = 5;                // wrong attempts before OTP is locked

/* ─────────────────────────────────────────────────────────
   POST /api/auth/send-otp
   Body: { email, name }
   Generates OTP, stores in DB, sends email.
   Rate-limited: 1 per 60 s per email.
───────────────────────────────────────────────────────── */
router.post('/send-otp', async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    const normalizedEmail = email.toLowerCase().trim();

    // Block if email already registered
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists. Please log in.' });
    }

    // Rate-limit: check if a recent OTP was already sent
    const existing = await OTP.findOne({ email: normalizedEmail });
    if (existing) {
      const elapsed = Date.now() - new Date(existing.lastSentAt).getTime();
      if (elapsed < RESEND_COOLDOWN) {
        const remaining = Math.ceil((RESEND_COOLDOWN - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remaining} seconds before requesting another OTP.`,
          retryAfter: remaining,
        });
      }
    }

    // Generate OTP
    const otp = generate6DigitOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    // Upsert: replace any old OTP for this email
    await OTP.findOneAndUpdate(
      { email: normalizedEmail },
      { otp, expiresAt, attempts: 0, lastSentAt: new Date() },
      { upsert: true, new: true }
    );

    // Send email
    await sendOTPEmail(normalizedEmail, otp, name || 'there');

    res.json({ success: true, message: 'OTP sent to your email address. Valid for 5 minutes.' });
  } catch (error) {
    console.error('send-otp error:', error);
    res.status(500).json({ success: false, message: 'Failed to send OTP. Please try again.' });
  }
});

/* ─────────────────────────────────────────────────────────
   POST /api/auth/verify-otp
   Body: { email, otp }
   Verifies OTP. Returns a short-lived verification token.
───────────────────────────────────────────────────────── */
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const record = await OTP.findOne({ email: normalizedEmail });

    if (!record) {
      return res.status(400).json({ success: false, message: 'OTP not found. Please request a new one.' });
    }

    // Check expiry
    if (new Date() > new Date(record.expiresAt)) {
      await OTP.deleteOne({ email: normalizedEmail });
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
    }

    // Check max attempts
    if (record.attempts >= MAX_ATTEMPTS) {
      await OTP.deleteOne({ email: normalizedEmail });
      return res.status(429).json({ success: false, message: 'Too many incorrect attempts. Please request a new OTP.' });
    }

    // Compare OTP
    if (record.otp !== String(otp).trim()) {
      await OTP.findOneAndUpdate({ email: normalizedEmail }, { $inc: { attempts: 1 } });
      const remaining = MAX_ATTEMPTS - (record.attempts + 1);
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      });
    }

    // ✅ OTP is valid — issue a short-lived verification token
    const verificationToken = jwt.sign(
      { email: normalizedEmail, verified: true },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    // Delete used OTP
    await OTP.deleteOne({ email: normalizedEmail });

    res.json({ success: true, message: 'OTP verified successfully!', verificationToken });
  } catch (error) {
    console.error('verify-otp error:', error);
    res.status(500).json({ success: false, message: 'OTP verification failed. Please try again.' });
  }
});

/* ─────────────────────────────────────────────────────────
   POST /api/auth/register
   Body: { name, email, password, role, phone, verificationToken }
   Requires valid verificationToken from /verify-otp.
───────────────────────────────────────────────────────── */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, address, verificationToken } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }

    // Validate verification token
    if (!verificationToken) {
      return res.status(403).json({ success: false, message: 'Email verification is required before registration.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(verificationToken, process.env.JWT_SECRET);
    } catch {
      return res.status(403).json({ success: false, message: 'Verification token is invalid or expired. Please verify OTP again.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (decoded.email !== normalizedEmail || !decoded.verified) {
      return res.status(403).json({ success: false, message: 'Verification token does not match this email.' });
    }

    // Final duplicate check
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role || 'customer',
      phone,
      address,
    });

    const token = generateToken(user._id);
    res.status(201).json({
      success: true,
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar },
    });
  } catch (error) {
    console.error('register error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/* ─────────────────────────────────────────────────────────
   POST /api/auth/login
───────────────────────────────────────────────────────── */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact support.' });
    }
    const token = generateToken(user._id);
    res.json({
      success: true,
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/* ─────────────────────────────────────────────────────────
   GET /api/auth/me
───────────────────────────────────────────────────────── */
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

/* ─────────────────────────────────────────────────────────
   PUT /api/auth/profile
───────────────────────────────────────────────────────── */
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
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
