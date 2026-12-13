import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Key, Users, Building2, Bell, CheckCircle2, AlertCircle, Plus, Copy } from 'lucide-react';
import { adminFetch, formatDateTime } from './api';

export default function AdminSettings({ admin, rolesCatalog = [], permissions = [], onAdminUpdated, onRefreshAdmins }) {
  const canReadSettings = permissions.includes('settings:read');
  const canWriteSettings = permissions.includes('settings:write');
  const canReadAdmins = permissions.includes('admins:read');
  const canWriteAdmins = permissions.includes('admins:write');

  const [tab, setTab] = useState(canReadSettings ? 'business' : 'security');
  const [settings, setSettings] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Profile & password
  const [profile, setProfile] = useState({ name: admin?.name || '', phone: admin?.phone || '', designation: admin?.designation || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  // 2FA
  const [twoFaSetup, setTwoFaSetup] = useState(null);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [disablePw, setDisablePw] = useState('');
  const [disableCode, setDisableCode] = useState('');

  // New Admin User
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'service_executive',
    designation: ''
  });

  const loadSettingsData = useCallback(async () => {
    try {
      const tasks = [adminFetch('/api/admin/sessions')];
      if (canReadSettings) tasks.push(adminFetch('/api/admin/settings'));
      if (canReadAdmins) tasks.push(adminFetch('/api/admin/users'));

      const results = await Promise.all(tasks);
      setSessions(results[0].sessions || []);
      let idx = 1;
      if (canReadSettings) {
        setSettings(results[idx].settings);
        idx++;
      }
      if (canReadAdmins) {
        setAdminUsers(results[idx].admins || []);
      }
    } catch (e) {
      setErr(e.message);
    }
  }, [canReadSettings, canReadAdmins]);

  useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings)
      });
      setSettings(data.settings);
      setMsg('Website & business settings updated.');
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch('/api/admin/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(profile)
      });
      if (onAdminUpdated) onAdminUpdated(data.admin);
      setMsg('Administrator profile updated.');
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch('/api/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(passwords)
      });
      setPasswords({ currentPassword: '', newPassword: '' });
      setMsg(data.message);
      loadSettingsData();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleSetup2FA = async () => {
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch('/api/admin/auth/2fa/setup', { method: 'POST' });
      setTwoFaSetup(data);
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleEnable2FA = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch('/api/admin/auth/2fa/enable', {
        method: 'POST',
        body: JSON.stringify({ code: twoFaCode })
      });
      setBackupCodes(data.backupCodes || []);
      setTwoFaSetup(null);
      setTwoFaCode('');
      setMsg(data.message);
      const me = await adminFetch('/api/admin/auth/me');
      if (onAdminUpdated) onAdminUpdated(me.admin);
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch('/api/admin/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ password: disablePw, code: disableCode })
      });
      setDisablePw('');
      setDisableCode('');
      setMsg(data.message);
      const me = await adminFetch('/api/admin/auth/me');
      if (onAdminUpdated) onAdminUpdated(me.admin);
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUser)
      });
      setNewUser({ name: '', email: '', password: '', role: 'service_executive', designation: '' });
      setMsg('New administrator account created.');
      loadSettingsData();
      if (onRefreshAdmins) onRefreshAdmins();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleUpdateAdminUser = async (adminId, payload) => {
    setErr('');
    setMsg('');
    try {
      await adminFetch(`/api/admin/users/${adminId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      setMsg('Administrator account updated.');
      loadSettingsData();
      if (onRefreshAdmins) onRefreshAdmins();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-tabs">
        {canReadSettings && (
          <button type="button" className={`adm-tab ${tab === 'business' ? 'active' : ''}`} onClick={() => setTab('business')}>
            <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Website & Business Settings
          </button>
        )}
        {canReadSettings && (
          <button type="button" className={`adm-tab ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
            <Bell size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Notification Preferences
          </button>
        )}
        <button type="button" className={`adm-tab ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>
          <Key size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          My Profile, Password & 2FA
        </button>
        {canReadAdmins && (
          <button type="button" className={`adm-tab ${tab === 'admins' ? 'active' : ''}`} onClick={() => setTab('admins')}>
            <Users size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Admin Users & Roles
          </button>
        )}
      </div>

      {err && <div className="adm-alert adm-alert-err"><AlertCircle size={15} /><span>{err}</span></div>}
      {msg && <div className="adm-alert adm-alert-ok"><CheckCircle2 size={15} /><span>{msg}</span></div>}

      {tab === 'business' && settings && (
        <form onSubmit={handleSaveSettings} className="adm-card">
          <h3 className="adm-card-title" style={{ marginBottom: 14 }}>Website, Branding & Contact Configuration</h3>
          <div className="adm-grid-2">
            <div className="adm-field">
              <label>Firm Name</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.firmName || ''} onChange={(e) => setSettings({ ...settings, firmName: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Subtitle</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.firmSubtitle || ''} onChange={(e) => setSettings({ ...settings, firmSubtitle: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Official Email (shown on website contact)</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.contactEmail || ''} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} placeholder="advisory@finaxis.in" />
            </div>
            <div className="adm-field">
              <label>Phone / WhatsApp</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.contactPhone || ''} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} placeholder="+91 ..." />
            </div>
            <div className="adm-field">
              <label>Business Hours</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.businessHours || ''} onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })} placeholder="Mon – Sat: 9:30 AM – 6:30 PM" />
            </div>
            <div className="adm-field">
              <label>Service Area</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.serviceArea || ''} onChange={(e) => setSettings({ ...settings, serviceArea: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Registered Office Address</label>
              <input className="adm-input" disabled={!canWriteSettings} value={settings.registeredAddress || ''} onChange={(e) => setSettings({ ...settings, registeredAddress: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Admin Session Timeout (Hours)</label>
              <input type="number" min={1} max={72} className="adm-input" disabled={!canWriteSettings} value={settings.sessionExpiryHours || 8} onChange={(e) => setSettings({ ...settings, sessionExpiryHours: Number(e.target.value) })} />
            </div>
          </div>
          <div className="adm-field">
            <label>Auto-Acknowledgement Message (shown after visitor submits form)</label>
            <textarea rows={2} className="adm-textarea" disabled={!canWriteSettings} value={settings.autoAcknowledgeMessage || ''} onChange={(e) => setSettings({ ...settings, autoAcknowledgeMessage: e.target.value })} />
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.85rem', marginBottom: 14 }}>
            <input type="checkbox" disabled={!canWriteSettings} checked={settings.enquiryEnabled !== false} onChange={(e) => setSettings({ ...settings, enquiryEnabled: e.target.checked })} />
            Accept public consultation & service enquiry submissions
          </label>
          {canWriteSettings && <button type="submit" className="adm-btn adm-btn-primary">Save Business Settings</button>}
        </form>
      )}

      {tab === 'notifications' && settings && (
        <form onSubmit={handleSaveSettings} className="adm-card">
          <h3 className="adm-card-title" style={{ marginBottom: 14 }}>Administrative & Customer Email Notification Preferences</h3>
          <div className="adm-grid-2">
            <div className="adm-field">
              <label>Admin Alert Recipient Email (requires SMTP in .env)</label>
              <input
                type="email"
                className="adm-input"
                disabled={!canWriteSettings}
                value={settings.notifications?.alertEmailRecipient || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...(settings.notifications || {}), alertEmailRecipient: e.target.value }
                  })
                }
              />
            </div>
            <div className="adm-field">
              <label>Deadline Reminder Window (Hours before due)</label>
              <input
                type="number"
                className="adm-input"
                disabled={!canWriteSettings}
                value={settings.notifications?.deadlineReminderHours || 24}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...(settings.notifications || {}), deadlineReminderHours: Number(e.target.value) }
                  })
                }
              />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16, fontSize: '0.85rem' }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                disabled={!canWriteSettings}
                checked={settings.notifications?.emailOnNewRequest !== false}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...(settings.notifications || {}), emailOnNewRequest: e.target.checked }
                  })
                }
              />
              Email admin desk on new service request / contact enquiry
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                disabled={!canWriteSettings}
                checked={settings.notifications?.customerAutoAckEmail !== false}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...(settings.notifications || {}), customerAutoAckEmail: e.target.checked }
                  })
                }
              />
              Send customer acknowledgement email upon submission (when SMTP is configured)
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                disabled={!canWriteSettings}
                checked={settings.notifications?.overdueTaskAlerts !== false}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notifications: { ...(settings.notifications || {}), overdueTaskAlerts: e.target.checked }
                  })
                }
              />
              Highlight overdue follow-up & deadline alerts
            </label>
          </div>
          {canWriteSettings && <button type="submit" className="adm-btn adm-btn-primary">Save Notification Settings</button>}
        </form>
      )}

      {tab === 'security' && (
        <div className="adm-grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <form onSubmit={handleSaveProfile} className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Administrator Profile</h3>
              <div className="adm-field">
                <label>Name</label>
                <input className="adm-input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
              </div>
              <div className="adm-field">
                <label>Designation</label>
                <input className="adm-input" value={profile.designation} onChange={(e) => setProfile({ ...profile, designation: e.target.value })} />
              </div>
              <div className="adm-field">
                <label>Phone</label>
                <input className="adm-input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Update Profile</button>
            </form>

            <form onSubmit={handleChangePassword} className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Change Password</h3>
              <div className="adm-field">
                <label>Current Password</label>
                <input type="password" className="adm-input" required value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
              </div>
              <div className="adm-field">
                <label>New Password (8+ chars, upper, lower, digit)</label>
                <input type="password" className="adm-input" required value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
              </div>
              <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Change Password</button>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="adm-card">
              <div className="adm-card-head">
                <h3 className="adm-card-title">
                  <Shield size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Two-Factor Authentication (TOTP)
                </h3>
                <span className={`adm-badge ${admin?.twoFactorEnabled ? 'adm-badge-green' : 'adm-badge-amber'}`}>
                  {admin?.twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
                </span>
              </div>

              {!admin?.twoFactorEnabled ? (
                <>
                  {!twoFaSetup ? (
                    <div>
                      <p style={{ fontSize: '0.83rem', color: '#47504b', marginBottom: 12 }}>
                        Protect your administrator account with Google Authenticator, Microsoft Authenticator, or Authy.
                      </p>
                      <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" onClick={handleSetup2FA}>
                        Set Up 2FA Authenticator
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleEnable2FA} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="adm-security-banner">
                        <div><strong>Manual Setup Key (Base32):</strong></div>
                        <div style={{ fontFamily: 'monospace', fontSize: '0.92rem', marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span>{twoFaSetup.secret}</span>
                          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => navigator.clipboard?.writeText(twoFaSetup.secret)}>
                            <Copy size={12} />
                          </button>
                        </div>
                        <div style={{ fontSize: '0.73rem', marginTop: 6, wordBreak: 'break-all' }}>
                          URI: {twoFaSetup.otpauthUrl}
                        </div>
                      </div>
                      <div className="adm-field">
                        <label>Enter 6-digit verification code from app</label>
                        <input className="adm-input" placeholder="123456" required value={twoFaCode} onChange={(e) => setTwoFaCode(e.target.value)} />
                      </div>
                      <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Verify & Enable 2FA</button>
                    </form>
                  )}
                </>
              ) : (
                <form onSubmit={handleDisable2FA} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <p style={{ fontSize: '0.82rem', color: '#47504b' }}>
                    2FA is active. To disable it, confirm your password and current authenticator/backup code.
                  </p>
                  <input type="password" className="adm-input" placeholder="Current password" required value={disablePw} onChange={(e) => setDisablePw(e.target.value)} />
                  <input className="adm-input" placeholder="6-digit TOTP or backup code" required value={disableCode} onChange={(e) => setDisableCode(e.target.value)} />
                  <button type="submit" className="adm-btn adm-btn-danger adm-btn-sm">Disable 2FA</button>
                </form>
              )}

              {backupCodes.length > 0 && (
                <div className="adm-note-box" style={{ marginTop: 12 }}>
                  <strong>Save These One-Time Recovery Backup Codes (shown once):</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 4, marginTop: 6, fontFamily: 'monospace' }}>
                    {backupCodes.map((c) => <span key={c}>{c}</span>)}
                  </div>
                </div>
              )}
            </div>

            <div className="adm-card">
              <div className="adm-card-head">
                <h3 className="adm-card-title">Active Sessions ({sessions.length})</h3>
                <button
                  type="button"
                  className="adm-btn adm-btn-outline adm-btn-sm"
                  onClick={async () => {
                    await adminFetch('/api/admin/sessions/revoke-others', { method: 'POST' });
                    setMsg('Signed out all other sessions.');
                    loadSettingsData();
                  }}
                >
                  Revoke Other Sessions
                </button>
              </div>
              {sessions.map((s) => (
                <div key={s.sessionId} style={{ fontSize: '0.78rem', padding: '8px 0', borderBottom: '1px solid #f1f3f2' }}>
                  <div>
                    <strong>{s.isCurrent ? 'Current Session' : s.sessionId}</strong> • Expires {formatDateTime(s.expiresAt)}
                  </div>
                  <div style={{ color: '#68726c' }}>{s.ipAddress || 'localhost'} • Last seen {formatDateTime(s.lastSeenAt)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'admins' && canReadAdmins && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {canWriteAdmins && (
            <form onSubmit={handleCreateAdmin} className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Create New Administrator Account</h3>
              <div className="adm-grid-3">
                <div className="adm-field">
                  <label>Full Name *</label>
                  <input className="adm-input" required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Email *</label>
                  <input type="email" className="adm-input" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Initial Password *</label>
                  <input type="password" className="adm-input" required value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Min 8 chars, Aa1" />
                </div>
                <div className="adm-field">
                  <label>Role *</label>
                  <select className="adm-select" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                    {rolesCatalog.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </div>
                <div className="adm-field">
                  <label>Designation</label>
                  <input className="adm-input" value={newUser.designation} onChange={(e) => setNewUser({ ...newUser, designation: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">
                <Plus size={14} />
                <span>Create Administrator</span>
              </button>
            </form>
          )}

          <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="adm-table-wrap" style={{ border: 'none' }}>
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Administrator</th>
                    <th>Role</th>
                    <th>2FA</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((u) => (
                    <tr key={u.adminId}>
                      <td>
                        <strong>{u.name}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#68726c' }}>{u.email}</div>
                        <div style={{ fontSize: '0.72rem', color: '#858f89' }}>{u.designation}</div>
                      </td>
                      <td>
                        {canWriteAdmins && u.adminId !== admin.adminId ? (
                          <select className="adm-select" value={u.role} onChange={(e) => handleUpdateAdminUser(u.adminId, { role: e.target.value })}>
                            {rolesCatalog.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                          </select>
                        ) : (
                          <span className="adm-badge adm-badge-forest">{u.role}</span>
                        )}
                      </td>
                      <td>
                        <span className={`adm-badge ${u.twoFactorEnabled ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                          {u.twoFactorEnabled ? '2FA On' : 'Off'}
                        </span>
                      </td>
                      <td>
                        <span className={`adm-badge ${u.isActive ? 'adm-badge-green' : 'adm-badge-red'}`}>
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td>{formatDateTime(u.lastLoginAt)}</td>
                      <td>
                        {canWriteAdmins && u.adminId !== admin.adminId && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className={`adm-btn adm-btn-sm ${u.isActive ? 'adm-btn-danger' : 'adm-btn-primary'}`}
                              onClick={() => handleUpdateAdminUser(u.adminId, { isActive: !u.isActive })}
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              className="adm-btn adm-btn-outline adm-btn-sm"
                              onClick={() => {
                                const np = window.prompt(`Enter temporary new password for ${u.email} (8+ chars, upper, lower, digit):`);
                                if (np) handleUpdateAdminUser(u.adminId, { newPassword: np });
                              }}
                            >
                              Reset Password
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
