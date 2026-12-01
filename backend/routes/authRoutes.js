const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

// Public Registration
router.post('/student/register', authController.studentRegister);
router.post('/teacher/register', authController.teacherRegister);
router.post('/returning-learner/register', authController.returningLearnerRegister);
router.post('/skill-development/register', authController.skillLearnerRegister);
router.post('/isl/register', authController.islLearnerRegister);

// Public Logins
router.post('/student/login', authController.studentLogin);
router.post('/teacher/login', authController.teacherLogin);
router.post('/admin/login', authController.adminLogin);
router.post('/returning-learner/login', authController.returningLearnerLogin);
router.post('/skill-development/login', authController.skillLearnerLogin);
router.post('/isl/login', authController.islLearnerLogin);

// Token Refresh & Session
router.post('/refresh', authController.refreshToken);
router.post('/logout', (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return authenticate(req, res, () => authController.logout(req, res));
  }
  return authController.logout(req, res);
});

// Password Recovery
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// Current User Profile
router.get('/me', authenticate, authController.getMe);

module.exports = router;
