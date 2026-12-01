import api from './api';
import { PublicClass, StudentEnrollment } from '../types';

export const classService = {
  // Fetch active public classes (Student Explore Classes)
  async getPublicClasses(params?: { q?: string; subject?: string; department?: string; mode?: string }): Promise<PublicClass[]> {
    try {
      const res = await api.get<{ success: boolean; classes: PublicClass[] }>('/classes/public', { params });
      return res.data?.classes || [];
    } catch (e) {
      console.warn('Failed to fetch public classes:', e);
      return [];
    }
  },

  // Create a new public class (Teacher Portal)
  async createPublicClass(payload: {
    className?: string;
    teacher: string;
    teacherId?: string;
    subject: string;
    department: string;
    grade?: string;
    description?: string;
    targetAudience?: string;
    learningMaterials?: Array<{ title: string; type?: string; url?: string }>;
    day: string;
    startTime: string;
    endTime: string;
    capacity: number;
    mode?: 'online' | 'offline';
    meetUrl?: string | null;
    status?: 'published' | 'draft';
  }): Promise<PublicClass> {
    const res = await api.post<{ success: boolean; class: PublicClass }>('/classes/public', payload);
    return res.data.class;
  },

  // Teacher-specific classes (Teacher Portal)
  async getTeacherClasses(query?: { teacherId?: string; teacher?: string }): Promise<PublicClass[]> {
    try {
      const res = await api.get<{ success: boolean; classes: PublicClass[] }>('/classes/teacher/my-classes', { params: query });
      return res.data?.classes || [];
    } catch (e) {
      console.warn('Failed to fetch teacher classes:', e);
      return [];
    }
  },

  // Teacher Private Classrooms Management
  async getTeacherPrivateClasses(query?: { teacherId?: string; teacher?: string }): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; classes: any[] }>('/classes/teacher/private-classes', { params: query });
      return res.data?.classes || [];
    } catch (e) {
      console.warn('Failed to fetch teacher private classes:', e);
      return [];
    }
  },

  async createTeacherPrivateClass(payload: any): Promise<any> {
    const res = await api.post<{ success: boolean; classroom: any }>('/classes/teacher/private-classes', payload);
    return res.data?.classroom;
  },

  async regeneratePrivateClassCode(classId: string): Promise<any> {
    const res = await api.post<{ success: boolean; message: string; code: string }>(`/classes/teacher/private-classes/${classId}/regenerate-code`);
    return res.data;
  },

  async togglePrivateClassStatus(classId: string, status?: string): Promise<any> {
    const res = await api.patch<{ success: boolean; message: string; status: string }>(`/classes/teacher/private-classes/${classId}/status`, { status });
    return res.data;
  },

  // Get single class details
  async getClassById(id: string): Promise<PublicClass | null> {
    try {
      const res = await api.get<{ success: boolean; class: PublicClass }>(`/classes/${id}`);
      return res.data?.class || null;
    } catch (e) {
      console.warn('Failed to fetch class by id:', e);
      return null;
    }
  },

  // Update existing class
  async updateClass(id: string, payload: Partial<PublicClass>): Promise<PublicClass> {
    const res = await api.put<{ success: boolean; class: PublicClass }>(`/classes/${id}`, payload);
    return res.data.class;
  },

  // Publish / Unpublish class
  async toggleClassStatus(id: string, status?: 'published' | 'unpublished'): Promise<{ success: boolean; class: PublicClass; status: string }> {
    const res = await api.patch<{ success: boolean; class: PublicClass; status: string }>(`/classes/${id}/status`, { status });
    return res.data;
  },

  // Delete class
  async deleteClass(id: string): Promise<{ success: boolean; message: string }> {
    const res = await api.delete<{ success: boolean; message: string }>(`/classes/${id}`);
    return res.data;
  },

  // Student enrollments
  async getStudentEnrollments(): Promise<StudentEnrollment[]> {
    try {
      const res = await api.get<{ success: boolean; enrollments: StudentEnrollment[] }>('/classes/enrollments');
      return res.data?.enrollments || [];
    } catch (e) {
      console.warn('Failed to fetch student enrollments:', e);
      return [];
    }
  },

  // Enroll student in class
  async enrollInClass(payload: { classId: string; studentId: string; studentName: string }): Promise<{
    success: boolean;
    message: string;
    alreadyEnrolled?: boolean;
    enrolledCount: number;
    capacity: number;
  }> {
    const res = await api.post('/classes/enroll', payload);
    return res.data;
  },

  // Student Public Classroom Enrollment Requests (Returning Learner)
  async getMyEnrollmentRequests(studentId?: string): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; requests: any[] }>('/classes/my-requests', {
        params: studentId ? { studentId } : {},
      });
      return res.data?.requests || [];
    } catch (e) {
      try {
        const fallback = await api.get<{ success: boolean; requests: any[] }>('/teacher/student-requests/my-requests', {
          params: studentId ? { studentId } : {},
        });
        return fallback.data?.requests || [];
      } catch (err) {
        console.warn('Failed to fetch enrollment requests:', err);
        return [];
      }
    }
  },

  async submitPublicClassRequest(payload: {
    classroomId: string;
    studentId: string;
    studentName: string;
    studentEmail?: string;
    notes?: string;
  }): Promise<{ success: boolean; message?: string; error?: string; data?: any }> {
    try {
      const res = await api.post('/teacher/student-requests/submit', {
        ...payload,
        classroomType: 'PUBLIC',
      });
      return res.data;
    } catch (err: any) {
      const errData = err.response?.data;
      throw new Error(errData?.error || errData?.message || 'Failed to submit enrollment request');
    }
  },

  async cancelEnrollmentRequest(requestId: string): Promise<{ success: boolean; message?: string }> {
    const res = await api.delete(`/teacher/student-requests/${requestId}/cancel`);
    return res.data;
  },

  // ---------------------------------------------------------
  // TEACHER CERTIFICATE RULES & CANDIDATES
  // ---------------------------------------------------------
  async getTeacherCertificateClassrooms(): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; classrooms: any[] }>('/teacher/certificates/classrooms');
      return res.data?.classrooms || [];
    } catch (e) {
      return [];
    }
  },

  async getClassroomStudents(classroomId: string): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; students: any[] }>('/teacher/certificates/students', {
        params: { classroomId }
      });
      return res.data?.students || [];
    } catch (e) {
      return [];
    }
  },

  async getTeacherIssuedCertificates(params?: {
    search?: string;
    classroomId?: string;
    certificateType?: string;
    status?: string;
    issueDate?: string;
  }): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; certificates: any[] }>('/teacher/certificates/issued', {
        params
      });
      return res.data?.certificates || [];
    } catch (e) {
      return [];
    }
  },

  async revokeTeacherCertificate(id: string, reason: string): Promise<any> {
    const res = await api.post<{ success: boolean; message: string; certificate: any }>(
      `/teacher/certificates/${id}/revoke`,
      { reason }
    );
    return res.data;
  },

  async issueTeacherCertificate(payload: any): Promise<any> {
    const res = await api.post<{ success: boolean; message: string; certificate: any }>('/teacher/certificates/issue', payload);
    return res.data;
  },

  async submitCertificateRequest(payload: any): Promise<any> {
    const res = await api.post<{ success: boolean; message: string; request: any }>('/teacher/certificates/request', payload);
    return res.data;
  },

  async getTeacherCertificateRequests(): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; requests: any[] }>('/teacher/certificates/requests');
      return res.data?.requests || [];
    } catch (e) {
      return [];
    }
  },

  // Teacher Public Classroom single view
  async getPublicClassroom(): Promise<any> {
    try {
      const res = await api.get('/classes/public-classroom');
      return res.data?.classroom || null;
    } catch (e) {
      return null;
    }
  },

  // Update Google Meet link for public classroom
  async updateMeetUrl(meetUrl: string): Promise<any> {
    const res = await api.post('/classes/public-classroom/meet-url', { meetUrl });
    return res.data;
  },
  // Teacher Assessments & Tests Management
  async getTeacherAssessments(classroomId?: string): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; assessments: any[] }>('/teacher/assessments', {
        params: classroomId ? { classroomId } : {},
      });
      return res.data?.assessments || [];
    } catch (e) {
      console.warn('Failed to fetch teacher assessments:', e);
      return [];
    }
  },

  async createAssessment(payload: any): Promise<any> {
    const res = await api.post<{ success: boolean; message: string; assessment: any }>(
      '/teacher/assessments',
      payload
    );
    return res.data;
  },

  async updateAssessment(testId: string, payload: any): Promise<any> {
    const res = await api.put<{ success: boolean; message: string; assessment: any }>(
      `/teacher/assessments/${testId}`,
      payload
    );
    return res.data;
  },

  async toggleTestStatus(testId: string, status: string): Promise<any> {
    const res = await api.patch<{ success: boolean; message: string; assessment: any }>(
      `/teacher/assessments/${testId}/status`,
      { status }
    );
    return res.data;
  },

  async getAssessmentSubmissions(testId: string): Promise<any[]> {
    try {
      const res = await api.get<{ success: boolean; submissions: any[] }>(
        `/teacher/assessments/${testId}/submissions`
      );
      return res.data?.submissions || [];
    } catch (e) {
      return [];
    }
  },

  async evaluateSubmission(testId: string, payload: { submissionId: string; evaluations: any; teacherFeedback?: string }): Promise<any> {
    const res = await api.patch<{ success: boolean; message: string; submission: any }>(
      `/teacher/assessments/${testId}/evaluate`,
      payload
    );
    return res.data;
  },
};
