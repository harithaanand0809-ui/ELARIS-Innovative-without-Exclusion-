const mongoose = require('mongoose');
const islAssistConn = require('../config/islAssistDb');

const VideoVariantSchema = new mongoose.Schema(
  {
    driveFileId: { type: String, required: true },
    originalFileName: { type: String, required: true },
    folderName: { type: String, default: '' },
    folderId: { type: String, default: '' },
    mimeType: { type: String, default: 'video/mp4' },
    videoUrl: { type: String, default: '' },
    previewUrl: { type: String, default: '' },
    modifiedTime: { type: String, default: null },
    needsManualVerification: { type: Boolean, default: false },
    qualityFlags: [{ type: String }],
  },
  { _id: false }
);

const IslDictionaryEntrySchema = new mongoose.Schema(
  {
    word: { type: String, required: true, trim: true },
    wordLower: { type: String, required: true, unique: true, lowercase: true, trim: true },
    alphabet: { type: String, required: true, index: true },
    language: { type: String, enum: ['English', 'Hindi'], default: 'English', index: true },
    originalFileName: { type: String, required: true },
    folderName: { type: String, default: '', index: true },
    folderId: { type: String, default: '' },
    driveFileId: { type: String, required: true, unique: true },
    mimeType: { type: String, default: 'video/mp4' },
    videoUrl: { type: String, default: '' },
    previewUrl: { type: String, default: '' },
    modifiedTime: { type: String, default: null },
    source: { type: String, default: 'Google Drive' },
    verificationStatus: { type: String, default: 'pending' },
    isDuplicateVariant: { type: Boolean, default: false },
    variantCount: { type: Number, default: 1 },
    needsManualVerification: { type: Boolean, default: false },
    qualityFlags: [{ type: String }],
    variants: { type: [VideoVariantSchema], default: [] },
  },
  {
    collection: 'isl_dictionary_entries',
    timestamps: true,
    versionKey: false,
  }
);

IslDictionaryEntrySchema.index({ alphabet: 1, wordLower: 1 });
IslDictionaryEntrySchema.index({ language: 1, alphabet: 1, wordLower: 1 });
IslDictionaryEntrySchema.index({ word: 'text' }, { language_override: 'textSearchLangOverride' });

module.exports = islAssistConn.model(
  'IslDictionaryEntry',
  IslDictionaryEntrySchema,
  'isl_dictionary_entries'
);
