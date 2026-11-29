const mongoose = require('mongoose');

const CertificateSchema = new mongoose.Schema({
  certificateId: { type: String, required: true, unique: true, index: true },
  id: { type: String, required: true, unique: true }, // backward compatibility
  certificateNumber: { type: String, required: true, unique: true }, // backward compatibility

  studentId: { type: String, required: true, index: true },
  teacherId: { type: String, default: null, index: true },
  classroomId: { type: String, default: null, index: true },
  courseId: { type: String, default: null, index: true },
  assessmentId: { type: String, default: null, index: true },
  programmeId: { type: String, default: null },

  certificateType: { type: String, required: true }, // e.g. "Top 1 (Gold)", "Course Completion", "Technical Workshop"
  certificateCategory: {
    type: String,
    enum: [
      'PUBLIC_CLASSROOM',
      'PRIVATE_CLASSROOM',
      'COURSE_COMPLETION',
      'ASSESSMENT_ACHIEVEMENT',
      'WORKSHOP_TRAINING',
      'SPECIAL_ACHIEVEMENT'
    ],
    required: true,
    index: true,
  },
  category: { type: String, default: 'COURSE_COMPLETION' }, // backward compatibility

  studentNameSnapshot: { type: String, required: true },
  studentName: { type: String, required: true }, // backward compatibility
  studentEmail: { type: String, default: '' },
  studentDepartment: { type: String, default: 'Computer Science and Engineering' },
  studentAcademicYear: { type: String, default: '2026' },
  studentYear: { type: String, default: '2026' }, // backward compatibility

  achievementTitle: { type: String, required: true },
  achievementDescription: { type: String, default: '' },
  title: { type: String, required: true }, // backward compatibility
  courseTitle: { type: String, required: true }, // backward compatibility
  remarks: { type: String, default: '' },

  activityId: { type: String, default: '' },
  activityType: { type: String, default: 'classroom' },

  finalMarks: { type: Number, default: null },
  maximumMarks: { type: Number, default: null },
  score: { type: Number, default: null }, // backward compatibility
  totalMarks: { type: Number, default: null }, // backward compatibility
  percentage: { type: Number, default: null },
  achievedRank: { type: Number, default: null },
  rank: { type: Number, default: null }, // backward compatibility
  grade: { type: String, default: 'A+' },

  skillsVerified: [{ type: String }],
  skillsAcquired: [{ type: String }], // backward compatibility

  issuedBy: { type: String, default: 'Dean of Academic Affairs' },
  issuingAuthority: { type: String, default: 'Prof. Dr. R. Sundaram, Dean of Academic Affairs' },
  issuerSignatureTitle: { type: String, default: 'Controller of Examinations' },
  issuingOrganization: { type: String, default: 'ELARIS National Academic Council' },

  templateId: {
    type: String,
    enum: [
      'gold_honors',
      'silver_honors',
      'bronze_honors',
      'merit_distinction',
      'standard_completion',
      'workshop_specialist',
      'leadership_excellence',
      'research_scholar',
      'stem_distinction',
      'inclusive_pathway'
    ],
    default: 'standard_completion'
  },

  pdfStorageUrl: { type: String, default: '' },
  pdfStorageLocation: { type: String, default: '' },
  verificationToken: { type: String, required: true, unique: true },
  qrCodeData: { type: String, default: '' },
  verificationUrl: { type: String, required: true },

  verificationStatus: {
    type: String,
    enum: ['Valid', 'Revoked', 'Expired'],
    default: 'Valid',
    index: true
  },
  status: { type: String, default: 'VALID' }, // backward compatibility
  verified: { type: Boolean, default: true }, // backward compatibility

  issuedAt: { type: Date, default: Date.now },
  issueDate: { type: String, default: '' },
  revokedAt: { type: Date, default: null },
  revocationReason: { type: String, default: '' },
  reissuedAt: { type: Date, default: null },
  reissuedFromCertificateId: { type: String, default: null },

  metadata: { type: Object, default: {} },
}, {
  timestamps: true
});

// Strict duplicate prevention compound index: one certificate per student, activity, category, and certificate type
CertificateSchema.index(
  { studentId: 1, activityId: 1, certificateCategory: 1, certificateType: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model('Certificate', CertificateSchema);
