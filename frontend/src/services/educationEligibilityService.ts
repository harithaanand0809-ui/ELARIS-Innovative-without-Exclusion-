import api from './api';

export interface VerifiedProgrammeItem {
  _id?: string;
  programmeId: string;
  category: 'SCHOOL_EDUCATION' | 'HIGHER_SECONDARY' | 'DIPLOMA' | 'UNDERGRADUATE' | 'POSTGRADUATE' | 'OPEN_DISTANCE';
  institution: string;
  name: string;
  stream: string;
  duration: string;
  academicYear: string;
  officialSource: string;
  sourceUrl?: string;
  minimumQualification: string;
  minQualLevel: number;
  minimumMarks: number;
  mandatorySubjects: string[];
  allowedStreams: string[];
  additionalConditions: string[];
  specialRelaxations?: string;
}

export interface LearnerAcademicProfile {
  studentId: string;
  name: string;
  email: string;
  state: string;
  district: string;
  storedDepartment: string;
  storedYearOfStudy: string;
  highestCompleted: string;
  highestQualLevel: number;
  lastClassOrCourse: string;
  completionYear: number;
  stream: string;
  marksPercentage: number;
  boardOrUniversity: string;
  studiedSubjects: string[];
  openSchoolingEquivalent?: boolean;
  hasTransferCertificate?: boolean;
}

export interface AssessmentComparisonRow {
  requirementName: string;
  programmeRequirement: string;
  learnerQualification: string;
  status: 'SATISFIED' | 'NOT_SATISFIED' | 'MISSING_INFO' | 'NEEDS_CONFIRMATION';
  statusLabel: string;
  explanation: string;
}

export interface AssessmentRecord {
  _id?: string;
  assessmentId: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  programmeId: string;
  programmeName: string;
  programmeCategory: string;
  institution: string;
  academicYear: string;
  learnerQualifications: {
    highestCompleted: string;
    lastClassOrCourse: string;
    completionYear: number;
    stream: string;
    marksPercentage: number;
    studiedSubjects: string[];
    boardOrUniversity: string;
  };
  overallStatus: 'ELIGIBLE' | 'CONDITIONALLY_ELIGIBLE' | 'NOT_ELIGIBLE' | 'UNABLE_TO_ASSESS';
  statusTitle: string;
  statutoryNotice: string;
  comparisonRows: AssessmentComparisonRow[];
  requirementsSatisfiedCount: number;
  requirementsTotalCount: number;
  recommendedActions: string[];
  officialSource: string;
  sourceUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface AssessmentInput {
  programmeId: string;
  highestCompleted: string;
  lastClassOrCourse: string;
  completionYear: number;
  stream: string;
  marksPercentage: number;
  studiedSubjects: string[];
  boardOrUniversity: string;
}

export const educationEligibilityService = {
  getProgrammes: async (params?: { category?: string; search?: string }) => {
    const res = await api.get<{ success: boolean; count: number; programmes: VerifiedProgrammeItem[] }>(
      '/returning-learner/eligibility/programmes',
      { params }
    );
    return res.data;
  },

  getLearnerProfile: async () => {
    const res = await api.get<{ success: boolean; profile: LearnerAcademicProfile }>(
      '/returning-learner/eligibility/profile'
    );
    return res.data.profile;
  },

  updateLearnerProfile: async (data: Partial<LearnerAcademicProfile>) => {
    const res = await api.put<{ success: boolean; message: string; academicDetails: any }>(
      '/returning-learner/eligibility/profile',
      data
    );
    return res.data;
  },

  assessEligibility: async (input: AssessmentInput) => {
    const res = await api.post<{ success: boolean; assessment: AssessmentRecord }>(
      '/returning-learner/eligibility/assess',
      input
    );
    return res.data.assessment;
  },

  getAssessmentHistory: async () => {
    const res = await api.get<{ success: boolean; count: number; assessments: AssessmentRecord[] }>(
      '/returning-learner/eligibility/history'
    );
    return res.data.assessments || [];
  },

  getAssessmentById: async (id: string) => {
    const res = await api.get<{ success: boolean; assessment: AssessmentRecord }>(
      `/returning-learner/eligibility/report/${id}`
    );
    return res.data.assessment;
  },

  deleteAssessment: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(
      `/returning-learner/eligibility/report/${id}`
    );
    return res.data;
  }
};
