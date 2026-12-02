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
  skillsToImprove: [{ type: String }],
  preferredTrainingMode: {
    type: String,
    enum: ['Online Self-Paced', 'Live Mentorship', 'Hybrid Practical Labs', 'Apprenticeship Track'],
    default: 'Online Self-Paced',
  },
  preferredLearningLanguage: { type: String, default: 'en' },
  state: { type: String, default: '' },
  district: { type: String, default: '' },
  bio: { type: String, default: '' },
  selectedSkillGoal: {
    type: String,
    enum: ['', 'Learn Skills', 'Get Certified', 'Find a Job', 'Upgrade Skills'],
    default: '',
  },
  careerPreferences: {
    targetRole: { type: String, default: '' },
    preferredSector: { type: String, default: '' },
    workExperienceYears: { type: String, default: '0-1 Years' },
    careerGoals: { type: String, default: '' },
  },
  notificationPreferences: {
    classroomInvites: { type: Boolean, default: true },
    tutorUpdates: { type: Boolean, default: true },
    assessmentsAndCerts: { type: Boolean, default: true },
    jobAndSchemeAlerts: { type: Boolean, default: true },
  },
  privacyPreferences: {
    showProfileToTutors: { type: Boolean, default: true },
    showCertificatesInVerification: { type: Boolean, default: true },
  },
  classroomStatuses: [
    {
      classroomId: { type: String, required: true },
      classroomType: { type: String, enum: ['PUBLIC', 'PRIVATE'], required: true },
      status: {
        type: String,
        enum: ['Available', 'Invitation Opened', 'Awaiting Confirmation', 'Joined', 'Closed'],
        default: 'Available',
      },
      updatedAt: { type: Date, default: Date.now },
    },
  ],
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
