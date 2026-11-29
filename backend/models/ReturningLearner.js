const mongoose = require('mongoose');

const ReturningLearnerSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  previousEducation: { type: String, required: true },
  interruptionReason: { type: String, default: '' },
  learningGoals: [{ type: String }],
  preferredMode: { type: String, enum: ['online', 'hybrid', 'offline'], default: 'online' },
  availableHoursPerWeek: { type: Number, default: 10 },
  recommendedPathways: [{ type: String }],
  status: { type: String, default: 'ACTIVE' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ReturningLearner', ReturningLearnerSchema);
