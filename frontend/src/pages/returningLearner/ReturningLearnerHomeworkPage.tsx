import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { homeworkService } from '../../services/homeworkService';
import styles from './ReturningLearnerHomeworkPage.module.css';

interface HomeworkAttachment {
  name: string;
  url: string;
  fileType: string;
  fileSize: number;
}

interface SubmissionHistoryItem {
  version: number;
  submittedAt: string;
  answerText: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  submissionType: string;
  teacherFeedback: string;
  correctionNotes: string;
  reviewStatus: string;
  reviewedAt: string;
  reviewedBy: string;
}

interface MySubmission {
  submissionId: string;
  submittedAt?: string;
  submissionStatus: 'Submitted' | 'Late Submitted' | 'Returned for Correction' | 'Resubmitted';
  reviewStatus: 'Pending Review' | 'Reviewed' | 'Returned for Correction' | 'Resubmitted';
  answerText: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  teacherFeedback: string;
  correctionNotes: string;
  reviewedAt?: string;
  reviewedBy?: string;
  history?: SubmissionHistoryItem[];
}

interface HomeworkItem {
  id: string;
  homeworkId: string;
  title: string;
  subject: string;
  classroomId: string;
  classroomName: string;
  classroomType: 'PUBLIC' | 'PRIVATE';
  teacherName: string;
  description: string;
  instructions: string;
  tasks: string;
  assignedDate: string;
  dueDate: string;
  submissionDeadline: string;
  submissionType: 'text' | 'file' | 'both';
  attachments: HomeworkAttachment[];
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  allowResubmission: boolean;
  mySubmission?: MySubmission | null;
  isSubmitted: boolean;
  canResubmit: boolean;
}

