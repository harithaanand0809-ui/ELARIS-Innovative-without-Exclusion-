const mongoose = require('mongoose');

const OfflineResourceSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  subject: { type: String, required: true },
  category: { 
    type: String, 
    enum: [
      'Study Notes (PDF)',
      'E-Books',
      'Assignments',
      'Audiobooks',
      'Video Lessons',
      'Presentation Slides',
      'Practice Materials',
      'Previous Question Papers'
    ], 
    default: 'Study Notes (PDF)' 
  },
  fileSize: { type: String, default: '12 MB' },
  resourceType: { type: String, default: 'PDF' },
  format: { type: String, default: 'PDF' },
  faculty: { type: String, default: 'ELARIS Academic Faculty' },
  durationOrPages: { type: String, default: '45 Pages' },
  description: { type: String, default: '' },
  downloadUrl: { type: String, required: true },
  bplEligibleOnly: { type: Boolean, default: true },
  contentPayload: { type: String, default: '' },
  downloads: [{
    studentId: String,
    downloadedAt: { type: Date, default: Date.now },
    syncProgressPercent: { type: Number, default: 0 },
    lastSyncedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

module.exports = mongoose.model('OfflineResource', OfflineResourceSchema);
