const path = require('path');
const fs = require('fs');
const IslSign = require('../models/IslSign');
const IslDictionaryEntry = require('../models/IslDictionaryEntry');
const IslReferenceSign = require('../models/IslReferenceSign');
const IslDatasetJob = require('../models/IslDatasetJob');
const IslModelVersion = require('../models/IslModelVersion');
const IslRecognitionHistory = require('../models/IslRecognitionHistory');
const islAssistConn = require('../config/islAssistDb');
const {
  getDriveClient,
  getDriveFileMetadata,
  getOrDownloadVideoBuffer,
  hasDriveCredentials,
} = require('../utils/driveClient');
const { buildExtractorWorkerHtml } = require('../utils/landmarkExtractorWorkerHtml');
const {
  startDatasetProcessing,
  pauseDatasetProcessing,
  retryFailedDatasetJobs,
  getDatasetProcessingStatus,
  queryProcessedReferences,
  refreshJobStats,
} = require('../services/islDatasetProcessor');
const {
  ensureReferenceIndexLoaded,
  matchAgainstReferenceIndex,
  calibrateAndEvaluateDatasetMatcher,
  getIndexSummary,
} = require('../ml/islDatasetMatcher');
const {
  runIslDatasetPreparation,
  readPreparationReportSafe,
} = require('../services/islDatasetPipeline');
const {
  FEATURE_VECTOR_DIM,
  prepareAndValidateSamples,
  trainAndEvaluateIslModel,
  evaluateSavedModel,
  inferGestureType,
} = require('../ml/islSequenceModel');

const ISL_VIDEOS_DIR = path.resolve(__dirname, '../uploads/isl-videos');
const ISL_TRAINING_DIR = path.resolve(__dirname, '../uploads/isl-training');
const ISL_TRAINING_BACKUP_DIR = path.join(ISL_TRAINING_DIR, 'backups');
const SAMPLES_FILE = path.join(ISL_TRAINING_DIR, 'samples.json');
const MODEL_FILE = path.join(ISL_TRAINING_DIR, 'model.json');
const LABELS_FILE = path.join(ISL_TRAINING_DIR, 'labels.json');

const DEFAULT_SIGNS = [
  { label: 'Festival', signId: 'ISL001', meaning: 'Festival', category: 'Events', source: 'ISLRTC 300', isDefault: true },
  { label: 'Family', signId: 'ISL002', meaning: 'Family', category: 'People and Relationships', source: 'ISLRTC 300', isDefault: true },
  { label: 'Child', signId: 'ISL003', meaning: 'Child', category: 'People', source: 'ISLRTC 300', isDefault: true },
  { label: 'Good Evening', signId: 'ISL004', meaning: 'Good Evening', category: 'Greetings', source: 'ISLRTC 300', isDefault: true },
];

const ALLOWED_VIDEO_FILES = new Set([
  'Festival.mp4',
  'Family.mp4',
  'Child.mp4',
  'Good_Evening.mp4',
]);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureTrainingDir = () => {
  if (!fs.existsSync(ISL_TRAINING_DIR)) fs.mkdirSync(ISL_TRAINING_DIR, { recursive: true });
  if (!fs.existsSync(ISL_TRAINING_BACKUP_DIR)) fs.mkdirSync(ISL_TRAINING_BACKUP_DIR, { recursive: true });
};

const backupFileIfExists = (filePath, prefix) => {
  try {
    if (!fs.existsSync(filePath)) return;
    ensureTrainingDir();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const dest = path.join(ISL_TRAINING_BACKUP_DIR, `${prefix}.${stamp}.bak.json`);
    fs.copyFileSync(filePath, dest);
  } catch (err) {
    console.warn(`[ISL Backup Warning]: ${err.message}`);
  }
};

const readJsonSafe = (filePath, fallback) => {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
};

