const mongoose = require('mongoose');

const SkillLessonSubSchema = new mongoose.Schema(
  {
    lessonId: { type: String, required: true },
    title: { type: String, required: true },
    durationMinutes: { type: Number, default: 30 },
    summary: { type: String, default: '' },
    resourceUrl: { type: String, default: '' },
  },
  { _id: false }
);

const SkillCourseSchema = new mongoose.Schema(
  {
    courseId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, index: true },
    category: {
      type: String,
      required: true,
      enum: ['Technical Skills', 'Digital & AI Skills', 'Vocational Skills', 'Soft Skills'],
      index: true,
    },
    subCategory: { type: String, required: true, index: true },
    description: { type: String, required: true },
    syllabus: [{ type: String }],
    lessons: [SkillLessonSubSchema],
    topicsCovered: [{ type: String }],
    learningOutcomes: [{ type: String }],
    difficultyLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    duration: { type: String, required: true },
    prerequisites: { type: String, default: 'None' },
    practicalProjects: [{ type: String }],
    skillsGained: [{ type: String }],
    eligibility: { type: String, default: 'Open to Skill Development Learners' },
    practicalRequirements: { type: String, default: 'Self-paced exercises & guided practice' },
    provider: { type: String, required: true },
    officialUrl: { type: String, default: '' },
    learningMode: { type: String, default: 'Online Self-Paced + Guided Practice' },
    relatedAssessmentId: { type: String, default: '' },
    enrolmentAvailable: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SkillCourse', SkillCourseSchema);
