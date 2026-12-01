const mongoose = require('mongoose');

// 1. Learning Reflection Schema
const LearningReflectionSchema = new mongoose.Schema({
  reflectionId: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  whatILearned: { type: String, required: true, trim: true },
  whatIUnderstood: { type: String, required: true, trim: true },
  whatIFoundInteresting: { type: String, required: true, trim: true },
  whatIWantToImprove: { type: String, default: '', trim: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// 2. Key Takeaway Schema
const KeyTakeawaySchema = new mongoose.Schema({
  takeawayId: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  keyIdea: { type: String, required: true, trim: true },
  subjectOrTopic: { type: String, default: '', trim: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// 3. Personal Note Schema
const PersonalNoteSchema = new mongoose.Schema({
  noteId: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

const LearningReflection = mongoose.model('LearningReflection', LearningReflectionSchema);
const KeyTakeaway = mongoose.model('KeyTakeaway', KeyTakeawaySchema);
const PersonalNote = mongoose.model('PersonalNote', PersonalNoteSchema);

module.exports = {
  LearningReflection,
  KeyTakeaway,
  PersonalNote
};
