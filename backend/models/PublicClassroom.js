const mongoose = require('mongoose');

const PublicClassroomSchema = new mongoose.Schema({
  key: { type: String, default: 'primary', unique: true },
  teacherName: { type: String, default: 'Ms. Anitha R' },
  subjectName: { type: String, default: 'Data Structures' },
  totalStudents: { type: Number, default: 428 },
  classDay: { type: String, default: 'Monday – Friday' },
  classTime: { type: String, default: '10:00 AM – 11:00 AM' },
  classDepartment: { type: String, default: 'B.E. CSE – Semester 1' },
  status: { type: String, default: 'Active' },
  mode: { type: String, default: 'online' },
  meetUrl: { type: String, default: 'https://meet.google.com/qrs-twuv-xyz' },
  hasConfiguredMeetUrl: { type: Boolean, default: true },
  isDemoData: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PublicClassroom', PublicClassroomSchema);
