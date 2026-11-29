const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const controller = require('../controllers/homeworkController');

// Ensure upload directories exist
const rootUploadDir = path.resolve(__dirname, '../../uploads/homework');
const backendUploadDir = path.resolve(__dirname, '../uploads/homework');
if (!fs.existsSync(rootUploadDir)) fs.mkdirSync(rootUploadDir, { recursive: true });
if (!fs.existsSync(backendUploadDir)) fs.mkdirSync(backendUploadDir, { recursive: true });

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, backendUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${baseName}-${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${ext}. Please upload PDF, DOC, DOCX, PPT, PPTX, JPG, PNG or WEBP files.`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
});

// Homework Index Route (Teacher vs Student based on path)
router.get('/', (req, res, next) => {
  if (req.baseUrl && req.baseUrl.includes('student')) {
    return controller.getStudentHomework(req, res, next);
  }
  return controller.getTeacherHomework(req, res, next);
});

// Teacher Homework Endpoints
router.get('/classrooms', controller.getTeacherClassrooms);
router.post('/', upload.array('attachments', 5), controller.createHomework);
router.put('/:id', controller.updateHomework);
router.delete('/:id', controller.deleteHomework);

// Teacher Submissions & Review Endpoints
router.get('/submissions', controller.getTeacherSubmissions);
router.post('/submissions/review', controller.reviewSubmission);
router.post('/submissions/:subId/review', controller.reviewSubmission);

// Student Homework Endpoints
router.get('/student/assigned', controller.getStudentHomework);
router.get('/student', controller.getStudentHomework);
router.post('/student/:id/submit', upload.single('file'), controller.studentSubmitHomework);
router.post('/:id/submit', upload.single('file'), controller.studentSubmitHomework);

module.exports = router;
