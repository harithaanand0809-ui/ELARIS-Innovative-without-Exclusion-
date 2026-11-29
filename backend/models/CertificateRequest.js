const mongoose = require('mongoose');

const CertificateRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  teacherId: { type: String, required: true },
  teacherName: { type: String, required: true },
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  classroomId: { type: String, default: '' },
  className: { type: String, default: '' },
  
  category: {
    type: String,
    enum: [
      'PUBLIC_CLASSROOM',
      'PRIVATE_CLASSROOM',
      'COURSE_COMPLETION',
      'ASSESSMENT_ACHIEVEMENT',
      'WORKSHOP_TRAINING',
      'SPECIAL_ACHIEVEMENT'
    ],
    default: 'PRIVATE_CLASSROOM'
  },
  certificateType: { type: String, required: true },
  achievementTitle: { type: String, required: true },
  skillsAcquired: [{ type: String }],
  score: { type: Number, default: null },
  grade: { type: String, default: 'A+' },
  recommendationReason: { type: String, required: true },
  
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING'
  },
  reviewedBy: { type: String, default: null },
  reviewedAt: { type: Date, default: null },
  issuedCertificateId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CertificateRequest', CertificateRequestSchema);
