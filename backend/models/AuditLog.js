const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  logId: { type: String, required: true, unique: true },
  actorId: { type: String, required: true },
  actorName: { type: String, default: 'Primary Administrator' },
  actorRole: { type: String, default: 'primary_admin' },
  action: { type: String, required: true }, // e.g. "USER_SUSPENDED", "BPL_APPROVED", "SCHOLARSHIP_VERIFIED"
  resourceType: { type: String, required: true }, // e.g. "User", "BplRecord", "Scholarship", "Attendance"
  resourceId: { type: String, required: true },
  reason: { type: String, default: '' },
  previousValue: { type: mongoose.Schema.Types.Mixed, default: null },
  updatedValue: { type: mongoose.Schema.Types.Mixed, default: null },
  ipAddress: { type: String, default: '127.0.0.1' },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);
