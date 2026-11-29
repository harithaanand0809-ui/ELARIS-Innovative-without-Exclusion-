const mongoose = require('mongoose');

const StudentProgressSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  attendancePercentage: { type: Number, default: 94 },
  completedLessons: { type: Number, default: 14 },
  pendingLessons: { type: Number, default: 4 },
  learningStreakDays: { type: Number, default: 12 },
  quizScores: [{
    quizTitle: String,
    score: Number,
    maxScore: Number,
    date: { type: Date, default: Date.now },
  }],
  overallScore: { type: Number, default: 88 },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('StudentProgress', StudentProgressSchema);
