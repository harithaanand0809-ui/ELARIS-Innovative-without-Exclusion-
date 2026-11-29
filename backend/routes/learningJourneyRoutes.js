const express = require('express');
const router = express.Router();
const learningJourneyController = require('../controllers/learningJourneyController');

// 1. Get complete student learning journey, baseline, and performance metrics
router.get('/', learningJourneyController.getLearningJourney);
router.get('', learningJourneyController.getLearningJourney);
router.get('/metrics', learningJourneyController.getLearningJourney);

// 2. Submit test attempt and record chronological progress
router.post('/submit-test', learningJourneyController.submitTest);

// 3. Complete lesson and log timeline event
router.post('/complete-lesson', learningJourneyController.completeLesson);

// 4. Get diagnostic assessment for Day-1 baseline
router.get('/diagnostic', learningJourneyController.getDiagnosticAssessment);

// 5. Get available curriculum assessments
router.get('/assessments', learningJourneyController.getCurriculumAssessments);

module.exports = router;
