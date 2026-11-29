const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema({
  messageId: { type: String, required: true },
  sender: { type: String, enum: ['student', 'ai'], required: true },
  text: { type: String, required: true },
  imageUrl: { type: String, default: '' },
  audioUrl: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
});

const StudentAiChatSchema = new mongoose.Schema({
  chatId: { type: String, required: true, unique: true },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, default: 'Student' },
  department: { type: String, default: 'Engineering' },
  academicYear: { type: String, default: '1st Year' },
  semester: { type: Number, default: 1 },
  title: { type: String, default: 'Academic Q&A' },
  messages: [ChatMessageSchema],
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

StudentAiChatSchema.index({ studentId: 1, updatedAt: -1 });

module.exports = mongoose.model('StudentAiChat', StudentAiChatSchema);
