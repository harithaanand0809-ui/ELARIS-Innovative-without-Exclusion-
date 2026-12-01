const mongoose = require('mongoose');

const ScholarshipSavedSchema = new mongoose.Schema(
  {
    savedId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    studentId: {
      type: String,
      required: true,
      index: true
    },
    scholarshipId: {
      type: String,
      required: true,
      index: true
    },
    scholarshipTitle: {
      type: String,
      required: true
    },
    provider: {
      type: String,
      required: true
    },
    category: {
      type: String,
      default: 'Government'
    },
    amount: {
      type: String,
      default: ''
    },
    officialUrl: {
      type: String,
      default: ''
    },
    savedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

// Prevent duplicate saved entries for the same student and scholarship
ScholarshipSavedSchema.index(
  { studentId: 1, scholarshipId: 1 },
  { unique: true, name: 'uniq_student_scholarship_saved' }
);

module.exports = mongoose.model('ScholarshipSaved', ScholarshipSavedSchema);
