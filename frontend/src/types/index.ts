export type UserRole = 
  | 'student' 
  | 'teacher' 
  | 'admin' 
  | 'primary_admin'
  | 'moderator'
  | 'tutor'
  | 'mentor'
  | 'parent' 
  | 'isl_student' 
  | 'returning_learner' 
  | 'skill_learner';

export interface User {
  id: string;
  userId?: string;
  name: string;
  email?: string;
  phone?: string;
  role: UserRole;
  adminRole?: string;
  status?: string;
  verificationStatus?: string;
  studentId?: string;
  employeeId?: string;
  adminId?: string;
  portalLearnerId?: string;
  avatar?: string;
  department?: string;
  designation?: string;
  institution?: string;
  academicYear?: string;
  yearOfStudy?: string;
  motherTongue?: string;
  teachingLanguage?: string;
  permissions?: string[];
}

export interface LearningMaterial {
  title: string;
  type?: string;
  url?: string;
  uploadedAt?: string;
}

export interface PublicClass {
  id: string;
  className?: string;
  teacher: string;
  teacherId?: string;
  subject: string;
  department: string;
  grade?: string;
  description?: string;
  targetAudience?: string;
  learningMaterials?: LearningMaterial[];
  day: string;
  startTime: string;
  endTime: string;
  capacity: number;
  enrolled: number;
  mode: 'online' | 'offline';
  meetUrl: string | null;
  hasValidMeetUrl: boolean;
  status?: 'published' | 'draft' | 'unpublished' | 'archived';
  isPublic?: boolean;
  isDemoData?: boolean;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentEnrollment {
  id: string;
  classId: string;
  studentId: string;
  studentName: string;
  enrolledAt: string;
  status?: string;
}

export interface BplDocMeta {
  name: string;
  size?: string;
  fileSize?: string;
  type?: string;
  mimeType?: string;
  fileUrl?: string;
  description?: string;
  uploadedAt?: string;
}

export interface BplStatusRecord {
  _id?: string;
  applicationId?: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  department?: string;
  academicYear?: string;
  isVerified: boolean;
  hasUploadedDocuments: boolean;
  status: 'draft' | 'not_submitted' | 'pending' | 'under_review' | 'verified' | 'approved' | 'rejected' | 'more_information_required';
  rationCardVerified: boolean;
  incomeVerified: boolean;
  annualFamilyIncome?: number;
  annualIncome: number | null;
  uploadedAt: string | null;
  submittedAt?: string;
  verifiedAt?: string | null;
  verifiedBy?: string;
  verifiedByName?: string;
  rejectionReason?: string;
  requestedDocuments?: any;
  verificationNotes?: string;

  // Detailed Ration Card & Applicant fields
  bplCardNumber?: string;
  cardholderName?: string;
  cardCategory?: 'AAY' | 'PHH' | 'Other';
  rationState?: string;
  rationDistrict?: string;
  rationTaluk?: string;
  guardianName?: string;
  relationshipWithCardholder?: string;
  residentialAddress?: string;
  address?: {
    street?: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
  };
  declarationAccepted?: boolean;
  declarationDate?: string;
  draftStep?: number;
  completedSteps?: number[];
  familySize?: number;
  guardianOccupation?: string;
  eligibilityCategory?: string;
  houseType?: string;

