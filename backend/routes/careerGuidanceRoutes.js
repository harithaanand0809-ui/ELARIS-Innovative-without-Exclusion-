const express = require('express');
const router = express.Router();
const careerController = require('../controllers/careerGuidanceController');

// ─────────────────────────────────────────────────────────────
// STUDENT CAREER EXPLORATION & GUIDANCE ENDPOINTS
// ─────────────────────────────────────────────────────────────

// Discovery & Exploration
router.get('/careers', careerController.getCareers);
router.get('/careers/:id', careerController.getCareerById);
router.get('/categories', careerController.getCategories);
router.get('/recommended', careerController.getRecommendedCareers);
router.get('/roadmaps/:careerId', careerController.getRoadmap);
router.get('/government-exams', careerController.getGovernmentExams);

// Student Personal Career Plan & Tracking
router.get('/plan', careerController.getStudentCareerPlan);
router.put('/plan', careerController.updateStudentCareerPlan);
router.post('/roadmaps/steps/toggle', careerController.toggleRoadmapStep);
router.post('/careers/:id/bookmark', careerController.toggleCareerBookmark);

// AI Career Advisor
router.post('/ask-ai', careerController.askCareerAi);

// ─────────────────────────────────────────────────────────────
// ADMIN CAREER MANAGEMENT ENDPOINTS
// ─────────────────────────────────────────────────────────────
router.get('/admin/analytics', careerController.adminGetAnalytics);
router.get('/admin/careers', careerController.adminGetCareers);
router.post('/admin/careers', careerController.adminCreateCareer);
router.put('/admin/careers/:id', careerController.adminUpdateCareer);
router.patch('/admin/careers/:id/status', careerController.adminUpdateStatus);
router.post('/admin/careers/bulk-import', careerController.adminBulkImport);

module.exports = router;
