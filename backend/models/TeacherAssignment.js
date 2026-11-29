const mongoose = require('mongoose');

const TeacherAssignmentSchema = new mongoose.Schema({
  teacherId: { type: String, required: true, unique: true }, // e.g. 'usr-teacher-001'
  teacherName: { type: String, required: true },
  department: { type: String, required: true }, // e.g. 'B.E. Computer Science and Engineering'
  designation: { type: String, default: 'Assistant Professor' },
  assignedYears: [{ type: String }], // e.g. ['1st Year']
  assignedSemesters: [{ type: Number }], // e.g. [1, 2]
  assignedSubjects: [{ type: String }], // e.g. ['Data Structures and Algorithms']
  assignedClasses: [{ type: String }], // e.g. ['cls-1795442494897']
  allowDirectPublish: { type: Boolean, default: false }, // Default: approval workflow (PENDING_REVIEW)
  updatedAt: { type: Date, default: Date.now },
});

TeacherAssignmentSchema.index({ department: 1 });

module.exports = mongoose.model('TeacherAssignment', TeacherAssignmentSchema);
