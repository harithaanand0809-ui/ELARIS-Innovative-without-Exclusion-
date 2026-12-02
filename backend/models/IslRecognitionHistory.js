const mongoose = require('mongoose');
const islAssistConn = require('../config/islAssistDb');

const IslRecognitionHistorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    eventType: { type: String, enum: ['sign', 'sentence'], default: 'sign' },
    word: { type: String, default: '' },
    signId: { type: String, default: '' },
    confidence: { type: Number, default: null },
    gestureType: { type: String, default: 'unknown' },
    sentenceText: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  {
    collection: 'isl_recognition_histories',
    versionKey: false,
  }
);

module.exports = islAssistConn.model(
  'IslRecognitionHistory',
  IslRecognitionHistorySchema,
  'isl_recognition_histories'
);
