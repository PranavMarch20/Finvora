import { getEffectivePermissions, hasPermission } from '../config/roles.js';
import { parseCookies, sha256, verifySignedSessionCookieValue } from '../services/security.js';
import { createId, stores } from '../services/storage.js';

export const ADMIN_COOKIE_NAME = 'finovara_admin_sid';

export function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '';
}

export async function recordAuditLog({
  admin = null,
  action,
  targetType = '',
  targetId = '',
  targetLabel = '',
  details = '',
  metadata = null,
  req = null
}) {
  try {
    await stores.auditLogs.create({
      auditId: createId('AUD'),
      actorId: admin?.adminId || 'anonymous',
      actorEmail: admin?.email || '',
      actorName: admin?.name || 'System / Unauthenticated',
      actorRole: admin?.role || '',
      action,
      targetType,
      targetId,
      targetLabel,
      details,
      metadata,
      ipAddress: req ? getClientIp(req) : '',
      userAgent: req ? String(req.headers['user-agent'] || '').slice(0, 240) : '',
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn('Audit log write error:', err.message);
  }
}

export async function createNotification({
  type = 'new_request',
  title,
  message,
  severity = 'info',
  targetAdminId = null,
  linkSection = 'requests',
  linkTargetId = ''
}) {
  try {
    return await stores.notifications.create({
      notificationId: createId('NTF'),
      type,
      title,
      message,
      severity,
      targetAdminId,
      linkSection,
      linkTargetId,
      readByAdminIds: [],
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn('Notification write error:', err.message);
    return null;
  }
}

export function sanitizeAdminProfile(adminDoc) {
  if (!adminDoc) return null;
  const permissions = getEffectivePermissions(adminDoc.role, adminDoc.customPermissions);
  return {
    adminId: adminDoc.adminId,
    name: adminDoc.name,
    email: adminDoc.email,
    role: adminDoc.role,
    designation: adminDoc.designation,
    phone: adminDoc.phone || '',
    isActive: Boolean(adminDoc.isActive),
    twoFactorEnabled: Boolean(adminDoc.twoFactorEnabled),
    customPermissions: adminDoc.customPermissions || [],
    permissions,
    lastLoginAt: adminDoc.lastLoginAt || null,
    createdAt: adminDoc.createdAt
  };
}

export async function requireAdminAuth(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie || '');
    const cookieVal = cookies[ADMIN_COOKIE_NAME];
    const authHeader = req.headers.authorization || '';
    const bearerVal = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    const rawToken = verifySignedSessionCookieValue(cookieVal || bearerVal);
    if (!rawToken) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Please sign in to the FINAXIS Admin Portal.'
      });
    }

    const tokenHash = sha256(rawToken);
    const session = await stores.sessions.findOne({ tokenHash });
    if (!session || session.revokedAt) {
      return res.status(401).json({
        success: false,
        error: 'Session invalid or signed out. Please sign in again.'
      });
    }

    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      await stores.sessions.updateOne(session.sessionId, { revokedAt: new Date().toISOString() });
      return res.status(401).json({
        success: false,
        error: 'Your administrative session has expired. Please sign in again.'
      });
    }

    const admin = await stores.admins.findOne({ adminId: session.adminId });
    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Administrator account not found.'
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        error: 'This administrator account has been deactivated. Contact a Super Admin.'
      });
    }

    // Touch lastSeenAt asynchronously
    stores.sessions.updateOne(session.sessionId, { lastSeenAt: new Date().toISOString() }).catch(() => {});

    const safeAdmin = sanitizeAdminProfile(admin);
    req.admin = safeAdmin;
    req.adminRaw = admin;
    req.adminSession = session;
    req.adminPermissions = safeAdmin.permissions;
    return next();
  } catch (err) {
    console.error('Admin auth error:', err);
    return res.status(500).json({ success: false, error: 'Authentication verification failed.' });
  }
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.admin || !hasPermission(req.adminPermissions, permission)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Required permission: ${permission}`
      });
    }
    return next();
  };
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied for your administrative role.'
      });
    }
    return next();
  };
}
