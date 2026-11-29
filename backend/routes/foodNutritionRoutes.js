const express = require('express');
const router = express.Router();
const foodNutritionController = require('../controllers/foodNutritionController');

// Scheme discovery & categories
router.get('/categories', foodNutritionController.getCategories);
router.get('/schemes/categories', foodNutritionController.getCategories);
router.get('/recommended', foodNutritionController.getRecommendedSchemes);
router.get('/schemes/recommended', foodNutritionController.getRecommendedSchemes);
router.get('/schemes/:schemeId', foodNutritionController.getSchemeById);
router.post('/schemes/:schemeId/bookmark', foodNutritionController.toggleBookmark);
router.get('/schemes', foodNutritionController.getSchemes);

// Direct support request endpoints on /api/food-support
router.post('/requests', foodNutritionController.submitSupportRequest);
router.get('/requests', foodNutritionController.getStudentSupportRequests);
router.get('/requests/:requestId', foodNutritionController.getStudentSupportRequestById);

module.exports = router;
