const mongoose = require('mongoose');

const TransportSchemeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    schemeId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    provider: { type: String, required: true },
    providerType: {
      type: String,
      enum: [
        'TNSTC',
        'MTC',
        'SETC',
        'Indian Railways',
        'Metro Rail',
        'State Transport Corporation',
        'Institutional',
        'NGO / Foundation',
        'Central Government',
      ],
      default: 'TNSTC',
      index: true,
    },
    state: { type: String, default: 'Tamil Nadu', index: true },
    district: { type: String, default: '' },
    districts: [{ type: String }],
    category: {
      type: String,
      required: true,
      index: true,
    },
    subCategory: { type: String, default: '' },
    transportType: {
      type: String,
      enum: ['Bus', 'Railway', 'Metro', 'Suburban Train', 'Intercity', 'Rural Transport', 'Multi-Modal'],
      default: 'Bus',
      index: true,
    },
    benefitType: {
      type: String,
      enum: ['FREE TRAVEL', 'HIGHLY SUBSIDIZED', 'LOW-COST PASS', 'TRAVEL ASSISTANCE'],
      default: 'FREE TRAVEL',
      index: true,
    },
    priorityTier: {
      type: Number,
      default: 1, // 1: 100% Free, 2: Highly Subsidized, 3: Low-Cost, 4: Travel Assistance, 5: Other State/National
      index: true,
    },
    isTamilNadu: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFree: {
      type: Boolean,
      default: false,
      index: true,
    },
    subsidyPercentage: {
      type: Number,
      default: 100,
      index: true,
    },
    studentTravelCost: {
      type: String,
      default: '100% Free / Zero Cost',
    },
    costValue: {
      type: Number,
      default: 0,
      index: true,
    },
    description: { type: String, required: true },
    benefits: { type: String, default: 'Free or subsidized student transport concession' },
    benefitsList: [{ type: String }],
    eligibilityCriteria: [{ type: String }],
    eligibleDepartments: [{ type: String }],
    eligibleYears: [{ type: String }],
    eligibleStudentGroups: [{ type: String }],
    requiredDocuments: [{ type: String }],
    applicationOpenDate: { type: String, default: '2026-01-01' },
    applicationDeadline: { type: String, default: '2026-12-31', index: true },
    officialApplicationUrl: { type: String, default: 'https://www.tnstc.in' },
    officialSourceUrl: { type: String, default: 'https://www.tnstc.in' },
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
    emergencyContact: { type: String, default: '044-23455801 / 1800-425-6151' },
    bookmarks: [{ type: String }],
    lastVerifiedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Compound text index for search across titles, providers, categories, states, districts, and transport types
TransportSchemeSchema.index({
  title: 'text',
  provider: 'text',
  category: 'text',
  description: 'text',
  state: 'text',
  district: 'text',
  transportType: 'text',
});

module.exports = mongoose.model('TransportScheme', TransportSchemeSchema);
