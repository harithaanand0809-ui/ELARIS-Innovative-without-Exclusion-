import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { TestTakingModal } from '../../components/assessments/TestTakingModal';
import { TestResultModal } from '../../components/assessments/TestResultModal';
import { TestDetailsModal } from '../../components/assessments/TestDetailsModal';
import styles from './ReturningLearnerTestManagementPage.module.css';

interface TestItem {
  id: string;
  title: string;
  subject: string;
  teacherId?: string;
  teacherName?: string;
  classroomId?: string;
  classroomName?: string;
  totalQuestions?: number;
  totalMarks: number;
  durationMinutes: number;
  startDate?: string;
  startTime?: string;
  startDateTime?: string | Date;
  endDate?: string;
  endTime?: string;
  endDateTime?: string | Date;
  deadline?: string;
  instructions?: string;
  description?: string;
  status: 'DRAFT' | 'UPCOMING' | 'ACTIVE' | 'CLOSED' | 'CANCELLED';
  studentStatus: 'AVAILABLE' | 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED' | 'CANCELLED';
  remainingSeconds?: number;
  startCountdownSeconds?: number;
  submission?: {
    id: string;
    status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'PENDING_EVALUATION';
    score: number;
    totalMarks: number;
    percentage: number;
    submittedAt?: string | Date;
    startedAt?: string | Date;
    attemptNumber?: number;
    teacherFeedback?: string;
    evaluatedBy?: string;
    evaluatedAt?: string | Date;
  } | null;
}

