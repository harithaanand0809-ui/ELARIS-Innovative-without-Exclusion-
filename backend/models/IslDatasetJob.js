const mongoose = require('mongoose');
const islAssistConn = require('../config/islAssistDb');

const IslDatasetJobSchema = new mongoose.Schema(
  {
    jobKey: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['idle', 'running', 'paused', 'completed', 'error'],
      default: 'idle',
    },
    totalDiscovered: { type: Number, default: 0 },
    seededCount: { type: Number, default: 0 },
    pendingCount: { type: Number, default: 0 },
    processingCount: { type: Number, default: 0 },
    accessibleCount: { type: Number, default: 0 },
    processedCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    noHandsCount: { type: Number, default: 0 },
    usableExamplesCount: { type: Number, default: 0 },
    usableUniqueWordsCount: { type: Number, default: 0 },
    unverifiedCount: { type: Number, default: 0 },
    duplicateVariantsCount: { type: Number, default: 0 },
    invalidFilenameCount: { type: Number, default: 0 },

    lastProcessedWord: { type: String, default: '' },
    lastProcessedFileId: { type: String, default: '' },
    lastError: { type: String, default: '' },

    failureBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
    alphabetCoverage: { type: mongoose.Schema.Types.Mixed, default: {} },
    languageCoverage: { type: mongoose.Schema.Types.Mixed, default: {} },
    calibrationSummary: { type: mongoose.Schema.Types.Mixed, default: null },

    batchSize: { type: Number, default: 25 },
    concurrency: { type: Number, default: 3 },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  {
    collection: 'isl_dataset_jobs',
    versionKey: false,
  }
);

module.exports = islAssistConn.model(
  'IslDatasetJob',
  IslDatasetJobSchema,
  'isl_dataset_jobs'
);
