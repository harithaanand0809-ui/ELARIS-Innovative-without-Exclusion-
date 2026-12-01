const express = require('express');
const router = express.Router();
const controller = require('../controllers/teacherStudentRequestsController');

// 1. Get simplified overview with 3 student count cards & separate Public/Private requests
router.get('/overview', controller.getTeacherClassroomsOverview);

// 2. Approve Request
router.post('/:requestId/approve', controller.approveStudentRequest);

// 3. Deny Request (and reject alias)
router.post('/:requestId/deny', controller.denyStudentRequest);
router.post('/:requestId/reject', controller.denyStudentRequest);

// 4. Submit Request (for student portal / test requests)
router.post('/submit', controller.submitStudentEnrollmentRequest);

// 4b. Student's own enrollment requests
router.get('/my-requests', controller.getMyEnrollmentRequests);

// 4c. Cancel pending request
router.delete('/:requestId/cancel', controller.cancelStudentEnrollmentRequest);

// 5. Student Profile lookup
router.get('/student/:studentId/profile', controller.getStudentProfileDetails);

module.exports = router;