  files?: {
    aadhaarCard?: BplDocMeta;
    rationCard?: BplDocMeta;
    rationCardFront?: BplDocMeta;
    rationCardBack?: BplDocMeta;
    incomeCert?: BplDocMeta;
    supportingDocs?: BplDocMeta[];
  };
  uploadedDocuments?: Array<{
    documentId: string;
    name: string;
    documentType: 'aadhaar_card' | 'ration_card' | 'income_certificate' | 'identity_proof' | 'other';
    fileUrl: string;
    fileSize: string;
    mimeType: string;
    uploadedAt: string;
    verificationStatus: string;
  }>;
}

export interface BplWizardFormData {
  // Step 1: Aadhaar Card
  aadhaarCard: BplDocMeta | null;
  // Step 2: Ration Card
  rationCardFront: BplDocMeta | null;
  rationCardBack: BplDocMeta | null;
  // Step 3: Ration Card Details
  bplCardNumber: string;
  cardholderName: string;
  cardCategory: 'AAY' | 'PHH' | 'Other' | '';
  rationState: string;
  rationDistrict: string;
  rationTaluk: string;
  // Step 4: Applicant Details
  studentName: string;
  guardianName: string;
  relationshipWithCardholder: string;
  studentPhone: string;
  residentialAddress: string;
  state: string;
  district: string;
  pincode: string;
  // Step 5: Supporting Documents & Income
  annualFamilyIncome: number | '';
  incomeCertificate: BplDocMeta | null;
  supportingDoc: BplDocMeta | null;
  supportingDocType: string;
  supportingDocDescription: string;
  // Step 6: Review & Final Submission
  declarationAccepted: boolean;
}

export interface EbookChapter {
  id: string;
  title: string;
  startPage: number;
  endPage?: number;
  summary?: string;
  content?: string;
}

export interface ReadingProgressRecord {
  _id?: string;
  studentId: string;
  bookId: string;
  currentPage: number;
  highestPageReached: number;
  totalPages: number;
  progressPercentage: number;
  lastReadChapter: string;
  lastReadingPosition?: {
    page: number;
    scrollOffset?: number;
    zoomLevel?: number;
  };
  readingDuration?: number;
  status: 'not_started' | 'in_progress' | 'completed';
  isSaved?: boolean;
  lastAccessedAt?: string | null;
  completedAt?: string | null;
  updatedAt?: string;
}

export interface EbookItem {
  _id?: string;
  bookId: string;
  title: string;
  author: string;
  description?: string;
  isbn?: string;
  departments: string[];
  academicYears: string[];
  semesters?: number[];
  subjects?: string[];
  category: string;
  language?: string;
  coverImage: string;
  pdfStorageKey?: string;
  pdfOriginalName?: string;
  fileSize?: string;
  totalPages: number;
  publicationName?: string;
  publicationYear?: number;
  accessType: 'common' | 'department_restricted' | 'bpl_free' | 'external_open';
  status: 'published' | 'draft' | 'archived';
  chapters?: EbookChapter[];
  isRecommended?: boolean;
  uploadedBy?: string;
  uploaderId?: string;
  uploaderRole?: 'teacher' | 'admin' | 'primary_admin';
  source?: 'file_upload' | 'external_link';
  sourceUrl?: string;
  sections?: string[];
  distributionType?: 'ALL_DEPARTMENTS' | 'SELECTED_DEPARTMENTS';
  approvalStatus?: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'DRAFT';
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  publishedAt?: string;
  createdAt?: string;

  // Academic Classification & OER Integration
  educationLevel?: 'school' | 'undergraduate' | 'postgraduate' | 'professional' | 'competitive_exams' | 'other';
  board?: string;
  schoolClass?: string;
  medium?: string;
  degree?: string;
  university?: string;
  specialisation?: string;
  sourceType?: 'uploaded_pdf' | 'official_repository' | 'external_link' | 'file_upload';
  availabilityType?: 'HOSTED_PDF' | 'EXTERNAL_READING';
  sourcePortal?: string;
  sourceIdentifier?: string;
  sourceName?: string;
  externalReadingUrl?: string;
  downloadUrl?: string;
  normalizedTitle?: string;
  isExternalResource?: boolean;
  licenseInfo?: string;
  downloadsCount?: number;
  viewsCount?: number;

  // Student specific dynamic progress fields
  currentPage?: number;
  highestPageReached?: number;
  progressPercentage?: number;
  lastReadChapter?: string;
  readingStatus?: 'not_started' | 'in_progress' | 'completed';
  lastAccessedAt?: string | null;
  readingDuration?: number;
  isBookmarked?: boolean;
  isSaved?: boolean;

