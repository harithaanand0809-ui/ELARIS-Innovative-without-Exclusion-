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

      {/* 404 NOT FOUND */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
