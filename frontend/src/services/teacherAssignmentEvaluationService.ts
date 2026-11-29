import api from './api';

export interface AssignmentSubmissionItem {
  assignmentId: string;
  submissionId: string;
  studentId: string;
  studentName: string;
  assignmentTitle: string;
  assignmentSubject?: string;
  subject?: string;
  assignmentInstructions?: string;
  classroomId: string;
  classroomName: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  dueDate?: string;
  submissionDate: string;
  submissionStatus: 'Submitted' | 'Late Submitted' | 'Not Submitted';
  isLate?: boolean;
  marksObtained: number | null;
  maxMarks: number;
  evaluationStatus: 'Pending Evaluation' | 'Evaluated' | 'Returned for Correction';
  feedback?: string;
  teacherFeedback?: string;
  evaluatedAt?: string;
  evaluatedBy?: string;
  content?: string;
  answerText?: string;
  fileUrl?: string;
  fileName?: string;
  submittedFile?: string;
}

export interface EvaluationSummary {
  totalSubmissions: number;
  pendingEvaluations: number;
  evaluated?: number;
  evaluatedSubmissions?: number;
  returnedForCorrection: number;
}

export interface TeacherAssignmentSubmissionsResponse {
  success: boolean;
  summary: EvaluationSummary;
  submissions: AssignmentSubmissionItem[];
}

export interface EvaluateSubmissionPayload {
  assignmentId: string;
  submissionId: string;
  studentId: string;
  marksObtained: number;
  maxMarks: number;
  feedback?: string;
  action: 'EVALUATE' | 'RETURN_FOR_CORRECTION';
}

export const teacherAssignmentEvaluationService = {
  // Get all submissions for teacher's classrooms
  getSubmissions: async (params?: {
    classroomId?: string;
    status?: string;
    evaluationStatus?: string;
    search?: string;
  }): Promise<TeacherAssignmentSubmissionsResponse> => {
    const res = await api.get('/teacher/assignment-evaluation/submissions', { params });
    return res.data;
  },

  // Evaluate or return for correction
  evaluateSubmission: async (payload: EvaluateSubmissionPayload) => {
    const res = await api.post('/teacher/assignment-evaluation/evaluate', payload);
    return res.data;
  },
};

export default teacherAssignmentEvaluationService;
