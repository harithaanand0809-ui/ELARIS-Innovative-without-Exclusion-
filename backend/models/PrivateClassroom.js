const mongoose = require('mongoose');

const LearningMaterialSubSchema = new mongoose.Schema({
  id: { type: String, default: () => `mat-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` },
  title: { type: String, required: true },
  type: { type: String, default: 'Document' }, // Document, PDF, Syllabus, Lecture Notes, Code Repository
  url: { type: String, default: '' },
  uploadedAt: { type: Date, default: Date.now },
}, { _id: false });

const AssignmentSubSchema = new mongoose.Schema({
  id: { type: String, default: () => `asg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` },
  title: { type: String, required: true },
  dueDate: { type: String, default: 'Upcoming' },
  totalMarks: { type: Number, default: 100 },
  description: { type: String, default: '' },
  submissionCount: { type: Number, default: 0 },
}, { _id: false });

const AnnouncementSubSchema = new mongoose.Schema({
  id: { type: String, default: () => `anc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` },
  title: { type: String, required: true },
  message: { type: String, required: true },
  date: { type: String, default: () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) },
}, { _id: false });

const EnrollmentSubSchema = new mongoose.Schema({
  enrollmentId: { type: String, required: true },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  enrolledAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['ACTIVE', 'DROPPED', 'EXPIRED'], default: 'ACTIVE' },
}, { _id: false });

const PrivateClassroomSchema = new mongoose.Schema({
  classId: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true }, // e.g. "ELARIS-CSE-2026"
  className: { type: String, required: true },
  subject: { type: String, required: true },
  teacherName: { type: String, required: true },
  teacherId: { type: String, default: '' },
  department: { type: String, required: true },
  academicYear: { type: String, default: '2025-2026' },
  description: { type: String, default: '' },
  capacity: { type: Number, default: 40 },
  schedule: { type: String, default: 'Mondays & Wednesdays (10:00 AM – 11:30 AM)' },
  status: { 
    type: String, 
    enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED'], 
    default: 'ACTIVE' 
  },
  codeExpiresAt: { type: Date, default: null }, // null = never expires
  members: [{ type: String }], // Array of unique studentIds
  enrollments: [EnrollmentSubSchema],
  learningMaterials: [LearningMaterialSubSchema],
  assignments: [AssignmentSubSchema],
  announcements: [AnnouncementSubSchema],
  meetUrl: { type: String, default: null },
  hasValidMeetUrl: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

PrivateClassroomSchema.index({ status: 1 });
PrivateClassroomSchema.index({ members: 1 });

module.exports = mongoose.model('PrivateClassroom', PrivateClassroomSchema);
