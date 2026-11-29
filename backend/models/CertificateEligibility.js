const mongoose = require('mongoose');

const CertificateEligibilitySchema = new mongoose.Schema({
  activityId: { type: String, default: function() { return this.classroomId || `act-${Date.now()}`; }, index: true },
  classroomId: { type: String, default: '', index: true },
  activityType: {
    type: String,
    enum: ['PUBLIC_CLASSROOM', 'PRIVATE_CLASSROOM', 'COURSE', 'ASSESSMENT', 'WORKSHOP', 'SPECIAL'],
    default: 'PUBLIC_CLASSROOM',
    index: true
  },
  className: { type: String, default: '' },
  classroomType: { type: String, enum: ['PUBLIC', 'PRIVATE'], default: 'PUBLIC' },

  eligibilityRules: { type: Object, default: {} },
  minimumAssessmentScore: { type: Number, default: 60 },
  minimumMarks: { type: Number, default: 60 }, // backward compatibility
  minimumAttendance: { type: Number, default: 75 },
  minimumCompletionRate: { type: Number, default: 80 },
  completionPercentage: { type: Number, default: 80 }, // backward compatibility

  enableTop5Ranks: { type: Boolean, default: true },
  rankingEnabled: { type: Boolean, default: true }, // backward compatibility
  topRankLimit: { type: Number, default: 5 },
  approvalRequired: { type: Boolean, default: false },
  autoIssue: { type: Boolean, default: false },

  configuredBy: { type: String, default: 'system' },
  teacherId: { type: String, default: '' },
  teacherName: { type: String, default: '' },

  topRanksAwarded: [{
    rank: Number,
    studentId: String,
    studentName: String,
    score: Number,
    awardedAt: { type: Date, default: Date.now }
  }],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

module.exports = mongoose.model('CertificateEligibility', CertificateEligibilitySchema);