const loadStoredLabels = () => {
  const saved = readJsonSafe(LABELS_FILE, null);
  const base = Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_SIGNS;
  const map = new Map();
  for (const d of DEFAULT_SIGNS) map.set(d.label.toLowerCase(), { ...d });
  for (const item of base) {
    if (item && typeof item.label === 'string' && item.label.trim()) {
      const key = item.label.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          label: item.label.trim(),
          signId: item.signId || `CUSTOM_${item.label.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
          meaning: item.meaning || item.label.trim(),
          category: item.category || 'Custom / Conversational',
          source: item.source || 'User Trained',
          isDefault: Boolean(item.isDefault),
        });
      }
    }
  }
  return Array.from(map.values());
};

const saveStoredLabels = (labels) => {
  ensureTrainingDir();
  fs.writeFileSync(LABELS_FILE, JSON.stringify(labels, null, 2), 'utf8');
};

const ensureIslConnReady = async () => {
  if (islAssistConn.readyState !== 1) {
    await islAssistConn.asPromise();
  }
};

let cachedStats = null;
let cachedStatsAt = 0;

async function buildDictionaryStats() {
  const now = Date.now();
  if (cachedStats && now - cachedStatsAt < 60 * 1000) {
    return cachedStats;
  }
  await ensureIslConnReady();
  const [totalUniqueWords, alphabetAgg, langAgg, totalVariantDocs] = await Promise.all([
    IslDictionaryEntry.countDocuments({}),
    IslDictionaryEntry.aggregate([
      { $group: { _id: '$alphabet', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    IslDictionaryEntry.aggregate([
      { $group: { _id: '$language', count: { $sum: 1 } } },
    ]),
    IslDictionaryEntry.aggregate([
      { $group: { _id: null, totalVariants: { $sum: '$variantCount' } } },
    ]),
  ]);

  const prepReport = readPreparationReportSafe();
  const alphabetCounts = {};
  for (const row of alphabetAgg) alphabetCounts[row._id] = row.count;
  const languageCounts = {};
  for (const row of langAgg) languageCounts[row._id] = row.count;

  cachedStats = {
    totalUniqueWords,
    totalVideos: totalVariantDocs[0]?.totalVariants || totalUniqueWords,
    alphabetCounts,
    languageCounts,
    datasetReportSummary: prepReport
      ? {
          generatedAt: prepReport.generatedAt,
          multiVariantWordGroups: prepReport.sourceDataset?.multiVariantWordGroups || 0,
          mpegTranscodeOnlyCount: prepReport.dictionaryQuality?.mpegTranscodeOnlyCount || 0,
        }
      : null,
  };
  cachedStatsAt = now;
  return cachedStats;
}

/**
 * GET /api/isl-assist/signs
 * Legacy 4-sign ISLRTC reference list (`isl_assist.isl_signs`) with optional search, category, alphabet.
 */
exports.getIslSigns = async (req, res) => {
  try {
    await ensureIslConnReady();

    const rawSearch = (req.query.search || req.query.q || '').toString().trim();
    const rawCategory = (req.query.category || '').toString().trim();
    const rawAlphabet = (req.query.alphabet || '').toString().trim();

    const filter = {};
    if (rawSearch) {
      const safeRegex = new RegExp(escapeRegex(rawSearch), 'i');
      filter.$or = [
        { sign_name: safeRegex },
        { meaning: safeRegex },
        { category: safeRegex },
        { sign_id: safeRegex },
      ];
    }
    if (rawCategory && rawCategory.toLowerCase() !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(rawCategory)}$`, 'i');
    }
    if (rawAlphabet && rawAlphabet.toLowerCase() !== 'all') {
      filter.sign_name = new RegExp(`^${escapeRegex(rawAlphabet)}`, 'i');
    }

    const [rawSigns, allCategories, totalCount] = await Promise.all([
      IslSign.find(filter)
        .select('sign_id sign_name meaning category video_file source verification_status media_status')
        .sort({ sign_id: 1 })
        .lean(),
      IslSign.distinct('category'),
      IslSign.countDocuments({}),
    ]);

    const signs = rawSigns.map((sign) => {
      const fileName = sign.video_file ? path.basename(sign.video_file) : '';
      const hasLocalVideo =
        ALLOWED_VIDEO_FILES.has(fileName) &&
        fs.existsSync(path.join(ISL_VIDEOS_DIR, fileName));

      return {
        ...sign,
        video_available: hasLocalVideo,
        video_url: hasLocalVideo ? `/api/isl-assist/videos/${encodeURIComponent(fileName)}` : null,
      };
    });

    return res.json({
      success: true,
      count: signs.length,
      totalCount,
      categories: allCategories.filter(Boolean).sort(),
      signs,
    });
  } catch (error) {
    console.error('[ISL Assist Controller Error]:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Unable to fetch ISL Assist signs from isl_assist database.',
    });
  }
};

/**
 * GET /api/isl-assist/dictionary
 * Paginated A-Z / Hindi / Search endpoint over `isl_assist.isl_dictionary_entries`.
 */
