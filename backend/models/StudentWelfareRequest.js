const mongoose = require('mongoose');

const StudentWelfareRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    requestId: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, default: 'Student Applicant' },
    studentEmail: { type: String, default: '' },
    studentDepartment: { type: String, default: 'Engineering' },
    studentYear: { type: String, default: 'First Year' },
    schemeId: { type: String, required: true, index: true },
    schemeTitle: { type: String, required: true },
    provider: { type: String, required: true },
    category: { type: String, default: 'Student Healthcare' },
    requestDescription: { type: String, required: true },
    notes: { type: String, default: '' },
    supportType: {
      type: String,
      enum: [
        'Medical Assistance',
        'Mental Health Support',
        'Disability Device',
        'Emergency Grant',
        'Health Insurance Enrollment',
        'Nutrition & Wellness',
        'Other Welfare Assistance',
      ],
      default: 'Medical Assistance',
    },
    urgencyLevel: {
      type: String,
      enum: ['Normal', 'Urgent', 'Emergency'],
      default: 'Normal',
    },
    supportingDocuments: [{ type: String }],
    contactPhone: { type: String, default: '' },
    requestStatus: {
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
    adminRemarks: { type: String, default: '' },
    requiredFollowup: { type: String, default: '' },
    reviewedBy: { type: String, default: '' },
    reviewedAt: { type: Date },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentWelfareRequest', StudentWelfareRequestSchema);
