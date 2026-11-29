import React, { useState, useEffect, useMemo } from 'react';
import { studentService } from '../../services/studentService';
import styles from './AssessmentDashboardModal.module.css';

interface AssessmentDashboardModalProps {
  onClose: () => void;
  onStartTest: (test: any) => void;
  onViewResult: (test: any) => void;
  onViewDetails: (test: any) => void;
}

export const AssessmentDashboardModal: React.FC<AssessmentDashboardModalProps> = ({
  onClose,
  onStartTest,
  onViewResult,
  onViewDetails,
}) => {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalAssigned: 0,
    upcomingCount: 0,
    availableCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    missedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALL' | 'UPCOMING' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'RECENT' | 'UPCOMING_FIRST' | 'NEAREST_DEADLINE' | 'OLDEST' | 'SUBJECT'>('RECENT');

  const fetchAssessments = async () => {
    setLoading(true);
    try {
      const data = await studentService.getAssessments();
      setAssessments(data.assessments || []);
      setStats(data.stats || {
        totalAssigned: 0,
        upcomingCount: 0,
        availableCount: 0,
        inProgressCount: 0,
        completedCount: 0,
        missedCount: 0,
      });
    } catch (err) {
      console.error('Failed to load assessments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessments();
    // Auto refresh status every 30 seconds
    const interval = setInterval(fetchAssessments, 30000);
    return () => clearInterval(interval);
  }, []);

  // Filter & Search & Sort Logic
  const filteredAssessments = useMemo(() => {
    return assessments
      .filter((test) => {
        // Tab Filter
        if (activeTab !== 'ALL' && test.studentStatus !== activeTab) {
          return false;
        }

        // Search Filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesTitle = (test.title || '').toLowerCase().includes(q);
          const matchesSubject = (test.subject || '').toLowerCase().includes(q);
          const matchesTeacher = (test.teacherName || '').toLowerCase().includes(q);
          if (!matchesTitle && !matchesSubject && !matchesTeacher) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'RECENT') {
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        }
        if (sortBy === 'OLDEST') {
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        }
        if (sortBy === 'UPCOMING_FIRST') {
          const aTime = new Date(a.startDateTime || a.startDate || 0).getTime();
          const bTime = new Date(b.startDateTime || b.startDate || 0).getTime();
          return aTime - bTime;
        }
        if (sortBy === 'NEAREST_DEADLINE') {
          const aTime = new Date(a.deadlineDateTime || a.endDateTime || 0).getTime();
          const bTime = new Date(b.deadlineDateTime || b.endDateTime || 0).getTime();
          return aTime - bTime;
        }
        if (sortBy === 'SUBJECT') {
          return (a.subject || '').localeCompare(b.subject || '');
        }
        return 0;
      });
  }, [assessments, activeTab, searchQuery, sortBy]);

  // Format countdown string
  const formatCountdown = (seconds: number) => {
    if (!seconds || seconds <= 0) return '0m';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>📝</div>
            <div>
              <h2 className={styles.title}>Continuous Tests & Practice Assessments</h2>
              <p className={styles.subtitle}>
                View your teacher-assigned tests, check schedules, complete assessments and track your performance.
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Dynamic 6 KPI Cards */}
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>Total Assigned</span>
              <span className={styles.statIcon}>📋</span>
            </div>
            <div className={styles.statValue}>{stats.totalAssigned}</div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>Upcoming Tests</span>
              <span className={styles.statIcon}>⏳</span>
            </div>
            <div className={styles.statValue} style={{ color: '#2563EB' }}>
              {stats.upcomingCount}
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>Available Now</span>
              <span className={styles.statIcon}>🚀</span>
            </div>
            <div className={styles.statValue} style={{ color: '#059669' }}>
              {stats.availableCount}
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>In Progress</span>
              <span className={styles.statIcon}>✍️</span>
            </div>
            <div className={styles.statValue} style={{ color: '#D97706' }}>
              {stats.inProgressCount}
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>Completed</span>
              <span className={styles.statIcon}>🏆</span>
            </div>
            <div className={styles.statValue} style={{ color: '#7C18D4' }}>
              {stats.completedCount}
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>Missed / Expired</span>
              <span className={styles.statIcon}>⚠️</span>
            </div>
            <div className={styles.statValue} style={{ color: '#DC2626' }}>
              {stats.missedCount}
            </div>
          </div>
        </div>

        {/* Controls Bar: Filters & Search */}
        <div className={styles.controlsBar}>
          <div className={styles.tabsContainer}>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'ALL' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('ALL')}
            >
              All Tests <span className={styles.tabBadge}>{stats.totalAssigned}</span>
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'UPCOMING' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('UPCOMING')}
            >
              ⏳ Upcoming <span className={styles.tabBadge}>{stats.upcomingCount}</span>
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'AVAILABLE' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('AVAILABLE')}
            >
              🟢 Available <span className={styles.tabBadge}>{stats.availableCount}</span>
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'IN_PROGRESS' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('IN_PROGRESS')}
            >
              🟡 In Progress <span className={styles.tabBadge}>{stats.inProgressCount}</span>
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'COMPLETED' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('COMPLETED')}
            >
              🏆 Completed <span className={styles.tabBadge}>{stats.completedCount}</span>
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'MISSED' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('MISSED')}
            >
              ⚠️ Missed <span className={styles.tabBadge}>{stats.missedCount}</span>
            </button>
          </div>

          <div className={styles.filterControls}>
            <input
              type="text"
              placeholder="Search tests, subjects, teachers..."
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className={styles.sortSelect}
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
            >
              <option value="RECENT">Recently Assigned</option>
              <option value="UPCOMING_FIRST">Upcoming Test First</option>
              <option value="NEAREST_DEADLINE">Nearest Deadline</option>
              <option value="OLDEST">Oldest Assigned</option>
              <option value="SUBJECT">Subject Name</option>
            </select>
          </div>
        </div>

        {/* Scrollable Test List Container */}
        <div className={styles.scrollContainer}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
              Loading synchronized assessment schedules...
            </div>
          ) : filteredAssessments.length === 0 ? (
            /* Strict Clean Empty State */
            <div className={styles.emptyStateBox}>
              <div className={styles.emptyIcon}>📝</div>
              <h3 className={styles.emptyTitle}>No Tests Assigned Yet</h3>
              <p className={styles.emptySubtitle}>
                Your assessments will appear here when your teachers publish and assign tests to your classroom.
              </p>
            </div>
          ) : (
            filteredAssessments.map((test) => {
              const sub = test.submission;
              const isUpcoming = test.studentStatus === 'UPCOMING';
              const isAvailable = test.studentStatus === 'AVAILABLE';
              const isInProgress = test.studentStatus === 'IN_PROGRESS';
              const isCompleted = test.studentStatus === 'COMPLETED';
              const isMissed = test.studentStatus === 'MISSED';

              return (
                <div key={test.id} className={styles.testCard}>
                  {/* Card Header */}
                  <div className={styles.cardHeader}>
                    <div className={styles.titleArea}>
                      <h4 className={styles.testTitle}>{test.title}</h4>
                      <div className={styles.metaRow}>
                        <span className={styles.metaItem}>📚 {test.subject}</span>
                        <span className={styles.metaDivider}>•</span>
                        <span className={styles.metaItem}>👩‍🏫 {test.teacherName || 'Faculty Instructor'}</span>
                        {test.classroomName && (
                          <>
                            <span className={styles.metaDivider}>•</span>
                            <span className={styles.metaItem}>🏛️ {test.classroomName}</span>
                          </>
                        )}
                        <span className={styles.metaDivider}>•</span>
                        <span className={styles.metaItem}>ID: {test.id}</span>
                      </div>
                    </div>

                    {/* Status Pill */}
                    <div>
                      {isUpcoming && (
                        <span className={`${styles.statusBadge} ${styles.badgeUpcoming}`}>
                          ⏳ UPCOMING {test.startCountdownSeconds > 0 && `(${formatCountdown(test.startCountdownSeconds)})`}
                        </span>
                      )}
                      {isAvailable && (
                        <span className={`${styles.statusBadge} ${styles.badgeAvailable}`}>
                          🟢 ACTIVE NOW
                        </span>
                      )}
                      {isInProgress && (
                        <span className={`${styles.statusBadge} ${styles.badgeInProgress}`}>
                          🟡 IN PROGRESS
                        </span>
                      )}
                      {isCompleted && (
                        <span className={`${styles.statusBadge} ${styles.badgeCompleted}`}>
                          ✓ {sub?.status === 'GRADED' ? 'EVALUATED' : 'SUBMITTED'}
                        </span>
                      )}
                      {isMissed && (
                        <span className={`${styles.statusBadge} ${styles.badgeMissed}`}>
                          ⚠️ EXPIRED / MISSED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Schedule Details Grid */}
                  <div className={styles.scheduleGrid}>
                    <div className={styles.scheduleCol}>
                      <span className={styles.scheduleLabel}>Scheduled Window</span>
                      <span className={styles.scheduleVal}>
                        {test.startDate} {test.startTime || ''}
                      </span>
                    </div>

                    <div className={styles.scheduleCol}>
                      <span className={styles.scheduleLabel}>Submission Deadline</span>
                      <span className={styles.scheduleVal}>
                        {test.deadline || test.endDate || 'No cutoff'} {test.endTime || ''}
                      </span>
                    </div>

                    <div className={styles.scheduleCol}>
                      <span className={styles.scheduleLabel}>Duration & Questions</span>
                      <span className={styles.scheduleVal}>
                        ⏱️ {test.durationMinutes || 30} mins • {(test.questions || []).length} Qs
                      </span>
                    </div>

                    <div className={styles.scheduleCol}>
                      <span className={styles.scheduleLabel}>Total Marks</span>
                      <span className={styles.scheduleVal}>
                        🎯 {test.totalMarks || test.maxMarks || 20} Marks
                      </span>
                    </div>
                  </div>

                  {/* Result Box if Completed */}
                  {isCompleted && sub && (
                    <div className={styles.resultsBox}>
                      <div className={styles.scoreGroup}>
                        <span className={styles.scorePill}>
                          Score: {sub.score} / {sub.totalMarks} ({sub.percentage}%)
                        </span>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: sub.status === 'GRADED' ? '#EDE9FE' : '#FEF3C7',
                            color: sub.status === 'GRADED' ? '#6D28D9' : '#B45309',
                          }}
                        >
                          {sub.status === 'GRADED' ? 'Graded by Teacher' : 'Descriptive Review Pending'}
                        </span>
                      </div>
                      {sub.teacherFeedback && (
                        <div className={styles.feedbackSnippet}>
                          &ldquo;{sub.teacherFeedback}&rdquo;
                        </div>
                      )}
                    </div>
                  )}

                  {/* Card Actions Bar */}
                  <div className={styles.cardActions}>
                    <div className={styles.actionLeft}>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => onViewDetails(test)}
                      >
                        👁️ View Details
                      </button>

                      {isUpcoming && test.startCountdownSeconds > 0 && (
                        <span className={styles.countdownBadge}>
                          ⏰ Opens in {formatCountdown(test.startCountdownSeconds)}
                        </span>
                      )}

                      {isInProgress && test.remainingSeconds > 0 && (
                        <span className={styles.countdownBadge} style={{ color: '#B45309', background: '#FEF3C7' }}>
                          ⏱️ Remaining Time: {Math.floor(test.remainingSeconds / 60)}m {test.remainingSeconds % 60}s
                        </span>
                      )}
                    </div>

                    <div className={styles.actionRight}>
                      {isUpcoming && (
                        <button
                          type="button"
                          className={styles.btnPrimary}
                          disabled
                          title="This test is scheduled for a future time."
                        >
                          ⏳ Scheduled ({test.startTime})
                        </button>
                      )}

                      {isAvailable && (
                        <button
                          type="button"
                          className={styles.btnPrimary}
                          onClick={() => onStartTest(test)}
                        >
                          🚀 Start Test &rarr;
                        </button>
                      )}

                      {isInProgress && (
                        <button
                          type="button"
                          className={styles.btnPrimary}
                          style={{ background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)' }}
                          onClick={() => onStartTest(test)}
                        >
                          ✍️ Continue Test &rarr;
                        </button>
                      )}

                      {isCompleted && (
                        <button
                          type="button"
                          className={styles.btnPrimary}
                          onClick={() => onViewResult(test)}
                        >
                          📊 View Result & Review
                        </button>
                      )}

                      {isMissed && (
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#DC2626' }}>
                          Assessment Window Expired
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
