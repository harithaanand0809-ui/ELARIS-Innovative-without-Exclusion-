const mongoose = require('mongoose');

const FinancialAssistanceSavedSchema = new mongoose.Schema(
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
    assistanceId: {
      type: String,
      required: true,
      index: true
    },
    assistanceName: {
      type: String,
      required: true
    },
    providerName: {
      type: String,
      required: true
    },
    assistanceCategory: {
      type: String,
      required: true
    },
    isLoan: {
      type: Boolean,
      default: false
    },
    officialApplicationLink: {
      type: String,
      default: ''
    },
    savedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate saved entries for the same student and assistance opportunity
FinancialAssistanceSavedSchema.index(
  { studentId: 1, assistanceId: 1 },
  { unique: true, name: 'uniq_student_assistance_saved' }
);

module.exports = mongoose.model(
  'FinancialAssistanceSaved',
  FinancialAssistanceSavedSchema
);
