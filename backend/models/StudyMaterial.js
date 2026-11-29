const mongoose = require('mongoose');

const StudyMaterialSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  subject: { type: String, required: true },
  classroomId: { type: String, required: true, index: true },
  classroomName: { type: String, required: true },
  classroomType: {
    type: String,
    enum: ['PUBLIC', 'PRIVATE'],
    required: true,
    index: true,
  },
  materialType: {
    type: String,
    enum: [
      'PDF Notes',
      'Textbooks',
      'Study Guides',
      'Presentations',
      'Question Papers',
      'Reference Materials',
      'Other Learning Resources',
    ],
    required: true,
  },
  description: { type: String, default: '' },
  fileUrl: { type: String, required: true },
  fileName: { type: String, required: true },
  fileSize: { type: Number, default: 0 }, // in bytes
  fileType: { type: String, default: 'application/pdf' },
  teacherId: { type: String, required: true, index: true },
  teacherName: { type: String, default: 'Ms. Anitha R' },
  downloadCount: { type: Number, default: 0 },
  uploadedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

StudyMaterialSchema.index({ classroomId: 1, teacherId: 1 });
StudyMaterialSchema.index({ classroomType: 1, uploadedAt: -1 });

module.exports = mongoose.model('StudyMaterial', StudyMaterialSchema);
