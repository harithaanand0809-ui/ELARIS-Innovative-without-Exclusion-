const mongoose = require('mongoose');

const ReadingProgressSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  bookId: { type: String, required: true },
  currentPage: { type: Number, default: 1, min: 1 },
  highestPageReached: { type: Number, default: 1, min: 1 },
  totalPages: { type: Number, required: true, default: 100 },
  progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
  lastReadChapter: { type: String, default: '' },
  lastReadingPosition: {
    page: { type: Number, default: 1 },
    scrollOffset: { type: Number, default: 0 },
    zoomLevel: { type: Number, default: 1.0 },
  },
  readingDuration: { type: Number, default: 0 }, // in seconds
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started',
  },
  isSaved: { type: Boolean, default: false },
  lastAccessedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
  updatedAt: { type: Date, default: Date.now },
});

// CRITICAL REQUIREMENT: Unique compound index for studentId + bookId
ReadingProgressSchema.index({ studentId: 1, bookId: 1 }, { unique: true });
ReadingProgressSchema.index({ studentId: 1, status: 1, lastAccessedAt: -1 });

module.exports = mongoose.model('ReadingProgress', ReadingProgressSchema);
