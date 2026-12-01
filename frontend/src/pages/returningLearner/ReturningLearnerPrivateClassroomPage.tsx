import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { tutorService } from '../../services/tutorService';
import styles from './ReturningLearnerPrivateClassroomPage.module.css';

interface ScheduledPrivateClass {
  classId: string;
  className: string;
  subject: string;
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
  meetUrl?: string;
  description?: string;
  studyMaterials?: Array<{ title: string; url?: string; type?: string }>;
  canJoin?: boolean;
  joinReason?: string;
}

export const ReturningLearnerPrivateClassroomPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Core Data States
  const [todayClasses, setTodayClasses] = useState<ScheduledPrivateClass[]>([]);
  const [upcomingClasses, setUpcomingClasses] = useState<ScheduledPrivateClass[]>([]);
  const [completedClasses, setCompletedClasses] = useState<ScheduledPrivateClass[]>([]);
  const [cancelledRescheduledClasses, setCancelledRescheduledClasses] = useState<ScheduledPrivateClass[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Active Selections & Modals
  const [selectedClass, setSelectedClass] = useState<ScheduledPrivateClass | null>(null);
  const [toast, setToast] = useState<{ message: string; isSuccess: boolean } | null>(null);

  const studentIdentifier = user?.studentId || user?.portalLearnerId || user?.userId || '';

  const showToast = (message: string, isSuccess = true) => {
    setToast({ message, isSuccess });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await tutorService.getPrivateClassroomSchedules(studentIdentifier);
      setTodayClasses(res.todayClasses || []);
      setUpcomingClasses(res.upcomingClasses || []);
      setCompletedClasses(res.completedClasses || []);
      setCancelledRescheduledClasses(res.cancelledRescheduledClasses || []);
      setTotalCount(res.totalScheduledCount || 0);
    } catch (err: any) {
      if (!silent) showToast('Could not load private classroom schedules: ' + (err.message || 'Error'), false);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    loadData();

    const onFocus = () => {
      if (isMounted) loadData(true);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [user]);

  const handleJoinClass = (cls: ScheduledPrivateClass) => {
    if (!cls.canJoin && cls.status !== 'Join Now' && cls.status !== 'Live') {
      showToast(cls.joinReason || 'Joining is available only during the scheduled class time window.', false);
      return;
    }

    if (!cls.meetUrl) {
      showToast('No meeting room URL has been linked by the tutor yet.', false);
      return;
    }

    showToast(`Joining live private classroom for ${cls.className || cls.subject}...`, true);
    window.open(cls.meetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className={styles.container}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. TOP HEADER BANNER & STATS STRIP */}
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
                <span>Private Classroom</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>🔒</span> Private Classroom
              </h1>
              <p className={styles.bannerSubtitle}>
                Dedicated 1-on-1 scheduled classes with your accepted tutors &bull; Personalized learning without exclusion
              </p>
            </div>
          </div>

          <div className={styles.privatePolicyBadge}>
            <span>✓</span>
            <span>Accepted Tutor Schedules &bull; Private &amp; Secure</span>
          </div>
        </div>

        {/* STATS STRIP */}
        <div className={styles.statsStrip}>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>📅</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{todayClasses.length}</span>
              <span className={styles.statLabel}>Today's Classes</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>⏳</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{upcomingClasses.length}</span>
              <span className={styles.statLabel}>Upcoming Sessions</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>✅</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{completedClasses.length}</span>
              <span className={styles.statLabel}>Completed Classes</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>⚠️</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{cancelledRescheduledClasses.length}</span>
              <span className={styles.statLabel}>Cancelled / Updates</span>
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
            <h4 className={styles.workflowTitle}>How Private Classroom Works</h4>
            <p className={styles.workflowDesc}>
              Tutor Assignment &rarr; Tutor Request Accepted &rarr; Tutor Schedules Class &rarr; Class Appears in Private Classroom &rarr; Learner Joins Class.
            </p>
          </div>
        </div>
        <div className={styles.workflowBadge}>
          Dedicated to Accepted Tutor Sessions
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION 1: TODAY'S CLASSES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="todays-classes-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>⚡</span>
            <div>
              <h2 className={styles.sectionTitle}>Today's Classes</h2>
              <p className={styles.sectionSubtitle}>
                Private tutoring sessions scheduled for today &bull; Join during the live window
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {todayClasses.length} {todayClasses.length === 1 ? 'Session' : 'Sessions'} Today
          </span>
        </div>

        {loading ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>⏳</span>
            <h3 className={styles.emptyTitle}>Connecting to Private Schedule Engine...</h3>
            <p className={styles.emptyDesc}>Retrieving your authorized tutor schedules from MongoDB.</p>
          </div>
        ) : todayClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>☀️</span>
            <h3 className={styles.emptyTitle}>No Private Classes Scheduled for Today</h3>
            <p className={styles.emptyDesc}>
              You do not have any private tutoring sessions scheduled for today. Check your Upcoming Classes below.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {todayClasses.map((cls) => {
              const tutorInitial = (cls.tutorName || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';
              const isOnline = cls.mode === 'online';
              const isJoinable = cls.canJoin;

              return (
                <article key={cls.classId} className={styles.classCard} style={{ borderColor: isJoinable ? '#22C55E' : '#E2E8F0' }}>
                  <div className={styles.cardTopBadges}>
                    <span className={`${styles.modeBadge} ${isOnline ? styles.modeOnline : styles.modeOffline}`}>
                      {isOnline ? '📹 Online' : '🏢 Offline'}
                    </span>
                    <span className={`${styles.statusPill} ${isJoinable ? styles.statusJoinNow : styles.statusUpcoming}`}>
                      <span>●</span> {isJoinable ? 'Join Now' : 'Scheduled Today'}
                    </span>
                  </div>

                  <div className={styles.cardHead}>
                    <h3 className={styles.className}>{cls.className || `${cls.subject} Tutoring`}</h3>
                    <p className={styles.subjectTag}>
                      <span>📖</span> {cls.subject}
                    </p>
                  </div>

                  <div className={styles.tutorRow}>
                    <div className={styles.tutorAvatar}>{tutorInitial}</div>
                    <div>
                      <p className={styles.tutorName}>{cls.tutorName}</p>
                      <p className={styles.tutorRole}>Assigned Personal Tutor</p>
                    </div>
                  </div>

                  {cls.description && (
                    <p className={styles.cardDesc}>{cls.description}</p>
                  )}

                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Date:</span>
                      <span className={styles.detailValue}>Today ({cls.classDate})</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Timing:</span>
                      <span className={styles.detailValue}>{cls.startTime} - {cls.endTime}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Access Status:</span>
                      <span className={styles.detailValue} style={{ color: isJoinable ? '#15803D' : '#6817B8' }}>
                        {isJoinable ? 'Live Session Open' : 'Authorized Enrolment'}
                      </span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={styles.btnDetails}
                      onClick={() => setSelectedClass(cls)}
                      title="View Class Details & Study Materials"
                    >
                      View Details
                    </button>

                    {isOnline ? (
                      isJoinable ? (
                        <button
                          type="button"
                          className={styles.btnJoinLive}
                          onClick={() => handleJoinClass(cls)}
                          title="Open live Google Meet room"
                        >
                          <span>▶</span> Join Class (Google Meet)
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.btnUpcomingDisabled}
                          disabled
                          title={cls.joinReason || 'Class room opens during class time.'}
                        >
                          <span>⏳</span> Upcoming Today
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        className={styles.btnOfflineVenue}
                        onClick={() => setSelectedClass(cls)}
                      >
                        🏢 In-Person Venue Info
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
      {/* SECTION 2: UPCOMING CLASSES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="upcoming-classes-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>📅</span>
            <div>
              <h2 className={styles.sectionTitle}>Upcoming Classes</h2>
              <p className={styles.sectionSubtitle}>
                Future scheduled 1-on-1 tutoring sessions under your accepted tutor relationships
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {upcomingClasses.length} {upcomingClasses.length === 1 ? 'Upcoming' : 'Upcoming Sessions'}
          </span>
        </div>

        {upcomingClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>🗓️</span>
            <h3 className={styles.emptyTitle}>No Upcoming Private Classes</h3>
            <p className={styles.emptyDesc}>
              You do not have any future private classes scheduled. When your accepted tutor schedules a new date or slot, it will automatically synchronize here.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {upcomingClasses.map((cls) => {
              const tutorInitial = (cls.tutorName || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';
              const isOnline = cls.mode === 'online';

              return (
                <article key={cls.classId} className={styles.classCard}>
                  <div className={styles.cardTopBadges}>
                    <span className={`${styles.modeBadge} ${isOnline ? styles.modeOnline : styles.modeOffline}`}>
                      {isOnline ? '📹 Online' : '🏢 Offline'}
                    </span>
                    <span className={`${styles.statusPill} ${styles.statusUpcoming}`}>
                      <span>●</span> Scheduled
                    </span>
                  </div>

                  <div className={styles.cardHead}>
                    <h3 className={styles.className}>{cls.className || `${cls.subject} Tutoring`}</h3>
                    <p className={styles.subjectTag}>
                      <span>📖</span> {cls.subject}
                    </p>
                  </div>

                  <div className={styles.tutorRow}>
                    <div className={styles.tutorAvatar}>{tutorInitial}</div>
                    <div>
                      <p className={styles.tutorName}>{cls.tutorName}</p>
                      <p className={styles.tutorRole}>Assigned Personal Tutor</p>
                    </div>
                  </div>

                  {cls.description && (
                    <p className={styles.cardDesc}>{cls.description}</p>
                  )}

                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Scheduled Date:</span>
                      <span className={styles.detailValue}>{cls.classDate}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Timing:</span>
                      <span className={styles.detailValue}>{cls.startTime} - {cls.endTime}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Mode:</span>
                      <span className={styles.detailValue}>{isOnline ? 'Online (Google Meet)' : 'In-Person'}</span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={styles.btnDetails}
                      onClick={() => setSelectedClass(cls)}
                      title="View Class Details & Study Materials"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      className={styles.btnUpcomingDisabled}
                      disabled
                      title="Live joining opens on class day before scheduled start time."
                    >
                      <span>🔒</span> Scheduled
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION 3: COMPLETED CLASSES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="completed-classes-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>✅</span>
            <div>
              <h2 className={styles.sectionTitle}>Completed Classes</h2>
              <p className={styles.sectionSubtitle}>
                Previously concluded private tutoring sessions &bull; Access reference notes and topics covered
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {completedClasses.length} {completedClasses.length === 1 ? 'Class' : 'Classes'} Completed
          </span>
        </div>

        {completedClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>📜</span>
            <h3 className={styles.emptyTitle}>No Completed Classes Yet</h3>
            <p className={styles.emptyDesc}>
              Once your scheduled tutoring classes take place, their completion records and session summaries will appear here.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {completedClasses.map((cls) => {
              const tutorInitial = (cls.tutorName || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';

              return (
                <article key={cls.classId} className={styles.classCard} style={{ opacity: 0.9 }}>
                  <div className={styles.cardTopBadges}>
                    <span className={styles.modeBadge}>{cls.mode === 'online' ? '📹 Online' : '🏢 Offline'}</span>
                    <span className={`${styles.statusPill} ${styles.statusCompleted}`}>
                      <span>✓</span> Completed
                    </span>
                  </div>

                  <div className={styles.cardHead}>
                    <h3 className={styles.className}>{cls.className || cls.subject}</h3>
                    <p className={styles.subjectTag}>
                      <span>📖</span> {cls.subject}
                    </p>
                  </div>

                  <div className={styles.tutorRow}>
                    <div className={styles.tutorAvatar}>{tutorInitial}</div>
                    <div>
                      <p className={styles.tutorName}>{cls.tutorName}</p>
                      <p className={styles.tutorRole}>Concluded Session Faculty</p>
                    </div>
                  </div>

                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Session Date:</span>
                      <span className={styles.detailValue}>{cls.classDate}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Session Time:</span>
                      <span className={styles.detailValue}>{cls.startTime} - {cls.endTime}</span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={styles.btnDetails}
                      onClick={() => setSelectedClass(cls)}
                    >
                      View Session Summary
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION 4: CANCELLED / RESCHEDULED CLASSES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="cancelled-classes-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>🔄</span>
            <div>
              <h2 className={styles.sectionTitle}>Cancelled / Rescheduled Classes</h2>
              <p className={styles.sectionSubtitle}>
                Class schedule modifications, updates, and cancellations notified by your tutors
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {cancelledRescheduledClasses.length} Updates
          </span>
        </div>

        {cancelledRescheduledClasses.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>✨</span>
            <h3 className={styles.emptyTitle}>No Cancelled or Rescheduled Classes</h3>
            <p className={styles.emptyDesc}>
              All your tutoring sessions are proceeding as planned. Any future changes notified by your tutors will be reflected here.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {cancelledRescheduledClasses.map((cls) => {
              const tutorInitial = (cls.tutorName || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';
              const isCancelled = cls.status === 'Cancelled';

              return (
                <article key={cls.classId} className={styles.classCard} style={{ borderColor: isCancelled ? '#FECDD3' : '#FDE68A' }}>
                  <div className={styles.cardTopBadges}>
                    <span className={styles.modeBadge}>{cls.mode === 'online' ? '📹 Online' : '🏢 Offline'}</span>
                    <span className={`${styles.statusPill} ${isCancelled ? styles.statusCancelled : styles.statusRescheduled}`}>
                      <span>{isCancelled ? '✕' : '🔄'}</span> {isCancelled ? 'Cancelled' : 'Rescheduled'}
                    </span>
                  </div>

                  <div className={styles.cardHead}>
                    <h3 className={styles.className}>{cls.className || cls.subject}</h3>
                    <p className={styles.subjectTag}>
                      <span>📖</span> {cls.subject}
                    </p>
                  </div>

                  <div className={styles.tutorRow}>
                    <div className={styles.tutorAvatar}>{tutorInitial}</div>
                    <div>
                      <p className={styles.tutorName}>{cls.tutorName}</p>
                      <p className={styles.tutorRole}>Assigned Personal Tutor</p>
                    </div>
                  </div>

                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Affected Date:</span>
                      <span className={styles.detailValue}>{cls.classDate}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Reason / Notice:</span>
                      <span className={styles.detailValue} style={{ color: isCancelled ? '#BE123C' : '#B45309' }}>
                        {cls.joinReason || (isCancelled ? 'Cancelled by faculty' : 'Schedule updated')}
                      </span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={styles.btnDetails}
                      onClick={() => setSelectedClass(cls)}
                    >
                      View Notice Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* CLASS DETAILS MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {selectedClass && (
        <div className={styles.modalOverlay} onClick={() => setSelectedClass(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                🔒 {selectedClass.className || selectedClass.subject}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setSelectedClass(null)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Subject &amp; Academic Scope</span>
                <p className={styles.modalSectionText}>
                  <strong>{selectedClass.subject}</strong> &bull; One-on-One Tutoring Session
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Assigned Tutor</span>
                <p className={styles.modalSectionText}>
                  {selectedClass.tutorName} (Tutor ID: {selectedClass.tutorId})
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Date &amp; Scheduled Time</span>
                <p className={styles.modalSectionText}>
                  Date: <strong>{selectedClass.classDate}</strong>
                  <br />
                  Time: <strong>{selectedClass.startTime} &ndash; {selectedClass.endTime}</strong>
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Learning Mode &amp; Meeting Information</span>
                <p className={styles.modalSectionText}>
                  Mode: <strong>{selectedClass.mode === 'online' ? 'Online (Google Meet)' : 'Offline (In-Person Venue)'}</strong>
                  <br />
                  {selectedClass.mode === 'online' ? (
                    selectedClass.meetUrl ? (
                      <span style={{ color: '#15803D', fontWeight: 600 }}>
                        Official Google Meet Room Configured: {selectedClass.meetUrl}
                      </span>
                    ) : (
                      <span style={{ color: '#B45309' }}>
                        Google Meet room link will be activated by the tutor prior to lecture start.
                      </span>
                    )
                  ) : (
                    <span>Venue: Designated ELARIS Tutoring Center Study Pod</span>
                  )}
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Session Description &amp; Agenda</span>
                <p className={styles.modalSectionText}>
                  {selectedClass.description || 'Personalized conceptual clarification and doubt solving under accepted tutor agreement.'}
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Relevant Study Materials</span>
                {selectedClass.studyMaterials && selectedClass.studyMaterials.length > 0 ? (
                  <div className={styles.materialsList}>
                    {selectedClass.studyMaterials.map((mat, idx) => (
                      <div key={idx} className={styles.materialTag}>
                        <span>📄 {mat.title}</span>
                        {mat.url && (
                          <a href={mat.url} target="_blank" rel="noopener noreferrer" style={{ color: '#6817B8', fontWeight: 700 }}>
                            Download 📥
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.modalSectionText} style={{ color: '#64748B' }}>
                    Reference handouts and exercises are shared directly by the tutor during the session.
                  </p>
                )}
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Class Status</span>
                <p className={styles.modalSectionText}>
                  Status: <strong>{selectedClass.status}</strong>
                  {selectedClass.joinReason && (
                    <span style={{ display: 'block', fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                      Notice: {selectedClass.joinReason}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.btnDetails}
                onClick={() => setSelectedClass(null)}
              >
                Close
              </button>

              {selectedClass.mode === 'online' && (selectedClass.canJoin || selectedClass.status === 'Join Now' || selectedClass.status === 'Live') ? (
                <button
                  type="button"
                  className={styles.btnJoinLive}
                  onClick={() => {
                    const c = selectedClass;
                    setSelectedClass(null);
                    handleJoinClass(c);
                  }}
                >
                  Join Class Now (Google Meet) &rarr;
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* FLOATING TOAST NOTIFICATION */}
      {/* ───────────────────────────────────────────────────────────── */}
      {toast && (
        <div className={`${styles.toast} ${toast.isSuccess ? styles.toastSuccess : styles.toastError}`}>
          <span>{toast.isSuccess ? '✓' : '⚠️'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
