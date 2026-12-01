const mongoose = require('mongoose');

const TrackingHistoryEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    notes: { type: String, default: '' },
    applicationDate: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const GovernmentSchemeTrackerSchema = new mongoose.Schema(
  {
    trackerId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    schemeId: { type: String, required: true, index: true },
    schemeName: { type: String, required: true, trim: true },
    ministryOrDepartment: { type: String, required: true, trim: true },
    officialApplicationLink: { type: String, default: '' },
    dateAdded: { type: Date, default: Date.now },
    applicationDate: { type: String, default: '' },
    status: {
      type: String,
      required: true,
      enum: [
        'Interested',
        'Preparing Documents',
        'Ready to Apply',
        'Applied',
        'Awaiting Verification',
        'Additional Documents Required',
        'Approved',
        'Rejected',
        'Closed'
      ],
      default: 'Interested',
      index: true
    },
    personalNotes: { type: String, default: '' },
    history: [TrackingHistoryEntrySchema]
  },
  { timestamps: true }
);

// Prevent duplicate tracker records for the same student and scheme
GovernmentSchemeTrackerSchema.index({ studentId: 1, schemeId: 1 }, { unique: true });

module.exports = mongoose.model('GovernmentSchemeTracker', GovernmentSchemeTrackerSchema);
