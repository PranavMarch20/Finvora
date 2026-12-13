import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck
} from 'lucide-react';
import useDialog from '../useDialog';
import { authClient } from '../lib/auth-client';

export default function AuthModal({
  isOpen,
  initialMode = 'signin',
  initialError = '',
  initialEmail = '',
  onClose,
  onAuthSuccess
}) {
  const [mode, setMode] = useState(initialMode); // 'signin' | 'otp' | 'signup' | 'verify' | 'reset'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [successMsg, setSuccessMsg] = useState('');
  const [authStatus, setAuthStatus] = useState({
    checked: false,
    googleAuth: false,
    emailOtp: true,
    emailVerificationRequired: false
  });

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    if (initialEmail) setEmail(initialEmail);
    setOtpSent(initialMode === 'verify');
    setOtpCode('');
    setResendCooldown(initialMode === 'verify' ? 30 : 0);
    setErrorMsg(initialError || '');
    setSuccessMsg('');
  }, [initialMode, initialError, initialEmail, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetch('/api/auth-status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAuthStatus({
          checked: true,
          googleAuth: Boolean(data.googleAuth),
          emailOtp: Boolean(data.emailOtp),
          emailVerificationRequired: Boolean(data.emailVerificationRequired)
        });
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus({
          checked: true,
          googleAuth: false,
          emailOtp: false,
          emailVerificationRequired: false
        });
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleClose = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setFullName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setOtpCode('');
    setOtpSent(false);
    setResendCooldown(0);
    onClose();
  };

  const dialogRef = useDialog(isOpen, handleClose);

  if (!isOpen) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setOtpSent(false);
    setOtpCode('');
    setResendCooldown(0);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const completeSignIn = (data, messageText) => {
    setSuccessMsg(messageText);
    setLoading(false);
    setTimeout(() => {
      handleClose();
      if (onAuthSuccess) onAuthSuccess(data);
    }, 650);
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await authClient.signUp.email({
        name: cleanName,
        email: cleanEmail,
        password,
        callbackURL: window.location.origin
      });

      if (error) {
        setErrorMsg(error.message || 'Unable to create your account. Please check your details and try again.');
        setLoading(false);
        return;
      }

      if (authStatus.emailVerificationRequired && !data?.token) {
        setMode('verify');
        setOtpSent(true);
        setResendCooldown(30);
        setPassword('');
        setConfirmPassword('');
        setSuccessMsg(`A 6-digit verification code has been sent to ${cleanEmail}. Enter it below to activate your account.`);
        setLoading(false);
        return;
      }

      completeSignIn(data, 'Account created successfully! Welcome to FINAXIS.');
    } catch (err) {
      setErrorMsg(err.message || 'An unexpected error occurred during registration.');
      setLoading(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await authClient.signIn.email({
        email: cleanEmail,
        password,
        callbackURL: window.location.origin
      });

      if (error) {
        if (error.code === 'EMAIL_NOT_VERIFIED' || error.status === 403) {
          const otpRes = await authClient.emailOtp.sendVerificationOtp({
            email: cleanEmail,
            type: 'email-verification'
          });
          setMode('verify');
          setOtpSent(true);
          setResendCooldown(30);
          setLoading(false);
          if (otpRes?.error) {
            setErrorMsg(otpRes.error.message || 'Please verify your email address before signing in.');
          } else {
            setSuccessMsg(`Your email is not verified yet. We sent a 6-digit verification code to ${cleanEmail}.`);
          }
          return;
        }
        setErrorMsg(error.message || 'Invalid email address or password.');
        setLoading(false);
        return;
      }

      completeSignIn(data, 'Welcome back! Signed in successfully.');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to complete sign in. Please try again.');
      setLoading(false);
    }
  };

  const handleSendOtp = async (e, overrideType = null) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    const flowType = overrideType || (mode === 'reset' ? 'forget-password' : mode === 'verify' ? 'email-verification' : 'sign-in');

    setLoading(true);
    try {
      let res;
      if (flowType === 'forget-password') {
        res = await authClient.emailOtp.requestPasswordReset({ email: cleanEmail });
      } else {
        res = await authClient.emailOtp.sendVerificationOtp({
          email: cleanEmail,
          type: flowType
        });
      }

      if (res?.error) {
        setErrorMsg(res.error.message || 'Unable to send verification email at the moment. Please try again shortly.');
        setLoading(false);
        return;
      }

      setOtpSent(true);
      setOtpCode('');
      setResendCooldown(30);
      setSuccessMsg(`A 6-digit verification code has been sent to ${cleanEmail}. It expires in 5 minutes.`);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to send verification code. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.replace(/\s+/g, '');
    if (cleanOtp.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await authClient.emailOtp.verifyEmail({
        email: cleanEmail,
        otp: cleanOtp
      });

      if (error) {
        setErrorMsg(error.message || 'Invalid or expired verification code. Please request a new code.');
        setLoading(false);
        return;
      }

      if (data?.token) {
        completeSignIn(data, 'Email verified! You are now signed in to FINAXIS.');
        return;
      }

      setOtpSent(false);
      setOtpCode('');
      setMode('signin');
      setLoading(false);
      setSuccessMsg('Email verified successfully! You can now sign in with your credentials.');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to verify email code. Please try again.');
      setLoading(false);
    }
  };

  const handleVerifyOtpSignIn = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.replace(/\s+/g, '');
    if (cleanOtp.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await authClient.signIn.emailOtp({
        email: cleanEmail,
        otp: cleanOtp,
        name: fullName.trim() || cleanEmail.split('@')[0]
      });

      if (error) {
        setErrorMsg(error.message || 'Invalid or expired OTP code. Please verify and try again.');
        setLoading(false);
        return;
      }

      completeSignIn(data, 'Verified! Signed in to your FINAXIS Client Portal.');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to verify OTP. Please try again.');
      setLoading(false);
    }
  };

  const handleResetPasswordWithOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.replace(/\s+/g, '');
    if (cleanOtp.length !== 6) {
      setErrorMsg('Please enter the 6-digit password reset code.');
      return;
    }
    if (!password || password.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.resetPassword({
        email: cleanEmail,
        otp: cleanOtp,
        password
      });

      if (error) {
        setErrorMsg(error.message || 'Invalid or expired reset code. Please request a fresh OTP.');
        setLoading(false);
        return;
      }

      setOtpSent(false);
      setOtpCode('');
      setPassword('');
      setConfirmPassword('');
      setMode('signin');
      setSuccessMsg('Password updated successfully! Sign in with your new password.');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to reset password right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setSocialLoading(true);

    try {
      await authClient.signIn.social(
        {
          provider: 'google',
          callbackURL: window.location.origin,
          errorCallbackURL: window.location.origin
        },
        {
          onError: (ctx) => {
            setSocialLoading(false);
            setErrorMsg(ctx.error?.message || 'Unable to continue with Google. Please try again or use your email.');
          }
        }
      );
    } catch (err) {
      setSocialLoading(false);
      setErrorMsg(err.message || 'Google sign-in could not be started. Please try again.');
    }
  };

  const headerTitle =
    mode === 'signup'
      ? 'Create Your FINAXIS Account'
      : mode === 'otp'
      ? 'Sign In with Email OTP'
      : mode === 'verify'
      ? 'Verify Your Email Address'
      : mode === 'reset'
      ? 'Reset Your Password'
      : 'Sign In to FINAXIS';

  const headerSubtitle =
    mode === 'signup'
      ? 'Register for coordinated accounting, taxation and advisory portal access.'
      : mode === 'otp'
      ? 'Secure one-time passcode authentication sent to your email address.'
      : mode === 'verify'
      ? 'Confirm your email ownership to protect your FINAXIS advisory profile.'
      : mode === 'reset'
      ? 'Verify your identity with a 6-digit code to set a new password.'
      : 'Access your advisory records, service requests and account controls.';

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div
        ref={dialogRef}
        className="modal-container auth-modal-container animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        tabIndex={-1}
      >
        <div className="modal-header auth-modal-header">
          <div className="modal-title-row">
            <div className="auth-brand-badge">
              <span>F</span>
            </div>
            <div>
              <h3 id="auth-modal-title" className="modal-title">
                {headerTitle}
              </h3>
              <p className="modal-subtitle">{headerSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="btn-close-modal"
            aria-label="Close dialog"
            data-dialog-autofocus
          >
            <X size={20} />
          </button>
        </div>

        <div className="auth-tab-bar" role="tablist" aria-label="Authentication methods">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin' || mode === 'reset'}
            className={`auth-tab-btn ${mode === 'signin' || mode === 'reset' ? 'active' : ''}`}
            onClick={() => switchMode('signin')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'otp'}
            className={`auth-tab-btn ${mode === 'otp' ? 'active' : ''}`}
            onClick={() => switchMode('otp')}
          >
            Email OTP
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup' || mode === 'verify'}
            className={`auth-tab-btn ${mode === 'signup' || mode === 'verify' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Create Account
          </button>
        </div>

        <div className="modal-body auth-modal-body">
          {authStatus.googleAuth && mode !== 'reset' && mode !== 'verify' && (
            <>
              <div className="auth-social-block">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={socialLoading || loading}
                  className="btn-google-social"
                >
                  {socialLoading ? (
                    <div className="auth-spinner mini" />
                  ) : (
                    <svg className="google-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>
              </div>

              <div className="auth-divider">
                <span className="divider-line"></span>
                <span className="divider-label">
                  {mode === 'otp' ? 'or authenticate with email OTP' : 'or with email & password'}
                </span>
                <span className="divider-line"></span>
              </div>
            </>
          )}

          {errorMsg && (
            <div className="auth-alert auth-alert-error animate-fade-in" role="alert">
              <AlertCircle size={18} className="alert-icon" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="auth-alert auth-alert-success animate-fade-in" role="status">
              <CheckCircle size={18} className="alert-icon" />
              <span>{successMsg}</span>
            </div>
          )}

          {(mode === 'signin' || mode === 'signup') && (
            <form onSubmit={mode === 'signin' ? handleSignIn : handleSignUp} className="auth-form">
              {mode === 'signup' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-name">
                    Full Name <span className="req-star">*</span>
                  </label>
                  <div className="input-with-icon">
                    <User size={16} className="input-icon" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      placeholder="e.g. Priya Sharma"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="form-input"
                      disabled={loading}
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="auth-email">
                  Email Address <span className="req-star">*</span>
                </label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-password">
                  Password <span className="req-star">*</span>
                </label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'signup' ? 8 : undefined}
                    placeholder={mode === 'signup' ? 'Min. 8 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="form-input"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="btn-toggle-password"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-confirm-password">
                    Confirm Password <span className="req-star">*</span>
                  </label>
                  <div className="input-with-icon">
                    <Lock size={16} className="input-icon" />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="form-input"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="btn-toggle-password"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signin' && (
                <div className="auth-inline-actions">
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={() => switchMode('otp')}
                  >
                    Sign in with Email OTP
                  </button>
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={() => switchMode('reset')}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || socialLoading}
                className="btn btn-gold btn-block auth-submit-btn"
              >
                {loading ? (
                  <>
                    <div className="auth-spinner" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signin' ? 'Sign In to Portal' : 'Create Client Account'}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {mode === 'otp' && (
            <form onSubmit={otpSent ? handleVerifyOtpSignIn : (e) => handleSendOtp(e, 'sign-in')} className="auth-form">
              {!otpSent ? (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-otp-email">
                      Email Address <span className="req-star">*</span>
                    </label>
                    <div className="input-with-icon">
                      <Mail size={16} className="input-icon" />
                      <input
                        id="auth-otp-email"
                        type="email"
                        required
                        placeholder="name@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="form-input"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-otp-name">
                      Full Name <span style={{ color: '#6b7280', fontWeight: 400 }}>(for first-time registration)</span>
                    </label>
                    <div className="input-with-icon">
                      <User size={16} className="input-icon" />
                      <input
                        id="auth-otp-name"
                        type="text"
                        placeholder="e.g. Priya Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="form-input"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="auth-no-verify-note">
                    <KeyRound size={14} className="note-icon" />
                    <span>
                      A 6-digit verification code valid for 5 minutes will be emailed to your inbox.
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || socialLoading}
                    className="btn btn-gold btn-block auth-submit-btn"
                  >
                    {loading ? (
                      <>
                        <div className="auth-spinner" />
                        <span>Sending Code...</span>
                      </>
                    ) : (
                      <>
                        <span>Send 6-Digit Verification Code</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-otp-code">
                      6-Digit Verification Code <span className="req-star">*</span>
                    </label>
                    <input
                      id="auth-otp-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      className="form-input auth-otp-input"
                      disabled={loading}
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || socialLoading}
                    className="btn btn-gold btn-block auth-submit-btn"
                  >
                    {loading ? (
                      <>
                        <div className="auth-spinner" />
                        <span>Verifying Code...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify &amp; Sign In</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <div className="auth-inline-actions" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="auth-inline-link"
                      disabled={resendCooldown > 0 || loading}
                      onClick={() => handleSendOtp(null, 'sign-in')}
                    >
                      {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
                    </button>
                    <button
                      type="button"
                      className="auth-inline-link"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode('');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                    >
                      Change email
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerifyEmailOtp} className="auth-form">
              <div className="auth-no-verify-note">
                <MailCheck size={15} className="note-icon" />
                <span>Verifying <strong>{email}</strong></span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-verify-code">
                  6-Digit Verification Code <span className="req-star">*</span>
                </label>
                <input
                  id="auth-verify-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  className="form-input auth-otp-input"
                  disabled={loading}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-gold btn-block auth-submit-btn"
              >
                {loading ? (
                  <>
                    <div className="auth-spinner" />
                    <span>Verifying Email...</span>
                  </>
                ) : (
                  <>
                    <span>Verify Email Address</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="auth-inline-actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="auth-inline-link"
                  disabled={resendCooldown > 0 || loading}
                  onClick={() => handleSendOtp(null, 'email-verification')}
                >
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
                </button>
                <button
                  type="button"
                  className="auth-inline-link"
                  onClick={() => switchMode('signin')}
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={otpSent ? handleResetPasswordWithOtp : (e) => handleSendOtp(e, 'forget-password')} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="auth-reset-email">
                  Registered Email Address <span className="req-star">*</span>
                </label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="auth-reset-email"
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input"
                    disabled={loading || otpSent}
                  />
                </div>
              </div>

              {otpSent && (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-reset-otp">
                      6-Digit Reset Code <span className="req-star">*</span>
                    </label>
                    <input
                      id="auth-reset-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      className="form-input auth-otp-input"
                      disabled={loading}
                      autoFocus
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-reset-pass">
                      New Password <span className="req-star">*</span>
                    </label>
                    <div className="input-with-icon">
                      <Lock size={16} className="input-icon" />
                      <input
                        id="auth-reset-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        placeholder="Min. 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="form-input"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="btn-toggle-password"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-reset-confirm">
                      Confirm New Password <span className="req-star">*</span>
                    </label>
                    <div className="input-with-icon">
                      <Lock size={16} className="input-icon" />
                      <input
                        id="auth-reset-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="form-input"
                        disabled={loading}
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-gold btn-block auth-submit-btn"
              >
                {loading ? (
                  <>
                    <div className="auth-spinner" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span>{otpSent ? 'Update Password' : 'Send Password Reset Code'}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="auth-inline-actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="auth-inline-link"
                  onClick={() => switchMode('signin')}
                >
                  Back to Sign In
                </button>
                {otpSent && (
                  <button
                    type="button"
                    className="auth-inline-link"
                    disabled={resendCooldown > 0 || loading}
                    onClick={() => handleSendOtp(null, 'forget-password')}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="auth-modal-footer-switch">
            {mode === 'signup' ? (
              <p>
                Already registered with FINAXIS?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="auth-switch-link"
                >
                  Sign In
                </button>
              </p>
            ) : (
              <p>
                New to FINAXIS Client Portal?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="auth-switch-link"
                >
                  Create an account
                </button>
              </p>
            )}
          </div>

          <div className="auth-privacy-badge">
            <ShieldCheck size={14} />
            <span>Encrypted Session Protection &bull; Private Client Advisory Desk</span>
          </div>
        </div>
      </div>
    </div>
  );
}
