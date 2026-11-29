const mongoose = require('mongoose');

const OpportunityApplicationSchema = new mongoose.Schema(
  {
    applicationId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    opportunityId: { type: String, required: true, index: true },
    opportunityTitle: { type: String, required: true },
    companyName: { type: String, required: true },
    opportunityType: { type: String, default: 'Internship' },
    location: { type: String, default: '' },
    stipendOrSalary: { type: String, default: '' },
    workMode: { type: String, default: 'On-Site' },
    applicationStatus: {
      type: String,
      enum: [
        'Saved',
        'Ready to Apply',
        'Applied',
        'Application Under Review',
        'Shortlisted',
        'Interview Scheduled',
        'Selected',
        'Rejected',
        'Withdrawn',
        'Closed',
      ],
      default: 'Applied',
      index: true,
    },
    appliedExternally: { type: Boolean, default: true },
    appliedAt: { type: Date, default: Date.now },
    applicationDeadline: { type: String, default: '' },
    interviewDate: { type: String, default: '' },
    resumeId: { type: String, default: '' },
    resumeFileName: { type: String, default: '' },
    supportingDocuments: [
      {
        title: { type: String },
        url: { type: String },
      },
    ],
    studentNotes: { type: String, default: '' },
    adminRemarks: { type: String, default: '' },
    timeline: [
      {
        status: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        note: { type: String, default: '' },
      },
    ],
  },
  {
    timestamps: true,
  }
);

OpportunityApplicationSchema.index({ studentId: 1, opportunityId: 1 }, { unique: true });

module.exports = mongoose.model('OpportunityApplication', OpportunityApplicationSchema);
