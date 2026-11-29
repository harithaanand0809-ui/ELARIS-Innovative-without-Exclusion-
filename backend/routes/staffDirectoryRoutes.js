const express = require('express');
const router = express.Router();
const staffDirectoryController = require('../controllers/staffDirectoryController');

// Staff Directory & Search
router.get('/', staffDirectoryController.getStaffDirectory);

// Staff-to-Staff Private Messaging
router.get('/messages/:staffId', staffDirectoryController.getStaffMessages);
router.post('/messages', staffDirectoryController.sendStaffMessage);

// Staff Mentorship & Collaboration Requests
router.get('/mentorship-requests', staffDirectoryController.getStaffMentorshipRequests);
router.post('/mentorship-requests', staffDirectoryController.createStaffMentorshipRequest);
router.patch('/mentorship-requests/:id/respond', staffDirectoryController.respondStaffMentorshipRequest);

// Individual Staff Profile
router.get('/:id', staffDirectoryController.getStaffMemberById);

module.exports = router;
