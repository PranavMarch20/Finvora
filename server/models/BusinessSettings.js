import mongoose from 'mongoose';

const BusinessSettingsSchema = new mongoose.Schema({
  settingsKey: { type: String, default: 'primary', unique: true },
  firmName: { type: String, default: 'FINAXIS' },
  firmSubtitle: { type: String, default: 'FINANCE & BUSINESS ADVISORY' },
  tagline: { type: String, default: 'Clarity in your numbers. Confidence in your business.' },
  serviceArea: { type: String, default: 'Noida · Delhi NCR · Remote support across India' },
  contactEmail: { type: String, default: '' },
  contactPhone: { type: String, default: '' },
  businessHours: { type: String, default: '' },
  registeredAddress: { type: String, default: '' },
  enquiryEnabled: { type: Boolean, default: true },
  autoAcknowledgeMessage: {
    type: String,
    default: 'Stage 01: Understand — Our advisory desk will reach out within 1 business day to confirm entity details, scope and timeline.'
  },
  sessionExpiryHours: { type: Number, default: 8 },
  notifications: {
    emailOnNewRequest: { type: Boolean, default: true },
    customerAutoAckEmail: { type: Boolean, default: true },
    alertEmailRecipient: { type: String, default: '' },
    deadlineReminderHours: { type: Number, default: 24 },
    overdueTaskAlerts: { type: Boolean, default: true }
  },
  branding: {
    primaryColor: { type: String, default: '#0F3325' },
    accentColor: { type: String, default: '#C5A253' },
    footerNote: {
      type: String,
      default: 'Certificates, audits, attestations and reserved professional functions are issued or performed only by appropriately qualified and authorised professionals where required.'
    }
  },
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: String, default: 'system' }
});

export default mongoose.model('BusinessSettings', BusinessSettingsSchema);
