const axios = require('axios');

/**
 * FoodCourt Email Service — Brevo (Sendinblue) HTTP API
 * ------------------------------------------------------
 * WHY Brevo instead of Gmail SMTP or Resend:
 *   - Gmail SMTP (port 587/465): BLOCKED by Render's network
 *   - Resend free plan: can only send to account owner's email (no other recipients)
 *   - Brevo: uses HTTPS (port 443, never blocked), sends to ANY recipient,
 *     free 300 emails/day, only requires sender email verification (not domain)
 *
 * One-time setup (5 min):
 *   1. Sign up free at https://app.brevo.com
 *   2. Settings → Senders & IP → Add Sender → karthikeyaikreddy2003@gmail.com
 *   3. Click verification link sent to that Gmail
 *   4. Settings → API Keys → Generate a New API Key → copy it
 *   5. Add to Render env:  BREVO_API_KEY=xkeysib-xxxxxxxxxxxx
 *   6. Add to Render env:  EMAIL_FROM_NAME=FoodCourt
 *   7. Add to Render env:  EMAIL_FROM=karthikeyaikreddy2003@gmail.com
 */

const BREVO_API_KEY  = process.env.BREVO_API_KEY;
const EMAIL_FROM     = process.env.EMAIL_FROM || 'karthikeyaikreddy2003@gmail.com';
const EMAIL_FROM_NAME = process.env.EMAIL_FROM_NAME || 'FoodCourt';

const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';

if (!BREVO_API_KEY) {
  console.error('❌ [Email] BREVO_API_KEY is not set. OTP emails will NOT be delivered.');
  console.error('   Get a free key at: https://app.brevo.com → Settings → API Keys');
}

/**
 * Verify Brevo config on startup.
 */
const verifyEmailConfig = async () => {
  if (!BREVO_API_KEY) {
    console.warn('⚠️  [Email] Skipping verification — BREVO_API_KEY not set.');
    return false;
  }
  if (BREVO_API_KEY.startsWith('xkeysib-') || BREVO_API_KEY.length > 20) {
    console.log(`✅ [Email] Brevo configured. Sending as: ${EMAIL_FROM_NAME} <${EMAIL_FROM}>`);
    return true;
  }
  console.error('❌ [Email] BREVO_API_KEY format looks invalid.');
  return false;
};

/**
 * Send OTP email via Brevo HTTP API.
 * @param {string} toEmail - Recipient email
 * @param {string} otp     - 6-digit OTP
 * @param {string} name    - Recipient name
 */
const sendOTPEmail = async (toEmail, otp, name = 'there') => {
  if (!BREVO_API_KEY) {
    throw new Error('Email service is not configured. Set BREVO_API_KEY in environment variables.');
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
            Use the OTP below to verify your email and complete your FoodCourt registration.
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

  console.log(`[Email] Sending OTP to ${toEmail} via Brevo...`);

  const response = await axios.post(
    BREVO_SEND_URL,
    {
      sender:      { name: EMAIL_FROM_NAME, email: EMAIL_FROM },
      to:          [{ email: toEmail, name }],
      subject:     `${otp} is your FoodCourt verification code`,
      htmlContent: htmlBody,
      textContent: `Your FoodCourt OTP is: ${otp}\nExpires in ${expiryMins} minutes. Do not share this code.`,
    },
    {
      headers: {
        'api-key':      BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept':       'application/json',
      },
      timeout: 15000, // 15s HTTP timeout
    }
  );

  console.log(`✅ [Email] OTP sent to ${toEmail}. Brevo messageId: ${response.data?.messageId}`);
  return response.data;
};

module.exports = { sendOTPEmail, verifyEmailConfig };
