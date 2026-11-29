const express = require('express');
const router = express.Router();
const tutorController = require('../controllers/tutorController');

// Teacher / Tutor Portal Routes
router.get('/requests', tutorController.getTeacherTutorRequests);
router.patch('/requests/:id/status', tutorController.updateTutorRequestStatus);
router.get('/profile', tutorController.getTutorProfile);
router.put('/profile', tutorController.updateTutorProfile);

module.exports = router;
