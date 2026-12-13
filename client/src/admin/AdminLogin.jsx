import React, { useState } from 'react';
import { Shield, Lock, KeyRound, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { adminFetch } from './api';

export default function AdminLogin({ onLoginSuccess, onBackToSite }) {
  const [view, setView] = useState('login'); // 'login' | '2fa' | 'forgot' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const data = await adminFetch('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (data.requires2FA) {
        setChallengeToken(data.challengeToken);
        setMessage(data.message);
        setView('2fa');
      } else {
        onLoginSuccess(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await adminFetch('/api/admin/auth/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({ challengeToken, code: twoFactorCode })
      });
      onLoginSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const data = await adminFetch('/api/admin/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setMessage(data.message);
      setView('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const data = await adminFetch('/api/admin/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token: resetToken, newPassword })
      });
      setMessage(data.message);
      setPassword('');
      setResetToken('');
      setNewPassword('');
      setView('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-login-page">
      <div className="adm-login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div className="adm-brand-mark">
            <svg width="22" height="22" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <path d="M13 12H35V17H19V22H31V27H19V36H13V12Z" fill="#091E16" />
              <rect x="27" y="31" width="9" height="5" rx="1.5" fill="#0F3325" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#091E16', letterSpacing: '0.06em' }}>
              FINAXIS Admin Portal
            </div>
            <div style={{ fontSize: '0.75rem', color: '#68726c', letterSpacing: '0.04em' }}>
              Restricted Advisory Operations Console
            </div>
          </div>
        </div>

        {error && (
          <div className="adm-alert adm-alert-err" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div className="adm-alert adm-alert-ok" role="status">
            <CheckCircle2 size={16} />
            <span>{message}</span>
          </div>
        )}

        {view === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="adm-field">
              <label htmlFor="adm-email">Administrator Email</label>
              <input
                id="adm-email"
                type="email"
                className="adm-input"
                placeholder="admin@finaxis.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="adm-field">
              <label htmlFor="adm-password">Password</label>
              <input
                id="adm-password"
                type="password"
                className="adm-input"
                placeholder="Enter administrator password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
              disabled={loading}
            >
              <Lock size={15} />
              <span>{loading ? 'Verifying Credentials...' : 'Sign In to Admin Portal'}</span>
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: '0.8rem' }}>
              <button
                type="button"
                style={{ color: '#123d2b', fontWeight: 600 }}
                onClick={() => {
                  setError('');
                  setMessage('');
                  setView('forgot');
                }}
              >
                Forgot password?
              </button>
              <button
                type="button"
                style={{ color: '#68726c' }}
                onClick={onBackToSite}
              >
                <ArrowLeft size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Public Website
              </button>
            </div>
          </form>
        )}

        {view === '2fa' && (
          <form onSubmit={handleVerify2FA}>
            <div className="adm-security-banner" style={{ marginBottom: 16 }}>
              <Shield size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Two-Factor Authentication is enabled for this account.
            </div>
            <div className="adm-field">
              <label htmlFor="adm-2fa">6-Digit TOTP Code or Backup Recovery Code</label>
              <input
                id="adm-2fa"
                type="text"
                className="adm-input"
                placeholder="123456 or ABCD-1234"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                required
                autoFocus
              />
            </div>
            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              style={{ width: '100%', padding: '11px 16px' }}
              disabled={loading}
            >
              <KeyRound size={15} />
              <span>{loading ? 'Verifying Code...' : 'Verify & Open Console'}</span>
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-outline"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => {
                setView('login');
                setTwoFactorCode('');
                setError('');
              }}
            >
              Back to Sign In
            </button>
          </form>
        )}

        {view === 'forgot' && (
          <form onSubmit={handleForgot}>
            <p style={{ fontSize: '0.84rem', color: '#47504b', marginBottom: 14 }}>
              Enter your registered administrator email to receive a one-time recovery token.
            </p>
            <div className="adm-field">
              <label htmlFor="adm-forgot-email">Administrator Email</label>
              <input
                id="adm-forgot-email"
                type="email"
                className="adm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              style={{ width: '100%', padding: '11px 16px' }}
              disabled={loading}
            >
              {loading ? 'Sending Recovery Token...' : 'Request Recovery Token'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: '0.8rem' }}>
              <button type="button" style={{ color: '#123d2b', fontWeight: 600 }} onClick={() => setView('reset')}>
                Already have a token?
              </button>
              <button type="button" style={{ color: '#68726c' }} onClick={() => setView('login')}>
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {view === 'reset' && (
          <form onSubmit={handleResetPassword}>
            <div className="adm-field">
              <label htmlFor="adm-reset-email">Administrator Email</label>
              <input
                id="adm-reset-email"
                type="email"
                className="adm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="adm-field">
              <label htmlFor="adm-reset-token">Recovery Token</label>
              <input
                id="adm-reset-token"
                type="text"
                className="adm-input"
                placeholder="Paste 32-char recovery token"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                required
              />
            </div>
            <div className="adm-field">
              <label htmlFor="adm-new-pass">New Password (8+ chars, upper, lower, digit)</label>
              <input
                id="adm-new-pass"
                type="password"
                className="adm-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              style={{ width: '100%', padding: '11px 16px' }}
              disabled={loading}
            >
              {loading ? 'Resetting Password...' : 'Set New Password'}
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-outline"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => setView('login')}
            >
              Back to Sign In
            </button>
          </form>
        )}

        <div
          style={{
            marginTop: 22,
            paddingTop: 14,
            borderTop: '1px solid #e5e8e6',
            fontSize: '0.73rem',
            color: '#68726c',
            textAlign: 'center'
          }}
        >
          Authorised Administrators Only • No Public Registration • All actions are audit logged.
        </div>
      </div>
    </div>
  );
}
