const fs = require('fs');
const path = require('path');
const IslDictionaryEntry = require('../models/IslDictionaryEntry');
const islAssistConn = require('../config/islAssistDb');

const DISCOVERED_JSON_PATH = path.resolve(__dirname, '../data/isl-discovered-videos.json');
const PREP_REPORT_PATH = path.resolve(__dirname, '../data/isl-dataset-preparation-report.json');
const TRAINING_SAMPLES_PATH = path.resolve(__dirname, '../uploads/isl-training/samples.json');

const deriveLanguage = (word, folderName) => {
  if (/[\u0900-\u097F]/.test(word) || /hindi/i.test(folderName)) {
    return 'Hindi';
  }
  return 'English';
};

const deriveAlphabet = (word, language) => {
  if (language === 'Hindi') return 'Hindi';
  const trimmed = String(word || '').trim();
  const first = trimmed.charAt(0).toUpperCase();
  if (/^[A-Z]$/.test(first)) return first;
  if (/^[0-9]$/.test(first)) return '0-9';
  return 'Other';
};

const collectQualityFlags = (video) => {
  const flags = [];
  const word = String(video.word || '').trim();
  const orig = String(video.originalFileName || '').trim();

  if (video.mimeType === 'video/mpeg' || /\.mpg$/i.test(orig)) {
    flags.push('mpeg_transcode_only');
  }
  if (!/\.[^.]+$/.test(orig)) {
    flags.push('missing_file_extension');
  }
  if (/\(\d+\)|copy of| - copy/i.test(word)) {
    flags.push('numbered_copy_filename');
  }
  if (/[`°@]/.test(word)) {
    flags.push('special_symbol_in_name');
  }
  if (video.folderName !== String(video.folderName || '').trim()) {
    flags.push('trailing_folder_whitespace');
  }
  return flags;
};

/**
 * Reads `isl-discovered-videos.json`, groups records by lowercase word while
 * preserving every alternate/duplicate variant, evaluates data quality, and
 * optionally syncs into MongoDB `isl_assist.isl_dictionary_entries`.
 */
async function runIslDatasetPreparation({ importToMongo = true } = {}) {
  if (!fs.existsSync(DISCOVERED_JSON_PATH)) {
    throw new Error(`Discovered dataset file not found: ${DISCOVERED_JSON_PATH}`);
  }

  const rawReport = JSON.parse(fs.readFileSync(DISCOVERED_JSON_PATH, 'utf8'));
  const rawVideos = Array.isArray(rawReport.videos) ? rawReport.videos : [];

  const groups = new Map();
  let mpegCount = 0;
  let missingExtCount = 0;
  let copySuffixCount = 0;

  for (const raw of rawVideos) {
    const word = String(raw.word || '').replace(/\s+/g, ' ').trim();
    const wordLower = word.toLowerCase();
    const folderName = String(raw.folderName || '').trim();
    const language = deriveLanguage(word, folderName);
    const alphabet = deriveAlphabet(word, language);
    const flags = collectQualityFlags(raw);

    if (flags.includes('mpeg_transcode_only')) mpegCount++;
    if (flags.includes('missing_file_extension')) missingExtCount++;
    if (flags.includes('numbered_copy_filename')) copySuffixCount++;

    const variant = {
      driveFileId: raw.driveFileId,
      originalFileName: raw.originalFileName,
      folderName,
      folderId: raw.folderId || '',
      mimeType: raw.mimeType || 'video/mp4',
      videoUrl: raw.videoUrl || `https://drive.google.com/file/d/${raw.driveFileId}/view`,
      previewUrl: raw.previewUrl || `https://drive.google.com/file/d/${raw.driveFileId}/preview`,
      modifiedTime: raw.modifiedTime || null,
      needsManualVerification: flags.length > 0,
      qualityFlags: flags,
    };

    if (!groups.has(wordLower)) {
      groups.set(wordLower, {
        word,
        wordLower,
        alphabet,
        language,
        variants: [variant],
      });
    } else {
      const grp = groups.get(wordLower);
      const alreadyHasId = grp.variants.some((v) => v.driveFileId === variant.driveFileId);
      if (!alreadyHasId) {
        grp.variants.push(variant);
      }
    }
  }

  // Choose preferred primary video per word group (prefer mp4 over mpg, A-Z folder over nested dup)
  const docs = [];
  let multiVariantWordGroups = 0;
  let totalAlternateVariants = 0;
  const alphabetCounts = {};
  const languageCounts = { English: 0, Hindi: 0 };
  const sampleManualVerificationWords = [];

  for (const grp of groups.values()) {
    const sortedVariants = [...grp.variants].sort((a, b) => {
      const aIsMp4 = a.mimeType === 'video/mp4' ? 0 : 1;
      const bIsMp4 = b.mimeType === 'video/mp4' ? 0 : 1;
      if (aIsMp4 !== bIsMp4) return aIsMp4 - bIsMp4;
      const aIsAz = /^[A-Z]$/.test(a.folderName) ? 0 : 1;
      const bIsAz = /^[A-Z]$/.test(b.folderName) ? 0 : 1;
      return aIsAz - bIsAz;
    });

    const primary = sortedVariants[0];
    const isDupGroup = sortedVariants.length > 1;
    if (isDupGroup) {
      multiVariantWordGroups++;
      totalAlternateVariants += sortedVariants.length - 1;
    }

    const combinedFlags = Array.from(
      new Set([
        ...sortedVariants.flatMap((v) => v.qualityFlags),
        ...(isDupGroup ? ['multiple_variant_videos'] : []),
      ])
    );

    const needsManualVerification = combinedFlags.some((f) =>
      ['mpeg_transcode_only', 'missing_file_extension', 'numbered_copy_filename', 'special_symbol_in_name'].includes(f)
    );
    if (needsManualVerification && sampleManualVerificationWords.length < 25) {
      sampleManualVerificationWords.push({
        word: grp.word,
        driveFileId: primary.driveFileId,
        flags: combinedFlags,
      });
    }

    alphabetCounts[grp.alphabet] = (alphabetCounts[grp.alphabet] || 0) + 1;
    languageCounts[grp.language] = (languageCounts[grp.language] || 0) + 1;

    docs.push({
      word: grp.word,
      wordLower: grp.wordLower,
      alphabet: grp.alphabet,
      language: grp.language,
      originalFileName: primary.originalFileName,
      folderName: primary.folderName,
      folderId: primary.folderId,
      driveFileId: primary.driveFileId,
      mimeType: primary.mimeType,
      videoUrl: primary.videoUrl,
      previewUrl: primary.previewUrl,
      modifiedTime: primary.modifiedTime,
      source: 'Google Drive',
      verificationStatus: 'pending',
      isDuplicateVariant: isDupGroup,
      variantCount: sortedVariants.length,
      needsManualVerification,
      qualityFlags: combinedFlags,
      variants: sortedVariants,
    });
  }

  let mongoResult = { imported: false, totalInCollection: 0 };
  if (importToMongo) {
    if (islAssistConn.readyState !== 1) {
      await islAssistConn.asPromise();
    }
    await IslDictionaryEntry.syncIndexes();

    const BATCH_SIZE = 500;
    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
      const batch = docs.slice(i, i + BATCH_SIZE);
      const ops = batch.map((doc) => ({
        updateOne: {
          filter: { wordLower: doc.wordLower },
          update: { $set: doc },
          upsert: true,
        },
      }));
      await IslDictionaryEntry.bulkWrite(ops, { ordered: false });
    }
    const count = await IslDictionaryEntry.countDocuments({});
    mongoResult = { imported: true, totalInCollection: count };
  }

  // Summarize existing extracted landmark sequences & training samples
  let trainingSamples = [];
  try {
    if (fs.existsSync(TRAINING_SAMPLES_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(TRAINING_SAMPLES_PATH, 'utf8'));
      if (Array.isArray(parsed)) trainingSamples = parsed;
    }
  } catch {
    trainingSamples = [];
  }

  const samplesByLabel = {};
  const failedTrackingSamples = [];
  let staticSampleCount = 0;
  let dynamicSampleCount = 0;

  for (const s of trainingSamples) {
    if (!s || !s.label) continue;
    if (!samplesByLabel[s.label]) {
      samplesByLabel[s.label] = {
        total: 0,
        webcam: 0,
        referenceVideo: 0,
        staticCount: 0,
        dynamicCount: 0,
        failedTracking: 0,
      };
    }
    const bucket = samplesByLabel[s.label];
    bucket.total++;
    if (s.source === 'reference_video') bucket.referenceVideo++;
    else bucket.webcam++;

    const detected = Number(s.handDetectedFrames ?? s.frameCount ?? 0);
    if (detected < 3) {
      bucket.failedTracking++;
      failedTrackingSamples.push({ id: s.id, label: s.label, source: s.source, handDetectedFrames: detected });
    }

    if (s.gestureType === 'static') {
      bucket.staticCount++;
      staticSampleCount++;
    } else {
      bucket.dynamicCount++;
      dynamicSampleCount++;
    }
  }

  const prepReport = {
    generatedAt: new Date().toISOString(),
    sourceDataset: {
      path: 'backend/data/isl-discovered-videos.json',
      rawVideoRecords: rawVideos.length,
      groupedUniqueWords: docs.length,
      multiVariantWordGroups,
      alternateVariantRecordsPreserved: totalAlternateVariants,
      scanErrors: Array.isArray(rawReport.errors) ? rawReport.errors.length : 0,
    },
    dictionaryQuality: {
      languageCounts,
      alphabetCounts,
      mpegTranscodeOnlyCount: mpegCount,
      missingExtensionCount: missingExtCount,
      numberedCopyCount: copySuffixCount,
      sampleManualVerificationWords,
      unverifiedLabelCaveat:
        'Google Drive filenames represent dictionary reference labels and are NOT automatically verified webcam training classes. Use Reference Video Inspection + real Webcam Sample Collection before adding a word to the active recognition classifier.',
    },
    landmarkPipelineStatus: {
      totalSavedSequences: trainingSamples.length,
      staticSamples: staticSampleCount,
      dynamicSamples: dynamicSampleCount,
      failedHandTrackingCount: failedTrackingSamples.length,
      failedTrackingSamples,
      perLabelSummary: samplesByLabel,
    },
    mongoImportStatus: mongoResult,
  };

  fs.writeFileSync(PREP_REPORT_PATH, JSON.stringify(prepReport, null, 2), 'utf8');
  return prepReport;
}

function readPreparationReportSafe() {
  try {
    if (!fs.existsSync(PREP_REPORT_PATH)) return null;
    return JSON.parse(fs.readFileSync(PREP_REPORT_PATH, 'utf8'));
  } catch {
    return null;
  }
}

module.exports = {
  runIslDatasetPreparation,
  readPreparationReportSafe,
  PREP_REPORT_PATH,
};
