import api from './api';
import {
  StudentItem,
  StudentStats,
  StudentDetailsResponse,
  CreateStudentPayload,
  UpdateStudentPayload,
} from '../types';

export interface AdminStats {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalTutors: number;
  totalMentors: number;
  activeClassrooms: number;
  publicClasses: number;
  privateClasses: number;
  totalScholarships: number;
  verifiedScholarships: number;
  pendingBpl: number;
  pendingSafety: number;
  pendingTutors: number;
}

export interface AdminOverviewResponse {
  success: boolean;
  stats: AdminStats;
  recentActivity: any[];
}

export const adminService = {
  // 1. Dashboard
  getDashboardOverview: async () => {
    const res = await api.get<AdminOverviewResponse>('/v1/admin/dashboard/overview');
    return res.data;
  },

  getUserAnalytics: async () => {
    const res = await api.get<{ success: boolean; roles: any[]; statuses: any[] }>('/v1/admin/dashboard/user-analytics');
    return res.data;
  },

  // 2. Users
  getUsers: async (params?: { role?: string; status?: string; q?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; users: any[]; total: number }>('/v1/admin/users', { params });
    return res.data;
  },

  getUserDetails: async (id: string) => {
    const res = await api.get<{ success: boolean; user: any }>('/v1/admin/users/' + id);
    return res.data.user;
  },

  updateUserStatus: async (id: string, status: string, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; user: any }>('/v1/admin/users/' + id + '/status', { status, reason });
    return res.data;
  },

  updateUserVerification: async (id: string, verificationStatus: string, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; user: any }>('/v1/admin/users/' + id + '/verification', { verificationStatus, reason });
    return res.data;
  },

  createAdminUser: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; user: any }>('/v1/admin/users/create-admin', data);
    return res.data;
  },

  approveUserRegistration: async (id: string, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; user: any }>('/v1/admin/users/' + id + '/approve', { reason });
    return res.data;
  },

  rejectUserRegistration: async (id: string, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; user: any }>('/v1/admin/users/' + id + '/reject', { reason });
    return res.data;
  },

  adminResetPassword: async (id: string, newPassword: string, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string }>('/v1/admin/users/' + id + '/reset-password', { newPassword, reason });
    return res.data;
  },

  updateUserProfile: async (id: string, updates: any) => {
    const res = await api.patch<{ success: boolean; message: string; user: any }>('/v1/admin/users/' + id + '/profile', updates);
    return res.data;
  },

  // 2.5. Dedicated Student Management
  getStudents: async (params?: {
    q?: string;
    status?: string;
    verification?: string;
    bpl?: string;
    academicYear?: string;
  }) => {
    const res = await api.get<{
      success: boolean;
      students: StudentItem[];
      total: number;
      stats: StudentStats;
    }>('/v1/admin/students', { params });
    return res.data;
  },

  getStudentDetails: async (id: string) => {
    const res = await api.get<StudentDetailsResponse>('/v1/admin/students/' + id);
    return res.data;
  },

  createStudent: async (data: CreateStudentPayload) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      student: StudentItem;
    }>('/v1/admin/students', data);
    return res.data;
  },

  updateStudentStatus: async (id: string, status: string, reason?: string) => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      student: StudentItem;
    }>('/v1/admin/students/' + id + '/status', { status, reason });
    return res.data;
  },

  updateStudentVerification: async (id: string, verificationStatus: string, reason?: string) => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      student: StudentItem;
    }>('/v1/admin/students/' + id + '/verification', { verificationStatus, reason });
    return res.data;
  },

  updateStudentProfile: async (id: string, updates: UpdateStudentPayload) => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      student: StudentItem;
    }>('/v1/admin/students/' + id + '/profile', updates);
    return res.data;
  },

  deleteStudent: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/v1/admin/students/' + id);
    return res.data;
  },

  // 3. Teachers, Tutors, Mentors
  getTeachers: async () => {
    const res = await api.get<{ success: boolean; teachers: any[] }>('/v1/admin/teachers');
    return res.data.teachers;
  },

  getTutors: async () => {
    const res = await api.get<{ success: boolean; tutors: any[]; platformTutors: any[]; requests: any[] }>('/v1/admin/tutors');
    return res.data;
  },

  updateTutorVerification: async (id: string, isVerified: boolean, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string }>('/v1/admin/tutors/' + id + '/verification', { isVerified, reason });
    return res.data;
  },

  getMentors: async () => {
    const res = await api.get<{ success: boolean; mentors: any[] }>('/v1/admin/mentors');
    return res.data.mentors;
  },

  // 4. Classrooms
  getClassrooms: async () => {
    const res = await api.get<{ success: boolean; publicClasses: any[]; privateClasses: any[] }>('/v1/admin/classrooms');
    return res.data;
  },

  updateClassroomStatus: async (id: string, status: string, type: 'public' | 'private' = 'public', reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string }>('/v1/admin/classrooms/' + id + '/status', { status, type, reason });
    return res.data;
  },

  // 5. Resources
  getResources: async () => {
    const res = await api.get<{ success: boolean; resources: any[] }>('/v1/admin/resources');
    return res.data.resources;
  },

  createResource: async (data: { title: string; subject: string; fileSize?: string; resourceType?: string; downloadUrl?: string }) => {
    const res = await api.post<{ success: boolean; message: string; resource: any }>('/v1/admin/resources', data);
    return res.data;
  },

  deleteResource: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/v1/admin/resources/' + id);
    return res.data;
  },

  // 6. Scholarships
  getScholarships: async (params?: { search?: string; category?: string; sector?: string; isVerified?: boolean; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; scholarships: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/scholarships', { params });
    return res.data;
  },

  getScholarshipAnalytics: async () => {
    const res = await api.get<{
      success: boolean;
      analytics: {
        totalScholarships: number;
        verifiedScholarships: number;
        openScholarships: number;
        expiringSoon: number;
        studentTrackersActive: number;
        sectors: { name: string; count: number }[];
        categories: { name: string; count: number }[];
};
    }>('/v1/admin/scholarships/analytics');
    return res.data?.analytics;
  },

  createScholarship: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; scholarship: any }>('/v1/admin/scholarships', data);
    return res.data;
  },

  updateScholarship: async (id: string, data: any) => {
    const res = await api.patch<{ success: boolean; message: string; scholarship: any }>('/v1/admin/scholarships/' + id, data);
    return res.data;
  },

  deleteScholarship: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/v1/admin/scholarships/' + id);
    return res.data;
  },

  importScholarshipsCsv: async (scholarships: any[]) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      importedCount: number;
      updatedCount: number;
      skippedCount: number;
      errors?: string[];
    }>('/v1/admin/scholarships/import', { scholarships });
    return res.data;
  },

  updateScholarshipVerification: async (id: string, isVerified: boolean, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; scholarship: any }>('/v1/admin/scholarships/' + id + '/verification', { isVerified, reason });
    return res.data;
  },

  // 7. BPL Verification Management
  getBplApplications: async (params?: {
    status?: string;
    department?: string;
    academicYear?: string;
    q?: string;
  }) => {
    const res = await api.get<{
      success: boolean;
      applications: any[];
      stats?: {
        total: number;
        pending: number;
        under_review: number;
        approved: number;
        rejected: number;
        more_info: number;
};
    }>('/v1/admin/bpl/applications', { params });
    return res.data;
  },

  getBplApplicationById: async (id: string) => {
    const res = await api.get<{ success: boolean; application: any }>(`/v1/admin/bpl/applications/${id}`);
    return res.data;
  },

  approveBplApplication: async (id: string, notes?: string) => {
    const res = await api.put<{ success: boolean; message: string; record: any }>(
      `/v1/admin/bpl/applications/${id}/approve`,
      { notes }
    );
    return res.data;
  },

  rejectBplApplication: async (id: string, reason: string, notes?: string) => {
    const res = await api.put<{ success: boolean; message: string; record: any }>(
      `/v1/admin/bpl/applications/${id}/reject`,
      { reason, notes }
    );
    return res.data;
  },

  requestResubmissionBplApplication: async (id: string, requestedDocuments: string, notes?: string) => {
    const res = await api.put<{ success: boolean; message: string; record: any }>(
      `/v1/admin/bpl/applications/${id}/request-resubmission`,
      { requestedDocuments, notes }
    );
    return res.data;
  },

  reviewBplApplication: async (id: string, status: string, reason?: string, annualIncome?: number, requestedDocuments?: string) => {
    const res = await api.patch<{ success: boolean; message: string; record: any }>(
      `/v1/admin/bpl/applications/${id}/review`,
      { status, reason, annualIncome, requestedDocuments }
    );
    return res.data;
  },

  // 8. Support Schemes & Health Wellness
  getSupportProgrammes: async () => {
    const res = await api.get<{ success: boolean; programmes: any[]; requests: any[] }>('/v1/admin/support/programmes');
    return res.data;
  },

  updateSupportRequestStatus: async (id: string, status: string, notes?: string) => {
    const res = await api.patch<{ success: boolean; message: string; request: any }>('/v1/admin/support/requests/' + id + '/status', { status, notes });
    return res.data;
  },

  // Health & Wellness Schemes (1000+ Explorer Management)
  getHealthWellnessAnalytics: async () => {
    const res = await api.get<{
      success: boolean;
      analytics: {
        totalSchemes: number;
        verifiedSchemes: number;
        openSchemes: number;
        totalRequests: number;
        pendingRequests: number;
        approvedRequests: number;
        sectors: { name: string; count: number }[];
        categories: { name: string; count: number }[];
};
    }>('/v1/admin/health-wellness/analytics');
    return res.data?.analytics;
  },

  getHealthWellnessSchemes: async (params?: { search?: string; category?: string; sector?: string; isVerified?: boolean; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; schemes: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/health-wellness/schemes', { params });
    return res.data;
  },

  createHealthWellnessScheme: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; scheme: any }>('/v1/admin/health-wellness/schemes', data);
    return res.data;
  },

  updateHealthWellnessScheme: async (schemeId: string, data: any) => {
    const res = await api.put<{ success: boolean; message: string; scheme: any }>('/v1/admin/health-wellness/schemes/' + schemeId, data);
    return res.data;
  },

  deleteHealthWellnessScheme: async (schemeId: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/v1/admin/health-wellness/schemes/' + schemeId);
    return res.data;
  },

  updateHealthWellnessSchemeStatus: async (schemeId: string, status: { isVerified?: boolean; verificationStatus?: string; publicationStatus?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; scheme: any }>('/v1/admin/health-wellness/schemes/' + schemeId + '/status', status);
    return res.data;
  },

  importHealthWellnessSchemesCsv: async (schemes: any[]) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      importedCount: number;
      updatedCount: number;
      skippedCount: number;
      errors?: string[];
    }>('/v1/admin/health-wellness/import', { schemes });
    return res.data;
  },

  getAdminWelfareRequests: async (params?: { status?: string; urgencyLevel?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; requests: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/welfare-requests', { params });
    return res.data;
  },

  updateAdminWelfareRequestStatus: async (requestId: string, data: { status?: string; requestStatus?: string; adminRemarks?: string; requiredFollowup?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; request: any }>('/v1/admin/welfare-requests/' + requestId + '/status', data);
    return res.data;
  },

  // 8.5. Campus Food & Nutrition Management (1,000+ Scheme Explorer)
  getFoodNutritionAnalytics: async () => {
    const res = await api.get<{
      success: boolean;
      analytics: {
        totalSchemes: number;
        verifiedSchemes: number;
        activeRequests: number;
        approvedRequests: number;
        categoryBreakdown: { category: string; count: number }[];
};
    }>('/v1/admin/food-support/analytics');
    return res.data?.analytics;
  },

  getFoodNutritionSchemes: async (params?: { search?: string; category?: string; providerType?: string; isVerified?: boolean; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; schemes: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/food-support/schemes', { params });
    return res.data;
  },

  createFoodNutritionScheme: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; scheme: any }>('/v1/admin/food-support/schemes', data);
    return res.data;
  },

  updateFoodNutritionScheme: async (schemeId: string, data: any) => {
    const res = await api.put<{ success: boolean; message: string; scheme: any }>('/v1/admin/food-support/schemes/' + schemeId, data);
    return res.data;
  },

  deleteFoodNutritionScheme: async (schemeId: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/v1/admin/food-support/schemes/' + schemeId);
    return res.data;
  },

  updateFoodNutritionSchemeStatus: async (schemeId: string, status: { isVerified?: boolean; verificationStatus?: string; publicationStatus?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; scheme: any }>('/v1/admin/food-support/schemes/' + schemeId + '/status', status);
    return res.data;
  },

  importFoodNutritionSchemesCsv: async (schemes: any[]) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      importedCount: number;
      duplicateCount: number;
      errors?: string[];
    }>('/v1/admin/food-support/import', { schemes });
    return res.data;
  },

  getAdminFoodSupportRequests: async (params?: { status?: string; urgencyLevel?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; requests: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/food-support/requests', { params });
    return res.data;
  },

  updateAdminFoodSupportRequestStatus: async (requestId: string, data: { status?: string; requestStatus?: string; adminRemarks?: string; requiredFollowup?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; request: any }>('/v1/admin/food-support/requests/' + requestId + '/status', data);
    return res.data;
  },

  // 8.6. Student Transport Concessions & Travel Passes Management
  getTransportAnalytics: async () => {
    const res = await api.get<{
      success: boolean;
      analytics: {
        totalSchemes: number;
        freeSchemes: number;
        tnSchemes: number;
        subsidizedSchemes: number;
        activeApplications: number;
        approvedApplications: number;
        categoryBreakdown: { category: string; count: number }[];
};
    }>('/v1/admin/transport/analytics');
    return res.data?.analytics;
  },

  getTransportSchemes: async (params?: { search?: string; category?: string; state?: string; isFree?: boolean; isVerified?: boolean; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; schemes: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/transport/schemes', { params });
    return res.data;
  },

  createTransportScheme: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; scheme: any }>('/v1/admin/transport/schemes', data);
    return res.data;
  },

  updateTransportScheme: async (schemeId: string, data: any) => {
    const res = await api.put<{ success: boolean; message: string; scheme: any }>('/v1/admin/transport/schemes/' + schemeId, data);
    return res.data;
  },

  deleteTransportScheme: async (schemeId: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/v1/admin/transport/schemes/' + schemeId);
    return res.data;
  },

  updateTransportSchemeStatus: async (schemeId: string, status: { isVerified?: boolean; verificationStatus?: string; publicationStatus?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; scheme: any }>('/v1/admin/transport/schemes/' + schemeId + '/status', status);
    return res.data;
  },

  importTransportSchemesCsv: async (schemes: any[]) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      importedCount: number;
      duplicateCount: number;
      errors?: string[];
    }>('/v1/admin/transport/import', { schemes });
    return res.data;
  },

  getAdminTransportApplications: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; applications: any[]; total?: number; page?: number; totalPages?: number }>('/v1/admin/transport/applications', { params });
    return res.data;
  },

  updateAdminTransportApplicationStatus: async (applicationId: string, data: { status?: string; applicationStatus?: string; adminRemarks?: string; requiredFollowup?: string; validityPeriod?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; application: any }>('/v1/admin/transport/applications/' + applicationId + '/status', data);
    return res.data;
  },

  // 9. Attendance
  getAttendanceRecords: async () => {
    const res = await api.get<{ success: boolean; records: any[] }>('/v1/admin/attendance');
    return res.data.records;
  },

  correctAttendance: async (id: string, status: string, reason: string) => {
    const res = await api.patch<{ success: boolean; message: string; record: any }>('/v1/admin/attendance/' + id + '/correction', { status, reason });
    return res.data;
  },

  // 10. Assessments
  getAssessments: async () => {
    const res = await api.get<{ success: boolean; assessments: any[]; submissions: any[] }>('/v1/admin/assessments');
    return res.data;
  },

  // 11. Safety & Moderation
  getSafetyReports: async () => {
    const res = await api.get<{ success: boolean; reports: any[] }>('/v1/admin/safety/reports');
    return res.data.reports;
  },

  updateSafetyReportStatus: async (
    id: string,
    status: string,
    adminNotes?: string,
    assignedTo?: string,
    resolutionSummary?: string,
    actionNote?: string
  ) => {
    const res = await api.patch<{ success: boolean; message: string; report: any }>(
      '/v1/admin/safety/reports/' + id + '/status',
      { status, adminNotes, assignedTo, resolutionSummary, actionNote }
    );
    return res.data;
  },

  // 12. Anonymous Messages & Emergency Reports
  getAnonymousMessages: async (params?: any) => {
    const res = await api.get<{ success: boolean; messages: any[]; reports: any[] }>('/admin/anonymous-messages', { params });
    return res.data.reports || res.data.messages || [];
  },

  getLiveEmergencyAlerts: async () => {
    const res = await api.get<{ success: boolean; count: number; unacknowledgedCount: number; alerts: any[] }>('/admin/anonymous-messages/emergencies');
    return res.data;
  },

  acknowledgeEmergencyAlert: async (id: string) => {
    const res = await api.patch('/admin/anonymous-messages/' + id + '/acknowledge');
    return res.data;
  },

  assignAnonymousReport: async (id: string, payload: { mentorName: string; mentorId?: string; notes?: string }) => {
    const res = await api.patch('/admin/anonymous-messages/' + id + '/assign', payload);
    return res.data;
  },

  replyAnonymousMessage: async (id: string, payload: any) => {
    const body = typeof payload === 'string' ? { replyText: payload } : payload;
    const res = await api.post('/admin/anonymous-messages/' + id + '/reply', body);
    return res.data;
  },

  addReportInternalNote: async (id: string, note: string) => {
    const res = await api.post('/admin/anonymous-messages/' + id + '/notes', { note });
    return res.data;
  },

  escalateAnonymousReport: async (id: string, payload: { escalateTo?: string; reason?: string }) => {
    const res = await api.patch('/admin/anonymous-messages/' + id + '/escalate', payload);
    return res.data;
  },

  resolveAnonymousReport: async (id: string, payload: { resolutionSummary: string; finalStatus?: string }) => {
    const res = await api.patch('/admin/anonymous-messages/' + id + '/resolve', payload);
    return res.data;
  },

  // 13. Certificates
  getCertificates: async (params?: { category?: string; status?: string; search?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; certificates: any[]; analytics: any; pagination: any }>('/v1/admin/certificates', { params });
    return {
      certificates: res.data?.certificates || [],
      analytics: res.data?.analytics || {
        totalIssued: 0,
        validCount: 0,
        revokedCount: 0,
        publicClassroomCount: 0,
        privateClassroomCount: 0,
        courseCompletionCount: 0,
        assessmentCount: 0,
        workshopCount: 0,
        specialAchievementCount: 0,
        topRankersCount: 0,
      },
      pagination: res.data?.pagination || { total: 0, page: 1, pages: 1 }
    };
  },

  issueCertificate: async (certData: any) => {
    const res = await api.post<{ success: boolean; message: string; certificate: any }>('/v1/admin/certificates/issue', certData);
    return res.data;
  },

  revokeCertificate: async (id: string, reason: string) => {
    const res = await api.patch<{ success: boolean; message: string; certificate: any }>('/v1/admin/certificates/' + id + '/revoke', { reason });
    return res.data;
  },

  reissueCertificate: async (id: string, remarks?: string) => {
    const res = await api.post<{ success: boolean; message: string; certificate: any }>('/v1/admin/certificates/' + id + '/reissue', { remarks });
    return res.data;
  },

  reviewCertificateRequest: async (requestId: string, action: 'APPROVE' | 'REJECT', feedback?: string) => {
    const res = await api.post<{ success: boolean; message: string; certificate?: any; request?: any }>('/v1/admin/certificates/requests/' + requestId + '/review', { action, feedback });
    return res.data;
  },

  getCertificateRequests: async () => {
    const res = await api.get<{ success: boolean; requests: any[] }>('/teacher/certificates/requests');
    return res.data?.requests || [];
  },

  // 14. AI Services Health
  getAiServicesHealth: async () => {
    const res = await api.get<{ success: boolean; services: any[] }>('/v1/admin/ai-services/health');
    return res.data.services;
  },

  // 15. Notifications & Announcements
  getAnnouncements: async () => {
    const res = await api.get<{ success: boolean; announcements: any[] }>('/v1/admin/notifications');
    return res.data.announcements;
  },

  broadcastAnnouncement: async (data: { title: string; message: string; targetRole?: string }) => {
    const res = await api.post<{ success: boolean; message: string; count: number }>('/v1/admin/notifications/announcements', data);
    return res.data;
  },

  // 16. Audit Logs
  getAuditLogs: async () => {
    const res = await api.get<{ success: boolean; logs: any[] }>('/v1/admin/audit-logs');
    return res.data.logs;
  },

  // 17. System Settings
  getSystemSettings: async () => {
    const res = await api.get<{ success: boolean; settings: any }>('/v1/admin/settings');
    return res.data.settings;
  },

  updateSystemSettings: async (data: any) => {
    const res = await api.patch<{ success: boolean; message: string; settings: any }>('/v1/admin/settings', data);
    return res.data;
  },

  // 18. Mentor Verification
  updateMentorVerification: async (id: string, verificationStatus: string, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; mentor: any }>('/v1/admin/mentors/' + id + '/verification', { verificationStatus, reason });
    return res.data;
  },

  // 19. Student Progress Analytics
  getStudentProgressOverview: async () => {
    const res = await api.get<{ success: boolean; metrics: any; recentProgress: any[] }>('/v1/admin/progress/overview');
    return res.data;
  },

  // 20. Reports & Analytics Summary
  getReportsSummary: async () => {
    const res = await api.get<{ success: boolean; summary: any }>('/v1/admin/reports/summary');
    return res.data?.summary;
  },

  // 21. Admin Profile Operations
  getAdminProfile: async () => {
    const res = await api.get<{ success: boolean; admin: any }>('/v1/admin/profile');
    return res.data?.admin;
  },

  updateAdminProfile: async (data: { name?: string; phone?: string; department?: string; designation?: string; institution?: string; avatar?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; admin: any }>('/v1/admin/profile', data);
    return res.data;
  },

  uploadAdminAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await api.post<{ success: boolean; avatarUrl: string; message: string; admin: any }>(
      '/v1/admin/profile/avatar',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return res.data;
  },

  changeAdminPassword: async (data: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    const res = await api.post<{ success: boolean; message: string }>('/v1/admin/profile/change-password', data);
    return res.data;
  },
  // 22. Career Guidance & Inclusive Pathways Management
  getCareerAnalytics: async () => {
    const res = await api.get<{
      success: boolean;
      totalCareers: number;
      publishedCount: number;
      categoriesCount: number;
      totalPlans: number;
      topSaved: any[];
    }>('/career-guidance/admin/analytics');
    return res.data;
  },

  getAdminCareers: async (params?: { search?: string; category?: string; page?: number; limit?: number }) => {
    const res = await api.get<{
      success: boolean;
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      careers: any[];
    }>('/career-guidance/admin/careers', { params });
    return res.data;
  },

  createAdminCareer: async (data: any) => {
    const res = await api.post<{ success: boolean; career: any }>('/career-guidance/admin/careers', data);
    return res.data;
  },

  updateAdminCareer: async (id: string, data: any) => {
    const res = await api.put<{ success: boolean; career: any }>('/career-guidance/admin/careers/' + id, data);
    return res.data;
  },

  updateCareerStatus: async (id: string, publicationStatus: string) => {
    const res = await api.patch<{ success: boolean; career: any }>(
      '/career-guidance/admin/careers/' + id + '/status',
      { publicationStatus }
    );
    return res.data;
  },

  // 23. Internship & Job Opportunities Management
  getOpportunityAnalytics: async () => {
    const res = await api.get<{
      success: boolean;
      totalOpportunities: number;
      tamilNaduCount: number;
      publishedCount: number;
      totalApplications: number;
      totalCompanies: number;
      recentApplications: any[];
    }>('/opportunities/admin/analytics');
    return res.data;
  },

  getAdminOpportunities: async (params?: { search?: string; type?: string; page?: number; limit?: number }) => {
    const res = await api.get<{
      success: boolean;
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      opportunities: any[];
    }>('/opportunities/admin/opportunities', { params });
    return res.data;
  },

  createAdminOpportunity: async (data: any) => {
    const res = await api.post<{ success: boolean; opportunity: any }>('/opportunities/admin/opportunities', data);
    return res.data;
  },

  updateAdminOpportunity: async (id: string, data: any) => {
    const res = await api.put<{ success: boolean; opportunity: any }>('/opportunities/admin/opportunities/' + id, data);
    return res.data;
  },

  updateOpportunityStatus: async (id: string, publicationStatus: string) => {
    const res = await api.patch<{ success: boolean; opportunity: any }>(
      '/opportunities/admin/opportunities/' + id + '/status',
      { publicationStatus }
    );
    return res.data;
  },

  bulkImportOpportunities: async (opportunities: any[]) => {
    const res = await api.post<{ success: boolean; message: string; insertedCount: number }>(
      '/opportunities/admin/opportunities/bulk-import',
      { opportunities }
    );
    return res.data;
  },

  getAdminOpportunityApplications: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get<{
      success: boolean;
      total: number;
      applications: any[];
    }>('/opportunities/admin/applications', { params });
    return res.data;
  },
};
