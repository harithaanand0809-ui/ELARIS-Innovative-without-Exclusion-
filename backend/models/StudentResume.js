const mongoose = require('mongoose');

const StudentResumeSchema = new mongoose.Schema(
  {
    resumeId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    fileType: { type: String, default: 'application/pdf' },
    headline: { type: String, default: 'General Academic Resume' },
    isDefault: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('StudentResume', StudentResumeSchema);
