const nodemailer = require('nodemailer');

/**
 * FoodCourt Email Service
 * -----------------------
 * Uses a singleton Nodemailer transporter for efficiency.
 * Validates configuration at module load time so misconfigured
 * credentials are caught immediately on server startup rather
 * than silently failing at the moment an OTP is requested.
 *
 * Gmail Setup:
 *  1. Enable 2-Step Verification on your Google Account
 *  2. Go to: Google Account → Security → App Passwords
 *  3. Create an App Password for "Mail" / "Other"
 *  4. Paste the 16-char password (no spaces) into EMAIL_PASS in .env
 */

// ── Validate required env vars early ─────────────────────────────────────────
const EMAIL_USER    = process.env.EMAIL_USER;
const EMAIL_PASS    = process.env.EMAIL_PASS;
const EMAIL_SERVICE = process.env.EMAIL_SERVICE || 'gmail';

if (!EMAIL_USER || !EMAIL_PASS) {
  console.error('❌ [Email] EMAIL_USER or EMAIL_PASS is not set in environment variables.');
  console.error('   OTP emails will NOT be delivered until these are configured.');
}

// ── Singleton transporter ─────────────────────────────────────────────────────
let _transporter = null;

const getTransporter = () => {
  if (_transporter) return _transporter;

  _transporter = nodemailer.createTransport({
    service: EMAIL_SERVICE,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
    // Needed on some Node/nodemailer versions to prevent TLS handshake failures
    tls: {
      rejectUnauthorized: false,
    },
  });

  return _transporter;
};

/**
 * Verify SMTP connection on startup.
 * Called from server.js. Logs result but does NOT crash the server
 * if email is misconfigured — auth routes will return a 500 instead.
 */
const verifyEmailConfig = async () => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    console.warn('⚠️  [Email] Skipping SMTP verification — credentials not set.');
    return false;
  }
  try {
    const transporter = getTransporter();
    await transporter.verify();
    console.log(`✅ [Email] SMTP connection verified. Sending as: ${EMAIL_USER}`);
    return true;
  } catch (err) {
    console.error('❌ [Email] SMTP verification FAILED:', err.message);
    console.error('   Common causes:');
    console.error('   • Gmail App Password is wrong or expired (generate a new one)');
    console.error('   • 2-Step Verification is not enabled on the Google Account');
    console.error('   • EMAIL_USER / EMAIL_PASS env vars not loaded (check .env)');
    // Reset singleton so next call retries fresh
    _transporter = null;
    return false;
  }
};

/**
 * Send OTP email to a recipient.
 * @param {string} toEmail  - Recipient email address
 * @param {string} otp      - 6-digit OTP string
 * @param {string} name     - Recipient's name (used in greeting)
 */
const sendOTPEmail = async (toEmail, otp, name = 'there') => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    throw new Error('Email service is not configured. Please set EMAIL_USER and EMAIL_PASS.');
  }

  const transporter = getTransporter();
  const expiryMins  = 5;

  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>FoodCourt OTP</title>
    </head>
    <body style="margin:0;padding:0;background:#0f0f1a;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="max-width:520px;margin:40px auto;background:#1e1e35;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
        
        <!-- Header -->
        <div style="background:linear-gradient(135deg,#ff6b35,#e85520);padding:36px 40px;text-align:center;">
          <div style="font-size:2.5rem;margin-bottom:8px;">🍽️</div>
          <h1 style="color:#fff;margin:0;font-size:1.6rem;font-weight:800;letter-spacing:-0.5px;">FoodCourt</h1>
          <p style="color:rgba(255,255,255,0.85);margin:6px 0 0;font-size:0.9rem;">Verify your email address</p>
        </div>

        <!-- Body -->
        <div style="padding:40px;">
          <p style="color:#a0a0c0;margin:0 0 8px;font-size:1rem;">Hi <strong style="color:#f0f0ff;">${name}</strong>,</p>
          <p style="color:#a0a0c0;margin:0 0 32px;font-size:0.95rem;line-height:1.6;">
            Use the OTP below to verify your email and complete your FoodCourt registration. 
            This code expires in <strong style="color:#ff6b35;">${expiryMins} minutes</strong>.
          </p>

          <!-- OTP Box -->
          <div style="background:#0f0f1a;border:2px solid rgba(255,107,53,0.3);border-radius:16px;padding:28px;text-align:center;margin-bottom:32px;">
            <p style="color:#606080;font-size:0.78rem;font-weight:600;letter-spacing:2px;text-transform:uppercase;margin:0 0 12px;">Your One-Time Password</p>
            <div style="font-size:2.8rem;font-weight:900;letter-spacing:16px;color:#ff6b35;font-family:monospace;padding-left:16px;">${otp}</div>
          </div>

          <div style="background:rgba(255,209,102,0.08);border:1px solid rgba(255,209,102,0.2);border-radius:10px;padding:14px 16px;margin-bottom:28px;">
            <p style="color:#ffd166;margin:0;font-size:0.82rem;line-height:1.5;">
              ⚠️ <strong>Security notice:</strong> Never share this OTP with anyone. 
              FoodCourt will never ask for your OTP via phone or chat.
            </p>
          </div>

          <p style="color:#606080;font-size:0.82rem;margin:0;">
            If you didn't request this, you can safely ignore this email. 
            Your account won't be created without verification.
          </p>
        </div>

        <!-- Footer -->
        <div style="background:rgba(0,0,0,0.2);padding:20px 40px;text-align:center;border-top:1px solid rgba(255,255,255,0.05);">
          <p style="color:#606080;font-size:0.78rem;margin:0;">
            © ${new Date().getFullYear()} FoodCourt. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  console.log(`[Email] Sending OTP to ${toEmail}...`);

  try {
    const info = await transporter.sendMail({
      from: `"FoodCourt" <${EMAIL_USER}>`,
      to: toEmail,
      subject: `${otp} is your FoodCourt verification code`,
      html: htmlBody,
      text: `Your FoodCourt OTP is: ${otp}\nThis code expires in ${expiryMins} minutes.\nDo not share this code with anyone.`,
    });

    console.log(`✅ [Email] OTP sent successfully to ${toEmail}. Message ID: ${info.messageId}`);
    return info;
  } catch (err) {
    // Reset transporter singleton on auth failure so next request retries fresh
    if (err.code === 'EAUTH' || err.responseCode === 535) {
      console.error('❌ [Email] Authentication failed — resetting transporter. Check EMAIL_PASS.');
      _transporter = null;
    }
    console.error(`❌ [Email] Failed to send OTP to ${toEmail}:`, err.message);
    throw err; // Re-throw so the route handler catches it and returns 500
  }
};

module.exports = { sendOTPEmail, verifyEmailConfig };
