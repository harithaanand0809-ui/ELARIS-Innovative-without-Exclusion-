const mongoose = require('mongoose');

const SystemSettingSchema = new mongoose.Schema({
  key: { type: String, default: 'platform_config', unique: true },
  platformName: { type: String, default: 'ELARIS – Innovation Without Exclusion' },
  tagline: { type: String, default: 'Education Without Barriers. Opportunities Without Limits.' },
  maintenanceMode: { type: Boolean, default: false },
  publicRegistrationEnabled: { type: Boolean, default: true },
  maxUploadSizeBytes: { type: Number, default: 10485760 }, // 10MB
  allowedFileTypes: [{ type: String }],
  supportedLanguages: [{ code: String, name: String }],
  bplMaxAnnualIncome: { type: Number, default: 120000 },
  bplAutoVerificationReview: { type: Boolean, default: false },
  scholarshipVerificationRequired: { type: Boolean, default: true },
  aiLiveLingoEnabled: { type: Boolean, default: true },
  notificationsEnabled: { type: Boolean, default: true },
  updatedBy: { type: String, default: 'Primary Administrator' },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('SystemSetting', SystemSettingSchema);
