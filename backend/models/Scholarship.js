const mongoose = require('mongoose');

const ScholarshipSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    scholarshipId: { type: String, index: true },
    title: { type: String, required: true, trim: true },
    provider: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: [
        'Government',
        'Merit-Based',
        'Need-Based',
        'Special',
        'Private and Corporate',
        'International',
        'Government Scholarships',
        'Merit-cum-Means',
      ],
      default: 'Government',
      index: true,
    },
    subCategory: { type: String, default: 'General', index: true },
    sector: {
      type: String,
      enum: [
        'Central Government',
        'State Government',
        'Private',
        'NGO / Foundation',
        'Corporate',
        'University',
        'International',
      ],
      default: 'Central Government',
      index: true,
    },
    description: { type: String, required: true },
    educationLevels: [{ type: String, index: true }], // 'Diploma', 'Undergraduate', 'Postgraduate', 'PhD', 'Research'
    eligibleDepartments: [{ type: String, index: true }], // 'Computer Science', 'Mechatronics', 'Mechanical', etc.
    eligibleYears: [{ type: String }], // 'First Year', 'Second Year', 'Third Year', 'Fourth Year', 'All Years'
    eligibleCourses: [{ type: String }],
    eligibleStates: [{ type: String, index: true }], // 'All India', 'Tamil Nadu', etc.
    intendedBeneficiaries: [{ type: String }],
    eligibilityCriteria: [{ type: String }],
    minimumMarks: { type: Number, default: 0 },
    maximumFamilyIncome: { type: Number, default: 0 }, // 0 means no income cap
    benefits: { type: String, default: '' },
    amount: { type: String, default: '₹50,000 / year' },
    amountValue: { type: Number, default: 50000, index: true },
    currency: { type: String, default: 'INR' },
    requiredDocuments: [{ type: String }],
    applicationOpenDate: { type: String, default: '2026-01-01' },
    applicationDeadline: { type: String, default: '2026-12-31', index: true },
    officialApplicationUrl: { type: String, required: true },
    officialUrl: { type: String }, // Legacy compatibility
    officialSourceUrl: { type: String, default: '' },
    source: { type: String, default: 'National Scholarship Portal (NSP) / Official Portal' },
    applicationStatus: {
      type: String,
      enum: ['Open', 'Upcoming', 'Closed'],
      default: 'Open',
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['VERIFIED', 'UNDER_REVIEW', 'EXPIRED'],
      default: 'VERIFIED',
      index: true,
    },
    isVerified: { type: Boolean, default: true, index: true },
    verifiedAt: { type: Date, default: Date.now },
    lastVerifiedDate: { type: String, default: '2026-11-20' },
    selectionProcedure: { type: String, default: 'Merit-based selection & document verification through designated nodal agency.' },
    renewalConditions: { type: String, default: 'Maintain minimum 60% aggregate marks with 75% attendance in preceding academic year.' },
    bookmarks: [{ type: String }], // Array of studentIds
  },
  { timestamps: true }
);

// Compound text index for powerful multi-term search
ScholarshipSchema.index({
  title: 'text',
  provider: 'text',
  description: 'text',
  subCategory: 'text',
  eligibleStates: 'text',
  eligibleDepartments: 'text',
});

module.exports = mongoose.model('Scholarship', ScholarshipSchema);
