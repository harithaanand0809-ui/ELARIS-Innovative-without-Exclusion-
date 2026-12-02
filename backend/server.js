const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment configuration (.env in backend/ or root)
const backendEnvPath = path.resolve(__dirname, '.env');
const rootEnvPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

const connectDB = require('./config/db');
const seedDatabase = require('./utils/seed');
const { initPortalSyncScheduler } = require('./services/syncScheduler');

// Import routes
const authRoutes = require('./routes/authRoutes');
const classRoutes = require('./routes/classRoutes');
const bplRoutes = require('./routes/bplRoutes');
const ebookRoutes = require('./routes/ebookRoutes');
const aiAssistantRoutes = require('./routes/aiAssistantRoutes');
const studentRoutes = require('./routes/studentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const healthWellnessRoutes = require('./routes/healthWellnessRoutes');
const foodNutritionRoutes = require('./routes/foodNutritionRoutes');
const transportRoutes = require('./routes/transportRoutes');
const careerGuidanceRoutes = require('./routes/careerGuidanceRoutes');
const learningJourneyRoutes = require('./routes/learningJourneyRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const teacherAssessmentRoutes = require('./routes/teacherAssessmentRoutes');
const teacherAttendanceRoutes = require('./routes/teacherAttendanceRoutes');
const tutorRoutes = require('./routes/tutorRoutes');
const teacherRegistrationRoutes = require('./routes/teacherRegistrationRoutes');
const staffDirectoryRoutes = require('./routes/staffDirectoryRoutes');
const teacherEarningsRoutes = require('./routes/teacherEarningsRoutes');
const teacherStudentRequestsRoutes = require('./routes/teacherStudentRequestsRoutes');
const teacherAnalyticsRoutes = require('./routes/teacherAnalyticsRoutes');
const adminFinanceRoutes = require('./routes/adminFinanceRoutes');
const teacherStudyMaterialsRoutes = require('./routes/teacherStudyMaterialsRoutes');
const teacherAssignmentEvaluationRoutes = require('./routes/teacherAssignmentEvaluationRoutes');
const homeworkRoutes = require('./routes/homeworkRoutes');
const teacherAiRoutes = require('./routes/teacherAiRoutes');
const educationEligibilityRoutes = require('./routes/educationEligibilityRoutes');
const myLearningRoutes = require('./routes/myLearningRoutes');
const governmentEducationRoutes = require('./routes/governmentEducationRoutes');
const financialAssistanceRoutes = require('./routes/financialAssistanceRoutes');
const returningLearnerScholarshipRoutes = require('./routes/returningLearnerScholarshipRoutes');
const doubtClearingRoutes = require('./routes/doubtClearingRoutes');
const islAssistRoutes = require('./routes/islAssistRoutes');
const skillDevelopmentRoutes = require('./routes/skillDevelopmentRoutes');
const classController = require('./controllers/classController');

const app = express();
const PORT = process.env.PORT || 8787;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elaris';

const FRONTEND_DIST = path.resolve(__dirname, '../frontend/dist');
const BASE_DIR = path.resolve(__dirname, '..');

// Middlewares
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Connect to MongoDB and seed default records
connectDB().then(() => {
  seedDatabase();
  initPortalSyncScheduler();
});

// ─────────────────────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────────────────────

// System Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    database: 'MongoDB Connected & Active',
    uri: MONGODB_URI.replace(/:([^:@]{1,})@/, ':****@'),
    serverTime: new Date().toISOString(),
  });
});

