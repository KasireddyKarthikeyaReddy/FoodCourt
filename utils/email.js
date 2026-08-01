const { Resend } = require('resend');

/**
 * FoodCourt Email Service — powered by Resend
 * -------------------------------------------
 * Uses Resend's HTTP API instead of SMTP.
 *
 * WHY Resend instead of Nodemailer/Gmail SMTP:
 *   Cloud platforms (Render, Railway, Heroku free tier) block outbound
 *   SMTP ports (465, 587). Nodemailer hangs forever trying to connect,
 *   causing the send-otp endpoint to time out.
 *   Resend uses HTTPS (port 443) — never blocked — and delivers reliably.
 *
 * Setup (one-time):
 *   1. Create free account at https://resend.com  (3,000 emails/month free)
 *   2. Go to API Keys → Create API Key → copy it
 *   3. Add to .env:  RESEND_API_KEY=re_xxxxxxxxxxxx
 *   4. Add to Render Environment Variables: RESEND_API_KEY=re_xxxxxxxxxxxx
 *
 * From address:
 *   Free plan (no verified domain) → must use:  onboarding@resend.dev
 *   With verified domain           → use:        noreply@yourdomain.com
 */

// ── Validate env vars ─────────────────────────────────────────────────────────
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM     = process.env.EMAIL_FROM || 'FoodCourt <onboarding@resend.dev>';

if (!RESEND_API_KEY) {
  console.error('❌ [Email] RESEND_API_KEY is not set. OTP emails will NOT be delivered.');
  console.error('   Get a free key at: https://resend.com/api-keys');
}

// ── Singleton Resend client ───────────────────────────────────────────────────
let _resend = null;

const getResend = () => {
  if (!_resend && RESEND_API_KEY) {
    _resend = new Resend(RESEND_API_KEY);
  }
  return _resend;
};

/**
 * Verify Resend configuration on startup.
 * Logs result clearly — does NOT crash the server.
 */
const verifyEmailConfig = async () => {
  if (!RESEND_API_KEY) {
    console.warn('⚠️  [Email] Skipping verification — RESEND_API_KEY not set.');
    return false;
  }
  try {
    const resend = getResend();
    // Verify by listing domains (lightweight API call)
    const { data, error } = await resend.domains.list();
    if (error) throw new Error(error.message);
    console.log(`✅ [Email] Resend API connected. FROM: ${EMAIL_FROM}`);
    return true;
  } catch (err) {
    console.error('❌ [Email] Resend verification FAILED:', err.message);
    console.error('   Check RESEND_API_KEY is correct at https://resend.com/api-keys');
    return false;
  }
};

/**
 * Send OTP email via Resend.
 * @param {string} toEmail  - Recipient email address
 * @param {string} otp      - 6-digit OTP string
 * @param {string} name     - Recipient's name (used in greeting)
 */
const sendOTPEmail = async (toEmail, otp, name = 'there') => {
  if (!RESEND_API_KEY) {
    throw new Error('Email service is not configured. Please set RESEND_API_KEY.');
  }

  const resend    = getResend();
  const expiryMins = 5;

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

  console.log(`[Email] Sending OTP to ${toEmail} via Resend...`);

  const { data, error } = await resend.emails.send({
    from:    EMAIL_FROM,
    to:      toEmail,
    subject: `${otp} is your FoodCourt verification code`,
    html:    htmlBody,
    text:    `Your FoodCourt OTP is: ${otp}\nExpires in ${expiryMins} minutes. Do not share this code.`,
  });

  if (error) {
    console.error(`❌ [Email] Resend error for ${toEmail}:`, error.message || error);
    throw new Error(error.message || 'Email delivery failed');
  }

  console.log(`✅ [Email] OTP sent to ${toEmail}. Resend ID: ${data?.id}`);
  return data;
};

module.exports = { sendOTPEmail, verifyEmailConfig };
