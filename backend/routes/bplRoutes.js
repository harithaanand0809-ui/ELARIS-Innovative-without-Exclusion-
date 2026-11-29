const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bplController = require('../controllers/bplController');
const { authenticate } = require('../middleware/auth');

// Multer storage configuration for BPL documents
const uploadsDir = path.resolve(__dirname, '../../uploads/bpl');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${cleanBase}-${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid document format. Only JPG, JPEG, PNG, and PDF files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max per document
  fileFilter,
});

const bplUploadMiddleware = upload.fields([
  { name: 'aadhaarCard', maxCount: 1 },
  { name: 'rationCardFront', maxCount: 1 },
  { name: 'rationCardBack', maxCount: 1 },
  { name: 'rationCard', maxCount: 1 },
  { name: 'incomeCertificate', maxCount: 1 },
  { name: 'supportingDocument', maxCount: 1 },
]);

const singleUploadMiddleware = upload.single('file');

// Soft authentication middleware: if token present, sets req.user; otherwise allows fallback headers
const softAuth = (req, res, next) => {
  authenticate(req, res, () => {
    next();
  });
};

// Student Endpoints
router.get('/my-application', softAuth, bplController.getMyApplication);
router.get('/status', softAuth, bplController.getBplStatus);
router.get('/benefits', bplController.getBenefits);
router.post('/upload-single', softAuth, singleUploadMiddleware, bplController.uploadSingleDoc);
router.post('/save-step', softAuth, bplController.saveStep);
router.post('/save-draft', softAuth, bplUploadMiddleware, bplController.saveDraftApplication);
router.post('/applications', softAuth, bplUploadMiddleware, bplController.submitApplication);
router.post('/reset', softAuth, bplController.resetApplication);
router.delete('/my-application', softAuth, bplController.resetApplication);

// Backward Compatibility Aliases
router.post('/upload', softAuth, bplUploadMiddleware, bplController.uploadBplDocs);
router.post('/verify', softAuth, bplController.verifyBplEligibility);

module.exports = router;
