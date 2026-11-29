import api from './api';

export interface StudentProfileData {
  studentId: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  institution: string;
  department: string;
  academicYear: string;
  preferredLanguage: string;
  teachingLanguage: string;
  accessibilityPreferences: {
    highContrast: boolean;
    screenReader: boolean;
    captionsEnabled: boolean;
    fontSize: string;
  };
  learningGoals: string[];
  bio: string;
}

export interface DashboardSummary {
  profile: StudentProfileData;
  progress: {
    attendancePercentage: number;
    completedLessons: number;
    pendingLessons: number;
    learningStreakDays: number;
    overallScore: number;
  };
  bpl: {
    isVerified: boolean;
    status: string;
    annualIncome?: number;
    files?: any;
  };
  unreadNotificationsCount: number;
  enrolledClassesCount: number;
  assignmentsPendingCount: number;
}

export interface OpportunityItem {
  _id: string;
  opportunityId: string;
  id?: string;
  title: string;
  role?: string;
  opportunityType: string;
  companyId?: string;
  companyName: string;
  company?: string;
  companyLogo?: string;
  industry?: string;
  opportunityCategory: string;
  shortDescription: string;
  detailedDescription?: string;
  responsibilities?: string[];
  requiredDepartments: string[];
  eligibleDegrees?: string[];
  eligibleAcademicYears?: string[];
  requiredSkills: string[];
  preferredSkills?: string[];
  skills?: string[];
  qualification: string;
  location: string;
  state: string;
  district?: string;
  workMode: string;
  experienceLevel?: string;
  isFresherFriendly: boolean;
  internshipDuration?: string;
  workingHours?: string;
  stipend?: string;
  salaryRange?: string;
  stipendOrSalary?: string;
  compensationType: string;
  benefits?: string[];
  vacanciesCount?: number;
  selectionProcess?: string;
  requiredDocuments?: string[];
  applicationInstructions?: string;
  applicationOpenDate?: string;
  applicationDeadline?: string;
  deadline?: string;
  officialApplicationUrl: string;
  officialUrl?: string;
  officialSourceUrl?: string;
  sourceWebsite?: string;
  sourceType?: string;
  verificationStatus?: string;
  isVerified?: boolean;
  publicationStatus?: string;
  isTamilNaduPriority: boolean;
  isSaved?: boolean;
  isApplied?: boolean;
  applicationStatus?: string | null;
}

