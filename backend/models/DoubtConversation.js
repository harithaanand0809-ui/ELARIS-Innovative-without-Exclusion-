const mongoose = require('mongoose');

const DoubtMessageSchema = new mongoose.Schema({
  messageId: { type: String, required: true },
  senderRole: { type: String, enum: ['student', 'teacher'], required: true },
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const DoubtConversationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, default: '' },
  studentPortal: { type: String, default: 'returning_learner' },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, required: true },
  teacherEmail: { type: String, default: '' },
  subject: { type: String, required: true },
  title: { type: String, required: true },
  status: {
    type: String,
    enum: ['Sent', 'Awaiting Teacher Reply', 'Replied', 'Resolved'],
    default: 'Sent',
    index: true
  },
  messages: [DoubtMessageSchema],
  unreadByTeacher: { type: Boolean, default: true },
  unreadByStudent: { type: Boolean, default: false },
  lastMessage: { type: String, default: '' },
  lastSenderRole: { type: String, enum: ['student', 'teacher'], default: 'student' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('DoubtConversation', DoubtConversationSchema);
