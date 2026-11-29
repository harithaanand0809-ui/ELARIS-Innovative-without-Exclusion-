import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  teacherAnalyticsService,
  AnalyticsSummary,
  StackedBarItem,
  StudentMarksTableRow,
  ClassroomOption,
  IndividualStudentProgressResponse,
} from '../../services/teacherAnalyticsService';
import styles from './TeacherTestAnalyticsPage.module.css';

export const TeacherTestAnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  // Filter States
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedTestId, setSelectedTestId] = useState<string>('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('ALL');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshStatus, setRefreshStatus] = useState<'idle' | 'refreshing' | 'success' | 'failed'>('idle');
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);

  // Overview Data
  const [summary, setSummary] = useState<AnalyticsSummary>({
    totalAssignedStudents: 0,
    testsCompleted: 0,
    studentsEvaluated: 0,
    totalAbsentees: 0,
    pendingSubmissions: 0,
  });

  const [stackedBarGraph, setStackedBarGraph] = useState<StackedBarItem[]>([]);
  const [studentMarksTable, setStudentMarksTable] = useState<StudentMarksTableRow[]>([]);

  // Filter Option Lists
  const [classroomOptions, setClassroomOptions] = useState<ClassroomOption[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);
  const [testOptions, setTestOptions] = useState<{ id: string; title: string; subject: string }[]>([]);

  // Individual Student Modal State (Strictly text, cards, and tables only - NO graphs/charts)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentModalData, setStudentModalData] = useState<IndividualStudentProgressResponse | null>(null);
  const [modalLoading, setModalLoading] = useState<boolean>(false);

  // Tooltip State for Single Stacked Bar Graph
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  // Fetch Overview Analytics and Student Marks Table
  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      const data = await teacherAnalyticsService.getOverview({
        classroomId: selectedClassroomId,
        subject: selectedSubject,
        testId: selectedTestId,
        period: selectedPeriod,
        search: studentSearch,
        status: statusFilter,
      });

      setSummary(data.summary);
      setStackedBarGraph(data.stackedBarGraph || []);
      setStudentMarksTable(data.studentMarksTable || []);
      setClassroomOptions(data.filters.classrooms || []);
      setSubjectOptions(data.filters.subjects || []);
      setTestOptions(data.filters.tests || []);
    } catch (err) {
      console.error('Failed to load test analytics overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [selectedClassroomId, selectedSubject, selectedTestId, selectedPeriod, studentSearch, statusFilter]);

  // Handle Explicit Refresh Analytics with state management & filter preservation
  const handleRefreshAnalytics = async () => {
    // Prevent overlapping requests and repeated clicks while refresh is in progress
    if (isRefreshing) return;

    setIsRefreshing(true);
    setRefreshStatus('refreshing');
    setRefreshMessage(null);

    try {
      // Trigger genuine backend recalculation preserving all currently selected filters
      const data = await teacherAnalyticsService.refreshAnalytics({
        classroomId: selectedClassroomId,
        subject: selectedSubject,
        testId: selectedTestId,
        period: selectedPeriod,
        search: studentSearch,
        status: statusFilter,
      });

      if (data && (data.success || data.summary)) {
        // Update all analytics values immediately
        if (data.summary) setSummary(data.summary);
        if (data.stackedBarGraph) setStackedBarGraph(data.stackedBarGraph || []);
        if (data.studentMarksTable) setStudentMarksTable(data.studentMarksTable || []);
        if (data.filters?.classrooms) setClassroomOptions(data.filters.classrooms);
        if (data.filters?.subjects) setSubjectOptions(data.filters.subjects);
        if (data.filters?.tests) setTestOptions(data.filters.tests);

        setRefreshStatus('success');
        setRefreshMessage('Analytics updated successfully.');

        // Auto-dismiss confirmation after 4 seconds
        setTimeout(() => {
          setRefreshStatus((prev) => (prev === 'success' ? 'idle' : prev));
          setRefreshMessage(null);
        }, 4000);
      } else {
        throw new Error('Failed to recalculate analytics');
      }
    } catch (err: any) {
      console.error('Failed to refresh test analytics:', err);
      setRefreshStatus('failed');
      setRefreshMessage('Unable to refresh analytics. Please try again.');
      // Retain the last successfully loaded analytics instead of replacing them with incorrect zero values!
    } finally {
      setIsRefreshing(false);
    }
  };

  // Open Individual Student Modal
  const handleOpenStudentModal = async (studentId: string) => {
    setSelectedStudentId(studentId);
    setModalLoading(true);
    try {
      const data = await teacherAnalyticsService.getStudentProgress(studentId);
      setStudentModalData(data);
    } catch (err) {
      console.error('Failed to fetch individual student progress:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCloseStudentModal = () => {
    setSelectedStudentId(null);
    setStudentModalData(null);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedClassroomId('ALL');
    setSelectedSubject('ALL');
    setSelectedTestId('ALL');
    setSelectedPeriod('ALL');
    setStudentSearch('');
    setStatusFilter('ALL');
  };

  // Helper for progress badge class
  const getProgressBadgeClass = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'excellent':
        return styles.statusExcellent;
      case 'good':
        return styles.statusGood;
      case 'satisfactory':
        return styles.statusSatisfactory;
      case 'needs improvement':
        return styles.statusNeedsImprovement;
      case 'absent':
        return styles.statusAbsent;
      case 'pending evaluation':
        return styles.statusPending;
      default:
        return styles.statusNotSubmitted;
    }
  };

  // Helper for attendance badge class
  const getAttendanceBadgeClass = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'present (submitted)':
        return styles.statusExcellent;
      case 'absent':
        return styles.statusAbsent;
      default:
        return styles.statusNotSubmitted;
    }
  };

  return (
    <div className={styles.container}>
      {/* ─────────────────────────────────────────────────────────────
          PAGE HEADER
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Test Analytics & Student Progress</h1>
          <p className={styles.pageDesc}>
            Analyze assessment performance, understand learning outcomes, and track every student's academic progress.
          </p>
        </div>
        <div className={styles.headerRightWrap}>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.btnRefresh}
              style={{ background: '#7C18D4', borderColor: '#7C18D4', color: '#FFFFFF' }}
              onClick={() => navigate('/teacher/homework')}
              title="Open Unified Assign Homework & Coursework Module"
            >
              <span>📋</span>
              <span>Assign Homework</span>
            </button>

            <button
              type="button"
              className={`${styles.btnRefresh} ${isRefreshing ? styles.btnRefreshing : ''}`}
              onClick={handleRefreshAnalytics}
              disabled={isRefreshing}
              title={isRefreshing ? 'Refreshing analytics from database...' : 'Refresh all classroom analytics and marks'}
            >
              {isRefreshing ? (
                <>
                  <span className={styles.btnSpinner} />
                  <span>Refreshing...</span>
                </>
              ) : (
                <>
                  <span className={styles.btnRefreshIcon}>🔄</span>
                  <span>Refresh Analytics</span>
                </>
              )}
            </button>
          </div>

          {/* Refresh Confirmation or Error message */}
          {refreshStatus === 'success' && refreshMessage && (
            <div className={styles.refreshAlertSuccess} role="status">
              <span>✓ {refreshMessage}</span>
            </div>
          )}
          {refreshStatus === 'failed' && refreshMessage && (
            <div className={styles.refreshAlertError} role="alert">
              <span>⚠ {refreshMessage}</span>
              <button
                type="button"
                className={styles.alertCloseBtn}
                onClick={() => setRefreshMessage(null)}
                title="Dismiss message"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: OVERALL TEST SUMMARY & SINGLE STACKED BAR GRAPH
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.graphCard}>
        {/* Section Heading & Description */}
        <div className={styles.graphHeader}>
          <div>
            <h2 className={styles.graphTitle}>Overall Test Performance & Student Participation</h2>
            <p className={styles.graphSubtitle}>
              Track classroom assessment performance across all assigned students, including completed tests, absentees, and students who have not submitted their assessments.
            </p>
          </div>
        </div>

        {/* 5 Summary KPI Cards */}
        <div className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>👥</div>
            <div className={styles.summaryValue}>{summary.totalAssignedStudents}</div>
            <div className={styles.summaryLabel}>Total Assigned Students</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>📝</div>
            <div className={styles.summaryValue}>{summary.testsCompleted}</div>
            <div className={styles.summaryLabel}>Tests Completed</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>✅</div>
            <div className={styles.summaryValue}>{summary.studentsEvaluated}</div>
            <div className={styles.summaryLabel}>Students Evaluated</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>⚠️</div>
            <div className={styles.summaryValue} style={{ color: '#EF4444' }}>
              {summary.totalAbsentees}
            </div>
            <div className={styles.summaryLabel}>Total Absentees</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>⏳</div>
            <div className={styles.summaryValue} style={{ color: '#64748B' }}>
              {summary.pendingSubmissions}
            </div>
            <div className={styles.summaryLabel}>Pending Submissions</div>
          </div>
        </div>

        {/* Graph Legend */}
        <div className={styles.legendContainer}>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendDotPassed}`} />
            <span>Passed (≥ Passing Criteria)</span>
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendDotNeedsImprovement}`} />
            <span>Needs Improvement (&lt; Passing Criteria)</span>
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendDotAbsent}`} />
            <span>Absent (Attendance Record)</span>
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.legendDotNotSubmitted}`} />
            <span>Not Submitted / Pending</span>
          </div>
        </div>

        {/* The ONLY Graph on the page: Stacked Bar Chart */}
        {stackedBarGraph.length === 0 ? (
          <div className={styles.emptyStateContainer}>
            <div className={styles.emptyStateIcon}>📊</div>
            <h3 className={styles.emptyStateTitle}>No Test Analytics Available Yet</h3>
            <p className={styles.emptyStateDesc}>
              No assessment data was found matching the selected filters. Publish tests and grade submissions to view participation metrics.
            </p>
          </div>
        ) : (
          <div className={styles.chartContainerArea}>
            <svg
              className={styles.svgChart}
              viewBox={`0 0 ${Math.max(650, stackedBarGraph.length * 150 + 120)} 320`}
            >
              {/* Horizontal Grid lines (0%, 25%, 50%, 75%, 100%) */}
              <line x1="60" y1="30" x2="100%" y2="30" className={styles.chartGridLine} />
              <line x1="60" y1="85" x2="100%" y2="85" className={styles.chartGridLine} />
              <line x1="60" y1="140" x2="100%" y2="140" className={styles.chartGridLine} />
              <line x1="60" y1="195" x2="100%" y2="195" className={styles.chartGridLine} />
              <line x1="60" y1="250" x2="100%" y2="250" className={styles.chartAxisLine} />

              <text x="50" y="34" textAnchor="end" className={styles.chartAxisText}>100%</text>
              <text x="50" y="89" textAnchor="end" className={styles.chartAxisText}>75%</text>
              <text x="50" y="144" textAnchor="end" className={styles.chartAxisText}>50%</text>
              <text x="50" y="199" textAnchor="end" className={styles.chartAxisText}>25%</text>
              <text x="50" y="254" textAnchor="end" className={styles.chartAxisText}>0%</text>

              {/* Render Stacked Bars per Test */}
              {stackedBarGraph.map((test, index) => {
                const totalWidth = Math.max(650, stackedBarGraph.length * 150 + 120);
                const step = (totalWidth - 100) / (stackedBarGraph.length + 1);
                const barWidth = Math.min(68, Math.max(48, step * 0.55));
                const barX = 75 + index * step;
                const chartHeight = 220; // from y=30 to y=250

                // Height of each segment proportional to percentage (summing to chartHeight)
                const hPassed = (test.passedPercentage / 100) * chartHeight;
                const hNeeds = (test.needsImprovementPercentage / 100) * chartHeight;
                const hAbsent = (test.absentPercentage / 100) * chartHeight;
                const hNotSubmitted = Math.max(0, chartHeight - (hPassed + hNeeds + hAbsent));

                // Stacked Y positions (from baseline 250 upwards)
                const yPassed = 250 - hPassed;
                const yNeeds = yPassed - hNeeds;
                const yAbsent = yNeeds - hAbsent;
                const yNotSubmitted = yAbsent - hNotSubmitted;

                const tooltipContent = `${test.testTitle} (${test.subject})\n` +
                  `Total Assigned: ${test.totalAssigned} Students\n` +
                  `• Passed: ${test.passed} (${test.passedPercentage}%)\n` +
                  `• Needs Improvement: ${test.needsImprovement} (${test.needsImprovementPercentage}%)\n` +
                  `• Absent: ${test.absent} (${test.absentPercentage}%)\n` +
                  `• Not Submitted: ${test.notSubmitted} (${test.notSubmittedPercentage}%)`;

                return (
                  <g
                    key={test.testId}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setTooltip({
                        x: rect.left + rect.width / 2,
                        y: rect.top,
                        text: tooltipContent,
                      });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  >
                    {/* Segment 1: Passed (Green) */}
                    {hPassed > 0 && (
                      <rect
                        x={barX}
                        y={yPassed}
                        width={barWidth}
                        height={hPassed}
                        fill="#16A34A"
                        className={styles.chartBarSegment}
                        rx="2"
                        ry="2"
                      />
                    )}

                    {/* Segment 2: Needs Improvement (Amber) */}
                    {hNeeds > 0 && (
                      <rect
                        x={barX}
                        y={yNeeds}
                        width={barWidth}
                        height={hNeeds}
                        fill="#F59E0B"
                        className={styles.chartBarSegment}
                      />
                    )}

                    {/* Segment 3: Absent (Red) */}
                    {hAbsent > 0 && (
                      <rect
                        x={barX}
                        y={yAbsent}
                        width={barWidth}
                        height={hAbsent}
                        fill="#EF4444"
                        className={styles.chartBarSegment}
                      />
                    )}

                    {/* Segment 4: Not Submitted / Pending (Slate) */}
                    {hNotSubmitted > 0 && (
                      <rect
                        x={barX}
                        y={yNotSubmitted}
                        width={barWidth}
                        height={hNotSubmitted}
                        fill="#94A3B8"
                        className={styles.chartBarSegment}
                        rx="3"
                        ry="3"
                      />
                    )}

                    {/* Total Assigned Badge above bar */}
                    <text
                      x={barX + barWidth / 2}
                      y={Math.min(yNotSubmitted - 6, 24)}
                      textAnchor="middle"
                      className={styles.chartAxisText}
                      style={{ fill: '#581C87', fontWeight: 800, fontSize: '11px' }}
                    >
                      {test.totalAssigned} Std
                    </text>

                    {/* X-Axis Test Title Label */}
                    <text
                      x={barX + barWidth / 2}
                      y="272"
                      textAnchor="middle"
                      className={styles.chartAxisText}
                      style={{ fontWeight: 700, fill: '#1E293B', fontSize: '11px' }}
                    >
                      {test.shortTitle}
                    </text>

                    {/* X-Axis Date Label */}
                    <text
                      x={barX + barWidth / 2}
                      y="290"
                      textAnchor="middle"
                      className={styles.chartAxisText}
                      style={{ fill: '#64748B', fontSize: '10px' }}
                    >
                      {test.date}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: INDIVIDUAL STUDENT MARKS & PROGRESS (TABLE ONLY)
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>Individual Student Marks & Progress</h2>
            <p className={styles.sectionDesc}>
              Review individual student marks, percentages, attendance, and evaluation status across assessments.
            </p>
          </div>
        </div>

        {/* Filters Bar */}
        <div className={styles.filterBarCard}>
          <div className={styles.filterGrid}>
            {/* Classroom Filter */}
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Classroom</label>
              <select
                className={styles.filterSelect}
                value={selectedClassroomId}
                onChange={(e) => setSelectedClassroomId(e.target.value)}
              >
                <option value="ALL">All Classrooms</option>
                {classroomOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Subject Filter */}
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Subject</label>
              <select
                className={styles.filterSelect}
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                <option value="ALL">All Subjects</option>
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Test Filter */}
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Assessment</label>
              <select
                className={styles.filterSelect}
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
              >
                <option value="ALL">All Assessments</option>
                {testOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Period Filter */}
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Academic Period</label>
              <select
                className={styles.filterSelect}
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
              >
                <option value="ALL">All Time</option>
                <option value="30D">Last 30 Days</option>
                <option value="90D">Last 90 Days</option>
                <option value="AY">Academic Year</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Status</label>
              <select
                className={styles.filterSelect}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="Excellent">Excellent (≥ 85%)</option>
                <option value="Good">Good (70% - 84%)</option>
                <option value="Satisfactory">Satisfactory (≥ 40%)</option>
                <option value="Needs Improvement">Needs Improvement (&lt; 40%)</option>
                <option value="Absent">Absent</option>
                <option value="Pending Evaluation">Pending Evaluation</option>
                <option value="Not Submitted">Not Submitted</option>
              </select>
            </div>

            {/* Student Search */}
            <div className={styles.filterGroup} style={{ gridColumn: 'span 2' }}>
              <label className={styles.filterLabel}>Search Student</label>
              <input
                type="text"
                placeholder="Search by Student Name or Student ID..."
                className={styles.filterInput}
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>

            {/* Reset Filters */}
            <div className={styles.filterGroup} style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className={styles.btnReset}
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* 10-Column Student Marks Table */}
        {studentMarksTable.length === 0 ? (
          <div className={styles.emptyStateContainer}>
            <div className={styles.emptyStateIcon}>📋</div>
            <h3 className={styles.emptyStateTitle}>No Student Results Available Yet</h3>
            <p className={styles.emptyStateDesc}>
              No student assessment records match your current filter criteria. Adjust the filters or student search above to view records.
            </p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Student ID</th>
                  <th>Classroom</th>
                  <th>Test Name</th>
                  <th>Subject</th>
                  <th>Maximum Marks</th>
                  <th>Marks Obtained</th>
                  <th>Percentage</th>
                  <th>Attendance / Submission Status</th>
                  <th>Progress Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {studentMarksTable.map((row) => (
                  <tr key={row.rowId}>
                    <td>
                      <span
                        className={styles.studentClickableName}
                        onClick={() => handleOpenStudentModal(row.studentId)}
                        title="Click to view detailed academic profile"
                      >
                        {row.studentName}
                      </span>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        {row.studentId}
                      </code>
                    </td>
                    <td>{row.classroomName}</td>
                    <td>
                      <strong>{row.testName}</strong>
                    </td>
                    <td>{row.subject}</td>
                    <td>{row.maxMarks}</td>
                    <td>
                      <strong style={{ color: row.marksObtained === 'Absent' ? '#EF4444' : '#1E293B' }}>
                        {row.marksObtained}
                      </strong>
                    </td>
                    <td>
                      {row.percentage === 'N/A' || row.percentage === '—' ? (
                        <span style={{ color: '#94A3B8' }}>{row.percentage}</span>
                      ) : (
                        <strong style={{ color: '#7C18D4' }}>{row.percentage}</strong>
                      )}
                    </td>
                    <td>
                      <span className={`${styles.statusBadge} ${getAttendanceBadgeClass(row.attendanceStatus)}`}>
                        ● {row.attendanceStatus}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.statusBadge} ${getProgressBadgeClass(row.progressStatus)}`}>
                        ● {row.progressStatus}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.btnViewDetails}
                        onClick={() => handleOpenStudentModal(row.studentId)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          INDIVIDUAL STUDENT DETAIL MODAL
          Strict Requirement: Text, Summary Cards, and Tables ONLY (NO GRAPHS/CHARTS)
          ───────────────────────────────────────────────────────────── */}
      {selectedStudentId && (
        <div className={styles.modalOverlay} onClick={handleCloseStudentModal}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>Student Academic Profile & Assessment Record</h3>
                <p className={styles.modalSubtitle}>
                  Institutional evaluation history and verified classroom progress.
                </p>
              </div>
              <button
                className={styles.modalCloseBtn}
                onClick={handleCloseStudentModal}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className={styles.modalBody}>
              {modalLoading ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748B' }}>
                  Loading student profile...
                </div>
              ) : studentModalData ? (
                <>
                  {/* Student Profile Info Header */}
                  <div className={styles.studentCardHeader}>
                    <div className={styles.studentAvatar}>
                      {studentModalData.studentInfo.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div className={styles.studentCardInfo}>
                      <h4 className={styles.studentCardName}>
                        {studentModalData.studentInfo.studentName}
                      </h4>
                      <div className={styles.studentCardMeta}>
                        <span>Student ID: <strong>{studentModalData.studentInfo.studentId}</strong></span>
                        {studentModalData.studentInfo.studentEmail && (
                          <span>Email: <strong>{studentModalData.studentInfo.studentEmail}</strong></span>
                        )}
                        <span>Classroom: <strong>{studentModalData.studentInfo.classroomName}</strong></span>
                        <span>
                          Enrolled Subjects: <strong>{studentModalData.studentInfo.enrolledSubjects.join(', ')}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Summary Metric Tiles (Cards only, strictly NO graphs) */}
                  <div className={styles.metricsGrid}>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal}>
                        {studentModalData.summary.completedCount}
                      </div>
                      <div className={styles.metricBoxLbl}>Completed Tests</div>
                    </div>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal} style={{ color: '#7C18D4' }}>
                        {studentModalData.summary.averageScore}%
                      </div>
                      <div className={styles.metricBoxLbl}>Average Score</div>
                    </div>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal} style={{ color: '#16A34A' }}>
                        {studentModalData.summary.highestScore}%
                      </div>
                      <div className={styles.metricBoxLbl}>Highest Score</div>
                    </div>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal} style={{ color: '#DC2626' }}>
                        {studentModalData.summary.lowestScore}%
                      </div>
                      <div className={styles.metricBoxLbl}>Lowest Score</div>
                    </div>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal}>
                        {studentModalData.summary.initialScore ? `${studentModalData.summary.initialScore.percentage}%` : '—'}
                      </div>
                      <div className={styles.metricBoxLbl}>Initial Score</div>
                    </div>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal}>
                        {studentModalData.summary.latestScore ? `${studentModalData.summary.latestScore.percentage}%` : '—'}
                      </div>
                      <div className={styles.metricBoxLbl}>Latest Score</div>
                    </div>
                    <div className={styles.metricBox}>
                      <div className={styles.metricBoxVal}>
                        {studentModalData.summary.changeDelta !== null ? (
                          studentModalData.summary.changeDelta >= 0 
                            ? `+${studentModalData.summary.changeDelta}%` 
                            : `${studentModalData.summary.changeDelta}%`
                        ) : '—'}
                      </div>
                      <div className={styles.metricBoxLbl}>Net Change</div>
                    </div>
                  </div>

                  {/* Complete Assessment History Table */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                      📋 Complete Assessment History
                    </h4>
                    <span className={`${styles.statusBadge} ${getProgressBadgeClass(studentModalData.summary.performanceStatus)}`}>
                      ● {studentModalData.summary.performanceStatus}
                    </span>
                  </div>

                  <div className={styles.tableContainer}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Test Name</th>
                          <th>Subject</th>
                          <th>Test Date</th>
                          <th>Max Marks</th>
                          <th>Marks Obtained</th>
                          <th>Percentage</th>
                          <th>Status</th>
                          <th>Feedback</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentModalData.history.length === 0 ? (
                          <tr>
                            <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#94A3B8' }}>
                              No assessment attempts recorded for this student.
                            </td>
                          </tr>
                        ) : (
                          studentModalData.history.map((h) => (
                            <tr key={h.submissionId}>
                              <td><strong>{h.testTitle}</strong></td>
                              <td>{h.subject}</td>
                              <td>{h.testDate}</td>
                              <td>{h.maxMarks}</td>
                              <td><strong>{h.marksObtained}</strong></td>
                              <td>
                                <strong style={{ color: '#7C18D4' }}>{h.percentage}%</strong>
                              </td>
                              <td>
                                <span style={{
                                  background: h.status === 'GRADED' ? '#DCFCE7' : '#FEF3C7',
                                  color: h.status === 'GRADED' ? '#15803D' : '#B45309',
                                  padding: '3px 8px',
                                  borderRadius: '999px',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                }}>
                                  {h.status}
                                </span>
                              </td>
                              <td style={{ fontSize: '0.8rem', color: '#64748B', maxWidth: '200px' }}>
                                {h.feedback || '—'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Floating Tooltip for SVG Bar Hover */}
      {tooltip && (
        <div
          className={styles.chartTooltip}
          style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
};

export default TeacherTestAnalyticsPage;
