const mongoose = require('mongoose');

const StudentTransportApplicationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    applicationId: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, default: 'Student Scholar' },
    studentEmail: { type: String, default: '' },
    studentDepartment: { type: String, default: 'Engineering' },
    studentYear: { type: String, default: 'First Year' },
    schemeId: { type: String, required: true, index: true },
    schemeTitle: { type: String, required: true },
    provider: { type: String, required: true },
    category: { type: String, default: 'Government Bus Passes' },
    passType: {
      type: String,
      default: 'Free Student Bus Pass',
    },
    sourceLocation: { type: String, default: '' },
    destinationLocation: { type: String, default: 'College Campus' },
    routeDetails: { type: String, default: '' },
    travelRequirements: { type: String, required: true },
    contactPhone: { type: String, default: '' },
    supportingDocuments: [{ type: String }],
    applicationStatus: {
      type: String,
      enum: [
        'Submitted',
        'Under Review',
        'Additional Information Required',
        'Approved',
        'Rejected',
        'Completed',
      ],
      default: 'Submitted',
      index: true,
    },
    status: {
      type: String,
      default: 'Submitted',
    },
    validityPeriod: { type: String, default: 'Academic Year 2026-27' },
    adminRemarks: { type: String, default: '' },
    requiredFollowup: { type: String, default: '' },
    reviewedBy: { type: String, default: '' },
    reviewedAt: { type: Date },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentTransportApplication', StudentTransportApplicationSchema);
