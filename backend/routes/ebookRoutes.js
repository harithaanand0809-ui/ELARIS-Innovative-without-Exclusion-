const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const ebookController = require('../controllers/ebookController');
const { requireAdmin } = require('../middleware/adminAuth');

// Configure Multer for PDF and Cover file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let dest = path.resolve(__dirname, '../../uploads/ebooks/pdfs');
    if (file.mimetype.startsWith('image/')) {
      dest = path.resolve(__dirname, '../../uploads/ebooks/covers');
    }
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${safeBase}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 60 * 1024 * 1024 }, // 60MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.json', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF documents and image covers are permitted.'));
    }
  },
});

// ─────────────────────────────────────────────────────────────
// 1. TEACHER E-BOOK WORKFLOW & ASSIGNMENT APIS
// ─────────────────────────────────────────────────────────────
router.get(['/teacher/my-assignment', '/my-assignment', '/assignment'], ebookController.getTeacherAssignment);
router.get(['/teacher/books', '/books', '/teacher-books'], ebookController.getTeacherBooks);
router.post(
  ['/teacher/upload', '/upload', '/teacher/books', '/books'],
  upload.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  ebookController.teacherUploadBook
);
router.delete(['/teacher/books/:bookId', '/books/:bookId', '/teacher/:bookId'], ebookController.teacherDeleteBook);

// ─────────────────────────────────────────────────────────────
// 2. ADMIN E-BOOK APIS & TEACHER SUBMISSIONS REVIEW
// ─────────────────────────────────────────────────────────────
router.get(['/admin/submissions', '/submissions'], requireAdmin('admin'), ebookController.adminGetSubmissions);
router.patch(['/admin/review/:bookId', '/review/:bookId'], requireAdmin('admin'), ebookController.adminReviewBook);
router.get('/admin/all', requireAdmin('admin'), ebookController.adminGetBooks);
router.get('/admin/analytics', requireAdmin('admin'), ebookController.adminGetAnalytics);
router.get(['/admin/sync-stats', '/sync-stats', '/portal-sync/stats'], ebookController.getPortalSyncStats);
router.post(['/admin/sync-portals', '/sync-portals', '/portal-sync/trigger'], ebookController.triggerPortalSync);
router.post(
  '/admin/upload',
  requireAdmin('admin'),
  upload.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  ebookController.adminCreateBook
);
router.post(
  '/admin/bulk',
  requireAdmin('admin'),
  upload.array('pdfs', 20),
  ebookController.adminBulkImport
);
router.put(
  '/admin/:bookId',
  requireAdmin('admin'),
  upload.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  ebookController.adminUpdateBook
);
router.delete('/admin/:bookId', requireAdmin('admin'), ebookController.adminDeleteBook);

// ─────────────────────────────────────────────────────────────
// 3. STUDENT E-LIBRARY APIS
// ─────────────────────────────────────────────────────────────
router.get('/', ebookController.getMyLibrary);
router.get('/my-library', ebookController.getMyLibrary);
router.get('/continue-reading', ebookController.getContinueReading);
router.get('/bookmarks', ebookController.getBookmarks);

// Legacy compatibility routes
router.get('/progress', ebookController.getMyLibrary);
router.post('/progress', ebookController.updateProgress);

// ─────────────────────────────────────────────────────────────
// 4. SINGLE BOOK DETAILS, PROGRESS, NOTES & BOOKMARKS
// ─────────────────────────────────────────────────────────────
router.get('/:bookId', ebookController.getBookDetails);
router.get('/:bookId/progress', ebookController.getBookProgress);
router.put('/:bookId/progress', ebookController.updateProgress);

// Bookmarks & Notes & Bookshelf
router.post('/:bookId/bookshelf', ebookController.toggleBookshelf);
router.delete('/:bookId/bookshelf', ebookController.removeFromBookshelf);
router.post('/:bookId/bookmark', ebookController.addBookmark);
router.delete('/:bookId/bookmark', ebookController.removeBookmark);
router.get('/:bookId/notes', ebookController.getNotes);
router.post('/:bookId/notes', ebookController.addNote);
router.delete('/:bookId/notes/:noteId', ebookController.deleteNote);

// Gemini AI Tutor Assistant
router.post('/:bookId/ai-assist', ebookController.ebookAiAssist);

module.exports = router;
