import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  FileText,
  Shield,
  Lock,
  CheckCircle,
  AlertCircle,
  LogOut,
  Monitor,
  Eye,
  EyeOff,
  MailCheck
} from 'lucide-react';
import useDialog from '../useDialog';
import { authClient } from '../lib/auth-client';

export default function ClientAccountModal({
  isOpen,
  initialTab = 'requests',
  session,
  onClose,
  onOpenVerifyEmail,
  onOpenEnquiry,
  onSignOut
}) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'requests' | 'security'
  const [requests, setRequests] = useState([]);
  const [reqLoading, setReqLoading] = useState(false);
  const [reqError, setReqError] = useState('');

  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [revokeOthers, setRevokeOthers] = useState(true);
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [secError, setSecError] = useState('');
  const [secSuccess, setSecSuccess] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setReqError('');
    setSecError('');
    setSecSuccess('');
  }, [isOpen, initialTab]);

  const loadClientRequests = useCallback(async () => {
    setReqLoading(true);
    setReqError('');
    try {
      const res = await fetch('/api/client/requests', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) {
        setReqError(data.error || 'Unable to load your service requests.');
        setRequests([]);
      } else {
        setRequests(Array.isArray(data.requests) ? data.requests : []);
      }
    } catch {
      setReqError('Unable to reach the service desk right now.');
    } finally {
      setReqLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const { data } = await authClient.listSessions();
      setSessions(Array.isArray(data) ? data : []);
    } catch {
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !session?.user) return;
    if (activeTab === 'requests') loadClientRequests();
    if (activeTab === 'security') loadSessions();
  }, [isOpen, activeTab, session, loadClientRequests, loadSessions]);

  const dialogRef = useDialog(isOpen, onClose);
  if (!isOpen || !session?.user) return null;

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSecError('');
    setSecSuccess('');

    if (!currentPassword) {
      setSecError('Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setSecError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setSecError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: revokeOthers
      });

      if (error) {
        setSecError(error.message || 'Unable to update password. Please verify your current password.');
        setSavingPassword(false);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSecSuccess('Your password has been updated.');
      loadSessions();
    } catch (err) {
      setSecError(err.message || 'Password update failed.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setSecError('');
    setSecSuccess('');
    try {
      const { error } = await authClient.revokeOtherSessions();
      if (error) {
        setSecError(error.message || 'Could not sign out other devices.');
      } else {
        setSecSuccess('All other active sessions have been signed out.');
        loadSessions();
      }
    } catch {
      setSecError('Unable to revoke sessions right now.');
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="modal-container client-account-modal animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-account-title"
        tabIndex={-1}
      >
        <div className="modal-header auth-modal-header">
          <div className="modal-title-row">
            <div className="auth-brand-badge">
              <span>{(session.user.name || session.user.email || 'F').charAt(0).toUpperCase()}</span>
            </div>
            <div>
              <h3 id="client-account-title" className="modal-title">
                {session.user.name || 'Client Account'}
              </h3>
              <p className="modal-subtitle">{session.user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-close-modal"
            aria-label="Close dialog"
            data-dialog-autofocus
          >
            <X size={20} />
          </button>
        </div>

        <div className="auth-tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requests'}
            className={`auth-tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            <FileText size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            My Service Requests
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'security'}
            className={`auth-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <Shield size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
            Account &amp; Security
          </button>
        </div>

        <div className="modal-body auth-modal-body">
          {activeTab === 'requests' && (
            <div>
              {reqError && (
                <div className="auth-alert auth-alert-error" role="alert">
                  <AlertCircle size={16} />
                  <span>{reqError}</span>
                </div>
              )}

              {reqLoading ? (
                <p className="account-empty-note">Loading your service requests...</p>
              ) : requests.length === 0 ? (
                <div className="account-empty-card">
                  <p>No service enquiries have been recorded under <strong>{session.user.email}</strong> yet.</p>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => {
                      onClose();
                      if (onOpenEnquiry) onOpenEnquiry();
                    }}
                  >
                    Submit New Request
                  </button>
                </div>
              ) : (
                <div className="client-req-list">
                  {requests.map((item) => (
                    <div key={item.referenceId} className="client-req-card">
                      <div className="client-req-top">
                        <span className="client-req-ref">{item.referenceId}</span>
                        <span className="client-req-status">{item.status}</span>
                      </div>
                      <div className="client-req-title">{item.serviceRequired}</div>
                      <div className="client-req-meta">
                        <span>{item.businessType}</span>
                        <span>&bull;</span>
                        <span>Submitted {formatDate(item.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'security' && (
            <div className="client-sec-stack">
              <div className="client-sec-status-box">
                <div>
                  <div className="sec-box-title">Email Verification</div>
                  <div className="sec-box-sub">{session.user.email}</div>
                </div>
                {session.user.emailVerified ? (
                  <span className="dropdown-verified-pill">
                    <MailCheck size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                    Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => {
                      onClose();
                      if (onOpenVerifyEmail) onOpenVerifyEmail(session.user.email);
                    }}
                  >
                    Verify Email
                  </button>
                )}
              </div>

              {secError && (
                <div className="auth-alert auth-alert-error" role="alert">
                  <AlertCircle size={16} />
                  <span>{secError}</span>
                </div>
              )}
              {secSuccess && (
                <div className="auth-alert auth-alert-success" role="status">
                  <CheckCircle size={16} />
                  <span>{secSuccess}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="auth-form">
                <div className="sec-box-heading">Update Password</div>
                <div className="form-group">
                  <label className="form-label" htmlFor="sec-cur-pass">Current Password</label>
                  <div className="input-with-icon">
                    <Lock size={15} className="input-icon" />
                    <input
                      id="sec-cur-pass"
                      type={showPasswords ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      disabled={savingPassword}
                    />
                    <button
                      type="button"
                      className="btn-toggle-password"
                      onClick={() => setShowPasswords(!showPasswords)}
                      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                      tabIndex={-1}
                    >
                      {showPasswords ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="sec-new-pass">New Password (min. 8 characters)</label>
                  <div className="input-with-icon">
                    <Lock size={15} className="input-icon" />
                    <input
                      id="sec-new-pass"
                      type={showPasswords ? 'text' : 'password'}
                      className="form-input"
                      minLength={8}
                      placeholder="New password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={savingPassword}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="sec-conf-pass">Confirm New Password</label>
                  <div className="input-with-icon">
                    <Lock size={15} className="input-icon" />
                    <input
                      id="sec-conf-pass"
                      type={showPasswords ? 'text' : 'password'}
                      className="form-input"
                      minLength={8}
                      placeholder="Confirm new password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      disabled={savingPassword}
                    />
                  </div>
                </div>

                <label className="sec-checkbox-row">
                  <input
                    type="checkbox"
                    checked={revokeOthers}
                    onChange={(e) => setRevokeOthers(e.target.checked)}
                  />
                  <span>Sign out all other devices when updating password</span>
                </label>

                <button type="submit" disabled={savingPassword} className="btn btn-forest btn-block btn-sm">
                  {savingPassword ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>

              <div className="client-sec-sessions">
                <div className="sec-sessions-head">
                  <div className="sec-box-heading" style={{ marginBottom: 0 }}>
                    <Monitor size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
                    Active Sessions ({sessionsLoading ? '…' : sessions.length})
                  </div>
                  {sessions.length > 1 && (
                    <button
                      type="button"
                      className="auth-inline-link"
                      onClick={handleRevokeOtherSessions}
                    >
                      Sign out other devices
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-outline-dark btn-block btn-sm"
                onClick={() => {
                  onClose();
                  if (onSignOut) onSignOut();
                }}
              >
                <LogOut size={15} />
                <span>Sign Out of Client Portal</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
