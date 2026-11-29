const mongoose = require('mongoose');

const StaffMessageSchema = new mongoose.Schema({
  messageId: { type: String, required: true, unique: true },
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  senderRole: { type: String, default: 'teacher' },
  recipientId: { type: String, required: true },
  recipientName: { type: String, required: true },
  recipientRole: { type: String, default: 'teacher' },
  subject: { type: String, default: 'Academic Collaboration' },
  content: { type: String, required: true },
  attachmentUrl: { type: String, default: '' },
  read: { type: Boolean, default: false },
  readAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

StaffMessageSchema.index({ senderId: 1, recipientId: 1 });
StaffMessageSchema.index({ recipientId: 1, read: 1 });
StaffMessageSchema.index({ createdAt: 1 });

module.exports = mongoose.model('StaffMessage', StaffMessageSchema);
