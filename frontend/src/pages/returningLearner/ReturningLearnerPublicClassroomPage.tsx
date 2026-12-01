import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { tutorService } from '../../services/tutorService';
import { TutorAssignmentModal } from '../../components/tutors/TutorAssignmentModal';
import styles from './ReturningLearnerPublicClassroomPage.module.css';

interface ScheduledPublicClass {
  classId: string;
  className: string;
  subject: string;
  classroomType?: 'PUBLIC' | 'PRIVATE';
  tutorId: string;
  tutorName: string;
  studentId: string;
  studentName: string;
  tutorRequestId: string;
  classDate: string;
  startTime: string;
  endTime: string;
  mode: 'online' | 'offline';
  status: 'Upcoming' | 'Join Now' | 'Live' | 'Completed' | 'Cancelled' | 'Rescheduled';
  effectiveStatus?: string;
  canJoin?: boolean;
  joinReason?: string;
  meetUrl?: string;
  description?: string;
  studyMaterials?: Array<{ title: string; url?: string; type?: string }>;
  createdAt?: string;
  updatedAt?: string;
}

interface ClassroomNotification {
  id: string;
  studentId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  read?: boolean;
  createdAt: string;
}

export const ReturningLearnerPublicClassroomPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Core Data States
  const [availableClasses, setAvailableClasses] = useState<ScheduledPublicClass[]>([]);
  const [myAssignedClasses, setMyAssignedClasses] = useState<ScheduledPublicClass[]>([]);
  const [historyClasses, setHistoryClasses] = useState<ScheduledPublicClass[]>([]);
  const [notifications, setNotifications] = useState<ClassroomNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [joiningClassId, setJoiningClassId] = useState<string | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedMode, setSelectedMode] = useState('all');

  // Modals & Active Selections
  const [detailsClass, setDetailsClass] = useState<ScheduledPublicClass | null>(null);
  const [showTutorModal, setShowTutorModal] = useState<boolean>(false);

  // Toast Feedback State
  const [toast, setToast] = useState<{ message: string; isSuccess: boolean } | null>(null);

  const showToast = (message: string, isSuccess = true) => {
    setToast({ message, isSuccess });
    setTimeout(() => setToast(null), 4000);
  };

  const studentIdentifier = user?.studentId || user?.portalLearnerId || user?.userId || '';

  // Load authoritative public classroom schedules assigned to this authenticated learner
  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await tutorService.getPublicClassroomSchedules(studentIdentifier);
      setAvailableClasses(data.availableClasses || []);
      setMyAssignedClasses(data.myAssignedClasses || []);
      setHistoryClasses(data.historyClasses || []);
      setNotifications(data.notifications || []);
    } catch (err: any) {
      if (!silent) {
        showToast('Could not load public classroom schedules: ' + (err.message || 'Database error'), false);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    loadData();

    // Auto-refresh when window gains focus
    const onFocus = () => {
      if (isMounted) loadData(true);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [user]);

  // Unique Subjects for filter
  const subjects = useMemo(() => {
    const set = new Set<string>();
    [...availableClasses, ...myAssignedClasses].forEach((c) => {
      if (c.subject) set.add(c.subject.trim());
    });
    return Array.from(set);
  }, [availableClasses, myAssignedClasses]);

  // Filtered available public classes
  const filteredAvailableClasses = useMemo(() => {
    return availableClasses.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQ =
        !q ||
        (c.className && c.className.toLowerCase().includes(q)) ||
        (c.subject && c.subject.toLowerCase().includes(q)) ||
        (c.tutorName && c.tutorName.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q));

      const matchSubject = selectedSubject === 'all' || c.subject === selectedSubject;
      const matchMode = selectedMode === 'all' || c.mode === selectedMode;

      return matchQ && matchSubject && matchMode;
    });
  }, [availableClasses, searchQuery, selectedSubject, selectedMode]);

  // Handle joining a scheduled public class
  const handleJoinClass = async (cls: ScheduledPublicClass) => {
    if (cls.mode === 'offline') {
      alert(`This is an in-person campus classroom session for ${cls.className}.\nLocation: Main Campus Lecture Hall.\nScheduled Time: ${cls.startTime} - ${cls.endTime}`);
      return;
    }

    setJoiningClassId(cls.classId);
    try {
      // Backend authorization validation
      const result = await tutorService.validateAndJoinPublicClass(cls.classId, studentIdentifier);
      if (result.success && result.meetUrl) {
        showToast(`Joining ${cls.className}...`, true);
        window.open(result.meetUrl, '_blank', 'noopener,noreferrer');
      } else {
        showToast(result.error || result.message || 'Unable to join classroom.', false);
      }
    } catch (err: any) {
      // Fallback: If direct client has valid meet URL and status allows
      if (cls.meetUrl && (cls.canJoin || cls.effectiveStatus === 'Join Now' || cls.effectiveStatus === 'Live')) {
        window.open(cls.meetUrl, '_blank', 'noopener,noreferrer');
      } else {
        showToast(err?.response?.data?.error || err.message || 'Joining failed. Class may not be open yet.', false);
      }
    } finally {
      setJoiningClassId(null);
    }
  };

  return (
    <div className={styles.container}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. TOP BANNER & ACADEMIC RESTART STRIP */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.bannerLeft}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => navigate('/returning-learner/dashboard')}
              title="Return to Returning Learner Dashboard"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>

            <div className={styles.titleArea}>
              <div className={styles.breadcrumb}>
                <span>Returning Learner Portal</span>
                <span>/</span>
                <span>Public Classroom</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>🏛️</span> Public Classroom
              </h1>
              <p className={styles.bannerSubtitle}>
                Free educational cohort classrooms assigned by your accepted faculty mentors &bull; Resume your education
              </p>
            </div>
          </div>

          <div className={styles.freePolicyBadge}>
            <span>✓</span>
            <span>100% Free Public Classrooms &bull; Assigned via Accepted Tutor Requests &bull; No Student Fees</span>
          </div>
        </div>

        {/* STATS STRIP */}
        <div className={styles.statsStrip}>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>📖</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{availableClasses.length}</span>
              <span className={styles.statLabel}>Available Public Classes</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🎓</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{myAssignedClasses.length}</span>
              <span className={styles.statLabel}>My Assigned Classes</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>📜</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{historyClasses.length}</span>
              <span className={styles.statLabel}>Class History Records</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🔔</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{notifications.length}</span>
              <span className={styles.statLabel}>Classroom Notifications</span>
            </div>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. WORKFLOW EXPLANATION CARD */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.workflowCard}>
        <div className={styles.workflowInfo}>
          <span className={styles.workflowIcon}>ℹ️</span>
          <div>
            <h3 className={styles.workflowTitle}>Tutor-Based Class Assignment Workflow</h3>
            <p className={styles.workflowDesc}>
              <strong>Tutor Assignment &rarr; Tutor Request Accepted &rarr; Teacher Assigns Public Class &rarr; Class Appears in Public Classroom &rarr; Learner Joins Class</strong>
              <br />
              Public classrooms are strictly allocated by faculty following accepted mentorship requests. No direct classroom enrolment or fees required.
            </p>
          </div>
        </div>

        <button
          type="button"
          className={styles.workflowActionBtn}
          onClick={() => navigate('/returning-learner/tutor-assignment')}
          title="Browse faculty profiles and request free public mentorship"
        >
          <span>👥</span> Find Tutors in Tutor Assignment
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION A: AVAILABLE PUBLIC CLASSES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="available-public-classes-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>📖</span>
            <div>
              <h2 className={styles.sectionTitle}>Available Public Classes</h2>
              <p className={styles.sectionSubtitle}>
                Live &amp; scheduled educational cohort classes assigned to you by accepted faculty mentors &bull; 100% Tuition-Free
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {filteredAvailableClasses.length} {filteredAvailableClasses.length === 1 ? 'Class' : 'Classes'} Available
          </span>
        </div>

        {/* SEARCH & FILTERS ROW */}
        <div className={styles.filtersRow}>
          <div className={styles.searchBox}>
            <span style={{ color: '#94A3B8' }}>🔍</span>
            <input
              type="text"
              placeholder="Search assigned classes, subjects, or teachers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
              >
                ✕
              </button>
            )}
          </div>

          <select
            className={styles.filterSelect}
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
          >
            <option value="all">All Learning Modes</option>
            <option value="online">Online (Google Meet)</option>
            <option value="offline">Offline (In-Person)</option>
          </select>

          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => loadData()}
            title="Refresh list from live database"
          >
            <span>↻</span> Refresh
          </button>
        </div>

        {/* CLASS CARDS GRID */}
        {loading ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>⏳</span>
            <h3 className={styles.emptyTitle}>Connecting to Live Public Classroom Catalogue...</h3>
            <p className={styles.emptyDesc}>Retrieving assigned public classes from accepted tutor mentorship records.</p>
          </div>
        ) : filteredAvailableClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>🔍</span>
            <h3 className={styles.emptyTitle}>No Public Classes Assigned Yet</h3>
            <p className={styles.emptyDesc}>
              You currently have no scheduled public classes. Classes appear here after a faculty member accepts your <strong>Tutor Assignment</strong> request and assigns a public class to you.
            </p>
            <button
              type="button"
              className={styles.workflowActionBtn}
              style={{ marginTop: '14px' }}
              onClick={() => navigate('/returning-learner/tutor-assignment')}
            >
              <span>👥</span> Open Tutor Assignment
            </button>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {filteredAvailableClasses.map((cls) => {
              const isOnline = cls.mode === 'online';
              const canJoinNow = Boolean(cls.canJoin || cls.effectiveStatus === 'Join Now' || cls.effectiveStatus === 'Live');
              const teacherInitial = (cls.tutorName || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';

              return (
                <article key={cls.classId} className={styles.classCard}>
                  <div className={styles.cardTopBadges}>
                    <span className={`${styles.modeBadge} ${isOnline ? styles.modeOnline : styles.modeOffline}`}>
                      {isOnline ? '📹 Online' : '🏢 Offline'}
                    </span>

                    {/* Status Badge */}
                    {canJoinNow ? (
                      <span className={`${styles.statusPill} ${styles.statusAvailable}`} style={{ background: '#DCFCE7', color: '#15803D', borderColor: '#86EFAC' }}>
                        <span className={styles.livePulsingDot} /> Join Now
                      </span>
                    ) : (
                      <span className={`${styles.statusPill} ${styles.statusPending}`} style={{ background: '#F1F5F9', color: '#475569', borderColor: '#CBD5E1' }}>
                        <span>⏳</span> {cls.effectiveStatus || cls.status || 'Upcoming'}
                      </span>
                    )}
                  </div>

                  <div className={styles.cardHead}>
                    <h3 className={styles.className}>{cls.className}</h3>
                    <p className={styles.subjectTag}>
                      <span>📖</span> {cls.subject}
                    </p>
                  </div>

                  {/* Teacher Info */}
                  <div className={styles.teacherRow}>
                    <div className={styles.teacherAvatar}>{teacherInitial}</div>
                    <div>
                      <p className={styles.teacherName}>{cls.tutorName}</p>
                      <p className={styles.teacherRole}>Assigned Faculty Mentor</p>
                    </div>
                  </div>

                  {/* Description */}
                  {cls.description && (
                    <p className={styles.cardDesc}>{cls.description}</p>
                  )}

                  {/* Details List */}
                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Class Date:</span>
                      <span className={styles.detailValue} style={{ fontWeight: 700, color: '#0F172A' }}>
                        {cls.classDate}
                      </span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Time Slot:</span>
                      <span className={styles.detailValue}>
                        {cls.startTime} - {cls.endTime}
                      </span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Learning Mode:</span>
                      <span className={styles.detailValue}>
                        {isOnline ? 'Online via Google Meet' : 'Campus In-Person'}
                      </span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Tuition Fee:</span>
                      <span className={styles.detailValue} style={{ color: '#15803D', fontWeight: 700 }}>
                        Free Public Access
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={() => setDetailsClass(cls)}
                      title="View Classroom Details, Objectives & Materials"
                    >
                      View Details
                    </button>

                    {canJoinNow ? (
                      <button
                        type="button"
                        className={styles.btnJoinLive}
                        onClick={() => handleJoinClass(cls)}
                        disabled={joiningClassId === cls.classId}
                        title="Join this live public class session"
                      >
                        <span>▶</span> {joiningClassId === cls.classId ? 'Connecting...' : 'Join Class (Google Meet)'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.btnDisabled}
                        disabled
                        title={cls.joinReason || `Scheduled for ${cls.classDate}. Joining opens on class day.`}
                      >
                        <span>🔒</span> Scheduled
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION B: MY ASSIGNED PUBLIC CLASSES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="my-assigned-classes-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>🎓</span>
            <div>
              <h2 className={styles.sectionTitle}>My Assigned Public Classes</h2>
              <p className={styles.sectionSubtitle}>
                Confirmed public class assignments linked directly to your accepted tutor mentorships
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {myAssignedClasses.length} Assigned {myAssignedClasses.length === 1 ? 'Class' : 'Classes'}
          </span>
        </div>

        {myAssignedClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>🏛️</span>
            <h3 className={styles.emptyTitle}>No Confirmed Public Class Assignments</h3>
            <p className={styles.emptyDesc}>
              Classes will appear here once an accepted tutor schedules a public session specifically for your academic return.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {myAssignedClasses.map((cls) => {
              const teacherInitial = (cls.tutorName || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';
              const canJoinNow = Boolean(cls.canJoin || cls.effectiveStatus === 'Join Now' || cls.effectiveStatus === 'Live');

              return (
                <article key={`my-${cls.classId}`} className={styles.classCard} style={{ borderColor: '#86EFAC' }}>
                  <div className={styles.cardTopBadges}>
                    <span className={`${styles.modeBadge} ${cls.mode === 'online' ? styles.modeOnline : styles.modeOffline}`}>
                      {cls.mode === 'online' ? '📹 Online' : '🏢 Offline'}
                    </span>
                    <span className={`${styles.statusPill} ${styles.statusEnrolled}`}>
                      <span>✓</span> Assigned by Tutor
                    </span>
                  </div>

                  <div className={styles.cardHead}>
                    <h3 className={styles.className}>{cls.className}</h3>
                    <p className={styles.subjectTag}>
                      <span>📖</span> {cls.subject}
                    </p>
                  </div>

                  <div className={styles.teacherRow}>
                    <div className={styles.teacherAvatar}>{teacherInitial}</div>
                    <div>
                      <p className={styles.teacherName}>{cls.tutorName}</p>
                      <p className={styles.teacherRole}>Assigned Faculty Mentor</p>
                    </div>
                  </div>

                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Class Date:</span>
                      <span className={styles.detailValue} style={{ fontWeight: 600 }}>{cls.classDate}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Schedule:</span>
                      <span className={styles.detailValue}>{cls.startTime} - {cls.endTime}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Status:</span>
                      <span className={styles.detailValue} style={{ color: '#15803D', fontWeight: 600 }}>
                        {cls.effectiveStatus || cls.status}
                      </span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={() => setDetailsClass(cls)}
                    >
                      View Details
                    </button>

                    {canJoinNow ? (
                      <button
                        type="button"
                        className={styles.btnJoinLive}
                        onClick={() => handleJoinClass(cls)}
                        disabled={joiningClassId === cls.classId}
                      >
                        <span>▶</span> Join Live
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.btnDisabled}
                        disabled
                      >
                        <span>🔒</span> {cls.effectiveStatus || 'Scheduled'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION C: CLASS HISTORY */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="class-history-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>📜</span>
            <div>
              <h2 className={styles.sectionTitle}>Class History</h2>
              <p className={styles.sectionSubtitle}>
                Completed, cancelled, and rescheduled public classes with faculty update notes
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>{historyClasses.length} History Records</span>
        </div>

        {historyClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>📝</span>
            <h3 className={styles.emptyTitle}>No Class History Yet</h3>
            <p className={styles.emptyDesc}>
              Concluded lectures, rescheduled sessions, and cancelled classes will be recorded here for your academic tracking.
            </p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.requestsTable}>
              <thead>
                <tr>
                  <th>Class Name</th>
                  <th>Subject</th>
                  <th>Assigned Teacher</th>
                  <th>Scheduled Date &amp; Time</th>
                  <th>Status</th>
                  <th>Faculty Notes / Reason</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {historyClasses.map((item) => {
                  const isCompleted = item.effectiveStatus === 'Completed' || item.status === 'Completed';
                  const isRescheduled = item.effectiveStatus === 'Rescheduled' || item.status === 'Rescheduled';
                  const isCancelled = item.effectiveStatus === 'Cancelled' || item.status === 'Cancelled';

                  return (
                    <tr key={item.classId}>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>
                        {item.className}
                      </td>
                      <td>{item.subject}</td>
                      <td>{item.tutorName}</td>
                      <td>{item.classDate} &bull; {item.startTime}</td>
                      <td>
                        {isCompleted && (
                          <span className={styles.badgeCompleted}>
                            <span>✓</span> Concluded
                          </span>
                        )}
                        {isRescheduled && (
                          <span className={styles.badgeRescheduled}>
                            <span>🔄</span> Rescheduled
                          </span>
                        )}
                        {isCancelled && (
                          <span className={styles.badgeCancelled}>
                            <span>✕</span> Cancelled
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        {item.joinReason || item.description || (isCompleted ? 'Curriculum session concluded.' : 'Faculty schedule update.')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                          onClick={() => setDetailsClass(item)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION D: CLASSROOM NOTIFICATIONS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="classroom-notifications-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>🔔</span>
            <div>
              <h2 className={styles.sectionTitle}>Classroom Notifications</h2>
              <p className={styles.sectionSubtitle}>
                Real-time updates regarding tutor request decisions, newly assigned classes, schedule modifications &amp; cancellations
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>{notifications.length} Updates</span>
        </div>

        {notifications.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>🔕</span>
            <h3 className={styles.emptyTitle}>No Classroom Notifications</h3>
            <p className={styles.emptyDesc}>
              You have no pending notifications. When a tutor accepts your request, assigns a class, or updates a schedule, notices will appear here.
            </p>
          </div>
        ) : (
          <div className={styles.notificationsList}>
            {notifications.map((notif, idx) => {
              const formattedTime = notif.createdAt
                ? new Date(notif.createdAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Recent update';

              const titleLower = (notif.title || '').toLowerCase();
              const isAccepted = titleLower.includes('accepted') || titleLower.includes('assigned');
              const isRejected = titleLower.includes('rejected') || titleLower.includes('declined') || titleLower.includes('cancel');
              const isRescheduled = titleLower.includes('resched') || titleLower.includes('update');

              return (
                <div key={notif.id || idx} className={styles.notificationItem}>
                  <span className={styles.notificationIcon}>
                    {isAccepted ? '✅' : isRejected ? '❌' : isRescheduled ? '🔄' : '📢'}
                  </span>
                  <div className={styles.notificationContent}>
                    <h4 className={styles.notificationTitle}>{notif.title || 'Classroom Notice'}</h4>
                    <p className={styles.notificationMsg}>{notif.message}</p>
                    <span className={styles.notificationTime}>{formattedTime}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: CLASSROOM DETAILS */}
      {/* ───────────────────────────────────────────────────────────── */}
      {detailsClass && (
        <div className={styles.modalOverlay} onClick={() => setDetailsClass(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                📖 {detailsClass.className}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setDetailsClass(null)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Subject &amp; Curricular Scope</span>
                <p className={styles.modalSectionText}>
                  <strong>{detailsClass.subject}</strong> &bull; Free Public Educational Session
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Assigned Faculty</span>
                <p className={styles.modalSectionText}>
                  {detailsClass.tutorName} &bull; Faculty ID: {detailsClass.tutorId}
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Date &amp; Schedule</span>
                <p className={styles.modalSectionText}>
                  Date: <strong>{detailsClass.classDate}</strong>
                  <br />
                  Time: <strong>{detailsClass.startTime} - {detailsClass.endTime}</strong>
                  <br />
                  Mode: <strong>{detailsClass.mode === 'online' ? '📹 Online via Google Meet' : '🏢 In-Person Campus Classroom'}</strong>
                </p>
              </div>

              {detailsClass.meetUrl && (
                <div className={styles.modalSection}>
                  <span className={styles.modalSectionLabel}>Google Meet Link</span>
                  <p className={styles.modalSectionText} style={{ wordBreak: 'break-all', color: '#6817B8', fontWeight: 600 }}>
                    {detailsClass.meetUrl}
                  </p>
                </div>
              )}

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Session Description &amp; Objectives</span>
                <p className={styles.modalSectionText}>
                  {detailsClass.description || 'Comprehensive curriculum session designed to bridge academic concepts for returning scholars.'}
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Curriculum Reference Handouts</span>
                {detailsClass.studyMaterials && detailsClass.studyMaterials.length > 0 ? (
                  <div className={styles.materialsList}>
                    {detailsClass.studyMaterials.map((mat, idx) => (
                      <div key={idx} className={styles.materialTag}>
                        <span>📄 {mat.title}</span>
                        {mat.url && (
                          <a
                            href={mat.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '0.75rem', color: '#6817B8', fontWeight: 700 }}
                          >
                            Open ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.modalSectionText} style={{ color: '#94A3B8' }}>
                    Reference handouts will be provided by faculty during the session.
                  </p>
                )}
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setDetailsClass(null)}
              >
                Close
              </button>

              {(detailsClass.canJoin || detailsClass.effectiveStatus === 'Join Now' || detailsClass.effectiveStatus === 'Live') && (
                <button
                  type="button"
                  className={styles.btnJoinLive}
                  onClick={() => {
                    handleJoinClass(detailsClass);
                    setDetailsClass(null);
                  }}
                >
                  <span>▶</span> Join Class Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* INTEGRATED TUTOR ASSIGNMENT MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      <TutorAssignmentModal
        isOpen={showTutorModal}
        onClose={() => {
          setShowTutorModal(false);
          loadData(true);
        }}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TOAST FEEDBACK */}
      {/* ───────────────────────────────────────────────────────────── */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.isSuccess ? styles.toastSuccess : styles.toastError
          }`}
        >
          <span>{toast.isSuccess ? '✓' : '✕'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
