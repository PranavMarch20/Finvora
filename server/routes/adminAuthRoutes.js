import express from 'express';
import crypto from 'crypto';
import {
  ADMIN_ROLES,
  ALL_PERMISSIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS
} from '../config/roles.js';
import {
  ADMIN_COOKIE_NAME,
  getClientIp,
  recordAuditLog,
  requireAdminAuth,
  requirePermission,
  sanitizeAdminProfile
} from '../middleware/adminAuth.js';
import { sendMailSafely } from '../services/mailer.js';
import {
  generateBackupCodes,
  generateBase32Secret,
  generateRandomToken,
  getSessionSecret,
  hashPassword,
  sha256,
  signSessionCookieValue,
  validatePasswordStrength,
  verifyPassword,
  verifyTotpCode
} from '../services/security.js';
import { createId, stores } from '../services/storage.js';

const router = express.Router();

function createSignedChallengeToken(adminId) {
  const payload = Buffer.from(
    JSON.stringify({ adminId, exp: Date.now() + 5 * 60 * 1000, nonce: generateRandomToken(8) })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifySignedChallengeToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.adminId || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function issueSessionAndCookie(req, res, admin) {
  const settings = await stores.settings.findOne({ settingsKey: 'primary' });
  const ttlHours = Math.max(1, Math.min(72, Number(settings?.sessionExpiryHours || 8)));
  const rawToken = generateRandomToken(32);
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

  const session = await stores.sessions.create({
    sessionId: createId('SES'),
    tokenHash,
    adminId: admin.adminId,
    ipAddress: getClientIp(req),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
    expiresAt: expiresAt.toISOString(),
    lastSeenAt: new Date().toISOString(),
    revokedAt: null,
    createdAt: new Date().toISOString()
  });

  await stores.admins.updateOne(admin.adminId, {
    failedLoginAttempts: 0,
    lockedUntil: null,
    lastLoginAt: new Date().toISOString(),
    lastLoginIp: getClientIp(req)
  });

  const cookieVal = signSessionCookieValue(rawToken);
  res.cookie(ADMIN_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ttlHours * 60 * 60 * 1000,
    path: '/'
  });

  return { session, expiresAt: expiresAt.toISOString() };
}

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const normEmail = String(email).trim().toLowerCase();
    const admin = await stores.admins.findOne({ email: normEmail });

    if (!admin) {
      await recordAuditLog({
        action: 'admin_login_failed',
        targetType: 'AdminUser',
        targetLabel: normEmail,
        details: 'Unknown admin email attempted login',
        req
      });
      return res.status(401).json({ success: false, error: 'Invalid administrator credentials.' });
    }

    if (admin.lockedUntil && new Date(admin.lockedUntil).getTime() > Date.now()) {
      const minsLeft = Math.ceil((new Date(admin.lockedUntil).getTime() - Date.now()) / 60000);
      return res.status(429).json({
        success: false,
        error: `Account temporarily locked due to repeated failed attempts. Try again in ${minsLeft} minute(s).`
      });
    }

    if (!verifyPassword(password, admin.passwordHash)) {
      const attempts = (admin.failedLoginAttempts || 0) + 1;
      const lockUpdates = { failedLoginAttempts: attempts };
      if (attempts >= 5) {
        lockUpdates.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      }
      await stores.admins.updateOne(admin.adminId, lockUpdates);
      await recordAuditLog({
        admin: sanitizeAdminProfile(admin),
        action: 'admin_login_failed',
        targetType: 'AdminUser',
        targetId: admin.adminId,
        targetLabel: admin.email,
        details: `Invalid password (attempt ${attempts})`,
        req
      });
      return res.status(401).json({ success: false, error: 'Invalid administrator credentials.' });
    }

    if (!admin.isActive) {
      await recordAuditLog({
        admin: sanitizeAdminProfile(admin),
        action: 'admin_login_blocked_inactive',
        targetType: 'AdminUser',
        targetId: admin.adminId,
        targetLabel: admin.email,
        details: 'Deactivated admin account attempted login',
        req
      });
      return res.status(403).json({
        success: false,
        error: 'This administrator account is currently deactivated. Contact a Super Admin.'
      });
    }

    if (admin.twoFactorEnabled && admin.twoFactorSecret) {
      const challengeToken = createSignedChallengeToken(admin.adminId);
      return res.json({
        success: true,
        requires2FA: true,
        challengeToken,
        message: 'Enter the 6-digit verification code from your authenticator app or a backup recovery code.'
      });
    }

    const { expiresAt } = await issueSessionAndCookie(req, res, admin);
    const safeAdmin = sanitizeAdminProfile(admin);

    await recordAuditLog({
      admin: safeAdmin,
      action: 'admin_login',
      targetType: 'AdminSession',
      targetId: admin.adminId,
      targetLabel: admin.email,
      details: `Administrator signed in (${safeAdmin.role})`,
      req
    });

    return res.json({
      success: true,
      requires2FA: false,
      admin: safeAdmin,
      expiresAt
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ success: false, error: 'Unable to complete sign in.' });
  }
});

