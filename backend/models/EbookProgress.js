const mongoose = require('mongoose');

const EbookProgressSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  lastOpenedBookId: { type: String, default: 'dsa' },
  books: { type: Object, default: {} },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('EbookProgress', EbookProgressSchema);
