const express = require('express');
const router = express.Router();
const controller = require('../controllers/teacherAttendanceController');

// Classrooms & Session Rosters
router.get('/classes', controller.getTeacherClassrooms);
router.get('/roster', controller.getSessionRoster);

// Attendance Submissions & Corrections
router.post('/submit', controller.submitAttendance);
router.patch('/records/:id/correct', controller.correctAttendance);

// Leave Requests Review
router.get('/leave-requests', controller.getTeacherLeaveRequests);
router.patch('/leave-requests/:id/review', controller.reviewLeaveRequest);

module.exports = router;
