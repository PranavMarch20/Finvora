import mongoose from 'mongoose';

const CustomerNoteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const CommunicationLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    channel: {
      type: String,
      enum: ['Email', 'Phone', 'WhatsApp', 'Meeting', 'Portal'],
      default: 'Email'
    },
    direction: { type: String, enum: ['Outbound', 'Inbound'], default: 'Outbound' },
    subject: { type: String, default: '' },
    summary: { type: String, required: true },
    requestRef: { type: String, default: '' },
    actorId: { type: String, default: 'system' },
    actorName: { type: String, default: 'System' },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const CustomerSchema = new mongoose.Schema({
  customerId: { type: String, required: true, unique: true, index: true },
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true },
  organizationName: { type: String, default: '', trim: true },
  businessType: { type: String, default: 'Individuals & Freelancers', trim: true },
  gstin: { type: String, default: '', trim: true },
  pan: { type: String, default: '', trim: true },
  cityState: { type: String, default: '', trim: true },
  status: {
    type: String,
    enum: ['Lead', 'Active', 'On Hold', 'Inactive', 'VIP'],
    default: 'Lead'
  },
  classification: { type: String, default: 'Standard', trim: true },
  internalNotes: { type: [CustomerNoteSchema], default: [] },
  communicationLog: { type: [CommunicationLogSchema], default: [] },
  lastFollowUpAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('Customer', CustomerSchema);
