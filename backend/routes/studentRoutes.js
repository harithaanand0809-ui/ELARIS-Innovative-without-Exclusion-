const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const healthWellnessController = require('../controllers/healthWellnessController');
const foodNutritionController = require('../controllers/foodNutritionController');
const transportController = require('../controllers/transportController');
const careerGuidanceController = require('../controllers/careerGuidanceController');
const learningJourneyController = require('../controllers/learningJourneyController');
const opportunityController = require('../controllers/opportunityController');

const certificateController = require('../controllers/certificateController');

router.use((req, res, next) => {
  console.log(`[STUDENT ROUTE]: ${req.method} ${req.url}`);
  next();
});

// 0. Learning Journey & Academic Performance Tracker
router.get('/learning-journey', learningJourneyController.getLearningJourney);
router.get('/learning-journey/metrics', learningJourneyController.getLearningJourney);
router.post('/learning-journey/submit-test', learningJourneyController.submitTest);
router.post('/learning-journey/complete-lesson', learningJourneyController.completeLesson);
router.get('/learning-journey/diagnostic', learningJourneyController.getDiagnosticAssessment);
router.get('/learning-journey/assessments', learningJourneyController.getCurriculumAssessments);

// 1. Profile & Dashboard
router.get('/profile', studentController.getProfile);
router.put('/profile', studentController.updateProfile);
router.get('/dashboard-summary', studentController.getDashboardSummary);

// 2. Classrooms (Tutor-Based Public & Private)
router.get('/private-classrooms', studentController.getPrivateClassrooms);
router.get('/private-classroom/schedules', require('../controllers/tutorController').getStudentPrivateClassSchedules);
router.get('/public-classroom/schedules', require('../controllers/tutorController').getStudentPublicClassSchedules);
router.post('/public-classroom/join/:classId', require('../controllers/tutorController').validateAndJoinPublicClass);
router.post('/private-classrooms/join-code', studentController.joinPrivateClassroom);

// 3. Tutors
router.get('/tutors', studentController.getTutors);
router.get('/tutors/requests', studentController.getTutorRequests);
router.post('/tutors/request', studentController.createTutorRequest);
router.patch('/tutors/requests/:id/cancel', studentController.cancelTutorRequest);
router.delete('/tutors/requests/:id/cancel', studentController.cancelTutorRequest);

// 4. Offline Learning
router.get('/offline-resources', studentController.getOfflineResources);
router.post('/offline-resources/sync', studentController.syncOfflineProgress);

// 5. Scholarships & Tracker
router.get('/scholarships/categories', studentController.getScholarshipCategories);
router.get('/scholarships/recommended', studentController.getRecommendedScholarships);
router.get('/scholarships/:id', studentController.getScholarshipById);
router.get('/scholarships', studentController.getScholarships);
router.post('/scholarships/:id/bookmark', studentController.bookmarkScholarship);
router.get('/scholarship-tracker', studentController.getScholarshipTracker);
router.post('/scholarship-tracker', studentController.addToScholarshipTracker);
router.put('/scholarship-tracker/:id', studentController.updateScholarshipTrackerStatus);
router.patch('/scholarship-tracker/:id', studentController.updateScholarshipTrackerStatus);
router.delete('/scholarship-tracker/:id', studentController.deleteFromScholarshipTracker);

// 6. Support Programmes (Health, Food, Transport)
router.get('/support-programmes', studentController.getSupportProgrammes);
router.get('/support-requests', studentController.getSupportRequests);
router.post('/support-requests', studentController.createSupportRequest);

// 6.5. Health & Wellness Welfare Requests
router.post('/welfare-requests', healthWellnessController.submitWelfareRequest);
router.get('/welfare-requests', healthWellnessController.getStudentWelfareRequests);
router.get('/welfare-requests/:requestId', healthWellnessController.getStudentWelfareRequestById);

// 6.6. Campus Food & Nutrition Support Requests
router.post('/food-support/requests', foodNutritionController.submitSupportRequest);
router.get('/food-support/requests', foodNutritionController.getStudentSupportRequests);
router.get('/food-support/requests/:requestId', foodNutritionController.getStudentSupportRequestById);

// 6.7. Student Transport Concession & Travel Pass Applications
router.post('/transport/applications', transportController.submitApplication);
router.get('/transport/applications', transportController.getStudentApplications);
router.get('/transport/applications/:applicationId', transportController.getStudentApplicationById);

// 7. Chatbot - Ask ELARIS
router.get('/chatbot/messages', studentController.getChatMessages);
router.post('/chatbot/messages', studentController.sendChatMessage);
router.delete('/chatbot/messages', studentController.clearChatMessages);

// 8. Progress & Attendance
router.get('/attendance', studentController.getAttendance);
router.post('/attendance/leave-request', studentController.submitLeaveRequest);
router.get('/attendance/leave-requests', studentController.getLeaveRequests);
router.get('/attendance/report/download', studentController.downloadAttendanceReport);
router.get('/progress', studentController.getProgress);

