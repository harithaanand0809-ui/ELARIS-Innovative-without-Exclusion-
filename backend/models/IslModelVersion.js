const mongoose = require('mongoose');
const islAssistConn = require('../config/islAssistDb');

const IslModelVersionSchema = new mongoose.Schema(
  {
    modelVersion: { type: String, required: true, unique: true },
    trainedAt: { type: Date, default: Date.now },
    architecture: { type: String, required: true },
    labels: [{ type: String }],
    totalSamples: { type: Number, default: 0 },
    trainCount: { type: Number, default: 0 },
    validationCount: { type: Number, default: 0 },
    testCount: { type: Number, default: 0 },
    trainAccuracy: { type: Number, default: 0 },
    validationAccuracy: { type: Number, default: 0 },
    testAccuracy: { type: Number, default: null },
    staticAccuracy: { type: Number, default: null },
    dynamicAccuracy: { type: Number, default: null },
    perClassMetrics: { type: mongoose.Schema.Types.Mixed, default: [] },
    confusionMatrix: { type: mongoose.Schema.Types.Mixed, default: null },
    modelFilePath: { type: String, default: '' },
    trainedBy: { type: String, default: 'system' },
  },
  {
    collection: 'isl_model_versions',
    versionKey: false,
  }
);

module.exports = islAssistConn.model(
  'IslModelVersion',
  IslModelVersionSchema,
  'isl_model_versions'
);
