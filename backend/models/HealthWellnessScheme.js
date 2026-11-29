const mongoose = require('mongoose');

const HealthWellnessSchemeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    schemeId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    provider: { type: String, required: true },
    category: {
      type: String,
      required: true,
      index: true,
    },
    subCategory: { type: String, default: '' },
    sector: {
      type: String,
      enum: ['Central Government', 'State Government', 'Private', 'NGO / Foundation', 'Hospital Trust'],
      default: 'Central Government',
      index: true,
    },
    description: { type: String, required: true },
    benefits: { type: String, default: 'Comprehensive medical and healthcare welfare support' },
    benefitsList: [{ type: String }],
    financialAssistance: { type: String, default: 'Free Services / Cashless' },
    financialValue: { type: Number, default: 0, index: true },
    coverageType: {
      type: String,
      enum: ['Cashless Treatment', 'Reimbursement', 'Free Healthcare', 'Financial Grant', 'Counselling & Support', 'Assistive Devices'],
      default: 'Cashless Treatment',
    },
    eligibilityCriteria: [{ type: String }],
    eligibleStudentGroups: [{ type: String }],
    departments: [{ type: String }],
    academicYears: [{ type: String }],
    states: [{ type: String }],
    districts: [{ type: String }],
    maximumFamilyIncome: { type: Number, default: 0 },
    requiredDocuments: [{ type: String }],
    applicationOpenDate: { type: String, default: '2026-01-01' },
    applicationDeadline: { type: String, default: '2026-12-31', index: true },
    officialApplicationUrl: { type: String, default: 'https://nha.gov.in' },
    officialSourceUrl: { type: String, default: 'https://nha.gov.in' },
    verificationStatus: {
      type: String,
      enum: ['VERIFIED', 'UNDER_REVIEW', 'EXPIRED'],
      default: 'VERIFIED',
    },
    isVerified: { type: Boolean, default: true, index: true },
    publicationStatus: {
      type: String,
      enum: ['PUBLISHED', 'DRAFT', 'ARCHIVED'],
      default: 'PUBLISHED',
      index: true,
    },
    emergencyContact: { type: String, default: '108 / 14477' },
    bookmarks: [{ type: String }],
    lastVerifiedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Compound text index for full-text search across scheme names, providers, benefits, and states
HealthWellnessSchemeSchema.index({
  title: 'text',
  provider: 'text',
  category: 'text',
  description: 'text',
  benefits: 'text',
  states: 'text',
});

module.exports = mongoose.model('HealthWellnessScheme', HealthWellnessSchemeSchema);
