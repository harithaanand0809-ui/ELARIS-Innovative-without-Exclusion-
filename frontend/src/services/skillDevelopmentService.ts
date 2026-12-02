import api from './api';

export interface SkillLesson {
  lessonId: string;
  title: string;
  durationMinutes: number;
  summary: string;
  resourceUrl?: string;
}

export interface SkillCourseItem {
  courseId: string;
  title: string;
  category: 'Technical Skills' | 'Digital & AI Skills' | 'Vocational Skills' | 'Soft Skills';
  subCategory: string;
  description: string;
  syllabus: string[];
  lessons: SkillLesson[];
  topicsCovered: string[];
  learningOutcomes: string[];
  difficultyLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  prerequisites: string;
  practicalProjects: string[];
  skillsGained: string[];
  eligibility?: string;
  practicalRequirements?: string;
  provider: string;
  officialUrl?: string;
  learningMode: string;
  relatedAssessmentId?: string;
  enrolmentAvailable: boolean;
  isEnrolled?: boolean;
  enrollment?: SkillEnrollmentItem | null;
}

export interface SkillEnrollmentItem {
  enrollmentId: string;
  learnerId: string;
  courseId: string;
  courseTitle: string;
  category: string;
  subCategory: string;
  completedLessonIds: string[];
  totalLessons: number;
  progressPercent: number;
  status: 'ENROLLED' | 'IN_PROGRESS' | 'COMPLETED';
  enrolledAt: string;
  completedAt?: string | null;
  lastAccessedAt: string;
}

export interface SkillTutorItem {
  id: string;
  userId?: string;
  name: string;
  avatar?: string;
  qualification: string;
  experience: string;
  languages?: string[];
  mode?: string;
  offersPublicSkillTutor?: boolean;
  offersPrivateSkillTutor?: boolean;
  technicalSkillCategories?: string[];
  technicalCoursesOffered?: string[];
  publicTeachingFee?: number;
  privateTeachingFee?: number;
  privateSessionDuration?: string;
  publicAvailability?: string;
  privateAvailability?: string;
}

export interface SkillTutorRequestItem {
  requestId: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  courseId: string;
  courseTitle: string;
  subCategory?: string;
  learnerId: string;
  learnerName: string;
  learnerEmail?: string;
  tutorId: string;
  teacherUserId: string;
  teacherName: string;
  teachingLanguages: string[];
  preferredSchedule?: string;
  learningMessage?: string;
  sessionDuration?: string;
  configuredFee: number;
  confirmedFee: number;
  status: 'Pending Approval' | 'Accepted' | 'Scheduled' | 'Rejected' | 'Cancelled';
  teacherDecisionNote?: string;
  paymentStatus:
    | 'Awaiting Acceptance'
    | 'Awaiting Payment'
    | 'Payment Submitted - Pending Teacher Verification'
    | 'Paid'
    | 'Rejected';
  orderId?: string;
  transactionId?: string;
  paymentMethod?: string;
  paymentReference?: string;
  scheduledClassroomId?: string;
  scheduledClassName?: string;
  meetUrl?: string;
  classCode?: string;
  classSchedule?: string;
  createdAt: string;
}

