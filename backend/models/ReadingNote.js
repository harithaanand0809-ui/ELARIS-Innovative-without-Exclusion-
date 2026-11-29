const mongoose = require('mongoose');

const ReadingNoteSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  bookId: { type: String, required: true },
  pageNumber: { type: Number, required: true },
  chapterTitle: { type: String, default: '' },
  content: { type: String, required: true },
  color: { type: String, default: '#7C18D4' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ReadingNoteSchema.index({ studentId: 1, bookId: 1, pageNumber: 1 });

module.exports = mongoose.model('ReadingNote', ReadingNoteSchema);
