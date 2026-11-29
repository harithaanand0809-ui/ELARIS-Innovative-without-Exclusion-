const mongoose = require('mongoose');

const ScholarshipTrackerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    scholarshipId: { type: String, required: true, index: true },
    scholarshipTitle: { type: String, required: true },
    provider: { type: String, required: true },
    category: { type: String, default: 'Government' },
    amount: { type: String, default: '' },
    deadline: { type: String, required: true },
    officialUrl: { type: String, default: '' },
    trackingStatus: {
      type: String,
      enum: [
        'Interested',
        'Saved',
        'Planning to Apply',
        'Application Started',
        'Application Submitted',
        'Awarded',
        'Not Selected',
        'SAVED',
        'PLANNING',
        'DOCUMENTS_PENDING',
        'READY_TO_APPLY',
        'APPLIED',
        'UNDER_REVIEW',
        'APPROVED',
        'REJECTED',
        'WITHDRAWN',
      ],
      default: 'Interested',
      index: true,
    },
    status: { type: String, default: 'Interested' }, // Legacy compatibility
    notes: { type: String, default: '' },
    applicationReference: { type: String, default: '' },
    appliedAt: { type: Date },
    submissionDate: { type: String, default: '' },
    requiredDocuments: [{ name: String, attached: Boolean }],
  },
  { timestamps: true }
);

// Compound index for fast student tracker lookup
ScholarshipTrackerSchema.index({ studentId: 1, scholarshipId: 1 }, { unique: true });

module.exports = mongoose.model('ScholarshipTracker', ScholarshipTrackerSchema);
