import api from './api';

export interface GovernmentEducationSchemeItem {
  _id?: string;
  schemeId: string;
  schemeName: string;
  schemeDescription: string;
  governmentLevel: 'Central' | 'State' | 'UT';
  stateOrUt: string;
  ministryOrDepartment: string;
  schemeCategory:
    | 'School Education'
    | 'Higher Education'
    | 'Adult Education'
    | 'Distance Education'
    | 'Education Loans'
    | 'Grants and Assistance'
    | 'Scholarships and Fellowships'
    | 'Special Assistance & Welfare'
    | string;
  eligibleEducationLevel: string[];
  intendedBeneficiaries: string[];
  eligibilityRequirements: string[];
  benefitsProvided: string;
  requiredDocuments: string[];
  applicationStartDate: string;
  applicationDeadline: string;
  applicationProcess: string;
  officialInformationLink: string;
  officialApplicationLink: string;
  source: string;
  lastVerifiedDate: string;
  currentSchemeStatus: 'Active' | 'Upcoming' | 'Closed' | 'Verification Required' | string;
}

export type TrackerApplicationStatus =
  | 'Interested'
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

export interface GovernmentSchemeTrackerItem {
  _id?: string;
  trackerId: string;
  studentId: string;
  schemeId: string;
  schemeName: string;
  ministryOrDepartment: string;
  officialApplicationLink: string;
  dateAdded: string;
  applicationDate: string;
  status: TrackerApplicationStatus;
  personalNotes: string;
  history: TrackingHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GovernmentSavedSchemeItem {
  _id?: string;
  savedId: string;
  studentId: string;
  schemeId: string;
  schemeName: string;
  ministryOrDepartment: string;
  officialApplicationLink: string;
  savedAt: string;
  scheme?: GovernmentEducationSchemeItem | null;
}

export interface SchemeStats {
  totalAll: number;
  centralCount: number;
  stateCount: number;
  tnCount: number;
  utCount: number;
}

export interface GetSchemesResponse {
  success: boolean;
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  schemes: GovernmentEducationSchemeItem[];
  stats: SchemeStats;
}

export const governmentEducationService = {
  // 1. Get Schemes with filters & search
  async getSchemes(params?: {
    search?: string;
    level?: string;
    state?: string;
    category?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<GetSchemesResponse> {
    const res = await api.get('/returning-learner/government-schemes', { params });
    return res.data;
  },

  // 2. Get Single Scheme
  async getSchemeById(id: string): Promise<GovernmentEducationSchemeItem> {
    const res = await api.get(`/returning-learner/government-schemes/${id}`);
    return res.data.scheme;
  },

  // 3. Get Tracker Items
  async getTracker(): Promise<GovernmentSchemeTrackerItem[]> {
    const res = await api.get('/returning-learner/government-schemes/tracker');
    return res.data.tracker;
  },

  // 4. Add to Tracker
  async addToTracker(data: {
    schemeId: string;
    status?: TrackerApplicationStatus;
    personalNotes?: string;
    applicationDate?: string;
  }): Promise<GovernmentSchemeTrackerItem> {
    const res = await api.post('/returning-learner/government-schemes/tracker', data);
    return res.data.trackerItem;
  },

  // 5. Update Tracker Status
  async updateTrackerStatus(
    id: string,
    data: {
      status?: TrackerApplicationStatus;
      personalNotes?: string;
      applicationDate?: string;
    }
  ): Promise<GovernmentSchemeTrackerItem> {
    const res = await api.put(`/returning-learner/government-schemes/tracker/${id}`, data);
    return res.data.trackerItem;
  },

  // 6. Remove from Tracker
  async removeFromTracker(id: string): Promise<void> {
    await api.delete(`/returning-learner/government-schemes/tracker/${id}`);
  },

  // 7. Get Saved Schemes
  async getSavedSchemes(): Promise<{
    savedSchemes: GovernmentSavedSchemeItem[];
    savedIds: string[];
  }> {
    const res = await api.get('/returning-learner/government-schemes/saved');
    return {
      savedSchemes: res.data.savedSchemes,
      savedIds: res.data.savedIds
    };
  },

  // 8. Save Scheme
  async saveScheme(schemeId: string): Promise<GovernmentSavedSchemeItem> {
    const res = await api.post('/returning-learner/government-schemes/saved', { schemeId });
    return res.data.savedItem;
  },

  // 9. Remove Saved Scheme
  async unsaveScheme(schemeId: string): Promise<void> {
    await api.delete(`/returning-learner/government-schemes/saved/${schemeId}`);
  }
};
