const express = require('express');
const router = express.Router();
const controller = require('../controllers/teacherAssessmentController');

// Teacher Test Operations
router.get('/', controller.getTeacherAssessments);
router.post('/', controller.createAssessment);
router.get('/:testId', controller.getAssessmentById);
router.put('/:testId', controller.updateAssessment);
router.patch('/:testId/status', controller.toggleStatus);
router.get('/:testId/submissions', controller.getAssessmentSubmissions);
router.patch('/:testId/evaluate', controller.evaluateSubmission);

module.exports = router;
