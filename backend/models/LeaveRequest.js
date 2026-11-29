const mongoose = require('mongoose');

const LeaveRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  classroomId: { type: String, default: '' },
  classroomName: { type: String, default: '' },
  subject: { type: String, default: 'All Enrolled Subjects' },
  startDate: { type: String, required: true }, // "YYYY-MM-DD"
  endDate: { type: String, required: true },   // "YYYY-MM-DD"
  reason: { type: String, required: true },
  documentUrl: { type: String, default: '' },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
  },
  reviewedBy: { type: String, default: '' },
  reviewerName: { type: String, default: '' },
  reviewedAt: { type: Date },
  reviewRemarks: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

LeaveRequestSchema.index({ studentId: 1, startDate: 1, endDate: 1 });
LeaveRequestSchema.index({ status: 1 });

module.exports = mongoose.model('LeaveRequest', LeaveRequestSchema);
