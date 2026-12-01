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
  learningLevel?: string;
  learningRequirements?: string;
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

  getStudentTutorRequests: async (params?: {
    mentorshipType?: 'PUBLIC' | 'PRIVATE' | 'ALL';
    studentId?: string;
  }): Promise<TutorMentorshipRequest[]> => {
    const res = await api.get<{ success: boolean; requests: TutorMentorshipRequest[] }>(
      '/student/tutors/requests',
      { params }
    );
    return res.data?.requests || [];
  },

  createTutorRequest: async (payload: {
    tutorId: string;
    tutorName?: string;
    mentorshipType: 'PUBLIC' | 'PRIVATE';
    subject: string;
    learningLevel?: string;
    learningRequirements?: string;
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
    learningLevel?: string;
    learningRequirements?: string;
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

  // Returning Learner - Private Classroom Schedules (Derived from Accepted Tutor Requests)
  getPrivateClassroomSchedules: async (studentId?: string): Promise<{
    todayClasses: any[];
    upcomingClasses: any[];
    completedClasses: any[];
    cancelledRescheduledClasses: any[];
    totalScheduledCount: number;
  }> => {
    try {
      const res = await api.get<{
        success: boolean;
        todayClasses: any[];
        upcomingClasses: any[];
        completedClasses: any[];
        cancelledRescheduledClasses: any[];
        totalScheduledCount: number;
      }>('/student/private-classroom/schedules', {
        params: studentId ? { studentId } : {},
      });
      return {
        todayClasses: res.data?.todayClasses || [],
        upcomingClasses: res.data?.upcomingClasses || [],
        completedClasses: res.data?.completedClasses || [],
        cancelledRescheduledClasses: res.data?.cancelledRescheduledClasses || [],
        totalScheduledCount: res.data?.totalScheduledCount || 0,
      };
    } catch (e) {
      console.warn('Failed to fetch private classroom schedules:', e);
      return {
        todayClasses: [],
        upcomingClasses: [],
        completedClasses: [],
        cancelledRescheduledClasses: [],
        totalScheduledCount: 0,
      };
    }
  },

  /**
   * Fetch Free Public Classroom schedules assigned to the authenticated learner through accepted tutor requests.
   */
  getPublicClassroomSchedules: async (
    studentId?: string
  ): Promise<{
    availableClasses: any[];
    myAssignedClasses: any[];
    historyClasses: any[];
    notifications: any[];
    totalCount: number;
  }> => {
    try {
      const res = await api.get<{
        success: boolean;
        availableClasses: any[];
        myAssignedClasses: any[];
        historyClasses: any[];
        notifications: any[];
        totalCount: number;
      }>('/student/public-classroom/schedules', {
        params: studentId ? { studentId } : {},
      });
      return {
        availableClasses: res.data?.availableClasses || [],
        myAssignedClasses: res.data?.myAssignedClasses || [],
        historyClasses: res.data?.historyClasses || [],
        notifications: res.data?.notifications || [],
        totalCount: res.data?.totalCount || 0,
      };
    } catch (e) {
      console.warn('Failed to fetch public classroom schedules:', e);
      return {
        availableClasses: [],
        myAssignedClasses: [],
        historyClasses: [],
        notifications: [],
        totalCount: 0,
      };
    }
  },

  validateAndJoinPublicClass: async (
    classId: string,
    studentId?: string
  ): Promise<{
    success: boolean;
    meetUrl?: string;
    className?: string;
    tutorName?: string;
    message?: string;
    error?: string;
  }> => {
    const res = await api.post(`/student/public-classroom/join/${classId}`, {}, {
      params: studentId ? { studentId } : {},
    });
    return res.data;
  },

  schedulePublicClass: async (
    tutorRequestId: string,
    payload: {
      className?: string;
      classDate: string;
      startTime?: string;
      endTime?: string;
      mode?: 'online' | 'offline';
      meetUrl?: string;
      description?: string;
      studyMaterials?: Array<{ title: string; url?: string; type?: string }>;
      status?: string;
    }
  ): Promise<any> => {
    const res = await api.post(`/teacher/tutors/requests/${tutorRequestId}/schedule-public-class`, payload);
    return res.data;
  },

  schedulePrivateClass: async (
    tutorRequestId: string,
    payload: {
      className?: string;
      classDate: string;
      startTime?: string;
      endTime?: string;
      mode?: 'online' | 'offline';
      meetUrl?: string;
      description?: string;
      studyMaterials?: Array<{ title: string; url?: string; type?: string }>;
      status?: string;
    }
  ): Promise<any> => {
    const res = await api.post(`/teacher/tutors/requests/${tutorRequestId}/schedule-class`, payload);
    return res.data;
  },

  updatePrivateClassSchedule: async (
    tutorRequestId: string,
    classId: string,
    payload: {
      classDate?: string;
      startTime?: string;
      endTime?: string;
      mode?: 'online' | 'offline';
      meetUrl?: string;
      description?: string;
      status?: string;
    }
  ): Promise<any> => {
    const res = await api.patch(`/teacher/tutors/requests/${tutorRequestId}/classes/${classId}`, payload);
    return res.data;
  },
};
