const express = require('express');
const router = express.Router();
const doubtController = require('../controllers/doubtClearingController');
const { authenticate } = require('../middleware/auth');

// Public or authenticated teacher list for dropdown
router.get('/teachers', doubtController.getTeachers);

// Returning Learner Endpoints
router.post('/create', authenticate, doubtController.createDoubt);
router.get('/student', authenticate, doubtController.getStudentDoubts);

// Teacher Endpoints
router.get('/teacher', authenticate, doubtController.getTeacherDoubts);

// Shared Conversation Operations
router.get('/:id', authenticate, doubtController.getDoubtById);
router.post('/:id/reply', authenticate, doubtController.sendReply);
router.post('/:id/resolve', authenticate, doubtController.resolveDoubt);

module.exports = router;
