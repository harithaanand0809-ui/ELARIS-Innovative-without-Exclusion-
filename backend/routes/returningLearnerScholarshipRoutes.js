const express = require('express');
const router = express.Router();
const controller = require('../controllers/returningLearnerScholarshipController');

// Catalogue routes
router.get('/', controller.getScholarships);

// Tracker routes
router.get('/tracker', controller.getTracker);
router.post('/tracker', controller.addToTracker);
router.put('/tracker/:trackerId', controller.updateTrackerStatus);
router.delete('/tracker/:trackerId', controller.removeFromTracker);

// Saved scholarships routes
router.get('/saved', controller.getSavedScholarships);
router.post('/saved', controller.saveScholarship);
router.delete('/saved/:scholarshipId', controller.unsaveScholarship);

// Single scholarship & eligibility evaluation
router.post('/:id/eligibility', controller.checkEligibility);
router.get('/:id', controller.getScholarshipById);

module.exports = router;
