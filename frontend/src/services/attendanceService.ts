import api, { resolveApiUrl } from './api';

export interface AttendanceSummary {
  totalEligibleClasses: number;
  present: number;
  absent: number;
  late: number;
  approvedLeave: number;
  holiday: number;
  cancelled: number;
  percentage: number;
  statusIndicator: string;
  isWarning?: boolean;
  policyNote?: string;
}

export interface SubjectAttendance {
  subjectName: string;
  totalEligibleClasses: number;
  present: number;
  absent: number;
  late: number;
  approvedLeave: number;
  percentage: number;
  statusIndicator: 'Good' | 'Warning' | 'Critical';
  statusColor: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName?: string;
  subject: string;
  classroom?: string;
  classroomName?: string;
  session: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'APPROVED_LEAVE' | 'HOLIDAY' | 'CANCELLED';
  teacherName?: string;
  verifiedBy?: string;
  remarks?: string;
  correctionReason?: string;
  correctionAuditTrail?: Array<{
    correctedBy: string;
    correctorName: string;
    previousStatus: string;
    newStatus: string;
    reason: string;
    correctedAt: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface AttendanceAlert {
  id: string;
  type: 'warning' | 'danger' | 'info' | 'success';
  title: string;
  message: string;
  date: string;
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentName?: string;
  classroomId?: string;
  classroomName?: string;
  subject?: string;
  startDate: string;
  endDate: string;
  reason: string;
  documentUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewerName?: string;
  reviewedAt?: string;
  reviewRemarks?: string;
  createdAt?: string;
}

export interface StudentAttendanceResponse {
  success: boolean;
  hasRecords: boolean;
  emptyMessageTitle: string;
  emptyMessageBody: string;
  summary: AttendanceSummary;
  subjects: SubjectAttendance[];
  records: AttendanceRecord[];
  calendar: Record<string, Array<{
    id: string;
    subject: string;
    session: string;
    status: AttendanceRecord['status'];
    classroom?: string;
    teacherName?: string;
    remarks?: string;
    correctionAuditTrail?: any[];
  }>>;
  alerts: AttendanceAlert[];
  leaveRequests: LeaveRequest[];
}

export const attendanceService = {
  // Student APIs
  getStudentAttendance: async (): Promise<StudentAttendanceResponse> => {
    const res = await api.get<StudentAttendanceResponse>('/student/attendance');
    return res.data;
  },

  submitLeaveRequest: async (data: {
    startDate: string;
    endDate: string;
    reason: string;
    classroomId?: string;
    classroomName?: string;
    subject?: string;
    documentUrl?: string;
  }) => {
    const res = await api.post('/student/attendance/leave-request', data);
    return res.data;
  },

  getStudentLeaveRequests: async () => {
    const res = await api.get<{ success: boolean; requests: LeaveRequest[] }>('/student/attendance/leave-requests');
    return res.data?.requests || [];
  },

  downloadReport: async (params?: { startDate?: string; endDate?: string; subject?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    const token = localStorage.getItem('elaris_token');
    const savedUser = localStorage.getItem('elaris_user');
    let studentId = '';
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        studentId = u.userId || u.id;
      } catch (e) {}
    }

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (studentId) headers['x-student-id'] = studentId;

    const response = await fetch(resolveApiUrl(`/api/student/attendance/report/download?${query}`), {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error('Failed to generate attendance report');
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `ELARIS_Attendance_Report_${studentId || 'Scholar'}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  // Teacher APIs
  getTeacherClassrooms: async () => {
    const res = await api.get<{ success: boolean; classes: any[] }>('/teacher/attendance/classes');
    return res.data?.classes || [];
  },

  getSessionRoster: async (classroomId: string, date: string, session?: string) => {
    const res = await api.get<{
      success: boolean;
      classroomId: string;
      classroomName: string;
      subject: string;
      date: string;
      session: string;
      isAlreadyRecorded: boolean;
      roster: Array<{
        studentId: string;
        studentName: string;
        email: string;
        attendanceId: string | null;
        status: AttendanceRecord['status'] | null;
        remarks: string;
        hasApprovedLeave: boolean;
        leaveDetails?: any;
        correctionAuditTrail: any[];
        lastUpdated: string | null;
      }>;
    }>('/teacher/attendance/roster', {
      params: { classroomId, date, session },
    });
    return res.data;
  },

  submitTeacherAttendance: async (payload: {
    classroomId: string;
    date: string;
    session: string;
    subject: string;
    attendanceList: Array<{
      studentId: string;
      studentName: string;
      status: string;
      remarks?: string;
    }>;
  }) => {
    const res = await api.post('/teacher/attendance/submit', payload);
    return res.data;
  },

  correctAttendanceRecord: async (
    recordId: string,
    payload: {
      newStatus: string;
      correctionReason: string;
      remarks?: string;
    }
  ) => {
    const res = await api.patch(`/teacher/attendance/records/${recordId}/correct`, payload);
    return res.data;
  },

  getTeacherLeaveRequests: async (status?: string) => {
    const res = await api.get<{ success: boolean; requests: LeaveRequest[] }>('/teacher/attendance/leave-requests', {
      params: { status },
    });
    return res.data?.requests || [];
  },

  reviewTeacherLeaveRequest: async (
    requestId: string,
    payload: {
      action: 'APPROVE' | 'REJECT';
      remarks?: string;
    }
  ) => {
    const res = await api.patch(`/teacher/attendance/leave-requests/${requestId}/review`, payload);
    return res.data;
  },
};
