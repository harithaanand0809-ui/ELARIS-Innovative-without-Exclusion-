const mongoose = require('mongoose');

const SupportProgrammeSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  type: { type: String, enum: ['health', 'food', 'transport'], required: true },
  title: { type: String, required: true },
  provider: { type: String, required: true },
  serviceArea: { type: String, default: 'Tamil Nadu & Pan-India' },
  eligibility: { type: String, required: true },
  assistanceType: { type: String, required: true },
  applicationDetails: { type: String, required: true },
  officialUrl: { type: String, default: 'https://tn.gov.in/schemes' },
  isVerified: { type: Boolean, default: true },
});

module.exports = mongoose.model('SupportProgramme', SupportProgrammeSchema);