export interface OpportunityApplicationItem {
  _id: string;
  applicationId: string;
  opportunityId: string;
  opportunityDetails?: OpportunityItem;
  companyName: string;
  opportunityTitle: string;
  status: 'Saved' | 'Ready to Apply' | 'Applied' | 'Application Under Review' | 'Shortlisted' | 'Interview Scheduled' | 'Selected' | 'Rejected' | 'Withdrawn' | 'Closed';
  appliedDate?: string;
  officialPortalUrl?: string;
  resumeUsedTitle?: string;
  resumeUsedId?: string;
  interviewDate?: string;
  studentNotes?: string;
  timeline?: Array<{
    status: string;
    date: string;
    note: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface StudentResumeItem {
  _id: string;
  resumeId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  headline: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CompanyItem {
  _id: string;
  companyId: string;
  name: string;
  logo: string;
  industry: string;
  headquarters: string;
  tamilNaduPresence: boolean;
  tamilNaduLocations: string[];
  officialCareerUrl: string;
  description: string;
  hiringDomains: string[];
  verifiedPartner: boolean;
}

export interface OpportunityFilterParams {
  search?: string;
  type?: string;
  category?: string;
  locationScope?: string;
  state?: string;
  district?: string;
  workMode?: string;
  compensation?: string;
  department?: string;
  isFresher?: string;
  status?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export interface CareerRoadmapStep {
  stepNumber: number;
  level: string;
  title: string;
  duration: string;
  description: string;
  topicsToCover?: string[];
  recommendedFreeCourses?: Array<{ name: string; platform: string; url: string; isFree: boolean }>;
  practicalMilestone?: string;
  suggestedTools?: string[];
  estimatedWeeks?: number;
  isCompleted?: boolean;
}

export interface CareerCertification {
  name: string;
  issuer: string;
  difficulty?: string;
  url?: string;
  isFree?: boolean;
}

export interface CareerProject {
  title: string;
  difficulty?: string;
  description: string;
  deliverables?: string[];
}

export interface CareerOfficialSource {
  title: string;
  url: string;
  type?: string;
}

export interface CareerPathwayItem {
  _id: string;
  careerId: string;
  title: string;
  category: string;
  careerType: string;
  shortDescription: string;
  detailedOverview?: string;
  whatDoesProfessionalDo?: string;
  dailyResponsibilities?: string[];
  relevantDepartments?: string[];
  educationLevels?: string[];
  requiredEducationalQualification?: string;
  suitableAcademicYears?: string[];
  coreSkills?: string[];
  technicalSkills?: string[];
  toolsAndTechnologies?: string[];
  softSkills?: string[];
  programmingLanguages?: string[];
  difficultyLevel?: string;
  certifications?: CareerCertification[];
  suggestedProjects?: CareerProject[];
  higherEducationOptions?: Array<{ degree: string; field: string; examsRequired: string; topInstitutesInIndia: string }>;
  careerGrowthPath?: Array<{ level: string; typicalRole: string; experienceRange: string; responsibilities: string }>;
  specializations?: string[];
  relatedCareers?: string[];
  industryApplications?: string[];
  learningResources?: Array<{ title: string; provider: string; url: string; cost: string; type: string }>;
  roadmapSteps?: CareerRoadmapStep[];
  officialSources?: CareerOfficialSource[];
  isTamilNaduPriority?: boolean;
  isSaved?: boolean;
  matchType?: string;
  matchReason?: string;
}

export interface StudentCareerPlanData {
  studentId: string;
  selectedCareerIds: string[];
  primaryCareerGoal?: {
    careerId: string;
    title: string;
    category: string;
    targetYear?: string;
    selectedAt: string;
  };
  savedRoadmaps?: Array<{
    careerId: string;
    careerTitle: string;
    totalSteps: number;
    completedSteps: number;
    startedAt: string;
  }>;
  completedRoadmapSteps?: Array<{
    careerId: string;
    stepNumber: number;
    stepTitle: string;
    completedAt: string;
  }>;
  savedCertifications?: Array<{
    name: string;
    issuer: string;
    careerId?: string;
    status: string;
  }>;
  completedProjects?: Array<{
    title: string;
    careerId?: string;
    projectUrl?: string;
    status: string;
  }>;
  preferenceAssessment?: {
    preferredTypes: string[];
    technicalInterests: string[];
    preferredIndustry: string;
    careerPace: string;
    updatedAt: string;
  };
  personalNotes?: Array<{
    id: string;
    careerId?: string;
    note: string;
    createdAt: string;
  }>;
  progressPercentage: number;
}

export const studentService = {
  // 1. Profile & Dashboard
  getProfile: async () => {
    try {
      const res = await api.get<{ success: boolean; profile: StudentProfileData }>('/student/profile');
      return res.data?.profile;
    } catch (e) {
      return null;
    }
  },

  updateProfile: async (data: Partial<StudentProfileData>) => {
    const res = await api.put<{ success: boolean; profile: StudentProfileData; message: string }>('/student/profile', data);
    return res.data;
  },

  getDashboardSummary: async (): Promise<DashboardSummary | null> => {
    try {
      const res = await api.get<{ success: boolean; summary: DashboardSummary }>('/student/dashboard-summary');
      return res.data?.summary || null;
    } catch (e) {
      console.warn('Dashboard summary fetch error:', e);
      return null;
    }
  },

  // 2. Private Classrooms
  getPrivateClassrooms: async () => {
    try {
      const res = await api.get<{ success: boolean; classrooms: any[] }>('/student/private-classrooms');
      return res.data?.classrooms || [];
    } catch (e) {
      return [];
    }
  },

  joinPrivateClassroom: async (code: string) => {
    const res = await api.post<{ success: boolean; message: string; classroom?: any; alreadyEnrolled?: boolean; error?: string }>('/student/private-classrooms/join-code', { code });
    return res.data;
  },

  // 3. Tutors
  getTutors: async (params?: { subject?: string; language?: string }) => {
    try {
      const res = await api.get<{ success: boolean; tutors: any[] }>('/student/tutors', { params });
      return res.data?.tutors || [];
    } catch (e) {
      return [];
    }
  },

  getTutorRequests: async () => {
    try {
      const res = await api.get<{ success: boolean; requests: any[] }>('/student/tutors/requests');
      return res.data?.requests || [];
    } catch (e) {
      return [];
    }
  },

  createTutorRequest: async (data: { tutorId: string; tutorName: string; subject: string; message: string; preferredTime?: string }) => {
    const res = await api.post<{ success: boolean; message: string; request: any }>('/student/tutors/request', data);
    return res.data;
  },

  // 4. Offline Learning
  getOfflineResources: async (params?: { category?: string; search?: string }) => {
    try {
      const res = await api.get<{ success: boolean; resources: any[] }>('/student/offline-resources', { params });
      return res.data?.resources || [];
    } catch (e) {
      return [];
    }
  },

  syncOfflineProgress: async (resourceId: string, syncProgressPercent: number) => {
    const res = await api.post<{ success: boolean; message: string }>('/student/offline-resources/sync', { resourceId, syncProgressPercent });
    return res.data;
  },

  // 5. Scholarships & Tracker (1000+ Dynamic Explorer)
  getScholarships: async (params?: {
    search?: string;
    category?: string;
    sector?: string;
    educationLevel?: string;
    department?: string;
    academicYear?: string;
    state?: string;
    status?: string;
    minAmount?: number;
    maxIncome?: number;
    sortBy?: string;
    bookmarkedOnly?: boolean;
    page?: number;
    limit?: number;
  }) => {
    try {
      const res = await api.get<{
        success: boolean;
        scholarships: any[];
        total?: number;
        totalCount?: number;
        page: number;
        totalPages: number;
        hasMore: boolean;
      }>('/student/scholarships', { params });
      return {
        ...res.data,
        total: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
        totalCount: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
      };
    } catch (e) {
      return { success: false, scholarships: [], total: 0, totalCount: 0, page: 1, totalPages: 1, hasMore: false };
    }
  },

  getScholarshipById: async (id: string) => {
    const res = await api.get<{ success: boolean; scholarship: any }>('/student/scholarships/' + id);
    return res.data?.scholarship;
  },

  getRecommendedScholarships: async () => {
    try {
      const res = await api.get<{ success: boolean; recommended: any[]; studentProfile: any }>('/student/scholarships/recommended');
      return res.data;
    } catch (e) {
      return { success: false, recommended: [], studentProfile: null };
    }
  },

  getScholarshipCategories: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        totalCount: number;
        categories: { name: string; count: number }[];
        sectors: { name: string; count: number }[];
      }>('/student/scholarships/categories');
      return res.data;
    } catch (e) {
      return { success: false, totalCount: 0, categories: [], sectors: [] };
    }
  },

  bookmarkScholarship: async (id: string) => {
    const res = await api.post<{ success: boolean; bookmarked: boolean }>('/student/scholarships/' + id + '/bookmark');
    return res.data;
  },

  getScholarshipTracker: async () => {
    try {
      const res = await api.get<{ success: boolean; trackerItems: any[] }>('/student/scholarship-tracker');
      return res.data?.trackerItems || [];
    } catch (e) {
      return [];
    }
  },

  addToScholarshipTracker: async (data: {
    scholarshipId: string;
    scholarshipTitle: string;
    provider?: string;
    category?: string;
    amount?: string;
    deadline?: string;
    officialUrl?: string;
    trackingStatus?: string;
    status?: string;
    notes?: string;
    applicationReference?: string;
    appliedAt?: string;
  }) => {
    const res = await api.post<{ success: boolean; message: string; item: any }>('/student/scholarship-tracker', data);
    return res.data;
  },

  updateScholarshipTrackerStatus: async (
    id: string,
    data: {
      status?: string;
      trackingStatus?: string;
      notes?: string;
      submissionDate?: string;
      applicationReference?: string;
      appliedAt?: string;
    }
  ) => {
    const res = await api.put<{ success: boolean; message: string; item: any }>('/student/scholarship-tracker/' + id, data);
    return res.data;
  },

  deleteFromScholarshipTracker: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>('/student/scholarship-tracker/' + id);
    return res.data;
  },

