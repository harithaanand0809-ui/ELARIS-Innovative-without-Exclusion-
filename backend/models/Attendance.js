const mongoose = require('mongoose');

const CorrectionLogSchema = new mongoose.Schema({
  correctedBy: { type: String, required: true },
  correctorName: { type: String, default: '' },
  previousStatus: { type: String, required: true },
  newStatus: { type: String, required: true },
  reason: { type: String, required: true },
  correctedAt: { type: Date, default: Date.now },
}, { _id: false });

const AttendanceSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  teacherId: { type: String, default: '' },
  teacherName: { type: String, default: '' },
  classroomId: { type: String, default: '' },
  classroomName: { type: String, default: '' },
  classroom: { type: String, default: '' }, // legacy compatibility
  subjectId: { type: String, default: '' },
  subject: { type: String, required: true },
  sessionId: { type: String, default: '' },
  session: { type: String, default: 'Period 1 (10:00 AM - 11:00 AM)' },
  date: { type: String, required: true }, // e.g. "2026-11-20"
  status: {
    type: String,
    enum: ['PRESENT', 'ABSENT', 'LATE', 'APPROVED_LEAVE', 'HOLIDAY', 'CANCELLED'],
    default: 'PRESENT',
  },
  remarks: { type: String, default: '' },
  recordedBy: { type: String, default: 'Teacher Attendance System' },
  updatedBy: { type: String, default: '' },
  correctionReason: { type: String, default: '' },
  correctionAuditTrail: [CorrectionLogSchema],
  verifiedBy: { type: String, default: 'Teacher Attendance System' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Compound unique index to prevent duplicate attendance per student for the same classroom, date and session
AttendanceSchema.index({ studentId: 1, classroomId: 1, date: 1, session: 1 }, { unique: true });
AttendanceSchema.index({ studentId: 1, date: -1 });
AttendanceSchema.index({ classroomId: 1, date: -1 });

module.exports = mongoose.model('Attendance', AttendanceSchema);
