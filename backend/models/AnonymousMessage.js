const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  note: { type: String, required: true },
  recordedBy: { type: String, default: 'Safety Officer' },
  recordedAt: { type: Date, default: Date.now },
}, { _id: false });

const ActionLogSchema = new mongoose.Schema({
  action: { type: String, required: true },
  performedBy: { type: String, default: 'Authorized Admin' },
  notes: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const ConversationMessageSchema = new mongoose.Schema({
  id: { type: String, required: true },
  senderRole: { type: String, enum: ['student', 'admin', 'mentor'], required: true },
  senderName: { type: String, default: 'Anonymous Student' },
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const EvidenceFileSchema = new mongoose.Schema({
  name: { type: String, default: 'Attachment' },
  url: { type: String, default: '' },
  fileType: { type: String, default: 'document' },
}, { _id: false });

const AnonymousMessageSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  referenceId: { type: String, required: true, unique: true },
  studentId: { type: String, required: true }, // Masked in public/ordinary views
  isAnonymous: { type: Boolean, default: true },
  category: {
    type: String,
    enum: [
      'Academic Doubt',
      'General Feedback',
      'Suggestions',
      'Bullying or Ragging',
      'Harassment or Discrimination',
      'Mental or Emotional Support Request',
      'Safety Concern',
      'Abuse or Threats',
      'Emergency – Immediate Assistance Required',
      'Other Concerns',
    ],
    required: true,
  },
  classroom: { type: String, default: 'General / Campus Wide' },
  classroomId: { type: String, default: '' },
  location: { type: String, default: '' },
  priority: {
    type: String,
    enum: ['Normal', 'Medium', 'High', 'Critical'],
    default: 'Normal',
  },
  isEmergency: { type: Boolean, default: false },
  urgentAssistanceRequested: { type: Boolean, default: false },
  requestMentorFollowUp: { type: Boolean, default: true },
  content: { type: String, required: true },
  evidenceFiles: [EvidenceFileSchema],
  status: {
    type: String,
    enum: [
      'New Report',
      'Under Review',
      'Assigned to Mentor',
      'Action in Progress',
      'Awaiting Student Follow-up',
      'Resolved',
      'Closed',
      'SENT',      // legacy compatibility
      'ANSWERED',  // legacy compatibility
    ],
    default: 'New Report',
  },
  assignedTo: { type: String, default: 'Safeguarding & Student Protection Desk' },
  assignedMentor: { type: String, default: '' },
  assignedMentorId: { type: String, default: '' },
  assignedAdmin: { type: String, default: '' },
  acknowledgedAt: { type: Date },
  acknowledgedBy: { type: String, default: '' },
  isAcknowledged: { type: Boolean, default: false },
  responseTimerStart: { type: Date, default: Date.now },
  mentorResponse: { type: String, default: '' },
  resolutionSummary: { type: String, default: '' },
  resolvedAt: { type: Date },
  resolvedBy: { type: String, default: '' },
  escalationLevel: { type: Number, default: 0 },
  escalatedTo: { type: String, default: '' },
  escalatedAt: { type: Date },
  internalNotes: [NoteSchema],
  actionHistory: [ActionLogSchema],
  messages: [ConversationMessageSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

AnonymousMessageSchema.index({ referenceId: 1 });
AnonymousMessageSchema.index({ studentId: 1, createdAt: -1 });
AnonymousMessageSchema.index({ isEmergency: 1, isAcknowledged: 1 });
AnonymousMessageSchema.index({ priority: 1, status: 1 });

module.exports = mongoose.model('AnonymousMessage', AnonymousMessageSchema);
