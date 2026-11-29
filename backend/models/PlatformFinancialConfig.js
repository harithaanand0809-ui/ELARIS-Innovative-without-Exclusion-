const mongoose = require('mongoose');

const PlatformFinancialConfigSchema = new mongoose.Schema({
  key: { type: String, default: 'default_config', unique: true },
  defaultCommissionRate: { type: Number, default: 10 }, // 10%
  minimumPayoutThreshold: { type: Number, default: 500 }, // ₹500
  payoutCycle: { type: String, default: 'Bi-Weekly (1st and 15th of each month)' },
  nextScheduledPayout: {
    type: Date,
    default: () => {
      const now = new Date();
      // Default to 15th or 1st of next cycle
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
      return d;
    },
  },
  paymentGatewayMode: {
    type: String,
    enum: ['LIVE', 'TEST', 'SIMULATED'],
    default: 'SIMULATED',
  },
  currency: { type: String, default: 'INR' },
  currencySymbol: { type: String, default: '₹' },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PlatformFinancialConfig', PlatformFinancialConfigSchema);
