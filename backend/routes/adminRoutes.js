const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const adminController = require('../controllers/adminController');
const ebookController = require('../controllers/ebookController');
const healthWellnessController = require('../controllers/healthWellnessController');
const foodNutritionController = require('../controllers/foodNutritionController');
const transportController = require('../controllers/transportController');
const { requireAdmin } = require('../middleware/adminAuth');

// Configure Multer for Admin Avatar upload
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.resolve(__dirname, '../../uploads/avatars');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `avatar-${Date.now()}-${Math.floor(Math.random() * 10000)}${ext}`);
  },
});
const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are permitted.'));
  },
});

// Apply admin authentication to all routes
router.use(requireAdmin('moderator'));

// 1. Dashboard Overview & Analytics
router.get('/dashboard/overview', requireAdmin('moderator'), adminController.getDashboardOverview);
router.get('/dashboard/user-analytics', requireAdmin('admin'), adminController.getUserAnalytics);

// 2. User Management
router.get('/users', requireAdmin('admin'), adminController.getUsers);
router.post('/users/create-admin', requireAdmin('primary_admin'), adminController.createAdminUser);
router.get('/users/:id', requireAdmin('admin'), adminController.getUserDetails);
router.patch('/users/:id/status', requireAdmin('admin'), adminController.updateUserStatus);
router.patch('/users/:id/verification', requireAdmin('admin'), adminController.updateUserVerification);
router.patch('/users/:id/approve', requireAdmin('admin'), adminController.approveUserRegistration);
router.patch('/users/:id/reject', requireAdmin('admin'), adminController.rejectUserRegistration);
router.patch('/users/:id/reset-password', requireAdmin('admin'), adminController.adminResetPassword);
router.patch('/users/:id/profile', requireAdmin('admin'), adminController.updateUserProfile);

// 2.5. Student Management (Dedicated)
router.get('/students', requireAdmin('admin'), adminController.getStudents);
router.post('/students', requireAdmin('admin'), adminController.createStudent);
router.get('/students/:id', requireAdmin('admin'), adminController.getStudentDetails);
router.patch('/students/:id/status', requireAdmin('admin'), adminController.updateStudentStatus);
router.patch('/students/:id/verification', requireAdmin('admin'), adminController.updateStudentVerification);
router.patch('/students/:id/profile', requireAdmin('admin'), adminController.updateStudentProfile);
router.delete('/students/:id', requireAdmin('primary_admin'), adminController.deleteStudent);

// 3. Teacher Management
router.get('/teachers', requireAdmin('admin'), adminController.getTeachers);

// 4. Tutor Management
router.get('/tutors', requireAdmin('admin'), adminController.getTutors);
router.patch('/tutors/:id/verification', requireAdmin('admin'), adminController.updateTutorVerification);
router.patch('/tutors/:id/status', requireAdmin('admin'), adminController.updateTutorStatus);
router.post('/tutors/assign', requireAdmin('admin'), adminController.adminAssignTutor);
router.delete('/tutors/assignments/:id', requireAdmin('admin'), adminController.adminCancelAssignment);
router.patch('/tutors/assignments/:id/cancel', requireAdmin('admin'), adminController.adminCancelAssignment);

// 5. Mentor Management
router.get('/mentors', requireAdmin('admin'), adminController.getMentors);
router.patch('/mentors/:id/verification', requireAdmin('admin'), adminController.updateMentorVerification);

// 6. Classroom Management
router.get('/classrooms', requireAdmin('admin'), adminController.getClassrooms);
router.patch('/classrooms/:id/status', requireAdmin('admin'), adminController.updateClassroomStatus);

// 7. Learning Resources
router.get('/resources', requireAdmin('admin'), adminController.getResources);
router.post('/resources', requireAdmin('admin'), adminController.createResource);
router.delete('/resources/:id', requireAdmin('admin'), adminController.deleteResource);

// 7.5. E-Book Library Management
router.get(['/ebooks', '/ebooks/all'], requireAdmin('admin'), ebookController.adminGetBooks);
router.get('/ebooks/analytics', requireAdmin('admin'), ebookController.adminGetAnalytics);
router.get('/ebooks/submissions', requireAdmin('admin'), ebookController.adminGetSubmissions);
router.patch('/ebooks/:bookId/review', requireAdmin('admin'), ebookController.adminReviewBook);
router.post('/ebooks', requireAdmin('admin'), ebookController.adminCreateBook);
router.post('/ebooks/bulk-import', requireAdmin('admin'), ebookController.adminBulkImport);
router.put('/ebooks/:bookId', requireAdmin('admin'), ebookController.adminUpdateBook);
router.delete('/ebooks/:bookId', requireAdmin('admin'), ebookController.adminDeleteBook);