// 9. Career & Opportunities
router.get('/career-guidance/careers', careerGuidanceController.getCareers);
router.get('/career-guidance/careers/:id', careerGuidanceController.getCareerById);
router.get('/career-guidance/categories', careerGuidanceController.getCategories);
router.get('/career-guidance/recommended', careerGuidanceController.getRecommendedCareers);
router.get('/career-guidance/roadmaps/:careerId', careerGuidanceController.getRoadmap);
router.get('/career-guidance/government-exams', careerGuidanceController.getGovernmentExams);
router.get('/career-guidance/plan', careerGuidanceController.getStudentCareerPlan);
router.put('/career-guidance/plan', careerGuidanceController.updateStudentCareerPlan);
router.post('/career-guidance/roadmaps/steps/toggle', careerGuidanceController.toggleRoadmapStep);
router.post('/career-guidance/careers/:id/bookmark', careerGuidanceController.toggleCareerBookmark);
router.post('/career-guidance/ask-ai', careerGuidanceController.askCareerAi);

router.get('/career-pathways', careerGuidanceController.getCareers);
router.post('/career-pathways/:id/save', careerGuidanceController.toggleCareerBookmark);
router.get('/opportunities', studentController.getOpportunities);
router.post('/opportunities/:id/apply', studentController.applyOpportunity);

// 10. Certificates
router.get('/certificates', certificateController.getStudentCertificates);
router.get('/certificates/details/:certificateId', certificateController.getCertificateDetails);
router.get('/certificates/:certificateId/download', certificateController.downloadCertificatePdf);
router.get('/certificates/:certificateId', certificateController.getCertificateDetails);

// 11. Assessments
router.get('/assessments', studentController.getAssessments);
router.get('/assessments/:id', studentController.getAssessmentById);
router.post('/assessments/:id/start', studentController.startAssessment);
router.patch('/assessments/:id/attempt', studentController.updateAssessmentAttempt);
router.post('/assessments/:id/submit', studentController.submitAssessment);
router.get('/assessments/:id/result', studentController.getAssessmentResult);

// 12. Safety & Anonymous Messages
router.get('/safety-reports', studentController.getSafetyReports);
router.post('/safety-reports', studentController.submitSafetyReport);
router.get('/safety-reports/track/:refId', studentController.trackSafetyReport);
router.get('/safety/reports', studentController.getSafetyReports);
router.post('/safety/reports', studentController.submitSafetyReport);
router.post('/safety/scan-content', studentController.scanHarmfulContent);
router.get('/safety/trusted-contacts', studentController.getTrustedContacts);
router.post('/safety/trusted-contacts', studentController.addTrustedContact);
router.post('/safety/trusted-contacts/:id/verify', studentController.verifyTrustedContact);
router.delete('/safety/trusted-contacts/:id', studentController.deleteTrustedContact);
router.post('/safety/check-link', studentController.checkLinkSafety);
router.get('/anonymous-messages', studentController.getAnonymousMessages);
router.post('/anonymous-messages', studentController.sendAnonymousMessage);
router.get('/anonymous-messages/:id', studentController.getAnonymousMessageById);
router.post('/anonymous-messages/:id/follow-up', studentController.sendAnonymousFollowUp);

// 13. Notifications
router.get('/notifications', studentController.getNotifications);
router.put('/notifications/:id/read', studentController.markNotificationRead);
router.put('/notifications/read-all', studentController.markAllNotificationsRead);

// 14. Returning Learner (Education Restart)
router.get('/returning-learner', studentController.getReturningLearner);
router.post('/returning-learner', studentController.saveReturningLearner);

// 15. Assignments & Doubts
router.get('/assignments', studentController.getAssignments);
router.post('/assignments/:id/submit', studentController.submitAssignment);
router.post('/assignments/:id/doubt', studentController.askAssignmentDoubt);

// 16. Global Search
router.get('/search', studentController.globalSearch);

// 17. Internship & Job Opportunities
router.get('/opportunities', opportunityController.getOpportunities);
router.get('/opportunities/categories', opportunityController.getCategoriesAndLocations);
router.get('/opportunities/facets', opportunityController.getCategoriesAndLocations);
router.get('/opportunities/recommended', opportunityController.getRecommendedOpportunities);
router.get('/opportunities/companies', opportunityController.getCompanyDirectory);
router.get('/opportunities/:id', opportunityController.getOpportunityById);
router.post('/opportunities/:id/save', opportunityController.toggleSaveOpportunity);
router.post('/opportunities/track', opportunityController.submitApplicationTracker);
router.get('/opportunity-applications', opportunityController.getStudentApplications);
router.put('/opportunity-applications/:id', opportunityController.updateStudentApplication);
router.delete('/opportunity-applications/:id', opportunityController.deleteStudentApplication);
router.get('/resumes', opportunityController.getStudentResumes);
router.post('/resumes', opportunityController.uploadStudentResume);
router.delete('/resumes/:id', opportunityController.deleteStudentResume);

module.exports = router;
