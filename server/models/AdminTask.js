import mongoose from 'mongoose';

const AdminTaskSchema = new mongoose.Schema({
  taskId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  type: {
    type: String,
    enum: ['Follow-up', 'Deadline', 'Document Collection', 'Filing', 'Review', 'Call', 'Internal Task'],
    default: 'Follow-up'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Urgent'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Completed', 'Cancelled'],
    default: 'Pending'
  },
  dueDate: { type: Date, required: true, index: true },
  reminderAt: { type: Date, default: null },
  assignedToId: { type: String, default: null },
  assignedToName: { type: String, default: 'Unassigned' },
  requestId: { type: String, default: null },
  requestRef: { type: String, default: '' },
  customerId: { type: String, default: null },
  customerName: { type: String, default: '' },
  createdById: { type: String, default: 'system' },
  createdByName: { type: String, default: 'System' },
  completedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('AdminTask', AdminTaskSchema);
