import api from './api';

export interface NgoPaymentTransaction {
  transactionId: string;
  ngoName: string;
  classroomName: string;
  paymentPeriod: string;
  paymentDate: string;
  amount: number;
  paymentReference: string;
  status: 'Pending' | 'Processing' | 'Paid' | 'Failed' | 'On Hold';
  notes?: string;
}

export interface PublicClassroomNgoRecord {
  classroomId: string;
  classroomName: string;
  subject: string;
  department: string;
  assignedTeacher: string;
  teachingPeriod: string;
  hasAgreement: boolean;
  ngoName: string;
  agreementReference: string;
  agreedAmount: number;
  paymentFrequency: string;
  amountPaid: number;
  pendingAmount: number;
  lastPaymentDate: string | null;
  agreementStatus: 'Active' | 'Fully Disbursed' | 'Pending Review' | 'No Agreement';
  transactions: any[];
}

export interface PublicNgoResponse {
  classrooms: PublicClassroomNgoRecord[];
  paymentHistory: NgoPaymentTransaction[];
  totalNgoIncome: number;
  totalPendingNgoDisbursements: number;
}

export interface PrivateClassroomPaymentOverview {
  classroomId: string;
  className: string;
  subject: string;
  code: string;
  department: string;
  totalEnrolledStudents: number;
  configuredStudentFee: number;
  paymentFrequency: string;
  paymentPeriod: string;
  summary: {
    totalEnrolledStudents: number;
    fullyPaidStudents: number;
    partiallyPaidStudents: number;
    pendingPayments: number;
    overduePayments: number;
    failedPayments: number;
    waivedPayments: number;
    totalAmountCollected: number;
    totalOutstandingAmount: number;
  };
}

export interface StudentPaymentRecordItem {
  studentId: string;
  studentName: string;
  studentEmail?: string;
  classroom: string;
  classroomId: string;
  feeAmount: number;
  amountPaid: number;
  outstandingBalance: number;
  lastPaymentDate: string | null;
  paymentStatus: 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue' | 'Failed' | 'Refunded' | 'Fee Waived';
  historyCount: number;
}

export interface StudentPaymentHistoryDetail {
  transactionId: string;
  orderId?: string;
  paymentDate: string;
  paymentPeriod: string;
  amountPaid: number;
  paymentMethod: string;
  paymentReference: string;
  status: 'Paid' | 'Partially Paid' | 'Pending' | 'Failed' | 'Refunded';
  notes?: string;
}

export interface IndividualStudentPaymentHistoryResponse {
  studentName: string;
  studentId: string;
  studentEmail?: string;
  privateClassroomName: string;
  configuredFee: number;
  totalAmountPaid: number;
  outstandingBalance: number;
  paymentStatus: string;
  paymentHistory: StudentPaymentHistoryDetail[];
}

export const teacherEarningsService = {
  // MODULE 1: PUBLIC CLASSROOM PAYMENTS — NGO TO TEACHER
  getPublicNgoPayments: async (): Promise<PublicNgoResponse> => {
    const res = await api.get('/teacher/earnings/public-ngo');
    return res.data.data;
  },

  recordNgoPayment: async (payload: {
    classroomId: string;
    ngoName?: string;
    agreementReference?: string;
    teachingPeriod?: string;
    agreedAmount?: number;
    paymentFrequency?: string;
    amount: number;
    paymentPeriod?: string;
    paymentReference?: string;
    status?: string;
    notes?: string;
  }) => {
    const res = await api.post('/teacher/earnings/record-ngo-payment', payload);
    return res.data;
  },

  // MODULE 2: PRIVATE CLASSROOM PAYMENTS — STUDENT TO TEACHER
  getPrivateClassrooms: async (): Promise<PrivateClassroomPaymentOverview[]> => {
    const res = await api.get('/teacher/earnings/private-classrooms');
    return res.data.data;
  },

  getPrivateClassroomStudents: async (classroomId: string): Promise<{
    classroom: any;
    summary: {
      totalEnrolledStudents: number;
      fullyPaidStudents: number;
      partiallyPaidStudents: number;
      pendingPayments: number;
      totalAmountCollected: number;
      totalOutstandingAmount: number;
    };
    students: StudentPaymentRecordItem[];
  }> => {
    const res = await api.get(`/teacher/earnings/private-students/${classroomId}`);
    return res.data;
  },

  getStudentPaymentHistory: async (
    classroomId: string,
    studentId: string
  ): Promise<IndividualStudentPaymentHistoryResponse> => {
    const res = await api.get(`/teacher/earnings/private-students/${classroomId}/student/${studentId}`);
    return res.data.data;
  },

  recordStudentPayment: async (payload: {
    classroomId: string;
    studentId: string;
    studentName: string;
    studentEmail?: string;
    amountPaid?: number;
    paymentMethod?: string;
    paymentPeriod?: string;
    status?: string;
    isWaived?: boolean;
    waivedReason?: string;
  }) => {
    const res = await api.post('/teacher/earnings/record-student-payment', payload);
    return res.data;
  },
};
