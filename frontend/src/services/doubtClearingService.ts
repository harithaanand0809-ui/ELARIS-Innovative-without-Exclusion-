import { resolveApiUrl } from './api';

export interface TeacherOption {
  userId: string;
  name: string;
  email: string;
  department?: string;
  designation?: string;
  role?: string;
  qualifications?: string;
}

export interface DoubtMessage {
  messageId: string;
  senderRole: 'student' | 'teacher';
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface DoubtConversation {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  studentPortal?: string;
  teacherId: string;
  teacherName: string;
  teacherEmail?: string;
  subject: string;
  title: string;
  status: 'Sent' | 'Awaiting Teacher Reply' | 'Replied' | 'Resolved';
  messages: DoubtMessage[];
  unreadByTeacher: boolean;
  unreadByStudent: boolean;
  lastMessage?: string;
  lastSenderRole?: 'student' | 'teacher';
  createdAt: string;
  updatedAt: string;
}

const getAuthHeaders = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('elaris_token');
  const userStr = localStorage.getItem('user') || localStorage.getItem('elaris_user');
  let userId = '';
  if (userStr) {
    try {
      const u = JSON.parse(userStr);
      userId = u.userId || u.id || u.studentId || '';
    } catch {
      // ignore
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (userId) {
    headers['x-user-id'] = userId;
  }
  return headers;
};

export const doubtClearingService = {
  // Fetch available teachers for dropdown
  getTeachers: async (): Promise<TeacherOption[]> => {
    try {
      const res = await fetch(resolveApiUrl('/api/returning-learner/doubts/teachers'), {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.teachers)) {
        return data.teachers;
      }
    } catch (err) {
      console.warn('Failed to fetch teachers:', err);
    }
    // Fallback default list
    return [
      {
        userId: 'usr-teacher-001',
        name: 'Ms. Anitha R',
        email: 'anitha.cse@elaris.edu',
        department: 'Computer Science & Engineering',
        designation: 'Assistant Professor'
      },
      {
        userId: 'usr-tutor-001',
        name: 'Priya Sundaram',
        email: 'priya.tutor@elaris.edu',
        department: 'Mathematics & Computing',
        designation: 'Senior Academic Tutor'
      },
      {
        userId: 'usr-mentor-001',
        name: 'Dr. A. Ramanathan',
        email: 'ramanathan.mentor@elaris.edu',
        department: 'Higher Education Guidance',
        designation: 'Academic Mentor'
      }
    ];
  },

  // Create a new doubt conversation
  createDoubt: async (payload: {
    teacherId?: string;
    subject: string;
    title: string;
    message: string;
  }): Promise<{ success: boolean; conversation?: DoubtConversation; error?: string }> => {
    try {
      const res = await fetch(resolveApiUrl('/api/returning-learner/doubts/create'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      return data;
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to submit doubt' };
    }
  },

  // Get current learner's doubt conversations
  getStudentDoubts: async (): Promise<DoubtConversation[]> => {
    try {
      const res = await fetch(resolveApiUrl('/api/returning-learner/doubts/student'), {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.conversations)) {
        return data.conversations;
      }
      return [];
    } catch (err) {
      console.error('Failed to get student doubts:', err);
      return [];
    }
  },

  // Get current teacher's received doubts
  getTeacherDoubts: async (): Promise<{ conversations: DoubtConversation[]; unreadCount: number }> => {
    try {
      const res = await fetch(resolveApiUrl('/api/teacher/doubts/teacher'), {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.conversations)) {
        return {
          conversations: data.conversations,
          unreadCount: data.unreadCount || 0,
        };
      }
      return { conversations: [], unreadCount: 0 };
    } catch (err) {
      console.error('Failed to get teacher doubts:', err);
      return { conversations: [], unreadCount: 0 };
    }
  },

  // Get single doubt conversation by ID
  getDoubtById: async (id: string): Promise<DoubtConversation | null> => {
    try {
      const res = await fetch(resolveApiUrl(`/api/doubts/${id}`), {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success && data.conversation) {
        return data.conversation;
      }
      return null;
    } catch (err) {
      console.error('Failed to get doubt conversation:', err);
      return null;
    }
  },

  // Send a reply in the conversation
  sendReply: async (id: string, text: string): Promise<{ success: boolean; conversation?: DoubtConversation; error?: string }> => {
    try {
      const res = await fetch(resolveApiUrl(`/api/doubts/${id}/reply`), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      return data;
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to send reply' };
    }
  },

  // Mark doubt conversation as resolved
  resolveDoubt: async (id: string): Promise<{ success: boolean; conversation?: DoubtConversation; error?: string }> => {
    try {
      const res = await fetch(resolveApiUrl(`/api/doubts/${id}/resolve`), {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      return data;
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to resolve doubt' };
    }
  },
};
