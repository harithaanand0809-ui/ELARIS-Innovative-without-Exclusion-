import api from './api';

export interface PrivateSlot {
  slotId: string;
  day: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  bookedByStudentId?: string | null;
  bookedByStudentName?: string | null;
  bookedRequestId?: string | null;
}

export interface TutorProfile {
  id: string;
  userId?: string;
  name: string;
  subject: string;
  subjects?: string[];
  areasOfExpertise?: string[];
  languages: string[];
  qualification: string;
  institution?: string;
  experience: string;
  rating?: number;
  totalReviews?: number;
  isVerified: boolean;
  status: 'active' | 'suspended' | 'inactive';
  freeOrPaid: 'free' | 'subsidized';
  mode: 'online' | 'offline' | 'both';
  avatar?: string;
  offersPublicMentorship: boolean;
  publicCapacity: number;
  currentAssignedCount: number;
  publicDays?: string;
  publicTiming?: string;
  offersPrivateMentorship: boolean;
  privateSlots?: PrivateSlot[];
  availableSlotsCount?: number;
}

export interface TutorMentorshipRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  studentDepartment?: string;
  tutorId: string;
  tutorName: string;
  mentorshipType: 'PUBLIC' | 'PRIVATE';
  subject: string;
  reason?: string;
  preferredSchedule?: string;
  preferredLanguage?: string;
  modePreference?: 'online' | 'offline' | 'both';
  message: string;
  selectedSlotId?: string;
  selectedSlotDetails?: {
    day?: string;
    startTime?: string;
    endTime?: string;
  };
  status:
    | 'Pending Approval'
    | 'Accepted'
    | 'Tutor Assigned'
    | 'Session Scheduled'
    | 'Active Mentorship'
    | 'Completed'
    | 'Rejected'
    | 'Cancelled';
  meetUrl?: string;
  sessionNotes?: string;
  scheduledDate?: string;
  statusHistory?: Array<{
    status: string;
    updatedBy: string;
    note?: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface TutorStats {
  totalVerified: number;
  publicCount: number;
  privateCount: number;
  availableCount: number;
  fullyAssignedCount: number;
  pendingRequests: number;
  activeAssignments: number;
  completedAssignments: number;
}

export const tutorService = {
  // Student APIs
  getTutors: async (params?: {
    type?: 'public' | 'private' | 'all';
    subject?: string;
    language?: string;
    search?: string;
  }): Promise<{ tutors: TutorProfile[]; count: number }> => {
    const res = await api.get<{ success: boolean; tutors: TutorProfile[]; count: number }>('/student/tutors', {
      params,
    });
    return {
      tutors: res.data?.tutors || [],
      count: res.data?.count || (res.data?.tutors?.length || 0),
    };
  },

  getStudentTutorRequests: async (): Promise<TutorMentorshipRequest[]> => {
    const res = await api.get<{ success: boolean; requests: TutorMentorshipRequest[] }>(
      '/student/tutors/requests'
    );
    return res.data?.requests || [];
  },

  createTutorRequest: async (payload: {
    tutorId: string;
    tutorName?: string;
    mentorshipType: 'PUBLIC' | 'PRIVATE';
    subject: string;
    reason?: string;
    preferredSchedule?: string;
    preferredLanguage?: string;
    modePreference?: 'online' | 'offline' | 'both';
    message: string;
    selectedSlotId?: string;
  }): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.post<{ success: boolean; message: string; request: TutorMentorshipRequest }>(
      '/student/tutors/request',
      payload
    );
    return res.data;
  },

  cancelTutorRequest: async (
    requestId: string
  ): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.patch<{ success: boolean; message: string; request: TutorMentorshipRequest }>(
      `/student/tutors/requests/${requestId}/cancel`
    );
    return res.data;
  },

  // Teacher / Tutor Portal APIs
  getTutorProfile: async (): Promise<{ success: boolean; tutor: TutorProfile }> => {
    const res = await api.get<{ success: boolean; tutor: TutorProfile }>('/teacher/tutors/profile');
    return res.data;
  },

  updateTutorProfile: async (payload: Partial<TutorProfile>): Promise<{ success: boolean; tutor: TutorProfile }> => {
    const res = await api.put<{ success: boolean; tutor: TutorProfile }>('/teacher/tutors/profile', payload);
    return res.data;
  },

  getTeacherRequests: async (params?: {
    status?: string;
    mentorshipType?: string;
    tutorId?: string;
  }): Promise<{ requests: TutorMentorshipRequest[]; stats: any }> => {
    const res = await api.get<{
      success: boolean;
      requests: TutorMentorshipRequest[];
      stats: any;
    }>('/teacher/tutors/requests', { params });
    return { requests: res.data?.requests || [], stats: res.data?.stats || {} };
  },

  getTutorIncomingRequests: async (params?: {
    status?: string;
    mentorshipType?: string;
  }): Promise<{ requests: TutorMentorshipRequest[]; stats: any }> => {
    const res = await api.get<{
      success: boolean;
      requests: TutorMentorshipRequest[];
      stats: any;
    }>('/teacher/tutors/requests', { params });
    return { requests: res.data?.requests || [], stats: res.data?.stats || {} };
  },

  updateTeacherRequestStatus: async (
    requestId: string,
    payload: {
      status: string;
      meetUrl?: string;
      sessionNotes?: string;
      scheduledDate?: string;
      reason?: string;
      note?: string;
    }
  ): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      request: TutorMentorshipRequest;
    }>(`/teacher/tutors/requests/${requestId}/status`, payload);
    return res.data;
  },

  tutorUpdateRequestStatus: async (
    requestId: string,
    payload: {
      status: string;
      meetUrl?: string;
      sessionNotes?: string;
      scheduledDate?: string;
      reason?: string;
      note?: string;
    }
  ): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      request: TutorMentorshipRequest;
    }>(`/teacher/tutors/requests/${requestId}/status`, payload);
    return res.data;
  },

  updateRequestStatus: async (
    requestId: string,
    payload: {
      status: string;
      meetUrl?: string;
      sessionNotes?: string;
      scheduledDate?: string;
      reason?: string;
      note?: string;
    }
  ): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      request: TutorMentorshipRequest;
    }>(`/teacher/tutors/requests/${requestId}/status`, payload);
    return res.data;
  },

  // Student aliases
  getMyRequests: async (): Promise<{ requests: TutorMentorshipRequest[] }> => {
    const res = await api.get<{ success: boolean; requests: TutorMentorshipRequest[] }>(
      '/student/tutors/requests'
    );
    return { requests: res.data?.requests || [] };
  },

  createRequest: async (payload: {
    tutorId: string;
    tutorName?: string;
    mentorshipType: 'PUBLIC' | 'PRIVATE';
    subject: string;
    reason?: string;
    preferredSchedule?: string;
    preferredLanguage?: string;
    modePreference?: 'online' | 'offline' | 'both';
    message: string;
    selectedSlotId?: string;
  }): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.post<{ success: boolean; message: string; request: TutorMentorshipRequest }>(
      '/student/tutors/request',
      payload
    );
    return res.data;
  },

  cancelRequest: async (
    requestId: string
  ): Promise<{ success: boolean; message: string; request: TutorMentorshipRequest }> => {
    const res = await api.patch<{ success: boolean; message: string; request: TutorMentorshipRequest }>(
      `/student/tutors/requests/${requestId}/cancel`
    );
    return res.data;
  },

  // Admin Portal APIs
  getAdminTutors: async (params?: {
    category?: string;
    requestStatus?: string;
    search?: string;
  }): Promise<{
    platformTutors: TutorProfile[];
    requests: TutorMentorshipRequest[];
    stats: TutorStats;
  }> => {
    const res = await api.get<{
      success: boolean;
      platformTutors: TutorProfile[];
      requests: TutorMentorshipRequest[];
      stats: TutorStats;
    }>('/admin/tutors', { params });
    return {
      platformTutors: res.data?.platformTutors || [],
      requests: res.data?.requests || [],
      stats: res.data?.stats || ({} as TutorStats),
    };
  },

  updateTutorVerification: async (id: string, isVerified: boolean, reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string }>(
      `/admin/tutors/${id}/verification`,
      { isVerified, reason }
    );
    return res.data;
  },

  updateTutorStatus: async (id: string, status: 'active' | 'suspended' | 'inactive', reason?: string) => {
    const res = await api.patch<{ success: boolean; message: string; tutor: TutorProfile }>(
      `/admin/tutors/${id}/status`,
      { status, reason }
    );
    return res.data;
  },

  adminAssignTutor: async (payload: {
    studentId: string;
    tutorId: string;
    mentorshipType: 'PUBLIC' | 'PRIVATE';
    subject?: string;
    slotId?: string;
  }) => {
    const res = await api.post<{ success: boolean; message: string; request: TutorMentorshipRequest }>(
      '/admin/tutors/assign',
      payload
    );
    return res.data;
  },

  adminCancelAssignment: async (requestId: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(
      `/admin/tutors/assignments/${requestId}`
    );
    return res.data;
  },
};
