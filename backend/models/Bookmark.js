const mongoose = require('mongoose');

const BookmarkSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  bookId: { type: String, required: true },
  pageNumber: { type: Number, required: true },
  chapterTitle: { type: String, default: '' },
  note: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

BookmarkSchema.index({ studentId: 1, bookId: 1, pageNumber: 1 }, { unique: true });
BookmarkSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model('Bookmark', BookmarkSchema);