router.post('/auth/verify-2fa', async (req, res) => {
  try {
    const { challengeToken, code } = req.body || {};
    const parsed = verifySignedChallengeToken(challengeToken);
    if (!parsed) {
      return res.status(401).json({
        success: false,
        error: '2FA challenge expired or invalid. Please sign in again.'
      });
    }

    const admin = await stores.admins.findOne({ adminId: parsed.adminId });
    if (!admin || !admin.isActive || !admin.twoFactorEnabled || !admin.twoFactorSecret) {
      return res.status(401).json({ success: false, error: 'Invalid 2FA verification state.' });
    }

    const cleanCode = String(code || '').trim();
    const validTotp = verifyTotpCode(admin.twoFactorSecret, cleanCode);
    let validBackupIndex = -1;

    if (!validTotp && Array.isArray(admin.twoFactorBackupHashes)) {
      const hashedInput = sha256(cleanCode.toUpperCase());
      validBackupIndex = admin.twoFactorBackupHashes.indexOf(hashedInput);
    }

    if (!validTotp && validBackupIndex === -1) {
      await recordAuditLog({
        admin: sanitizeAdminProfile(admin),
        action: 'admin_2fa_failed',
        targetType: 'AdminUser',
        targetId: admin.adminId,
        targetLabel: admin.email,
        details: 'Invalid 2FA or backup code entered',
        req
      });
      return res.status(401).json({ success: false, error: 'Invalid verification code.' });
    }

    if (validBackupIndex !== -1) {
      const remaining = [...admin.twoFactorBackupHashes];
      remaining.splice(validBackupIndex, 1);
      await stores.admins.updateOne(admin.adminId, { twoFactorBackupHashes: remaining });
    }

    const { expiresAt } = await issueSessionAndCookie(req, res, admin);
    const safeAdmin = sanitizeAdminProfile(admin);

    await recordAuditLog({
      admin: safeAdmin,
      action: 'admin_login_2fa',
      targetType: 'AdminSession',
      targetId: admin.adminId,
      targetLabel: admin.email,
      details: validBackupIndex !== -1 ? 'Signed in using backup recovery code' : 'Signed in using TOTP 2FA',
      req
    });

    return res.json({
      success: true,
      admin: safeAdmin,
      expiresAt,
      usedBackupCode: validBackupIndex !== -1
    });
  } catch (err) {
    console.error('2FA verify error:', err);
    return res.status(500).json({ success: false, error: '2FA verification failed.' });
  }
});

router.post('/auth/logout', requireAdminAuth, async (req, res) => {
  try {
    await stores.sessions.updateOne(req.adminSession.sessionId, {
      revokedAt: new Date().toISOString()
    });
    await recordAuditLog({
      admin: req.admin,
      action: 'admin_logout',
      targetType: 'AdminSession',
      targetId: req.adminSession.sessionId,
      targetLabel: req.admin.email,
      details: 'Administrator signed out',
      req
    });
    res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Logout failed.' });
  }
});

router.get('/auth/me', requireAdminAuth, async (req, res) => {
  return res.json({
    success: true,
    admin: req.admin,
    session: {
      sessionId: req.adminSession.sessionId,
      expiresAt: req.adminSession.expiresAt,
      createdAt: req.adminSession.createdAt
    },
    rolesCatalog: Object.entries(ROLE_LABELS).map(([id, label]) => ({
      id,
      label,
      permissions: ROLE_PERMISSIONS[id] || []
    })),
    allPermissions: ALL_PERMISSIONS
  });
});

