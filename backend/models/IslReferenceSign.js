const mongoose = require('mongoose');
const islAssistConn = require('../config/islAssistDb');

const IslReferenceSignSchema = new mongoose.Schema(
  {
    driveFileId: { type: String, required: true, unique: true },
    word: { type: String, required: true, trim: true },
    wordLower: { type: String, required: true, lowercase: true, trim: true, index: true },
    alphabet: { type: String, required: true, index: true },
    language: { type: String, enum: ['English', 'Hindi'], default: 'English', index: true },
    originalFileName: { type: String, default: '' },
    folderName: { type: String, default: '' },
    folderId: { type: String, default: '' },
    mimeType: { type: String, default: 'video/mp4' },
    videoUrl: { type: String, default: '' },
    previewUrl: { type: String, default: '' },

    // Drive metadata discovered during processing
    accessible: { type: Boolean, default: null, index: true },
    fileSizeBytes: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    videoWidth: { type: Number, default: 0 },
    videoHeight: { type: Number, default: 0 },

    // Dataset validation & multi-variant tracking
    isDuplicateVariant: { type: Boolean, default: false, index: true },
    variantGroupSize: { type: Number, default: 1 },
    qualityFlags: [{ type: String }],
    verificationStatus: {
      type: String,
      enum: ['unverified', 'needs_manual_verification', 'verified_landmarks', 'rejected'],
      default: 'unverified',
      index: true,
    },

    // Processing lifecycle
    status: {
      type: String,
      enum: ['pending', 'processing', 'processed', 'no_hands', 'failed'],
      default: 'pending',
      index: true,
    },
    failureReason: { type: String, default: null },
    attempts: { type: Number, default: 0 },
    lastProcessedAt: { type: Date, default: null },

    // Extracted MediaPipe 21-point normalized representations (compact ~5 KB)
    gestureType: { type: String, enum: ['static', 'dynamic', null], default: null },
    handMode: { type: String, enum: ['one_hand', 'two_hand', null], default: null },
    framesSampled: { type: Number, default: 0 },
    framesWithHands: { type: Number, default: 0 },
    handCoverageRatio: { type: Number, default: 0 },
    poseMean: { type: [Number], default: undefined }, // 46-dim L2-normalized mean hand pose
    featureVector: { type: [Number], default: undefined }, // 162-dim L2-normalized spatial-temporal vector
    trajectorySignature: { type: [Number], default: undefined }, // 24-dim normalized motion block
    frameSequence: { type: [[Number]], default: undefined }, // T=10 x 46 normalized pose steps for DTW

    usableForRecognition: { type: Boolean, default: false, index: true },
    processingPriority: { type: Number, default: 100, index: true },
  },
  {
    collection: 'isl_reference_signs',
    timestamps: true,
    versionKey: false,
  }
);

IslReferenceSignSchema.index({ status: 1, processingPriority: 1 });
IslReferenceSignSchema.index({ usableForRecognition: 1, wordLower: 1 });
IslReferenceSignSchema.index({ usableForRecognition: 1, gestureType: 1 });

module.exports = islAssistConn.model(
  'IslReferenceSign',
  IslReferenceSignSchema,
  'isl_reference_signs'
);
