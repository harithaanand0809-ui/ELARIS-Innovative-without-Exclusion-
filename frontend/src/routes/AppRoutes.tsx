import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';

// Layouts
import { StudentLayout } from '../layouts/StudentLayout';
import { TeacherLayout } from '../layouts/TeacherLayout';
import { AdminLayout } from '../layouts/AdminLayout';

// Pages
import { LoginPage } from '../pages/public/LoginPage';
import { NotFoundPage } from '../pages/public/NotFoundPage';
import { ProfileSetupPage } from '../pages/onboarding/ProfileSetupPage';
import { VerifyCertificatePage } from '../pages/public/VerifyCertificatePage';

// Student Pages
import { DashboardPage } from '../pages/student/DashboardPage';
import { PublicClassroomLandingPage } from '../pages/student/PublicClassroomLandingPage';
import { ExploreClassesPage } from '../pages/student/ExploreClassesPage';
import { EBooksPage } from '../pages/student/EBooksPage';
import { StudentAiAssistantPage } from '../pages/student/StudentAiAssistantPage';
import { SettingsPage } from '../pages/student/SettingsPage';
import { BplApplicationWizardPage } from '../pages/student/BplApplicationWizardPage';
import { TeenSafetyPage } from '../pages/student/TeenSafetyPage';
import { StudentCertificatesPage } from '../pages/student/StudentCertificatesPage';

// Teacher Pages
import { TeacherDashboardPage } from '../pages/teacher/TeacherDashboardPage';
import { CreatePublicClassPage } from '../pages/teacher/CreatePublicClassPage';
import { TeacherClassroomViewPage } from '../pages/teacher/TeacherClassroomViewPage';
import { TeacherEbooksPage } from '../pages/teacher/TeacherEbooksPage';
import { TeacherRegistrationPage } from '../pages/teacher/TeacherRegistrationPage';
import { TeacherEarningsPage } from '../pages/teacher/TeacherEarningsPage';
import { TeacherStudentRequestsPage } from '../pages/teacher/TeacherStudentRequestsPage';
import { TeacherTestAnalyticsPage } from '../pages/teacher/TeacherTestAnalyticsPage';
import { TeacherStudyMaterialsPage } from '../pages/teacher/TeacherStudyMaterialsPage';
import { TeacherAssignmentEvaluationPage } from '../pages/teacher/TeacherAssignmentEvaluationPage';
import { TeacherHomeworkPage } from '../pages/teacher/TeacherHomeworkPage';
import { TeacherAiAssistantPage } from '../pages/teacher/TeacherAiAssistantPage';
import { TeacherProfilePage } from '../pages/teacher/TeacherProfilePage';

// Admin Pages
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { UserManagementPage } from '../pages/admin/UserManagementPage';
import { StudentManagementPage } from '../pages/admin/StudentManagementPage';
import { TeacherManagementPage } from '../pages/admin/TeacherManagementPage';
import { TutorManagementPage } from '../pages/admin/TutorManagementPage';
import { ClassroomManagementPage } from '../pages/admin/ClassroomManagementPage';
import { ResourceManagementPage } from '../pages/admin/ResourceManagementPage';
import { EbookManagementPage } from '../pages/admin/EbookManagementPage';
import { ScholarshipAdminPage } from '../pages/admin/ScholarshipAdminPage';
import { BplVerificationPage } from '../pages/admin/BplVerificationPage';
import { SupportSchemesAdminPage } from '../pages/admin/SupportSchemesAdminPage';
import { AttendanceAdminPage } from '../pages/admin/AttendanceAdminPage';
import { AssessmentAdminPage } from '../pages/admin/AssessmentAdminPage';
import { SafetyModerationPage } from '../pages/admin/SafetyModerationPage';
import { CertificateAdminPage } from '../pages/admin/CertificateAdminPage';
import { AiServicesPage } from '../pages/admin/AiServicesPage';
import { NotificationsAdminPage } from '../pages/admin/NotificationsAdminPage';
import { AuditLogsPage } from '../pages/admin/AuditLogsPage';
import { SystemSettingsPage } from '../pages/admin/SystemSettingsPage';
import { MentorManagementPage } from '../pages/admin/MentorManagementPage';
import { ProgressAdminPage } from '../pages/admin/ProgressAdminPage';
import { ReportsAnalyticsPage } from '../pages/admin/ReportsAnalyticsPage';
import { AdminProfilePage } from '../pages/admin/AdminProfilePage';
import { AdminFinancePage } from '../pages/admin/AdminFinancePage';