router.patch('/auth/profile', requireAdminAuth, async (req, res) => {
  try {
    const { name, phone, designation } = req.body || {};
    const updates = {};
    if (name && name.trim().length >= 2) updates.name = name.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof designation === 'string' && designation.trim()) updates.designation = designation.trim();

    const updated = await stores.admins.updateOne(req.admin.adminId, updates);
    const safe = sanitizeAdminProfile(updated);

    await recordAuditLog({
      admin: req.admin,
      action: 'admin_profile_updated',
      targetType: 'AdminUser',
      targetId: req.admin.adminId,
      targetLabel: req.admin.email,
      details: 'Updated administrator profile details',
      req
    });

    return res.json({ success: true, admin: safe });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/auth/change-password', requireAdminAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Current and new passwords are required.' });
    }
    if (!verifyPassword(currentPassword, req.adminRaw.passwordHash)) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      return res.status(400).json({ success: false, error: strengthErr });
    }

    await stores.admins.updateOne(req.admin.adminId, {
      passwordHash: hashPassword(newPassword)
    });

    const sessions = await stores.sessions.findAll({ adminId: req.admin.adminId });
    for (const ses of sessions) {
      if (ses.sessionId !== req.adminSession.sessionId && !ses.revokedAt) {
        await stores.sessions.updateOne(ses.sessionId, { revokedAt: new Date().toISOString() });
      }
    }

    await recordAuditLog({
      admin: req.admin,
      action: 'password_changed',
      targetType: 'AdminUser',
      targetId: req.admin.adminId,
      targetLabel: req.admin.email,
      details: 'Administrator changed password and revoked other sessions',
      req
    });

    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body || {};
    const genericMsg =
      'If an active administrator account matches that email, password recovery instructions have been dispatched.';
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email address is required.' });
    }

    const normEmail = String(email).trim().toLowerCase();
    const admin = await stores.admins.findOne({ email: normEmail });
    if (!admin || !admin.isActive) {
      return res.json({ success: true, message: genericMsg });
    }

    const resetToken = generateRandomToken(16);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    await stores.admins.updateOne(admin.adminId, {
      resetTokenHash: sha256(resetToken),
      resetTokenExpiresAt: expiresAt
    });

    await sendMailSafely({
      to: admin.email,
      subject: 'FINAXIS Admin Password Recovery',
      text: `Use this one-time recovery token within 15 minutes to reset your FINAXIS Admin password:\n\n${resetToken}\n\nIf you did not request this, contact your Super Admin immediately.`
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log(`🔑 [DEV Password Recovery] Admin: ${admin.email} | Reset Token (15m): ${resetToken}`);
    }

    await recordAuditLog({
      admin: sanitizeAdminProfile(admin),
      action: 'password_reset_requested',
      targetType: 'AdminUser',
      targetId: admin.adminId,
      targetLabel: admin.email,
      details: 'Password recovery token generated',
      req
    });

    return res.json({ success: true, message: genericMsg });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Unable to initiate recovery.' });
  }
});

router.post('/auth/reset-password', async (req, res) => {
  try {
    const { email, token, newPassword } = req.body || {};
    if (!email || !token || !newPassword) {
      return res.status(400).json({ success: false, error: 'Email, recovery token, and new password are required.' });
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      return res.status(400).json({ success: false, error: strengthErr });
    }

    const admin = await stores.admins.findOne({ email: String(email).trim().toLowerCase() });
    if (
      !admin ||
      !admin.resetTokenHash ||
      !admin.resetTokenExpiresAt ||
      new Date(admin.resetTokenExpiresAt).getTime() < Date.now()
    ) {
      return res.status(400).json({ success: false, error: 'Recovery token is invalid or expired.' });
    }

    const inputHash = sha256(String(token).trim());
    if (!crypto.timingSafeEqual(Buffer.from(inputHash), Buffer.from(admin.resetTokenHash))) {
      return res.status(400).json({ success: false, error: 'Recovery token is invalid or expired.' });
    }

    await stores.admins.updateOne(admin.adminId, {
      passwordHash: hashPassword(newPassword),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      failedLoginAttempts: 0,
      lockedUntil: null
    });

    const sessions = await stores.sessions.findAll({ adminId: admin.adminId });
    for (const ses of sessions) {
      if (!ses.revokedAt) {
        await stores.sessions.updateOne(ses.sessionId, { revokedAt: new Date().toISOString() });
      }
    }

    await recordAuditLog({
      admin: sanitizeAdminProfile(admin),
      action: 'password_reset_completed',
      targetType: 'AdminUser',
      targetId: admin.adminId,
      targetLabel: admin.email,
      details: 'Administrator password reset completed via recovery token',
      req
    });

    return res.json({ success: true, message: 'Password has been reset. You can now sign in.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Password reset failed.' });
  }
});