  // 6. Support Programmes (Health, Food, Transport)
  getSupportProgrammes: async (type?: 'health' | 'food' | 'transport') => {
    try {
      const res = await api.get<{ success: boolean; programmes: any[] }>('/student/support-programmes', { params: { type } });
      return res.data?.programmes || [];
    } catch (e) {
      return [];
    }
  },

  // 6.5. Health & Wellness Schemes Explorer (1000+ Welfare Opportunities)
  getHealthWellnessSchemes: async (params?: {
    search?: string;
    category?: string;
    sector?: string;
    coverageType?: string;
    state?: string;
    freeOnly?: boolean;
    cashlessOnly?: boolean;
    financialOnly?: boolean;
    emergencyOnly?: boolean;
    bookmarkedOnly?: boolean;
    sortBy?: string;
    page?: number;
    limit?: number;
  }) => {
    try {
      const res = await api.get<{
        success: boolean;
        schemes: any[];
        total: number;
        totalCount: number;
        page: number;
        totalPages: number;
        hasMore: boolean;
      }>('/health-wellness/schemes', { params });
      return {
        ...res.data,
        total: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
        totalCount: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
      };
    } catch (e) {
      return { success: false, schemes: [], total: 0, totalCount: 0, page: 1, totalPages: 1, hasMore: false };
    }
  },

  getHealthWellnessSchemeById: async (id: string) => {
    const res = await api.get<{ success: boolean; scheme: any }>('/health-wellness/schemes/' + id);
    return res.data?.scheme;
  },

  getRecommendedHealthSchemes: async () => {
    try {
      const res = await api.get<{ success: boolean; recommended: any[]; studentProfile: any }>('/health-wellness/recommended');
      return res.data;
    } catch (e) {
      return { success: false, recommended: [], studentProfile: null };
    }
  },