// Three New Dedicated Portals (Login, Register & Dashboards)
import { ReturningLearnerLayout } from '../pages/returningLearner/ReturningLearnerLayout';
import { ReturningLearnerLoginPage } from '../pages/returningLearner/ReturningLearnerLoginPage';
import { ReturningLearnerRegisterPage } from '../pages/returningLearner/ReturningLearnerRegisterPage';
import { ReturningLearnerDashboardPage } from '../pages/returningLearner/ReturningLearnerDashboardPage';
import { ReturningLearnerPublicClassroomPage } from '../pages/returningLearner/ReturningLearnerPublicClassroomPage';
import { ReturningLearnerPrivateClassroomPage } from '../pages/returningLearner/ReturningLearnerPrivateClassroomPage';
import { ReturningLearnerTutorAssignmentPage } from '../pages/returningLearner/ReturningLearnerTutorAssignmentPage';
import { ReturningLearnerCertificatesPage } from '../pages/returningLearner/ReturningLearnerCertificatesPage';
import { ReturningLearnerTestManagementPage } from '../pages/returningLearner/ReturningLearnerTestManagementPage';
import { ReturningLearnerHomeworkPage } from '../pages/returningLearner/ReturningLearnerHomeworkPage';
import { EducationEligibilityPage } from '../pages/returningLearner/EducationEligibilityPage';
import { MyLearningPage } from '../pages/returningLearner/MyLearningPage';
import { GovernmentEducationSupportPage } from '../pages/returningLearner/GovernmentEducationSupportPage';
import { FinancialAssistancePage } from '../pages/returningLearner/FinancialAssistancePage';
import { ScholarshipsSupportPage } from '../pages/returningLearner/ScholarshipsSupportPage';
import { DoubtClearingPage } from '../pages/returningLearner/DoubtClearingPage';

import { SkillDevelopmentLoginPage } from '../pages/skillDevelopment/SkillDevelopmentLoginPage';
import { SkillDevelopmentRegisterPage } from '../pages/skillDevelopment/SkillDevelopmentRegisterPage';
import { SkillDevelopmentLayout } from '../pages/skillDevelopment/SkillDevelopmentLayout';
import { SkillDevelopmentDashboardPage } from '../pages/skillDevelopment/SkillDevelopmentDashboardPage';
import { SkillPublicClassroomPage, SkillPrivateClassroomPage } from '../pages/skillDevelopment/SkillClassroomsPages';
import { SkillCoursesPage } from '../pages/skillDevelopment/SkillCoursesPage';
import { SkillMyLearningPage } from '../pages/skillDevelopment/SkillMyLearningPage';
import { SkillUpgradePage } from '../pages/skillDevelopment/SkillUpgradePage';
import { SkillPracticePage } from '../pages/skillDevelopment/SkillPracticePage';
import { SkillCertificationsPage } from '../pages/skillDevelopment/SkillCertificationsPage';
import { SkillSchemesPage } from '../pages/skillDevelopment/SkillSchemesPage';
import { SkillJobsPage } from '../pages/skillDevelopment/SkillJobsPage';
import { SkillCareerGuidancePage } from '../pages/skillDevelopment/SkillCareerGuidancePage';
import { SkillResourcesPage } from '../pages/skillDevelopment/SkillResourcesPage';
import { SkillProfilePage, SkillSettingsPage } from '../pages/skillDevelopment/SkillAccountPages';

import { IslLoginPage } from '../pages/islPortal/IslLoginPage';
import { IslRegisterPage } from '../pages/islPortal/IslRegisterPage';
import { IslDashboardPage } from '../pages/islPortal/IslDashboardPage';

