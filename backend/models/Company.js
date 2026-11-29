const mongoose = require('mongoose');

const CompanySchema = new mongoose.Schema(
  {
    companyId: { type: String, required: true, unique: true, index: true },
    companyName: { type: String, required: true, unique: true, index: true },
    industry: { type: String, required: true },
    description: { type: String, default: '' },
    officialWebsite: { type: String, required: true },
    headquarters: { type: String, default: 'Tamil Nadu, India' },
    operatingLocations: [{ type: String }],
    logo: { type: String, default: '' },
    verifiedOpportunitiesCount: { type: Number, default: 0 },
    verificationStatus: {
      type: String,
      enum: ['Verified', 'Partner Employer', 'Under Review'],
      default: 'Verified',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Company', CompanySchema);
