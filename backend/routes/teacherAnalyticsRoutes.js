const express = require('express');
const router = express.Router();
const controller = require('../controllers/teacherAnalyticsController');

// Teacher Test Analytics & Performance Graphs
router.get('/overview', controller.getAnalyticsOverview);

// Explicit Refresh Endpoint (Recalculates authoritative metrics from MongoDB)
router.post('/refresh', controller.refreshAnalytics);
router.get('/refresh', controller.refreshAnalytics);

// Individual Student Progress Summary & Records
router.get('/students-progress', controller.getStudentsProgress);

// Individual Student Academic Details & History
router.get('/student/:studentId/progress', controller.getIndividualStudentProgress);

// Classroom-Specific Performance Breakdown
router.get('/classroom/:classroomId', controller.getClassroomAnalytics);

// Helper for testing live assessment submissions
router.post('/seed-demo-submission', controller.seedDemoSubmission);
router.delete('/submission/:submissionId', controller.deleteDemoSubmission);

module.exports = router;
