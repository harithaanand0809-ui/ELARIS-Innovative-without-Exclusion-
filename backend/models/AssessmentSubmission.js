const mongoose = require('mongoose');

const QuestionBreakdownSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  questionText: { type: String, default: '' },
  questionType: { type: String, default: 'MCQ' },
  studentAnswer: { type: mongoose.Schema.Types.Mixed },
  correctAnswer: { type: mongoose.Schema.Types.Mixed },
  isCorrect: { type: Boolean, default: false },
  marksAwarded: { type: Number, default: 0 },
  maxMarks: { type: Number, default: 4 },
  explanation: { type: String, default: '' },
  teacherComment: { type: String, default: '' },
  isDescriptive: { type: Boolean, default: false },
  needsManualEvaluation: { type: Boolean, default: false },
}, { _id: false });

const AssessmentSubmissionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // e.g. 'sub-1795...'
  assessmentId: { type: String, required: true },
  assessmentTitle: { type: String, required: true },
  subject: { type: String, default: 'General' },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  classroomId: { type: String, default: '' },
  teacherId: { type: String, default: '' },
  
  attemptNumber: { type: Number, default: 1 },
  startedAt: { type: Date, default: Date.now },
  submittedAt: { type: Date },
  timeTakenMinutes: { type: Number, default: 0 },
  
  answers: { type: mongoose.Schema.Types.Mixed, default: {} }, // map of questionId -> student response
  markedForReview: [{ type: String }],
  
  score: { type: Number, default: 0 },
  totalMarks: { type: Number, default: 20 },
  percentage: { type: Number, default: 0 },
  totalQuestions: { type: Number, default: 0 },
  correctAnswers: { type: Number, default: 0 },
  incorrectAnswers: { type: Number, default: 0 },
  unanswered: { type: Number, default: 0 },
  
  isDiagnostic: { type: Boolean, default: false },
  isBaseline: { type: Boolean, default: false },
  teacherFeedback: { type: String, default: '' },
  evaluatedBy: { type: String, default: '' },
  evaluatedAt: { type: Date },
  
  status: {
    type: String,
    enum: ['IN_PROGRESS', 'SUBMITTED', 'GRADED', 'PENDING_EVALUATION'],
    default: 'SUBMITTED',
  },
  
  questionBreakdown: [QuestionBreakdownSchema],
}, {
  timestamps: true,
});

// Compound unique index to strictly prevent duplicate submissions / attempts
AssessmentSubmissionSchema.index(
  { assessmentId: 1, studentId: 1, attemptNumber: 1 },
  { unique: true }
);

AssessmentSubmissionSchema.index({ studentId: 1, status: 1 });
AssessmentSubmissionSchema.index({ teacherId: 1, status: 1 });
AssessmentSubmissionSchema.index({ classroomId: 1 });

module.exports = mongoose.model('AssessmentSubmission', AssessmentSubmissionSchema);
