const mongoose = require('mongoose');

const ReturningLearnerSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  studentId: { type: String, default: '' },
  fullName: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  dateOfBirth: { type: String, default: '' },
  gender: { type: String, default: '' },
  previousEducationLevel: { type: String, default: '' },
  lastCompletedClass: { type: String, default: '' },
  lastStudiedYear: { type: String, default: '' },
  previousInstitution: { type: String, default: '' },
  state: { type: String, default: '' },
  district: { type: String, default: '' },
  preferredLearningLanguage: { type: String, default: 'en' },
  previousEducation: { type: String, default: '' },
  interruptionReason: { type: String, default: '' },
  learningGoals: [{ type: String }],
  preferredMode: { type: String, enum: ['online', 'hybrid', 'offline'], default: 'online' },
  availableHoursPerWeek: { type: Number, default: 10 },
  recommendedPathways: [{ type: String }],
  bridgeCoursesEnrolled: [{ type: String }],
  academicCreditsTransferred: { type: Number, default: 0 },
  status: { type: String, default: 'ACTIVE' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ReturningLearner', ReturningLearnerSchema);

