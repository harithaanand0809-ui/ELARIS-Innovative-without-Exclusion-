const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const teacherRegController = require('../controllers/teacherRegistrationController');
const { authenticate, authorize } = require('../middleware/auth');

// Multer storage for teacher qualification and academic certificates
const uploadDir = path.resolve(__dirname, '../../uploads/teachers');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `tch_${cleanBase}_${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file format. Accepted formats: PDF, JPG, JPEG, PNG. Maximum file size: 5 MB.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB per file
  fileFilter,
});

// ─────────────────────────────────────────────────────────────
// APPLICANT & TEACHER ROUTES
// ─────────────────────────────────────────────────────────────

// Category Dynamic Document Schema
router.get('/requirements', teacherRegController.getCategoryRequirements);

// Get registration for logged-in or current applicant
router.get('/my-registration', teacherRegController.getMyRegistration);

// Save step progress (Step 1, Step 2, Step 3)
router.post('/save-step', teacherRegController.saveStep);

// Submit application for admin review
router.post('/submit', teacherRegController.submitRegistration);

// Upload a single certificate/document file
router.post('/upload-doc', upload.single('document'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No document file uploaded or invalid file format.' });
  }

  const fileUrl = `/uploads/teachers/${req.file.filename}`;
  res.json({
    success: true,
    fileUrl,
    originalFileName: req.file.originalname,
    fileSize: req.file.size,
    mimeType: req.file.mimetype,
  });
});

// ─────────────────────────────────────────────────────────────
// ADMIN OVERSIGHT & VERIFICATION ROUTES
// ─────────────────────────────────────────────────────────────

// Get all registrations with filtering
router.get('/admin/list', teacherRegController.getRegistrations);

// Get single registration details
router.get('/admin/:id', teacherRegController.getRegistrationById);

// Approve or reject individual document
router.patch('/admin/:id/doc/:docKey', teacherRegController.adminUpdateDocStatus);

// Request additional documents
router.post('/admin/:id/request-docs', teacherRegController.adminRequestAdditionalDocs);

// Approve or reject application (with status, permissions, reason)
router.patch('/admin/:id/decision', teacherRegController.adminSetStatus);

module.exports = router;