exports.getDictionaryEntries = async (req, res) => {
  try {
    await ensureIslConnReady();

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const rawAlphabet = (req.query.alphabet || 'ALL').toString().trim();
    const rawLanguage = (req.query.language || 'All').toString().trim();
    const rawSearch = (req.query.search || req.query.q || '').toString().trim();

    const filter = {};
    if (rawAlphabet && rawAlphabet.toUpperCase() !== 'ALL') {
      filter.alphabet = rawAlphabet;
    }
    if (rawLanguage && rawLanguage.toLowerCase() !== 'all') {
      filter.language = rawLanguage;
    }
    if (rawSearch) {
      const safe = escapeRegex(rawSearch.toLowerCase());
      filter.wordLower = { $regex: safe };
    }

    const [items, totalMatching, stats] = await Promise.all([
      IslDictionaryEntry.find(filter)
        .select('word wordLower alphabet language originalFileName folderName driveFileId mimeType videoUrl previewUrl variantCount isDuplicateVariant needsManualVerification qualityFlags variants')
        .sort({ wordLower: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      IslDictionaryEntry.countDocuments(filter),
      buildDictionaryStats(),
    ]);

    return res.json({
      success: true,
      page,
      limit,
      totalMatching,
      totalPages: Math.max(1, Math.ceil(totalMatching / limit)),
      totalDictionaryWords: stats.totalUniqueWords,
      totalRawVideos: stats.totalVideos,
      items,
    });
  } catch (err) {
    console.error('[ISL Dictionary Error]:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to query ISL dictionary.' });
  }
};

/**
 * GET /api/isl-assist/dictionary/word/:word
 * Fetches a single word and its reference video + alternate variants cleanly.
 */
exports.getDictionaryWord = async (req, res) => {
  try {
    await ensureIslConnReady();
    const rawWord = decodeURIComponent((req.params.word || '').toString()).trim().toLowerCase();
    if (!rawWord) {
      return res.status(400).json({ success: false, error: 'Word parameter is required.' });
    }

    let entry = await IslDictionaryEntry.findOne({ wordLower: rawWord }).lean();
    if (!entry) {
      entry = await IslDictionaryEntry.findOne({
        wordLower: { $regex: `^${escapeRegex(rawWord)}(?:\\s|$)` },
      }).lean();
    }

    // Also inspect local 4-sign ISLRTC catalog for full match metadata
    const localSign = await IslSign.findOne({
      sign_name: new RegExp(`^${escapeRegex(rawWord)}$`, 'i'),
    }).lean();

    if (!entry && !localSign) {
      return res.status(404).json({
        success: false,
        found: false,
        word: rawWord,
        message: `No matching dictionary reference found for "${rawWord}".`,
      });
    }

    let localVideoUrl = null;
    if (localSign?.video_file) {
      const f = path.basename(localSign.video_file);
      if (ALLOWED_VIDEO_FILES.has(f) && fs.existsSync(path.join(ISL_VIDEOS_DIR, f))) {
        localVideoUrl = `/api/isl-assist/videos/${encodeURIComponent(f)}`;
      }
    }

    return res.json({
      success: true,
      found: true,
      word: entry?.word || localSign?.sign_name,
      localSign: localSign
        ? {
            ...localSign,
            video_url: localVideoUrl,
            video_available: Boolean(localVideoUrl),
          }
        : null,
      entry: entry || null,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to fetch dictionary word.' });
  }
};

/**
 * GET /api/isl-assist/dictionary/stats
 */
exports.getDictionaryStats = async (req, res) => {
  try {
    const stats = await buildDictionaryStats();
    return res.json({ success: true, ...stats });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to fetch dictionary statistics.' });
  }
};

/**
 * GET /api/isl-assist/dictionary/stream/:driveFileId
 * On-demand single-file MP4 proxy with HTTP 206 byte-range support for
 * MediaPipe reference landmark inspection and HTML5 video seeking.
 */
exports.streamDictionaryDriveVideo = async (req, res) => {
  try {
    await ensureIslConnReady();
    const driveFileId = (req.params.driveFileId || '').toString().trim();
    if (!/^[a-zA-Z0-9_-]{15,}$/.test(driveFileId)) {
      return res.status(400).json({ success: false, error: 'Invalid Drive File ID.' });
    }

    const [dictEntry, refEntry] = await Promise.all([
      IslDictionaryEntry.findOne({
        $or: [{ driveFileId }, { 'variants.driveFileId': driveFileId }],
      })
        .select('_id')
        .lean(),
      IslReferenceSign.findOne({ driveFileId }).select('_id').lean(),
    ]);
    if (!dictEntry && !refEntry) {
      return res.status(404).json({ success: false, error: 'Drive video not found in ISL dictionary.' });
    }
    if (!hasDriveCredentials()) {
      return res.status(503).json({ success: false, error: 'Drive service credentials unavailable.' });
    }

    const drive = getDriveClient();
    const meta = await getDriveFileMetadata(driveFileId);
    const totalSize = meta.size || 0;
    const contentType = meta.mimeType === 'video/mpeg' ? 'video/mpeg' : 'video/mp4';
    const rangeHeader = req.headers.range;

    // Serve compact MP4s (<=24MB) cleanly from short-lived single-fetch LRU buffer for instant seeking
    if (totalSize > 0 && totalSize <= 24 * 1024 * 1024) {
      const buf = await getOrDownloadVideoBuffer(driveFileId, totalSize);
      if (buf) {
        const len = buf.length;
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        if (rangeHeader) {
          const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
          const start = match ? Number(match[1]) : 0;
          const requestedEnd = match && match[2] ? Number(match[2]) : len - 1;
          const end = Math.min(len - 1, Math.max(start, requestedEnd));
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${len}`);
          res.setHeader('Content-Length', String(end - start + 1));
          return res.send(buf.subarray(start, end + 1));
        }
        res.setHeader('Content-Length', String(len));
        return res.send(buf);
      }
    }

    if (rangeHeader && totalSize > 0) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      const start = match ? Number(match[1]) : 0;
      const requestedEnd = match && match[2] ? Number(match[2]) : totalSize - 1;
      const end = Math.min(totalSize - 1, Math.max(start, requestedEnd));
      const chunkSize = end - start + 1;

      const driveRes = await drive.files.get(
        { fileId: driveFileId, alt: 'media', supportsAllDrives: true },
        { responseType: 'stream', headers: { Range: `bytes=${start}-${end}` } }
      );

      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Length', String(chunkSize));
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      driveRes.data.on('error', () => {
        if (!res.headersSent) res.status(502).end();
      });
      return driveRes.data.pipe(res);
    }

    const driveRes = await drive.files.get(
      { fileId: driveFileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'stream' }
    );

    if (totalSize > 0) {
      res.setHeader('Content-Length', String(totalSize));
      res.setHeader('Accept-Ranges', 'bytes');
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    driveRes.data.on('error', (streamErr) => {
      console.error('[Drive Stream Error]:', streamErr.message);
      if (!res.headersSent) res.status(502).end();
    });
    return driveRes.data.pipe(res);
  } catch (err) {
    console.error('[Dictionary Stream Error]:', err.message);
    if (!res.headersSent) {
      return res.status(502).json({ success: false, error: 'Unable to stream Drive reference video.' });
    }
  }
};

/**
 * GET /api/isl-assist/videos/:filename
 * Streams one of the verified local ISLRTC 300 reference videos.
 */
exports.streamIslVideo = (req, res) => {
  const safeName = path.basename((req.params.filename || '').toString());
  if (!ALLOWED_VIDEO_FILES.has(safeName)) {
    return res.status(404).json({ success: false, error: 'Reference video not found.' });
  }

  const filePath = path.join(ISL_VIDEOS_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, error: 'Reference video file is missing.' });
  }

  res.setHeader('Content-Type', 'video/mp4');
  return res.sendFile(filePath);
};

/**
 * GET /api/isl-assist/labels
 * Returns dynamic active sign labels paired with sample stats and optional dictionary match.
 */
exports.getRecognitionLabels = async (req, res) => {
  try {
    await ensureIslConnReady();
    const labels = loadStoredLabels();
    const samples = readJsonSafe(SAMPLES_FILE, []);
    const prep = prepareAndValidateSamples(samples, labels);

    // Ensure labels discovered in samples are also represented
    const mergedLabels = [...labels];
    for (const lbl of Object.keys(prep.allCounts)) {
      if (!mergedLabels.some((m) => m.label.toLowerCase() === lbl.toLowerCase())) {
        mergedLabels.push(prep.labelMetaMap[lbl]);
      }
    }

    const lowerWords = mergedLabels.map((m) => m.label.toLowerCase());
    const dictMatches = await IslDictionaryEntry.find({ wordLower: { $in: lowerWords } })
      .select('word wordLower driveFileId previewUrl folderName variantCount mimeType')
      .lean();
    const dictMap = new Map(dictMatches.map((d) => [d.wordLower, d]));

    const enriched = mergedLabels.map((m) => {
      const cnt = prep.allCounts[m.label] || 0;
      const staticCnt = prep.staticCounts[m.label] || 0;
      const dynamicCnt = prep.dynamicCounts[m.label] || 0;
      const avgFrames = cnt > 0 ? Math.round((prep.frameSums[m.label] || 0) / cnt) : 0;
      return {
        ...m,
        sampleCount: cnt,
        staticCount: staticCnt,
        dynamicCount: dynamicCnt,
        avgFrames,
        dictionaryMatch: dictMap.get(m.label.toLowerCase()) || null,
      };
    });

    return res.json({ success: true, labels: enriched });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to load labels.' });
  }
};

/**
 * POST /api/isl-assist/labels
 * Dynamically registers a new sign class label (no 4-class hardcode).
 */
exports.addRecognitionLabel = async (req, res) => {
  try {
    await ensureIslConnReady();
    const rawLabel = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
    if (rawLabel.length < 1 || rawLabel.length > 60) {
      return res.status(400).json({ success: false, error: 'Sign label must be 1 to 60 characters.' });
    }

    const current = loadStoredLabels();
    const existing = current.find((m) => m.label.toLowerCase() === rawLabel.toLowerCase());
    if (existing) {
      return res.status(409).json({ success: false, error: `Sign label "${existing.label}" already exists.` });
    }

    const dictEntry = await IslDictionaryEntry.findOne({ wordLower: rawLabel.toLowerCase() }).lean();
    const cleanCode = rawLabel.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
    const nextItem = {
      label: rawLabel,
      signId: (typeof req.body?.signId === 'string' && req.body.signId.trim()) || `ISL_${cleanCode}`,
      meaning: (typeof req.body?.meaning === 'string' && req.body.meaning.trim()) || rawLabel,
      category: (typeof req.body?.category === 'string' && req.body.category.trim()) || (dictEntry?.folderName ? `Dictionary (${dictEntry.folderName})` : 'Conversational / Custom'),
      source: dictEntry ? 'Dictionary + Webcam' : 'Custom Webcam Sign',
      isDefault: false,
    };

    const updated = [...current, nextItem];
    saveStoredLabels(updated);

    return res.status(201).json({
      success: true,
      label: nextItem,
      dictionaryMatch: dictEntry || null,
      labels: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to add sign label.' });
  }
};

/**
 * DELETE /api/isl-assist/labels/:label
 */
exports.deleteRecognitionLabel = (req, res) => {
  const target = decodeURIComponent((req.params.label || '').toString()).trim().toLowerCase();
  if (!target) {
    return res.status(400).json({ success: false, error: 'Label parameter required.' });
  }
  const current = loadStoredLabels();
  const item = current.find((m) => m.label.toLowerCase() === target);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Label not found.' });
  }
  if (item.isDefault) {
    return res.status(400).json({ success: false, error: 'Default core ISLRTC labels cannot be removed.' });
  }
  const updated = current.filter((m) => m.label.toLowerCase() !== target);
  saveStoredLabels(updated);
  return res.json({ success: true, labels: updated });
};

/**
 * GET /api/isl-assist/training/state
 */
exports.getTrainingState = (req, res) => {
  const samples = readJsonSafe(SAMPLES_FILE, []);
  const model = readJsonSafe(MODEL_FILE, null);
  const labels = loadStoredLabels();
  const prepReport = readPreparationReportSafe();

  return res.json({
    success: true,
    samples: Array.isArray(samples) ? samples : [],
    labels,
    model: model && typeof model === 'object' ? model : null,
    evaluation: model?.evaluation || null,
    preparationReport: prepReport,
  });
};

/**
 * GET /api/isl-assist/training/dataset-status
 */
exports.getDatasetStatus = (req, res) => {
  const samples = readJsonSafe(SAMPLES_FILE, []);
  const labels = loadStoredLabels();
  const prep = prepareAndValidateSamples(samples, labels);
  const prepReport = readPreparationReportSafe();

  return res.json({
    success: true,
    totalSamples: Array.isArray(samples) ? samples.length : 0,
    validSamplesCount: prep.validSamples.length,
    invalidSamplesCount: prep.invalidCount,
    classCounts: prep.allCounts,
    staticCounts: prep.staticCounts,
    dynamicCounts: prep.dynamicCounts,
    trainableLabels: prep.trainableLabels,
    insufficientLabels: prep.insufficientLabels,
    featureVectorDim: FEATURE_VECTOR_DIM,
    preparationReport: prepReport,
  });
};

/**
 * POST /api/isl-assist/training/prepare-dataset
 */
exports.prepareDataset = async (req, res) => {
  try {
    const report = await runIslDatasetPreparation({ importToMongo: true });
    cachedStats = null;
    return res.json({ success: true, preparationReport: report });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Dataset preparation failed.' });
  }
};

/**
 * POST /api/isl-assist/training/samples
 * Supports replacing (`{ samples: [...] }`) or appending (`{ sample: {...} }`),
 * backing up prior `samples.json` before saving.
 */
exports.saveTrainingSamples = (req, res) => {
  try {
    const { samples, sample } = req.body || {};
    ensureTrainingDir();
    let nextSamples;

    if (sample && typeof sample === 'object') {
      const existing = readJsonSafe(SAMPLES_FILE, []);
      const base = Array.isArray(existing) ? existing : [];
      const gestureType = inferGestureType(sample);
      nextSamples = [...base, { ...sample, gestureType }];
    } else if (Array.isArray(samples)) {
      nextSamples = samples.map((s) =>
        s && typeof s === 'object' ? { ...s, gestureType: inferGestureType(s) } : s
      );
    } else {
      return res.status(400).json({ success: false, error: 'Provide either "samples" array or "sample" object.' });
    }

    backupFileIfExists(SAMPLES_FILE, 'samples');
    fs.writeFileSync(SAMPLES_FILE, JSON.stringify(nextSamples), 'utf8');
    return res.json({ success: true, count: nextSamples.length, samples: nextSamples });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to save samples.' });
  }
};

/**
 * DELETE /api/isl-assist/training/samples/:id
 */
exports.deleteTrainingSample = (req, res) => {
  try {
    const sampleId = decodeURIComponent((req.params.id || '').toString()).trim();
    if (!sampleId) {
      return res.status(400).json({ success: false, error: 'Sample ID is required.' });
    }
    const existing = readJsonSafe(SAMPLES_FILE, []);
    if (!Array.isArray(existing)) {
      return res.status(404).json({ success: false, error: 'No samples found.' });
    }
    const idx = existing.findIndex((s) => s && s.id === sampleId);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: 'Training sample not found.' });
    }

    const nextSamples = existing.filter((s) => s && s.id !== sampleId);
    backupFileIfExists(SAMPLES_FILE, 'samples');
    fs.writeFileSync(SAMPLES_FILE, JSON.stringify(nextSamples), 'utf8');
    return res.json({ success: true, removedId: sampleId, count: nextSamples.length, samples: nextSamples });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to delete sample.' });
  }
};

/**
 * POST /api/isl-assist/training/train
 * Trains the GRU + Spatial-Temporal MLP Ensemble with stratified train/validation split,
 * saves model weights safely on disk (with backup), and records metadata in MongoDB.
 */
exports.trainClassifierBackend = async (req, res) => {
  try {
    const bodySamples = Array.isArray(req.body?.samples) ? req.body.samples : null;
    const samples = bodySamples || readJsonSafe(SAMPLES_FILE, []);
    const labels = loadStoredLabels();

    if (bodySamples) {
      backupFileIfExists(SAMPLES_FILE, 'samples');
      ensureTrainingDir();
      fs.writeFileSync(SAMPLES_FILE, JSON.stringify(bodySamples), 'utf8');
    }

    const { model, evaluation } = trainAndEvaluateIslModel(samples, labels);

    backupFileIfExists(MODEL_FILE, 'model');
    ensureTrainingDir();
    fs.writeFileSync(MODEL_FILE, JSON.stringify(model), 'utf8');

    // Save lightweight evaluation metadata to MongoDB without weight matrices
    try {
      await ensureIslConnReady();
      await IslModelVersion.create({
        modelVersion: model.modelVersion,
        trainedAt: new Date(model.trainedAt),
        architecture: model.architecture,
        labels: model.labels,
        totalSamples: model.totalSamples,
        trainCount: evaluation.trainCount,
        validationCount: evaluation.validationCount,
        testCount: evaluation.testCount || 0,
        trainAccuracy: evaluation.trainAccuracy,
        validationAccuracy: evaluation.validationAccuracy,
        testAccuracy: evaluation.testAccuracy ?? null,
        staticAccuracy: evaluation.staticAccuracy,
        dynamicAccuracy: evaluation.dynamicAccuracy,
        perClassMetrics: evaluation.perClassMetrics,
        confusionMatrix: evaluation.confusionMatrix,
        modelFilePath: 'backend/uploads/isl-training/model.json',
        trainedBy: req.user?.userId || 'authenticated-user',
      });
    } catch (dbErr) {
      console.warn('[ISL ModelVersion Save Warning]:', dbErr.message);
    }

    // Refresh preparation report with latest sequence stats
    await runIslDatasetPreparation({ importToMongo: false }).catch(() => {});

    return res.json({
      success: true,
      message: `Trained ${model.labels.length}-class GRU + MLP ensemble (${model.totalSamples} samples).`,
      model,
      evaluation,
    });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      success: false,
      error: err.message || 'Failed to train ISL classifier.',
    });
  }
};

/**
 * POST /api/isl-assist/training/model
 * Preserves compatibility for saving/clearing model artifact safely with backup.
 */
exports.saveTrainedModel = (req, res) => {
  try {
    const { model } = req.body || {};
    ensureTrainingDir();
    backupFileIfExists(MODEL_FILE, 'model');
    if (!model) {
      if (fs.existsSync(MODEL_FILE)) fs.unlinkSync(MODEL_FILE);
      return res.json({ success: true, model: null });
    }
    fs.writeFileSync(MODEL_FILE, JSON.stringify(model), 'utf8');
    return res.json({ success: true, totalSamples: model.totalSamples || 0 });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to save model.' });
  }
};

/**
 * GET /api/isl-assist/training/model-status
 */
exports.getModelStatus = (req, res) => {
  const model = readJsonSafe(MODEL_FILE, null);
  if (!model) {
    return res.json({
      success: true,
      trained: false,
      modelVersion: null,
      labels: [],
      totalSamples: 0,
    });
  }

  return res.json({
    success: true,
    trained: true,
    modelVersion: model.modelVersion || `v${model.version || 3}`,
    architecture: model.architecture || 'Neural Classifier',
    trainedAt: model.trainedAt,
    labels: model.labels || [],
    totalSamples: model.totalSamples || 0,
    trainAccuracy: model.trainAccuracy ?? null,
    validationAccuracy: model.validationAccuracy ?? model.cvAccuracy ?? null,
    readyClasses: model.readyClasses || 0,
    isFullyTrained: Boolean(model.isFullyTrained),
  });
};

/**
 * GET /api/isl-assist/training/evaluation
 */
exports.getEvaluationReport = (req, res) => {
  const model = readJsonSafe(MODEL_FILE, null);
  return res.json({
    success: true,
    hasEvaluation: Boolean(model?.evaluation),
    evaluation: model?.evaluation || null,
  });
};

/**
 * POST /api/isl-assist/training/evaluate
 */
exports.evaluateCurrentModel = (req, res) => {
  try {
    const model = readJsonSafe(MODEL_FILE, null);
    const samples = readJsonSafe(SAMPLES_FILE, []);
    const evaluation = evaluateSavedModel(model, samples);
    return res.json({ success: true, evaluation });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      success: false,
      error: err.message || 'Failed to evaluate model.',
    });
  }
};

/**
 * GET /api/isl-assist/recognition/history & POST /api/isl-assist/recognition/history
 */
exports.getRecognitionHistory = async (req, res) => {
  try {
    await ensureIslConnReady();
    const userId = req.user?.userId;
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const items = await IslRecognitionHistory.find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return res.json({ success: true, items });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to load recognition history.' });
  }
};

exports.recordRecognitionEvent = async (req, res) => {
  try {
    await ensureIslConnReady();
    const userId = req.user?.userId;
    const body = req.body || {};
    const eventType = body.eventType === 'sentence' ? 'sentence' : 'sign';
    const doc = await IslRecognitionHistory.create({
      userId,
      eventType,
      word: typeof body.word === 'string' ? body.word.trim().slice(0, 80) : '',
      signId: typeof body.signId === 'string' ? body.signId.trim().slice(0, 60) : '',
      confidence: typeof body.confidence === 'number' ? body.confidence : null,
      gestureType: typeof body.gestureType === 'string' ? body.gestureType.trim().slice(0, 20) : 'unknown',
      sentenceText: typeof body.sentenceText === 'string' ? body.sentenceText.trim().slice(0, 500) : '',
    });
    return res.status(201).json({ success: true, item: doc });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to record recognition event.' });
  }
};

/**
 * GET /api/isl-assist/health
 */
exports.getIslAssistHealth = async (req, res) => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return res.json({
    success: islAssistConn.readyState === 1,
    database: islAssistConn.name || 'isl_assist',
    state: states[islAssistConn.readyState] || 'unknown',
  });
};

// ───────────────────────────────────────────────────────────────────────────
// INTERNAL LOOPBACK WORKER ASSETS (for headless Chrome MediaPipe extraction)
// ───────────────────────────────────────────────────────────────────────────
function isLoopbackReq(req) {
  const ip = req.ip || req.socket?.remoteAddress || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

exports.serveExtractorWorkerHtml = (req, res) => {
  if (!isLoopbackReq(req)) return res.status(403).send('Loopback access only');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(buildExtractorWorkerHtml());
};

exports.serveInternalMediapipeBundle = (req, res) => {
  if (!isLoopbackReq(req)) return res.status(403).send('Loopback access only');
  const p = path.resolve(__dirname, '../../frontend/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  return res.sendFile(p);
};

exports.serveInternalHandTask = (req, res) => {
  if (!isLoopbackReq(req)) return res.status(403).send('Loopback access only');
  const p = path.resolve(__dirname, '../../frontend/public/mediapipe/hand_landmarker.task');
  res.setHeader('Content-Type', 'application/octet-stream');
  return res.sendFile(p);
};

// ───────────────────────────────────────────────────────────────────────────
// DATASET REFERENCE INGESTION & REAL-TIME VECTOR/DTW MATCHING APIS
// ───────────────────────────────────────────────────────────────────────────
exports.getDatasetProcessingStatusApi = async (req, res) => {
  try {
    await ensureReferenceIndexLoaded();
    const state = await getDatasetProcessingStatus();
    return res.json({ success: true, ...state });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to read dataset status.' });
  }
};

exports.startDatasetProcessingApi = async (req, res) => {
  try {
    const maxVideos = Number(req.body?.maxVideos || 0);
    const concurrency = Number(req.body?.concurrency || 3);
    const port = Number(process.env.PORT || 8787);
    const job = await startDatasetProcessing({ maxVideos, concurrency, serverPort: port });
    return res.json({ success: true, job, index: getIndexSummary() });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to start dataset processing.' });
  }
};

exports.pauseDatasetProcessingApi = async (req, res) => {
  try {
    const job = await pauseDatasetProcessing();
    return res.json({ success: true, job, index: getIndexSummary() });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to pause dataset processing.' });
  }
};

exports.retryFailedDatasetJobsApi = async (req, res) => {
  try {
    const includeNoHands = Boolean(req.body?.includeNoHands);
    const out = await retryFailedDatasetJobs({ includeNoHands });
    return res.json({ success: true, ...out, index: getIndexSummary() });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to queue retries.' });
  }
};

exports.getProcessedReferencesApi = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(60, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const status = (req.query.status || 'usable').toString();
    const alphabet = (req.query.alphabet || 'ALL').toString();
    const search = (req.query.search || '').toString();
    const result = await queryProcessedReferences({ page, limit, status, alphabet, search });
    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to query processed references.' });
  }
};

exports.getReferenceSummaryApi = async (req, res) => {
  try {
    await ensureReferenceIndexLoaded();
    const job = await IslDatasetJob.findOne({ jobKey: 'drive_dataset_ingestion' }).lean();
    return res.json({
      success: true,
      index: getIndexSummary(),
      job: job || null,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to get reference summary.' });
  }
};

exports.matchLiveGestureApi = async (req, res) => {
  try {
    await ensureReferenceIndexLoaded();
    const { featureVector, frameSequence, poseMean, gestureType, handMode, thresholds } = req.body || {};
    const result = matchAgainstReferenceIndex(
      { featureVector, frameSequence, poseMean, gestureType, handMode },
      thresholds || {}
    );
    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to match gesture.' });
  }
};

exports.evaluateReferenceMatcherApi = async (req, res) => {
  try {
    const calibrationSummary = await calibrateAndEvaluateDatasetMatcher();
    if (calibrationSummary.evaluated) {
      await refreshJobStats({ calibrationSummary });
    }
    return res.json({ success: true, calibrationSummary, index: getIndexSummary() });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to calibrate reference matcher.' });
  }
};
