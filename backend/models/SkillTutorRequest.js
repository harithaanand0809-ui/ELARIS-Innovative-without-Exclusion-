const mongoose = require('mongoose');

const SkillTutorRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true, index: true },
    classroomType: {
      type: String,
      enum: ['PUBLIC', 'PRIVATE'],
      required: true,
      index: true,
    },
    courseId: { type: String, required: true, index: true },
    courseTitle: { type: String, required: true },
    subCategory: { type: String, default: '' },
    learnerId: { type: String, required: true, index: true },
    learnerName: { type: String, required: true },
    learnerEmail: { type: String, default: '' },
    tutorId: { type: String, required: true, index: true },
    teacherUserId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    teachingLanguages: [{ type: String }],
    preferredSchedule: { type: String, default: '' },
    learningMessage: { type: String, default: '' },
    sessionDuration: { type: String, default: '60 mins' },
    configuredFee: { type: Number, required: true, min: 1 },
    confirmedFee: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['Pending Approval', 'Accepted', 'Scheduled', 'Rejected', 'Cancelled'],
      default: 'Pending Approval',
      index: true,
    },
    teacherDecisionNote: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: [
        'Awaiting Acceptance',
        'Awaiting Payment',
        'Payment Submitted - Pending Teacher Verification',
        'Paid',
        'Rejected',
      ],
      default: 'Awaiting Acceptance',
    },
    orderId: { type: String, default: '' },
    transactionId: { type: String, default: '' },
    paymentMethod: { type: String, default: '' },
    paymentReference: { type: String, default: '' },
    paymentSubmittedAt: { type: Date, default: null },
    paymentVerifiedAt: { type: Date, default: null },
    scheduledClassroomId: { type: String, default: '' },
    scheduledClassName: { type: String, default: '' },
    meetUrl: { type: String, default: '' },
    classCode: { type: String, default: '' },
    classSchedule: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SkillTutorRequest', SkillTutorRequestSchema);
