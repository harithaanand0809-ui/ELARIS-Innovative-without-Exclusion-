const mongoose = require('mongoose');

const GovernmentSavedSchemeSchema = new mongoose.Schema(
  {
    savedId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    schemeId: { type: String, required: true, index: true },
    schemeName: { type: String, required: true, trim: true },
    ministryOrDepartment: { type: String, required: true, trim: true },
    officialApplicationLink: { type: String, default: '' },
    savedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Prevent duplicate saved schemes for the same student and scheme
GovernmentSavedSchemeSchema.index({ studentId: 1, schemeId: 1 }, { unique: true });

module.exports = mongoose.model('GovernmentSavedScheme', GovernmentSavedSchemeSchema);
