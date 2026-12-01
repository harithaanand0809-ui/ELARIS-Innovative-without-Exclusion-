const express = require('express');
const router = express.Router();
const educationEligibilityController = require('../controllers/educationEligibilityController');

// 1. Programmes catalog with verified requirements
router.get('/programmes', educationEligibilityController.getVerifiedProgrammes);

// 2. Authenticated learner's pre-filled academic profile
router.get('/profile', educationEligibilityController.getLearnerAcademicProfile);
router.put('/profile', educationEligibilityController.updateLearnerAcademicProfile);

// 3. Run eligibility assessment engine
router.post('/assess', educationEligibilityController.assessEligibility);

// 4. Past assessment reports history
router.get('/history', educationEligibilityController.getAssessmentHistory);

// 5. Individual assessment report
router.get('/report/:id', educationEligibilityController.getAssessmentById);
router.delete('/report/:id', educationEligibilityController.deleteAssessment);

module.exports = router;