export const ReturningLearnerTestManagementPage: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [tests, setTests] = useState<TestItem[]>([]);
  const [stats, setStats] = useState({
    totalAssigned: 0,
    upcomingCount: 0,
    availableCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    missedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'assigned' | 'write' | 'results' | 'history'>('assigned');
  const [historyFilter, setHistoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [activeTakingTestId, setActiveTakingTestId] = useState<string | null>(null);
  const [selectedResultTestId, setSelectedResultTestId] = useState<string | null>(null);
  const [selectedDetailTest, setSelectedDetailTest] = useState<TestItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch assessments from backend
  const fetchAssessments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentService.getAssessments();
      setTests(data.assessments || []);
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err: any) {
      console.error('Failed to load assessments:', err);
      showToast(err.response?.data?.error || 'Failed to load assessments.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssessments();
  }, [fetchAssessments]);

  // Derived datasets
  const assignedTests = useMemo(() => {
    return tests.filter(
      (t) => t.studentStatus === 'AVAILABLE' || t.studentStatus === 'UPCOMING' || t.studentStatus === 'IN_PROGRESS'
    );
  }, [tests]);

  const activeTest = useMemo(() => {
    return tests.find((t) => t.studentStatus === 'AVAILABLE' || t.studentStatus === 'IN_PROGRESS');
  }, [tests]);

  const gradedResults = useMemo(() => {
    return tests.filter(
      (t) => t.submission && (t.submission.status === 'GRADED' || t.submission.status === 'PENDING_EVALUATION')
    );
  }, [tests]);

  const averageScore = useMemo(() => {
    const graded = tests.filter((t) => t.submission && t.submission.status === 'GRADED');
    if (graded.length === 0) return 0;
    const sum = graded.reduce((acc, t) => acc + (t.submission?.percentage || 0), 0);
    return Math.round(sum / graded.length);
  }, [tests]);

  const filteredHistory = useMemo(() => {
    let list = [...tests];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          (t.teacherName && t.teacherName.toLowerCase().includes(q))
      );
    }

    if (historyFilter === 'AVAILABLE') {
      list = list.filter((t) => t.studentStatus === 'AVAILABLE');
    } else if (historyFilter === 'UPCOMING') {
      list = list.filter((t) => t.studentStatus === 'UPCOMING');
    } else if (historyFilter === 'SUBMITTED') {
      list = list.filter((t) => t.submission && t.submission.status !== 'IN_PROGRESS');
    } else if (historyFilter === 'PENDING_EVALUATION') {
      list = list.filter((t) => t.submission && t.submission.status === 'PENDING_EVALUATION');
    } else if (historyFilter === 'GRADED') {
      list = list.filter((t) => t.submission && t.submission.status === 'GRADED');
    } else if (historyFilter === 'MISSED') {
      list = list.filter((t) => t.studentStatus === 'MISSED');
    }

    return list;
  }, [tests, historyFilter, searchQuery]);

  // Format datetime
  const formatDateTime = (dateStr?: string, timeStr?: string) => {
    if (!dateStr) return 'TBA';
    try {
      const d = new Date(dateStr);
      const formattedDate = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      return timeStr ? `${formattedDate} • ${timeStr}` : formattedDate;
    } catch {
      return dateStr;
    }
  };

  // Status badge renderer
  const renderStatusBadge = (studentStatus: string, submissionStatus?: string) => {
    if (submissionStatus === 'GRADED') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusCompleted}`}>
          ✓ Results Published
        </span>
      );
    }
    if (submissionStatus === 'PENDING_EVALUATION') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusUpcoming}`}>
          ⏳ Evaluation Pending
        </span>
      );
    }
    if (studentStatus === 'AVAILABLE') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusAvailable}`}>
          <span className={styles.dotPulse}></span>
          Available to Start
        </span>
      );
    }
    if (studentStatus === 'UPCOMING') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusUpcoming}`}>
          📅 Upcoming
        </span>
      );
    }
    if (studentStatus === 'IN_PROGRESS') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusInProgress}`}>
          ⏱ In Progress
        </span>
      );
    }
    if (studentStatus === 'COMPLETED') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusCompleted}`}>
          ✓ Submitted
        </span>
      );
    }
    if (studentStatus === 'MISSED') {
      return (
        <span className={`${styles.statusBadge} ${styles.statusMissed}`}>
          ✕ Missed Window
        </span>
      );
    }
    return (
      <span className={`${styles.statusBadge} ${styles.statusUpcoming}`}>
        {studentStatus}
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
              <span>📝 Test Management</span>
            </h1>
            <p className={styles.headerSubtitle}>
              View assigned tests from your teachers, complete timed evaluations, and inspect published academic results with personalized instructor feedback.
            </p>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.refreshButton}
              onClick={fetchAssessments}
              title="Refresh assessment records"
            >
              🔄 Refresh Tests
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#EDE9FE', color: '#7C18D4' }}>
            📋
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.totalAssigned || tests.length}</span>
            <span className={styles.statLabel}>Total Assigned</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#ECFDF5', color: '#059669' }}>
            ⚡
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.availableCount}</span>
            <span className={styles.statLabel}>Available Now</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#EFF6FF', color: '#2563EB' }}>
            📅
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{stats.upcomingCount}</span>
            <span className={styles.statLabel}>Upcoming Tests</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#FAF5FF', color: '#7C18D4' }}>
            🏆
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{gradedResults.length}</span>
            <span className={styles.statLabel}>Results Published</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrapper} style={{ background: '#FFF7ED', color: '#EA580C' }}>
            🎯
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statValue}>{averageScore}%</span>
            <span className={styles.statLabel}>Average Score</span>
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
          📋 My Assigned Tests
          <span className={styles.tabBadge}>{assignedTests.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'write' ? styles.tabButtonActive : ''}`}
          onClick={() => setActiveTab('write')}
        >
          ✍️ Write My Test
          {stats.availableCount > 0 && <span className={styles.tabBadge}>⚡ Active</span>}
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'results' ? styles.tabButtonActive : ''}`}
          onClick={() => setActiveTab('results')}
        >
          📊 My Test Results
          <span className={styles.tabBadge}>{gradedResults.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'history' ? styles.tabButtonActive : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📜 My Test History
          <span className={styles.tabBadge}>{tests.length}</span>
        </button>
      </div>

      {/* TAB 1: MY ASSIGNED TESTS */}
      {activeTab === 'assigned' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                📋 Teacher-Assigned Assessments
              </h2>
              <p className={styles.sectionSubtitle}>
                Official assessments assigned to your enrolled cohort. Start available evaluations before the deadline expires.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
              Loading assigned assessments...
            </div>
          ) : assignedTests.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📝</div>
              <h3 className={styles.emptyTitle}>No Tests Assigned Yet</h3>
              <p className={styles.emptySubtitle}>
                Your teacher-assigned tests will appear here when they become available.
              </p>
            </div>
          ) : (
            <div className={styles.cardsGrid}>
              {assignedTests.map((test) => {
                const isAvailable = test.studentStatus === 'AVAILABLE';
                const isUpcoming = test.studentStatus === 'UPCOMING';
                const isInProgress = test.studentStatus === 'IN_PROGRESS';

                return (
                  <div key={test.id} className={styles.testCard}>
                    <div>
                      <div className={styles.cardTop}>
                        <span className={styles.subjectBadge}>
                          📚 {test.subject}
                        </span>
                        {renderStatusBadge(test.studentStatus, test.submission?.status)}
                      </div>

                      <h3 className={styles.cardTitle}>{test.title}</h3>

                      <div className={styles.teacherInfo}>
                        <div className={styles.teacherAvatar}>
                          {(test.teacherName || 'T').charAt(0)}
                        </div>
                        <span>Assigned by: <strong>{test.teacherName || 'Faculty Instructor'}</strong></span>
                      </div>

                      <div className={styles.metaGrid}>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>Total Marks</span>
                          <span className={styles.metaValue}>{test.totalMarks} Marks</span>
                        </div>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>Duration</span>
                          <span className={styles.metaValue}>{test.durationMinutes} Minutes</span>
                        </div>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>Scheduled Date</span>
                          <span className={styles.metaValue}>{formatDateTime(test.startDate, test.startTime)}</span>
                        </div>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>Availability Window</span>
                          <span className={styles.metaValue}>
                            {test.endDate ? `Until ${formatDateTime(test.endDate, test.endTime)}` : 'Open'}
                          </span>
                        </div>
                      </div>

                      {test.instructions && (
                        <div className={styles.instructionsBox}>
                          <strong>📌 Instructions:</strong> {test.instructions}
                        </div>
                      )}
                    </div>

                    <div className={styles.cardActions}>
                      {isAvailable && (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          onClick={() => setActiveTakingTestId(test.id)}
                        >
                          ✍️ Start Test Now
                        </button>
                      )}

                      {isInProgress && (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          style={{ background: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)' }}
                          onClick={() => setActiveTakingTestId(test.id)}
                        >
                          ⏱ Resume Test
                        </button>
                      )}

                      {isUpcoming && (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          disabled
                          title={`Scheduled for ${test.startDate || 'upcoming date'}`}
                        >
                          🔒 Starts {test.startDate ? formatDateTime(test.startDate, test.startTime) : 'Soon'}
                        </button>
                      )}

                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setSelectedDetailTest(test)}
                      >
                        🔍 Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WRITE MY TEST */}
      {activeTab === 'write' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                ✍️ Write My Test
              </h2>
              <p className={styles.sectionSubtitle}>
                Dedicated interactive examination console. Ensure an uninterrupted session with stable connectivity before beginning.
              </p>
            </div>
          </div>

          {activeTest ? (
            <div className={styles.heroSpotlight}>
              <div className={styles.heroHeader}>
                <div>
                  <div className={styles.heroTag}>
                    ⚡ Ready for Evaluation
                  </div>
                  <h3 className={styles.heroTitle}>{activeTest.title}</h3>
                  <p className={styles.heroSubtitle}>
                    📚 <strong>{activeTest.subject}</strong> • Assigned by <strong>{activeTest.teacherName || 'Faculty'}</strong> • {activeTest.totalMarks} Marks • {activeTest.durationMinutes} Minutes
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    style={{ padding: '14px 28px', fontSize: '1rem' }}
                    onClick={() => setActiveTakingTestId(activeTest.id)}
                  >
                    🚀 {activeTest.studentStatus === 'IN_PROGRESS' ? 'Resume Test Console' : 'Launch Test Console'}
                  </button>
                </div>
              </div>

              {activeTest.instructions && (
                <div className={styles.instructionsBox} style={{ fontSize: '0.9rem', padding: '14px 18px', marginBottom: '20px' }}>
                  <strong>📌 Teacher Examination Instructions:</strong>
                  <p style={{ margin: '6px 0 0 0' }}>{activeTest.instructions}</p>
                </div>
              )}

              <div className={styles.guidelinesList}>
                <div className={styles.guidelineItem}>
                  <div className={styles.guidelineIcon}>⏱</div>
                  <div className={styles.guidelineText}>
                    <div className={styles.guidelineTitle}>Continuous Countdown</div>
                    Timer runs continuously once started. Complete and submit all responses before time expires.
                  </div>
                </div>

                <div className={styles.guidelineItem}>
                  <div className={styles.guidelineIcon}>💾</div>
                  <div className={styles.guidelineText}>
                    <div className={styles.guidelineTitle}>Auto-Saving Progress</div>
                    Answers are automatically synchronized with the ELARIS backend every 20 seconds.
                  </div>
                </div>

                <div className={styles.guidelineItem}>
                  <div className={styles.guidelineIcon}>🏷</div>
                  <div className={styles.guidelineText}>
                    <div className={styles.guidelineTitle}>Mark for Review</div>
                    Flag challenging questions to revisit before final confirmation and submission.
                  </div>
                </div>

                <div className={styles.guidelineItem}>
                  <div className={styles.guidelineIcon}>🔒</div>
                  <div className={styles.guidelineText}>
                    <div className={styles.guidelineTitle}>Integrity Standard</div>
                    Single attempt only. Once submitted, answers cannot be edited.
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>⏳</div>
              <h3 className={styles.emptyTitle}>No Active Test in Session</h3>
              <p className={styles.emptySubtitle}>
                You do not have any test requiring immediate submission right now. Tests scheduled by your teachers will become available here at their scheduled start time.
              </p>
            </div>
          )}

          {/* Quick List of other assigned tests if any */}
          {assignedTests.length > 1 && (
            <div style={{ marginTop: '28px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '14px' }}>
                All Available & Upcoming Tests
              </h3>
              <div className={styles.cardsGrid}>
                {assignedTests.map((t) => (
                  <div key={t.id} className={styles.testCard} style={{ padding: '18px' }}>
                    <div className={styles.cardTop}>
                      <span className={styles.subjectBadge}>📚 {t.subject}</span>
                      {renderStatusBadge(t.studentStatus, t.submission?.status)}
                    </div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 700 }}>{t.title}</h4>
                    <p style={{ margin: '0 0 12px 0', fontSize: '0.82rem', color: '#64748B' }}>
                      Teacher: {t.teacherName} • {t.durationMinutes} Mins • {t.totalMarks} Marks
                    </p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {t.studentStatus === 'AVAILABLE' ? (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                          onClick={() => setActiveTakingTestId(t.id)}
                        >
                          Start Test
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.primaryButton}
                          disabled
                          style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                        >
                          Locked
                        </button>
                      )}
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                        onClick={() => setSelectedDetailTest(t)}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY TEST RESULTS */}
      {activeTab === 'results' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                📊 Published Academic Test Results
              </h2>
              <p className={styles.sectionSubtitle}>
                Official test marks evaluated and released by your teachers with question-by-question breakdowns.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
              Loading evaluated results...
            </div>
          ) : gradedResults.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🏆</div>
              <h3 className={styles.emptyTitle}>Your Results Will Appear Here</h3>
              <p className={styles.emptySubtitle}>
                Once your teacher evaluates and publishes your test results, you can view them here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {gradedResults.map((test) => {
                const sub = test.submission;
                const isGraded = sub?.status === 'GRADED';

                return (
                  <div key={test.id} className={styles.resultCard}>
                    <div className={styles.resultHeader}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <span className={styles.subjectBadge}>📚 {test.subject}</span>
                          {renderStatusBadge(test.studentStatus, sub?.status)}
                        </div>
                        <h3 style={{ margin: '0 0 6px 0', fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                          {test.title}
                        </h3>
                        <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
                          Evaluator: <strong>{sub?.evaluatedBy || test.teacherName || 'Instructor'}</strong> • Submitted on {formatDateTime(sub?.submittedAt ? String(sub.submittedAt).split('T')[0] : test.endDate)}
                        </div>
                      </div>

                      <div className={styles.resultScoreBadge}>
                        <div className={styles.resultScoreText}>
                          {sub?.score ?? '-'} / {sub?.totalMarks ?? test.totalMarks}
                        </div>
                        <div className={styles.resultScorePct}>
                          {sub?.percentage ?? 0}% Academic Performance
                        </div>
                      </div>
                    </div>

                    {/* Teacher Feedback Quote Block */}
                    {sub?.teacherFeedback && (
                      <div className={styles.feedbackBox}>
                        <div className={styles.feedbackHeader}>
                          <span>💬 Official Teacher Feedback</span>
                        </div>
                        <blockquote className={styles.feedbackQuote}>
                          "{sub.teacherFeedback}"
                        </blockquote>
                      </div>
                    )}

                    <div className={styles.evaluatedMeta}>
                      <span>
                        ⏱ Time Taken: <strong>{(sub as any)?.timeTakenMinutes || 'N/A'} mins</strong> • Total Questions: <strong>{test.totalQuestions || 4}</strong>
                      </span>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        style={{ padding: '8px 18px', fontSize: '0.84rem' }}
                        onClick={() => setSelectedResultTestId(test.id)}
                      >
                        📊 View Detailed Question Breakdown
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MY TEST HISTORY */}
      {activeTab === 'history' && (
        <div>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                📜 Comprehensive Test History & Records
              </h2>
              <p className={styles.sectionSubtitle}>
                Complete chronological log of all assigned, active, upcoming, and evaluated tests.
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className={styles.historyFilters}>
            {[
              { id: 'ALL', label: 'All Tests' },
              { id: 'AVAILABLE', label: 'Available to Start' },
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'SUBMITTED', label: 'Submitted' },
              { id: 'PENDING_EVALUATION', label: 'Evaluation Pending' },
              { id: 'GRADED', label: 'Results Published' },
              { id: 'MISSED', label: 'Missed' },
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
              placeholder="Search tests by title, subject, or teacher name..."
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
              <h3 className={styles.emptyTitle}>No Test Records Found</h3>
              <p className={styles.emptySubtitle}>
                No test records match your selected filter criteria.
              </p>
            </div>
          ) : (
            <div className={styles.historyTableCard}>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Test Title & Subject</th>
                      <th>Assigned Teacher</th>
                      <th>Date / Window</th>
                      <th>Marks & Duration</th>
                      <th>Status</th>
                      <th>Result</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((test) => {
                      const sub = test.submission;
                      const isAvailable = test.studentStatus === 'AVAILABLE';
                      const isGraded = sub?.status === 'GRADED';

                      return (
                        <tr key={test.id}>
                          <td>
                            <strong style={{ color: '#0F172A', display: 'block' }}>{test.title}</strong>
                            <span style={{ fontSize: '0.78rem', color: '#7C18D4' }}>📚 {test.subject}</span>
                          </td>
                          <td>
                            <strong>{test.teacherName || 'Faculty Instructor'}</strong>
                          </td>
                          <td>
                            <span style={{ fontSize: '0.82rem' }}>
                              {test.startDate ? formatDateTime(test.startDate, test.startTime) : 'Flexible Window'}
                            </span>
                          </td>
                          <td>
                            <span>{test.totalMarks} Marks • {test.durationMinutes} Mins</span>
                          </td>
                          <td>
                            {renderStatusBadge(test.studentStatus, sub?.status)}
                          </td>
                          <td>
                            {isGraded ? (
                              <strong style={{ color: '#059669', fontSize: '0.92rem' }}>
                                {sub?.score} / {sub?.totalMarks} ({sub?.percentage}%)
                              </strong>
                            ) : sub?.status === 'PENDING_EVALUATION' ? (
                              <span style={{ color: '#2563EB', fontSize: '0.82rem' }}>Pending Review</span>
                            ) : (
                              <span style={{ color: '#94A3B8' }}>—</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              {isAvailable && (
                                <button
                                  type="button"
                                  className={styles.primaryButton}
                                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                  onClick={() => setActiveTakingTestId(test.id)}
                                >
                                  Start
                                </button>
                              )}

                              {isGraded && (
                                <button
                                  type="button"
                                  className={styles.primaryButton}
                                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                  onClick={() => setSelectedResultTestId(test.id)}
                                >
                                  View Result
                                </button>
                              )}

                              <button
                                type="button"
                                className={styles.secondaryButton}
                                style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                                onClick={() => setSelectedDetailTest(test)}
                              >
                                Details
                              </button>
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

      {/* TEST TAKING MODAL */}
      {activeTakingTestId && (
        <TestTakingModal
          testId={activeTakingTestId}
          onClose={() => setActiveTakingTestId(null)}
          onSubmitted={(submission) => {
            setActiveTakingTestId(null);
            showToast('Test submitted successfully! Evaluation updated.', 'success');
            fetchAssessments();
            if (submission?.assessmentId) {
              setSelectedResultTestId(submission.assessmentId);
            }
          }}
        />
      )}

      {/* TEST RESULT MODAL */}
      {selectedResultTestId && (
        <TestResultModal
          testId={selectedResultTestId}
          onClose={() => setSelectedResultTestId(null)}
        />
      )}

      {/* TEST DETAILS MODAL */}
      {selectedDetailTest && (
        <TestDetailsModal
          test={selectedDetailTest}
          onClose={() => setSelectedDetailTest(null)}
          onStartTest={(t) => {
            setSelectedDetailTest(null);
            setActiveTakingTestId(t.id);
          }}
        />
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

export default ReturningLearnerTestManagementPage;
