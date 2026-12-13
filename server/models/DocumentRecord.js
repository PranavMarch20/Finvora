import mongoose from 'mongoose';

const DocumentHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actorId: { type: String, default: 'system' },
    actorName: { type: String, default: 'System' },
    notes: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const DocumentRecordSchema = new mongoose.Schema({
  documentId: { type: String, required: true, unique: true, index: true },
  requestId: { type: String, default: null, index: true },
  requestRef: { type: String, default: '' },
  customerId: { type: String, default: null, index: true },
  customerName: { type: String, default: '' },
  originalName: { type: String, required: true },
  storedFileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  category: {
    type: String,
    enum: [
      'KYC & Identity',
      'GST / Tax Returns',
      'Financial Statements',
      'Incorporation / MCA',
      'EPFO / ESIC',
      'DSC Application Docs',
      'Quotation / Proposal',
      'Deliverable / Final Report',
      'Other'
    ],
    default: 'Other'
  },
  verificationStatus: {
    type: String,
    enum: ['Pending Review', 'Verified', 'Needs Re-upload', 'Rejected'],
    default: 'Pending Review'
  },
  uploadedById: { type: String, required: true },
  uploadedByName: { type: String, required: true },
  verifiedById: { type: String, default: null },
  verifiedByName: { type: String, default: null },
  verifiedAt: { type: Date, default: null },
  notes: { type: String, default: '' },
  history: { type: [DocumentHistorySchema], default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('DocumentRecord', DocumentRecordSchema);
