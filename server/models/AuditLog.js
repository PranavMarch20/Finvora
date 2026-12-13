import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema({
  auditId: { type: String, required: true, unique: true, index: true },
  actorId: { type: String, required: true },
  actorEmail: { type: String, default: '' },
  actorName: { type: String, required: true },
  actorRole: { type: String, default: '' },
  action: { type: String, required: true, index: true },
  targetType: { type: String, default: '' },
  targetId: { type: String, default: '' },
  targetLabel: { type: String, default: '' },
  details: { type: String, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: null },
  ipAddress: { type: String, default: '' },
  userAgent: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now, index: true, immutable: true }
});

export default mongoose.model('AuditLog', AuditLogSchema);
