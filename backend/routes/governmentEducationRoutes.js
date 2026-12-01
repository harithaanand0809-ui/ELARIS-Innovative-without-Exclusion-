const express = require('express');
const router = express.Router();
const controller = require('../controllers/governmentEducationController');

// Scheme Catalogue Routes
router.get('/', controller.getSchemes);
router.get('/tracker', controller.getTracker);
router.post('/tracker', controller.addToTracker);
router.put('/tracker/:id', controller.updateTrackerStatus);
router.delete('/tracker/:id', controller.removeFromTracker);

router.get('/saved', controller.getSavedSchemes);
router.post('/saved', controller.saveScheme);
router.delete('/saved/:schemeId', controller.unsaveScheme);

router.get('/:id', controller.getSchemeById);

module.exports = router;
