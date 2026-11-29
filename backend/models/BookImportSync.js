const mongoose = require('mongoose');

const SourceBreakdownSchema = new mongoose.Schema({
  sourceKey: { type: String, required: true },
  sourceName: { type: String, required: true },
  educationLevel: { type: String, enum: ['school', 'higher', 'both'], default: 'school' },
  availabilityType: { type: String, enum: ['HOSTED_PDF', 'EXTERNAL_READING', 'BOTH'], default: 'HOSTED_PDF' },
  status: { type: String, enum: ['success', 'warning', 'error'], default: 'success' },
  discovered: { type: Number, default: 0 },
  imported: { type: Number, default: 0 },
  hosted: { type: Number, default: 0 },
  external: { type: Number, default: 0 },
  skipped: { type: Number, default: 0 },
  lastSyncTime: { type: Date, default: Date.now },
  notes: { type: String, default: '' },
}, { _id: false });

const BookImportSyncSchema = new mongoose.Schema({
  syncId: { type: String, required: true, unique: true },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
  status: { type: String, enum: ['in_progress', 'completed', 'failed'], default: 'in_progress' },
  triggeredBy: { type: String, default: 'scheduler' }, // 'scheduler' | 'admin' | 'system'
  totalDiscovered: { type: Number, default: 0 },
  totalImported: { type: Number, default: 0 },
  totalHosted: { type: Number, default: 0 },
  totalExternal: { type: Number, default: 0 },
  totalSkipped: { type: Number, default: 0 },
  sourcesBreakdown: [SourceBreakdownSchema],
  errorMessage: { type: String, default: '' },
}, { timestamps: true });

BookImportSyncSchema.index({ startedAt: -1 });
BookImportSyncSchema.index({ status: 1 });

module.exports = mongoose.model('BookImportSync', BookImportSyncSchema);
