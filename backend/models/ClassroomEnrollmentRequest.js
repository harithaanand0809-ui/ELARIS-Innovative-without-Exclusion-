const mongoose = require('mongoose');

const ClassroomEnrollmentRequestSchema = new mongoose.Schema({
  requestId: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, default: '' },
  classroomId: { type: String, required: true, index: true },
  classroomName: { type: String, required: true },
  classroomType: {
    type: String,
    enum: ['PUBLIC', 'PRIVATE'],
    required: true,
    index: true,
  },
  subject: { type: String, required: true },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: 'Ms. Anitha R' },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Partially Paid', 'Pending', 'Fee Waived', 'Free Access'],
    default: 'Free Access',
  },
  requestStatus: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Denied', 'Cancelled'],
    default: 'Pending',
    index: true,
  },
  requestDate: { type: Date, default: Date.now, index: true },
  decisionDate: { type: Date, default: null },
  decisionBy: { type: String, default: null },
  rejectionReason: { type: String, default: '' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Index to ensure efficient querying per classroom and per teacher
ClassroomEnrollmentRequestSchema.index({ classroomId: 1, studentId: 1 });
ClassroomEnrollmentRequestSchema.index({ teacherId: 1, classroomType: 1, requestStatus: 1 });

module.exports = mongoose.model('ClassroomEnrollmentRequest', ClassroomEnrollmentRequestSchema);
