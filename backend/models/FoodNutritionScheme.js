const mongoose = require('mongoose');

const FoodNutritionSchemeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    schemeId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    provider: { type: String, required: true },
    providerType: {
      type: String,
      enum: ['Central Government', 'State Government', 'NGO', 'Private Foundation', 'Institutional'],
      default: 'Central Government',
      index: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    subCategory: { type: String, default: '' },
    description: { type: String, required: true },
    benefits: { type: String, default: 'Nutritious daily meals and dietary support' },
    benefitsList: [{ type: String }],
    financialAssistance: { type: String, default: 'Free Meals / 100% Subsidized' },
    financialValue: { type: Number, default: 0, index: true },
    coverageType: {
      type: String,
      enum: ['Free Meals', 'Subsidized Breakfast', 'Lunch / Midday Meal', 'Hostel Mess Subsidy', 'Food Coupons', 'Nutrition Grant', 'Emergency Food Relief', 'Campus Meal Support'],
      default: 'Free Meals',
    },
    eligibilityCriteria: [{ type: String }],
    eligibleDepartments: [{ type: String }],
    eligibleYears: [{ type: String }],
    eligibleStudentGroups: [{ type: String }],
    states: [{ type: String }],
    districts: [{ type: String }],
    maximumFamilyIncome: { type: Number, default: 0 },
    requiredDocuments: [{ type: String }],
    applicationOpenDate: { type: String, default: '2026-01-01' },
    applicationDeadline: { type: String, default: '2026-12-31', index: true },
    officialApplicationUrl: { type: String, default: 'https://nfsa.gov.in' },
    officialSourceUrl: { type: String, default: 'https://nfsa.gov.in' },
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
    emergencyContact: { type: String, default: '1967 / 1800-180-2087' },
    bookmarks: [{ type: String }],
    lastVerifiedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Compound text index for search across titles, providers, categories, benefits, and states
FoodNutritionSchemeSchema.index({
  title: 'text',
  provider: 'text',
  category: 'text',
  description: 'text',
  benefits: 'text',
  states: 'text',
});

module.exports = mongoose.model('FoodNutritionScheme', FoodNutritionSchemeSchema);
