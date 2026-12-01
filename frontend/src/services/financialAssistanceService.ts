import api from './api';

export interface FinancialAssistanceOpportunityItem {
  _id?: string;
  assistanceId: string;
  assistanceName: string;
  providerName: string;
  providerType:
    | 'Central Government'
    | 'State Government'
    | 'Public Sector Bank'
    | 'Private Sector Bank'
    | 'Higher Education Institution'
    | 'Charitable Trust'
    | 'NGO'
    | 'Corporate CSR'
    | 'Cooperative Society'
    | string;
  assistanceCategory:
    | 'Education Loans'
    | 'Fee Concessions'
    | 'Fee Reimbursement'
    | 'Educational Grants'
    | 'Interest Subsidy'
    | 'Emergency Assistance'
    | 'Charitable Support'
    | 'CSR Funding'
    | 'Institutional Financial Aid'
    | 'Break Recovery Aid'
    | string;
  isLoan: boolean;
  description: string;
  eligibleEducationLevel: string[];
  intendedBeneficiaries: string[];
  eligibilityRequirements: string[];
  financialBenefit: string;
  repaymentConditions: string;
  interestRate: string;
  requiredDocuments: string[];
  applicationStartDate: string;
  applicationDeadline: string;
  applicationProcess: string;
  officialInformationLink: string;
  officialApplicationLink: string;
  source: string;
  lastVerifiedDate: string;
  currentAvailabilityStatus: 'Active' | 'Upcoming' | 'Closed' | 'Verification Required' | string;
  stateOrRegion: string;
}

export type TrackerApplicationStatus =
  | 'Interested'
  | 'Checking Eligibility'
  | 'Preparing Documents'
  | 'Ready to Apply'
  | 'Applied'
  | 'Awaiting Response'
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

export interface FinancialAssistanceTrackerItem {
  _id?: string;
  trackerId: string;
  studentId: string;
  assistanceId: string;
  assistanceName: string;
  providerName: string;
  assistanceCategory: string;
  isLoan: boolean;
  officialApplicationLink: string;
  dateAdded: string;
  applicationDate: string;
  status: TrackerApplicationStatus;
  personalNotes: string;
  history: TrackingHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface FinancialAssistanceSavedItem {
  _id?: string;
  savedId: string;
  studentId: string;
  assistanceId: string;
  assistanceName: string;
  providerName: string;
  assistanceCategory: string;
  isLoan: boolean;
  officialApplicationLink: string;
  savedAt: string;
  opportunity?: FinancialAssistanceOpportunityItem | null;
}

export interface AssistanceStats {
  totalAll: number;
  loansCount: number;
  grantsCount: number;
  govCount: number;
  banksCount: number;
  instCount: number;
  trustsCount: number;
  csrCount: number;
}

export interface GetOpportunitiesResponse {
  success: boolean;
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  opportunities: FinancialAssistanceOpportunityItem[];
  stats: AssistanceStats;
}

export const financialAssistanceService = {
  // 1. Get Opportunities with filters, search and pagination
  async getOpportunities(params?: {
    search?: string;
    providerType?: string;
    category?: string;
    level?: string;
    isLoan?: boolean | string;
    state?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<GetOpportunitiesResponse> {
    const res = await api.get('/returning-learner/financial-assistance', { params });
    return res.data;
  },

  // 2. Get Single Opportunity
  async getOpportunityById(id: string): Promise<FinancialAssistanceOpportunityItem> {
    const res = await api.get(`/returning-learner/financial-assistance/${id}`);
    return res.data.opportunity;
  },

  // 3. Get Tracker Items
  async getTracker(): Promise<FinancialAssistanceTrackerItem[]> {
    const res = await api.get('/returning-learner/financial-assistance/tracker');
    return res.data.tracker;
  },

  // 4. Add to Tracker
  async addToTracker(data: {
    assistanceId: string;
    status?: TrackerApplicationStatus;
    personalNotes?: string;
    applicationDate?: string;
  }): Promise<FinancialAssistanceTrackerItem> {
    const res = await api.post('/returning-learner/financial-assistance/tracker', data);
    return res.data.tracker;
  },

  // 5. Update Tracker Status & Notes
  async updateTrackerStatus(
    trackerId: string,
    data: {
      status?: TrackerApplicationStatus;
      personalNotes?: string;
      applicationDate?: string;
    }
  ): Promise<FinancialAssistanceTrackerItem> {
    const res = await api.put(`/returning-learner/financial-assistance/tracker/${trackerId}`, data);
    return res.data.tracker;
  },

  // 6. Remove from Tracker
  async removeFromTracker(trackerId: string): Promise<void> {
    await api.delete(`/returning-learner/financial-assistance/tracker/${trackerId}`);
  },

  // 7. Get Saved Opportunities
  async getSavedOpportunities(): Promise<{
    savedOpportunities: FinancialAssistanceSavedItem[];
    savedIds: string[];
  }> {
    const res = await api.get('/returning-learner/financial-assistance/saved');
    return {
      savedOpportunities: res.data.savedOpportunities,
      savedIds: res.data.savedIds
    };
  },

  // 8. Save Opportunity
  async saveOpportunity(assistanceId: string): Promise<FinancialAssistanceSavedItem> {
    const res = await api.post('/returning-learner/financial-assistance/saved', { assistanceId });
    return res.data.saved;
  },

  // 9. Unsave Opportunity
  async unsaveOpportunity(assistanceId: string): Promise<void> {
    await api.delete(`/returning-learner/financial-assistance/saved/${assistanceId}`);
  }
};
