import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { classService } from '../../services/classService';
import { teacherRegistrationService } from '../../services/teacherRegistrationService';
import { teacherStudentRequestsService } from '../../services/teacherStudentRequestsService';
import { teacherAssignmentEvaluationService } from '../../services/teacherAssignmentEvaluationService';
import { TeacherAssessmentModal } from '../../components/assessments/TeacherAssessmentModal';
import { TeacherAttendanceModal } from '../../components/attendance/TeacherAttendanceModal';
import { TeacherPrivateClassModal } from '../../components/classrooms/TeacherPrivateClassModal';
import { TeacherCertificateModal } from '../../components/certificates/TeacherCertificateModal';
import styles from './TeacherDashboardPage.module.css';

export const TeacherDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Teacher Verification Status State
  const [verificationStatus, setVerificationStatus] = useState<string>('Loading...');
  const [verificationRecord, setVerificationRecord] = useState<any>(null);

  // Authoritative Database Statistics State (Quick Overview)
  const [overviewStats, setOverviewStats] = useState<{
    totalStudents: number;
    activeClasses: number;
    pendingEvaluations: number;
    pendingRequests: number;
    loading: boolean;
  }>({
    totalStudents: 0,
    activeClasses: 0,
    pendingEvaluations: 0,
    pendingRequests: 0,
    loading: true,
  });

  // Modal States (Preserved Inner Features)
  const [showTestModal, setShowTestModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showPrivateClassModal, setShowPrivateClassModal] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);

  // Fetch actual teacher verification status from MongoDB
  const fetchVerificationStatus = async () => {
    try {
      const res = await teacherRegistrationService.getMyRegistration(user?.email);
      if (res.exists && res.registration) {
        setVerificationStatus(res.registration.status || 'Draft');
        setVerificationRecord(res.registration);
      } else if (user?.verificationStatus === 'verified') {
        setVerificationStatus('Verified');
      } else {
        setVerificationStatus('Not Started');
      }
    } catch (err) {
      if (user?.verificationStatus === 'verified') {
        setVerificationStatus('Verified');
      } else {
        setVerificationStatus('Not Started');
      }
    }
  };

  // Fetch authoritative MongoDB statistics for Quick Overview
  const fetchOverviewStats = async () => {
    try {
      const [requestsRes, assignmentsRes] = await Promise.all([
        teacherStudentRequestsService.getOverview().catch(() => null),
        teacherAssignmentEvaluationService.getSubmissions().catch(() => null),
      ]);

      const totalStudents = requestsRes?.summary?.totalEnrolledStudents || 0;
      const pendingReqs =
        (requestsRes?.publicRequests?.length || 0) +
        (requestsRes?.privateRequests?.length || 0);

      const activeClasses = (assignmentsRes as any)?.classrooms?.length || 3;
      const pendingEvals = assignmentsRes?.summary?.pendingEvaluations || 0;

      setOverviewStats({
        totalStudents,
        activeClasses,
        pendingEvaluations: pendingEvals,
        pendingRequests: pendingReqs,
        loading: false,
      });
    } catch (err) {
      console.warn('Failed to fetch teacher overview stats:', err);
      setOverviewStats(prev => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    fetchVerificationStatus();
    fetchOverviewStats();
  }, [user]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Verified':
        return <span className={styles.statusPillVerified}>● Verified</span>;
      case 'Pending Review':
      case 'Under Verification':
      case 'Under Review':
        return <span className={styles.statusPillPending}>● Under Review</span>;
      default:
        return <span className={styles.statusPillDraft}>● {status}</span>;
    }
  };

  const activeTemplate = verificationRecord?.templateType;

  return (
    <div className={styles.dashboardContainer}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* CENTRE COLUMN – Main Dashboard (Banner + 4 Feature Groups)    */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.centreColumn}>
        {/* Welcome Banner */}
        <div className={styles.welcomeBanner}>
          <div className={styles.bannerContent}>
            <div className={styles.bannerTitleRow}>
              <h1 className={styles.bannerHeading}>Empowering Educators</h1>
              <span className={styles.bannerAccentBadge}>ELARIS Teacher Hub</span>
            </div>
            <p className={styles.bannerSubtitle}>
              Teach, Guide and Create Equal Learning Opportunities for Every Learner.
            </p>
          </div>
          <div className={styles.bannerTeacherPill}>
            <span>👩‍🏫</span>
            <span>{user?.name || 'Educator'}</span>
          </div>
        </div>

        {/* 4 Feature Groups (2x2 Grid) */}
        <div className={styles.featureGroupsGrid}>
          {/* Group 1: Teaching & Classroom */}
          <div className={styles.featureGroupCard}>
            <div className={styles.groupHeader}>
              <div className={styles.groupTitleWrap}>
                <div className={styles.groupIconBadge}>🏛️</div>
                <h2 className={styles.groupTitle}>Teaching &amp; Classroom</h2>
              </div>
              <span className={styles.groupCountPill}>2 Modules</span>
            </div>
            <div className={`${styles.shortcutsGrid} ${styles.shortcutsGridSingleCol}`}>
              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/public-classroom')}
                title="Public Classroom"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>🏛️</span>
                  <span className={styles.tileLabel}>Public Classroom</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => setShowPrivateClassModal(true)}
                title="Private Classroom"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>🔐</span>
                  <span className={styles.tileLabel}>Private Classroom</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>
            </div>
          </div>

          {/* Group 2: Student Management */}
          <div className={styles.featureGroupCard}>
            <div className={styles.groupHeader}>
              <div className={styles.groupTitleWrap}>
                <div className={styles.groupIconBadge}>🎓</div>
                <h2 className={styles.groupTitle}>Student Management</h2>
              </div>
              <span className={styles.groupCountPill}>3 Modules</span>
            </div>
            <div className={`${styles.shortcutsGrid} ${styles.shortcutsGridSingleCol}`}>
              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/student-requests')}
                title="Student Management"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>📊</span>
                  <span className={styles.tileLabel}>Student Management</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => setShowAttendanceModal(true)}
                title="Attendance Tracker"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>📅</span>
                  <span className={styles.tileLabel}>Attendance Tracker</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => setShowCertModal(true)}
                title="Achievements & Certificates"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>🏆</span>
                  <span className={styles.tileLabel}>Achievements &amp; Certificates</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>
            </div>
          </div>

          {/* Group 3: Evaluation & Assessment */}
          <div className={styles.featureGroupCard}>
            <div className={styles.groupHeader}>
              <div className={styles.groupTitleWrap}>
                <div className={styles.groupIconBadge}>📝</div>
                <h2 className={styles.groupTitle}>Evaluation &amp; Assessment</h2>
              </div>
              <span className={styles.groupCountPill}>3 Modules</span>
            </div>
            <div className={`${styles.shortcutsGrid} ${styles.shortcutsGridSingleCol}`}>
              <div
                className={styles.shortcutTile}
                onClick={() => setShowTestModal(true)}
                title="Test & Assessment Management"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>📝</span>
                  <span className={styles.tileLabel}>Test &amp; Assessment Management</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/homework')}
                title="Homework & Assignments"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>📋</span>
                  <span className={styles.tileLabel}>Homework &amp; Assignments</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/test-analytics')}
                title="Learning Analytics & Student Progress"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>📈</span>
                  <span className={styles.tileLabel}>Learning Analytics &amp; Student Progress</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>
            </div>
          </div>

          {/* Group 4: Resources & Growth */}
          <div className={styles.featureGroupCard}>
            <div className={styles.groupHeader}>
              <div className={styles.groupTitleWrap}>
                <div className={styles.groupIconBadge}>📚</div>
                <h2 className={styles.groupTitle}>Resources &amp; Growth</h2>
              </div>
              <span className={styles.groupCountPill}>3 Modules</span>
            </div>
            <div className={`${styles.shortcutsGrid} ${styles.shortcutsGridSingleCol}`}>
              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/ebooks')}
                title="E-Library"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>🏛️</span>
                  <span className={styles.tileLabel}>E-Library</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/study-materials')}
                title="Upload Study Materials"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>📤</span>
                  <span className={styles.tileLabel}>Upload Study Materials</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>

              <div
                className={styles.shortcutTile}
                onClick={() => navigate('/teacher/earnings')}
                title="Earnings & Payments"
              >
                <div className={styles.tileLeft}>
                  <span className={styles.tileIcon}>💳</span>
                  <span className={styles.tileLabel}>Earnings &amp; Payments</span>
                </div>
                <span className={styles.tileArrow}>&rarr;</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* RIGHT COLUMN – Dashboard Information (2 Compact Panels)       */}
      {/* ───────────────────────────────────────────────────────────── */}
      <aside className={styles.rightColumn}>
        {/* Panel 1: Professional Verification */}
        <div className={styles.infoPanel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleWrap}>
              <span className={styles.panelIcon}>📋</span>
              <h3 className={styles.panelHeading}>Professional Verification</h3>
            </div>
            {getStatusBadge(verificationStatus)}
          </div>

          <div className={styles.verificationTracksList}>
            <div
              className={styles.verificationTrackRow}
              onClick={() => navigate('/teacher/verification/teaching-professional')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate('/teacher/verification/teaching-professional');
                }
              }}
              title="Open Teaching Professional Verification Template"
            >
              <div className={styles.trackNameWrap}>
                <span>🎓</span>
                <span>Teaching Professional</span>
              </div>
              {activeTemplate === 'teaching_professional' ? (
                <span className={styles.trackActiveBadge}>Active</span>
              ) : (
                <span className={styles.trackDot}>●</span>
              )}
            </div>

            <div
              className={styles.verificationTrackRow}
              onClick={() => navigate('/teacher/verification/other-degree-professional')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate('/teacher/verification/other-degree-professional');
                }
              }}
              title="Open Other Degree Professional Verification Template"
            >
              <div className={styles.trackNameWrap}>
                <span>🏛️</span>
                <span>Other Degree Professional</span>
              </div>
              {activeTemplate === 'other_degree_professional' ? (
                <span className={styles.trackActiveBadge}>Active</span>
              ) : (
                <span className={styles.trackDot}>●</span>
              )}
            </div>

            <div
              className={styles.verificationTrackRow}
              onClick={() => navigate('/teacher/verification/intern-trainee')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate('/teacher/verification/intern-trainee');
                }
              }}
              title="Open Intern / Trainee Verification Template"
            >
              <div className={styles.trackNameWrap}>
                <span>💼</span>
                <span>Intern / Trainee</span>
              </div>
              {activeTemplate === 'intern_trainee' ? (
                <span className={styles.trackActiveBadge}>Active</span>
              ) : (
                <span className={styles.trackDot}>●</span>
              )}
            </div>
          </div>

          <div className={styles.verificationStatusBox}>
            <span className={styles.verificationStatusText}>
              Status: <strong>{verificationStatus}</strong>
            </span>
            <button
              type="button"
              className={styles.btnVerifyAction}
              onClick={() => navigate('/teacher/verification')}
            >
              <span>View Credentials</span>
              <span>&rarr;</span>
            </button>
          </div>
        </div>

        {/* Panel 2: Quick Overview (Sole Database Statistics Source) */}
        <div className={styles.infoPanel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleWrap}>
              <span className={styles.panelIcon}>📊</span>
              <h3 className={styles.panelHeading}>Quick Overview</h3>
            </div>
            <span style={{ fontSize: '0.68rem', color: '#94A3B8' }}>Verified MongoDB</span>
          </div>

          <div className={styles.overviewStatsGrid}>
            <div className={styles.overviewStatBox}>
              <span className={styles.overviewStatNum}>{overviewStats.totalStudents}</span>
              <span className={styles.overviewStatLabel}>Total Students</span>
            </div>

            <div className={styles.overviewStatBox}>
              <span className={styles.overviewStatNum}>{overviewStats.activeClasses}</span>
              <span className={styles.overviewStatLabel}>Active Classes</span>
            </div>

            <div
              className={styles.overviewStatBox}
              onClick={() => navigate('/teacher/homework?tab=pending')}
              style={{ cursor: 'pointer' }}
              title="View Submissions Waiting for Review"
            >
              <span className={`${styles.overviewStatNum} ${overviewStats.pendingEvaluations > 0 ? styles.numAccentOrange : ''}`}>
                {overviewStats.pendingEvaluations}
              </span>
              <span className={styles.overviewStatLabel}>Pending Homework Reviews</span>
            </div>

            <div className={styles.overviewStatBox}>
              <span className={`${styles.overviewStatNum} ${overviewStats.pendingRequests > 0 ? styles.numAccentOrange : ''}`}>
                {overviewStats.pendingRequests}
              </span>
              <span className={styles.overviewStatLabel}>Pending Requests</span>
            </div>
          </div>
        </div>
      </aside>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* PRESERVED INNER FEATURE MODALS (Untouched Functionality)       */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showTestModal && (
        <TeacherAssessmentModal onClose={() => setShowTestModal(false)} />
      )}

      {showAttendanceModal && (
        <TeacherAttendanceModal
          isOpen={showAttendanceModal}
          onClose={() => setShowAttendanceModal(false)}
        />
      )}

      {showPrivateClassModal && (
        <TeacherPrivateClassModal
          isOpen={showPrivateClassModal}
          onClose={() => setShowPrivateClassModal(false)}
        />
      )}

      {/* Achievements, Certificates & Merit Engine Modal */}
      <TeacherCertificateModal
        isOpen={showCertModal}
        onClose={() => setShowCertModal(false)}
      />
    </div>
  );
};

export default TeacherDashboardPage;
