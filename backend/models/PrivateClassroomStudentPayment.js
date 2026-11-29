const mongoose = require('mongoose');

const StudentPaymentHistorySubSchema = new mongoose.Schema({
  transactionId: { type: String, required: true },
  orderId: { type: String, default: '' },
  paymentDate: { type: Date, default: Date.now },
  paymentPeriod: { type: String, default: 'Full Course 2026' },
  amountPaid: { type: Number, required: true },
  paymentMethod: { type: String, default: 'UPI' },
  paymentReference: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Paid', 'Partially Paid', 'Pending', 'Failed', 'Refunded'],
    default: 'Paid',
  },
  notes: { type: String, default: '' },
}, { _id: false });

const PrivateClassroomStudentPaymentSchema = new mongoose.Schema({
  classroomId: { type: String, required: true, index: true },
  className: { type: String, required: true },
  subject: { type: String, default: '' },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: 'Ms. Anitha R' },
  configuredFee: { type: Number, required: true, default: 1500 },
  paymentFrequency: { type: String, default: 'Per Course' },
  paymentPeriod: { type: String, default: 'Fall Semester 2026' },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, default: '' },
  amountPaid: { type: Number, default: 0 },
  outstandingBalance: { type: Number, default: 1500 },
  lastPaymentDate: { type: Date, default: null },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Partially Paid', 'Pending', 'Overdue', 'Failed', 'Refunded', 'Fee Waived'],
    default: 'Pending',
    index: true,
  },
  feeWaivedReason: { type: String, default: '' },
  paymentHistory: [StudentPaymentHistorySubSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

PrivateClassroomStudentPaymentSchema.index({ classroomId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('PrivateClassroomStudentPayment', PrivateClassroomStudentPaymentSchema);
