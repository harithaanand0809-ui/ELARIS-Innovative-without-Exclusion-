const mongoose = require('mongoose');

const PayoutRequestSchema = new mongoose.Schema({
  payoutId: { type: String, required: true, unique: true, index: true },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: '' },
  teacherEmail: { type: String, default: '' },
  requestedAmount: { type: Number, required: true, min: 1 },
  payoutMethod: {
    type: String,
    enum: ['BANK_TRANSFER', 'UPI'],
    default: 'BANK_TRANSFER',
  },
  accountDetailsMasked: {
    accountNumberMasked: { type: String, default: '•••• •••• •••• 4821' },
    ifscCode: { type: String, default: 'HDFC0001234' },
    bankName: { type: String, default: 'HDFC Bank' },
    accountHolderName: { type: String, default: '' },
    upiIdMasked: { type: String, default: '' },
  },
  status: {
    type: String,
    enum: ['Requested', 'Under Review', 'Processing', 'Completed', 'Rejected'],
    default: 'Requested',
    index: true,
  },
  rejectionReason: { type: String, default: '' },
  processedBy: { type: String, default: null },
  processedAt: { type: Date, default: null },
  transactionReference: { type: String, default: '' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
});

PayoutRequestSchema.index({ teacherId: 1, status: 1 });
PayoutRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PayoutRequest', PayoutRequestSchema);
