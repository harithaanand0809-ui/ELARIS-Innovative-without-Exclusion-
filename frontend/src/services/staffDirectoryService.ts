import api from './api';

export interface StaffMember {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  designation: string;
  staffCategory: string;
  subject: string;
  subjects: string[];
  expertise: string;
  qualification: string;
  experience: string;
  languages: string[];
  department: string;
  availability: string;
  mode: string;
  bio: string;
  achievements: string;
  officialEmail?: string;
  registeredAt?: string;
}

export interface StaffDirectoryFilterOptions {
  categories: string[];
  subjects: string[];
  departments: string[];
  languages: string[];
}

export interface StaffMessageItem {
  _id?: string;
  messageId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  recipientId: string;
  recipientName: string;
  recipientRole?: string;
  subject?: string;
  content: string;
  attachmentUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface StaffMentorshipRequestItem {
  _id?: string;
  requestId: string;
  requesterId: string;
  requesterName: string;
  requesterRole: string;
  requesterEmail?: string;
  targetStaffId: string;
  targetStaffName: string;
  targetStaffCategory: string;
  subject: string;
  doubtProblem: string;
  description?: string;
  preferredMeetingTime: string;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Suggested Another Time' | 'Completed';
  suggestedAlternativeTime?: string;
  responseMessage?: string;
  meetUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export const staffDirectoryService = {
  getStaffDirectory: async (params?: {
    search?: string;
    category?: string;
    subject?: string;
    qualification?: string;
    language?: string;
    availability?: string;
    department?: string;
    sort?: string;
  }) => {
    const res = await api.get('/staff-directory', { params });
    return res.data;
  },

  getStaffMemberById: async (id: string) => {
    const res = await api.get(`/staff-directory/${id}`);
    return res.data;
  },

  getStaffMessages: async (staffId: string) => {
    const res = await api.get(`/staff-directory/messages/${staffId}`);
    return res.data;
  },

  sendStaffMessage: async (payload: {
    recipientId: string;
    recipientName: string;
    recipientRole?: string;
    subject?: string;
    content: string;
    attachmentUrl?: string;
  }) => {
    const res = await api.post('/staff-directory/messages', payload);
    return res.data;
  },

  getStaffMentorshipRequests: async () => {
    const res = await api.get('/staff-directory/mentorship-requests');
    return res.data;
  },

  createStaffMentorshipRequest: async (payload: {
    targetStaffId: string;
    targetStaffName: string;
    targetStaffCategory?: string;
    subject: string;
    doubtProblem: string;
    description?: string;
    preferredMeetingTime?: string;
  }) => {
    const res = await api.post('/staff-directory/mentorship-requests', payload);
    return res.data;
  },

  respondStaffMentorshipRequest: async (
    requestId: string,
    payload: {
      status: 'Accepted' | 'Rejected' | 'Suggested Another Time' | 'Completed';
      responseMessage?: string;
      suggestedAlternativeTime?: string;
      meetUrl?: string;
    }
  ) => {
    const res = await api.patch(`/staff-directory/mentorship-requests/${requestId}/respond`, payload);
    return res.data;
  },
};
