import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  teacherStudentRequestsService,
  TeacherStudentCountSummary,
  StudentEnrollmentRequestItem,
} from '../../services/teacherStudentRequestsService';
import {
  doubtClearingService,
  DoubtConversation,
} from '../../services/doubtClearingService';
import { TeacherSkillRequestsTab } from '../../components/teacher/TeacherSkillRequestsTab';
import styles from './TeacherStudentRequestsPage.module.css';

export const TeacherStudentRequestsPage: React.FC = () => {
  const location = useLocation();

  // Main Tab State: 'PUBLIC' | 'PRIVATE' | 'DOUBTS' | 'SKILL'
  const [activeTab, setActiveTab] = useState<'PUBLIC' | 'PRIVATE' | 'DOUBTS' | 'SKILL'>('PUBLIC');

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

  // Academic Doubts State
  const [doubts, setDoubts] = useState<DoubtConversation[]>([]);
  const [doubtsUnreadCount, setDoubtsUnreadCount] = useState<number>(0);
  const [doubtFilter, setDoubtFilter] = useState<'all' | 'unread' | 'replied' | 'resolved'>('all');
  const [selectedDoubt, setSelectedDoubt] = useState<DoubtConversation | null>(null);
  const [doubtReplyText, setDoubtReplyText] = useState<string>('');
  const [sendingDoubtReply, setSendingDoubtReply] = useState<boolean>(false);
  const [resolvingDoubt, setResolvingDoubt] = useState<boolean>(false);
  const doubtMessagesEndRef = useRef<HTMLDivElement>(null);

  // Check URL query param for default tab
  useEffect(() => {
    if (location.search.includes('tab=doubts')) {
      setActiveTab('DOUBTS');
    }
  }, [location.search]);

  // Fetch Doubts
  const fetchDoubts = async () => {
    try {
      const res = await doubtClearingService.getTeacherDoubts();
      setDoubts(res.conversations);
      setDoubtsUnreadCount(res.unreadCount);
    } catch (err) {
      console.warn('Could not fetch teacher doubts:', err);
    }
  };

  // Fetch Overview Data from backend
  const fetchOverview = async () => {
    try {
      const [overviewData] = await Promise.all([
        teacherStudentRequestsService.getOverview(),
        fetchDoubts(),
      ]);
      if (overviewData.summary) {
        setSummary(overviewData.summary);
      }
      setPublicRequests(overviewData.publicRequests || []);
      setPrivateRequests(overviewData.privateRequests || []);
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

  // Doubt Handlers
  const handleOpenDoubt = async (doubt: DoubtConversation) => {
    setSelectedDoubt(doubt);
    setDoubtReplyText('');
    const fresh = await doubtClearingService.getDoubtById(doubt.id);
    if (fresh) {
      setSelectedDoubt(fresh);
      setDoubts((prev) => prev.map((d) => (d.id === fresh.id ? fresh : d)));
      setDoubtsUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const handleSendDoubtReply = async () => {
    if (!selectedDoubt || !doubtReplyText.trim()) return;
    setSendingDoubtReply(true);
    const res = await doubtClearingService.sendReply(selectedDoubt.id, doubtReplyText.trim());
    setSendingDoubtReply(false);
    if (res.success && res.conversation) {
      setSelectedDoubt(res.conversation);
      setDoubtReplyText('');
      setDoubts((prev) => prev.map((d) => (d.id === res.conversation!.id ? res.conversation! : d)));
      setAlert({
        type: 'success',
        message: 'Reply sent to returning learner successfully.',
      });
    } else {
      window.alert(res.error || 'Failed to send reply');
    }
  };

  const handleResolveDoubt = async () => {
    if (!selectedDoubt) return;
    setResolvingDoubt(true);
    const res = await doubtClearingService.resolveDoubt(selectedDoubt.id);
    setResolvingDoubt(false);
    if (res.success && res.conversation) {
      setSelectedDoubt(res.conversation);
      setDoubts((prev) => prev.map((d) => (d.id === res.conversation!.id ? res.conversation! : d)));
      setAlert({
        type: 'success',
        message: 'Doubt marked as Resolved.',
      });
    } else {
      window.alert(res.error || 'Failed to resolve doubt');
    }
  };

  useEffect(() => {
    if (selectedDoubt && doubtMessagesEndRef.current) {
      doubtMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedDoubt?.messages]);

  const filteredDoubts = doubts.filter((d) => {
    if (doubtFilter === 'unread') return d.unreadByTeacher || d.status === 'Sent' || d.status === 'Awaiting Teacher Reply';
    if (doubtFilter === 'replied') return d.status === 'Replied';
    if (doubtFilter === 'resolved') return d.status === 'Resolved';
    return true;
  });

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

        <button
          className={`${styles.mainTabBtn} ${activeTab === 'DOUBTS' ? styles.mainTabBtnActive : ''}`}
          onClick={() => setActiveTab('DOUBTS')}
        >
          <span>❓ Academic Doubts (Returning Learners)</span>
          {doubtsUnreadCount > 0 ? (
            <span className={styles.tabBadge} style={{ background: '#EA580C', color: '#FFFFFF' }}>
              {doubtsUnreadCount} new
            </span>
          ) : (
            <span className={styles.tabBadge}>{doubts.length}</span>
          )}
        </button>

        <button
          className={`${styles.mainTabBtn} ${activeTab === 'SKILL' ? styles.mainTabBtnActive : ''}`}
          onClick={() => setActiveTab('SKILL')}
        >
          <span>⚡ Paid Skill Tutor Requests</span>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. CONTENT AREA: ACADEMIC DOUBTS, SKILL REQUESTS OR REQUEST TABLE
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'SKILL' ? (
        <TeacherSkillRequestsTab />
      ) : activeTab === 'DOUBTS' ? (
        <div className={styles.tableCard}>
          <div className={styles.tableHeaderBar}>
            <div>
              <h2 className={styles.tableHeaderTitle}>Academic Doubts from Returning Learners</h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#64748B' }}>
                Review and answer questions submitted by returning learners. Both you and the learner share the full two-way thread.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`${styles.mainTabBtn} ${doubtFilter === 'all' ? styles.mainTabBtnActive : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.82rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                onClick={() => setDoubtFilter('all')}
              >
                All ({doubts.length})
              </button>
              <button
                type="button"
                className={`${styles.mainTabBtn} ${doubtFilter === 'unread' ? styles.mainTabBtnActive : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.82rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                onClick={() => setDoubtFilter('unread')}
              >
                Awaiting Reply ({doubts.filter((d) => d.unreadByTeacher || d.status === 'Sent' || d.status === 'Awaiting Teacher Reply').length})
              </button>
              <button
                type="button"
                className={`${styles.mainTabBtn} ${doubtFilter === 'replied' ? styles.mainTabBtnActive : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.82rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                onClick={() => setDoubtFilter('replied')}
              >
                Replied ({doubts.filter((d) => d.status === 'Replied').length})
              </button>
              <button
                type="button"
                className={`${styles.mainTabBtn} ${doubtFilter === 'resolved' ? styles.mainTabBtnActive : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.82rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                onClick={() => setDoubtFilter('resolved')}
              >
                Resolved ({doubts.filter((d) => d.status === 'Resolved').length})
              </button>
            </div>
          </div>

          {filteredDoubts.length === 0 ? (
            <div className={styles.emptyStateContainer}>
              <div className={styles.emptyStateIcon}>❓</div>
              <h3 className={styles.emptyStateTitle}>No Academic Doubts</h3>
              <p className={styles.emptyStateDesc}>
                {doubtFilter === 'all'
                  ? 'No returning learners have submitted questions for you yet.'
                  : `No doubts in '${doubtFilter}' status.`}
              </p>
            </div>
          ) : (
            <div className={styles.doubtList}>
              {filteredDoubts.map((doubt) => {
                const isUnread = doubt.unreadByTeacher;
                const statusBadgeClass =
                  doubt.status === 'Replied'
                    ? styles.statusReplied
                    : doubt.status === 'Resolved'
                    ? styles.statusResolved
                    : styles.statusAwaiting;

                return (
                  <div
                    key={doubt.id}
                    className={`${styles.doubtCard} ${isUnread ? styles.doubtCardUnread : ''}`}
                    onClick={() => handleOpenDoubt(doubt)}
                  >
                    <div className={styles.doubtCardHeader}>
                      <div>
                        <span className={styles.doubtStudentTag}>
                          🙋 {doubt.studentName} (Returning Learner)
                        </span>
                        <h3 className={styles.doubtTitle}>{doubt.title}</h3>
                        <div className={styles.doubtMetaRow}>
                          <span style={{ background: '#EDE9FE', color: '#6B21A8', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                            {doubt.subject}
                          </span>
                          <span>•</span>
                          <span>ID: {doubt.id}</span>
                        </div>
                      </div>
                      <span className={`${styles.doubtBadgeStatus} ${statusBadgeClass}`}>
                        {doubt.status === 'Replied' && '✓ Replied'}
                        {doubt.status === 'Resolved' && '✅ Resolved'}
                        {(doubt.status === 'Sent' || doubt.status === 'Awaiting Teacher Reply') && '⏳ Awaiting Your Reply'}
                      </span>
                    </div>

                    <p className={styles.doubtSnippet}>
                      <strong>{doubt.lastSenderRole === 'teacher' ? 'Your Reply: ' : 'Student Question: '}</strong>
                      {doubt.lastMessage || (doubt.messages && doubt.messages[0]?.text) || 'No messages.'}
                    </p>

                    <div className={styles.doubtCardFooter}>
                      <span>Last updated: {new Date(doubt.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                      <button
                        type="button"
                        className={styles.replyActionBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDoubt(doubt);
                        }}
                      >
                        Open Discussion ({doubt.messages?.length || 1} msg) →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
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
      )}

      {/* Teacher Doubt Reply Modal Drawer */}
      {selectedDoubt && (
        <div className={styles.modalOverlay} onClick={() => setSelectedDoubt(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.doubtStudentTag}>
                  🙋 Learner: {selectedDoubt.studentName} ({selectedDoubt.studentEmail || 'Returning Learner'})
                </span>
                <h2 style={{ margin: '6px 0 4px', fontSize: '1.25rem', fontWeight: 800, color: '#5B16A8' }}>
                  {selectedDoubt.title}
                </h2>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.82rem', color: '#64748B' }}>
                  <span style={{ background: '#EDE9FE', color: '#6B21A8', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                    {selectedDoubt.subject}
                  </span>
                  <span>•</span>
                  <span>Status: <strong>{selectedDoubt.status}</strong></span>
                </div>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setSelectedDoubt(null)}>
                ✕
              </button>
            </div>

            {/* Messages Thread */}
            <div className={styles.threadMessagesContainer}>
              {selectedDoubt.messages?.map((msg) => {
                const isStudent = msg.senderRole === 'student';
                return (
                  <div
                    key={msg.messageId}
                    className={`${styles.messageBubble} ${isStudent ? styles.messageStudent : styles.messageTeacher}`}
                  >
                    <div className={styles.messageSender}>
                      {isStudent ? `🙋 ${msg.senderName} (Returning Learner)` : `👨‍🏫 You (${msg.senderName})`}
                    </div>
                    <div className={styles.messageText}>{msg.text}</div>
                    <div className={styles.messageTime}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {' · '}
                      {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                );
              })}
              <div ref={doubtMessagesEndRef} />
            </div>

            {/* Reply Input Box */}
            <div className={styles.modalReplyBox}>
              <textarea
                className={styles.modalReplyInput}
                placeholder="Type your explanation, academic guidance, or feedback for the learner..."
                value={doubtReplyText}
                onChange={(e) => setDoubtReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    handleSendDoubtReply();
                  }
                }}
              />

              <div className={styles.modalFooterActions}>
                {selectedDoubt.status !== 'Resolved' ? (
                  <button
                    type="button"
                    style={{
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      color: '#475569',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                    onClick={handleResolveDoubt}
                    disabled={resolvingDoubt}
                  >
                    {resolvingDoubt ? 'Marking...' : '✓ Mark as Resolved'}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.84rem', color: '#16A34A', fontWeight: 700 }}>
                    ✅ Doubt Resolved
                  </span>
                )}

                <button
                  type="button"
                  className={styles.replyActionBtn}
                  style={{ padding: '9px 20px', fontSize: '0.9rem' }}
                  onClick={handleSendDoubtReply}
                  disabled={sendingDoubtReply || !doubtReplyText.trim()}
                >
                  {sendingDoubtReply ? 'Sending...' : 'Send Teacher Reply 📤'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherStudentRequestsPage;
