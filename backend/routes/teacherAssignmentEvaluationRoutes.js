const express = require('express');
const router = express.Router();
const controller = require('../controllers/teacherAssignmentEvaluationController');

router.get('/submissions', controller.getAssignmentSubmissions);
router.post('/evaluate', controller.evaluateSubmission);

module.exports = router;
