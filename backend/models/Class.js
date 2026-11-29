const mongoose = require('mongoose');

const LearningMaterialSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, default: 'Document' }, // Document, Syllabus, Lecture Notes, PDF, Video
  url: { type: String, default: '' },
  uploadedAt: { type: Date, default: Date.now },
}, { _id: false });

const ClassSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  className: { type: String, default: '' },
  teacher: { type: String, required: true },
  teacherId: { type: String, default: '' },
  subject: { type: String, required: true },
  department: { type: String, required: true },
  grade: { type: String, default: 'All Years' }, // e.g. 1st Year, 2nd Year, 3rd Year, 4th Year, All Years
  description: { type: String, default: '' },
  targetAudience: { type: String, default: 'All Eligible Students' },
  learningMaterials: [LearningMaterialSchema],
  day: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  capacity: { type: Number, required: true },
  enrolled: { type: Number, default: 0 },
  mode: { type: String, enum: ['online', 'offline'], default: 'online' },
  meetUrl: { type: String, default: null },
  hasValidMeetUrl: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['published', 'draft', 'unpublished', 'archived'],
    default: 'published',
  },
  isPublic: { type: Boolean, default: true },
  isDemoData: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  publishedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ClassSchema.index({ status: 1 });
ClassSchema.index({ isPublic: 1 });
ClassSchema.index({ teacherId: 1 });

module.exports = mongoose.model('Class', ClassSchema);
