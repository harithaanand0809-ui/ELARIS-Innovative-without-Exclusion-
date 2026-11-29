const mongoose = require('mongoose');

const StudentAcademicJourneySchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  joiningDate: { type: Date, default: Date.now },
  baselineScore: { type: Number, default: null },
  baselineAssessmentId: { type: String, default: '' },
  baselineAssessmentTitle: { type: String, default: '' },
  baselineEstablishedDate: { type: Date, default: null },
  completedLessons: [{
    lessonId: { type: String, required: true },
    lessonTitle: { type: String, required: true },
    subject: { type: String, required: true },
    source: { type: String, default: 'Curriculum Lesson' },
    completedAt: { type: Date, default: Date.now },
  }],
  milestones: [{
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, default: 'ACADEMIC' },
    badge: { type: String, default: '🎯' },
    achievedAt: { type: Date, default: Date.now },
  }],
  timelineEvents: [{
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ['ACCOUNT_ACTIVATED', 'DIAGNOSTIC_COMPLETED', 'TEST_COMPLETED', 'LESSON_COMPLETED', 'ASSIGNMENT_SUBMITTED', 'MILESTONE_ACHIEVED', 'PERFORMANCE_IMPROVEMENT'],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    subject: { type: String, default: '' },
    score: { type: Number, default: null },
    totalMarks: { type: Number, default: null },
    percentage: { type: Number, default: null },
    dayNumber: { type: Number, default: 1 },
    date: { type: Date, default: Date.now },
    meta: { type: Object, default: {} },
  }],
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('StudentAcademicJourney', StudentAcademicJourneySchema);
