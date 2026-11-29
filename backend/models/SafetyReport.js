const mongoose = require('mongoose');

const SafetyReportSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  studentName: { type: String, default: '' },
  isAnonymous: { type: Boolean, default: false },
  category: {
    type: String,
    enum: [
      'cyberbullying',
      'harassment',
      'threatening_messages',
      'fake_accounts',
      'online_scams',
      'inappropriate_content',
      'suspicious_interactions',
      'other',
      'bullying',
      'cyber_safety',
      'inappropriate_behaviour',
    ],
    required: true,
  },
  incidentDate: { type: String, default: '' },
  platform: { type: String, default: 'ELARIS Platform' },
  description: { type: String, required: true },
  evidenceFiles: [
    {
      name: { type: String },
      fileUrl: { type: String },
      fileSize: { type: String },
      mimeType: { type: String },
    },
  ],
  status: {
    type: String,
    enum: ['Submitted', 'Under Review', 'Action Required', 'Resolved', 'SUBMITTED', 'UNDER_INVESTIGATION', 'RESOLVED', 'CLOSED'],
    default: 'Submitted',
  },
  priority: {
    type: String,
    enum: ['Normal', 'Urgent', 'Critical'],
    default: 'Normal',
  },
  aiSeverityScore: { type: Number, default: 0 },
  detectedThreats: [{ type: String }],
  assignedTo: { type: String, default: 'Child Protection & Counseling Desk' },
  adminNotes: { type: String, default: 'Assigned to Child Protection & Counselor Desk.' },
  actionNotes: [
    {
      note: { type: String, required: true },
      recordedBy: { type: String, default: 'Safety Officer' },
      recordedAt: { type: Date, default: Date.now },
    },
  ],
  resolutionSummary: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('SafetyReport', SafetyReportSchema);
