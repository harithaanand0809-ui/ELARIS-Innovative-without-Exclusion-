import api from './api';

export interface RegistrationDocument {
  docKey: string;
  docTitle: string;
  category: string;
  isRequired: boolean;
  fileUrl?: string;
  originalFileName?: string;
  fileSize?: number;
  mimeType?: string;
  uploadedAt?: string;
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  verifiedAt?: string;
  verifiedBy?: string;
}

export interface TeacherProfile {
  fullName: string;
  profilePhoto?: string;
  email: string;
  mobileNumber: string;
  dateOfBirth?: string;
  gender?: string;
  residentialAddress?: string;
  state?: string;
  district?: string;
  pincode?: string;
  teachingSubject?: string;
  teachingExperience?: string;
  currentEmploymentStatus?: string;
  preferredTeachingMode?: string;
  highestQualification?: string;
  degreeSpecialization?: string;
  collegeUniversity?: string;
  yearOfGraduation?: string;
  currentProfessionalStatus?: string;
  yearsOfWorkExperience?: string;
  // Template 3: Intern / Trainee Fields
  currentEducation?: string;
  currentYearSemester?: string;
  collegeInstitutionName?: string;
  preferredInternshipDuration?: '3 Months' | '6 Months' | string;
}

export interface TeachingInfo {
  subjectsCanTeach?: string[];
  gradeLevelsCanTeach?: string[];
  curriculumPreference?: string[];
  preferredTeachingMode?: string;
  languagesKnown?: string[];
  availableTeachingHours?: string;
  mainAreaOfExpertise?: string;
  practicalSkills?: string[];
  industryExperience?: string;
  learnerLevelsCanTeach?: string[];
}

export interface TeacherRegistrationRecord {
  registrationId: string;
  userId?: string;
  templateType: 'teaching_professional' | 'other_degree_professional' | 'intern_trainee';
  registrationCategory: string;
  status:
    | 'Draft'
    | 'Pending Submission'
    | 'Pending Review'
    | 'Under Verification'
    | 'Under Review'
    | 'Additional Documents Required'
    | 'Approved'
    | 'Verified'
    | 'Rejected'
    | 'Internship In Progress'
    | 'Internship Completed'
    | 'Certificate Issued';
  currentStep: number;
  stepsCompleted: {
    step1: boolean;
    step2: boolean;
    step3: boolean;
    step4: boolean;
  };
  teacherProfile: TeacherProfile;
  teachingInfo: TeachingInfo;
  documents: RegistrationDocument[];
  declaration: {
    accepted: boolean;
    declarationText?: string;
    acceptedAt?: string;
  };
  adminVerification?: {
    reviewedBy?: string;
    reviewedAt?: string;
    adminNotes?: string;
    rejectionReason?: string;
    additionalDocsRequested?: string[];
    authorizedPermissions?: string[];
  };
  internshipDetails?: {
    internshipStatus?: 'Not Started' | 'In Progress' | 'Completed' | 'Terminated' | string;
    duration?: string;
    startDate?: string;
    expectedEndDate?: string;
    actualEndDate?: string;
    mentorAssigned?: string;
    performanceScore?: number;
    studentFeedback?: string;
    adminRemarks?: string;
    certificateIssued?: boolean;
    certificateId?: string;
    certificateIssuedAt?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export const teacherRegistrationService = {
  // Get Category Requirements Schema
  getRequirements: async (templateType: string, category: string) => {
    const res = await api.get<{
      success: boolean;
      templateType: string;
      category: string;
      documents: RegistrationDocument[];
    }>('/teacher/registration/requirements', {
      params: { templateType, category },
    });
    return res.data;
  },

  // Get current user or applicant registration
  getMyRegistration: async (email?: string, registrationId?: string) => {
    const res = await api.get<{
      success: boolean;
      exists: boolean;
      registration: TeacherRegistrationRecord | null;
    }>('/teacher/registration/my-registration', {
      params: { email, registrationId },
    });
    return res.data;
  },

  // Save Step Progress (Step 1, Step 2, Step 3)
  saveStep: async (payload: {
    registrationId?: string;
    templateType: string;
    registrationCategory: string;
    step: number;
    teacherProfile?: Partial<TeacherProfile>;
    teachingInfo?: Partial<TeachingInfo>;
    documents?: RegistrationDocument[];
    declaration?: { accepted: boolean; declarationText?: string };
  }) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      registration: TeacherRegistrationRecord;
    }>('/teacher/registration/save-step', payload);
    return res.data;
  },

  // Submit Registration for Admin Review
  submitRegistration: async (registrationId: string) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      registration: TeacherRegistrationRecord;
    }>('/teacher/registration/submit', { registrationId });
    return res.data;
  },

  // Upload single document
  uploadDocument: async (file: File) => {
    const formData = new FormData();
    formData.append('document', file);

    const res = await api.post<{
      success: boolean;
      fileUrl: string;
      originalFileName: string;
      fileSize: number;
      mimeType: string;
    }>('/teacher/registration/upload-doc', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Admin: Get all registrations
  getRegistrations: async (params?: { templateType?: string; status?: string; search?: string }) => {
    const res = await api.get<{
      success: boolean;
      stats: {
        total: number;
        teachingProfessionalCount: number;
        otherDegreeCount: number;
        internTraineeCount?: number;
        pendingReview: number;
        underVerification: number;
        additionalDocsRequired: number;
        verified: number;
        approved?: number;
        rejected: number;
        internshipInProgress?: number;
        internshipCompleted?: number;
        certificateIssued?: number;
      };
      registrations: TeacherRegistrationRecord[];
    }>('/teacher/registration/admin/list', { params });
    return res.data;
  },

  // Admin: Get single registration
  getRegistrationById: async (id: string) => {
    const res = await api.get<{
      success: boolean;
      registration: TeacherRegistrationRecord;
    }>(`/teacher/registration/admin/${id}`);
    return res.data;
  },

  // Admin: Update individual document status
  adminUpdateDocStatus: async (
    id: string,
    docKey: string,
    status: 'approved' | 'rejected' | 'pending',
    rejectionReason?: string
  ) => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      registration: TeacherRegistrationRecord;
    }>(`/teacher/registration/admin/${id}/doc/${docKey}`, { status, rejectionReason });
    return res.data;
  },

  // Admin: Request additional documents
  adminRequestAdditionalDocs: async (id: string, requestedDocs: string[], adminNotes?: string) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      registration: TeacherRegistrationRecord;
    }>(`/teacher/registration/admin/${id}/request-docs`, { requestedDocs, adminNotes });
    return res.data;
  },

  // Admin: Set final status and permissions
  adminSetStatus: async (
    id: string,
    payload: {
      status: string;
      rejectionReason?: string;
      adminNotes?: string;
      authorizedPermissions?: string[];
      startDate?: string | Date;
      mentorAssigned?: string;
      performanceScore?: number;
      studentFeedback?: string;
      certificateId?: string;
    }
  ) => {
    const res = await api.patch<{
      success: boolean;
      message: string;
      registration: TeacherRegistrationRecord;
    }>(`/teacher/registration/admin/${id}/decision`, payload);
    return res.data;
  },
};
