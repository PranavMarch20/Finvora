import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Inbox,
  Users,
  FolderLock,
  Layers,
  CalendarClock,
  BarChart3,
  ShieldCheck,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  ExternalLink
} from 'lucide-react';
import './admin.css';
import { adminFetch, formatDateTime, setOnUnauthorized } from './api';
import AdminLogin from './AdminLogin';
import AdminDashboard from './AdminDashboard';
import RequestsManager from './RequestsManager';
import CustomersCRM from './CustomersCRM';
import DocumentsVault from './DocumentsVault';
import ServicesManager from './ServicesManager';
import TasksCalendar from './TasksCalendar';
import ReportsAnalytics from './ReportsAnalytics';
import AuditLogsViewer from './AuditLogsViewer';
import AdminSettings from './AdminSettings';

export default function AdminPortal({ onBackToSite }) {
  const [authState, setAuthState] = useState({ loading: true, admin: null, rolesCatalog: [] });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [targetRequestId, setTargetRequestId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [adminsList, setAdminsList] = useState([]);

  const handleUnauthorized = useCallback(() => {
    setAuthState({ loading: false, admin: null, rolesCatalog: [] });
  }, []);

  useEffect(() => {
    setOnUnauthorized(handleUnauthorized);
    return () => setOnUnauthorized(null);
  }, [handleUnauthorized]);

  const loadNotifications = useCallback(async (perms = []) => {
    if (!perms.includes('notifications:read')) return;
    try {
      const data = await adminFetch('/api/admin/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, []);

  const loadAdminsList = useCallback(async (perms = []) => {
    if (!perms.includes('admins:read')) return;
    try {
      const data = await adminFetch('/api/admin/users');
      setAdminsList(data.admins || []);
    } catch {
      // ignore
    }
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const data = await adminFetch('/api/admin/auth/me');
      setAuthState({ loading: false, admin: data.admin, rolesCatalog: data.rolesCatalog || [] });
      loadNotifications(data.admin?.permissions || []);
      loadAdminsList(data.admin?.permissions || []);
    } catch {
      setAuthState({ loading: false, admin: null, rolesCatalog: [] });
    }
  }, [loadNotifications, loadAdminsList]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const handleLoginSuccess = () => {
    checkSession();
  };

  const handleLogout = async () => {
    try {
      await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthState({ loading: false, admin: null, rolesCatalog: [] });
  };

  if (authState.loading) {
    return (
      <div className="adm-login-page">
        <div style={{ color: '#ffffff', fontSize: '0.95rem' }}>Verifying administrative session...</div>
      </div>
    );
  }

  if (!authState.admin) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} onBackToSite={onBackToSite} />;
  }

  const admin = authState.admin;
  const perms = admin.permissions || [];

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, perm: 'dashboard:read', group: 'Operations' },
    { id: 'requests', label: 'Service Requests', icon: Inbox, perm: 'requests:read', group: 'Operations' },
    { id: 'customers', label: 'Customers CRM', icon: Users, perm: 'customers:read', group: 'Operations' },
    { id: 'documents', label: 'Document Vault', icon: FolderLock, perm: 'documents:read', group: 'Operations' },
    { id: 'tasks', label: 'Tasks & Calendar', icon: CalendarClock, perm: 'tasks:read', group: 'Operations' },
    { id: 'services', label: 'Services & Forms', icon: Layers, perm: 'services:read', group: 'Catalogue' },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, perm: 'reports:read', group: 'Governance' },
    { id: 'audit', label: 'Audit Logs', icon: ShieldCheck, perm: 'audit:read', group: 'Governance' },
    { id: 'settings', label: 'Settings & Security', icon: Settings, perm: null, group: 'System' }
  ].filter((item) => !item.perm || perms.includes(item.perm));

  const currentNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  const openNotificationTarget = async (n) => {
    if (perms.includes('notifications:write') && !n.isRead) {
      await adminFetch(`/api/admin/notifications/${n.notificationId}/read`, { method: 'PATCH' }).catch(() => {});
      loadNotifications(perms);
    }
    setNotifOpen(false);
    if (n.linkSection === 'requests' && n.linkTargetId) {
      setTargetRequestId(n.linkTargetId);
      setActiveTab('requests');
    } else if (n.linkSection) {
      setActiveTab(n.linkSection);
    }
  };

  return (
    <div className="adm-shell">
      <div
        className={`adm-sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`adm-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="adm-sidebar-brand">
          <div className="adm-brand-lockup">
            <div className="adm-brand-mark">
              <svg width="20" height="20" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M13 12H35V17H19V22H31V27H19V36H13V12Z" fill="#091E16" />
                <rect x="27" y="31" width="9" height="5" rx="1.5" fill="#0F3325" />
              </svg>
            </div>
            <div>
              <div className="adm-brand-title">FINAXIS</div>
              <div className="adm-brand-sub">Operations Console</div>
            </div>
          </div>
          <button
            type="button"
            className="adm-mobile-menu-btn"
            style={{ background: 'transparent', border: 'none', color: '#fff' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav-list" aria-label="Admin Navigation">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            const prevGroup = idx > 0 ? navItems[idx - 1].group : null;
            return (
              <React.Fragment key={item.id}>
                {item.group !== prevGroup && <div className="adm-nav-group-label">{item.group}</div>}
                <button
                  type="button"
                  className={`adm-nav-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                >
                  <span className="adm-nav-btn-left">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="adm-sidebar-footer">
          <div className="adm-user-pill">
            <div className="adm-user-pill-name">{admin.name}</div>
            <div className="adm-user-pill-role">{admin.role.replace(/_/g, ' ').toUpperCase()}</div>
          </div>
          <button type="button" className="adm-nav-btn" onClick={onBackToSite}>
            <span className="adm-nav-btn-left">
              <ExternalLink size={15} />
              <span>Public Website</span>
            </span>
          </button>
          <button type="button" className="adm-nav-btn" onClick={handleLogout}>
            <span className="adm-nav-btn-left">
              <LogOut size={15} />
              <span>Sign Out</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="adm-page-title">{currentNav?.label || 'Admin Portal'}</h1>
              <div className="adm-page-subtitle">
                Protected Session • {admin.email} • {admin.twoFactorEnabled ? '2FA Protected' : 'Standard Auth'}
              </div>
            </div>
          </div>

          <div className="adm-topbar-actions">
            {perms.includes('notifications:read') && (
              <div className="adm-notif-wrap">
                <button
                  type="button"
                  className="adm-notif-bell"
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    loadNotifications(perms);
                  }}
                  aria-label="Notifications"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className="adm-notif-dot">{unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className="adm-notif-dropdown">
                    <div
                      style={{
                        padding: '10px 14px',
                        borderBottom: '1px solid #e5e8e6',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <strong style={{ fontSize: '0.84rem' }}>Notifications ({unreadCount} unread)</strong>
                      {perms.includes('notifications:write') && unreadCount > 0 && (
                        <button
                          type="button"
                          style={{ fontSize: '0.75rem', color: '#123d2b', fontWeight: 600 }}
                          onClick={async () => {
                            await adminFetch('/api/admin/notifications/read-all', { method: 'POST' });
                            loadNotifications(perms);
                          }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: 16, fontSize: '0.82rem', color: '#68726c' }}>No notifications yet.</div>
                      ) : (
                        notifications.slice(0, 15).map((n) => (
                          <button
                            key={n.notificationId}
                            type="button"
                            onClick={() => openNotificationTarget(n)}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '10px 14px',
                              borderBottom: '1px solid #f1f3f2',
                              background: n.isRead ? '#ffffff' : 'rgba(184, 224, 74, 0.14)'
                            }}
                          >
                            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#10271d' }}>{n.title}</div>
                            <div style={{ fontSize: '0.75rem', color: '#47504b', marginTop: 2 }}>{n.message}</div>
                            <div style={{ fontSize: '0.7rem', color: '#858f89', marginTop: 3 }}>{formatDateTime(n.createdAt)}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="adm-content">
          {activeTab === 'dashboard' && (
            <AdminDashboard onNavigate={setActiveTab} permissions={perms} />
          )}
          {activeTab === 'requests' && (
            <RequestsManager
              permissions={perms}
              admins={adminsList}
              initialTargetId={targetRequestId}
              onClearTarget={() => setTargetRequestId('')}
            />
          )}
          {activeTab === 'customers' && (
            <CustomersCRM
              permissions={perms}
              onOpenRequest={(refId) => {
                setTargetRequestId(refId);
                setActiveTab('requests');
              }}
            />
          )}
          {activeTab === 'documents' && <DocumentsVault permissions={perms} />}
          {activeTab === 'services' && <ServicesManager permissions={perms} />}
          {activeTab === 'tasks' && <TasksCalendar permissions={perms} admins={adminsList} />}
          {activeTab === 'reports' && <ReportsAnalytics permissions={perms} admins={adminsList} />}
          {activeTab === 'audit' && <AuditLogsViewer />}
          {activeTab === 'settings' && (
            <AdminSettings
              admin={admin}
              rolesCatalog={authState.rolesCatalog}
              permissions={perms}
              onAdminUpdated={(updated) => setAuthState((prev) => ({ ...prev, admin: updated }))}
              onRefreshAdmins={() => loadAdminsList(perms)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
