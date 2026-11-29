const express = require('express');
const router = express.Router();
const transportController = require('../controllers/transportController');

// Scheme discovery & categories
router.get('/categories', transportController.getCategories);
router.get('/schemes/categories', transportController.getCategories);
router.get('/recommended', transportController.getRecommendedSchemes);
router.get('/schemes/recommended', transportController.getRecommendedSchemes);
router.get('/schemes/:schemeId', transportController.getSchemeById);
router.post('/schemes/:schemeId/bookmark', transportController.toggleBookmark);
router.get('/schemes', transportController.getSchemes);

// Direct travel pass application endpoints on /api/transport
router.post('/applications', transportController.submitApplication);
router.get('/applications', transportController.getStudentApplications);
router.get('/applications/:applicationId', transportController.getStudentApplicationById);

module.exports = router;
