const express = require('express');
const path = require('path');
const router = express.Router();
const islAssistController = require('../controllers/islAssistController');
const { authenticate, authenticateStrict } = require('../middleware/auth');

// Internal loopback worker assets (Chrome CDP MediaPipe extraction only)
router.get('/internal/extractor-worker', islAssistController.serveExtractorWorkerHtml);
router.get('/internal/mediapipe-bundle.mjs', islAssistController.serveInternalMediapipeBundle);
router.get('/internal/hand_landmarker.task', islAssistController.serveInternalHandTask);
router.use(
  '/internal/mediapipe-wasm',
  express.static(path.resolve(__dirname, '../../frontend/public/mediapipe/wasm'))
);

// Health & local/allowlisted video streaming (native <video> tags don't carry Bearer tokens)
router.get('/health', islAssistController.getIslAssistHealth);
router.get('/videos/:filename', islAssistController.streamIslVideo);
router.get('/dictionary/stream/:driveFileId', islAssistController.streamDictionaryDriveVideo);

// Resumable Dataset Processing & Searchable Reference Matching Engine
router.get('/dataset/status', authenticate, islAssistController.getDatasetProcessingStatusApi);
router.post('/dataset/start', authenticateStrict, islAssistController.startDatasetProcessingApi);
router.post('/dataset/pause', authenticateStrict, islAssistController.pauseDatasetProcessingApi);
router.post('/dataset/retry-failed', authenticateStrict, islAssistController.retryFailedDatasetJobsApi);
router.get('/dataset/references', authenticate, islAssistController.getProcessedReferencesApi);

router.get('/reference/summary', authenticate, islAssistController.getReferenceSummaryApi);
router.post('/reference/match', authenticate, islAssistController.matchLiveGestureApi);
router.post('/reference/evaluate', authenticateStrict, islAssistController.evaluateReferenceMatcherApi);

// Read-only dictionary endpoints (authenticated ELARIS learners/teachers/admins)
router.get('/signs', authenticate, islAssistController.getIslSigns);
router.get('/dictionary', authenticate, islAssistController.getDictionaryEntries);
router.get('/dictionary/stats', authenticate, islAssistController.getDictionaryStats);
router.get('/dictionary/word/:word', authenticate, islAssistController.getDictionaryWord);

// Dynamic sign labels & training dataset status (strict JWT required for modifications)
router.get('/labels', authenticate, islAssistController.getRecognitionLabels);
router.post('/labels', authenticateStrict, islAssistController.addRecognitionLabel);
router.delete('/labels/:label', authenticateStrict, islAssistController.deleteRecognitionLabel);

// Training dataset, sample curation, GRU+MLP training & validation/test evaluation
router.get('/training/state', authenticate, islAssistController.getTrainingState);
router.get('/training/dataset-status', authenticate, islAssistController.getDatasetStatus);
router.post('/training/prepare-dataset', authenticateStrict, islAssistController.prepareDataset);
router.post('/training/samples', authenticateStrict, islAssistController.saveTrainingSamples);
router.delete('/training/samples/:id', authenticateStrict, islAssistController.deleteTrainingSample);
router.post('/training/train', authenticateStrict, islAssistController.trainClassifierBackend);
router.post('/training/model', authenticateStrict, islAssistController.saveTrainedModel);
router.get('/training/model-status', authenticate, islAssistController.getModelStatus);
router.get('/training/evaluation', authenticate, islAssistController.getEvaluationReport);
router.post('/training/evaluate', authenticateStrict, islAssistController.evaluateCurrentModel);

// Recognition & sentence history
router.get('/recognition/history', authenticateStrict, islAssistController.getRecognitionHistory);
router.post('/recognition/history', authenticateStrict, islAssistController.recordRecognitionEvent);

module.exports = router;
