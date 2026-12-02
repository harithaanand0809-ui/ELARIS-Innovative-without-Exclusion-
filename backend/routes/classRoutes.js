const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');

// Public Classes for Students & General Exploration
router.get('/', classController.getPublicClasses);
router.get('/public', classController.getPublicClasses);
router.post('/public', classController.createPublicClass);

// Enrollments (registered before /:id parameter route)
router.get('/my-requests', require('../controllers/teacherStudentRequestsController').getMyEnrollmentRequests);
router.get('/enrollments', classController.getEnrollments);
router.post('/enroll', classController.enrollClass);

// Teacher-Specific Class Management
router.get('/teacher/my-classes', classController.getTeacherClasses);
router.get('/teacher/private-classes', classController.getTeacherPrivateClasses);
router.post('/teacher/private-classes', classController.createTeacherPrivateClass);
router.post('/teacher/private-classes/:classId/regenerate-code', classController.regenerateInviteCode);
router.patch('/teacher/private-classes/:classId/status', classController.togglePrivateClassStatus);

// Public Classroom Showcase (Landing Page configuration)
router.get('/public-classroom', classController.getPublicClassroom);
router.post('/public-classroom/meet-url', classController.updateMeetUrl);

// Single Class Operations (Details, Update, Status Toggle, Delete)
router.get('/:id', classController.getClassById);
router.put('/:id', classController.updateClass);
router.patch('/:id/status', classController.toggleClassStatus);
router.delete('/:id', classController.deleteClass);

module.exports = router;