// 8. Scholarships
router.get('/scholarships/analytics', requireAdmin('admin'), adminController.getScholarshipAnalytics);
router.post('/scholarships/import', requireAdmin('admin'), adminController.importScholarships);
router.get('/scholarships', requireAdmin('admin'), adminController.getScholarships);
router.post('/scholarships', requireAdmin('admin'), adminController.createScholarship);
router.patch('/scholarships/:id', requireAdmin('admin'), adminController.updateScholarship);
router.delete('/scholarships/:id', requireAdmin('admin'), adminController.deleteScholarship);
router.patch('/scholarships/:id/verification', requireAdmin('admin'), adminController.updateScholarshipVerification);

// 9. BPL Verification
router.get('/bpl/applications', requireAdmin('admin'), adminController.getBplApplications);
router.get('/bpl/applications/:id', requireAdmin('admin'), adminController.getBplApplicationById);
router.put('/bpl/applications/:id/approve', requireAdmin('admin'), adminController.approveBplApplication);
router.put('/bpl/applications/:id/reject', requireAdmin('admin'), adminController.rejectBplApplication);
router.put('/bpl/applications/:id/request-resubmission', requireAdmin('admin'), adminController.requestResubmissionBplApplication);
router.patch('/bpl/applications/:id/review', requireAdmin('admin'), adminController.reviewBplApplication);
router.patch('/bpl/applications/:id/status', requireAdmin('admin'), adminController.reviewBplApplication);

// 10. Support Programmes & Health Wellness Management
router.get('/health-wellness/analytics', requireAdmin('admin'), healthWellnessController.adminGetAnalytics);
router.get('/health-wellness/schemes', requireAdmin('admin'), healthWellnessController.adminGetSchemes);
router.post('/health-wellness/schemes', requireAdmin('admin'), healthWellnessController.adminCreateScheme);
router.put('/health-wellness/schemes/:schemeId', requireAdmin('admin'), healthWellnessController.adminUpdateScheme);
router.delete('/health-wellness/schemes/:schemeId', requireAdmin('admin'), healthWellnessController.adminDeleteScheme);
router.patch('/health-wellness/schemes/:schemeId/status', requireAdmin('admin'), healthWellnessController.adminUpdateSchemeStatus);
router.post('/health-wellness/import', requireAdmin('admin'), healthWellnessController.adminBulkImport);

router.get('/welfare-requests', requireAdmin('admin'), healthWellnessController.adminGetWelfareRequests);
router.patch('/welfare-requests/:requestId/status', requireAdmin('admin'), healthWellnessController.adminUpdateWelfareRequestStatus);

// 10.5. Campus Food & Nutrition Management
router.get('/food-support/analytics', requireAdmin('admin'), foodNutritionController.adminGetAnalytics);
router.get('/food-support/schemes', requireAdmin('admin'), foodNutritionController.adminGetSchemes);
router.post('/food-support/schemes', requireAdmin('admin'), foodNutritionController.adminCreateScheme);
router.put('/food-support/schemes/:schemeId', requireAdmin('admin'), foodNutritionController.adminUpdateScheme);
router.delete('/food-support/schemes/:schemeId', requireAdmin('admin'), foodNutritionController.adminDeleteScheme);
router.patch('/food-support/schemes/:schemeId/status', requireAdmin('admin'), foodNutritionController.adminUpdateSchemeStatus);
router.post('/food-support/import', requireAdmin('admin'), foodNutritionController.adminBulkImport);

router.get('/food-support/requests', requireAdmin('admin'), foodNutritionController.adminGetSupportRequests);
router.patch('/food-support/requests/:requestId/status', requireAdmin('admin'), foodNutritionController.adminUpdateSupportRequestStatus);

// 10.6. Transport Concessions & Travel Passes
router.get('/transport/analytics', requireAdmin('admin'), transportController.adminGetAnalytics);
router.get('/transport/schemes', requireAdmin('admin'), transportController.adminGetSchemes);
router.post('/transport/schemes', requireAdmin('admin'), transportController.adminCreateScheme);
router.put('/transport/schemes/:schemeId', requireAdmin('admin'), transportController.adminUpdateScheme);
router.delete('/transport/schemes/:schemeId', requireAdmin('admin'), transportController.adminDeleteScheme);
router.patch('/transport/schemes/:schemeId/status', requireAdmin('admin'), transportController.adminUpdateSchemeStatus);
router.post('/transport/import', requireAdmin('admin'), transportController.adminBulkImport);

