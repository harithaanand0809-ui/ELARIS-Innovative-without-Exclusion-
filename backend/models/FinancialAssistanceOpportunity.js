const mongoose = require('mongoose');

const FinancialAssistanceOpportunitySchema = new mongoose.Schema(
  {
    assistanceId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    assistanceName: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    providerName: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    providerType: {
      type: String,
      required: true,
      enum: [
        'Central Government',
        'State Government',
        'Public Sector Bank',
        'Private Sector Bank',
        'Higher Education Institution',
        'Charitable Trust',
        'NGO',
        'Corporate CSR',
        'Cooperative Society',
        'Other Legitimate Provider'
      ],
      index: true
    },
    assistanceCategory: {
      type: String,
      required: true,
      enum: [
        'Education Loans',
        'Fee Concessions',
        'Fee Reimbursement',
        'Educational Grants',
        'Interest Subsidy',
        'Emergency Assistance',
        'Charitable Support',
        'CSR Funding',
        'Institutional Financial Aid',
        'Break Recovery Aid'
      ],
      index: true
    },
    isLoan: {
      type: Boolean,
      required: true,
      default: false,
      index: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    eligibleEducationLevel: {
      type: [String],
      default: []
    },
    intendedBeneficiaries: {
      type: [String],
      default: []
    },
    eligibilityRequirements: {
      type: [String],
      default: []
    },
    financialBenefit: {
      type: String,
      required: true
    },
    repaymentConditions: {
      type: String,
      default: 'No repayment required (Non-repayable grant or concession).'
    },
    interestRate: {
      type: String,
      default: 'N/A'
    },
    requiredDocuments: {
      type: [String],
      default: []
    },
    applicationStartDate: {
      type: String,
      default: 'Open throughout academic session'
    },
    applicationDeadline: {
      type: String,
      default: 'Open / Rolling'
    },
    applicationProcess: {
      type: String,
      required: true
    },
    officialInformationLink: {
      type: String,
      required: true
    },
    officialApplicationLink: {
      type: String,
      default: ''
    },
    source: {
      type: String,
      required: true
    },
    lastVerifiedDate: {
      type: String,
      default: '2026-11-20'
    },
    currentAvailabilityStatus: {
      type: String,
      enum: ['Active', 'Upcoming', 'Closed', 'Verification Required'],
      default: 'Active',
      index: true
    },
    stateOrRegion: {
      type: String,
      default: 'All India',
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Compound text index for robust full-text search
FinancialAssistanceOpportunitySchema.index(
  {
    assistanceName: 'text',
    providerName: 'text',
    description: 'text',
    assistanceCategory: 'text',
    financialBenefit: 'text'
  },
  {
    weights: {
      assistanceName: 10,
      providerName: 6,
      assistanceCategory: 4,
      description: 2
    },
    name: 'financial_assistance_text_search'
  }
);

module.exports = mongoose.model(
  'FinancialAssistanceOpportunity',
  FinancialAssistanceOpportunitySchema
);
