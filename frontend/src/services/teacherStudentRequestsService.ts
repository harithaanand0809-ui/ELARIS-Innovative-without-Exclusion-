import api from './api';

export interface TeacherStudentCountSummary {
  totalPublicStudents: number;
  totalPrivateStudents: number;
  totalEnrolledStudents: number;
}

export interface StudentEnrollmentRequestItem {
  requestId: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  classroomName: string;
  classroomId: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  subject: string;
  requestDate: string;
  requestMessage?: string;
  requestStatus: 'Pending' | 'Approved' | 'Denied';
  decisionDate?: string | null;
  decisionBy?: string | null;
}

export interface TeacherStudentRequestsOverviewResponse {
  success: boolean;
  teacher?: {
    teacherId: string;
    teacherName: string;
    teacherEmail: string;
  };
  summary: TeacherStudentCountSummary;
  publicRequests: StudentEnrollmentRequestItem[];
  privateRequests: StudentEnrollmentRequestItem[];
}

export const teacherStudentRequestsService = {
  // 1. Get simplified overview with 3 student count cards & separate Public/Private requests
  getOverview: async (): Promise<TeacherStudentRequestsOverviewResponse> => {
    const res = await api.get('/teacher/student-requests/overview');
    return res.data;
  },

  // 2. Approve Request
  approveRequest: async (requestId: string) => {
    const res = await api.post(`/teacher/student-requests/${requestId}/approve`);
    return res.data;
  },

  // 3. Deny Request
  denyRequest: async (requestId: string, reason?: string) => {
    const res = await api.post(`/teacher/student-requests/${requestId}/deny`, {
      reason,
    });
    return res.data;
  },
};

export default teacherStudentRequestsService;
