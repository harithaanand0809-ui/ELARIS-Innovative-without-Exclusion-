const express = require('express');
const router = express.Router();
const opportunityController = require('../controllers/opportunityController');

// ─────────────────────────────────────────────────────────────
// STUDENT OPPORTUNITY EXPLORATION & MANAGEMENT ENDPOINTS
// ─────────────────────────────────────────────────────────────

// Discovery & Exploration
router.get('/opportunities', opportunityController.getOpportunities);
router.get('/opportunities/:id', opportunityController.getOpportunityById);
router.get('/categories', opportunityController.getCategoriesAndLocations);
router.get('/facets', opportunityController.getCategoriesAndLocations);
router.get('/recommended', opportunityController.getRecommendedOpportunities);
router.get('/companies', opportunityController.getCompanyDirectory);

// Save / Bookmark
router.post('/save/:id', opportunityController.toggleSaveOpportunity);
router.post('/opportunities/:id/save', opportunityController.toggleSaveOpportunity);

// Student Application Tracker
router.post('/track', opportunityController.submitApplicationTracker);
router.post('/opportunities/track', opportunityController.submitApplicationTracker);
router.post('/applications', opportunityController.submitApplicationTracker);
router.get('/applications', opportunityController.getStudentApplications);
router.get('/opportunity-applications', opportunityController.getStudentApplications);
router.put('/applications/:id', opportunityController.updateStudentApplication);
router.put('/opportunity-applications/:id', opportunityController.updateStudentApplication);
router.delete('/applications/:id', opportunityController.deleteStudentApplication);
router.delete('/opportunity-applications/:id', opportunityController.deleteStudentApplication);

// Student Resume & Documents
router.get('/resumes', opportunityController.getStudentResumes);
router.post('/resumes', opportunityController.uploadStudentResume);
router.delete('/resumes/:id', opportunityController.deleteStudentResume);

// ─────────────────────────────────────────────────────────────
// ADMIN OPPORTUNITY MANAGEMENT ENDPOINTS
// ─────────────────────────────────────────────────────────────
router.get('/admin/analytics', opportunityController.adminGetAnalytics);
router.get('/admin/opportunities', opportunityController.adminGetOpportunities);
router.post('/admin/opportunities', opportunityController.adminCreateOpportunity);
router.put('/admin/opportunities/:id', opportunityController.adminUpdateOpportunity);
router.patch('/admin/opportunities/:id/status', opportunityController.adminUpdateStatus);
router.post('/admin/opportunities/bulk-import', opportunityController.adminBulkImport);
router.get('/admin/applications', opportunityController.adminGetApplications);

module.exports = router;
