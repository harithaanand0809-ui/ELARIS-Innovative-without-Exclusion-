const mongoose = require('mongoose');

const NgoTransactionSubSchema = new mongoose.Schema({
  transactionId: { type: String, required: true },
  paymentReference: { type: String, default: '' },
  paymentPeriod: { type: String, default: 'Monthly' },
  paymentDate: { type: Date, default: Date.now },
  amount: { type: Number, required: true },
  paymentMethod: { type: String, default: 'Direct Bank Transfer (NEFT/RTGS)' },
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Paid', 'Failed', 'On Hold'],
    default: 'Paid',
  },
  notes: { type: String, default: '' },
}, { _id: false });

const PublicClassroomNgoPaymentSchema = new mongoose.Schema({
  classroomId: { type: String, required: true, index: true },
  classroomName: { type: String, required: true },
  subject: { type: String, required: true },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: 'Ms. Anitha R' },
  hasAgreement: { type: Boolean, default: false },
  ngoId: { type: String, default: '' },
  ngoName: { type: String, default: '' },
  teachingPeriod: { type: String, default: 'Academic Term 2025–2026' },
  agreementReference: { type: String, default: '' },
  agreedAmount: { type: Number, default: 0 },
  paymentFrequency: { type: String, default: 'Monthly' },
  amountPaid: { type: Number, default: 0 },
  pendingAmount: { type: Number, default: 0 },
  lastPaymentDate: { type: Date, default: null },
  agreementStatus: {
    type: String,
    enum: ['Active', 'Fully Disbursed', 'Pending Review', 'No Agreement'],
    default: 'No Agreement',
  },
  transactions: [NgoTransactionSubSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

PublicClassroomNgoPaymentSchema.index({ classroomId: 1, teacherId: 1 }, { unique: true });

module.exports = mongoose.model('PublicClassroomNgoPayment', PublicClassroomNgoPaymentSchema);
