const mongoose = require('mongoose');

const IslLearnerProfileSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  portalLearnerId: { type: String, default: '' },
  fullName: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  dateOfBirth: { type: String, default: '' },
  preferredCommunicationLanguage: { type: String, default: 'Indian Sign Language (ISL)' },
  islLearningExperience: {
    type: String,
    enum: ['None / First Time', 'Under 1 Year', '1-3 Years', 'Native / Fluent Signer'],
    default: 'None / First Time',
  },
  learningLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Returning ISL Learner'],
    default: 'Beginner',
  },
  preferredLearningMode: {
    type: String,
    enum: ['Visual Interactive AI', 'Video Sign Modules', 'Live Deaf Educator Sessions', 'Blended Classroom'],
    default: 'Visual Interactive AI',
  },
  state: { type: String, default: '' },
  district: { type: String, default: '' },
  accessibilityPreferences: {
    highContrastVisuals: { type: Boolean, default: false },
    subtitlesCaptionsAlways: { type: Boolean, default: true },
    avatarMirrorAssistance: { type: Boolean, default: true },
    hapticFeedbackEnabled: { type: Boolean, default: false },
    customNotes: { type: String, default: '' },
  },
  status: { type: String, default: 'ACTIVE' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('IslLearnerProfile', IslLearnerProfileSchema);
