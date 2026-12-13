import mongoose from 'mongoose';
import { ADMIN_ROLES } from '../config/roles.js';

const AdminUserSchema = new mongoose.Schema({
  adminId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: Object.values(ADMIN_ROLES),
    default: ADMIN_ROLES.SERVICE_EXECUTIVE
  },
  customPermissions: { type: [String], default: [] },
  designation: { type: String, default: 'Advisory Administrator', trim: true },
  phone: { type: String, default: '', trim: true },
  isActive: { type: Boolean, default: true },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, default: null },
  twoFactorPendingSecret: { type: String, default: null },
  twoFactorBackupHashes: { type: [String], default: [] },
  resetTokenHash: { type: String, default: null },
  resetTokenExpiresAt: { type: Date, default: null },
  failedLoginAttempts: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null },
  lastLoginIp: { type: String, default: '' },
  createdBy: { type: String, default: 'system' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('AdminUser', AdminUserSchema);
