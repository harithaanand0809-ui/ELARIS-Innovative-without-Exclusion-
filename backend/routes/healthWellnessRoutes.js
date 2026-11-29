const express = require('express');
const router = express.Router();
const healthWellnessController = require('../controllers/healthWellnessController');

// Scheme discovery & categories
router.get('/categories', healthWellnessController.getCategories);
router.get('/schemes/categories', healthWellnessController.getCategories);
router.get('/recommended', healthWellnessController.getRecommendedSchemes);
router.get('/schemes/recommended', healthWellnessController.getRecommendedSchemes);
router.get('/schemes/:schemeId', healthWellnessController.getSchemeById);
router.post('/schemes/:schemeId/bookmark', healthWellnessController.toggleBookmark);
router.get('/schemes', healthWellnessController.getSchemes);

// Direct welfare request endpoints on /api/health-wellness
router.post('/welfare-requests', healthWellnessController.submitWelfareRequest);
router.get('/welfare-requests', healthWellnessController.getStudentWelfareRequests);
router.get('/welfare-requests/:requestId', healthWellnessController.getStudentWelfareRequestById);

module.exports = router;
