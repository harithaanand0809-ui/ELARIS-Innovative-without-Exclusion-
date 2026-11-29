const mongoose = require('mongoose');

const SupportRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  programmeId: { type: String, required: true },
  programmeTitle: { type: String, required: true },
  type: { type: String, enum: ['health', 'food', 'transport'], required: true },
  notes: { type: String, default: '' },
  status: {
    type: String,
    enum: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'],
    default: 'SUBMITTED',
  },
  submittedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('SupportRequest', SupportRequestSchema);
