const express = require('express');
const router = express.Router();
const financialAssistanceController = require('../controllers/financialAssistanceController');

// Catalogue routes
router.get('/', financialAssistanceController.getOpportunities);

// Tracker routes
router.get('/tracker', financialAssistanceController.getTracker);
router.post('/tracker', financialAssistanceController.addToTracker);
router.put('/tracker/:trackerId', financialAssistanceController.updateTrackerStatus);
router.delete('/tracker/:trackerId', financialAssistanceController.removeFromTracker);

// Saved opportunities routes
router.get('/saved', financialAssistanceController.getSavedOpportunities);
router.post('/saved', financialAssistanceController.saveOpportunity);
router.delete('/saved/:assistanceId', financialAssistanceController.unsaveOpportunity);

// Single opportunity by ID
router.get('/:id', financialAssistanceController.getOpportunityById);

module.exports = router;
