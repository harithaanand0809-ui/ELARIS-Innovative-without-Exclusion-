import api from './api';

export interface AnonymousReport {
  id: string;
  referenceId: string;
  studentId: string;
  isAnonymous: boolean;
  category: string;
  classroom: string;
  classroomId?: string;
  location?: string;
  priority: 'Normal' | 'Medium' | 'High' | 'Critical';
  isEmergency: boolean;
  urgentAssistanceRequested: boolean;
  requestMentorFollowUp: boolean;
  content: string;
  evidenceFiles?: Array<{ name: string; url: string; fileType: string }>;
  status:
    | 'New Report'
    | 'Under Review'
    | 'Assigned to Mentor'
    | 'Action in Progress'
    | 'Awaiting Student Follow-up'
    | 'Resolved'
    | 'Closed';
  assignedTo: string;
  assignedMentor?: string;
  assignedMentorId?: string;
  assignedAdmin?: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  isAcknowledged: boolean;
  responseTimerStart?: string;
  elapsedSeconds?: number;
  elapsedMinutes?: number;
  mentorResponse?: string;
  resolutionSummary?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  escalationLevel?: number;
  escalatedTo?: string;
  escalatedAt?: string;
  internalNotes?: Array<{ note: string; recordedBy: string; recordedAt: string }>;
  actionHistory?: Array<{ action: string; performedBy: string; notes: string; timestamp: string }>;
  messages?: Array<{ id: string; senderRole: 'student' | 'admin' | 'mentor'; senderName: string; text: string; timestamp: string }>;
  createdAt: string;
  updatedAt: string;
}

export const anonymousReportService = {
  // Student Operations
  submitReport: async (payload: {
    category: string;
    content: string;
    classroom?: string;
    classroomId?: string;
    location?: string;
    priority?: string;
    isEmergency?: boolean;
    urgentAssistanceRequested?: boolean;
    requestMentorFollowUp?: boolean;
    evidenceFiles?: Array<{ name: string; url: string }>;
  }) => {
    const res = await api.post<{ success: boolean; message: string; referenceId: string; report: AnonymousReport }>(
      '/student/anonymous-messages',
      payload
    );
    return res.data;
  },

  getStudentReports: async () => {
    const res = await api.get<{ success: boolean; messages: AnonymousReport[]; reports: AnonymousReport[] }>(
      '/student/anonymous-messages'
    );
    return res.data.reports || res.data.messages || [];
  },

  getReportDetails: async (id: string) => {
    const res = await api.get<{ success: boolean; report: AnonymousReport }>(`/student/anonymous-messages/${id}`);
    return res.data.report;
  },

  sendFollowUpMessage: async (id: string, messageText: string) => {
    const res = await api.post<{ success: boolean; message: string; report: AnonymousReport; newMessage: any }>(
      `/student/anonymous-messages/${id}/follow-up`,
      { messageText }
    );
    return res.data;
  },

  // Admin / Moderator Operations
  getAdminReports: async (params?: { category?: string; priority?: string; status?: string; search?: string }) => {
    const res = await api.get<{ success: boolean; messages: AnonymousReport[]; reports: AnonymousReport[] }>(
      '/admin/anonymous-messages',
      { params }
    );
    return res.data.reports || res.data.messages || [];
  },

  getAdminReportDetails: async (id: string) => {
    const res = await api.get<{ success: boolean; report: AnonymousReport }>(`/admin/anonymous-messages/${id}`);
    return res.data.report;
  },

  getLiveEmergencyAlerts: async () => {
    const res = await api.get<{
      success: boolean;
      count: number;
      unacknowledgedCount: number;
      alerts: AnonymousReport[];
    }>('/admin/anonymous-messages/emergencies');
    return res.data;
  },

  acknowledgeAlert: async (id: string) => {
    const res = await api.patch<{ success: boolean; message: string; report: AnonymousReport }>(
      `/admin/anonymous-messages/${id}/acknowledge`
    );
    return res.data;
  },

  assignReport: async (id: string, payload: { mentorName: string; mentorId?: string; notes?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; report: AnonymousReport }>(
      `/admin/anonymous-messages/${id}/assign`,
      payload
    );
    return res.data;
  },

  replyToReport: async (id: string, payload: { replyText: string; markStatus?: string }) => {
    const res = await api.post<{ success: boolean; message: string; report: AnonymousReport; newMessage: any }>(
      `/admin/anonymous-messages/${id}/reply`,
      payload
    );
    return res.data;
  },

  addInternalNote: async (id: string, note: string) => {
    const res = await api.post<{ success: boolean; message: string; report: AnonymousReport; note: any }>(
      `/admin/anonymous-messages/${id}/notes`,
      { note }
    );
    return res.data;
  },

  escalateReport: async (id: string, payload: { escalateTo?: string; reason?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; report: AnonymousReport }>(
      `/admin/anonymous-messages/${id}/escalate`,
      payload
    );
    return res.data;
  },

  resolveReport: async (id: string, payload: { resolutionSummary: string; finalStatus?: string }) => {
    const res = await api.patch<{ success: boolean; message: string; report: AnonymousReport }>(
      `/admin/anonymous-messages/${id}/resolve`,
      payload
    );
    return res.data;
  },
};
