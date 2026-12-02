const fs = require('fs');
const path = require('path');
const IslReferenceSign = require('../models/IslReferenceSign');
const IslDatasetJob = require('../models/IslDatasetJob');
const islAssistConn = require('../config/islAssistDb');
const { getDriveFileMetadata, getOrDownloadVideoBuffer, hasDriveCredentials } = require('../utils/driveClient');
const { HeadlessChromePool } = require('../utils/headlessChromePool');
const {
  ensureReferenceIndexLoaded,
  upsertReferenceInIndex,
  getIndexSummary,
} = require('../ml/islDatasetMatcher');

const DISCOVERED_JSON_PATH = path.resolve(__dirname, '../data/isl-discovered-videos.json');
const JOB_KEY = 'drive_dataset_ingestion';

const PRIORITY_EVERYDAY_WORDS = new Set([
  'festival', 'family', 'child', 'good evening', 'good morning', 'good afternoon', 'good night',
  'hello', 'hi', 'welcome', 'thank you', 'thanks', 'please', 'sorry', 'yes', 'no', 'help',
  'water', 'food', 'eat', 'drink', 'home', 'house', 'school', 'college', 'teacher', 'student',
  'book', 'read', 'write', 'learn', 'study', 'friend', 'mother', 'father', 'brother', 'sister',
  'doctor', 'hospital', 'medicine', 'happy', 'sad', 'love', 'care', 'name', 'what', 'where',
  'when', 'why', 'how', 'who', 'time', 'today', 'tomorrow', 'yesterday', 'work', 'play',
  'sleep', 'wake up', 'come', 'go', 'stop', 'wait', 'listen', 'look', 'speak', 'sign',
  'india', 'peace', 'smile', 'laugh', 'cry', 'angry', 'hungry', 'thirsty', 'clean', 'beautiful',
  'morning', 'evening', 'night', 'day', 'week', 'month', 'year', 'money', 'buy', 'sell',
  'train', 'bus', 'car', 'road', 'computer', 'phone', 'internet', 'music', 'dance', 'art',
]);

let workerState = {
  isRunning: false,
  pauseRequested: false,
  loopPromise: null,
  chromePool: null,
  serverPort: Number(process.env.PORT || 8787),
};

function deriveLanguage(word, folderName) {
  if (/[\u0900-\u097F]/.test(word) || /hindi/i.test(folderName || '')) return 'Hindi';
  return 'English';
}

function deriveAlphabet(word, language) {
  if (language === 'Hindi') return 'Hindi';
  const ch = String(word || '').trim().charAt(0).toUpperCase();
  if (/^[A-Z]$/.test(ch)) return ch;
  if (/^[0-9]$/.test(ch)) return '0-9';
  return 'Other';
}

