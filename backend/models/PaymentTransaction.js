const mongoose = require('mongoose');

const PaymentTransactionSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true, index: true },
  orderId: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, default: 'Student' },
  studentEmail: { type: String, default: '' },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: 'Teacher' },
  teacherEmail: { type: String, default: '' },
  classroomId: { type: String, required: true, index: true },
  classroomName: { type: String, required: true },
  classroomType: {
    type: String,
    enum: ['PUBLIC', 'PRIVATE'],
    required: true,
    index: true,
  },
  grossAmount: { type: Number, required: true, min: 0 },
  platformCommissionRate: { type: Number, default: 10 }, // Percentage e.g. 10%
  platformCommissionAmount: { type: Number, default: 0 },
  applicableDeductions: { type: Number, default: 0 },
  netTeacherEarnings: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  paymentMethod: {
    type: String,
    enum: ['UPI', 'NET_BANKING', 'DEBIT_CARD', 'CREDIT_CARD', 'WALLET', 'FREE_PASS'],
    default: 'UPI',
  },
  paymentGateway: { type: String, default: 'ELARIS_PAY' },
  paymentGatewayReference: { type: String, default: '' },
  status: {
    type: String,
    enum: ['SUCCESS', 'PENDING', 'FAILED', 'REFUNDED'],
    default: 'SUCCESS',
    index: true,
  },
  refundDetails: {
    refundId: { type: String, default: null },
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String, default: '' },
    refundedAt: { type: Date, default: null },
    processedBy: { type: String, default: null },
  },
  paymentDate: { type: Date, default: Date.now, index: true },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

PaymentTransactionSchema.index({ teacherId: 1, status: 1 });
PaymentTransactionSchema.index({ classroomId: 1, status: 1 });
PaymentTransactionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PaymentTransaction', PaymentTransactionSchema);
