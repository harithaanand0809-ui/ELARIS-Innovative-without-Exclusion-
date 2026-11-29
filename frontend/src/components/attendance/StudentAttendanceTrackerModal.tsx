import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import styles from './StudentAttendanceTrackerModal.module.css';
import {
  attendanceService,
  StudentAttendanceResponse,
  AttendanceRecord,
} from '../../services/attendanceService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const StudentAttendanceTrackerModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [data, setData] = useState<StudentAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'calendar' | 'history' | 'leave' | 'report'>('overview');

  // Calendar State
  const [calendarDate, setCalendarDate] = useState<Date>(new Date(2026, 10, 1)); // Default to Nov 2026
  const [selectedDayRecords, setSelectedDayRecords] = useState<{ date: string; records: any[] } | null>(null);

  // History Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');

  // Leave Form State
  const [leaveForm, setLeaveForm] = useState({
    startDate: '',
    endDate: '',
    subject: 'All Enrolled Subjects',
    reason: '',
    documentUrl: '',
  });
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);
  const [leaveSuccessMsg, setLeaveSuccessMsg] = useState<string | null>(null);
  const [leaveErrorMsg, setLeaveErrorMsg] = useState<string | null>(null);

  // Report Date Range
  const [reportRange, setReportRange] = useState({
    startDate: '',
    endDate: '',
    subject: 'ALL',
  });
  const [downloadingReport, setDownloadingReport] = useState(false);

  // Fetch Attendance Data
  const loadAttendance = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await attendanceService.getStudentAttendance();
      setData(res);
    } catch (err: any) {
      console.error('Failed to load attendance:', err);
      setError(err?.response?.data?.error || 'Failed to load attendance data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAttendance();
    }
  }, [isOpen]);

  // Calendar calculations
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth(); // 0-indexed
  const monthName = calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun

  const prevMonth = () => {
    setCalendarDate(new Date(year, month - 1, 1));
    setSelectedDayRecords(null);
  };
  const nextMonth = () => {
    setCalendarDate(new Date(year, month + 1, 1));
    setSelectedDayRecords(null);
  };

  // Filtered History Records
  const filteredRecords = useMemo(() => {
    if (!data?.records) return [];
    return data.records.filter((rec) => {
      const matchSearch =
        searchTerm.trim() === '' ||
        rec.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (rec.remarks && rec.remarks.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (rec.teacherName && rec.teacherName.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchStatus = statusFilter === 'ALL' || rec.status === statusFilter;
      const matchSubject = subjectFilter === 'ALL' || rec.subject === subjectFilter;

      return matchSearch && matchStatus && matchSubject;
    });
  }, [data?.records, searchTerm, statusFilter, subjectFilter]);

  // Leave Submit Handler
  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeaveErrorMsg(null);
    setLeaveSuccessMsg(null);

    if (!leaveForm.startDate || !leaveForm.endDate || !leaveForm.reason.trim()) {
      setLeaveErrorMsg('Please fill in start date, end date, and reason.');
      return;
    }
    if (new Date(leaveForm.endDate) < new Date(leaveForm.startDate)) {
      setLeaveErrorMsg('End date cannot be earlier than start date.');
      return;
    }

    try {
      setLeaveSubmitting(true);
      await attendanceService.submitLeaveRequest(leaveForm);
      setLeaveSuccessMsg('Leave request submitted successfully. Awaiting faculty review.');
      setLeaveForm({
        startDate: '',
        endDate: '',
        subject: 'All Enrolled Subjects',
        reason: '',
        documentUrl: '',
      });
      // Refresh data
      loadAttendance();
    } catch (err: any) {
      setLeaveErrorMsg(err?.response?.data?.error || 'Failed to submit leave request.');
    } finally {
      setLeaveSubmitting(false);
    }
  };

  // Download PDF Handler
  const handleDownloadPDF = async () => {
    try {
      setDownloadingReport(true);
      await attendanceService.downloadReport(reportRange);
    } catch (err: any) {
      alert(err.message || 'Could not download report.');
    } finally {
      setDownloadingReport(false);
    }
  };

  if (!isOpen) return null;

  const summary = data?.summary || {
    totalEligibleClasses: 0,
    present: 0,
    absent: 0,
    late: 0,
    approvedLeave: 0,
    holiday: 0,
    cancelled: 0,
    percentage: 0,
    statusIndicator: 'No Records',
  };

  const pctColor =
    summary.percentage >= 75 ? '#059669' : summary.percentage >= 65 ? '#D97706' : summary.percentage > 0 ? '#DC2626' : '#64748B';

  return ReactDOM.createPortal(
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleBox}>
            <div className={styles.headerIcon}>📅</div>
            <div>
              <h3 className={styles.headerTitle}>
                My Attendance Tracker
                <span
                  style={{
                    fontSize: '0.74rem',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    background: summary.totalEligibleClasses === 0 ? '#F1F5F9' : pctColor === '#059669' ? '#ECFDF5' : '#FEF2F2',
                    color: summary.totalEligibleClasses === 0 ? '#64748B' : pctColor,
                    fontWeight: 800,
                  }}
                >
                  {summary.totalEligibleClasses === 0 ? 'No Records Yet' : `${summary.percentage}% Overall`}
                </span>
              </h3>
              <p className={styles.headerSubtitle}>
                Verified academic session attendance & leave credentials from institutional registers
              </p>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.downloadBtn}
              onClick={handleDownloadPDF}
              disabled={downloadingReport}
              title="Download Official Attendance PDF Report"
            >
              📄 {downloadingReport ? 'Generating...' : 'PDF Report'}
            </button>
            <button type="button" className={styles.closeBtn} onClick={onClose} title="Close">
              &times;
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabNav}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            📊 Attendance Overview
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'calendar' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('calendar')}
          >
            🗓️ Monthly Calendar
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'history' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('history')}
          >
            📑 Detailed History ({data?.records?.length || 0})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'leave' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('leave')}
          >
            ✉️ Leave Requests ({data?.leaveRequests?.length || 0})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'report' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('report')}
          >
            📥 Official Reports
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className={styles.modalBody}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748B' }}>
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⏳</div>
              <p style={{ fontWeight: 700 }}>Connecting to ELARIS attendance registers...</p>
            </div>
          ) : error ? (
            <div style={{ background: '#FEF2F2', padding: '16px', borderRadius: '12px', border: '1px solid #FECACA', color: '#991B1B' }}>
              <strong>Error:</strong> {error}
            </div>
          ) : (
            <>
              {/* ─────────────────────────────────────────────────────────────
                  KPI Overview Cards (Always Shown at Top)
                  ───────────────────────────────────────────────────────────── */}
              <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                  <div className={styles.metricValue} style={{ color: '#4F46E5' }}>
                    {summary.totalEligibleClasses}
                  </div>
                  <div className={styles.metricLabel}>Total Eligible Classes</div>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricValue} style={{ color: '#059669' }}>
                    {summary.present}
                  </div>
                  <div className={styles.metricLabel}>Present</div>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricValue} style={{ color: '#DC2626' }}>
                    {summary.absent}
                  </div>
                  <div className={styles.metricLabel}>Absent</div>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricValue} style={{ color: '#D97706' }}>
                    {summary.late}
                  </div>
                  <div className={styles.metricLabel}>Late</div>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricValue} style={{ color: '#7C18D4' }}>
                    {summary.approvedLeave}
                  </div>
                  <div className={styles.metricLabel}>Approved Leave</div>
                </div>

                <div className={styles.metricCard} style={{ borderColor: pctColor }}>
                  <div className={styles.metricValue} style={{ color: pctColor }}>
                    {summary.totalEligibleClasses === 0 ? '0%' : `${summary.percentage}%`}
                  </div>
                  <div className={styles.metricLabel}>Attendance %</div>
                </div>
              </div>

              {/* Policy Note */}
              <div className={styles.policyNote}>
                <span>ℹ️</span>
                <span>
                  <strong>Official Policy:</strong> Attendance % = (Present + Late) &divide; (Total Eligible Classes &minus; Approved Leave). Holidays and cancelled classes are automatically excluded from the eligible denominator.
                </span>
              </div>

              {/* Alerts Banner (if any) */}
              {data?.alerts && data.alerts.length > 0 && (
                <div className={styles.alertsContainer}>
                  {data.alerts.map((alt) => {
                    const alertClass =
                      alt.type === 'danger'
                        ? styles.alertDanger
                        : alt.type === 'warning'
                        ? styles.alertWarning
                        : alt.type === 'success'
                        ? styles.alertSuccess
                        : styles.alertInfo;
                    return (
                      <div key={alt.id} className={`${styles.alertCard} ${alertClass}`}>
                        <span style={{ fontSize: '1.2rem' }}>
                          {alt.type === 'danger' ? '🚨' : alt.type === 'warning' ? '⚠️' : alt.type === 'success' ? '✅' : 'ℹ️'}
                        </span>
                        <div>
                          <strong>{alt.title}:</strong> {alt.message}
                          <span style={{ marginLeft: '10px', fontSize: '0.72rem', opacity: 0.8 }}>({alt.date})</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  EMPTY STATE (When No Records Exist)
                  ───────────────────────────────────────────────────────────── */}
              {(!data?.hasRecords || data.records.length === 0) && (
                <div className={styles.emptyStateCard}>
                  <div className={styles.emptyStateIcon}>📋</div>
                  <h4 className={styles.emptyStateTitle}>No Attendance Records Yet</h4>
                  <p className={styles.emptyStateText}>
                    "Your attendance information will appear here after your teacher records attendance for your classes."
                  </p>
                  <div style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setActiveTab('leave')}
                      style={{
                        background: '#FAF5FF',
                        border: '1px solid #DDD6FE',
                        color: '#7C18D4',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ✉️ Request Advance Leave
                    </button>
                    <button
                      type="button"
                      onClick={loadAttendance}
                      style={{
                        background: '#F1F5F9',
                        border: '1px solid #CBD5E1',
                        color: '#475569',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      🔄 Refresh Records
                    </button>
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  TAB 1: OVERVIEW (Subject Progress Cards)
                  ───────────────────────────────────────────────────────────── */}
              {activeTab === 'overview' && data?.hasRecords && (
                <div className={styles.subjectSection}>
                  <div className={styles.sectionHeading}>
                    <span>📚 Subject-Wise Attendance Breakdown</span>
                    <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>
                      Minimum institutional threshold: 75%
                    </span>
                  </div>

                  <div className={styles.subjectGrid}>
                    {data.subjects.map((sub) => (
                      <div key={sub.subjectName} className={styles.subjectCard}>
                        <div className={styles.subjectHeader}>
                          <div className={styles.subjectName}>{sub.subjectName}</div>
                          <span
                            className={styles.statusBadge}
                            style={{
                              background: sub.statusIndicator === 'Good' ? '#ECFDF5' : sub.statusIndicator === 'Warning' ? '#FFFBEB' : '#FEF2F2',
                              color: sub.statusColor,
                            }}
                          >
                            {sub.statusIndicator === 'Good' ? 'On Track' : sub.statusIndicator}
                          </span>
                        </div>

                        <div className={styles.progressTrack}>
                          <div
                            className={styles.progressBar}
                            style={{
                              width: `${Math.min(sub.percentage, 100)}%`,
                              background: sub.statusColor,
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 900, color: sub.statusColor }}>
                            {sub.percentage}%
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                            {sub.present + sub.late} / {sub.totalEligibleClasses - sub.approvedLeave} Attended
                          </span>
                        </div>

                        <div className={styles.subjectStatsRow}>
                          <span>Eligible: {sub.totalEligibleClasses}</span>
                          <span>Present: {sub.present}</span>
                          <span>Absent: {sub.absent}</span>
                          <span>Late: {sub.late}</span>
                          <span>Leave: {sub.approvedLeave}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  TAB 2: MONTHLY ATTENDANCE CALENDAR
                  ───────────────────────────────────────────────────────────── */}
              {(activeTab === 'calendar' || (activeTab === 'overview' && data?.hasRecords)) && (
                <div className={styles.calendarContainer}>
                  <div className={styles.calendarControls}>
                    <button type="button" className={styles.monthNavBtn} onClick={prevMonth}>
                      &lsaquo; Previous Month
                    </button>
                    <div className={styles.currentMonthTitle}>{monthName}</div>
                    <button type="button" className={styles.monthNavBtn} onClick={nextMonth}>
                      Next Month &rsaquo;
                    </button>
                  </div>

                  <div className={styles.calendarGrid}>
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className={styles.calendarWeekday}>
                        {d}
                      </div>
                    ))}

                    {/* Leading empty days */}
                    {Array.from({ length: firstDayIndex }).map((_, i) => (
                      <div key={`empty-${i}`} className={`${styles.calendarDay} ${styles.calendarDayEmpty}`} />
                    ))}

                    {/* Days of the month */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const dayNum = i + 1;
                      const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                      const dayRecords = data?.calendar?.[dayStr] || [];

                      return (
                        <div
                          key={dayStr}
                          className={styles.calendarDay}
                          onClick={() => {
                            if (dayRecords.length > 0) {
                              setSelectedDayRecords({ date: dayStr, records: dayRecords });
                            }
                          }}
                          style={{
                            border: dayRecords.length > 0 ? '1px solid #C084FC' : '1px solid #E2E8F0',
                            background: dayRecords.length > 0 ? '#FAF5FF' : '#F8FAFC',
                          }}
                        >
                          <div className={styles.dayNumber}>{dayNum}</div>
                          <div className={styles.dayIndicators}>
                            {dayRecords.map((r) => {
                              const badgeBg =
                                r.status === 'PRESENT'
                                  ? '#10B981'
                                  : r.status === 'ABSENT'
                                  ? '#EF4444'
                                  : r.status === 'LATE'
                                  ? '#F59E0B'
                                  : r.status === 'APPROVED_LEAVE'
                                  ? '#8B5CF6'
                                  : r.status === 'HOLIDAY'
                                  ? '#64748B'
                                  : '#F97316';
                              return (
                                <span
                                  key={r.id}
                                  className={styles.dayPill}
                                  style={{ background: badgeBg, color: '#FFFFFF' }}
                                  title={`${r.subject}: ${r.status}`}
                                >
                                  {r.status === 'PRESENT'
                                    ? '✓ Pres'
                                    : r.status === 'ABSENT'
                                    ? '✗ Abs'
                                    : r.status === 'LATE'
                                    ? '⏱ Late'
                                    : '★ Leave'}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Selected Day Details Card */}
                  {selectedDayRecords && (
                    <div
                      style={{
                        background: '#FAF5FF',
                        border: '1px solid #DDD6FE',
                        borderRadius: '12px',
                        padding: '14px 18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.88rem', color: '#4C1D95' }}>
                          📅 Attendance Details for {selectedDayRecords.date}:
                        </strong>
                        <button
                          type="button"
                          onClick={() => setSelectedDayRecords(null)}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}
                        >
                          &times;
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {selectedDayRecords.records.map((r) => (
                          <div
                            key={r.id}
                            style={{
                              background: '#FFFFFF',
                              padding: '10px 14px',
                              borderRadius: '8px',
                              border: '1px solid #E9D5FF',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div>
                              <strong style={{ fontSize: '0.82rem', color: '#1E293B' }}>{r.subject}</strong>
                              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                {r.session} &bull; {r.classroom || 'Classroom'} &bull; Verified by {r.teacherName || 'Faculty'}
                              </div>
                              {r.remarks && (
                                <div style={{ fontSize: '0.72rem', color: '#7C18D4', marginTop: '2px' }}>
                                  Remark: {r.remarks}
                                </div>
                              )}
                            </div>
                            <span
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                padding: '4px 10px',
                                borderRadius: '999px',
                                background:
                                  r.status === 'PRESENT'
                                    ? '#ECFDF5'
                                    : r.status === 'ABSENT'
                                    ? '#FEF2F2'
                                    : r.status === 'LATE'
                                    ? '#FFFBEB'
                                    : '#FAF5FF',
                                color:
                                  r.status === 'PRESENT'
                                    ? '#059669'
                                    : r.status === 'ABSENT'
                                    ? '#DC2626'
                                    : r.status === 'LATE'
                                    ? '#D97706'
                                    : '#7C18D4',
                              }}
                            >
                              {r.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Calendar Legend */}
                  <div className={styles.calendarLegend}>
                    <div className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ background: '#10B981' }} />
                      <span>Present</span>
                    </div>
                    <div className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ background: '#EF4444' }} />
                      <span>Absent</span>
                    </div>
                    <div className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ background: '#F59E0B' }} />
                      <span>Late</span>
                    </div>
                    <div className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ background: '#8B5CF6' }} />
                      <span>Approved Leave</span>
                    </div>
                    <div className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ background: '#64748B' }} />
                      <span>Holiday</span>
                    </div>
                    <div className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ background: '#F97316' }} />
                      <span>Cancelled</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  TAB 3: DETAILED ATTENDANCE HISTORY
                  ───────────────────────────────────────────────────────────── */}
              {activeTab === 'history' && (
                <div className={styles.historySection}>
                  <div className={styles.sectionHeading}>
                    <span>📑 Detailed Attendance Log & Verification Register</span>
                    <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      Showing {filteredRecords.length} of {data?.records?.length || 0} entries
                    </span>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className={styles.filterBar}>
                    <input
                      type="text"
                      className={styles.searchInput}
                      placeholder="🔍 Search by subject, faculty, or remarks..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />

                    <select
                      className={styles.filterSelect}
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                      <option value="LATE">Late</option>
                      <option value="APPROVED_LEAVE">Approved Leave</option>
                      <option value="HOLIDAY">Holiday</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>

                    <select
                      className={styles.filterSelect}
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                    >
                      <option value="ALL">All Enrolled Subjects</option>
                      {data?.subjects?.map((s) => (
                        <option key={s.subjectName} value={s.subjectName}>
                          {s.subjectName}
                        </option>
                      ))}
                    </select>

                    {(searchTerm || statusFilter !== 'ALL' || subjectFilter !== 'ALL') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm('');
                          setStatusFilter('ALL');
                          setSubjectFilter('ALL');
                        }}
                        style={{
                          background: '#F1F5F9',
                          border: 'none',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          color: '#475569',
                        }}
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>

                  {/* Table */}
                  <div className={styles.tableWrapper}>
                    <table className={styles.historyTable}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Subject</th>
                          <th>Session / Class</th>
                          <th>Status</th>
                          <th>Faculty / Verified By</th>
                          <th>Remarks & Audits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRecords.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#94A3B8' }}>
                              No attendance records match your filter criteria.
                            </td>
                          </tr>
                        ) : (
                          filteredRecords.map((r) => {
                            const statusColor =
                              r.status === 'PRESENT'
                                ? '#059669'
                                : r.status === 'ABSENT'
                                ? '#DC2626'
                                : r.status === 'LATE'
                                ? '#D97706'
                                : '#7C18D4';

                            return (
                              <tr key={r.id}>
                                <td>
                                  <strong>{r.date}</strong>
                                </td>
                                <td>
                                  <strong style={{ color: '#1E293B' }}>{r.subject}</strong>
                                </td>
                                <td>
                                  <div style={{ fontSize: '0.8rem' }}>{r.session}</div>
                                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                    {r.classroom || r.classroomName || 'Classroom'}
                                  </div>
                                </td>
                                <td>
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      background:
                                        r.status === 'PRESENT'
                                          ? '#ECFDF5'
                                          : r.status === 'ABSENT'
                                          ? '#FEF2F2'
                                          : r.status === 'LATE'
                                          ? '#FFFBEB'
                                          : '#FAF5FF',
                                      color: statusColor,
                                    }}
                                  >
                                    {r.status}
                                  </span>
                                </td>
                                <td>
                                  <div style={{ fontSize: '0.8rem' }}>{r.teacherName || r.verifiedBy || 'Authorized Faculty'}</div>
                                </td>
                                <td>
                                  <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                                    {r.remarks || '—'}
                                  </div>
                                  {r.correctionReason && (
                                    <div
                                      style={{
                                        fontSize: '0.7rem',
                                        color: '#7C18D4',
                                        background: '#FAF5FF',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        marginTop: '4px',
                                        display: 'inline-block',
                                        border: '1px solid #E9D5FF',
                                      }}
                                    >
                                      ✏️ Corrected: {r.correctionReason}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  TAB 4: LEAVE REQUEST FEATURE
                  ───────────────────────────────────────────────────────────── */}
              {activeTab === 'leave' && (
                <div className={styles.leaveSection}>
                  {/* Submit Form */}
                  <div className={styles.leaveFormCard}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#1E293B' }}>
                      ✉️ Submit Leave Application
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748B' }}>
                      Approved leaves are officially recorded and excused from eligible class denominators.
                    </p>

                    {leaveErrorMsg && (
                      <div style={{ background: '#FEF2F2', padding: '10px', borderRadius: '8px', color: '#991B1B', fontSize: '0.78rem' }}>
                        {leaveErrorMsg}
                      </div>
                    )}
                    {leaveSuccessMsg && (
                      <div style={{ background: '#ECFDF5', padding: '10px', borderRadius: '8px', color: '#065F46', fontSize: '0.78rem' }}>
                        {leaveSuccessMsg}
                      </div>
                    )}

                    <form onSubmit={handleLeaveSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div className={styles.formGroup}>
                          <label className={styles.formLabel}>Start Date *</label>
                          <input
                            type="date"
                            className={styles.formInput}
                            value={leaveForm.startDate}
                            onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                            required
                          />
                        </div>

                        <div className={styles.formGroup}>
                          <label className={styles.formLabel}>End Date *</label>
                          <input
                            type="date"
                            className={styles.formInput}
                            value={leaveForm.endDate}
                            onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Subject / Course</label>
                        <select
                          className={styles.formInput}
                          value={leaveForm.subject}
                          onChange={(e) => setLeaveForm({ ...leaveForm, subject: e.target.value })}
                        >
                          <option value="All Enrolled Subjects">All Enrolled Subjects</option>
                          {data?.subjects?.map((s) => (
                            <option key={s.subjectName} value={s.subjectName}>
                              {s.subjectName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Reason for Leave *</label>
                        <textarea
                          rows={3}
                          className={styles.formTextarea}
                          placeholder="Provide detailed genuine reason (e.g. medical, competition, family event)..."
                          value={leaveForm.reason}
                          onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                          required
                        />
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Supporting Document Reference (Optional)</label>
                        <input
                          type="text"
                          className={styles.formInput}
                          placeholder="e.g. Medical certificate reference or document URL"
                          value={leaveForm.documentUrl}
                          onChange={(e) => setLeaveForm({ ...leaveForm, documentUrl: e.target.value })}
                        />
                      </div>

                      <button type="submit" className={styles.submitBtn} disabled={leaveSubmitting}>
                        {leaveSubmitting ? 'Submitting Leave Request...' : 'Submit Official Leave Request'}
                      </button>
                    </form>
                  </div>

                  {/* Submitted Requests List */}
                  <div className={styles.leaveListCard}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#1E293B' }}>
                      📋 My Leave Applications & Status
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748B' }}>
                      Track status updates and faculty review notes.
                    </p>

                    {data?.leaveRequests?.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '30px 10px', color: '#94A3B8', fontSize: '0.82rem' }}>
                        No leave applications submitted yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
                        {data?.leaveRequests?.map((lr) => {
                          const badgeBg =
                            lr.status === 'APPROVED' ? '#ECFDF5' : lr.status === 'REJECTED' ? '#FEF2F2' : '#FFFBEB';
                          const badgeColor =
                            lr.status === 'APPROVED' ? '#059669' : lr.status === 'REJECTED' ? '#DC2626' : '#D97706';

                          return (
                            <div key={lr.id} className={styles.leaveItem}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong style={{ fontSize: '0.82rem', color: '#1E293B' }}>
                                  {lr.startDate} &rarr; {lr.endDate}
                                </strong>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 800,
                                    padding: '3px 8px',
                                    borderRadius: '999px',
                                    background: badgeBg,
                                    color: badgeColor,
                                  }}
                                >
                                  {lr.status}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                                <strong>Subject:</strong> {lr.subject || 'All Subjects'}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                                <strong>Reason:</strong> {lr.reason}
                              </div>
                              {lr.reviewRemarks && (
                                <div
                                  style={{
                                    fontSize: '0.72rem',
                                    color: '#4C1D95',
                                    background: '#FAF5FF',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    marginTop: '4px',
                                    border: '1px solid #E9D5FF',
                                  }}
                                >
                                  <strong>Faculty Review:</strong> {lr.reviewRemarks} (by {lr.reviewerName || 'Tutor'})
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  TAB 5: OFFICIAL REPORTS & DOWNLOAD
                  ───────────────────────────────────────────────────────────── */}
              {activeTab === 'report' && (
                <div className={styles.historySection}>
                  <div className={styles.sectionHeading}>
                    <span>📥 Institutional Attendance Report Generation</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B' }}>
                    Generate an official, tamper-evident PDF attendance audit certificate reflecting your authentic classroom records.
                  </p>

                  <div style={{ background: '#FAF5FF', padding: '18px', borderRadius: '12px', border: '1px solid #E9D5FF', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>From Date (Optional)</label>
                        <input
                          type="date"
                          className={styles.formInput}
                          value={reportRange.startDate}
                          onChange={(e) => setReportRange({ ...reportRange, startDate: e.target.value })}
                        />
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>To Date (Optional)</label>
                        <input
                          type="date"
                          className={styles.formInput}
                          value={reportRange.endDate}
                          onChange={(e) => setReportRange({ ...reportRange, endDate: e.target.value })}
                        />
                      </div>

                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Subject Filter</label>
                        <select
                          className={styles.formInput}
                          value={reportRange.subject}
                          onChange={(e) => setReportRange({ ...reportRange, subject: e.target.value })}
                        >
                          <option value="ALL">All Enrolled Subjects</option>
                          {data?.subjects?.map((s) => (
                            <option key={s.subjectName} value={s.subjectName}>
                              {s.subjectName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                      <button
                        type="button"
                        className={styles.downloadBtn}
                        onClick={handleDownloadPDF}
                        disabled={downloadingReport}
                        style={{ padding: '10px 20px', fontSize: '0.88rem' }}
                      >
                        📄 {downloadingReport ? 'Generating Verified PDF...' : 'Download Official PDF Audit Report'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
