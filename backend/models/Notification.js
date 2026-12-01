const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['classroom', 'assignment', 'scholarship', 'tutor', 'safety', 'system', 'opportunity', 'career', 'OPPORTUNITY', 'certificate', 'CERTIFICATE', 'payment', 'payout', 'doubt'],
    default: 'system',
  },
  read: { type: Boolean, default: false },
  link: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Notification', NotificationSchema);
