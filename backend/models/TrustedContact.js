const mongoose = require('mongoose');

const TrustedContactSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  relationship: {
    type: String,
    enum: ['Parent', 'Guardian', 'Teacher', 'Counselor', 'Relative', 'Other'],
    default: 'Parent',
  },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  isVerified: { type: Boolean, default: false },
  verificationCode: { type: String, default: '123456' },
  isEmergencyContact: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('TrustedContact', TrustedContactSchema);
