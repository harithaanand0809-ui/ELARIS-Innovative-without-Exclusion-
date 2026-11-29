const mongoose = require('mongoose');

const SubmissionHistorySchema = new mongoose.Schema({
  version: { type: Number, default: 1 },
  submittedAt: { type: Date, default: Date.now },
  answerText: { type: String, default: '' },
  fileName: { type: String, default: '' },
  fileUrl: { type: String, default: '' },
  fileSize: { type: Number, default: 0 },
  fileType: { type: String, default: '' },
  submissionType: { type: String, enum: ['text', 'file', 'both'], default: 'both' },
  teacherFeedback: { type: String, default: '' },
  correctionNotes: { type: String, default: '' },
  reviewStatus: { type: String, default: 'Pending Review' },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: String, default: '' },
}, { _id: false });

const SubmissionSchema = new mongoose.Schema({
  submissionId: { type: String, default: () => `sub-${Date.now()}-${Math.random().toString(36).substr(2, 6)}` },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  studentEmail: { type: String, default: '' },
  answerText: { type: String, default: '' },
  fileAttachment: { type: String, default: '' },
  fileName: { type: String, default: '' },
  fileUrl: { type: String, default: '' },
  fileSize: { type: Number, default: 0 },
  fileType: { type: String, default: '' },
  submissionType: {
    type: String,
    enum: ['text', 'file', 'both'],
    default: 'both',
  },
  status: {
    type: String,
    enum: ['SUBMITTED', 'LATE_SUBMITTED', 'NOT_SUBMITTED', 'RETURNED_FOR_CORRECTION', 'RESUBMITTED', 'GRADED'],
    default: 'SUBMITTED',
  },
  reviewStatus: {
    type: String,
    enum: ['Pending Review', 'Reviewed', 'Returned for Correction', 'Resubmitted'],
    default: 'Pending Review',
  },
  evaluationStatus: {
    type: String,
    default: 'Pending Evaluation',
  },
  // Legacy fields kept optional for non-breaking backward compatibility only - NEVER used or exposed in new homework
  grade: { type: Number, default: null },
  maxMarks: { type: Number, default: null },
  teacherFeedback: { type: String, default: '' },
  feedback: { type: String, default: '' },
  correctionNotes: { type: String, default: '' },
  submittedAt: { type: Date, default: Date.now },
  isLate: { type: Boolean, default: false },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: String, default: '' },
  evaluatedAt: { type: Date, default: null },
  evaluatedBy: { type: String, default: '' },
  history: [SubmissionHistorySchema],
});

const DoubtSchema = new mongoose.Schema({
  id: String,
  studentId: String,
  studentName: String,
  question: String,
  answer: String,
  status: { type: String, enum: ['OPEN', 'RESOLVED'], default: 'OPEN' },
  askedAt: { type: Date, default: Date.now },
});

const AttachmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  fileType: { type: String, default: '' },
  fileSize: { type: Number, default: 0 },
}, { _id: false });

const AssignedStudentSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, default: '' },
  studentEmail: { type: String, default: '' },
}, { _id: false });

const AssignmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true },
  subject: { type: String, required: true },
  classroomId: { type: String, default: 'cls-1795565498631', index: true },
  classroomName: { type: String, default: 'Data Structures and Algorithms' },
  classroomType: { type: String, enum: ['PUBLIC', 'PRIVATE'], default: 'PUBLIC', index: true },
  teacherId: { type: String, default: 'usr-teacher-001', index: true },
  teacherName: { type: String, default: 'Ms. Anitha R' },
  description: { type: String, required: true },
  instructions: { type: String, default: 'Submit your solution or upload homework file.' },
  tasks: { type: String, default: '' }, // Questions or Tasks
  assignedDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
  dueDate: { type: String, required: true },
  submissionDeadline: { type: String, default: '' },
  submissionType: {
    type: String,
    enum: ['text', 'file', 'both'],
    default: 'both',
  },
  visibility: {
    type: String,
    enum: ['classroom', 'selected_students'],
    default: 'classroom',
  },
  assignedStudents: [AssignedStudentSchema],
  attachments: [AttachmentSchema],
  status: {
    type: String,
    enum: ['DRAFT', 'PUBLISHED', 'CLOSED'],
    default: 'PUBLISHED',
  },
  allowResubmission: { type: Boolean, default: true },
  // Legacy total marks preserved optionally on schema only, never displayed or calculated in homework
  totalMarks: { type: Number, default: null },
  submissions: [SubmissionSchema],
  doubts: [DoubtSchema],
}, { timestamps: true });

AssignmentSchema.index({ classroomId: 1, teacherId: 1, status: 1 });

module.exports = mongoose.model('Assignment', AssignmentSchema);
