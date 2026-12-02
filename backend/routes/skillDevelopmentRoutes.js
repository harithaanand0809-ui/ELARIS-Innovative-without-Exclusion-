const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/skillDevelopmentController');

const learnerAuth = [authenticate, requireRole('skill_learner', 'primary_admin', 'admin')];
const teacherAuth = [authenticate, requireRole('teacher', 'tutor', 'primary_admin', 'admin')];

// Learner Dashboard & Skill Path
router.get('/dashboard-summary', ...learnerAuth, ctrl.getDashboardSummary);
router.put('/dashboard/goal', ...learnerAuth, ctrl.updateSkillGoal);
router.get('/search', ...learnerAuth, ctrl.globalSearch);

// Courses & My Learning
router.get('/courses', ...learnerAuth, ctrl.getCourses);
router.post('/courses/:courseId/enroll', ...learnerAuth, ctrl.enrollInCourse);
router.get('/my-learning', ...learnerAuth, ctrl.getMyLearning);
router.post('/my-learning/:courseId/lessons/:lessonId/toggle', ...learnerAuth, ctrl.toggleLessonProgress);

// Technical Paid Tutors (Public & Private) — Learner Side
router.get('/tutors/technical', ...learnerAuth, ctrl.getTechnicalTutors);
router.post('/tutors/requests', ...learnerAuth, ctrl.createSkillTutorRequest);
router.get('/tutors/my-requests', ...learnerAuth, ctrl.getMySkillTutorRequests);
router.post('/tutors/requests/:requestId/submit-payment', ...learnerAuth, ctrl.submitSkillPaymentReference);

// Classrooms (Public & Private separated + Google Classroom state tracking)
router.get('/classrooms/public', ...learnerAuth, ctrl.getPublicClassrooms);
router.get('/classrooms/private', ...learnerAuth, ctrl.getPrivateClassrooms);
router.post('/classrooms/google-state', ...learnerAuth, ctrl.updateGoogleClassroomState);

// Practice & Assessment + Certifications
router.get('/practice', ...learnerAuth, ctrl.getPracticeAndAssessments);
router.post('/practice/:assessmentId/submit', ...learnerAuth, ctrl.submitSkillAssessment);
router.get('/certifications', ...learnerAuth, ctrl.getCertifications);

// Upgrade Skills Workbench
router.get('/upgrade-skills', ...learnerAuth, ctrl.getUpgradeSkillsData);
router.put('/upgrade-skills', ...learnerAuth, ctrl.updateUpgradeSkillsSelection);

// Government & NSDC Schemes, Jobs & Internships, Career Guidance, E-Library, Resources & Tools
router.get('/schemes', ...learnerAuth, ctrl.getSchemes);
router.get('/jobs', ...learnerAuth, ctrl.getJobsAndApplications);
router.post('/jobs/applications', ...learnerAuth, ctrl.trackJobApplication);
router.get('/career-guidance', ...learnerAuth, ctrl.getCareerGuidanceData);
router.put('/career-guidance/assessment', ...learnerAuth, ctrl.saveCareerAssessmentPrefs);
router.get('/elibrary', ...learnerAuth, ctrl.getELibraryBooks);
router.post('/elibrary/:bookId/bookmark', ...learnerAuth, ctrl.toggleELibraryBookmark);
router.post('/elibrary/:bookId/read', ...learnerAuth, ctrl.recordELibraryRead);
router.post('/elibrary/sync', ...learnerAuth, ctrl.syncELibraryCatalog);
router.get('/resources', ...learnerAuth, ctrl.getResourcesAndTools);

// Profile, Settings & Notifications
router.get('/profile', ...learnerAuth, ctrl.getProfileAndSettings);
router.put('/profile', ...learnerAuth, ctrl.updateProfileAndSettings);
router.get('/notifications', ...learnerAuth, ctrl.getNotifications);
router.put('/notifications/:id/read', ...learnerAuth, ctrl.markNotificationRead);

// Teacher Portal Integration for Paid Technical Skill Instruction
router.get('/teacher/preferences', ...teacherAuth, ctrl.getTeacherSkillPreferences);
router.put('/teacher/preferences', ...teacherAuth, ctrl.updateTeacherSkillPreferences);
router.get('/teacher/requests', ...teacherAuth, ctrl.getTeacherSkillRequests);
router.patch('/teacher/requests/:requestId/decision', ...teacherAuth, ctrl.decideSkillTutorRequest);
router.patch('/teacher/requests/:requestId/verify-payment', ...teacherAuth, ctrl.verifySkillTutorPayment);
router.post('/teacher/requests/:requestId/schedule', ...teacherAuth, ctrl.scheduleSkillClassroom);

module.exports = router;
