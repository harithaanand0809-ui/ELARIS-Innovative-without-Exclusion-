import api from './api';

export interface ScholarshipItem {
  _id?: string;
  id: string;
  scholarshipId?: string;
  title: string;
  provider: string;
  category: string;
  subCategory?: string;
  sector: string;
  description: string;
  educationLevels: string[];
  eligibleDepartments?: string[];
  eligibleYears?: string[];
  eligibleStates: string[];
  intendedBeneficiaries?: string[];
  eligibilityCriteria: string[];
  minimumMarks?: number;
  maximumFamilyIncome?: number;
  benefits?: string;
  amount: string;
  amountValue?: number;
  currency?: string;
  requiredDocuments: string[];
  applicationOpenDate?: string;
  applicationDeadline: string;
  officialApplicationUrl: string;
  officialSourceUrl?: string;
  source?: string;
  applicationStatus: 'Open' | 'Upcoming' | 'Closed' | string;
  isVerified?: boolean;
  lastVerifiedDate?: string;
  selectionProcedure?: string;
  renewalConditions?: string;
}

export type TrackerApplicationStatus =
  | 'Interested'
  | 'Checking Eligibility'
  | 'Preparing Documents'
  | 'Ready to Apply'
  | 'Applied'
  | 'Awaiting Verification'
  | 'Additional Documents Required'
  | 'Approved'
  | 'Rejected'
  | 'Closed';

export interface TrackingHistoryEntry {
  status: TrackerApplicationStatus;
  notes: string;
  applicationDate?: string;
  changedAt: string;
}

export interface ScholarshipTrackerItem {
  _id?: string;
  id: string;
  trackerId?: string;
  studentId: string;
  scholarshipId: string;
  scholarshipTitle: string;
  provider: string;
  category: string;
  amount: string;
  deadline: string;
  officialUrl: string;
  trackingStatus: TrackerApplicationStatus;
  status?: string;
  personalNotes?: string;
  notes?: string;
  applicationDate?: string;
  submissionDate?: string;
  history?: TrackingHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ScholarshipSavedItem {
  _id?: string;
  savedId: string;
  studentId: string;
  scholarshipId: string;
  scholarshipTitle: string;
  provider: string;
  category: string;
  amount: string;
  officialUrl: string;
  savedAt: string;
  scholarship?: ScholarshipItem | null;
}

export interface CriteriaResult {
  criterion: string;
  matched: boolean;
  detail: string;
  isMissing: boolean;
}

export interface EligibilityEvaluationResult {
  isEligible: boolean;
  matchPercentage: number;
  criteriaResults: CriteriaResult[];
  learnerProfileUsed: {
    name?: string;
    educationLevel: string;
    state: string;
    marks: number;
    familyIncome: number;
  };
}

export interface ScholarshipStats {
  totalAll: number;
  centralCount: number;
  stateCount: number;
  tnCount: number;
  meritCount: number;
  needCount: number;
  pvtCount: number;
}

export interface GetScholarshipsResponse {
  success: boolean;
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  scholarships: ScholarshipItem[];
  stats: ScholarshipStats;
}

export const returningLearnerScholarshipService = {
  // 1. Get Scholarships with search, filter presets, and pagination
  async getScholarships(params?: {
    search?: string;
    filter?: string;
    category?: string;
    sector?: string;
    level?: string;
    state?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<GetScholarshipsResponse> {
    const res = await api.get('/returning-learner/scholarships', { params });
    return res.data;
  },

  // 2. Get Single Scholarship Details
  async getScholarshipById(id: string): Promise<ScholarshipItem> {
    const res = await api.get(`/returning-learner/scholarships/${id}`);
    return res.data.scholarship;
  },

  // 3. Personalized Eligibility Evaluation
  async checkEligibility(
    id: string,
    profileOverrides?: {
      marks?: number;
      familyIncome?: number;
      state?: string;
      educationLevel?: string;
    }
  ): Promise<EligibilityEvaluationResult> {
    const res = await api.post(`/returning-learner/scholarships/${id}/eligibility`, profileOverrides || {});
    return res.data;
  },

  // 4. Get Scholarship Tracker Items
  async getTracker(): Promise<ScholarshipTrackerItem[]> {
    const res = await api.get('/returning-learner/scholarships/tracker');
    return res.data.tracker;
  },

  // 5. Add to Tracker
  async addToTracker(data: {
    scholarshipId: string;
    status?: TrackerApplicationStatus;
    personalNotes?: string;
    applicationDate?: string;
  }): Promise<ScholarshipTrackerItem> {
    const res = await api.post('/returning-learner/scholarships/tracker', data);
    return res.data.tracker;
  },

  // 6. Update Tracker Status & Notes
  async updateTrackerStatus(
    trackerId: string,
    data: {
      status?: TrackerApplicationStatus;
      personalNotes?: string;
      applicationDate?: string;
    }
  ): Promise<ScholarshipTrackerItem> {
    const res = await api.put(`/returning-learner/scholarships/tracker/${trackerId}`, data);
    return res.data.tracker;
  },

  // 7. Remove from Tracker
  async removeFromTracker(trackerId: string): Promise<void> {
    await api.delete(`/returning-learner/scholarships/tracker/${trackerId}`);
  },

  // 8. Get Saved Scholarships
  async getSavedScholarships(): Promise<{
    savedScholarships: ScholarshipSavedItem[];
    savedIds: string[];
  }> {
    const res = await api.get('/returning-learner/scholarships/saved');
    return {
      savedScholarships: res.data.savedScholarships,
      savedIds: res.data.savedIds
    };
  },

  // 9. Save Scholarship
  async saveScholarship(scholarshipId: string): Promise<ScholarshipSavedItem> {
    const res = await api.post('/returning-learner/scholarships/saved', { scholarshipId });
    return res.data.saved;
  },

  // 10. Unsave Scholarship
  async unsaveScholarship(scholarshipId: string): Promise<void> {
    await api.delete(`/returning-learner/scholarships/saved/${scholarshipId}`);
  }
};