  getHealthWellnessCategories: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        totalCount: number;
        categories: { name: string; count: number }[];
        sectors: { name: string; count: number }[];
        coverageTypes: { name: string; count: number }[];
      }>('/health-wellness/categories');
      return res.data;
    } catch (e) {
      return { success: false, totalCount: 0, categories: [], sectors: [], coverageTypes: [] };
    }
  },

  bookmarkHealthScheme: async (id: string) => {
    const res = await api.post<{ success: boolean; bookmarked: boolean }>('/health-wellness/schemes/' + id + '/bookmark');
    return res.data;
  },

  // Student Welfare Requests System
  submitWelfareRequest: async (data: {
    schemeId: string;
    schemeTitle: string;
    provider?: string;
    category?: string;
    requestDescription: string;
    notes?: string;
    supportType?: string;
    urgencyLevel?: string;
    supportingDocuments?: string[];
    contactPhone?: string;
  }) => {
    const res = await api.post<{ success: boolean; message: string; request: any }>('/health-wellness/welfare-requests', data);
    return res.data;
  },

  getStudentWelfareRequests: async () => {
    try {
      const res = await api.get<{ success: boolean; requests: any[] }>('/health-wellness/welfare-requests');
      return res.data?.requests || [];
    } catch (e) {
      return [];
    }
  },

  getStudentWelfareRequestById: async (id: string) => {
    const res = await api.get<{ success: boolean; request: any }>('/health-wellness/welfare-requests/' + id);
    return res.data?.request;
  },

  // 6.6. Campus Food & Nutrition Support (1,000+ Genuine Scheme Explorer)
  getFoodNutritionSchemes: async (params?: {
    search?: string;
    category?: string;
    providerType?: string;
    coverageType?: string;
    eligibility?: string;
    state?: string;
    district?: string;
    status?: string;
    bookmarkedOnly?: boolean;
    sortBy?: string;
    page?: number;
    limit?: number;
  }) => {
    try {
      const res = await api.get<{
        success: boolean;
        schemes: any[];
        total: number;
        totalCount: number;
        page: number;
        totalPages: number;
        hasMore: boolean;
      }>('/food-support/schemes', { params });
      return {
        ...res.data,
        total: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
        totalCount: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
      };
    } catch (e) {
      return { success: false, schemes: [], total: 0, totalCount: 0, page: 1, totalPages: 1, hasMore: false };
    }
  },

  getFoodNutritionSchemeById: async (id: string) => {
    const res = await api.get<{ success: boolean; scheme: any }>('/food-support/schemes/' + id);
    return res.data?.scheme;
  },

  getRecommendedFoodSchemes: async () => {
    try {
      const res = await api.get<{ success: boolean; recommended: any[]; studentProfile: any }>('/food-support/recommended');
      return res.data;
    } catch (e) {
      return { success: false, recommended: [], studentProfile: null };
    }
  },

  getFoodNutritionCategories: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        totalSchemes: number;
        categories: { name: string; icon: string; description: string; count: number }[];
        providerTypes: { name: string; count: number }[];
        coverageTypes: { name: string; count: number }[];
      }>('/food-support/categories');
      return res.data;
    } catch (e) {
      return { success: false, totalSchemes: 0, categories: [], providerTypes: [], coverageTypes: [] };
    }
  },

  bookmarkFoodScheme: async (id: string) => {
    const res = await api.post<{ success: boolean; bookmarked: boolean; bookmarkCount?: number }>('/food-support/schemes/' + id + '/bookmark');
    return res.data;
  },

  submitFoodSupportRequest: async (data: {
    schemeId: string;
    schemeTitle: string;
    provider?: string;
    category?: string;
    requestDescription: string;
    notes?: string;
    supportType?: string;
    urgencyLevel?: string;
    supportingDocuments?: string[];
    contactPhone?: string;
  }) => {
    const res = await api.post<{ success: boolean; message: string; request: any }>('/food-support/requests', data);
    return res.data;
  },

  getStudentFoodSupportRequests: async () => {
    try {
      const res = await api.get<{ success: boolean; requests: any[] }>('/food-support/requests');
      return res.data?.requests || [];
    } catch (e) {
      return [];
    }
  },

  getStudentFoodSupportRequestById: async (id: string) => {
    const res = await api.get<{ success: boolean; request: any }>('/food-support/requests/' + id);
    return res.data?.request;
  },

  // 6.7. Student Transport Concession & Travel Pass (1,000+ Explorer)
  getTransportSchemes: async (params?: {
    search?: string;
    category?: string;
    benefitType?: string;
    state?: string;
    district?: string;
    transportType?: string;
    eligibility?: string;
    isFree?: boolean;
    isTamilNadu?: boolean;
    status?: string;
    bookmarkedOnly?: boolean;
    sortBy?: string;
    page?: number;
    limit?: number;
  }) => {
    try {
      const res = await api.get<{
        success: boolean;
        schemes: any[];
        total: number;
        totalCount: number;
        freeCount: number;
        tnCount: number;
        subsidizedCount: number;
        lowCostCount: number;
        page: number;
        totalPages: number;
        hasMore: boolean;
      }>('/transport/schemes', { params });
      return {
        ...res.data,
        total: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
        totalCount: res.data?.totalCount !== undefined ? res.data?.totalCount : (res.data?.total || 0),
      };
    } catch (e) {
      return { success: false, schemes: [], total: 0, totalCount: 0, freeCount: 0, tnCount: 0, subsidizedCount: 0, lowCostCount: 0, page: 1, totalPages: 1, hasMore: false };
    }
  },

  getTransportSchemeById: async (id: string) => {
    const res = await api.get<{ success: boolean; scheme: any }>('/transport/schemes/' + id);
    return res.data?.scheme;
  },

  getRecommendedTransportSchemes: async () => {
    try {
      const res = await api.get<{ success: boolean; recommended: any[]; studentProfile: any }>('/transport/recommended');
      return res.data;
    } catch (e) {
      return { success: false, recommended: [], studentProfile: null };
    }
  },

  getTransportCategories: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        totalSchemes: number;
        freeCount: number;
        tnCount: number;
        subsidizedCount: number;
        lowCostCount: number;
        categories: { name: string; icon: string; description: string; count: number }[];
        states: { name: string; count: number }[];
        transportTypes: { name: string; count: number }[];
      }>('/transport/categories');
      return res.data;
    } catch (e) {
      return { success: false, totalSchemes: 0, freeCount: 0, tnCount: 0, subsidizedCount: 0, lowCostCount: 0, categories: [], states: [], transportTypes: [] };
    }
  },

  bookmarkTransportScheme: async (id: string) => {
    const res = await api.post<{ success: boolean; bookmarked: boolean; bookmarkCount?: number }>('/transport/schemes/' + id + '/bookmark');
    return res.data;
  },

  submitTransportApplication: async (data: {
    schemeId: string;
    passType?: string;
    sourceLocation?: string;
    destinationLocation?: string;
    routeDetails?: string;
    travelRequirements: string;
    contactPhone?: string;
    supportingDocuments?: string[];
  }) => {
    const res = await api.post<{ success: boolean; message: string; application: any }>('/transport/applications', data);
    return res.data;
  },

  getStudentTransportApplications: async () => {
    try {
      const res = await api.get<{ success: boolean; applications: any[] }>('/transport/applications');
      return res.data?.applications || [];
    } catch (e) {
      return [];
    }
  },

  getStudentTransportApplicationById: async (id: string) => {
    const res = await api.get<{ success: boolean; application: any }>('/transport/applications/' + id);
    return res.data?.application;
  },

  getSupportRequests: async () => {
    try {
      const res = await api.get<{ success: boolean; requests: any[] }>('/student/support-requests');
      return res.data?.requests || [];
    } catch (e) {
      return [];
    }
  },

  createSupportRequest: async (data: { programmeId: string; programmeTitle: string; type: string; notes?: string }) => {
    const res = await api.post<{ success: boolean; message: string; request: any }>('/student/support-requests', data);
    return res.data;
  },

  // 7. Chatbot - Ask ELARIS
  getChatMessages: async () => {
    try {
      const res = await api.get<{ success: boolean; messages: Array<{ id: string; sender: 'user' | 'bot'; text: string; timestamp: string }> }>('/student/chatbot/messages');
      return res.data?.messages || [];
    } catch (e) {
      return [];
    }
  },

  sendChatMessage: async (text: string) => {
    const res = await api.post<{ success: boolean; messages: any[]; reply: string }>('/student/chatbot/messages', { text });
    return res.data;
  },

  clearChatMessages: async () => {
    const res = await api.delete<{ success: boolean; message: string }>('/student/chatbot/messages');
    return res.data;
  },

  // 8. Progress & Attendance
  getAttendance: async () => {
    try {
      const res = await api.get('/student/attendance');
      return res.data;
    } catch (e) {
      return {
        success: false,
        hasRecords: false,
        emptyMessageTitle: 'No Attendance Records Yet',
        emptyMessageBody: 'Your attendance information will appear here after your teacher records attendance for your classes.',
        records: [],
        summary: { totalEligibleClasses: 0, present: 0, absent: 0, late: 0, approvedLeave: 0, percentage: 0 },
        subjects: [],
        calendar: {},
        alerts: [],
        leaveRequests: [],
      };
    }
  },

  getProgress: async () => {
    try {
      const res = await api.get<{ success: boolean; progress: any }>('/student/progress');
      return res.data?.progress || { attendancePercentage: 96, completedLessons: 18, learningStreakDays: 14 };
    } catch (e) {
      return { attendancePercentage: 96, completedLessons: 18, learningStreakDays: 14 };
    }
  },

  // 9. Career & Opportunities (Comprehensive 1,000+ Guidance System)
  getCareers: async (params?: {
    search?: string;
    category?: string;
    department?: string;
    careerType?: string;
    difficulty?: string;
    page?: number;
    limit?: number;
    sort?: string;
  }) => {
    try {
      const res = await api.get<{
        success: boolean;
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        careers: CareerPathwayItem[];
        categories: string[];
      }>('/career-guidance/careers', { params });
      return res.data;
    } catch (e) {
      return { success: false, total: 0, page: 1, limit: 12, totalPages: 1, careers: [], categories: [] };
    }
  },

  getCareerById: async (id: string) => {
    try {
      const res = await api.get<{ success: boolean; career: CareerPathwayItem }>('/career-guidance/careers/' + id);
      return res.data?.career || null;
    } catch (e) {
      return null;
    }
  },

  getCareerCategories: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        categories: Array<{ category: string; count: number }>;
        distinctDepartments: string[];
        totalPublished: number;
      }>('/career-guidance/categories');
      return res.data;
    } catch (e) {
      return { success: false, categories: [], distinctDepartments: [], totalPublished: 0 };
    }
  },

  getRecommendedCareers: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        studentProfile: any;
        recommendedCareers: CareerPathwayItem[];
        departmentCareers: CareerPathwayItem[];
        otherPossibilities: CareerPathwayItem[];
      }>('/career-guidance/recommended');
      return res.data;
    } catch (e) {
      return { success: false, studentProfile: null, recommendedCareers: [], departmentCareers: [], otherPossibilities: [] };
    }
  },

  getCareerRoadmap: async (careerId: string) => {
    try {
      const res = await api.get<{
        success: boolean;
        careerId: string;
        title: string;
        category: string;
        totalSteps: number;
        completedCount: number;
        progressPercentage: number;
        roadmapSteps: CareerRoadmapStep[];
      }>('/career-guidance/roadmaps/' + careerId);
      return res.data;
    } catch (e) {
      return null;
    }
  },

  getGovernmentExams: async (search?: string, department?: string) => {
    try {
      const res = await api.get<{
        success: boolean;
        total: number;
        tamilNaduCount: number;
        examinations: CareerPathwayItem[];
      }>('/career-guidance/government-exams', { params: { search, department } });
      return res.data;
    } catch (e) {
      return { success: false, total: 0, tamilNaduCount: 0, examinations: [] };
    }
  },

  getStudentCareerPlan: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        plan: StudentCareerPlanData;
        bookmarkedCareers: CareerPathwayItem[];
      }>('/career-guidance/plan');
      return res.data;
    } catch (e) {
      return null;
    }
  },

  updateStudentCareerPlan: async (data: Partial<StudentCareerPlanData>) => {
    const res = await api.put<{ success: boolean; plan: StudentCareerPlanData }>('/career-guidance/plan', data);
    return res.data;
  },

  toggleRoadmapStep: async (careerId: string, stepNumber: number, stepTitle: string, isCompleted: boolean) => {
    const res = await api.post<{
      success: boolean;
      isCompleted: boolean;
      careerProgress: number;
      overallProgress: number;
      plan: StudentCareerPlanData;
    }>('/career-guidance/roadmaps/steps/toggle', { careerId, stepNumber, stepTitle, isCompleted });
    return res.data;
  },

  toggleCareerBookmark: async (careerId: string) => {
    const res = await api.post<{ success: boolean; isSaved: boolean; careerId: string }>(
      '/career-guidance/careers/' + careerId + '/bookmark'
    );
    return res.data;
  },

  askCareerAi: async (prompt: string, careerId?: string, careerTitle?: string, careerCategory?: string) => {
    const res = await api.post<{ success: boolean; answer: string; source: string }>(
      '/career-guidance/ask-ai',
      { prompt, careerId, careerTitle, careerCategory }
    );
    return res.data;
  },

  getCareerPathways: async () => {
    try {
      const res = await api.get<{ success: boolean; careers: any[]; pathways?: any[] }>('/career-guidance/careers?limit=50');
      return res.data?.careers || res.data?.pathways || [];
    } catch (e) {
      return [];
    }
  },

  saveCareerPathway: async (id: string) => {
    const res = await api.post<{ success: boolean; isSaved: boolean }>('/career-guidance/careers/' + id + '/bookmark');
    return res.data;
  },

  applyOpportunity: async (id: string) => {
    const res = await api.post<{ success: boolean; message: string }>('/opportunities/save/' + id);
    return res.data;
  },

  // 10. Certificates
  getCertificates: async (params?: { category?: string; search?: string; sort?: string }) => {
    try {
      const res = await api.get<{ success: boolean; certificates: any[]; stats: any }>('/student/certificates', { params });
      return {
        certificates: res.data?.certificates || [],
        stats: res.data?.stats || {
          totalCertificates: 0,
          validCertificates: 0,
          goldCount: 0,
          silverCount: 0,
          bronzeCount: 0,
          meritCount: 0,
          verifiedSkillsCount: 0,
          verifiedSkills: [],
          averageScore: 0,
        }
      };
    } catch (e) {
      return {
        certificates: [],
        stats: {
          totalCertificates: 0,
          validCertificates: 0,
          goldCount: 0,
          silverCount: 0,
          bronzeCount: 0,
          meritCount: 0,
          verifiedSkillsCount: 0,
          verifiedSkills: [],
          averageScore: 0,
        }
      };
    }
  },

  getCertificateById: async (certificateId: string) => {
    try {
      const res = await api.get<{ success: boolean; certificate: any }>('/student/certificates/' + certificateId);
      return res.data?.certificate || null;
    } catch (e) {
      return null;
    }
  },

  verifyCertificatePublic: async (certificateId: string) => {
    try {
      const res = await api.get<{ success: boolean; status: string; isAuthentic: boolean; certificate: any; message?: string }>('/certificates/verify/' + certificateId);
      return res.data;
    } catch (e: any) {
      return {
        success: false,
        status: 'NOT_FOUND',
        isAuthentic: false,
        message: e.response?.data?.message || 'Certificate record not found in national registry.',
      };
    }
  },

  // 11. Assessments
  getAssessments: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        stats: {
          totalAssigned: number;
          upcomingCount: number;
          availableCount: number;
          inProgressCount: number;
          completedCount: number;
          missedCount: number;
        };
        assessments: any[];
        submissions: any[];
      }>('/student/assessments');
      return {
        stats: res.data?.stats || {
          totalAssigned: 0,
          upcomingCount: 0,
          availableCount: 0,
          inProgressCount: 0,
          completedCount: 0,
          missedCount: 0,
        },
        assessments: res.data?.assessments || [],
        submissions: res.data?.submissions || [],
      };
    } catch (e) {
      return {
        stats: {
          totalAssigned: 0,
          upcomingCount: 0,
          availableCount: 0,
          inProgressCount: 0,
          completedCount: 0,
          missedCount: 0,
        },
        assessments: [],
        submissions: [],
      };
    }
  },

  getAssessmentById: async (id: string) => {
    const res = await api.get<{ success: boolean; assessment: any; submission: any }>('/student/assessments/' + id);
    return res.data;
  },

  startAssessment: async (id: string) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      attempt: any;
      assessment: any;
      remainingSeconds: number;
    }>('/student/assessments/' + id + '/start');
    return res.data;
  },

  updateAssessmentAttempt: async (id: string, answers: any, markedForReview?: string[]) => {
    const res = await api.patch<{ success: boolean; remainingSeconds: number; attempt: any }>(
      '/student/assessments/' + id + '/attempt',
      { answers, markedForReview }
    );
    return res.data;
  },

  submitAssessment: async (id: string, answers: any, timeTakenMinutes?: number) => {
    const res = await api.post<{ success: boolean; message: string; submission: any }>(
      '/student/assessments/' + id + '/submit',
      { answers, timeTakenMinutes }
    );
    return res.data;
  },

  getAssessmentResult: async (id: string) => {
    const res = await api.get<{ success: boolean; assessment: any; submission: any }>(
      '/student/assessments/' + id + '/result'
    );
    return res.data;
  },

  // 12. Safety & Anonymous Messages
  submitSafetyReport: async (data: {
    category: string;
    incidentDate?: string;
    platform?: string;
    description: string;
    isAnonymous?: boolean;
    evidenceFiles?: any[];
  }) => {
    const res = await api.post<{ success: boolean; message: string; referenceId?: string; report: any }>('/student/safety/reports', data);
    return res.data;
  },

  getSafetyReports: async () => {
    try {
      const res = await api.get<{ success: boolean; reports: any[] }>('/student/safety/reports');
      return res.data?.reports || [];
    } catch (e) {
      return [];
    }
  },

  getTrustedContacts: async () => {
    try {
      const res = await api.get<{ success: boolean; contacts: any[] }>('/student/safety/trusted-contacts');
      return res.data?.contacts || [];
    } catch (e) {
      return [];
    }
  },

  addTrustedContact: async (data: {
    name: string;
    relationship: string;
    phone: string;
    email?: string;
    isEmergencyContact?: boolean;
  }) => {
    const res = await api.post<{ success: boolean; message: string; contact: any; demoCode?: string }>(
      '/student/safety/trusted-contacts',
      data
    );
    return res.data;
  },

  verifyTrustedContact: async (id: string, code: string) => {
    const res = await api.post<{ success: boolean; message: string; contact: any }>(
      `/student/safety/trusted-contacts/${id}/verify`,
      { code }
    );
    return res.data;
  },

  deleteTrustedContact: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/student/safety/trusted-contacts/${id}`);
    return res.data;
  },

  checkLinkSafety: async (urlOrText: string) => {
    const res = await api.post<{
      success: boolean;
      input: string;
      safetyScore: number;
      verdict: 'SAFE' | 'SUSPICIOUS' | 'DANGEROUS';
      warnings: string[];
      safetyPointers: string[];
      analyzedAt: string;
    }>('/student/safety/check-link', { urlOrText });
    return res.data;
  },

  scanHarmfulContent: async (content: string) => {
    const res = await api.post<{
      success: boolean;
      analysis: {
        score: number;
        severity: 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
        detectedCategories: string[];
        flaggedPhrases: string[];
        recommendedActions: string[];
        suggestedCategory: string;
      };
    }>('/student/safety/scan-content', { content });
    return res.data;
  },

  trackSafetyReport: async (refId: string) => {
    const res = await api.get<{
      success: boolean;
      report: any;
    }>(`/student/safety-reports/track/${encodeURIComponent(refId)}`);
    return res.data;
  },

  sendAnonymousMessage: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; referenceId?: string; report?: any; anonMessage?: any }>('/student/anonymous-messages', data);
    return res.data;
  },

  getAnonymousMessages: async () => {
    try {
      const res = await api.get<{ success: boolean; messages: any[]; reports?: any[] }>('/student/anonymous-messages');
      return res.data?.reports || res.data?.messages || [];
    } catch (e) {
      return [];
    }
  },

  sendAnonymousFollowUp: async (id: string, messageText: string) => {
    const res = await api.post('/student/anonymous-messages/' + id + '/follow-up', { messageText });
    return res.data;
  },

  // 13. Notifications
  getNotifications: async () => {
    try {
      const res = await api.get<{ success: boolean; notifications: any[] }>('/student/notifications');
      return res.data?.notifications || [];
    } catch (e) {
      return [];
    }
  },

  markNotificationRead: async (id: string) => {
    const res = await api.put<{ success: boolean; message: string }>('/student/notifications/' + id + '/read');
    return res.data;
  },

  markAllNotificationsRead: async () => {
    const res = await api.put<{ success: boolean; message: string }>('/student/notifications/read-all');
    return res.data;
  },

  // 14. Returning Learner
  getReturningLearner: async () => {
    try {
      const res = await api.get<{ success: boolean; record: any }>('/student/returning-learner');
      return res.data?.record;
    } catch (e) {
      return null;
    }
  },

  saveReturningLearner: async (data: any) => {
    const res = await api.post<{ success: boolean; message: string; record: any }>('/student/returning-learner', data);
    return res.data;
  },

  // 15. Assignments & Doubts (Homework Module)
  getAssignments: async () => {
    try {
      const res = await api.get<{ success: boolean; homework?: any[]; assignments?: any[] }>('/student/homework');
      return res.data?.homework || res.data?.assignments || [];
    } catch (e) {
      try {
        const fallback = await api.get<{ success: boolean; assignments: any[] }>('/student/assignments');
        return fallback.data?.assignments || [];
      } catch (err) {
        return [];
      }
    }
  },

  submitAssignment: async (id: string, data: any) => {
    let res;
    if (data instanceof FormData) {
      res = await api.post<{ success: boolean; message: string; assignment?: any }>('/student/homework/' + id + '/submit', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } else {
      res = await api.post<{ success: boolean; message: string; assignment?: any }>('/student/homework/' + id + '/submit', data);
    }
    return res.data;
  },

  askAssignmentDoubt: async (id: string, question: string) => {
    const res = await api.post<{ success: boolean; message: string; doubt: any }>('/student/assignments/' + id + '/doubt', { question });
    return res.data;
  },

  // 16. Global Search
  globalSearch: async (q: string) => {
    try {
      const res = await api.get<{ success: boolean; query: string; results: any }>('/student/search', { params: { q } });
      return res.data?.results || { classes: [], ebooks: [], scholarships: [] };
    } catch (e) {
      return { classes: [], ebooks: [], scholarships: [] };
    }
  },

  // 17. Learning Journey & Academic Performance Tracker
  getLearningJourney: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        student: any;
        overview: any;
        subjectPerformance: any[];
        testResults: any[];
        progressionData: any[];
        timeline: any[];
        milestones: any[];
        insights: any[];
      }>('/student/learning-journey');
      return res.data;
    } catch (e) {
      return null;
    }
  },

  submitLearningJourneyTest: async (data: { assessmentId: string; answers: Record<string, number>; timeTakenMinutes?: number }) => {
    const res = await api.post<{ success: boolean; message: string; submission: any; establishesBaseline: boolean; attemptNumber: number }>(
      '/student/learning-journey/submit-test',
      data
    );
    return res.data;
  },

  completeLearningJourneyLesson: async (data: { lessonId: string; lessonTitle: string; subject: string; source?: string }) => {
    const res = await api.post<{ success: boolean; message: string; totalCompletedLessons: number }>(
      '/student/learning-journey/complete-lesson',
      data
    );
    return res.data;
  },

  getDiagnosticAssessment: async () => {
    const res = await api.get<{ success: boolean; assessment: any }>('/student/learning-journey/diagnostic');
    return res.data?.assessment;
  },

  getCurriculumAssessments: async () => {
    const res = await api.get<{ success: boolean; assessments: any[] }>('/student/learning-journey/assessments');
    return res.data?.assessments || [];
  },

  // 18. Internship & Job Opportunities Platform
  getOpportunities: async (params?: OpportunityFilterParams) => {
    try {
      const res = await api.get<{
        success: boolean;
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        opportunities: OpportunityItem[];
      }>('/opportunities/opportunities', { params });
      return res.data;
    } catch (e) {
      return { success: false, total: 0, page: 1, limit: 24, totalPages: 0, opportunities: [] };
    }
  },

  getOpportunityById: async (id: string) => {
    try {
      const res = await api.get<{
        success: boolean;
        opportunity: OpportunityItem;
        companyProfile?: CompanyItem;
        application?: OpportunityApplicationItem;
        isSaved: boolean;
        isApplied: boolean;
      }>(`/opportunities/opportunities/${id}`);
      return res.data;
    } catch (e) {
      return null;
    }
  },

  getOpportunityFacets: async () => {
    try {
      const res = await api.get<{
        success: boolean;
        totalOpportunities: number;
        totalCompanies: number;
        tamilNaduCount: number;
        byType: Record<string, number>;
        byCategory: Record<string, number>;
        byWorkMode: Record<string, number>;
        byCompensation: Record<string, number>;
        states: string[];
        tamilNaduDistricts: string[];
        departments: string[];
      }>('/opportunities/categories');
      return res.data;
    } catch (e) {
      return null;
    }
  },

  getRecommendedOpportunities: async () => {
    try {
      const res = await api.get<any>('/opportunities/recommended');
      return res.data?.sections || res.data || null;
    } catch (e) {
      return null;
    }
  },

  toggleSaveOpportunity: async (id: string) => {
    const res = await api.post<{ success: boolean; isSaved: boolean; message: string }>(`/opportunities/save/${id}`);
    return res.data;
  },

  trackOpportunityApplication: async (data: {
    opportunityId: string;
    status?: string;
    studentNotes?: string;
    resumeUsedTitle?: string;
    interviewDate?: string;
  }) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      application: OpportunityApplicationItem;
    }>('/opportunities/track', data);
    return res.data;
  },

  getStudentApplications: async (status?: string) => {
    try {
      const res = await api.get<{
        success: boolean;
        total: number;
        applications: OpportunityApplicationItem[];
        statusCounts: Record<string, number>;
      }>('/opportunities/applications', { params: { status } });
      return res.data;
    } catch (e) {
      return { success: false, total: 0, applications: [], statusCounts: {} };
    }
  },

  updateStudentApplication: async (id: string, data: { status?: string; studentNotes?: string; interviewDate?: string; note?: string }) => {
    const res = await api.put<{ success: boolean; message: string; application: OpportunityApplicationItem }>(
      `/opportunities/applications/${id}`,
      data
    );
    return res.data;
  },

  deleteStudentApplication: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/opportunities/applications/${id}`);
    return res.data;
  },

  getStudentResumes: async () => {
    try {
      const res = await api.get<{ success: boolean; resumes: StudentResumeItem[] }>('/opportunities/resumes');
      return res.data?.resumes || [];
    } catch (e) {
      return [];
    }
  },

  uploadStudentResume: async (data: { fileName: string; fileUrl?: string; headline?: string; fileSize?: number }) => {
    const res = await api.post<{ success: boolean; message: string; resume: StudentResumeItem }>('/opportunities/resumes', data);
    return res.data;
  },

  deleteStudentResume: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/opportunities/resumes/${id}`);
    return res.data;
  },

  getCompanies: async () => {
    try {
      const res = await api.get<{ success: boolean; total: number; companies: CompanyItem[] }>('/opportunities/companies');
      return res.data?.companies || [];
    } catch (e) {
      return [];
    }
  },
};
