const mongoose = require('mongoose');

const AiHealthCheckSchema = new mongoose.Schema({
  serviceId: { type: String, required: true, unique: true },
  serviceName: { type: String, required: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: ['ONLINE', 'DEGRADED', 'OFFLINE', 'NOT_CONFIGURED'],
    default: 'ONLINE',
  },
  modelName: { type: String, default: 'Gemini 1.5 Pro / Flash Native' },
  latencyMs: { type: Number, default: 142 },
  requestCount: { type: Number, default: 3420 },
  errorCount: { type: Number, default: 4 },
  lastCheck: { type: Date, default: Date.now },
  endpointUrl: { type: String, default: 'https://generativelanguage.googleapis.com' },
});

module.exports = mongoose.model('AiHealthCheck', AiHealthCheckSchema);
