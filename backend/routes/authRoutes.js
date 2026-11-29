const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

// Public Registration
router.post('/student/register', authController.studentRegister);
router.post('/teacher/register', authController.teacherRegister);

// Public Logins
router.post('/student/login', authController.studentLogin);
router.post('/teacher/login', authController.teacherLogin);
router.post('/admin/login', authController.adminLogin);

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
