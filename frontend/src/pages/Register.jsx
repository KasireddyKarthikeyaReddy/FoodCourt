import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiPhone, FiEye, FiEyeOff, FiArrowLeft, FiCheck, FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import toast from 'react-hot-toast';
import './Auth.css';
import './Register.css';

/* ── Step 1: Registration Form ── */
const SignupForm = ({ onOTPSent }) => {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer', phone: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/auth/send-otp', { email: form.email, name: form.name });
      if (data.success) {
        toast.success('OTP sent to your email!');
        onOTPSent(form);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="auth-brand">🍽️</div>
      <h1>Create Account</h1>
      <p className="auth-sub">Join FoodCourt today</p>

      <form onSubmit={handleSendOTP} className="auth-form">
        <div className="form-group">
          <label className="form-label">Full Name <span className="required">*</span></label>
          <div className="input-icon-wrap">
            <FiUser className="input-icon" />
            <input
              id="reg-name" type="text"
              className="form-input input-with-icon"
              placeholder="Your full name"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Email Address <span className="required">*</span></label>
          <div className="input-icon-wrap">
            <FiMail className="input-icon" />
            <input
              id="reg-email" type="email"
              className="form-input input-with-icon"
              placeholder="you@email.com"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number</label>
          <div className="input-icon-wrap">
            <FiPhone className="input-icon" />
            <input
              id="reg-phone" type="tel"
              className="form-input input-with-icon"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Password <span className="required">*</span></label>
          <div className="input-icon-wrap">
            <FiLock className="input-icon" />
            <input
              id="reg-password"
              type={showPw ? 'text' : 'password'}
              className="form-input input-with-icon input-with-right"
              placeholder="Min. 6 characters"
              value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              required minLength={6}
            />
            <button type="button" className="input-right-btn" onClick={() => setShowPw(!showPw)}>
              {showPw ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
          {form.password && (
            <PasswordStrength password={form.password} />
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Account Type</label>
          <div className="role-selector">
            {[
              { value: 'customer', label: '🛒 Customer', desc: 'Browse & order food' },
              { value: 'vendor', label: '🏪 Vendor', desc: 'Manage a restaurant' },
            ].map(r => (
              <label key={r.value} className={`role-option ${form.role === r.value ? 'active' : ''}`}>
                <input type="radio" name="role" value={r.value} checked={form.role === r.value}
                  onChange={() => setForm(p => ({ ...p, role: r.value }))} />
                <span className="role-label">{r.label}</span>
                <span className="role-desc">{r.desc}</span>
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
          {loading ? (
            <><span className="btn-spinner" /> Sending OTP...</>
          ) : (
            <>Send Verification Code →</>
          )}
        </button>
      </form>

      <p className="auth-switch">Already have an account? <Link to="/login">Sign In</Link></p>
    </>
  );
};

/* ── Step 2: OTP Verification ── */
const OTPVerification = ({ formData, onVerified, onBack }) => {
  const OTP_LENGTH = 6;
  const COOLDOWN_SECS = 60;

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(COOLDOWN_SECS);
  const [error, setError] = useState('');
  const inputsRef = useRef([]);

  // Start cooldown timer on mount
  useEffect(() => {
    const interval = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Focus first input on mount
  useEffect(() => { inputsRef.current[0]?.focus(); }, []);

  const otpString = otp.join('');

  const handleChange = (index, value) => {
    // Only accept single digit
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    setError('');

    // Auto-advance
    if (digit && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        inputsRef.current[index - 1]?.focus();
      }
      const newOtp = [...otp];
      newOtp[index] = '';
      setOtp(newOtp);
    }
    if (e.key === 'ArrowLeft' && index > 0) inputsRef.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) inputsRef.current[index + 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    const newOtp = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((d, i) => { newOtp[i] = d; });
    setOtp(newOtp);
    inputsRef.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = async () => {
    if (otpString.length < OTP_LENGTH) {
      setError('Please enter the complete 6-digit OTP');
      return;
    }
    setVerifying(true);
    setError('');
    try {
      const { data } = await API.post('/auth/verify-otp', { email: formData.email, otp: otpString });
      if (data.success) {
        onVerified(data.verificationToken);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'OTP verification failed';
      setError(msg);
      // Shake + clear on wrong OTP
      setOtp(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    setError('');
    setOtp(Array(OTP_LENGTH).fill(''));
    try {
      const { data } = await API.post('/auth/send-otp', { email: formData.email, name: formData.name });
      if (data.success) {
        toast.success('New OTP sent to your email!');
        setCooldown(COOLDOWN_SECS);
        // Restart timer
        const interval = setInterval(() => {
          setCooldown(prev => {
            if (prev <= 1) { clearInterval(interval); return 0; }
            return prev - 1;
          });
        }, 1000);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to resend OTP';
      toast.error(msg);
    } finally {
      setResending(false);
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    }
  };

  const maskedEmail = formData.email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '•'.repeat(Math.min(b.length, 5)) + c);

  return (
    <>
      <button className="otp-back-btn" onClick={onBack}>
        <FiArrowLeft size={16} /> Back
      </button>

      <div className="otp-header">
        <div className="otp-icon-wrap">📧</div>
        <h1>Verify Your Email</h1>
        <p className="auth-sub">
          We sent a 6-digit code to<br />
          <strong className="otp-email">{maskedEmail}</strong>
        </p>
      </div>

      {/* 6-box OTP input */}
      <div className="otp-inputs" onPaste={handlePaste}>
        {otp.map((digit, i) => (
          <input
            key={i}
            ref={el => inputsRef.current[i] = el}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            className={`otp-box ${digit ? 'otp-box--filled' : ''} ${error ? 'otp-box--error' : ''}`}
            aria-label={`OTP digit ${i + 1}`}
            autoComplete="one-time-code"
          />
        ))}
      </div>

      {error && (
        <div className="otp-error">
          <span>⚠️</span> {error}
        </div>
      )}

      <button
        className="btn btn-primary otp-verify-btn"
        onClick={handleVerify}
        disabled={verifying || otpString.length < OTP_LENGTH}
      >
        {verifying ? (
          <><span className="btn-spinner" /> Verifying...</>
        ) : (
          <><FiCheck size={16} /> Verify & Create Account</>
        )}
      </button>

      {/* Resend */}
      <div className="otp-resend">
        <span>Didn't receive the code?</span>
        <button
          className={`otp-resend-btn ${cooldown > 0 ? 'disabled' : ''}`}
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
        >
          {resending ? (
            <FiRefreshCw size={13} className="spin" />
          ) : cooldown > 0 ? (
            <>Resend in {cooldown}s</>
          ) : (
            <>Resend OTP</>
          )}
        </button>
      </div>

      <div className="otp-expiry">
        Code expires in <strong>5 minutes</strong> · Check spam folder if not received
      </div>
    </>
  );
};

/* ── Step 3: Success ── */
const SuccessScreen = () => (
  <div className="otp-success-screen">
    <div className="otp-success-icon">✅</div>
    <h2>Account Created!</h2>
    <p>Redirecting you to FoodCourt...</p>
    <div className="otp-success-bar"><div className="otp-success-bar-fill" /></div>
  </div>
);

/* ── Password Strength Indicator ── */
const PasswordStrength = ({ password }) => {
  const checks = [
    { label: 'At least 6 characters', ok: password.length >= 6 },
    { label: 'Contains a number', ok: /\d/.test(password) },
    { label: 'Contains uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Contains special char', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter(c => c.ok).length;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#ef476f', '#ffd166', '#06d6a0', '#06d6a0'];

  return (
    <div className="pw-strength">
      <div className="pw-bars">
        {[1,2,3,4].map(i => (
          <div key={i} className="pw-bar" style={{ background: i <= score ? colors[score] : 'var(--border)' }} />
        ))}
      </div>
      {score > 0 && <span className="pw-label" style={{ color: colors[score] }}>{labels[score]}</span>}
    </div>
  );
};

/* ── Main Register Component ── */
const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = form, 2 = otp, 3 = success
  const [formData, setFormData] = useState(null);

  const handleOTPSent = (data) => {
    setFormData(data);
    setStep(2);
  };

  const handleVerified = async (verificationToken) => {
    try {
      const result = await register(
        formData.name, formData.email, formData.password,
        formData.role, formData.phone, verificationToken
      );
      if (result.success) {
        setStep(3);
        setTimeout(() => {
          if (result.role === 'vendor') navigate('/vendor');
          else navigate('/');
        }, 1800);
      } else {
        toast.error(result.message || 'Registration failed');
        setStep(2);
      }
    } catch {
      toast.error('Registration failed. Please try again.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      {/* Step Indicators */}
      {step < 3 && (
        <div className="reg-steps">
          {['Details', 'Verify', 'Done'].map((label, i) => (
            <div key={i} className={`reg-step ${step > i ? 'done' : ''} ${step === i + 1 ? 'active' : ''}`}>
              <div className="reg-step-num">{step > i + 1 ? '✓' : i + 1}</div>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}

      <div className={`auth-card animate-scale-in ${step === 2 ? 'auth-card--otp' : ''}`}>
        {step === 1 && <SignupForm onOTPSent={handleOTPSent} />}
        {step === 2 && (
          <OTPVerification
            formData={formData}
            onVerified={handleVerified}
            onBack={() => setStep(1)}
          />
        )}
        {step === 3 && <SuccessScreen />}
      </div>
    </div>
  );
};

export default Register;
