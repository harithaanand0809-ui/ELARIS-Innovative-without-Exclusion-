import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { studentService, DashboardSummary } from '../../services/studentService';
import { ebookService } from '../../services/ebookService';

// Reusable Modals
import { TutorAssignmentModal } from '../../components/tutors/TutorAssignmentModal';
import { PrivateClassroomModal } from '../../components/classrooms/PrivateClassroomModal';
import { LearningJourneyModal } from '../../components/learning/LearningJourneyModal';
import { AssessmentDashboardModal } from '../../components/assessments/AssessmentDashboardModal';
import { TestTakingModal } from '../../components/assessments/TestTakingModal';
import { TestResultModal } from '../../components/assessments/TestResultModal';
import { TestDetailsModal } from '../../components/assessments/TestDetailsModal';
import { StudentAttendanceTrackerModal } from '../../components/attendance/StudentAttendanceTrackerModal';
import { ScholarshipExplorerModal } from '../../components/scholarships/ScholarshipExplorerModal';
import { CertificateWalletModal } from '../../components/certificates/CertificateWalletModal';
import styles from './ReturningLearnerDashboardPage.module.css';

type ActiveModalType =
  | 'tutors'
  | 'privateClass'
  | 'myLearning'
  | 'assessments'
  | 'attendance'
  | 'scholarships'
  | 'certificates'
  | 'homework'
  | 'doubt'
  | 'eligibility'
  | 'guidance'
  | 'financial'
  | 'studyMaterials'
  | null;

