const mongoose = require('mongoose');

const ChatbotConversationSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  messages: [{
    id: String,
    sender: { type: String, enum: ['user', 'bot'], required: true },
    text: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  }],
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ChatbotConversation', ChatbotConversationSchema);
