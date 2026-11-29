const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');

// Helper to authenticate or extract user
const getStudentId = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) return decoded.userId;
    } catch (e) {}
  }
  return req.headers['x-student-id'] || req.headers['x-user-id'] || 'usr-student-001';
};

const resolveUserMiddleware = (req, res, next) => {
  const sId = getStudentId(req);
  req.studentUser = { userId: sId };
  next();
};

// 1. PUBLIC VERIFICATION
router.get('/verify/:certificateId', certificateController.verifyCertificatePublic);
router.get('/:certificateId/verify', certificateController.verifyCertificatePublic);
router.get('/download/:certificateId', certificateController.downloadCertificatePdf);
router.get('/:certificateId/download', certificateController.downloadCertificatePdf);

// 2. TEACHER CERTIFICATE APIS (Support both mounted at /api/teacher/certificates and /api/certificates)
router.get('/classrooms', certificateController.getTeacherClassrooms);
router.get('/teacher/classrooms', certificateController.getTeacherClassrooms);

router.get('/students', certificateController.getClassroomStudents);
router.get('/teacher/students', certificateController.getClassroomStudents);

router.get('/issued', certificateController.getTeacherIssuedCertificates);
router.get('/teacher/issued', certificateController.getTeacherIssuedCertificates);

router.post('/issue', certificateController.teacherIssueCertificate);
router.post('/teacher/issue', certificateController.teacherIssueCertificate);

router.post('/teacher/:id/revoke', certificateController.teacherRevokeCertificate);
router.patch('/teacher/:id/revoke', certificateController.teacherRevokeCertificate);
router.post('/:id/revoke', certificateController.teacherRevokeCertificate);
router.patch('/:id/revoke', certificateController.teacherRevokeCertificate);

router.post('/rules', certificateController.saveClassroomRules);
router.post('/teacher/rules', certificateController.saveClassroomRules);

router.get('/eligible-students', certificateController.getEligibleStudentsForClassroom);
router.get('/teacher/eligible-students', certificateController.getEligibleStudentsForClassroom);

router.post('/request', certificateController.teacherRequestCertificate);
router.post('/teacher/request', certificateController.teacherRequestCertificate);

router.get('/requests', certificateController.getTeacherRequests);
router.get('/teacher/requests', certificateController.getTeacherRequests);

router.post('/evaluate-classroom', certificateController.triggerClassroomEvaluation);
router.post('/teacher/evaluate-classroom', certificateController.triggerClassroomEvaluation);

// 3. ADMIN CERTIFICATE APIS
router.get('/admin/all', certificateController.getAdminCertificates);
router.get('/admin/analytics', certificateController.getAdminAnalytics);
router.post('/admin/issue', certificateController.adminIssueCertificate);
router.patch('/admin/:id/revoke', certificateController.adminRevokeCertificate);
router.post('/admin/:id/reissue', certificateController.adminReissueCertificate);
router.post('/admin/requests/:requestId/review', certificateController.adminReviewRequest);

// 4. STUDENT CERTIFICATE APIS
router.get('/', resolveUserMiddleware, certificateController.getStudentCertificates);
router.get('/my-certificates', resolveUserMiddleware, certificateController.getStudentCertificates);
router.get('/details/:certificateId', certificateController.getCertificateDetails);
router.get('/:certificateId', resolveUserMiddleware, certificateController.getCertificateDetails);

module.exports = router;