function evaluateRecordQuality(raw) {
  const flags = [];
  const driveFileId = String(raw?.driveFileId || '').trim();
  const word = String(raw?.word || '').replace(/\s+/g, ' ').trim();
  const orig = String(raw?.originalFileName || '').trim();

  if (!/^[a-zA-Z0-9_-]{15,}$/.test(driveFileId)) flags.push('invalid_drive_id');
  if (!word || word.length > 80) flags.push('invalid_filename');
  if (raw?.mimeType === 'video/mpeg' || /\.mpg$/i.test(orig)) flags.push('mpeg_transcode_only');
  if (orig && !/\.[^.]+$/.test(orig)) flags.push('missing_file_extension');
  if (/\(\d+\)|copy of| - copy/i.test(word)) flags.push('numbered_copy_filename');
  if (/[`°@]/.test(word)) flags.push('special_symbol_in_name');
  return flags;
}

function computeProcessingPriority({ wordLower, qualityFlags, variantGroupSize }) {
  if (qualityFlags.includes('invalid_drive_id')) return 999;
  if (qualityFlags.includes('mpeg_transcode_only')) return 800;
  if (PRIORITY_EVERYDAY_WORDS.has(wordLower)) return 10;
  if (variantGroupSize >= 2 && qualityFlags.length === 0) return 25;
  if (qualityFlags.length === 0 && wordLower.length >= 2 && wordLower.length <= 12 && /^[a-z ]+$/.test(wordLower)) {
    return 40;
  }
  if (qualityFlags.length === 0) return 60;
  return 150;
}

async function ensureConn() {
  if (islAssistConn.readyState !== 1) {
    await islAssistConn.asPromise();
  }
}

/**
 * Seeds `isl_reference_signs` in 500-doc batches from `isl-discovered-videos.json`
 * without altering completed work, and recovers any stale `processing` docs back to `pending`.
 */
async function seedReferenceCatalogIfNeeded({ forceReseed = false } = {}) {
  await ensureConn();
  await IslReferenceSign.syncIndexes();

  // Recover crashed/interrupted processing locks cleanly after server restarts
  await IslReferenceSign.updateMany(
    { status: 'processing' },
    { $set: { status: 'pending' } }
  );

  const existingCount = await IslReferenceSign.countDocuments({});
  if (existingCount > 0 && !forceReseed) {
    return await refreshJobStats({ markIdleIfRunning: true });
  }

  if (!fs.existsSync(DISCOVERED_JSON_PATH)) {
    throw new Error(`Dataset file missing: ${DISCOVERED_JSON_PATH}`);
  }

  const parsed = JSON.parse(fs.readFileSync(DISCOVERED_JSON_PATH, 'utf8'));
  const rawVideos = Array.isArray(parsed.videos) ? parsed.videos : [];

  // Pass 1: count lowercase word occurrences cleanly (lightweight map of strings -> count)
  const wordGroupCounts = new Map();
  for (const r of rawVideos) {
    const wl = String(r.word || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (wl) wordGroupCounts.set(wl, (wordGroupCounts.get(wl) || 0) + 1);
  }

  // Pass 2: upsert in 500-document batches ($setOnInsert preserves existing extracted features!)
  const seenDriveIds = new Set();
  const BATCH_SIZE = 500;
  for (let i = 0; i < rawVideos.length; i += BATCH_SIZE) {
    const chunk = rawVideos.slice(i, i + BATCH_SIZE);
    const ops = [];

    for (const raw of chunk) {
      const driveFileId = String(raw.driveFileId || '').trim();
      if (!driveFileId || seenDriveIds.has(driveFileId)) continue;
      seenDriveIds.add(driveFileId);

      const word = String(raw.word || '').replace(/\s+/g, ' ').trim() || `Unnamed_${driveFileId.slice(0, 6)}`;
      const wordLower = word.toLowerCase();
      const folderName = String(raw.folderName || '').trim();
      const language = deriveLanguage(word, folderName);
      const alphabet = deriveAlphabet(word, language);
      const qualityFlags = evaluateRecordQuality(raw);
      const variantGroupSize = wordGroupCounts.get(wordLower) || 1;
      const isDuplicateVariant = variantGroupSize > 1;
      const invalidId = qualityFlags.includes('invalid_drive_id');
      const processingPriority = computeProcessingPriority({
        wordLower,
        qualityFlags,
        variantGroupSize,
      });

      ops.push({
        updateOne: {
          filter: { driveFileId },
          update: {
            $setOnInsert: {
              driveFileId,
              word,
              wordLower,
              alphabet,
              language,
              originalFileName: String(raw.originalFileName || ''),
              folderName,
              folderId: String(raw.folderId || ''),
              mimeType: String(raw.mimeType || 'video/mp4'),
              videoUrl: String(raw.videoUrl || ''),
              previewUrl: String(raw.previewUrl || ''),
              accessible: invalidId ? false : null,
              isDuplicateVariant,
              variantGroupSize,
              qualityFlags,
              verificationStatus: qualityFlags.length > 0 ? 'needs_manual_verification' : 'unverified',
              status: invalidId ? 'failed' : 'pending',
              failureReason: invalidId ? 'invalid_drive_id' : null,
              usableForRecognition: false,
              processingPriority,
            },
          },
          upsert: true,
        },
      });
    }

    if (ops.length > 0) {
      await IslReferenceSign.bulkWrite(ops, { ordered: false });
    }
  }

  return await refreshJobStats({ totalDiscoveredOverride: rawVideos.length, markIdleIfRunning: true });
}

/**
 * Recomputes accurate dataset ingestion & coverage stats from MongoDB aggregations.
 */
async function refreshJobStats({ totalDiscoveredOverride = null, markIdleIfRunning = false, calibrationSummary = null } = {}) {
  await ensureConn();

  const [statusAgg, accessibleCount, usableExamplesCount, uniqueUsableAgg, dupCount, unverifiedCount, invalidFnCount, failureAgg, alphaAgg, langAgg] =
    await Promise.all([
      IslReferenceSign.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      IslReferenceSign.countDocuments({ accessible: true }),
      IslReferenceSign.countDocuments({ usableForRecognition: true }),
      IslReferenceSign.aggregate([
        { $match: { usableForRecognition: true } },
        { $group: { _id: '$wordLower' } },
        { $count: 'total' },
      ]),
      IslReferenceSign.countDocuments({ isDuplicateVariant: true }),
      IslReferenceSign.countDocuments({ verificationStatus: { $in: ['unverified', 'needs_manual_verification'] } }),
      IslReferenceSign.countDocuments({
        qualityFlags: { $in: ['invalid_filename', 'numbered_copy_filename', 'special_symbol_in_name', 'missing_file_extension'] },
      }),
      IslReferenceSign.aggregate([
        { $match: { status: { $in: ['failed', 'no_hands'] }, failureReason: { $ne: null } } },
        { $group: { _id: '$failureReason', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      IslReferenceSign.aggregate([
        {
          $group: {
            _id: '$alphabet',
            totalVideos: { $sum: 1 },
            processedVideos: { $sum: { $cond: [{ $eq: ['$status', 'processed'] }, 1, 0] } },
            usableExamples: { $sum: { $cond: ['$usableForRecognition', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      IslReferenceSign.aggregate([
        {
          $group: {
            _id: '$language',
            totalVideos: { $sum: 1 },
            usableExamples: { $sum: { $cond: ['$usableForRecognition', 1, 0] } },
          },
        },
      ]),
    ]);

  const statusMap = {};
  let seededCount = 0;
  for (const row of statusAgg) {
    statusMap[row._id] = row.count;
    seededCount += row.count;
  }

  const failureBreakdown = {};
  for (const row of failureAgg) failureBreakdown[row._id] = row.count;

  const alphabetCoverage = {};
  for (const row of alphaAgg) {
    alphabetCoverage[row._id] = {
      totalVideos: row.totalVideos,
      processedVideos: row.processedVideos,
      usableExamples: row.usableExamples,
    };
  }

  const languageCoverage = {};
  for (const row of langAgg) {
    languageCoverage[row._id] = {
      totalVideos: row.totalVideos,
      usableExamples: row.usableExamples,
    };
  }

  const pendingCount = statusMap.pending || 0;
  const processingCount = statusMap.processing || 0;
  const processedCount = statusMap.processed || 0;
  const failedCount = statusMap.failed || 0;
  const noHandsCount = statusMap.no_hands || 0;
  const usableUniqueWordsCount = uniqueUsableAgg[0]?.total || 0;

  const existingJob = await IslDatasetJob.findOne({ jobKey: JOB_KEY }).lean();
  let nextStatus = existingJob?.status || 'idle';
  if (workerState.isRunning) {
    nextStatus = 'running';
  } else if (pendingCount === 0 && processingCount === 0 && seededCount > 0) {
    nextStatus = 'completed';
  } else if (markIdleIfRunning && nextStatus === 'running') {
    nextStatus = 'paused';
  }

  const updateFields = {
    status: nextStatus,
    totalDiscovered: totalDiscoveredOverride ?? existingJob?.totalDiscovered ?? seededCount,
    seededCount,
    pendingCount,
    processingCount,
    accessibleCount,
    processedCount,
    failedCount,
    noHandsCount,
    usableExamplesCount,
    usableUniqueWordsCount,
    unverifiedCount,
    duplicateVariantsCount: dupCount,
    invalidFilenameCount: invalidFnCount,
    failureBreakdown,
    alphabetCoverage,
    languageCoverage,
    updatedAt: new Date(),
  };

  if (calibrationSummary) {
    updateFields.calibrationSummary = calibrationSummary;
  }
  if (nextStatus === 'completed' && !existingJob?.completedAt) {
    updateFields.completedAt = new Date();
  }

  const jobDoc = await IslDatasetJob.findOneAndUpdate(
    { jobKey: JOB_KEY },
    { $set: updateFields },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  return jobDoc;
}

/**
 * Processes a single dictionary video record:
 *   1. Validates Drive ID + fetches Drive metadata (access & size/codec checks)
 *   2. Decodes sampled frames + runs real MediaPipe HandLandmarker via HeadlessChromePool
 *   3. Persists normalized landmark vectors & updates live RAM search index
 */
async function processSingleReferenceRecord(doc, chromePool) {
  const id = doc._id;
  const driveFileId = doc.driveFileId;

  if (!/^[a-zA-Z0-9_-]{15,}$/.test(driveFileId)) {
    return IslReferenceSign.findByIdAndUpdate(
      id,
      {
        $set: {
          accessible: false,
          status: 'failed',
          failureReason: 'invalid_drive_id',
          usableForRecognition: false,
          lastProcessedAt: new Date(),
        },
        $inc: { attempts: 1 },
      },
      { new: true }
    ).lean();
  }

  // Step 1: Validate Drive metadata & accessibility
  let meta;
  try {
    meta = await getDriveFileMetadata(driveFileId);
  } catch (err) {
    const msg = String(err?.message || '').toLowerCase();
    let failureReason = 'drive_access_error';
    if (msg.includes('not found') || msg.includes('404')) failureReason = 'drive_not_found';
    else if (msg.includes('permission') || msg.includes('403')) failureReason = 'drive_permission_denied';
    else if (msg.includes('rate') || msg.includes('429') || msg.includes('quota')) failureReason = 'drive_rate_limited';

    return IslReferenceSign.findByIdAndUpdate(
      id,
      {
        $set: {
          accessible: false,
          status: 'failed',
          failureReason,
          usableForRecognition: false,
          lastProcessedAt: new Date(),
        },
        $inc: { attempts: 1 },
      },
      { new: true }
    ).lean();
  }

  if (meta.trashed) {
    return IslReferenceSign.findByIdAndUpdate(
      id,
      {
        $set: {
          accessible: false,
          status: 'failed',
          failureReason: 'drive_file_trashed',
          usableForRecognition: false,
          lastProcessedAt: new Date(),
        },
        $inc: { attempts: 1 },
      },
      { new: true }
    ).lean();
  }

  if (!meta.size || meta.size <= 1024) {
    return IslReferenceSign.findByIdAndUpdate(
      id,
      {
        $set: {
          accessible: false,
          fileSizeBytes: meta.size || 0,
          status: 'failed',
          failureReason: 'empty_or_corrupt_file',
          usableForRecognition: false,
          lastProcessedAt: new Date(),
        },
        $inc: { attempts: 1 },
      },
      { new: true }
    ).lean();
  }

  // Honest handling of MPEG-1/2 .mpg containers not natively decoded by Chromium HTML5 <video>
  if (meta.mimeType === 'video/mpeg' || /\.mpg$/i.test(meta.name || doc.originalFileName)) {
    return IslReferenceSign.findByIdAndUpdate(
      id,
      {
        $set: {
          accessible: true,
          fileSizeBytes: meta.size,
          mimeType: meta.mimeType,
          durationMs: meta.durationMs || 0,
          videoWidth: meta.videoWidth || 0,
          videoHeight: meta.videoHeight || 0,
          status: 'failed',
          failureReason: 'unsupported_mpeg_codec',
          usableForRecognition: false,
          lastProcessedAt: new Date(),
        },
        $inc: { attempts: 1 },
      },
      { new: true }
    ).lean();
  }

  // Pre-warm <=24MB MP4 buffer in Node RAM so Chrome <video> never hits network load timeouts
  if (meta.size > 0 && meta.size <= 24 * 1024 * 1024) {
    try {
      await getOrDownloadVideoBuffer(driveFileId, meta.size);
    } catch (dlErr) {
      return IslReferenceSign.findByIdAndUpdate(
        id,
        {
          $set: {
            accessible: true,
            fileSizeBytes: meta.size,
            mimeType: meta.mimeType,
            status: 'failed',
            failureReason: 'drive_download_error',
            usableForRecognition: false,
            lastProcessedAt: new Date(),
          },
          $inc: { attempts: 1 },
        },
        { new: true }
      ).lean();
    }
  }

  // Step 2: Run real MediaPipe 21-point HandLandmarker extraction across video frames
  const result = await chromePool.extractDriveVideoFeatures(driveFileId, { sampleCount: 14 });

  if (!result || !result.ok) {
    const finalStatus = result?.status === 'no_hands' ? 'no_hands' : 'failed';
    return IslReferenceSign.findByIdAndUpdate(
      id,
      {
        $set: {
          accessible: true,
          fileSizeBytes: meta.size,
          mimeType: meta.mimeType,
          durationMs: result?.durationMs || meta.durationMs || 0,
          videoWidth: result?.videoWidth || meta.videoWidth || 0,
          videoHeight: result?.videoHeight || meta.videoHeight || 0,
          framesSampled: result?.framesSampled || 0,
          framesWithHands: result?.framesWithHands || 0,
          status: finalStatus,
          failureReason: result?.failureReason || 'landmark_extraction_failed',
          usableForRecognition: false,
          lastProcessedAt: new Date(),
        },
        $inc: { attempts: 1 },
      },
      { new: true }
    ).lean();
  }

  const verificationStatus =
    Array.isArray(doc.qualityFlags) && doc.qualityFlags.length > 0
      ? 'needs_manual_verification'
      : 'verified_landmarks';

  const updated = await IslReferenceSign.findByIdAndUpdate(
    id,
    {
      $set: {
        accessible: true,
        fileSizeBytes: meta.size,
        mimeType: meta.mimeType,
        durationMs: result.durationMs || meta.durationMs || 0,
        videoWidth: result.videoWidth || meta.videoWidth || 0,
        videoHeight: result.videoHeight || meta.videoHeight || 0,
        framesSampled: result.framesSampled,
        framesWithHands: result.framesWithHands,
        handCoverageRatio: result.handCoverageRatio,
        gestureType: result.gestureType,
        handMode: result.handMode,
        poseMean: result.poseMean,
        featureVector: result.featureVector,
        trajectorySignature: result.trajectorySignature,
        frameSequence: result.frameSequence,
        status: 'processed',
        failureReason: null,
        verificationStatus,
        usableForRecognition: true,
        lastProcessedAt: new Date(),
      },
      $inc: { attempts: 1 },
    },
    { new: true }
  ).lean();

  if (updated) {
    upsertReferenceInIndex(updated);
  }
  return updated;
}

/**
 * Starts resumable background batch ingestion.
 * @param {object} opts { maxVideos?: number, concurrency?: number }
 */
async function startDatasetProcessing({ maxVideos = 0, concurrency = 3, serverPort } = {}) {
  if (!hasDriveCredentials()) {
    throw new Error('Google Drive credentials file missing at backend/credentials/elaris-isl-reader.json');
  }

  await seedReferenceCatalogIfNeeded();

  if (workerState.isRunning) {
    return await refreshJobStats();
  }

  workerState.isRunning = true;
  workerState.pauseRequested = false;
  if (serverPort) workerState.serverPort = Number(serverPort);

  await IslDatasetJob.findOneAndUpdate(
    { jobKey: JOB_KEY },
    {
      $set: {
        status: 'running',
        startedAt: new Date(),
        completedAt: null,
        concurrency,
        lastError: '',
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  const pool = new HeadlessChromePool({
    port: workerState.serverPort,
    concurrency: Math.max(1, Math.min(4, Number(concurrency) || 3)),
    debugPort: 9229,
  });
  workerState.chromePool = pool;

  const targetLimit = Number(maxVideos) > 0 ? Number(maxVideos) : Infinity;

  workerState.loopPromise = (async () => {
    let processedInRun = 0;
    try {
      await ensureReferenceIndexLoaded();
      await pool.ensureStarted();

      while (!workerState.pauseRequested && processedInRun < targetLimit) {
        const remaining = Number.isFinite(targetLimit)
          ? Math.min(12, targetLimit - processedInRun)
          : 12;
        if (remaining <= 0) break;

        // Atomically claim a small priority-ordered batch (everyday + multi-variant clean MP4s first)
        const candidates = await IslReferenceSign.find({ status: 'pending' })
          .sort({ processingPriority: 1, alphabet: 1, wordLower: 1 })
          .limit(remaining)
          .lean();

        if (!candidates || candidates.length === 0) {
          break;
        }

        const ids = candidates.map((c) => c._id);
        await IslReferenceSign.updateMany(
          { _id: { $in: ids }, status: 'pending' },
          { $set: { status: 'processing' } }
        );

        const chunkWorkers = [];
        const batchConcurrency = Math.min(pool.concurrency, candidates.length);
        let cursorIdx = 0;

        for (let w = 0; w < batchConcurrency; w++) {
          chunkWorkers.push(
            (async () => {
              while (!workerState.pauseRequested) {
                const idx = cursorIdx++;
                if (idx >= candidates.length) break;
                const doc = candidates[idx];
                try {
                  const resDoc = await processSingleReferenceRecord(doc, pool);
                  processedInRun++;
                  if (resDoc) {
                    await IslDatasetJob.updateOne(
                      { jobKey: JOB_KEY },
                      {
                        $set: {
                          lastProcessedWord: resDoc.word,
                          lastProcessedFileId: resDoc.driveFileId,
                          updatedAt: new Date(),
                        },
                      }
                    );
                  }
                } catch (recErr) {
                  processedInRun++;
                  await IslReferenceSign.updateOne(
                    { _id: doc._id },
                    {
                      $set: {
                        status: 'failed',
                        failureReason: recErr?.message || 'unexpected_worker_error',
                        lastProcessedAt: new Date(),
                      },
                      $inc: { attempts: 1 },
                    }
                  );
                }
              }
            })()
          );
        }

        await Promise.all(chunkWorkers);

        // If pause requested mid-batch, release any untouched claimed docs cleanly
        if (workerState.pauseRequested) {
          await IslReferenceSign.updateMany(
            { _id: { $in: ids }, status: 'processing' },
            { $set: { status: 'pending' } }
          );
        }

        await refreshJobStats();
      }
    } catch (fatalErr) {
      await IslDatasetJob.updateOne(
        { jobKey: JOB_KEY },
        { $set: { status: 'error', lastError: fatalErr?.message || 'Worker fatal error', updatedAt: new Date() } }
      );
    } finally {
      workerState.isRunning = false;
      const wasPaused = workerState.pauseRequested;
      workerState.pauseRequested = false;
      try {
        await pool.shutdown();
      } catch {
        // ignore
      }
      workerState.chromePool = null;
      const finalJob = await refreshJobStats();
      if (wasPaused && finalJob.pendingCount > 0) {
        await IslDatasetJob.updateOne({ jobKey: JOB_KEY }, { $set: { status: 'paused', updatedAt: new Date() } });
      } else if (finalJob.pendingCount === 0 && finalJob.processingCount === 0) {
        await IslDatasetJob.updateOne(
          { jobKey: JOB_KEY },
          { $set: { status: 'completed', completedAt: new Date(), updatedAt: new Date() } }
        );
      } else if (finalJob.status === 'running') {
        await IslDatasetJob.updateOne({ jobKey: JOB_KEY }, { $set: { status: 'paused', updatedAt: new Date() } });
      }
    }
  })();

  return await refreshJobStats();
}

async function pauseDatasetProcessing() {
  workerState.pauseRequested = true;
  if (workerState.loopPromise) {
    try {
      await Promise.race([
        workerState.loopPromise,
        new Promise((r) => setTimeout(r, 8000)),
      ]);
    } catch {
      // ignore
    }
  }
  await IslDatasetJob.updateOne(
    { jobKey: JOB_KEY },
    { $set: { status: 'paused', updatedAt: new Date() } }
  );
  return await refreshJobStats();
}

async function retryFailedDatasetJobs({ includeNoHands = false } = {}) {
  await ensureConn();
  const statuses = includeNoHands ? ['failed', 'no_hands'] : ['failed'];
  const res = await IslReferenceSign.updateMany(
    {
      status: { $in: statuses },
      failureReason: { $nin: ['invalid_drive_id', 'unsupported_mpeg_codec'] },
    },
    { $set: { status: 'pending', failureReason: null } }
  );
  const job = await refreshJobStats();
  return { retriedCount: res.modifiedCount || 0, job };
}

async function getDatasetProcessingStatus() {
  const job = await seedReferenceCatalogIfNeeded();
  const idx = getIndexSummary();
  return {
    job,
    index: idx,
    workerActive: workerState.isRunning,
  };
}

async function queryProcessedReferences({
  page = 1,
  limit = 24,
  status = 'processed',
  alphabet = 'ALL',
  search = '',
} = {}) {
  await ensureConn();
  const filter = {};
  if (status && status !== 'all') {
    if (status === 'usable') filter.usableForRecognition = true;
    else filter.status = status;
  }
  if (alphabet && alphabet !== 'ALL') filter.alphabet = alphabet;
  if (search && search.trim()) {
    filter.wordLower = { $regex: search.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') };
  }

  const skip = (Math.max(1, page) - 1) * limit;
  const [items, totalMatching] = await Promise.all([
    IslReferenceSign.find(filter)
      .select(
        'driveFileId word wordLower alphabet language originalFileName folderName mimeType accessible fileSizeBytes durationMs gestureType handMode framesSampled framesWithHands handCoverageRatio verificationStatus qualityFlags status failureReason usableForRecognition isDuplicateVariant variantGroupSize lastProcessedAt'
      )
      .sort({ lastProcessedAt: -1, wordLower: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    IslReferenceSign.countDocuments(filter),
  ]);

  return {
    page,
    limit,
    totalMatching,
    totalPages: Math.max(1, Math.ceil(totalMatching / limit)),
    items,
  };
}

async function waitForCurrentRunCompletion() {
  if (workerState.loopPromise) {
    await workerState.loopPromise;
  }
}

module.exports = {
  seedReferenceCatalogIfNeeded,
  refreshJobStats,
  startDatasetProcessing,
  pauseDatasetProcessing,
  retryFailedDatasetJobs,
  getDatasetProcessingStatus,
  queryProcessedReferences,
  waitForCurrentRunCompletion,
};
