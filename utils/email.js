const nodemailer = require('nodemailer');

/**
 * FoodCourt Email Service — Gmail SMTP via Nodemailer
 * ---------------------------------------------------
 * Uses Gmail App Password for SMTP authentication.
 * Works on Render (outbound SMTP ports are NOT blocked).
 *
 * Required env vars:
 *   EMAIL_USER  — Gmail address  e.g. yourname@gmail.com
 *   EMAIL_PASS  — Gmail App Password (16 chars, no spaces)
 *                 Generate at: https://myaccount.google.com/apppasswords
 */

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;

if (!EMAIL_USER || !EMAIL_PASS) {
  console.error('❌ [Email] EMAIL_USER or EMAIL_PASS not set. OTP emails will fail.');
}

// ── Singleton transporter ─────────────────────────────────────────────────────
let _transporter = null;

const getTransporter = () => {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host:   'smtp.gmail.com',
      port:   587,
      secure: false,       // STARTTLS
      requireTLS: true,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
      connectionTimeout: 30000,  // 30s to establish TCP connection
      greetingTimeout:   15000,  // 15s for SMTP greeting
      socketTimeout:     30000,  // 30s socket inactivity
      tls: { rejectUnauthorized: false },
    });
  }
  return _transporter;
};

/**
 * Verify SMTP connection on startup.
 * Logs clearly — does NOT crash the server.
 */
const verifyEmailConfig = async () => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    console.warn('⚠️  [Email] Skipping SMTP verification — credentials not set.');
    return false;
  }
  try {
    await getTransporter().verify();
    console.log(`✅ [Email] SMTP verified. Sending as: ${EMAIL_USER}`);
    return true;
  } catch (err) {
    console.error('❌ [Email] SMTP verification FAILED:', err.message);
    _transporter = null; // reset so next attempt retries
    return false;
  }
};

/**
 * Send OTP email via Gmail SMTP.
 * @param {string} toEmail - Recipient email
 * @param {string} otp     - 6-digit OTP
 * @param {string} name    - Recipient name
 */
const sendOTPEmail = async (toEmail, otp, name = 'there') => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    throw new Error('Email service is not configured. Set EMAIL_USER and EMAIL_PASS.');
  }

  const expiryMins = 5;

  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    </head>
    <body style="margin:0;padding:0;background:#0f0f1a;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="max-width:520px;margin:40px auto;background:#1e1e35;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
        <div style="background:linear-gradient(135deg,#ff6b35,#e85520);padding:36px 40px;text-align:center;">
          <div style="font-size:2.5rem;margin-bottom:8px;">🍽️</div>
          <h1 style="color:#fff;margin:0;font-size:1.6rem;font-weight:800;">FoodCourt</h1>
          <p style="color:rgba(255,255,255,0.85);margin:6px 0 0;font-size:0.9rem;">Verify your email address</p>
        </div>
        <div style="padding:40px;">
          <p style="color:#a0a0c0;margin:0 0 8px;font-size:1rem;">Hi <strong style="color:#f0f0ff;">${name}</strong>,</p>
          <p style="color:#a0a0c0;margin:0 0 32px;font-size:0.95rem;line-height:1.6;">
            Use the OTP below to verify your email and complete registration.
            This code expires in <strong style="color:#ff6b35;">${expiryMins} minutes</strong>.
          </p>
          <div style="background:#0f0f1a;border:2px solid rgba(255,107,53,0.3);border-radius:16px;padding:28px;text-align:center;margin-bottom:32px;">
            <p style="color:#606080;font-size:0.78rem;font-weight:600;letter-spacing:2px;text-transform:uppercase;margin:0 0 12px;">Your One-Time Password</p>
            <div style="font-size:2.8rem;font-weight:900;letter-spacing:16px;color:#ff6b35;font-family:monospace;padding-left:16px;">${otp}</div>
          </div>
          <div style="background:rgba(255,209,102,0.08);border:1px solid rgba(255,209,102,0.2);border-radius:10px;padding:14px 16px;margin-bottom:28px;">
            <p style="color:#ffd166;margin:0;font-size:0.82rem;line-height:1.5;">
              ⚠️ <strong>Never share this OTP.</strong> FoodCourt will never ask for it via phone or chat.
            </p>
          </div>
          <p style="color:#606080;font-size:0.82rem;margin:0;">If you didn't request this, you can safely ignore this email.</p>
        </div>
        <div style="background:rgba(0,0,0,0.2);padding:20px 40px;text-align:center;border-top:1px solid rgba(255,255,255,0.05);">
          <p style="color:#606080;font-size:0.78rem;margin:0;">© ${new Date().getFullYear()} FoodCourt. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  console.log(`[Email] Sending OTP to ${toEmail} via Gmail SMTP...`);

  const info = await getTransporter().sendMail({
    from:    `"FoodCourt" <${EMAIL_USER}>`,
    to:      toEmail,
    subject: `${otp} is your FoodCourt verification code`,
    text:    `Your FoodCourt OTP is: ${otp}\nExpires in ${expiryMins} minutes. Do not share this code.`,
    html:    htmlBody,
  });

  console.log(`✅ [Email] OTP sent to ${toEmail}. Message ID: ${info.messageId}`);
  return info;
};

module.exports = { sendOTPEmail, verifyEmailConfig };
