const express = require('express');
const router = express.Router();
const tutorController = require('../controllers/tutorController');

// Teacher / Tutor Portal Routes
router.get('/requests', tutorController.getTeacherTutorRequests);
router.patch('/requests/:id/status', tutorController.updateTutorRequestStatus);
router.get('/profile', tutorController.getTutorProfile);
router.put('/profile', tutorController.updateTutorProfile);

// Class Scheduling & Synchronization (Public & Private)
router.post('/requests/:id/schedule-class', tutorController.schedulePrivateClass);
router.post('/requests/:id/schedule-public-class', tutorController.schedulePublicClass);
router.patch('/requests/:id/classes/:classId', tutorController.updatePrivateClassSchedule);
router.get('/student/schedules', tutorController.getStudentPrivateClassSchedules);
router.get('/student/public-schedules', tutorController.getStudentPublicClassSchedules);

module.exports = router;