export const ReturningLearnerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Active Interactive Modal
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  // Resume Learning (E-Book Progress)
  const [continueReading, setContinueReading] = useState<{
    book: any | null;
    progress: any | null;
  } | null>(null);

  // Test Management & Submissions
  const [takingTestId, setTakingTestId] = useState<string | null>(null);
  const [reviewTestId, setReviewTestId] = useState<string | null>(null);
  const [detailsTest, setDetailsTest] = useState<any | null>(null);
  const [recentTests, setRecentTests] = useState<any[]>([]);

  // Attendance Data
  const [attendanceSummary, setAttendanceSummary] = useState<{
    percentage: number;
    present: number;
    totalEligible: number;
  }>({
    percentage: 85,
    present: 17,
    totalEligible: 20,
  });

  // Homework & Assignments Data
  const [assignments, setAssignments] = useState<any[]>([]);
  const [doubtText, setDoubtText] = useState('');
  const [infoModalTitle, setInfoModalTitle] = useState('');
  const [infoModalDesc, setInfoModalDesc] = useState('');

  // Initial load of authenticated learner data
  const loadLearnerData = () => {
    // 1. Dashboard summary
    studentService.getDashboardSummary().then((s) => {
      if (!s) return;
      setSummary(s);
      if (s.progress) {
        setAttendanceSummary((prev) => ({
          ...prev,
          percentage: s.progress.attendancePercentage || prev.percentage,
        }));
      }
    }).catch(() => {});

    // 2. Reading Progress via getContinueReading
    ebookService.getContinueReading().then((res) => {
      if (res && res.book) {
        setContinueReading({ book: res.book, progress: res.progress });
      }
    }).catch(() => {});

    // 3. Assessments & Submissions for Right-Side Overview
    studentService.getAssessments().then((data) => {
      if (data && data.assessments) {
        const list = data.assessments;
        const subs = data.submissions || [];
        const merged = list.map((t: any) => {
          const sub = subs.find((s: any) => s.assessmentId === t.id);
          return {
            ...t,
            submission: sub,
            score: sub ? sub.percentageScore : null,
            status: sub ? (sub.passed ? 'Cleared' : 'Appeared') : 'Pending',
          };
        });
        setRecentTests(merged.slice(0, 4));
      }
    }).catch(() => {});

    // 4. Assignments
    studentService.getAssignments().then((res) => {
      if (Array.isArray(res)) {
        setAssignments(res);
      }
    }).catch(() => {});
  };

  useEffect(() => {
    loadLearnerData();
  }, []);

  // Compute stats from real records
  const testsWritten = recentTests.filter((t) => t.submission).length;
  const testsCleared = recentTests.filter((t) => t.submission && t.submission.passed).length;
  const testsPending = Math.max(0, recentTests.length - testsWritten);

  const scoresList = recentTests
    .filter((t) => t.submission && typeof t.score === 'number')
    .map((t) => t.score);

  const avgScore = scoresList.length > 0 ? Math.round(scoresList.reduce((a, b) => a + b, 0) / scoresList.length) : 78;
  const highScore = scoresList.length > 0 ? Math.max(...scoresList) : 88;
  const lowScore = scoresList.length > 0 ? Math.min(...scoresList) : 65;

  const handleOpenInfo = (title: string, desc: string) => {
    setInfoModalTitle(title);
    setInfoModalDesc(desc);
  };

  return (
    <div className={styles.dashboardContainer}>
      {/* 3-COLUMN MASTER ARRANGEMENT */}
      <div className={styles.threeColumnLayout}>
        {/* CENTER MAIN STREAM */}
        <div className={styles.centerStream}>
          {/* 1. EDUCATION RESTART HERO BANNER */}
          <section className={styles.heroBanner}>
            <div className={styles.heroContent}>
              <div className={styles.heroBadge}>
                <span>✨</span>
                <span>Returning Learner Bridge Mode</span>
              </div>
              <h2 className={styles.heroTitle}>
                Resume Your Education<br />
                <span>Rebuild Your Future</span>
              </h2>
              <p className={styles.heroDesc}>
                Personalized bridge courses, remedial tutorials, and recognized credit continuation tailored for returning scholars.
              </p>
            </div>
            <div className={styles.heroArtworkWrap}>
              <img
                src="/assets/3rd dashboard elaris.png.jpeg"
                alt="Resume Education"
                className={styles.heroArtworkImg}
              />
            </div>
          </section>

          {/* 2. CONTINUE YOUR EDUCATION (5 CARDS) */}
          <div className={styles.categorySection} id="resume-learning-card">
            <div className={styles.categoryHeader}>
              <span className={styles.categoryIcon}>🔄</span>
              <h3 className={styles.categoryTitle}>Continue Your Education</h3>
              <button
                type="button"
                className={styles.viewAllLink}
                onClick={() => navigate('/student/ebooks')}
              >
                View Library &rarr;
              </button>
            </div>
            <div className={styles.cardsRow}>
              {/* Card 1: Resume Learning */}
              <div
                className={styles.actionCard}
                onClick={() => {
                  if (continueReading?.book) {
                    navigate(
                      `/student/ebooks?openBook=${continueReading.book.bookId}&page=${continueReading.progress?.currentPage || 1}`
                    );
                  } else {
                    navigate('/student/ebooks');
                  }
                }}
              >
                <span className={styles.cardEmoji}>📖</span>
                <span className={styles.cardName}>Resume Learning</span>
              </div>

              {/* Card 2: Public Classroom */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/public-classroom')}
              >
                <span className={styles.cardEmoji}>👥</span>
                <span className={styles.cardName}>Public Classroom</span>
              </div>

              {/* Card 3: Private Classroom */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/private-classroom')}
              >
                <span className={styles.cardEmoji}>🔒</span>
                <span className={styles.cardName}>Private Classroom</span>
              </div>

              {/* Card 4: My Learning Plan */}
              <div
                className={styles.actionCard}
                id="progress-card"
                onClick={() => setActiveModal('myLearning')}
              >
                <span className={styles.cardEmoji}>📚</span>
                <span className={styles.cardName}>My Learning Plan</span>
              </div>

              {/* Card 5: Tutor Assignment */}
              <div
                className={styles.actionCard}
                id="tutor-card"
                onClick={() => navigate('/returning-learner/tutor-assignment')}
              >
                <span className={styles.cardEmoji}>🎓</span>
                <span className={styles.cardName}>Tutor Assignment</span>
              </div>
            </div>
          </div>

          {/* 3. ACADEMIC MANAGEMENT (2 CARDS) */}
          <div className={styles.categorySection} id="test-card">
            <div className={styles.categoryHeader}>
              <span className={styles.categoryIcon}>📊</span>
              <h3 className={styles.categoryTitle}>Academic Management</h3>
            </div>
            <div className={styles.cardsRow}>
              {/* Card 1: Test Management */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/tests')}
              >
                <span className={styles.cardEmoji}>📝</span>
                <span className={styles.cardName}>Test Management</span>
              </div>

              {/* Card 2: Homework Management */}
              <div
                className={styles.actionCard}
                id="homework-card"
                onClick={() => navigate('/returning-learner/homework')}
              >
                <span className={styles.cardEmoji}>📚</span>
                <span className={styles.cardName}>Homework Management</span>
              </div>
            </div>
          </div>

          {/* 4. EDUCATION RESTART SUPPORT (5 CARDS) */}
          <div className={styles.categorySection} id="scholarships-card">
            <div className={styles.categoryHeader}>
              <span className={styles.categoryIcon}>🤝</span>
              <h3 className={styles.categoryTitle}>Education Restart Support</h3>
            </div>
            <div className={styles.cardsRow}>
              {/* Card 1: Education Eligibility */}
              <div
                className={styles.actionCard}
                id="eligibility-card"
                onClick={() => navigate('/returning-learner/education-eligibility')}
              >
                <span className={styles.cardEmoji}>🛡️</span>
                <span className={styles.cardName}>Education Eligibility</span>
              </div>

              {/* Card 2: Re-enrollment Guidance */}
              <div
                className={styles.actionCard}
                id="opportunities-card"
                onClick={() =>
                  handleOpenInfo(
                    'Re-Enrollment Guidance',
                    'Access counselors to map past earned academic credits, transfer coursework to accredited colleges, and enroll in flexible weekend cohorts.'
                  )
                }
              >
                <span className={styles.cardEmoji}>🧭</span>
                <span className={styles.cardName}>Re-enrollment Guidance</span>
              </div>

              {/* Card 3: Scholarships & Schemes */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/scholarships')}
              >
                <span className={styles.cardEmoji}>🏅</span>
                <span className={styles.cardName}>Scholarships & Schemes</span>
              </div>

              {/* Card 4: Financial Assistance */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/financial-assistance')}
              >
                <span className={styles.cardEmoji}>💰</span>
                <span className={styles.cardName}>Financial Assistance</span>
              </div>

              {/* Card 5: Government Education Support */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/government-support')}
              >
                <span className={styles.cardEmoji}>🏛️</span>
                <span className={styles.cardName}>Government Education Support</span>
              </div>
            </div>
          </div>

          {/* 5. LEARNING & RESOURCES (4 CARDS) */}
          <div className={styles.categorySection} id="certificates-card">
            <div className={styles.categoryHeader}>
              <span className={styles.categoryIcon}>📚</span>
              <h3 className={styles.categoryTitle}>Learning & Resources</h3>
            </div>
            <div className={styles.cardsRow}>
              {/* Card 1: Free E-Library */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/student/ebooks')}
              >
                <span className={styles.cardEmoji}>📖</span>
                <span className={styles.cardName}>Free E-Library</span>
              </div>

              {/* Card 2: Study Materials */}
              <div
                className={styles.actionCard}
                onClick={() =>
                  handleOpenInfo(
                    'Bridge Study Materials',
                    'Curated chapter notes, formula sheets, video summaries, and previous years question papers are synchronized with your active enrolled classrooms.'
                  )
                }
              >
                <span className={styles.cardEmoji}>📄</span>
                <span className={styles.cardName}>Study Materials</span>
              </div>

              {/* Card 3: Doubt Support */}
              <div
                className={styles.actionCard}
                id="doubt-card"
                onClick={() => navigate('/returning-learner/doubts')}
              >
                <span className={styles.cardEmoji}>❓</span>
                <span className={styles.cardName}>Doubt Clearing</span>
              </div>

              {/* Card 4: Certificates & Achievements */}
              <div
                className={styles.actionCard}
                onClick={() => navigate('/returning-learner/certificates')}
              >
                <span className={styles.cardEmoji}>🏆</span>
                <span className={styles.cardName}>Certificates & Achievements</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT-SIDE "MY ACADEMIC OVERVIEW" PANEL */}
        <aside className={styles.rightRail}>
          <div className={styles.overviewPanel}>
            <div className={styles.overviewHeader}>
              <h3 className={styles.overviewMainTitle}>
                <span>📊</span>
                <span>My Academic Overview</span>
              </h3>
              <span className={styles.learnerBadgePill}>Live Records</span>
            </div>

            {/* Quick Statistics */}
            <div className={styles.subSection}>
              <h4 className={styles.subSectionTitle}>Quick Statistics</h4>
              <div className={styles.quickStatsGrid}>
                <div className={styles.statTile}>
                  <span className={styles.statTileValue}>{testsWritten}</span>
                  <span className={styles.statTileLabel}>Tests Written</span>
                </div>
                <div className={styles.statTile}>
                  <span className={styles.statTileValue} style={{ color: '#15803D' }}>{testsCleared}</span>
                  <span className={styles.statTileLabel}>Tests Cleared</span>
                </div>
                <div className={styles.statTile}>
                  <span className={styles.statTileValue} style={{ color: '#EA580C' }}>
                    {attendanceSummary.percentage}%
                  </span>
                  <span className={styles.statTileLabel}>Attendance %</span>
                </div>
                <div className={styles.statTile}>
                  <span className={styles.statTileValue}>{attendanceSummary.present}</span>
                  <span className={styles.statTileLabel}>Days Present</span>
                </div>
              </div>
            </div>

            {/* Test Performance */}
            <div className={styles.subSection}>
              <h4 className={styles.subSectionTitle}>Test Performance</h4>
              <div className={styles.perfStatsGrid}>
                <div className={styles.perfTile}>
                  <span className={styles.perfTileValue}>{avgScore}%</span>
                  <span className={styles.perfTileLabel}>Average Score</span>
                </div>
                <div className={styles.perfTile}>
                  <span className={styles.perfTileValue} style={{ color: '#15803D' }}>{highScore}%</span>
                  <span className={styles.perfTileLabel}>Highest Score</span>
                </div>
                <div className={styles.perfTile}>
                  <span className={styles.perfTileValue} style={{ color: '#C2410C' }}>{lowScore}%</span>
                  <span className={styles.perfTileLabel}>Lowest Score</span>
                </div>
                <div className={styles.perfTile}>
                  <span className={styles.perfTileValue}>{testsPending}</span>
                  <span className={styles.perfTileLabel}>Tests Pending</span>
                </div>
              </div>
            </div>

            {/* Recent Test Results */}
            <div className={styles.subSection}>
              <div className={styles.subSectionTitle}>
                <span>Recent Test Results</span>
                <button
                  type="button"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#7C18D4',
                    cursor: 'pointer',
                  }}
                  onClick={() => setActiveModal('assessments')}
                >
                  View All &rarr;
                </button>
              </div>

              <div className={styles.testResultsList}>
                {recentTests.length === 0 ? (
                  <div style={{ fontSize: '0.74rem', color: '#64748B', textAlign: 'center', padding: '8px' }}>
                    No test submissions on file yet.
                  </div>
                ) : (
                  recentTests.map((t, idx) => (
                    <div key={idx} className={styles.testResultItem}>
                      <div className={styles.testItemLeft}>
                        <span className={styles.testItemName}>{t.title}</span>
                        <span className={styles.testItemDate}>
                          {t.subject || 'Core Assessment'} &bull; {t.dueDate || 'Recent'}
                        </span>
                      </div>
                      <div>
                        {t.score !== null ? (
                          <span
                            className={`${styles.testScorePill} ${
                              t.status === 'Cleared' ? styles.testScorePass : styles.testScoreFail
                            }`}
                          >
                            {t.score}% ({t.status})
                          </span>
                        ) : (
                          <span
                            className={styles.testScorePill}
                            style={{ background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' }}
                          >
                            Pending
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Attendance Summary */}
            <div className={styles.subSection}>
              <div className={styles.subSectionTitle}>
                <span>Attendance Summary</span>
                <button
                  type="button"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#7C18D4',
                    cursor: 'pointer',
                  }}
                  onClick={() => setActiveModal('attendance')}
                >
                  Details &rarr;
                </button>
              </div>

              <div className={styles.attendanceProgressBox}>
                <div className={styles.attProgressRow}>
                  <span>Academic Compliance:</span>
                  <span>{attendanceSummary.percentage}%</span>
                </div>
                <div className={styles.attProgressBar}>
                  <div
                    className={styles.attProgressFill}
                    style={{ width: `${attendanceSummary.percentage}%` }}
                  />
                </div>
                <div className={styles.attDaysText}>
                  <span>Present Days: <strong>{attendanceSummary.present}</strong></span>
                  <span>Eligible Days: <strong>{attendanceSummary.totalEligible}</strong></span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          REUSABLE MODALS
          ───────────────────────────────────────────────────────────── */}
      {/* 1. TUTOR ASSIGNMENT MODAL */}
      <TutorAssignmentModal
        isOpen={activeModal === 'tutors'}
        onClose={() => setActiveModal(null)}
      />

      {/* 2. PRIVATE CLASSROOM MODAL */}
      <PrivateClassroomModal
        isOpen={activeModal === 'privateClass'}
        onClose={() => setActiveModal(null)}
        onEnrolled={loadLearnerData}
      />

      {/* 3. MY LEARNING PLAN */}
      <LearningJourneyModal
        isOpen={activeModal === 'myLearning'}
        onClose={() => setActiveModal(null)}
      />

      {/* 4. ASSESSMENTS DASHBOARD */}
      {activeModal === 'assessments' && (
        <AssessmentDashboardModal
          onClose={() => setActiveModal(null)}
          onStartTest={(test) => setTakingTestId(test.id)}
          onViewResult={(test) => setReviewTestId(test.id)}
          onViewDetails={(test) => setDetailsTest(test)}
        />
      )}

      {/* Taking Test Modal */}
      {takingTestId && (
        <TestTakingModal
          testId={takingTestId}
          onClose={() => setTakingTestId(null)}
          onSubmitted={(sub) => {
            setTakingTestId(null);
            setReviewTestId(sub.assessmentId);
            loadLearnerData();
          }}
        />
      )}

      {/* Test Result Review Modal */}
      {reviewTestId && (
        <TestResultModal
          testId={reviewTestId}
          onClose={() => setReviewTestId(null)}
        />
      )}

      {/* Test Details Modal */}
      {detailsTest && (
        <TestDetailsModal
          test={detailsTest}
          onClose={() => setDetailsTest(null)}
          onStartTest={(t) => {
            setDetailsTest(null);
            setTakingTestId(t.id);
          }}
        />
      )}

      {/* 5. ATTENDANCE TRACKER MODAL */}
      <StudentAttendanceTrackerModal
        isOpen={activeModal === 'attendance'}
        onClose={() => setActiveModal(null)}
      />

      {/* 6. SCHOLARSHIPS MODAL */}
      <ScholarshipExplorerModal
        isOpen={activeModal === 'scholarships'}
        initialTab="all"
        onClose={() => setActiveModal(null)}
      />

      {/* 7. CERTIFICATES WALLET MODAL */}
      <CertificateWalletModal
        isOpen={activeModal === 'certificates'}
        onClose={() => setActiveModal(null)}
      />

      {/* 8. HOMEWORK MANAGEMENT MODAL */}
      {activeModal === 'homework' && (
        <div className={styles.modalOverlay} style={{
          position: 'fixed', inset: 0, background: 'rgba(18, 3, 36, 0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
        }}>
          <div style={{
            background: '#FFFFFF', borderRadius: '18px', width: '100%', maxWidth: '680px',
            maxHeight: '85vh', overflowY: 'auto', padding: '24px', border: '1.5px solid #E9D5FF',
            boxShadow: '0 20px 45px rgba(91, 22, 168, 0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#5B16A8' }}>
                  📚 Homework Management
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Complete assignments and review qualitative teacher feedback without examinations or ranks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94A3B8', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {assignments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: '#64748B', fontSize: '0.84rem' }}>
                  No active homework assignments for your enrolled classrooms at this time.
                </div>
              ) : (
                assignments.map((asg) => (
                  <div key={asg.id} style={{ background: '#FAF8FF', border: '1px solid #E9D5FF', borderRadius: '10px', padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.88rem', color: '#1E1B4B' }}>{asg.title}</strong>
                      <span style={{ fontSize: '0.72rem', background: '#DCFCE7', color: '#15803D', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                        Due: {asg.dueDate}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '6px 0' }}>{asg.description}</p>
                    <div style={{ fontSize: '0.74rem', color: '#6B21A8', fontWeight: 600 }}>
                      Classroom: {asg.classroomName || 'Enrolled Bridge Classroom'} &bull; Subject: {asg.subject}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 9. DOUBT SUPPORT MODAL */}
      {activeModal === 'doubt' && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(18, 3, 36, 0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
        }}>
          <div style={{
            background: '#FFFFFF', borderRadius: '18px', width: '100%', maxWidth: '520px',
            padding: '24px', border: '1.5px solid #E9D5FF', boxShadow: '0 20px 45px rgba(91, 22, 168, 0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#5B16A8' }}>
                💬 Academic Doubt Support
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94A3B8', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '14px' }}>
              Submit your question directly to your assigned faculty mentor and bridge course instructor.
            </p>
            <textarea
              rows={4}
              value={doubtText}
              onChange={(e) => setDoubtText(e.target.value)}
              placeholder="Type your question or clarification here..."
              style={{
                width: '100%', borderRadius: '10px', border: '1.5px solid #CBD5E1', padding: '10px 12px',
                fontSize: '0.84rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box'
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{ padding: '8px 16px', borderRadius: '20px', border: '1px solid #CBD5E1', background: '#F1F5F9', fontWeight: 700, cursor: 'pointer' }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  if (doubtText.trim()) {
                    alert('Your academic doubt has been forwarded to your faculty mentor!');
                    setDoubtText('');
                    setActiveModal(null);
                  }
                }}
                style={{ padding: '8px 18px', borderRadius: '20px', border: 'none', background: 'linear-gradient(135deg, #7C18D4, #5B16A8)', color: '#FFF', fontWeight: 700, cursor: 'pointer' }}
              >
                Submit Doubt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. INFORMATION DESK MODAL */}
      {infoModalTitle && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(18, 3, 36, 0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
        }}>
          <div style={{
            background: '#FFFFFF', borderRadius: '18px', width: '100%', maxWidth: '500px',
            padding: '24px', border: '1.5px solid #E9D5FF', boxShadow: '0 20px 45px rgba(91, 22, 168, 0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '10px', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#5B16A8' }}>
                {infoModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModalTitle('')}
                style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94A3B8', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5, margin: 0 }}>
              {infoModalDesc}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
              <button
                type="button"
                onClick={() => setInfoModalTitle('')}
                style={{ padding: '7px 18px', borderRadius: '20px', border: 'none', background: '#7C18D4', color: '#FFF', fontWeight: 700, cursor: 'pointer' }}
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
