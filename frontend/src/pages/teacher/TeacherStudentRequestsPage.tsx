import React, { useState, useEffect } from 'react';
import {
  teacherStudentRequestsService,
  TeacherStudentCountSummary,
  StudentEnrollmentRequestItem,
} from '../../services/teacherStudentRequestsService';
import styles from './TeacherStudentRequestsPage.module.css';

export const TeacherStudentRequestsPage: React.FC = () => {
  // Main Tab State: 'PUBLIC' or 'PRIVATE'
  const [activeTab, setActiveTab] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  // Alert State
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Summary Counts (Teacher-Wise Student Count)
  const [summary, setSummary] = useState<TeacherStudentCountSummary>({
    totalPublicStudents: 0,
    totalPrivateStudents: 0,
    totalEnrolledStudents: 0,
  });

  // Requests Data
  const [publicRequests, setPublicRequests] = useState<StudentEnrollmentRequestItem[]>([]);
  const [privateRequests, setPrivateRequests] = useState<StudentEnrollmentRequestItem[]>([]);

  // Expanded Message Row State
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Fetch Overview Data from backend
  const fetchOverview = async () => {
    try {
      const data = await teacherStudentRequestsService.getOverview();
      if (data.summary) {
        setSummary(data.summary);
      }
      setPublicRequests(data.publicRequests || []);
      setPrivateRequests(data.privateRequests || []);
    } catch (err: any) {
      console.error('Failed to load student requests overview:', err);
      setAlert({
        type: 'error',
        message: err.response?.data?.error || 'Failed to load student requests. Please refresh.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  // Handle Approve
  const handleApprove = async (request: StudentEnrollmentRequestItem) => {
    if (processingRequestId) return;
    setProcessingRequestId(request.requestId);
    setAlert(null);
    try {
      const res = await teacherStudentRequestsService.approveRequest(request.requestId);
      setAlert({
        type: 'success',
        message: `Request for ${request.studentName} to join "${request.classroomName}" was approved successfully. Active enrollment is created.`,
      });

      // Update local request status
      const updater = (list: StudentEnrollmentRequestItem[]) =>
        list.map((r) =>
          r.requestId === request.requestId
            ? { ...r, requestStatus: 'Approved' as const, decisionDate: new Date().toISOString() }
            : r
        );

      if (request.classroomType === 'PUBLIC') {
        setPublicRequests(updater);
      } else {
        setPrivateRequests(updater);
      }

      // Update student count summary
      if (res.summary) {
        setSummary(res.summary);
      } else {
        await fetchOverview();
      }
    } catch (err: any) {
      console.error('Approve error:', err);
      setAlert({
        type: 'error',
        message: err.response?.data?.error || 'Failed to approve request. Please try again.',
      });
    } finally {
      setProcessingRequestId(null);
    }
  };

  // Handle Deny
  const handleDeny = async (request: StudentEnrollmentRequestItem) => {
    if (processingRequestId) return;
    if (!window.confirm(`Are you sure you want to deny ${request.studentName}'s request to join "${request.classroomName}"?`)) {
      return;
    }
    setProcessingRequestId(request.requestId);
    setAlert(null);
    try {
      const res = await teacherStudentRequestsService.denyRequest(request.requestId, 'Request denied by teacher');
      setAlert({
        type: 'success',
        message: `Request for ${request.studentName} was denied. No enrollment was created.`,
      });

      // Update local request status
      const updater = (list: StudentEnrollmentRequestItem[]) =>
        list.map((r) =>
          r.requestId === request.requestId
            ? { ...r, requestStatus: 'Denied' as const, decisionDate: new Date().toISOString() }
            : r
        );

      if (request.classroomType === 'PUBLIC') {
        setPublicRequests(updater);
      } else {
        setPrivateRequests(updater);
      }

      // Update student count summary
      if (res.summary) {
        setSummary(res.summary);
      } else {
        await fetchOverview();
      }
    } catch (err: any) {
      console.error('Deny error:', err);
      setAlert({
        type: 'error',
        message: err.response?.data?.error || 'Failed to deny request. Please try again.',
      });
    } finally {
      setProcessingRequestId(null);
    }
  };

  const currentRequests = activeTab === 'PUBLIC' ? publicRequests : privateRequests;

  return (
    <div className={styles.pageContainer}>
      {/* ─────────────────────────────────────────────────────────────
          1. SIMPLE PAGE HEADING
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Student Requests</h1>
        <p className={styles.pageDesc}>
          Review student requests to join your public and private classrooms. Approve or deny requests and monitor your enrolled student count.
        </p>
      </div>

      {/* Alert Banner */}
      {alert && (
        <div className={`${styles.alertMessage} ${alert.type === 'success' ? styles.alertSuccess : styles.alertError}`}>
          <span>{alert.message}</span>
          <button
            onClick={() => setAlert(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. TEACHER-WISE STUDENT COUNT (3 CARDS AT TOP)
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.summaryGrid}>
        {/* Card 1: Total Public Classroom Students */}
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>👥</div>
          <div className={styles.summaryContent}>
            <div className={styles.summaryValue}>{summary.totalPublicStudents}</div>
            <div className={styles.summaryLabel}>Total Public Classroom Students</div>
          </div>
        </div>

        {/* Card 2: Total Private Classroom Students */}
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>🔒</div>
          <div className={styles.summaryContent}>
            <div className={styles.summaryValue}>{summary.totalPrivateStudents}</div>
            <div className={styles.summaryLabel}>Total Private Classroom Students</div>
          </div>
        </div>

        {/* Card 3: Total Enrolled Students */}
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>🎓</div>
          <div className={styles.summaryContent}>
            <div className={styles.summaryValue}>{summary.totalEnrolledStudents}</div>
            <div className={styles.summaryLabel}>Total Enrolled Students</div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. TWO MAIN TABS
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.mainTabsContainer}>
        <button
          className={`${styles.mainTabBtn} ${activeTab === 'PUBLIC' ? styles.mainTabBtnActive : ''}`}
          onClick={() => setActiveTab('PUBLIC')}
        >
          <span>🌐 Public Classroom Requests</span>
          <span className={styles.tabBadge}>{publicRequests.length}</span>
        </button>

        <button
          className={`${styles.mainTabBtn} ${activeTab === 'PRIVATE' ? styles.mainTabBtnActive : ''}`}
          onClick={() => setActiveTab('PRIVATE')}
        >
          <span>🔒 Private Classroom Requests</span>
          <span className={styles.tabBadge}>{privateRequests.length}</span>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. SIMPLE REQUEST TABLE (INSIDE ACTIVE TAB)
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeaderBar}>
          <h2 className={styles.tableHeaderTitle}>
            {activeTab === 'PUBLIC' ? 'Public Classroom Enrollment Requests' : 'Private Classroom Enrollment Requests'}
          </h2>
          <span style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: 600 }}>
            {currentRequests.length} total request{currentRequests.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
            Loading student requests...
          </div>
        ) : currentRequests.length === 0 ? (
          /* Empty States */
          <div className={styles.emptyStateContainer}>
            <div className={styles.emptyStateIcon}>
              {activeTab === 'PUBLIC' ? '🌐' : '🔒'}
            </div>
            <h3 className={styles.emptyStateTitle}>
              {activeTab === 'PUBLIC' ? 'No Public Classroom Requests' : 'No Private Classroom Requests'}
            </h3>
            <p className={styles.emptyStateDesc}>
              {activeTab === 'PUBLIC'
                ? 'New requests from students who want to join your public classrooms will appear here.'
                : 'New requests from students who want to join your private classrooms will appear here.'}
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
                  <th>Subject</th>
                  <th>Request Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentRequests.map((req) => {
                  const isPending = req.requestStatus === 'Pending';
                  const isApproved = req.requestStatus === 'Approved';
                  const isDenied = req.requestStatus === 'Denied';
                  const isProcessing = processingRequestId === req.requestId;

                  return (
                    <tr key={req.requestId}>
                      <td>
                        <div className={styles.studentCell}>
                          <span className={styles.studentName}>{req.studentName}</span>
                          {req.requestMessage && (
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRowId(expandedRowId === req.requestId ? null : req.requestId)
                                }
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#7C18D4',
                                  fontSize: '0.72rem',
                                  cursor: 'pointer',
                                  padding: 0,
                                  fontWeight: 700,
                                  textDecoration: 'underline',
                                }}
                              >
                                {expandedRowId === req.requestId ? 'Hide Note' : 'View Student Note'}
                              </button>
                              {expandedRowId === req.requestId && (
                                <div className={styles.studentMessage}>
                                  "{req.requestMessage}"
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td>
                        <span className={styles.studentIdCode}>{req.studentId}</span>
                      </td>

                      <td>
                        <strong>{req.classroomName}</strong>
                      </td>

                      <td>{req.subject}</td>

                      <td>{req.requestDate}</td>

                      <td>
                        {isPending && (
                          <span className={`${styles.statusBadge} ${styles.statusPending}`}>
                            ● Pending
                          </span>
                        )}
                        {isApproved && (
                          <span className={`${styles.statusBadge} ${styles.statusApproved}`}>
                            ✓ Approved
                          </span>
                        )}
                        {isDenied && (
                          <span className={`${styles.statusBadge} ${styles.statusDenied}`}>
                            ✕ Denied
                          </span>
                        )}
                      </td>

                      <td>
                        <div className={styles.actionsCell}>
                          {isPending ? (
                            <>
                              <button
                                type="button"
                                className={styles.btnApprove}
                                disabled={isProcessing}
                                onClick={() => handleApprove(req)}
                                title="Approve student request"
                              >
                                ✓ Approve
                              </button>
                              <button
                                type="button"
                                className={styles.btnDeny}
                                disabled={isProcessing}
                                onClick={() => handleDeny(req)}
                                title="Deny student request"
                              >
                                ✕ Deny
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: '#94A3B8', fontWeight: 600 }}>
                              {isApproved ? 'Enrolled' : 'Closed'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherStudentRequestsPage;
