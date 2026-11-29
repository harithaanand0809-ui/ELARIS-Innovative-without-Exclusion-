import api from './api';

export interface HomeworkAttachment {
  name: string;
  url: string;
  fileType: string;
  fileSize: number;
}

export interface AssignedStudent {
  studentId: string;
  studentName: string;
  studentEmail?: string;
}

export interface SubmissionHistoryItem {
  version: number;
  submittedAt: string;
  answerText: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  submissionType: string;
  teacherFeedback: string;
  correctionNotes: string;
  reviewStatus: string;
  reviewedAt: string;
  reviewedBy: string;
}

export interface HomeworkItem {
  id: string;
  homeworkId: string;
  title: string;
  subject: string;
  classroomId: string;
  classroomName: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  description: string;
  instructions: string;
  tasks: string;
  assignedDate: string;
  dueDate: string;
  submissionDeadline: string;
  submissionType: 'text' | 'file' | 'both';
  visibility: 'classroom' | 'selected_students';
  assignedStudents: AssignedStudent[];
  attachments: HomeworkAttachment[];
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  allowResubmission: boolean;
  // Dynamic computed counters (STRICTLY NO MARKS OR GRADES)
  assignedStudentCount: number;
  submittedCount: number;
  pendingSubmissionCount: number;
  reviewedCount: number;
  pendingReviewCount: number;
  returnedForCorrectionCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface HomeworkSubmissionItem {
  submissionId: string;
  homeworkId: string;
  homeworkTitle: string;
  subject: string;
  classroomId: string;
  classroomName: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  description: string;
  instructions: string;
  tasks: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  submissionDate: string;
  submissionType: 'text' | 'file' | 'both';
  submissionStatus: 'Submitted' | 'Late Submitted' | 'Returned for Correction' | 'Resubmitted';
  reviewStatus: 'Pending Review' | 'Reviewed' | 'Returned for Correction' | 'Resubmitted';
  isLate: boolean;
  answerText: string;
  submittedFile?: string;
  fileUrl?: string;
  fileSize?: number;
  fileType?: string;
  teacherFeedback: string;
  correctionNotes: string;
  reviewedAt: string | null;
  reviewedBy: string;
  history?: SubmissionHistoryItem[];
}

export interface HomeworkSummary {
  totalSubmissions: number;
  pendingReview: number;
  reviewed: number;
  returnedForCorrection: number;
}

export interface EnrolledClassroom {
  classroomId: string;
  classroomName: string;
  subject: string;
  department?: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  enrolledStudents: { studentId: string; name: string; email?: string }[];
  enrolledCount?: number;
}

export interface ReviewSubmissionPayload {
  homeworkId: string;
  submissionId?: string;
  studentId: string;
  action: 'REVIEW' | 'RETURN_FOR_CORRECTION';
  feedback: string;
  correctionNotes?: string;
}

export const homeworkService = {
  // 1. Get teacher classrooms & enrolled students
  getClassrooms: async (): Promise<{ success: boolean; classrooms: EnrolledClassroom[] }> => {
    const res = await api.get('/teacher/homework/classrooms');
    return res.data;
  },

  // 2. Get all homework created by teacher
  getTeacherHomework: async (): Promise<{
    success: boolean;
    classrooms: EnrolledClassroom[];
    homework: HomeworkItem[];
  }> => {
    const res = await api.get('/teacher/homework');
    return res.data;
  },

  // 3. Create homework (Draft or Published) with attachments
  createHomework: async (formData: FormData): Promise<{ success: boolean; message: string; homework: HomeworkItem }> => {
    const res = await api.post('/teacher/homework', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // 4. Update homework (edit or change status)
  updateHomework: async (id: string, data: Partial<HomeworkItem>): Promise<{ success: boolean; message: string; homework: HomeworkItem }> => {
    const res = await api.put(`/teacher/homework/${id}`, data);
    return res.data;
  },

  // 5. Delete homework draft
  deleteHomework: async (id: string): Promise<{ success: boolean; message: string }> => {
    const res = await api.delete(`/teacher/homework/${id}`);
    return res.data;
  },

  // 6. Get all student submissions with summary & filters
  getSubmissions: async (params?: {
    classroomId?: string;
    subject?: string;
    homeworkId?: string;
    submissionStatus?: string;
    reviewStatus?: string;
    search?: string;
  }): Promise<{
    success: boolean;
    summary: HomeworkSummary;
    classrooms: EnrolledClassroom[];
    submissions: HomeworkSubmissionItem[];
  }> => {
    const res = await api.get('/teacher/homework/submissions', { params });
    return res.data;
  },

  // 7. Review homework submission (Feedback only - NO MARKS)
  reviewSubmission: async (payload: ReviewSubmissionPayload): Promise<{
    success: boolean;
    message: string;
    submission: any;
  }> => {
    const res = await api.post('/teacher/homework/submissions/review', payload);
    return res.data;
  },

  // 8. Student: Get assigned homework
  getStudentHomework: async (): Promise<{
    success: boolean;
    student: any;
    homework: any[];
  }> => {
    const res = await api.get('/student/homework');
    return res.data;
  },

  // 9. Student: Submit coursework solution
  submitHomework: async (
    homeworkId: string,
    formData: FormData
  ): Promise<{ success: boolean; message: string }> => {
    const res = await api.post(`/student/homework/${homeworkId}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

export default homeworkService;
