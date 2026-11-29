const express = require('express');
const router = express.Router();
const teacherEarningsController = require('../controllers/teacherEarningsController');

// 1. PUBLIC CLASSROOM PAYMENTS — NGO TO TEACHER
router.get('/public-ngo', teacherEarningsController.getPublicNgoPayments);
router.post('/record-ngo-payment', teacherEarningsController.recordNgoPayment);

// 2. PRIVATE CLASSROOM PAYMENTS — STUDENT TO TEACHER
router.get('/private-classrooms', teacherEarningsController.getPrivateClassroomsPaymentOverview);
router.get('/private-students/:classroomId', teacherEarningsController.getPrivateClassroomStudents);
router.get('/private-students/:classroomId/student/:studentId', teacherEarningsController.getStudentPaymentHistory);
router.post('/record-student-payment', teacherEarningsController.recordStudentPayment);

// Payout management & withdrawal
router.get('/payouts', teacherEarningsController.getTeacherPayoutHistory);
router.post('/payout-request', teacherEarningsController.requestPayout);

module.exports = router;