export const ReturningLearnerHomeworkPage: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [homeworkList, setHomeworkList] = useState<HomeworkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'assigned' | 'submit' | 'feedback' | 'history'>('assigned');
  const [historyFilter, setHistoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected item for submission/view
  const [selectedHomework, setSelectedHomework] = useState<HomeworkItem | null>(null);
  const [modalDetailsHwk, setModalDetailsHwk] = useState<HomeworkItem | null>(null);

  // Submission Form State
  const [answerText, setAnswerText] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [expandedHistoryHwkId, setExpandedHistoryHwkId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch homework from backend
  const fetchHomework = useCallback(async () => {
    setLoading(true);
    try {
      const res = await homeworkService.getStudentHomework();
      if (res.success && res.homework) {
        setHomeworkList(res.homework);
      }
    } catch (err: any) {
      console.error('Failed to load homework:', err);
      showToast(err.response?.data?.error || 'Failed to load homework.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHomework();
  }, [fetchHomework]);

  // Derived datasets
  const assignedList = useMemo(() => {
    return homeworkList;
  }, [homeworkList]);

  const feedbackList = useMemo(() => {
    return homeworkList.filter(
      (h) => h.mySubmission && (h.mySubmission.teacherFeedback || h.mySubmission.correctionNotes || h.mySubmission.reviewStatus === 'Returned for Correction' || h.mySubmission.reviewStatus === 'Reviewed')
    );
  }, [homeworkList]);

  // Stats
  const stats = useMemo(() => {
    const total = homeworkList.length;
    let pendingSub = 0;
    let submitted = 0;
    let returned = 0;
    let reviewed = 0;

    homeworkList.forEach((h) => {
      if (!h.mySubmission) {
        pendingSub++;
      } else {
        submitted++;
        if (h.mySubmission.reviewStatus === 'Returned for Correction') {
          returned++;
        } else if (h.mySubmission.reviewStatus === 'Reviewed') {
          reviewed++;
        }
      }
    });

    return { total, pendingSub, submitted, returned, reviewed };
  }, [homeworkList]);

  // Handle open submission console
  const openSubmissionConsole = (hwk: HomeworkItem) => {
    setSelectedHomework(hwk);
    setIsPreviewMode(false);
    setSelectedFile(null);

    // Pre-populate if returning for correction or previously answered
    if (hwk.mySubmission?.answerText) {
      setAnswerText(hwk.mySubmission.answerText);
    } else {
      // Check saved local draft
      const draft = localStorage.getItem(`draft_hwk_${hwk.id}`);
      setAnswerText(draft || '');
    }

    setActiveTab('submit');
  };

  // Save local draft
  const handleSaveDraft = () => {
    if (!selectedHomework) return;
    localStorage.setItem(`draft_hwk_${selectedHomework.id}`, answerText);
    showToast('Draft answer saved locally on your device.', 'success');
  };

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const maxMb = 50;
      if (file.size > maxMb * 1024 * 1024) {
        showToast(`File size exceeds ${maxMb}MB limit.`, 'error');
        return;
      }
      setSelectedFile(file);
    }
  };

  // Submit Homework
  const handleSubmitHomework = async () => {
    if (!selectedHomework) return;

    const subType = selectedHomework.submissionType || 'both';

    if (subType === 'text' && !answerText.trim()) {
      showToast('Please enter your written solution before submitting.', 'error');
      return;
    }

    if (subType === 'file' && !selectedFile && !selectedHomework.mySubmission?.fileName) {
      showToast('Please attach your homework document or file before submitting.', 'error');
      return;
    }

    if (subType === 'both' && !answerText.trim() && !selectedFile && !selectedHomework.mySubmission?.fileName) {
      showToast('Please enter your text solution or attach a file before submitting.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (answerText.trim()) {
        formData.append('answerText', answerText.trim());
      }
      if (selectedFile) {
        formData.append('file', selectedFile);
      } else if (selectedHomework.mySubmission?.fileName) {
        formData.append('fileName', selectedHomework.mySubmission.fileName);
        formData.append('fileUrl', selectedHomework.mySubmission.fileUrl);
      }

      const res = await homeworkService.submitHomework(selectedHomework.id, formData);
      if (res.success) {
        showToast(res.message || 'Homework submitted successfully!', 'success');
        // Clear local draft
        localStorage.removeItem(`draft_hwk_${selectedHomework.id}`);
        setSelectedFile(null);
        await fetchHomework();
        setActiveTab('assigned');
      }
    } catch (err: any) {
      console.error('Submission failed:', err);
      showToast(err.response?.data?.error || 'Failed to submit homework.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered History
  const filteredHistory = useMemo(() => {
    let list = [...homeworkList];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.subject.toLowerCase().includes(q) ||
          (h.teacherName && h.teacherName.toLowerCase().includes(q))
      );
    }

    if (historyFilter === 'SUBMITTED') {
      list = list.filter((h) => h.mySubmission);
    } else if (historyFilter === 'PENDING_REVIEW') {
      list = list.filter((h) => h.mySubmission && h.mySubmission.reviewStatus === 'Pending Review');
    } else if (historyFilter === 'REVIEWED') {
      list = list.filter((h) => h.mySubmission && h.mySubmission.reviewStatus === 'Reviewed');
    } else if (historyFilter === 'RETURNED') {
      list = list.filter((h) => h.mySubmission && h.mySubmission.reviewStatus === 'Returned for Correction');
    } else if (historyFilter === 'RESUBMITTED') {
      list = list.filter((h) => h.mySubmission && h.mySubmission.reviewStatus === 'Resubmitted');
    } else if (historyFilter === 'OVERDUE') {
      const now = new Date();
      list = list.filter((h) => !h.mySubmission && new Date(h.dueDate) < now);
    }

    return list;
  }, [homeworkList, historyFilter, searchQuery]);

  // Format date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'TBA';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  // Format submission type label
  const renderSubmissionType = (type?: string) => {
    if (type === 'text') return '📝 Text Submission';
    if (type === 'file') return '📎 File Upload';
    return '📝 Text & 📎 File Submission';
  };

  // Status badge renderer
  const renderStatusBadge = (hwk: HomeworkItem) => {
    const sub = hwk.mySubmission;
    if (!sub) {
      const isOverdue = new Date(hwk.dueDate) < new Date();
      if (isOverdue) {
        return <span className={`${styles.statusBadge} ${styles.statusOverdue}`}>✕ Overdue</span>;
      }
      return <span className={`${styles.statusBadge} ${styles.statusNew}`}>New</span>;
    }

    if (sub.reviewStatus === 'Returned for Correction') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusReturned}`}>
          ⚠️ Returned for Correction
        </span>
      );
    }

    if (sub.reviewStatus === 'Reviewed') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusReviewed}`}>
          ✓ Reviewed
        </span>
      );
    }

    if (sub.reviewStatus === 'Resubmitted') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusPendingReview}`}>
          🔄 Resubmitted
        </span>
      );
    }

    return (
      <span className={`${styles.statusBadge} ${styles.statusPendingReview}`}>
        ⏳ Pending Review
      </span>
    );
  };

  return (
    <div className={styles.container}>
      {/* Header Banner */}
      <div className={styles.headerBanner}>
        <div className={styles.headerTop}>
          <div>
            <div className={styles.headerBadge}>
              <span>🎓 Returning Learner Portal</span>
            </div>
            <h1 className={styles.headerTitle}>
              <span>📚 Homework Management</span>
            </h1>
            <p className={styles.headerSubtitle}>
              Review assigned coursework tasks, submit your solutions, inspect personalized instructor feedback, and resubmit requested corrections.
            </p>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.refreshButton}
              onClick={fetchHomework}
              title="Refresh homework assignments"
            >
              🔄 Refresh Homework
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#EDE9FE', color: '#7C18D4' }}>
            📚
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.total}</span>
            <span className={styles.statLabel}>Total Assigned</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#EFF6FF', color: '#1D4ED8' }}>
            ⏳
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.pendingSub}</span>
            <span className={styles.statLabel}>Pending Submission</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#ECFDF5', color: '#047857' }}>
            📤
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.submitted}</span>
            <span className={styles.statLabel}>Submitted</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#FFF7ED', color: '#C2410C' }}>
            ⚠️
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.returned}</span>
            <span className={styles.statLabel}>Need Correction</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#FAF5FF', color: '#7C18D4' }}>
            🏆
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.reviewed}</span>
            <span className={styles.statLabel}>Reviewed & Completed</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'assigned' ? styles.tabButtonActive : ''}`}
          onClick={() => setActiveTab('assigned')}
        >
          📋 My Assigned Homework
          <span className={styles.tabBadge}>{assignedList.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'submit' ? styles.tabButtonActive : ''}`}
          onClick={() => {
            if (!selectedHomework && assignedList.length > 0) {
              openSubmissionConsole(assignedList[0]);
            } else {
              setActiveTab('submit');
            }
          }}
        >
          ✍️ View and Submit Homework
          {stats.returned > 0 && <span className={styles.tabBadge}>⚠️ {stats.returned} Correction</span>}
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'feedback' ? styles.tabButtonActive : ''}`}
          onClick={() => setActiveTab('feedback')}
        >
          💬 My Feedback & Corrections
          <span className={styles.tabBadge}>{feedbackList.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'history' ? styles.tabButtonActive : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📜 My Homework History
          <span className={styles.tabBadge}>{homeworkList.length}</span>
        </button>
      </div>

      {/* SECTION A: MY ASSIGNED HOMEWORK */}
      {activeTab === 'assigned' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                📋 Teacher-Assigned Coursework Tasks
              </h2>
              <p className={styles.sectionSubtitle}>
                Official assignments assigned by your faculty instructors. Review requirements and submit before deadlines.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
              Loading assigned homework...
            </div>
          ) : assignedList.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📚</div>
              <h3 className={styles.emptyTitle}>No Homework Assigned Yet</h3>
              <p className={styles.emptySubtitle}>
                Your teacher-assigned homework will appear here when available.
              </p>
            </div>
          ) : (
            <div className={styles.cardsGrid}>
              {assignedList.map((hwk) => {
                const sub = hwk.mySubmission;
                const isReturned = sub?.reviewStatus === 'Returned for Correction';

                return (
                  <div
                    key={hwk.id}
                    className={`${styles.hwkCard} ${isReturned ? styles.hwkCardReturned : ''}`}
                  >
                    <div>
                      <div className={styles.cardTop}>
                        <span className={styles.subjectBadge}>📚 {hwk.subject}</span>
                        {renderStatusBadge(hwk)}
                      </div>

                      <h3 className={styles.cardTitle}>{hwk.title}</h3>

                      <div className={styles.teacherInfo}>
                        <div className={styles.teacherAvatar}>
                          {(hwk.teacherName || 'T').charAt(0)}
                        </div>
                        <span>Assigned by: <strong>{hwk.teacherName || 'Faculty Instructor'}</strong></span>
                      </div>

                      <p className={styles.descriptionBox}>{hwk.description}</p>

                      <div className={styles.metaGrid}>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>Assigned Date</span>
                          <span className={styles.metaValue}>{formatDate(hwk.assignedDate)}</span>
                        </div>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>Submission Deadline</span>
                          <span className={styles.metaValue}>{formatDate(hwk.dueDate)}</span>
                        </div>
                        <div className={styles.metaItem} style={{ gridColumn: 'span 2' }}>
                          <span className={styles.metaLabel}>Submission Type</span>
                          <span className={styles.submissionTypeTag}>
                            {renderSubmissionType(hwk.submissionType)}
                          </span>
                        </div>
                      </div>

                      {/* Returned for correction highlight */}
                      {isReturned && (
                        <div className={styles.correctionAlertBox} style={{ margin: '0 0 16px 0', padding: '12px 14px' }}>
                          <div className={styles.correctionAlertTitle}>
                            <span>⚠️ Corrections Requested</span>
                          </div>
                          <p className={styles.correctionAlertText}>
                            {sub?.correctionNotes || sub?.teacherFeedback}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setModalDetailsHwk(hwk)}
                      >
                        🔍 View Homework
                      </button>

                      {isReturned ? (
                        <button
                          type="button"
                          className={styles.resubmitButton}
                          onClick={() => openSubmissionConsole(hwk)}
                        >
                          🔄 Resubmit Homework
                        </button>
                      ) : !sub ? (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          onClick={() => openSubmissionConsole(hwk)}
                        >
                          ✍️ Submit Homework
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' }}
                          onClick={() => openSubmissionConsole(hwk)}
                        >
                          ✓ View Submission
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION B: VIEW AND SUBMIT HOMEWORK */}
      {activeTab === 'submit' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                ✍️ View & Submit Coursework
              </h2>
              <p className={styles.sectionSubtitle}>
                Complete and submit assigned tasks. Save your draft locally or review prior to final submission.
              </p>
            </div>
          </div>

          {!selectedHomework ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📝</div>
              <h3 className={styles.emptyTitle}>Select a Homework Item</h3>
              <p className={styles.emptySubtitle}>
                Please choose a homework assignment from the Assigned Homework tab to view specifications and submit solutions.
              </p>
            </div>
          ) : (
            <div className={styles.submissionConsole}>
              {/* Header */}
              <div className={styles.consoleHeader}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span className={styles.subjectBadge}>📚 {selectedHomework.subject}</span>
                    {renderStatusBadge(selectedHomework)}
                  </div>
                  <h2 style={{ margin: '0 0 6px 0', fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' }}>
                    {selectedHomework.title}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748B' }}>
                    Instructor: <strong>{selectedHomework.teacherName}</strong> • Assigned: {formatDate(selectedHomework.assignedDate)} • Deadline: <strong style={{ color: '#DC2626' }}>{formatDate(selectedHomework.dueDate)}</strong>
                  </p>
                </div>

                <div>
                  <span className={styles.submissionTypeTag} style={{ fontSize: '0.84rem', padding: '6px 12px' }}>
                    {renderSubmissionType(selectedHomework.submissionType)}
                  </span>
                </div>
              </div>

              {/* Returned for Correction Warning */}
              {selectedHomework.mySubmission?.reviewStatus === 'Returned for Correction' && (
                <div className={styles.correctionAlertBox}>
                  <div className={styles.correctionAlertTitle}>
                    <span>⚠️ Instructor Correction Instructions</span>
                  </div>
                  <p className={styles.correctionAlertText}>
                    "{selectedHomework.mySubmission.correctionNotes || selectedHomework.mySubmission.teacherFeedback}"
                  </p>
                  <span style={{ fontSize: '0.78rem', color: '#9A3412', marginTop: '6px', display: 'block' }}>
                    Please amend your answers below and click "Resubmit Homework" to submit your updated work.
                  </span>
                </div>
              )}

              {/* Tasks and Questions Box */}
              {selectedHomework.tasks && (
                <div className={styles.tasksBox}>
                  <div className={styles.tasksTitle}>
                    <span>📋 Assigned Tasks & Questions</span>
                  </div>
                  <p className={styles.tasksContent}>{selectedHomework.tasks}</p>
                </div>
              )}

              {/* Instructions */}
              {selectedHomework.instructions && (
                <div style={{ background: '#F8FAFC', padding: '14px 18px', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '24px', fontSize: '0.86rem', color: '#475569' }}>
                  <strong>📌 Instructor Instructions:</strong> {selectedHomework.instructions}
                </div>
              )}

              {/* Attachments / Reference Materials */}
              {selectedHomework.attachments && selectedHomework.attachments.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '0.88rem', fontWeight: 700, color: '#334155' }}>
                    📎 Reference Materials & Attachments
                  </h4>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {selectedHomework.attachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: '#EDE9FE',
                          color: '#6D14C4',
                          textDecoration: 'none',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          border: '1px solid #DDD6FE',
                        }}
                      >
                        📄 {att.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview Mode View */}
              {isPreviewMode ? (
                <div style={{ background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
                  <h4 style={{ margin: '0 0 14px 0', fontSize: '1rem', fontWeight: 800, color: '#1E1B4B' }}>
                    🔍 Review Your Submission Before Finalizing
                  </h4>

                  <div style={{ marginBottom: '16px' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                      Written Solution:
                    </span>
                    <div style={{ marginTop: '4px', padding: '12px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
                      {answerText || <span style={{ color: '#94A3B8' }}>No text answer provided.</span>}
                    </div>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                      Attached File:
                    </span>
                    <div style={{ marginTop: '4px', fontSize: '0.9rem', color: '#1E293B' }}>
                      {selectedFile ? (
                        <span>📎 {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                      ) : selectedHomework.mySubmission?.fileName ? (
                        <span>📎 {selectedHomework.mySubmission.fileName} (Previously uploaded)</span>
                      ) : (
                        <span style={{ color: '#94A3B8' }}>No file attached.</span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Submission Inputs */
                <div>
                  {/* Text Solution Area */}
                  {(selectedHomework.submissionType === 'text' || selectedHomework.submissionType === 'both') && (
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>
                        ✍️ Your Written Solution / Response:
                      </label>
                      <textarea
                        className={styles.formTextarea}
                        placeholder="Type or paste your solution, derivations, or analytical answers here..."
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#64748B', marginTop: '4px' }}>
                        <span>Words: {answerText.trim() ? answerText.trim().split(/\s+/).length : 0}</span>
                        <span>Auto-formatting supported</span>
                      </div>
                    </div>
                  )}

                  {/* File Upload Area */}
                  {(selectedHomework.submissionType === 'file' || selectedHomework.submissionType === 'both') && (
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>
                        📎 Upload Homework Document or File:
                      </label>

                      <div
                        className={styles.uploadDropzone}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                          style={{ display: 'none' }}
                          onChange={handleFileChange}
                        />
                        <div className={styles.uploadIcon}>☁️</div>
                        <div className={styles.uploadText}>
                          {selectedFile ? 'Click to select a different file' : 'Click or drag a file to upload'}
                        </div>
                        <div className={styles.uploadHint}>
                          Supported formats: PDF, DOCX, PPTX, JPG, PNG (Max size: 50MB)
                        </div>
                      </div>

                      {/* File Preview */}
                      {selectedFile && (
                        <div className={styles.filePreviewCard}>
                          <div className={styles.filePreviewInfo}>
                            <span className={styles.fileIcon}>📄</span>
                            <div>
                              <div className={styles.fileName}>{selectedFile.name}</div>
                              <div className={styles.fileSize}>
                                {(selectedFile.size / 1024).toFixed(1)} KB
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={styles.removeFileBtn}
                            onClick={() => setSelectedFile(null)}
                            title="Remove file"
                          >
                            ✕
                          </button>
                        </div>
                      )}

                      {!selectedFile && selectedHomework.mySubmission?.fileName && (
                        <div className={styles.filePreviewCard} style={{ background: '#FAF5FF', borderColor: '#E9D5FF' }}>
                          <div className={styles.filePreviewInfo}>
                            <span className={styles.fileIcon}>📄</span>
                            <div>
                              <div className={styles.fileName}>
                                {selectedHomework.mySubmission.fileName}
                              </div>
                              <div className={styles.fileSize}>Current submission file on record</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Actions Toolbar */}
              <div className={styles.consoleActions}>
                {!isPreviewMode ? (
                  <>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={handleSaveDraft}
                    >
                      💾 Save Draft
                    </button>

                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => setIsPreviewMode(true)}
                    >
                      🔍 Review Submission
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => setIsPreviewMode(false)}
                  >
                    ✏️ Edit Response
                  </button>
                )}

                <button
                  type="button"
                  className={selectedHomework.mySubmission?.reviewStatus === 'Returned for Correction' ? styles.resubmitButton : styles.primaryButton}
                  onClick={handleSubmitHomework}
                  disabled={submitting}
                >
                  {submitting ? (
                    '⏳ Submitting...'
                  ) : selectedHomework.mySubmission?.reviewStatus === 'Returned for Correction' ? (
                    '🔄 Submit Revised Homework'
                  ) : (
                    '🚀 Submit Homework Solution'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION C: MY FEEDBACK AND CORRECTIONS */}
      {activeTab === 'feedback' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                💬 Instructor Feedback & Correction Reviews
              </h2>
              <p className={styles.sectionSubtitle}>
                Direct constructive written feedback provided by your teachers. Resubmit coursework when corrections are requested.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
              Loading teacher feedback...
            </div>
          ) : feedbackList.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>💬</div>
              <h3 className={styles.emptyTitle}>No Feedback Yet</h3>
              <p className={styles.emptySubtitle}>
                Your teacher's feedback will appear here after your homework has been reviewed.
              </p>
            </div>
          ) : (
            <div>
              {feedbackList.map((hwk) => {
                const sub = hwk.mySubmission;
                const isCorrection = sub?.reviewStatus === 'Returned for Correction';

                return (
                  <div key={hwk.id} className={styles.feedbackCard}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                          <span className={styles.subjectBadge}>📚 {hwk.subject}</span>
                          {renderStatusBadge(hwk)}
                        </div>
                        <h3 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                          {hwk.title}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748B' }}>
                          Evaluated by <strong>{sub?.reviewedBy || hwk.teacherName}</strong> • Reviewed on {formatDate(sub?.reviewedAt)}
                        </p>
                      </div>

                      {isCorrection && (
                        <button
                          type="button"
                          className={styles.resubmitButton}
                          style={{ padding: '8px 16px', fontSize: '0.84rem' }}
                          onClick={() => openSubmissionConsole(hwk)}
                        >
                          ✏️ Edit & Resubmit Homework
                        </button>
                      )}
                    </div>

                    {/* Teacher Feedback Quote Block */}
                    {isCorrection ? (
                      <div className={`${styles.feedbackQuoteBox} ${styles.feedbackQuoteBoxCorrection}`}>
                        <div className={`${styles.feedbackQuoteHeader} ${styles.feedbackQuoteHeaderCorrection}`}>
                          <span>⚠️ Correction Instructions from Teacher</span>
                        </div>
                        <blockquote className={styles.feedbackQuoteText}>
                          "{sub?.correctionNotes || sub?.teacherFeedback}"
                        </blockquote>
                      </div>
                    ) : (
                      <div className={styles.feedbackQuoteBox}>
                        <div className={styles.feedbackQuoteHeader}>
                          <span>💬 Official Teacher Feedback</span>
                        </div>
                        <blockquote className={styles.feedbackQuoteText}>
                          "{sub?.teacherFeedback}"
                        </blockquote>
                      </div>
                    )}

                    {/* Summary of what was submitted */}
                    <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '0.84rem' }}>
                      <strong style={{ color: '#334155' }}>Your Submission: </strong>
                      <span style={{ color: '#475569' }}>
                        {sub?.answerText ? `"${sub.answerText.slice(0, 140)}..."` : 'Attached file only'}
                      </span>
                      {sub?.fileName && (
                        <span style={{ marginLeft: '10px', color: '#7C18D4', fontWeight: 600 }}>
                          [📎 {sub.fileName}]
                        </span>
                      )}
                    </div>

                    {/* Prior Submission History */}
                    {sub?.history && sub.history.length > 0 && (
                      <div className={styles.historyAccordion}>
                        <button
                          type="button"
                          className={styles.historyToggleBtn}
                          onClick={() =>
                            setExpandedHistoryHwkId(
                              expandedHistoryHwkId === hwk.id ? null : hwk.id
                            )
                          }
                        >
                          📜 {expandedHistoryHwkId === hwk.id ? 'Hide Prior Versions' : `View Previous Submissions (${sub.history.length})`}
                        </button>

                        {expandedHistoryHwkId === hwk.id && (
                          <div className={styles.historyList}>
                            {sub.history.map((hItem, idx) => (
                              <div key={idx} className={styles.historyItem}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontWeight: 700, color: '#1E293B' }}>
                                  <span>Version {hItem.version}</span>
                                  <span style={{ color: '#64748B', fontWeight: 500 }}>{formatDate(hItem.submittedAt)}</span>
                                </div>
                                <div style={{ color: '#475569', marginBottom: '6px' }}>
                                  {hItem.answerText ? `"${hItem.answerText}"` : 'File submission'}
                                  {hItem.fileName && ` • [📎 ${hItem.fileName}]`}
                                </div>
                                {hItem.teacherFeedback && (
                                  <div style={{ fontSize: '0.8rem', color: '#6D14C4', fontStyle: 'italic' }}>
                                    Teacher Note: "{hItem.teacherFeedback}"
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION D: MY HOMEWORK HISTORY */}
      {activeTab === 'history' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                📜 Comprehensive Homework History & Records
              </h2>
              <p className={styles.sectionSubtitle}>
                Complete chronological log of all assigned, submitted, reviewed, and completed coursework.
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className={styles.historyFilters}>
            {[
              { id: 'ALL', label: 'All Homework' },
              { id: 'SUBMITTED', label: 'Submitted' },
              { id: 'PENDING_REVIEW', label: 'Pending Review' },
              { id: 'REVIEWED', label: 'Reviewed' },
              { id: 'RETURNED', label: 'Returned for Correction' },
              { id: 'RESUBMITTED', label: 'Resubmitted' },
              { id: 'OVERDUE', label: 'Overdue' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`${styles.filterPill} ${historyFilter === f.id ? styles.filterPillActive : ''}`}
                onClick={() => setHistoryFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ marginBottom: '18px' }}>
            <input
              type="text"
              placeholder="Search homework by title, subject, or teacher name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                maxWidth: '480px',
                padding: '10px 16px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                fontSize: '0.88rem',
                outline: 'none',
              }}
            />
          </div>

          {filteredHistory.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🔍</div>
              <h3 className={styles.emptyTitle}>No Homework Records Found</h3>
              <p className={styles.emptySubtitle}>
                No homework items match your selected filter criteria.
              </p>
            </div>
          ) : (
            <div className={styles.historyTableCard}>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Homework Title & Subject</th>
                      <th>Instructor</th>
                      <th>Assigned / Deadline</th>
                      <th>Submission Type</th>
                      <th>Status</th>
                      <th>Feedback</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((hwk) => {
                      const sub = hwk.mySubmission;
                      const isReturned = sub?.reviewStatus === 'Returned for Correction';

                      return (
                        <tr key={hwk.id}>
                          <td>
                            <strong style={{ color: '#0F172A', display: 'block' }}>{hwk.title}</strong>
                            <span style={{ fontSize: '0.78rem', color: '#7C18D4' }}>📚 {hwk.subject}</span>
                          </td>
                          <td>
                            <strong>{hwk.teacherName || 'Faculty Instructor'}</strong>
                          </td>
                          <td>
                            <span style={{ fontSize: '0.82rem' }}>
                              Due: <strong>{formatDate(hwk.dueDate)}</strong>
                            </span>
                          </td>
                          <td>
                            <span className={styles.submissionTypeTag}>
                              {renderSubmissionType(hwk.submissionType)}
                            </span>
                          </td>
                          <td>
                            {renderStatusBadge(hwk)}
                          </td>
                          <td>
                            {sub?.teacherFeedback || sub?.correctionNotes ? (
                              <span
                                style={{
                                  fontSize: '0.82rem',
                                  color: isReturned ? '#C2410C' : '#047857',
                                  fontStyle: 'italic',
                                  maxWidth: '220px',
                                  display: 'inline-block',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                                title={sub.correctionNotes || sub.teacherFeedback}
                              >
                                "{sub.correctionNotes || sub.teacherFeedback}"
                              </span>
                            ) : (
                              <span style={{ color: '#94A3B8' }}>—</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                type="button"
                                className={styles.secondaryButton}
                                style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                                onClick={() => setModalDetailsHwk(hwk)}
                              >
                                View
                              </button>

                              {isReturned ? (
                                <button
                                  type="button"
                                  className={styles.resubmitButton}
                                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                  onClick={() => openSubmissionConsole(hwk)}
                                >
                                  Resubmit
                                </button>
                              ) : !sub ? (
                                <button
                                  type="button"
                                  className={styles.primaryButton}
                                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                  onClick={() => openSubmissionConsole(hwk)}
                                >
                                  Submit
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* HOMEWORK DETAILS MODAL */}
      {modalDetailsHwk && (
        <div className={styles.modalOverlay} onClick={() => setModalDetailsHwk(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#7C18D4', textTransform: 'uppercase' }}>
                  Official Coursework Specifications
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#1E1B4B' }}>
                  {modalDetailsHwk.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalDetailsHwk(null)}
                style={{ background: 'transparent', border: 'none', fontSize: '1.6rem', color: '#64748B', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <div className={styles.modalContent}>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                <span className={styles.subjectBadge}>📚 {modalDetailsHwk.subject}</span>
                {renderStatusBadge(modalDetailsHwk)}
              </div>

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Instructor</span>
                  <span className={styles.metaValue}>{modalDetailsHwk.teacherName}</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Due Date</span>
                  <span className={styles.metaValue}>{formatDate(modalDetailsHwk.dueDate)}</span>
                </div>
                <div className={styles.metaItem} style={{ gridColumn: 'span 2' }}>
                  <span className={styles.metaLabel}>Submission Type</span>
                  <span className={styles.submissionTypeTag}>{renderSubmissionType(modalDetailsHwk.submissionType)}</span>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <strong style={{ fontSize: '0.88rem', color: '#1E293B', display: 'block', marginBottom: '4px' }}>
                  Description:
                </strong>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
                  {modalDetailsHwk.description}
                </p>
              </div>

              {modalDetailsHwk.tasks && (
                <div className={styles.tasksBox}>
                  <div className={styles.tasksTitle}>
                    <span>📋 Assigned Tasks & Questions</span>
                  </div>
                  <p className={styles.tasksContent}>{modalDetailsHwk.tasks}</p>
                </div>
              )}

              {modalDetailsHwk.instructions && (
                <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '8px', border: '1px solid #E2E8F0', marginBottom: '16px', fontSize: '0.84rem' }}>
                  <strong>📌 Instructions:</strong> {modalDetailsHwk.instructions}
                </div>
              )}

              {modalDetailsHwk.mySubmission?.teacherFeedback && (
                <div className={styles.feedbackQuoteBox} style={{ margin: '16px 0 0 0' }}>
                  <div className={styles.feedbackQuoteHeader}>
                    <span>💬 Instructor Feedback</span>
                  </div>
                  <p className={styles.feedbackQuoteText}>
                    "{modalDetailsHwk.mySubmission.teacherFeedback}"
                  </p>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setModalDetailsHwk(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => {
                    const hwk = modalDetailsHwk;
                    setModalDetailsHwk(null);
                    openSubmissionConsole(hwk);
                  }}
                >
                  ✍️ Proceed to Submission
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === 'success' ? styles.toastSuccess : styles.toastError
          }`}
        >
          <span>{toast.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};

export default ReturningLearnerHomeworkPage;
