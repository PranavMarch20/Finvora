import mongoose from 'mongoose';

const AdminNotificationSchema = new mongoose.Schema({
  notificationId: { type: String, required: true, unique: true, index: true },
  type: {
    type: String,
    enum: [
      'new_request',
      'new_enquiry',
      'request_assigned',
      'deadline_alert',
      'overdue_followup',
      'document_pending',
      'status_change',
      'system_security'
    ],
    default: 'new_request'
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  severity: { type: String, enum: ['info', 'warning', 'urgent'], default: 'info' },
  targetAdminId: { type: String, default: null },
  linkSection: { type: String, default: 'requests' },
  linkTargetId: { type: String, default: '' },
  readByAdminIds: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now, index: true }
});

export default mongoose.model('AdminNotification', AdminNotificationSchema);
