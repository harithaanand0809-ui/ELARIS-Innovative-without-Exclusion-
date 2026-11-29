const mongoose = require('mongoose');

const StaffCollaborationRequestSchema = new mongoose.Schema({
  requestId: { type: String, required: true, unique: true },
  requesterId: { type: String, required: true },
  requesterName: { type: String, required: true },
  requesterRole: { type: String, default: 'teacher' },
  requesterEmail: { type: String, default: '' },
  targetStaffId: { type: String, required: true },
  targetStaffName: { type: String, required: true },
  targetStaffCategory: { type: String, default: 'Subject Expert' },
  subject: { type: String, required: true },
  doubtProblem: { type: String, required: true },
  description: { type: String, default: '' },
  preferredMeetingTime: { type: String, default: 'Flexible' },
  status: {
    type: String,
    enum: ['Pending', 'Accepted', 'Rejected', 'Suggested Another Time', 'Completed'],
    default: 'Pending',
  },
  suggestedAlternativeTime: { type: String, default: '' },
  responseMessage: { type: String, default: '' },
  meetUrl: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

StaffCollaborationRequestSchema.index({ requesterId: 1, targetStaffId: 1 });
StaffCollaborationRequestSchema.index({ targetStaffId: 1, status: 1 });
StaffCollaborationRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model('StaffCollaborationRequest', StaffCollaborationRequestSchema);
