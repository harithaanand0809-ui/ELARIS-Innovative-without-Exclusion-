import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import styles from './TeacherAttendanceModal.module.css';
import { attendanceService, LeaveRequest } from '../../services/attendanceService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const TeacherAttendanceModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'record' | 'leaves'>('record');
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedSession, setSelectedSession] = useState<string>('Period 1 (10:00 AM - 11:00 AM)');

  // Roster State
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterData, setRosterData] = useState<any | null>(null);
  const [studentStatuses, setStudentStatuses] = useState<Record<string, { status: string; remarks: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Correction Drawer State
  const [correctingStudent, setCorrectingStudent] = useState<any | null>(null);
  const [correctionForm, setCorrectionForm] = useState({
    newStatus: 'PRESENT',
    correctionReason: '',
    remarks: '',
  });
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);
  const [correctionError, setCorrectionError] = useState<string | null>(null);

  // Leave Requests State
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loadingLeaves, setLoadingLeaves] = useState(false);
  const [leaveFilter, setLeaveFilter] = useState('ALL');

  // Load classrooms on open
  useEffect(() => {
    if (isOpen) {
      loadClassrooms();
      loadLeaveRequests();
    }
  }, [isOpen]);

  const loadClassrooms = async () => {
    try {
      const cls = await attendanceService.getTeacherClassrooms();
      setClassrooms(cls);
      if (cls.length > 0 && !selectedClassId) {
        setSelectedClassId(cls[0].id);
      }
    } catch (err) {
      console.error('Failed to load teacher classrooms:', err);
    }
  };

  // Load Roster for selected classroom, date, session
  const loadRoster = async (classId?: string, date?: string, session?: string) => {
    const cId = classId || selectedClassId;
    const d = date || selectedDate;
    const s = session || selectedSession;
    if (!cId || !d) return;

    try {
      setLoadingRoster(true);
      setNotification(null);
      const data = await attendanceService.getSessionRoster(cId, d, s);
      setRosterData(data);

      // Prepopulate statuses
      const initialMap: Record<string, { status: string; remarks: string }> = {};
      data.roster.forEach((item) => {
        initialMap[item.studentId] = {
          status: item.status || (item.hasApprovedLeave ? 'APPROVED_LEAVE' : 'PRESENT'),
          remarks: item.remarks || (item.hasApprovedLeave ? `Approved Leave: ${item.leaveDetails?.reason || ''}` : ''),
        };
      });
      setStudentStatuses(initialMap);
    } catch (err: any) {
      console.error('Failed to load roster:', err);
      setNotification({ type: 'error', message: err?.response?.data?.error || 'Failed to load session roster.' });
    } finally {
      setLoadingRoster(false);
    }
  };

  // Auto reload roster when selections change
  useEffect(() => {
    if (selectedClassId && selectedDate && selectedSession) {
      loadRoster(selectedClassId, selectedDate, selectedSession);
    }
  }, [selectedClassId, selectedDate, selectedSession]);

  // Load Leave Requests
  const loadLeaveRequests = async () => {
    try {
      setLoadingLeaves(true);
      const reqs = await attendanceService.getTeacherLeaveRequests(leaveFilter);
      setLeaveRequests(reqs);
    } catch (err) {
      console.error('Failed to load leave requests:', err);
    } finally {
      setLoadingLeaves(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'leaves') {
      loadLeaveRequests();
    }
  }, [activeTab, leaveFilter]);

  // Batch Status Actions
  const handleMarkAll = (status: string) => {
    const updated = { ...studentStatuses };
    Object.keys(updated).forEach((id) => {
      // Don't overwrite students who already have official approved leave
      const student = rosterData?.roster.find((r: any) => r.studentId === id);
      if (!student?.hasApprovedLeave) {
        updated[id] = { ...updated[id], status };
      }
    });
    setStudentStatuses(updated);
  };

  // Submit Attendance
  const handleSubmitAttendance = async () => {
    if (!selectedClassId || !rosterData) return;

    const attendanceList = rosterData.roster.map((s: any) => {
      const current = studentStatuses[s.studentId] || { status: 'PRESENT', remarks: '' };
      return {
        studentId: s.studentId,
        studentName: s.studentName,
        status: current.status,
        remarks: current.remarks,
      };
    });

    try {
      setSubmitting(true);
      setNotification(null);
      const res = await attendanceService.submitTeacherAttendance({
        classroomId: selectedClassId,
        date: selectedDate,
        session: selectedSession,
        subject: rosterData.subject,
        attendanceList,
      });

      setNotification({
        type: 'success',
        message: res.message || `Successfully recorded attendance for ${attendanceList.length} scholars.`,
      });
      // Reload roster
      loadRoster();
    } catch (err: any) {
      console.error('Submit attendance error:', err);
      setNotification({
        type: 'error',
        message: err?.response?.data?.error || 'Failed to submit attendance.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Correction Drawer
  const openCorrection = (student: any) => {
    const current = studentStatuses[student.studentId] || { status: student.status || 'PRESENT', remarks: '' };
    setCorrectingStudent(student);
    setCorrectionForm({
      newStatus: current.status,
      correctionReason: '',
      remarks: current.remarks || '',
    });
    setCorrectionError(null);
  };

  // Submit Correction with Mandatory Reason
  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setCorrectionError(null);

    if (!correctionForm.correctionReason.trim()) {
      setCorrectionError('Mandatory correction reason is required to modify an official attendance record.');
      return;
    }

    try {
      setCorrectionSubmitting(true);
      if (!correctingStudent.attendanceId) {
        // If not yet saved in DB, update local status
        setStudentStatuses((prev) => ({
          ...prev,
          [correctingStudent.studentId]: {
            status: correctionForm.newStatus,
            remarks: `${correctionForm.remarks} (Corrected: ${correctionForm.correctionReason})`,
          },
        }));
        setCorrectingStudent(null);
        return;
      }

      await attendanceService.correctAttendanceRecord(correctingStudent.attendanceId, {
        newStatus: correctionForm.newStatus,
        correctionReason: correctionForm.correctionReason.trim(),
        remarks: correctionForm.remarks,
      });

      setNotification({
        type: 'success',
        message: `Successfully corrected attendance record for ${correctingStudent.studentName}.`,
      });
      setCorrectingStudent(null);
      loadRoster();
    } catch (err: any) {
      setCorrectionError(err?.response?.data?.error || 'Failed to correct record.');
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  // Review Leave Request
  const handleReviewLeave = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    const remark = prompt(`Enter faculty review remarks for this ${action.toLowerCase()} decision:`) || '';
    try {
      await attendanceService.reviewTeacherLeaveRequest(requestId, {
        action,
        remarks: remark,
      });
      alert(`Leave request ${action === 'APPROVE' ? 'approved' : 'rejected'} successfully.`);
      loadLeaveRequests();
      if (selectedClassId) loadRoster();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update leave request.');
    }
  };

  if (!isOpen) return null;

  const currentClass = classrooms.find((c) => c.id === selectedClassId);

  return ReactDOM.createPortal(
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleBox}>
            <div className={styles.headerIcon}>📅</div>
            <div>
              <h3 className={styles.headerTitle}>
                Faculty Classroom Attendance Management
                <span
                  style={{
                    fontSize: '0.74rem',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    background: rosterData?.isAlreadyRecorded ? '#ECFDF5' : '#FFFBEB',
                    color: rosterData?.isAlreadyRecorded ? '#059669' : '#D97706',
                    fontWeight: 800,
                  }}
                >
                  {rosterData?.isAlreadyRecorded ? '✓ Attendance Recorded' : '● Unmarked Session'}
                </span>
              </h3>
              <p className={styles.headerSubtitle}>
                Authoritative register for recording daily attendance, audit modifications, and processing leaves
              </p>
            </div>
          </div>

          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close">
            &times;
          </button>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabNav}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'record' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('record')}
          >
            📝 Record / Correct Attendance
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'leaves' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('leaves')}
          >
            ✉️ Review Leave Requests ({leaveRequests.filter((l) => l.status === 'PENDING').length} Pending)
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {notification && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '10px',
                background: notification.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                border: `1px solid ${notification.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
                color: notification.type === 'success' ? '#065F46' : '#991B1B',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{notification.message}</span>
              <button
                type="button"
                onClick={() => setNotification(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 900 }}
              >
                &times;
              </button>
            </div>
          )}

          {activeTab === 'record' && (
            <>
              {/* Session Controls Box */}
              <div className={styles.sessionPickerBox}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Classroom / Subject</label>
                  <select
                    className={styles.formSelect}
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                  >
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.className || c.subject} ({c.department || c.grade})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Date</label>
                  <input
                    type="date"
                    className={styles.formInput}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Scheduled Session</label>
                  <select
                    className={styles.formSelect}
                    value={selectedSession}
                    onChange={(e) => setSelectedSession(e.target.value)}
                  >
                    <option value="Period 1 (10:00 AM - 11:00 AM)">Period 1 (10:00 AM - 11:00 AM)</option>
                    <option value="Period 2 (11:30 AM - 12:30 PM)">Period 2 (11:30 AM - 12:30 PM)</option>
                    <option value="Period 3 (02:00 PM - 03:00 PM)">Period 3 (02:00 PM - 03:00 PM)</option>
                    <option value="Period 4 (03:30 PM - 04:30 PM)">Period 4 (03:30 PM - 04:30 PM)</option>
                  </select>
                </div>

                <button
                  type="button"
                  className={styles.loadRosterBtn}
                  onClick={() => loadRoster()}
                  disabled={loadingRoster}
                >
                  🔄 {loadingRoster ? 'Loading...' : 'Refresh Roster'}
                </button>
              </div>

              {/* Roster Container */}
              <div className={styles.rosterContainer}>
                <div className={styles.rosterHeaderBar}>
                  <div className={styles.rosterTitle}>
                    <span>👥 Enrolled Scholars Roster ({rosterData?.roster?.length || 0})</span>
                    {currentClass && (
                      <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 500 }}>
                        &bull; {currentClass.subject}
                      </span>
                    )}
                  </div>

                  <div className={styles.batchActions}>
                    <button type="button" className={styles.batchBtn} onClick={() => handleMarkAll('PRESENT')}>
                      ✓ All Present
                    </button>
                    <button type="button" className={styles.batchBtn} onClick={() => handleMarkAll('ABSENT')}>
                      ✗ All Absent
                    </button>
                    <button type="button" className={styles.batchBtn} onClick={() => handleMarkAll('LATE')}>
                      ⏱ All Late
                    </button>
                  </div>
                </div>

                {loadingRoster ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748B' }}>
                    Loading classroom roster...
                  </div>
                ) : !rosterData || rosterData.roster.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#94A3B8' }}>
                    No students currently enrolled in this classroom.
                  </div>
                ) : (
                  <div className={styles.rosterList}>
                    {rosterData.roster.map((s: any) => {
                      const current = studentStatuses[s.studentId] || { status: 'PRESENT', remarks: '' };

                      return (
                        <div key={s.studentId} className={styles.studentCard}>
                          {/* Student Info */}
                          <div className={styles.studentInfo}>
                            <div className={styles.studentName}>{s.studentName}</div>
                            <div className={styles.studentId}>
                              ID: {s.studentId} {s.email ? `• ${s.email}` : ''}
                            </div>
                            {s.hasApprovedLeave && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  color: '#7C18D4',
                                  background: '#FAF5FF',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  border: '1px solid #E9D5FF',
                                  marginTop: '2px',
                                }}
                              >
                                ★ Official Approved Leave: {s.leaveDetails?.reason || 'Leave active'}
                              </span>
                            )}
                          </div>

                          {/* Status Pill Group */}
                          <div className={styles.statusPillGroup}>
                            <button
                              type="button"
                              className={`${styles.statusPill} ${current.status === 'PRESENT' ? styles.statusPillPresentActive : ''}`}
                              onClick={() =>
                                setStudentStatuses({
                                  ...studentStatuses,
                                  [s.studentId]: { ...current, status: 'PRESENT' },
                                })
                              }
                            >
                              ✓ Present
                            </button>
                            <button
                              type="button"
                              className={`${styles.statusPill} ${current.status === 'ABSENT' ? styles.statusPillAbsentActive : ''}`}
                              onClick={() =>
                                setStudentStatuses({
                                  ...studentStatuses,
                                  [s.studentId]: { ...current, status: 'ABSENT' },
                                })
                              }
                            >
                              ✗ Absent
                            </button>
                            <button
                              type="button"
                              className={`${styles.statusPill} ${current.status === 'LATE' ? styles.statusPillLateActive : ''}`}
                              onClick={() =>
                                setStudentStatuses({
                                  ...studentStatuses,
                                  [s.studentId]: { ...current, status: 'LATE' },
                                })
                              }
                            >
                              ⏱ Late
                            </button>
                            <button
                              type="button"
                              className={`${styles.statusPill} ${current.status === 'APPROVED_LEAVE' ? styles.statusPillLeaveActive : ''}`}
                              onClick={() =>
                                setStudentStatuses({
                                  ...studentStatuses,
                                  [s.studentId]: { ...current, status: 'APPROVED_LEAVE' },
                                })
                              }
                            >
                              ★ Leave
                            </button>
                          </div>

                          {/* Remarks Input */}
                          <div>
                            <input
                              type="text"
                              className={styles.remarksInput}
                              placeholder="Remarks (optional)..."
                              value={current.remarks}
                              onChange={(e) =>
                                setStudentStatuses({
                                  ...studentStatuses,
                                  [s.studentId]: { ...current, remarks: e.target.value },
                                })
                              }
                            />
                          </div>

                          {/* Correct Button (if already recorded) */}
                          <div>
                            {s.attendanceId ? (
                              <button
                                type="button"
                                className={styles.correctBtn}
                                onClick={() => openCorrection(s)}
                                title="Modify with mandatory correction reason audit"
                              >
                                ✏️ Correct
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Unsaved</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Submit Footer */}
                <div className={styles.submitFooter}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    All submissions and updates are saved directly to MongoDB with duplicate protection.
                  </div>
                  <button
                    type="button"
                    className={styles.submitAllBtn}
                    onClick={handleSubmitAttendance}
                    disabled={submitting || loadingRoster || !rosterData?.roster?.length}
                  >
                    💾 {submitting ? 'Recording Attendance...' : 'Save & Submit Official Attendance'}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 2: LEAVE REQUESTS REVIEW
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'leaves' && (
            <div className={styles.rosterContainer}>
              <div className={styles.rosterHeaderBar}>
                <div className={styles.rosterTitle}>
                  <span>✉️ Student Leave Applications & Approvals</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    className={styles.formSelect}
                    value={leaveFilter}
                    onChange={(e) => setLeaveFilter(e.target.value)}
                  >
                    <option value="ALL">All Applications</option>
                    <option value="PENDING">Pending Only</option>
                    <option value="APPROVED">Approved Only</option>
                    <option value="REJECTED">Rejected Only</option>
                  </select>
                  <button
                    type="button"
                    className={styles.batchBtn}
                    onClick={loadLeaveRequests}
                    disabled={loadingLeaves}
                  >
                    🔄 Refresh
                  </button>
                </div>
              </div>

              {loadingLeaves ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748B' }}>
                  Loading leave requests...
                </div>
              ) : leaveRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#94A3B8' }}>
                  No student leave requests found matching filter.
                </div>
              ) : (
                <div className={styles.leaveRequestsList}>
                  {leaveRequests.map((lr) => {
                    const badgeBg =
                      lr.status === 'APPROVED' ? '#ECFDF5' : lr.status === 'REJECTED' ? '#FEF2F2' : '#FFFBEB';
                    const badgeColor =
                      lr.status === 'APPROVED' ? '#059669' : lr.status === 'REJECTED' ? '#DC2626' : '#D97706';

                    return (
                      <div key={lr.id} className={styles.leaveRequestCard}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <strong style={{ fontSize: '0.9rem', color: '#1E293B' }}>
                              {lr.studentName || 'Student'} ({lr.studentId})
                            </strong>
                            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                              📅 Dates: <strong>{lr.startDate} &rarr; {lr.endDate}</strong> &bull; Subject: {lr.subject || 'All Subjects'}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              padding: '4px 10px',
                              borderRadius: '999px',
                              background: badgeBg,
                              color: badgeColor,
                            }}
                          >
                            {lr.status}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.8rem', color: '#334155', background: '#FAF5FF', padding: '8px 12px', borderRadius: '8px', border: '1px solid #E9D5FF' }}>
                          <strong>Reason:</strong> {lr.reason}
                          {lr.documentUrl && (
                            <div style={{ marginTop: '4px', fontSize: '0.74rem', color: '#7C18D4' }}>
                              📎 Document: {lr.documentUrl}
                            </div>
                          )}
                        </div>

                        {lr.reviewRemarks && (
                          <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                            <strong>Review Note:</strong> {lr.reviewRemarks} (by {lr.reviewerName || 'Faculty'})
                          </div>
                        )}

                        {lr.status === 'PENDING' && (
                          <div className={styles.leaveActionsRow}>
                            <button
                              type="button"
                              className={styles.approveBtn}
                              onClick={() => handleReviewLeave(lr.id, 'APPROVE')}
                            >
                              ✓ Approve Leave (Mark Excused)
                            </button>
                            <button
                              type="button"
                              className={styles.rejectBtn}
                              onClick={() => handleReviewLeave(lr.id, 'REJECT')}
                            >
                              ✗ Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MANDATORY CORRECTION DRAWER / MODAL
          ───────────────────────────────────────────────────────────── */}
      {correctingStudent && (
        <div className={styles.correctionModal} onClick={() => setCorrectingStudent(null)}>
          <div className={styles.correctionCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1E293B' }}>
                ✏️ Correct Attendance Record
              </h4>
              <button
                type="button"
                onClick={() => setCorrectingStudent(null)}
                style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748B' }}
              >
                &times;
              </button>
            </div>

            <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748B' }}>
              Modifying attendance for <strong>{correctingStudent.studentName}</strong> ({correctingStudent.studentId}).
              An immutable audit log will record your faculty identity and timestamp.
            </p>

            {correctionError && (
              <div style={{ background: '#FEF2F2', padding: '10px', borderRadius: '8px', color: '#991B1B', fontSize: '0.78rem' }}>
                {correctionError}
              </div>
            )}

            <form onSubmit={handleSubmitCorrection} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>New Status *</label>
                <select
                  className={styles.formSelect}
                  value={correctionForm.newStatus}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, newStatus: e.target.value })}
                >
                  <option value="PRESENT">PRESENT (Attended)</option>
                  <option value="ABSENT">ABSENT (Unexcused)</option>
                  <option value="LATE">LATE (Tardy arrival)</option>
                  <option value="APPROVED_LEAVE">APPROVED_LEAVE (Excused Absence)</option>
                  <option value="HOLIDAY">HOLIDAY</option>
                  <option value="CANCELLED">CANCELLED (Class Cancelled)</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel} style={{ color: '#DC2626' }}>
                  Mandatory Correction Reason * (Required by Institutional Audit)
                </label>
                <textarea
                  rows={3}
                  className={styles.formInput}
                  placeholder="e.g. Student provided medical note, verified transit interruption, administrative data entry slip..."
                  value={correctionForm.correctionReason}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, correctionReason: e.target.value })}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Additional Public Remarks (Optional)</label>
                <input
                  type="text"
                  className={styles.formInput}
                  placeholder="Additional notes for student transcript..."
                  value={correctionForm.remarks}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, remarks: e.target.value })}
                />
              </div>

              {/* Existing Audit History if any */}
              {correctingStudent.correctionAuditTrail && correctingStudent.correctionAuditTrail.length > 0 && (
                <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '8px', border: '1px solid #E2E8F0', maxHeight: '120px', overflowY: 'auto' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>
                    Prior Audit History ({correctingStudent.correctionAuditTrail.length}):
                  </div>
                  {correctingStudent.correctionAuditTrail.map((a: any, idx: number) => (
                    <div key={idx} style={{ fontSize: '0.68rem', color: '#64748B', borderBottom: '1px dashed #E2E8F0', padding: '3px 0' }}>
                      {a.previousStatus} &rarr; <strong>{a.newStatus}</strong> by {a.correctorName || a.correctedBy}: "{a.reason}" ({new Date(a.correctedAt).toLocaleDateString()})
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setCorrectingStudent(null)}
                  style={{ background: '#F1F5F9', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.submitAllBtn}
                  disabled={correctionSubmitting}
                  style={{ padding: '8px 18px', fontSize: '0.82rem' }}
                >
                  {correctionSubmitting ? 'Saving Correction...' : 'Submit Official Correction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
