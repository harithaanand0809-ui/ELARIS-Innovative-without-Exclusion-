const mongoose = require('mongoose');

const TutorRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  studentName: { type: String, default: 'Student' },
  studentEmail: { type: String, default: '' },
  studentDepartment: { type: String, default: '' },
  tutorId: { type: String, required: true },
  tutorName: { type: String, required: true },
  mentorshipType: { type: String, enum: ['PUBLIC', 'PRIVATE'], default: 'PUBLIC' },
  subject: { type: String, required: true },
  reason: { type: String, default: 'Academic support and conceptual clarity' },
  preferredSchedule: { type: String, default: 'Evenings' },
  preferredLanguage: { type: String, default: 'English' },
  modePreference: { type: String, enum: ['online', 'offline', 'both'], default: 'online' },
  message: { type: String, required: true },
  selectedSlotId: { type: String, default: null },
  selectedSlotDetails: {
    day: { type: String, default: '' },
    startTime: { type: String, default: '' },
    endTime: { type: String, default: '' },
  },
  status: {
    type: String,
    enum: [
      'Pending Approval',
      'Accepted',
      'Tutor Assigned',
      'Session Scheduled',
      'Active Mentorship',
      'Completed',
      'Rejected',
      'Cancelled',
    ],
    default: 'Pending Approval',
  },
  meetUrl: { type: String, default: '' },
  sessionNotes: { type: String, default: '' },
  scheduledDate: { type: String, default: '' },
  statusHistory: [
    {
      status: String,
      updatedBy: String,
      note: String,
      timestamp: { type: Date, default: Date.now },
    },
  ],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

TutorRequestSchema.index({ studentId: 1 });
TutorRequestSchema.index({ tutorId: 1 });
TutorRequestSchema.index({ status: 1 });

module.exports = mongoose.model('TutorRequest', TutorRequestSchema);