router.get('/transport/applications', requireAdmin('admin'), transportController.adminGetApplications);
router.patch('/transport/applications/:applicationId/status', requireAdmin('admin'), transportController.adminUpdateApplicationStatus);

router.get('/support/programmes', requireAdmin('admin'), adminController.getSupportProgrammes);
router.patch('/support/requests/:id/status', requireAdmin('admin'), adminController.updateSupportRequestStatus);

// 11. Attendance
router.get('/attendance', requireAdmin('admin'), adminController.getAttendanceRecords);
router.patch('/attendance/:id/correction', requireAdmin('admin'), adminController.correctAttendance);

// 12. Assessments
router.get('/assessments', requireAdmin('admin'), adminController.getAssessments);

// 13. Safety & Content Moderation
router.get('/safety/reports', requireAdmin('moderator'), adminController.getSafetyReports);
router.patch('/safety/reports/:id/status', requireAdmin('moderator'), adminController.updateSafetyReportStatus);

// 14. Anonymous Messages & Emergency Reports
router.get('/anonymous-messages', requireAdmin('moderator'), adminController.getAnonymousMessages);
router.get('/anonymous-messages/emergencies', requireAdmin('moderator'), adminController.getLiveEmergencyAlerts);
router.get('/anonymous-messages/:id', requireAdmin('moderator'), adminController.getAnonymousMessageById);
router.patch('/anonymous-messages/:id/acknowledge', requireAdmin('moderator'), adminController.acknowledgeEmergencyAlert);
router.patch('/anonymous-messages/:id/assign', requireAdmin('moderator'), adminController.assignAnonymousReport);
router.post('/anonymous-messages/:id/reply', requireAdmin('moderator'), adminController.replyAnonymousMessage);
router.post('/anonymous-messages/:id/notes', requireAdmin('moderator'), adminController.addReportInternalNote);
router.patch('/anonymous-messages/:id/escalate', requireAdmin('moderator'), adminController.escalateAnonymousReport);
router.patch('/anonymous-messages/:id/resolve', requireAdmin('moderator'), adminController.resolveAnonymousReport);

const certificateController = require('../controllers/certificateController');

// 15. Certificates
router.get('/certificates/analytics', requireAdmin('admin'), certificateController.getAdminAnalytics);
router.get('/certificates', requireAdmin('admin'), certificateController.getAdminCertificates);
router.post('/certificates/issue', requireAdmin('admin'), certificateController.adminIssueCertificate);
router.patch('/certificates/:id/revoke', requireAdmin('admin'), certificateController.adminRevokeCertificate);
router.post('/certificates/:id/reissue', requireAdmin('admin'), certificateController.adminReissueCertificate);
router.post('/certificates/requests/:requestId/review', requireAdmin('admin'), certificateController.adminReviewRequest);

// 16. AI Services
router.get('/ai-services/health', requireAdmin('admin'), adminController.getAiServicesHealth);

// 17. Notifications & Announcements
router.get('/notifications', requireAdmin('admin'), adminController.getAnnouncements);
router.post('/notifications/announcements', requireAdmin('admin'), adminController.broadcastAnnouncement);

// 18. Audit Logs
router.get('/audit-logs', requireAdmin('admin'), adminController.getAuditLogs);

// 19. Student Progress & Reports
router.get('/progress/overview', requireAdmin('admin'), adminController.getStudentProgressOverview);
router.get('/reports/summary', requireAdmin('admin'), adminController.getReportsSummary);

// 20. Admin Profile & Settings
router.get('/profile', requireAdmin('moderator'), adminController.getAdminProfile);
router.patch('/profile', requireAdmin('moderator'), adminController.updateAdminProfile);
router.post('/profile/avatar', requireAdmin('moderator'), avatarUpload.single('avatar'), adminController.uploadAdminAvatar);
router.post('/profile/change-password', requireAdmin('moderator'), adminController.changeAdminPassword);
router.get('/settings', requireAdmin('admin'), adminController.getSystemSettings);
router.patch('/settings', requireAdmin('primary_admin'), adminController.updateSystemSettings);

module.exports = router;
