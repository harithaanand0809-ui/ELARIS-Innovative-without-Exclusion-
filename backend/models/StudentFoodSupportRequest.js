const mongoose = require('mongoose');

const StudentFoodSupportRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    requestId: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, default: 'Student Scholar' },
    studentEmail: { type: String, default: '' },
    studentDepartment: { type: String, default: 'Engineering' },
    studentYear: { type: String, default: 'First Year' },
    schemeId: { type: String, required: true, index: true },
    schemeTitle: { type: String, required: true },
    provider: { type: String, required: true },
    category: { type: String, default: 'Campus Meal Support' },
    requestDescription: { type: String, required: true },
    notes: { type: String, default: '' },
    supportType: {
      type: String,
      enum: [
        'Free Meal Support',
        'Subsidized Breakfast',
        'Hostel Mess Subsidy',
        'Food Coupon Aid',
        'Emergency Food Relief',
        'Nutrition Grant',
        'Other Food Support',
      ],
      default: 'Free Meal Support',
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

module.exports = mongoose.model('StudentFoodSupportRequest', StudentFoodSupportRequestSchema);