  // Admin reader counts
  totalReaders?: number;
  completedReaders?: number;
  avgProgress?: number;
}

export interface LibrarySummaryStats {
  inProgressCount: number;
  completedCount: number;
  notStartedCount: number;
  bookmarkedCount: number;
  savedCount?: number;
  offlineDownloadedCount: number;
  totalAccessible: number;
}

export interface MyLibraryResponse {
  success: boolean;
  books: EbookItem[];
  lastOpenedBook: EbookItem | null;
  stats: LibrarySummaryStats;
  studentInfo?: {
    userId: string;
    name: string;
    department?: string;
    academicYear?: string;
  };
}

export interface BookmarkRecord {
  _id?: string;
  studentId: string;
  bookId: string;
  pageNumber: number;
  chapterTitle?: string;
  note?: string;
  createdAt?: string;
  book?: EbookItem;
}

export interface ReadingNoteRecord {
  _id?: string;
  studentId: string;
  bookId: string;
  pageNumber: number;
  chapterTitle?: string;
  content: string;
  color?: string;
  createdAt?: string;
}

export interface EbookProgress {
  lastOpenedBookId: string;
  books: Record<string, {
    id: string;
    title: string;
    course: string;
    chapterId: string;
    chapterTitle: string;
    page: number;
    totalPages: number;
    percent: number;
    lastRead: string;
  }>;
}

export interface StudentStats {
  total: number;
  active: number;
  pendingVerification: number;
  bplVerified: number;
}

export interface StudentItem {
  _id?: string;
  userId: string;
  studentId?: string;
  name: string;
  email: string;
  phone?: string;
  role: 'student';
  status: 'active' | 'pending' | 'suspended' | 'rejected' | 'deactivated';
  verificationStatus: 'verified' | 'pending' | 'rejected' | 'more_information_required';
  institution?: string;
  department?: string;
  yearOfStudy?: string;
  avatar?: string;
  suspensionReason?: string;
  registeredAt?: string;
  lastLogin?: string;
  studentProfile?: {
    studentId: string;
    academicYear?: string;
    preferredLanguage?: string;
    teachingLanguage?: string;
    bio?: string;
    learningGoals?: string[];
  } | null;
  bplRecord?: {
    isVerified: boolean;
    status: string;
    rationCardVerified: boolean;
    incomeVerified: boolean;
    annualIncome?: number;
  } | null;
  bplStatus: string;
  enrolledCount: number;
}

export interface StudentDetailsResponse {
  success: boolean;
  student: StudentItem;
  profile?: any;
  bpl?: any;
  enrollments: any[];
  attendance: any[];
  progress?: any;
  supportRequests: any[];
  auditLogs: any[];
}

export interface CreateStudentPayload {
  name: string;
  email: string;
  phone?: string;
  password?: string;
  institution?: string;
  department?: string;
  yearOfStudy?: string;
  studentId?: string;
  preferredLanguage?: string;
  teachingLanguage?: string;
  bio?: string;
}

export interface UpdateStudentPayload {
  name?: string;
  phone?: string;
  department?: string;
  institution?: string;
  yearOfStudy?: string;
  preferredLanguage?: string;
  teachingLanguage?: string;
  bio?: string;
}

export interface TeacherAssignment {
  _id?: string;
  teacherId: string;
  teacherName: string;
  department: string;
  designation: string;
  assignedYears: string[];
  assignedSemesters: number[];
  assignedSubjects: string[];
  assignedClasses: string[];
  allowDirectPublish?: boolean;
}

export interface TeacherBooksResponse {
  success: boolean;
  books: EbookItem[];
  counts: {
    total: number;
    pendingCount: number;
    approvedCount: number;
    rejectedCount: number;
  };
  assignment: TeacherAssignment;
}

export interface AdminSubmissionsResponse {
  success: boolean;
  submissions: EbookItem[];
  counts: {
    total: number;
    pendingCount: number;
    approvedCount: number;
    rejectedCount: number;
  };
}