const RootRedirect: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (['primary_admin', 'admin', 'moderator'].includes(user.role)) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (user.role === 'teacher') {
    return <Navigate to="/teacher/dashboard" replace />;
  }
  if (user.role === 'returning_learner') {
    return <Navigate to="/returning-learner/dashboard" replace />;
  }
  if (user.role === 'skill_learner') {
    return <Navigate to="/skill-development/dashboard" replace />;
  }
  if (user.role === 'isl_student') {
    return <Navigate to="/isl/dashboard" replace />;
  }
  return <Navigate to="/student/dashboard" replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Dynamic Root Redirect based on authenticated role */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/profile-setup" element={<ProfileSetupPage />} />
      
      {/* PUBLIC VERIFICATION ROUTES */}
      <Route path="/teacher/register" element={<TeacherRegistrationPage />} />
      <Route path="/verify-certificate/:certificateId" element={<VerifyCertificatePage />} />
      <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />
      <Route path="/verify-certificate" element={<VerifyCertificatePage />} />

      {/* STUDENT PORTAL ROUTES (Protected for role: student) */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/student/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="public-classroom" element={<PublicClassroomLandingPage />} />
        <Route path="explore-classes" element={<ExploreClassesPage />} />
        <Route path="ebooks" element={<EBooksPage />} />
        <Route path="bpl-apply" element={<BplApplicationWizardPage />} />
        <Route path="bpl-application" element={<BplApplicationWizardPage />} />
        <Route path="safety" element={<TeenSafetyPage />} />
        <Route path="teen-safety" element={<TeenSafetyPage />} />
        <Route path="certificates" element={<StudentCertificatesPage />} />
        <Route path="e-certificates" element={<StudentCertificatesPage />} />
        <Route path="ai-assistant" element={<StudentAiAssistantPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* TEACHER PORTAL ROUTES (Protected for role: teacher) */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <TeacherLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/teacher/dashboard" replace />} />
        <Route path="dashboard" element={<TeacherDashboardPage />} />
        <Route path="create-class" element={<CreatePublicClassPage />} />
        <Route path="public-classroom" element={<TeacherClassroomViewPage />} />
        <Route path="ebooks" element={<TeacherEbooksPage />} />
        <Route path="verification" element={<TeacherRegistrationPage />} />
        <Route path="verification/teaching-professional" element={<TeacherRegistrationPage defaultTrack="teaching_professional" />} />
        <Route path="verification/other-degree-professional" element={<TeacherRegistrationPage defaultTrack="other_degree_professional" />} />
        <Route path="verification/intern-trainee" element={<TeacherRegistrationPage defaultTrack="intern_trainee" />} />
        <Route path="verification/:track" element={<TeacherRegistrationPage />} />
        <Route path="credentials" element={<TeacherRegistrationPage />} />
        <Route path="credentials/teaching-professional" element={<TeacherRegistrationPage defaultTrack="teaching_professional" />} />
        <Route path="credentials/other-degree-professional" element={<TeacherRegistrationPage defaultTrack="other_degree_professional" />} />
        <Route path="credentials/intern-trainee" element={<TeacherRegistrationPage defaultTrack="intern_trainee" />} />
        <Route path="credentials/:track" element={<TeacherRegistrationPage />} />
        <Route path="profile" element={<TeacherProfilePage />} />
        <Route path="settings" element={<TeacherProfilePage />} />
        <Route path="earnings" element={<TeacherEarningsPage />} />
        <Route path="payments" element={<TeacherEarningsPage />} />
        <Route path="student-requests" element={<TeacherStudentRequestsPage />} />
        <Route path="requests" element={<TeacherStudentRequestsPage />} />
        <Route path="test-analytics" element={<TeacherTestAnalyticsPage />} />
        <Route path="analytics" element={<TeacherTestAnalyticsPage />} />
        <Route path="student-progress" element={<TeacherTestAnalyticsPage />} />
        <Route path="study-materials" element={<TeacherStudyMaterialsPage />} />
        <Route path="upload-study-materials" element={<TeacherStudyMaterialsPage />} />
        <Route path="homework" element={<TeacherHomeworkPage />} />
        <Route path="assign-homework" element={<TeacherHomeworkPage />} />
        <Route path="assignment-evaluation" element={<TeacherHomeworkPage />} />
        <Route path="ai-assistant" element={<TeacherAiAssistantPage />} />
        <Route path="ai" element={<TeacherAiAssistantPage />} />
        <Route path="ask-ai" element={<TeacherAiAssistantPage />} />
        <Route path="assignments" element={<TeacherHomeworkPage />} />
      </Route>

      {/* ADMIN PORTAL ROUTES (Protected for roles: primary_admin, admin, moderator) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['primary_admin', 'admin', 'moderator']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="users" element={<UserManagementPage />} />
        <Route path="students" element={<StudentManagementPage />} />
        <Route path="teachers" element={<TeacherManagementPage />} />
        <Route path="tutors" element={<TutorManagementPage />} />
        <Route path="mentors" element={<MentorManagementPage />} />
        <Route path="classrooms" element={<ClassroomManagementPage />} />
        <Route path="resources" element={<ResourceManagementPage />} />
        <Route path="ebooks" element={<EbookManagementPage />} />
        <Route path="progress" element={<ProgressAdminPage />} />
        <Route path="reports" element={<ReportsAnalyticsPage />} />
        <Route path="profile" element={<AdminProfilePage />} />
        <Route path="scholarships" element={<ScholarshipAdminPage />} />
        <Route path="bpl" element={<BplVerificationPage />} />
        <Route path="support" element={<SupportSchemesAdminPage />} />
        <Route path="attendance" element={<AttendanceAdminPage />} />
        <Route path="assessments" element={<AssessmentAdminPage />} />
        <Route path="safety" element={<SafetyModerationPage />} />
        <Route path="anonymous" element={<SafetyModerationPage />} />
        <Route path="certificates" element={<CertificateAdminPage />} />
        <Route path="ai-services" element={<AiServicesPage />} />
        <Route path="notifications" element={<NotificationsAdminPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="finance" element={<AdminFinancePage />} />
        <Route path="settings" element={<SystemSettingsPage />} />
      </Route>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. RETURNING LEARNER PORTAL ROUTES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Route path="/returning-learner/login" element={<ReturningLearnerLoginPage />} />
      <Route path="/returning-learner/register" element={<ReturningLearnerRegisterPage />} />
      <Route
        path="/returning-learner"
        element={
          <ProtectedRoute allowedRoles={['returning_learner', 'primary_admin', 'admin']}>
            <ReturningLearnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/returning-learner/dashboard" replace />} />
        <Route path="dashboard" element={<ReturningLearnerDashboardPage />} />
        <Route path="public-classroom" element={<ReturningLearnerPublicClassroomPage />} />
        <Route path="private-classroom" element={<ReturningLearnerPrivateClassroomPage />} />
        <Route path="tutor-assignment" element={<ReturningLearnerTutorAssignmentPage />} />
        <Route path="certificates" element={<ReturningLearnerCertificatesPage />} />
        <Route path="education-eligibility" element={<EducationEligibilityPage />} />
        <Route path="eligibility" element={<EducationEligibilityPage />} />
        <Route path="tests" element={<ReturningLearnerTestManagementPage />} />
        <Route path="test-management" element={<ReturningLearnerTestManagementPage />} />
        <Route path="homework" element={<ReturningLearnerHomeworkPage />} />
        <Route path="homework-management" element={<ReturningLearnerHomeworkPage />} />
        <Route path="my-learning" element={<MyLearningPage />} />
        <Route path="learning" element={<MyLearningPage />} />
        <Route path="government-support" element={<GovernmentEducationSupportPage />} />
        <Route path="government-education-support" element={<GovernmentEducationSupportPage />} />
        <Route path="financial-assistance" element={<FinancialAssistancePage />} />
        <Route path="assistance" element={<FinancialAssistancePage />} />
        <Route path="scholarships" element={<ScholarshipsSupportPage />} />
        <Route path="scholarships-support" element={<ScholarshipsSupportPage />} />
        <Route path="doubts" element={<DoubtClearingPage />} />
        <Route path="doubt-clearing" element={<DoubtClearingPage />} />
      </Route>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. SKILL DEVELOPMENT PORTAL ROUTES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Route path="/skill-development/login" element={<SkillDevelopmentLoginPage />} />
      <Route path="/skill-development/register" element={<SkillDevelopmentRegisterPage />} />
      <Route
        path="/skill-development"
        element={
          <ProtectedRoute allowedRoles={['skill_learner', 'primary_admin', 'admin']}>
            <SkillDevelopmentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/skill-development/dashboard" replace />} />
        <Route path="dashboard" element={<SkillDevelopmentDashboardPage />} />
        <Route path="public-classroom" element={<SkillPublicClassroomPage />} />
        <Route path="private-classroom" element={<SkillPrivateClassroomPage />} />
        <Route path="skill-courses" element={<SkillCoursesPage />} />
        <Route path="my-learning" element={<SkillMyLearningPage />} />
        <Route path="upgrade-skills" element={<SkillUpgradePage />} />
        <Route path="practice" element={<SkillPracticePage />} />
        <Route path="certifications" element={<SkillCertificationsPage />} />
        <Route path="schemes" element={<SkillSchemesPage />} />
        <Route path="jobs" element={<SkillJobsPage />} />
        <Route path="career-guidance" element={<SkillCareerGuidancePage />} />
        <Route path="resources" element={<SkillResourcesPage />} />
        <Route path="profile" element={<SkillProfilePage />} />
        <Route path="settings" element={<SkillSettingsPage />} />
      </Route>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. ISL (INDIAN SIGN LANGUAGE) PORTAL ROUTES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Route path="/isl/login" element={<IslLoginPage />} />
      <Route path="/isl/register" element={<IslRegisterPage />} />
      <Route
        path="/isl/dashboard"
        element={
          <ProtectedRoute allowedRoles={['isl_student', 'primary_admin', 'admin']}>
            <IslDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="/isl" element={<Navigate to="/isl/dashboard" replace />} />

      {/* 404 NOT FOUND */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