export const skillDevelopmentService = {
  getDashboardSummary: async (period = 'all') => {
    const res = await api.get('/skill-development/dashboard-summary', { params: { period } });
    return res.data;
  },

  updateSkillGoal: async (goal: string) => {
    const res = await api.put('/skill-development/dashboard/goal', { goal });
    return res.data;
  },

  globalSearch: async (q: string) => {
    const res = await api.get('/skill-development/search', { params: { q } });
    return res.data;
  },

  getCourses: async (params?: { category?: string; subCategory?: string; search?: string }) => {
    const res = await api.get('/skill-development/courses', { params });
    return res.data as { success: boolean; technicalCategories: string[]; courses: SkillCourseItem[] };
  },

  enrollInCourse: async (courseId: string) => {
    const res = await api.post(`/skill-development/courses/${courseId}/enroll`);
    return res.data;
  },

  getMyLearning: async () => {
    const res = await api.get('/skill-development/my-learning');
    return res.data as {
      success: boolean;
      items: Array<{ enrollment: SkillEnrollmentItem; course: SkillCourseItem }>;
    };
  },

  toggleLessonProgress: async (courseId: string, lessonId: string) => {
    const res = await api.post(`/skill-development/my-learning/${courseId}/lessons/${lessonId}/toggle`);
    return res.data;
  },

  getTechnicalTutors: async (params: { courseId?: string; subCategory?: string; teachingType: 'PUBLIC' | 'PRIVATE' }) => {
    const res = await api.get('/skill-development/tutors/technical', { params });
    return res.data as { success: boolean; teachingType: 'PUBLIC' | 'PRIVATE'; tutors: SkillTutorItem[] };
  },

  createTutorRequest: async (payload: {
    tutorId: string;
    courseId: string;
    classroomType: 'PUBLIC' | 'PRIVATE';
    preferredSchedule?: string;
    learningMessage?: string;
    teachingLanguages?: string[];
  }) => {
    const res = await api.post('/skill-development/tutors/requests', payload);
    return res.data;
  },

  getMyTutorRequests: async () => {
    const res = await api.get('/skill-development/tutors/my-requests');
    return res.data as { success: boolean; requests: SkillTutorRequestItem[] };
  },

  submitPaymentReference: async (requestId: string, payload: { paymentMethod: string; paymentReference: string }) => {
    const res = await api.post(`/skill-development/tutors/requests/${requestId}/submit-payment`, payload);
    return res.data;
  },

  getPublicClassrooms: async () => {
    const res = await api.get('/skill-development/classrooms/public');
    return res.data;
  },

  getPrivateClassrooms: async () => {
    const res = await api.get('/skill-development/classrooms/private');
    return res.data;
  },

  updateGoogleClassroomState: async (payload: {
    classroomId: string;
    classroomType: 'PUBLIC' | 'PRIVATE';
    nextState: 'Available' | 'Invitation Opened' | 'Awaiting Confirmation' | 'Joined' | 'Closed';
  }) => {
    const res = await api.post('/skill-development/classrooms/google-state', payload);
    return res.data;
  },

  getPracticeAndAssessments: async () => {
    const res = await api.get('/skill-development/practice');
    return res.data;
  },

  submitAssessment: async (assessmentId: string, answers: Record<string, number>) => {
    const res = await api.post(`/skill-development/practice/${assessmentId}/submit`, { answers });
    return res.data;
  },

  getCertifications: async () => {
    const res = await api.get('/skill-development/certifications');
    return res.data;
  },

  downloadCertificatePdf: async (certificateId: string) => {
    const res = await api.get(`/certificates/download/${encodeURIComponent(certificateId)}`, {
      responseType: 'blob',
    });
    return res.data as Blob;
  },

  getUpgradeSkills: async () => {
    const res = await api.get('/skill-development/upgrade-skills');
    return res.data;
  },

  updateUpgradeSkills: async (payload: { skillsToImprove?: string[]; currentSkillLevel?: string }) => {
    const res = await api.put('/skill-development/upgrade-skills', payload);
    return res.data;
  },

  getSchemes: async (params?: { search?: string; category?: string }) => {
    const res = await api.get('/skill-development/schemes', { params });
    return res.data;
  },

  getJobs: async (params?: {
    type?: string;
    workMode?: string;
    location?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get('/skill-development/jobs', { params });
    return res.data;
  },

  trackJobApplication: async (payload: {
    opportunityId: string;
    status: string;
    studentNotes?: string;
    confirmSubmitted?: boolean;
  }) => {
    const res = await api.post('/skill-development/jobs/applications', payload);
    return res.data;
  },

  getCareerGuidance: async () => {
    const res = await api.get('/skill-development/career-guidance');
    return res.data;
  },

  saveCareerAssessment: async (payload: {
    targetRole: string;
    preferredSector: string;
    workExperienceYears: string;
    careerGoals: string;
    interestedSkillAreas?: string[];
  }) => {
    const res = await api.put('/skill-development/career-guidance/assessment', payload);
    return res.data;
  },

  getELibrary: async (params?: {
    category?: string;
    language?: string;
    search?: string;
    view?: 'all' | 'saved' | 'recent';
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get('/skill-development/elibrary', { params });
    return res.data;
  },

  toggleELibraryBookmark: async (bookId: string) => {
    const res = await api.post(`/skill-development/elibrary/${encodeURIComponent(bookId)}/bookmark`);
    return res.data;
  },

  recordELibraryRead: async (bookId: string) => {
    const res = await api.post(`/skill-development/elibrary/${encodeURIComponent(bookId)}/read`);
    return res.data;
  },

  syncELibraryCatalog: async () => {
    const res = await api.post('/skill-development/elibrary/sync');
    return res.data;
  },

  getResources: async () => {
    const res = await api.get('/skill-development/resources');
    return res.data;
  },

  getProfileAndSettings: async () => {
    const res = await api.get('/skill-development/profile');
    return res.data;
  },

  updateProfileAndSettings: async (payload: Record<string, unknown>) => {
    const res = await api.put('/skill-development/profile', payload);
    return res.data;
  },

  getNotifications: async () => {
    const res = await api.get('/skill-development/notifications');
    return res.data;
  },

  markNotificationRead: async (id: string) => {
    const res = await api.put(`/skill-development/notifications/${id}/read`);
    return res.data;
  },

  // Teacher Portal Skill Integration
  getTeacherPreferences: async () => {
    const res = await api.get('/skill-development/teacher/preferences');
    return res.data;
  },

  updateTeacherPreferences: async (payload: Record<string, unknown>) => {
    const res = await api.put('/skill-development/teacher/preferences', payload);
    return res.data;
  },

  getTeacherSkillRequests: async () => {
    const res = await api.get('/skill-development/teacher/requests');
    return res.data as { success: boolean; requests: SkillTutorRequestItem[] };
  },

  decideSkillTutorRequest: async (requestId: string, decision: 'Accepted' | 'Rejected', note = '') => {
    const res = await api.patch(`/skill-development/teacher/requests/${requestId}/decision`, { decision, note });
    return res.data;
  },

  verifySkillPayment: async (requestId: string) => {
    const res = await api.patch(`/skill-development/teacher/requests/${requestId}/verify-payment`);
    return res.data;
  },

  scheduleSkillClassroom: async (
    requestId: string,
    payload: { className?: string; scheduleDay: string; startTime: string; endTime: string; meetUrl?: string; description?: string }
  ) => {
    const res = await api.post(`/skill-development/teacher/requests/${requestId}/schedule`, payload);
    return res.data;
  },
};
