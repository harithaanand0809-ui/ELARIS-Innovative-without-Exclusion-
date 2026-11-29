const mongoose = require('mongoose');

const EnrollmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  classId: { type: String, required: true },
  studentId: { type: String, default: 'student-001' },
  studentName: { type: String, default: 'Student' },
  classroomType: { type: String, enum: ['PUBLIC', 'PRIVATE'], default: 'PUBLIC' },
  status: { type: String, enum: ['ACTIVE', 'DROPPED', 'EXPIRED'], default: 'ACTIVE' },
  enrolledAt: { type: Date, default: Date.now },
});

// Compound unique index ensuring one student can have only ONE active enrollment record per classroom
EnrollmentSchema.index({ classId: 1, studentId: 1 }, { unique: true });
EnrollmentSchema.index({ studentId: 1 });
EnrollmentSchema.index({ classId: 1 });

module.exports = mongoose.model('Enrollment', EnrollmentSchema);
