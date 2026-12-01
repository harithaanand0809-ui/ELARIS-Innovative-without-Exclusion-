const mongoose = require('mongoose');

const TrackingHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      enum: [
        'Interested',
        'Checking Eligibility',
        'Preparing Documents',
        'Ready to Apply',
        'Applied',
        'Awaiting Response',
        'Additional Documents Required',
        'Approved',
        'Rejected',
        'Closed'
      ]
    },
    notes: {
      type: String,
      default: ''
    },
    applicationDate: {
      type: String,
      default: ''
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const FinancialAssistanceTrackerSchema = new mongoose.Schema(
  {
    trackerId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    studentId: {
      type: String,
      required: true,
      index: true
    },
    assistanceId: {
      type: String,
      required: true,
      index: true
    },
    assistanceName: {
      type: String,
      required: true
    },
    providerName: {
      type: String,
      required: true
    },
    assistanceCategory: {
      type: String,
      required: true
    },
    isLoan: {
      type: Boolean,
      default: false
    },
    officialApplicationLink: {
      type: String,
      default: ''
    },
    dateAdded: {
      type: Date,
      default: Date.now
    },
    applicationDate: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      required: true,
      enum: [
        'Interested',
        'Checking Eligibility',
        'Preparing Documents',
        'Ready to Apply',
        'Applied',
        'Awaiting Response',
        'Additional Documents Required',
        'Approved',
        'Rejected',
        'Closed'
      ],
      default: 'Interested',
      index: true
    },
    personalNotes: {
      type: String,
      default: ''
    },
    history: {
      type: [TrackingHistoryEntrySchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate tracker entries for the same student and assistance opportunity
FinancialAssistanceTrackerSchema.index(
  { studentId: 1, assistanceId: 1 },
  { unique: true, name: 'uniq_student_assistance_tracker' }
);

module.exports = mongoose.model(
  'FinancialAssistanceTracker',
  FinancialAssistanceTrackerSchema
);
