const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  question: { type: String, required: true },
  type: {
    type: String,
    enum: ['MCQ', 'MULTI_SELECT', 'TRUE_FALSE', 'SHORT_ANSWER', 'DESCRIPTIVE'],
    default: 'MCQ',
  },
  options: [{ type: String }],
  correctOptionIndex: { type: Number, default: 0 },
  correctOptionIndices: [{ type: Number }],
  correctAnswerText: { type: String, default: '' },
  rubric: { type: String, default: '' },
  marks: { type: Number, default: 4 },
  topic: { type: String, default: 'General' },
  explanation: { type: String, default: '' },
}, { _id: false });

const AssessmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // e.g. 'test-1795... ' or 'asmt-dsa-01'
  title: { type: String, required: true },
  subject: { type: String, required: true },
  department: { type: String, default: 'General' },
  academicYear: { type: String, default: 'All Years' },
  semester: { type: Number, default: 1 },
  
  // Teacher Single Source of Truth References
  teacherId: { type: String, default: '' }, // e.g. 'usr-teacher-001'
  teacherName: { type: String, default: '' }, // e.g. 'Ms. Anitha R'
  classroomId: { type: String, default: '' }, // e.g. 'cls-1795565498631'
  classroomName: { type: String, default: '' },
  
  // Assignment targeting
  assignedStudentIds: [{ type: String }], // empty = all students enrolled in classroom
  assignmentType: {
    type: String,
    enum: ['CLASSROOM', 'INDIVIDUAL', 'ALL'],
    default: 'CLASSROOM',
  },
  
  description: { type: String, default: '' },
  instructions: { type: String, default: 'Read each question carefully. Choose the best answer.' },
  
  totalQuestions: { type: Number, default: 5 },
  totalMarks: { type: Number, default: 20 },
  maxMarks: { type: Number, default: 20 },
  durationMinutes: { type: Number, default: 30 },
  
  // Exact Schedule Configuration
  startDate: { type: String, default: '' }, // e.g. '2026-11-26'
  startTime: { type: String, default: '' }, // e.g. '10:00 AM'
  startDateTime: { type: Date },
  endDate: { type: String, default: '' },
  endTime: { type: String, default: '' },
  endDateTime: { type: Date },
  deadline: { type: String, default: '' },
  deadlineDateTime: { type: Date },
  
  // Status & Control
  status: {
    type: String,
    enum: ['DRAFT', 'UPCOMING', 'ACTIVE', 'CLOSED', 'CANCELLED'],
    default: 'ACTIVE',
  },
  isPublished: { type: Boolean, default: true },
  allowRetake: { type: Boolean, default: false },
  maxAttempts: { type: Number, default: 1 },
  isDiagnostic: { type: Boolean, default: false },
  
  questions: [QuestionSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Indexes for fast querying and duplicate prevention
AssessmentSchema.index({ teacherId: 1 });
AssessmentSchema.index({ classroomId: 1 });
AssessmentSchema.index({ assignedStudentIds: 1 });
AssessmentSchema.index({ status: 1 });
AssessmentSchema.index({ startDateTime: 1, endDateTime: 1 });

module.exports = mongoose.model('Assessment', AssessmentSchema);
