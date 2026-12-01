const mongoose = require('mongoose');

const GovernmentEducationSchemeSchema = new mongoose.Schema(
  {
    schemeId: { type: String, required: true, unique: true, index: true },
    schemeName: { type: String, required: true, trim: true, index: true },
    schemeDescription: { type: String, required: true, trim: true },
    governmentLevel: {
      type: String,
      required: true,
      enum: ['Central', 'State', 'UT'],
      index: true
    },
    stateOrUt: { type: String, default: 'All India', index: true },
    ministryOrDepartment: { type: String, required: true, trim: true, index: true },
    schemeCategory: {
      type: String,
      required: true,
      enum: [
        'School Education',
        'Higher Education',
        'Adult Education',
        'Distance Education',
        'Education Loans',
        'Grants and Assistance',
        'Scholarships and Fellowships',
        'Special Assistance & Welfare'
      ],
      index: true
    },
    eligibleEducationLevel: [{ type: String, index: true }], // 'School', 'Diploma', 'Undergraduate', 'Postgraduate', 'Distance / Open Learning', 'Continuing Education', 'PhD / Research'
    intendedBeneficiaries: [{ type: String, index: true }], // 'Returning Learners', 'Adult Learners', 'Girls / Women', 'SC / ST / OBC', 'EWS', 'Persons with Disabilities', 'All Students'
    eligibilityRequirements: [{ type: String }],
    benefitsProvided: { type: String, required: true },
    requiredDocuments: [{ type: String }],
    applicationStartDate: { type: String, default: '2026-01-01' },
    applicationDeadline: { type: String, default: '2026-12-31', index: true },
    applicationProcess: { type: String, default: 'Online application through the official government portal.' },
    officialInformationLink: { type: String, required: true },
    officialApplicationLink: { type: String, default: '' },
    source: {
      type: String,
      default: 'Government of India myScheme',
      enum: [
        'Government of India myScheme',
        'National Portal of India',
        'National Scholarship Portal',
        'Tamil Nadu Government Schemes',
        'Tamil Nadu e-Sevai',
        'PM-Vidyalaxmi Education Loan Portal',
        'National Institute of Open Schooling',
        'Ministry of Education',
        'UGC / AICTE Official Portal'
      ],
      index: true
    },
    lastVerifiedDate: { type: String, default: '2026-11-20' },
    currentSchemeStatus: {
      type: String,
      enum: ['Active', 'Upcoming', 'Closed', 'Verification Required'],
      default: 'Active',
      index: true
    }
  },
  { timestamps: true }
);

// Compound text index for powerful multi-field search
GovernmentEducationSchemeSchema.index({
  schemeName: 'text',
  schemeDescription: 'text',
  ministryOrDepartment: 'text',
  stateOrUt: 'text',
  schemeCategory: 'text'
});

module.exports = mongoose.model('GovernmentEducationScheme', GovernmentEducationSchemeSchema);