router.post('/auth/2fa/setup', requireAdminAuth, async (req, res) => {
  try {
    const secret = generateBase32Secret(20);
    await stores.admins.updateOne(req.admin.adminId, {
      twoFactorPendingSecret: secret
    });
    const issuer = encodeURIComponent('FINAXIS Admin');
    const account = encodeURIComponent(req.admin.email);
    const otpauthUrl = `otpauth://totp/${issuer}:${account}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;

    return res.json({
      success: true,
      secret,
      otpauthUrl
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Could not initialize 2FA setup.' });
  }
});

router.post('/auth/2fa/enable', requireAdminAuth, async (req, res) => {
  try {
    const { code } = req.body || {};
    const pendingSecret = req.adminRaw.twoFactorPendingSecret;
    if (!pendingSecret) {
      return res.status(400).json({ success: false, error: 'Initiate 2FA setup first.' });
    }
    if (!verifyTotpCode(pendingSecret, code)) {
      return res.status(400).json({ success: false, error: 'Invalid 6-digit authenticator code.' });
    }

    const { plain, hashed } = generateBackupCodes(8);
    await stores.admins.updateOne(req.admin.adminId, {
      twoFactorEnabled: true,
      twoFactorSecret: pendingSecret,
      twoFactorPendingSecret: null,
      twoFactorBackupHashes: hashed
    });

    await recordAuditLog({
      admin: req.admin,
      action: '2fa_enabled',
      targetType: 'AdminUser',
      targetId: req.admin.adminId,
      targetLabel: req.admin.email,
      details: 'Two-factor authentication enabled',
      req
    });

    return res.json({
      success: true,
      backupCodes: plain,
      message: 'Two-factor authentication is now enabled. Store your backup recovery codes securely.'
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to enable 2FA.' });
  }
});

router.post('/auth/2fa/disable', requireAdminAuth, async (req, res) => {
  try {
    const { password, code } = req.body || {};
    if (!password || !verifyPassword(password, req.adminRaw.passwordHash)) {
      return res.status(401).json({ success: false, error: 'Valid password is required to disable 2FA.' });
    }
    if (req.adminRaw.twoFactorEnabled && req.adminRaw.twoFactorSecret) {
      const okTotp = verifyTotpCode(req.adminRaw.twoFactorSecret, code);
      const okBackup = (req.adminRaw.twoFactorBackupHashes || []).includes(sha256(String(code || '').trim().toUpperCase()));
      if (!okTotp && !okBackup) {
        return res.status(400).json({ success: false, error: 'Valid 2FA or backup code is required.' });
      }
    }

    await stores.admins.updateOne(req.admin.adminId, {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorPendingSecret: null,
      twoFactorBackupHashes: []
    });

    await recordAuditLog({
      admin: req.admin,
      action: '2fa_disabled',
      targetType: 'AdminUser',
      targetId: req.admin.adminId,
      targetLabel: req.admin.email,
      details: 'Two-factor authentication disabled',
      req
    });

    return res.json({ success: true, message: 'Two-factor authentication disabled.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to disable 2FA.' });
  }
});

router.get('/sessions', requireAdminAuth, async (req, res) => {
  const all = await stores.sessions.findAll({ adminId: req.admin.adminId });
  const now = Date.now();
  const active = all
    .filter((s) => !s.revokedAt && new Date(s.expiresAt).getTime() > now)
    .map((s) => ({
      sessionId: s.sessionId,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      expiresAt: s.expiresAt,
      isCurrent: s.sessionId === req.adminSession.sessionId
    }));
  return res.json({ success: true, sessions: active });
});

router.post('/sessions/revoke-others', requireAdminAuth, async (req, res) => {
  const all = await stores.sessions.findAll({ adminId: req.admin.adminId });
  let revoked = 0;
  for (const s of all) {
    if (!s.revokedAt && s.sessionId !== req.adminSession.sessionId) {
      await stores.sessions.updateOne(s.sessionId, { revokedAt: new Date().toISOString() });
      revoked++;
    }
  }
  await recordAuditLog({
    admin: req.admin,
    action: 'sessions_revoked',
    targetType: 'AdminSession',
    targetId: req.admin.adminId,
    targetLabel: req.admin.email,
    details: `Revoked ${revoked} other active session(s)`,
    req
  });
  return res.json({ success: true, revoked });
});

router.get('/users', requireAdminAuth, requirePermission('admins:read'), async (req, res) => {
  const list = await stores.admins.findAll({});
  return res.json({
    success: true,
    admins: list.map(sanitizeAdminProfile)
  });
});

router.post('/users', requireAdminAuth, requirePermission('admins:write'), async (req, res) => {
  try {
    const { name, email, password, role, designation, phone, customPermissions } = req.body || {};
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, error: 'Name, email, password, and role are required.' });
    }
    if (!Object.values(ADMIN_ROLES).includes(role)) {
      return res.status(400).json({ success: false, error: 'Invalid administrative role.' });
    }
    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      return res.status(400).json({ success: false, error: strengthErr });
    }

    const normEmail = String(email).trim().toLowerCase();
    const existing = await stores.admins.findOne({ email: normEmail });
    if (existing) {
      return res.status(409).json({ success: false, error: 'An administrator with this email already exists.' });
    }

    const created = await stores.admins.create({
      adminId: createId('ADM'),
      name: name.trim(),
      email: normEmail,
      passwordHash: hashPassword(password),
      role,
      customPermissions: Array.isArray(customPermissions)
        ? customPermissions.filter((p) => ALL_PERMISSIONS.includes(p))
        : [],
      designation: (designation || ROLE_LABELS[role]).trim(),
      phone: (phone || '').trim(),
      isActive: true,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorPendingSecret: null,
      twoFactorBackupHashes: [],
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdBy: req.admin.adminId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const safe = sanitizeAdminProfile(created);
    await recordAuditLog({
      admin: req.admin,
      action: 'admin_created',
      targetType: 'AdminUser',
      targetId: safe.adminId,
      targetLabel: safe.email,
      details: `Created admin ${safe.name} with role ${safe.role}`,
      req
    });

    return res.status(201).json({ success: true, admin: safe });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/users/:adminId', requireAdminAuth, requirePermission('admins:write'), async (req, res) => {
  try {
    const { adminId } = req.params;
    const target = await stores.admins.findOne({ adminId });
    if (!target) {
      return res.status(404).json({ success: false, error: 'Administrator account not found.' });
    }

    const { name, role, isActive, designation, phone, customPermissions, newPassword, resetTwoFactor } = req.body || {};

    if (adminId === req.admin.adminId && isActive === false) {
      return res.status(400).json({ success: false, error: 'You cannot deactivate your own account.' });
    }
    if (adminId === req.admin.adminId && role && role !== target.role) {
      return res.status(400).json({ success: false, error: 'You cannot change your own administrative role.' });
    }

    if (
      target.role === ADMIN_ROLES.SUPER_ADMIN &&
      ((role && role !== ADMIN_ROLES.SUPER_ADMIN) || isActive === false)
    ) {
      const allAdmins = await stores.admins.findAll({});
      const activeSuperAdmins = allAdmins.filter(
        (a) => a.role === ADMIN_ROLES.SUPER_ADMIN && a.isActive && a.adminId !== adminId
      );
      if (activeSuperAdmins.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot deactivate or demote the last active Super Admin.'
        });
      }
    }

    const updates = {};
    if (name && name.trim()) updates.name = name.trim();
    if (role && Object.values(ADMIN_ROLES).includes(role)) updates.role = role;
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (typeof designation === 'string') updates.designation = designation.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (Array.isArray(customPermissions)) {
      updates.customPermissions = customPermissions.filter((p) => ALL_PERMISSIONS.includes(p));
    }
    if (newPassword) {
      const strengthErr = validatePasswordStrength(newPassword);
      if (strengthErr) return res.status(400).json({ success: false, error: strengthErr });
      updates.passwordHash = hashPassword(newPassword);
    }
    if (resetTwoFactor === true) {
      updates.twoFactorEnabled = false;
      updates.twoFactorSecret = null;
      updates.twoFactorPendingSecret = null;
      updates.twoFactorBackupHashes = [];
    }

    const updated = await stores.admins.updateOne(adminId, updates);

    if (isActive === false || newPassword) {
      const sessions = await stores.sessions.findAll({ adminId });
      for (const s of sessions) {
        if (!s.revokedAt) await stores.sessions.updateOne(s.sessionId, { revokedAt: new Date().toISOString() });
      }
    }

    const safe = sanitizeAdminProfile(updated);
    await recordAuditLog({
      admin: req.admin,
      action: 'admin_updated',
      targetType: 'AdminUser',
      targetId: adminId,
      targetLabel: safe.email,
      details: `Updated admin (${Object.keys(updates).filter((k) => k !== 'passwordHash').join(', ')})`,
      req
    });

    return res.json({ success: true, admin: safe });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
