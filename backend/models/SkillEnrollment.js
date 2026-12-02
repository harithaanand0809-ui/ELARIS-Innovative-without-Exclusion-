const mongoose = require('mongoose');

const SkillEnrollmentSchema = new mongoose.Schema(
  {
    enrollmentId: { type: String, required: true, unique: true },
    learnerId: { type: String, required: true, index: true },
    courseId: { type: String, required: true, index: true },
    courseTitle: { type: String, required: true },
    category: { type: String, required: true },
    subCategory: { type: String, default: '' },
    completedLessonIds: [{ type: String }],
    totalLessons: { type: Number, default: 1 },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['ENROLLED', 'IN_PROGRESS', 'COMPLETED'],
      default: 'ENROLLED',
    },
    enrolledAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    lastAccessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

SkillEnrollmentSchema.index({ learnerId: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model('SkillEnrollment', SkillEnrollmentSchema);
