const mongoose = require('mongoose');
const islAssistConn = require('../config/islAssistDb');

/**
 * Read-only Mongoose schema mapped to `isl_assist.isl_signs`.
 * Explicitly sets collection name, disables autoIndex/autoCreate/versionKey
 * so existing records in `isl_signs` are never modified or migrated.
 */
const IslSignSchema = new mongoose.Schema(
  {
    sign_id: { type: String, required: true },
    sign_name: { type: String, required: true },
    meaning: { type: String, required: true },
    category: { type: String, required: true },
    video_file: { type: String, default: '' },
    source: { type: String, default: '' },
    verification_status: { type: String, default: '' },
    media_status: { type: String, default: '' },
  },
  {
    collection: 'isl_signs',
    autoIndex: false,
    autoCreate: false,
    versionKey: false,
  }
);

module.exports = islAssistConn.model('IslSign', IslSignSchema, 'isl_signs');
