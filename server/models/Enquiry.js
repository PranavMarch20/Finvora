import mongoose from 'mongoose';

export const REQUEST_STATUSES = [
  'New Request',
  'Under Review',
  'Contacted',
  'Awaiting Customer Response',
  'Awaiting Documents',
  'Quotation Shared',
  'Approved',
  'In Progress',
  'Pending Verification',
  'Completed',
  'Rejected',
  'Cancelled',
  'Archived'
];

export const REQUEST_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const InternalNoteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const TimelineEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    action: { type: String, required: true },
    details: { type: String, default: '' },
    actorId: { type: String, default: 'system' },
    actorName: { type: String, default: 'System' },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const EnquirySchema = new mongoose.Schema({
  referenceId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  customerId: {
    type: String,
    default: null,
    index: true
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    minlength: [8, 'Phone number is too short'],
    maxlength: [25, 'Phone number is too long']
  },
  email: {
    type: String,
    required: [true, 'Email address is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  businessType: {
    type: String,
    required: [true, 'Business type is required'],
    trim: true
  },
  serviceRequired: {
    type: String,
    required: [true, 'Service required must be selected'],
    trim: true
  },
  serviceCategory: {
    type: String,
    trim: true,
    default: 'General Advisory'
  },
  requirementDetails: {
    type: String,
    required: [true, 'Brief requirement or deadline is required'],
    trim: true,
    minlength: [5, 'Please provide at least a brief description of your requirement or deadline']
  },
  selectedPackage: {
    type: String,
    trim: true,
    default: 'General Advisory'
  },
  formType: {
    type: String,
    trim: true,
    default: 'general'
  },
  serviceFormData: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  userId: {
    type: String,
    default: null
  },
  isClientAccount: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: [...REQUEST_STATUSES, 'New', 'Proposal Sent', 'Onboarded', 'Closed'],
    default: 'New Request'
  },
  priority: {
    type: String,
    enum: REQUEST_PRIORITIES,
    default: 'Medium'
  },
  assignedToId: {
    type: String,
    default: null
  },
  assignedToName: {
    type: String,
    default: 'Unassigned'
  },
  deadline: {
    type: Date,
    default: null
  },
  nextFollowUpAt: {
    type: Date,
    default: null
  },
  isUnread: {
    type: Boolean,
    default: true
  },
  archivedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  internalNotes: {
    type: [InternalNoteSchema],
    default: []
  },
  timeline: {
    type: [TimelineEventSchema],
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Enquiry', EnquirySchema);
