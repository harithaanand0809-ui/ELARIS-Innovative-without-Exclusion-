const mongoose = require('mongoose');

const SkillLearnerProfileSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  portalLearnerId: { type: String, default: '' },
  fullName: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  dateOfBirth: { type: String, default: '' },
  educationalQualification: { type: String, default: '' },
  currentSkillLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Professional Transition'],
    default: 'Beginner',
  },
  interestedSkillAreas: [{ type: String }],
  preferredTrainingMode: {
    type: String,
    enum: ['Online Self-Paced', 'Live Mentorship', 'Hybrid Practical Labs', 'Apprenticeship Track'],
    default: 'Online Self-Paced',
  },
  preferredLearningLanguage: { type: String, default: 'en' },
  state: { type: String, default: '' },
  district: { type: String, default: '' },
  completedBootcamps: [{ type: String }],
  practicalCertifications: [{ type: String }],
  portfolioProjects: [
    {
      title: { type: String },
      url: { type: String },
      verified: { type: Boolean, default: false },
    },
  ],
  status: { type: String, default: 'ACTIVE' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('SkillLearnerProfile', SkillLearnerProfileSchema);
