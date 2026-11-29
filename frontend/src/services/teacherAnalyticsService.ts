import api from './api';

export interface AnalyticsSummary {
  totalAssignedStudents: number;
  testsCompleted: number;
  studentsEvaluated: number;
  totalAbsentees: number;
  pendingSubmissions: number;
}

export interface StackedBarItem {
  testId: string;
  testTitle: string;
  shortTitle: string;
  subject: string;
  classroomName: string;
  date: string;
  totalAssigned: number;
  passed: number;
  needsImprovement: number;
  absent: number;
  notSubmitted: number;
  passedPercentage: number;
  needsImprovementPercentage: number;
  absentPercentage: number;
  notSubmittedPercentage: number;
}

export interface StudentMarksTableRow {
  rowId: string;
  studentName: string;
  studentId: string;
  classroomName: string;
  classroomId: string;
  testName: string;
  testId: string;
  subject: string;
  maxMarks: number;
  marksObtained: string;
  percentage: string;
  numericPercentage: number | null;
  attendanceStatus: string;
  progressStatus: string;
  assessmentDate: string;
}

export interface ClassroomOption {
  id: string;
  name: string;
  subject: string;
  type: string;
  enrolled: number;
  capacity: number;
}

export interface AnalyticsOverviewResponse {
  success: boolean;
  summary: AnalyticsSummary;
  stackedBarGraph: StackedBarItem[];
  studentMarksTable: StudentMarksTableRow[];
  filters: {
    classrooms: ClassroomOption[];
    subjects: string[];
    tests: { id: string; title: string; subject: string }[];
  };
}

export interface AssessmentHistoryItem {
  submissionId: string;
  testId: string;
  testTitle: string;
  subject: string;
  testDate: string;
  maxMarks: number;
  marksObtained: number;
  percentage: number;
  status: string;
  feedback: string;
}

export interface IndividualStudentProgressResponse {
  success: boolean;
  studentInfo: {
    studentId: string;
    studentName: string;
    studentEmail: string;
    classroomName: string;
    classroomId: string;
    enrolledSubjects: string[];
  };
  summary: {
    completedCount: number;
    initialScore: { score: number; totalMarks: number; percentage: number; date: string; testTitle: string } | null;
    latestScore: { score: number; totalMarks: number; percentage: number; date: string; testTitle: string } | null;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    changeDelta: number | null;
    performanceStatus: string;
  };
  history: AssessmentHistoryItem[];
  progressPoints?: {
    date: string;
    formattedDate: string;
    percentage: number;
    score: number;
    maxMarks: number;
    testTitle: string;
  }[];
}

export interface ClassroomAnalyticsResponse {
  success: boolean;
  classroom: {
    id: string;
    name: string;
    subject: string;
    type: string;
    totalEnrolled: number;
    withCompleted: number;
    withoutCompleted: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
  };
  students: {
    studentId: string;
    studentName: string;
    averageScore: number;
    completedCount: number;
    highestScore: number;
    lowestScore: number;
  }[];
}

export const teacherAnalyticsService = {
  // Get overview with 5 summary values, single stacked bar graph, and student marks table
  getOverview: async (params?: {
    classroomId?: string;
    subject?: string;
    testId?: string;
    period?: string;
    search?: string;
    status?: string;
  }): Promise<AnalyticsOverviewResponse> => {
    const res = await api.get('/teacher/analytics/overview', { params });
    return res.data;
  },

  // Explicitly trigger a backend recalculation and refresh of test analytics from authoritative MongoDB collections
  refreshAnalytics: async (params?: {
    classroomId?: string;
    subject?: string;
    testId?: string;
    period?: string;
    search?: string;
    status?: string;
  }): Promise<AnalyticsOverviewResponse & { message?: string; refreshedAt?: string }> => {
    const res = await api.post('/teacher/analytics/refresh', params, { params });
    return res.data;
  },

  // Get individual student progress & assessment history (text, metrics, history table only)
  getStudentProgress: async (studentId: string): Promise<IndividualStudentProgressResponse> => {
    const res = await api.get(`/teacher/analytics/student/${studentId}/progress`);
    return res.data;
  },

  // Get classroom specific analytics & student comparisons
  getClassroomAnalytics: async (classroomId: string): Promise<ClassroomAnalyticsResponse> => {
    const res = await api.get(`/teacher/analytics/classroom/${classroomId}`);
    return res.data;
  },
};
export default teacherAnalyticsService;
