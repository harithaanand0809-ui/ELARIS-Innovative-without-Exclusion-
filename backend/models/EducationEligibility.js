const mongoose = require('mongoose');

// 1. Verified Education Programme Schema
const VerifiedProgrammeSchema = new mongoose.Schema({
  programmeId: { type: String, required: true, unique: true, index: true },
  category: {
    type: String,
    required: true,
    enum: [
      'SCHOOL_EDUCATION',
      'HIGHER_SECONDARY',
      'DIPLOMA',
      'UNDERGRADUATE',
      'POSTGRADUATE',
      'OPEN_DISTANCE'
    ],
    index: true
  },
  institution: { type: String, required: true, index: true },
  name: { type: String, required: true },
  stream: { type: String, default: 'General' },
  duration: { type: String, default: '3 Years' },
  academicYear: { type: String, default: '2025–2026' },
  officialSource: { type: String, required: true },
  sourceUrl: { type: String, default: '' },
  minimumQualification: { type: String, required: true },
  minQualLevel: { type: Number, required: true }, // 3: 10th, 4: 11th, 5: 12th/HSC, 6: Diploma, 7: Bachelor's
  minimumMarks: { type: Number, default: 45 },
  mandatorySubjects: [{ type: String }],
  allowedStreams: [{ type: String }],
  additionalConditions: [{ type: String }],
  specialRelaxations: { type: String, default: '' },
  active: { type: Boolean, default: true }
}, {
  timestamps: true
});

// 2. Education Eligibility Assessment Record Schema
const EducationEligibilityAssessmentSchema = new mongoose.Schema({
  assessmentId: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, default: '' },
  programmeId: { type: String, required: true },
  programmeName: { type: String, required: true },
  programmeCategory: { type: String, required: true },
  institution: { type: String, required: true },
  academicYear: { type: String, default: '2025–2026' },
  learnerQualifications: {
    highestCompleted: { type: String, required: true },
    lastClassOrCourse: { type: String, default: '' },
    completionYear: { type: Number, default: 2023 },
    stream: { type: String, default: 'General' },
    marksPercentage: { type: Number, default: 0 },
    studiedSubjects: [{ type: String }],
    boardOrUniversity: { type: String, default: '' }
  },
  overallStatus: {
    type: String,
    required: true,
    enum: ['ELIGIBLE', 'CONDITIONALLY_ELIGIBLE', 'NOT_ELIGIBLE', 'UNABLE_TO_ASSESS'],
    index: true
  },
  statusTitle: { type: String, required: true },
  statutoryNotice: {
    type: String,
    default: 'This is a preliminary eligibility assessment based on the available information. Final eligibility and admission decisions are determined by the respective institution or authorized authority.'
  },
  comparisonRows: [{
    requirementName: { type: String, required: true },
    programmeRequirement: { type: String, required: true },
    learnerQualification: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['SATISFIED', 'NOT_SATISFIED', 'MISSING_INFO', 'NEEDS_CONFIRMATION']
    },
    statusLabel: { type: String, required: true },
    explanation: { type: String, required: true }
  }],
  requirementsSatisfiedCount: { type: Number, default: 0 },
  requirementsTotalCount: { type: Number, default: 0 },
  recommendedActions: [{ type: String }],
  officialSource: { type: String, required: true },
  sourceUrl: { type: String, default: '' },
  notes: { type: String, default: '' }
}, {
  timestamps: true
});

const VerifiedProgramme = mongoose.model('VerifiedProgramme', VerifiedProgrammeSchema);
const EducationEligibilityAssessment = mongoose.model('EducationEligibilityAssessment', EducationEligibilityAssessmentSchema);

module.exports = {
  VerifiedProgramme,
  EducationEligibilityAssessment
};
