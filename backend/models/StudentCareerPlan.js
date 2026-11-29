const mongoose = require('mongoose');

const StudentCareerPlanSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true, index: true },
  selectedCareerIds: [{ type: String }],
  primaryCareerGoal: {
    careerId: { type: String, default: '' },
    title: { type: String, default: '' },
    category: { type: String, default: '' },
    targetDate: { type: String, default: '2027-06-30' },
    note: { type: String, default: '' },
  },
  savedRoadmaps: [{
    careerId: { type: String, required: true },
    careerTitle: { type: String, required: true },
    category: { type: String, default: '' },
    active: { type: Boolean, default: true },
    startedAt: { type: Date, default: Date.now },
  }],
  completedRoadmapSteps: [{
    careerId: { type: String, required: true },
    stepNumber: { type: Number, required: true },
    stepTitle: { type: String, required: true },
    completedAt: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
  }],
  savedCertifications: [{
    certName: { type: String, required: true },
    issuer: { type: String, default: '' },
    careerId: { type: String, default: '' },
    status: { type: String, enum: ['PLANNED', 'IN_PROGRESS', 'COMPLETED'], default: 'PLANNED' },
    completedAt: { type: Date, default: null },
  }],
  completedProjects: [{
    projectTitle: { type: String, required: true },
    careerId: { type: String, default: '' },
    projectUrl: { type: String, default: '' },
    repoUrl: { type: String, default: '' },
    notes: { type: String, default: '' },
    completedAt: { type: Date, default: Date.now },
  }],
  preferenceAssessment: {
    preferredTypes: [{ type: String }], // 'Technical', 'Government', 'Research', 'Management', 'Creative', 'Entrepreneurship', 'Higher Education'
    technicalInterests: [{ type: String }], // 'Programming', 'Mathematics', 'Electronics', 'Mechanical Design', 'Robotics', 'Artificial Intelligence', 'Communication', 'Research', 'Business', 'Creative Design'
    preferredIndustry: { type: String, default: '' },
    careerPace: { type: String, default: 'Steady' },
    updatedAt: { type: Date, default: Date.now },
  },
  personalNotes: [{
    id: { type: String, required: true },
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    note: { type: String, default: '' },
    careerId: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  }],
  progressPercentage: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('StudentCareerPlan', StudentCareerPlanSchema);