// Domain routes
app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/bpl', bplRoutes);
app.use('/api/ebooks', ebookRoutes);
app.use('/api/v1/ebooks', ebookRoutes);
app.use('/api/teacher/ebooks', ebookRoutes);
app.use('/api/v1/teacher/ebooks', ebookRoutes);
app.use('/api/ai/chat', aiAssistantRoutes);
app.use('/api/ai', aiAssistantRoutes);
app.use('/api/student/ai-assistant', aiAssistantRoutes);
app.use('/api/v1/student/ai-assistant', aiAssistantRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/v1/student', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/health-wellness', healthWellnessRoutes);
app.use('/api/v1/health-wellness', healthWellnessRoutes);
app.use('/api/food-support', foodNutritionRoutes);
app.use('/api/v1/food-support', foodNutritionRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/v1/transport', transportRoutes);
app.use('/api/career-guidance', careerGuidanceRoutes);
app.use('/api/v1/career-guidance', careerGuidanceRoutes);
app.use('/api/learning-journey', learningJourneyRoutes);
app.use('/api/v1/learning-journey', learningJourneyRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/v1/opportunities', opportunityRoutes);
app.use('/api/student/opportunities', opportunityRoutes);
app.use('/api/v1/student/opportunities', opportunityRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/v1/certificates', certificateRoutes);
app.use('/api/student/certificates', certificateRoutes);
app.use('/api/v1/student/certificates', certificateRoutes);
app.use('/api/teacher/certificates', certificateRoutes);
app.use('/api/v1/teacher/certificates', certificateRoutes);
app.use('/api/teacher/assessments', teacherAssessmentRoutes);
app.use('/api/v1/teacher/assessments', teacherAssessmentRoutes);
app.use('/api/classes/teacher/assessments', teacherAssessmentRoutes);
app.use('/api/teacher/attendance', teacherAttendanceRoutes);
app.use('/api/v1/teacher/attendance', teacherAttendanceRoutes);
app.use('/api/teacher/tutors', tutorRoutes);
app.use('/api/v1/teacher/tutors', tutorRoutes);
app.use('/api/tutors', tutorRoutes);

// Staff Directory & Collaboration Desk Routes
app.use('/api/staff-directory', staffDirectoryRoutes);
app.use('/api/v1/staff-directory', staffDirectoryRoutes);
app.use('/api/teacher/staff-directory', staffDirectoryRoutes);
app.use('/api/v1/teacher/staff-directory', staffDirectoryRoutes);

// Teacher Professional & Other Degree Registration Routes (Templates 1 & 2)
app.use('/api/teacher/registration', teacherRegistrationRoutes);
app.use('/api/v1/teacher/registration', teacherRegistrationRoutes);
app.use('/api/admin/teacher-registrations', teacherRegistrationRoutes);
app.use('/api/v1/admin/teacher-registrations', teacherRegistrationRoutes);

// Teacher Earnings & Payments System
app.use('/api/teacher/earnings', teacherEarningsRoutes);
app.use('/api/v1/teacher/earnings', teacherEarningsRoutes);

// Teacher Student Requests & Classroom Enrollment Management
app.use('/api/teacher/student-requests', teacherStudentRequestsRoutes);
app.use('/api/v1/teacher/student-requests', teacherStudentRequestsRoutes);

// Teacher Test Analytics & Student Progress
app.use('/api/teacher/analytics', teacherAnalyticsRoutes);
app.use('/api/v1/teacher/analytics', teacherAnalyticsRoutes);

// Teacher Study Materials Upload
app.use('/api/teacher/study-materials', teacherStudyMaterialsRoutes);
app.use('/api/v1/teacher/study-materials', teacherStudyMaterialsRoutes);
app.get('/api/student/classroom-materials/:classroomId', require('./controllers/teacherStudyMaterialsController').getStudentClassroomMaterials);

// Teacher Assignment Evaluation (Legacy compatibility)
app.use('/api/teacher/assignment-evaluation', teacherAssignmentEvaluationRoutes);
app.use('/api/v1/teacher/assignment-evaluation', teacherAssignmentEvaluationRoutes);

// Teacher & Student Unified Homework Module (STRICTLY NO MARKS/GRADES)
app.use('/api/teacher/homework', homeworkRoutes);
app.use('/api/v1/teacher/homework', homeworkRoutes);
app.use('/api/student/homework', homeworkRoutes);
app.use('/api/v1/student/homework', homeworkRoutes);

// Teacher Ask ELARIS AI Assistant
app.use('/api/teacher/ai', teacherAiRoutes);
app.use('/api/v1/teacher/ai', teacherAiRoutes);

app.use('/api/admin/finance', adminFinanceRoutes);
app.use('/api/v1/admin/finance', adminFinanceRoutes);

// Education Eligibility Checker for Returning Learners
app.use('/api/returning-learner/eligibility', educationEligibilityRoutes);
app.use('/api/v1/returning-learner/eligibility', educationEligibilityRoutes);
app.use('/api/eligibility', educationEligibilityRoutes);

// My Learning: Personal Reflections, Key Takeaways & Personal Notes
app.use('/api/returning-learner/my-learning', myLearningRoutes);
app.use('/api/v1/returning-learner/my-learning', myLearningRoutes);
app.use('/api/my-learning', myLearningRoutes);

// Government Education Support: Verified Scheme Catalogue, Personal Application Tracker & Saved Schemes
app.use('/api/returning-learner/government-schemes', governmentEducationRoutes);
app.use('/api/v1/returning-learner/government-schemes', governmentEducationRoutes);
app.use('/api/government-schemes', governmentEducationRoutes);

// Financial Assistance: Education Loans, Fee Concessions, Grants, Charitable & CSR Support
app.use('/api/returning-learner/financial-assistance', financialAssistanceRoutes);
app.use('/api/v1/returning-learner/financial-assistance', financialAssistanceRoutes);
app.use('/api/financial-assistance', financialAssistanceRoutes);

// Returning Learner Scholarships & Support (1,000+ Verified Scholarships & Application Tracker)
app.use('/api/returning-learner/scholarships', returningLearnerScholarshipRoutes);
app.use('/api/v1/returning-learner/scholarships', returningLearnerScholarshipRoutes);

// Returning Learner AI Assistant Support
app.use('/api/returning-learner/ai', aiAssistantRoutes);
app.use('/api/v1/returning-learner/ai', aiAssistantRoutes);

// Returning Learner & Teacher Doubt Clearing Module (Two-Way Messaging)
app.use('/api/returning-learner/doubts', doubtClearingRoutes);
app.use('/api/v1/returning-learner/doubts', doubtClearingRoutes);
app.use('/api/teacher/doubts', doubtClearingRoutes);
app.use('/api/v1/teacher/doubts', doubtClearingRoutes);
app.use('/api/doubts', doubtClearingRoutes);

// ISL Assist Dictionary (Read-only separate isl_assist MongoDB connection)
app.use('/api/isl-assist', islAssistRoutes);
app.use('/api/v1/isl-assist', islAssistRoutes);

// Skill Development Learner & Teacher Paid Skill Instruction Routes
app.use('/api/skill-development', skillDevelopmentRoutes);
app.use('/api/v1/skill-development', skillDevelopmentRoutes);

// Direct /api/public-classroom compatibility aliases
app.get('/api/public-classroom', classController.getPublicClassroom);
app.post('/api/public-classroom/meet-url', classController.updateMeetUrl);

// ─────────────────────────────────────────────────────────────
// SERVE STATIC ASSETS & REACT SINGLE PAGE APPLICATION (SPA)
// ─────────────────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(BASE_DIR, 'uploads')));
app.use(express.static(FRONTEND_DIST));
app.use(express.static(BASE_DIR));

// Return structured JSON 404 for unknown API endpoints instead of SPA HTML
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// React SPA Catch-all Route
app.use((req, res) => {
  const reactIndexHtml = path.join(FRONTEND_DIST, 'index.html');
  if (fs.existsSync(reactIndexHtml)) {
    res.sendFile(reactIndexHtml);
  } else {
    res.status(404).send('React frontend build not found. Please run npm run build.');
  }
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`=======================================================`);
  console.log(` ELARIS Full-Stack Platform Active                     `);
  console.log(` URL: http://localhost:${PORT}/                        `);
  console.log(` Database: MongoDB Active (${MONGODB_URI})             `);
  console.log(` Frontend: React 18 + Vite + TypeScript SPA            `);
  console.log(` Backend: Modular Architecture in /backend             `);
  console.log(`=======================================================`);
});

module.exports = { app, server };
