const mongoose = require('mongoose');

const TeacherChatMessageSchema = new mongoose.Schema({
  messageId: { type: String, required: true },
  sender: { type: String, enum: ['teacher', 'ai'], required: true },
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const TeacherAiChatSchema = new mongoose.Schema({
  chatId: { type: String, required: true, unique: true },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: 'Teacher' },
  department: { type: String, default: 'Computer Science and Engineering' },
  title: { type: String, default: 'Teaching & Classroom Session' },
  messages: [TeacherChatMessageSchema],
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

TeacherAiChatSchema.index({ teacherId: 1, updatedAt: -1 });

module.exports = mongoose.model('TeacherAiChat', TeacherAiChatSchema);
