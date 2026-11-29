import React, { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import styles from './LearningJourneyModal.module.css';

interface LearningJourneyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'overview' | 'testResults' | 'subjectPerformance' | 'timeline' | 'insights';
}

export const LearningJourneyModal: React.FC<LearningJourneyModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'overview',
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'testResults' | 'subjectPerformance' | 'timeline' | 'insights'>(initialTab);
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<any | null>(null);

  // Filters for Progression Graph
  const [graphRange, setGraphRange] = useState<'weekly' | 'monthly' | 'semester' | 'overall'>('overall');
  const [graphSubject, setGraphSubject] = useState<string>('ALL');

  // Filters for Test Results
  const [testSearch, setTestSearch] = useState<string>('');
  const [testSubjectFilter, setTestSubjectFilter] = useState<string>('ALL');
  const [testAttemptFilter, setTestAttemptFilter] = useState<'ALL' | 'RECENT' | 'MULTI_ATTEMPT'>('ALL');

  // Selected test attempt for Detailed Question Breakdown
  const [selectedSubmission, setSelectedSubmission] = useState<any | null>(null);

  // Selected subject for detailed subject history modal
  const [selectedSubjectHistory, setSelectedSubjectHistory] = useState<string | null>(null);

  // Test Runner State (for Diagnostic test or practice assessments)
  const [testRunnerOpen, setTestRunnerOpen] = useState<boolean>(false);
  const [activeAssessment, setActiveAssessment] = useState<any | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  const [submittingTest, setSubmittingTest] = useState<boolean>(false);
  const [testResultSummary, setTestResultSummary] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchJourneyData();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setTestRunnerOpen(false);
      setSelectedSubmission(null);
      setSelectedSubjectHistory(null);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const fetchJourneyData = async () => {
    setLoading(true);
    try {
      const res = await studentService.getLearningJourney();
      setData(res);
    } catch (err) {
      console.error('Failed to load learning journey data', err);
    } finally {
      setLoading(false);
    }
  };

  // Launch Diagnostic Assessment
  const handleLaunchDiagnostic = async () => {
    try {
      const diag = await studentService.getDiagnosticAssessment();
      if (diag) {
        setActiveAssessment(diag);
        setUserAnswers({});
        setTestResultSummary(null);
        setTestRunnerOpen(true);
      } else {
        alert('Diagnostic assessment is currently being updated. Please check back shortly.');
      }
    } catch (e) {
      alert('Could not start diagnostic assessment.');
    }
  };

  // Launch any Curriculum Test
  const handleLaunchAssessment = async (assessmentId: string) => {
    try {
      const assessments = await studentService.getCurriculumAssessments();
      const target = assessments.find((a: any) => a.id === assessmentId);
      // Fetch full questions from backend
      const diag = await studentService.getDiagnosticAssessment();
      if (diag && diag.id === assessmentId) {
        setActiveAssessment(diag);
      } else {
        // Fallback or full assessment
        setActiveAssessment(target || diag);
      }
      setUserAnswers({});
      setTestResultSummary(null);
      setTestRunnerOpen(true);
    } catch (e) {
      alert('Could not load assessment.');
    }
  };

  // Submit Test from Test Runner
  const handleTestSubmit = async () => {
    if (!activeAssessment) return;
    const answeredCount = Object.keys(userAnswers).length;
    const totalQ = activeAssessment.questions ? activeAssessment.questions.length : 0;
    if (answeredCount < totalQ) {
      if (!window.confirm(`You have answered ${answeredCount} of ${totalQ} questions. Are you sure you want to submit?`)) {
        return;
      }
    }

    setSubmittingTest(true);
    try {
      const res = await studentService.submitLearningJourneyTest({
        assessmentId: activeAssessment.id,
        answers: userAnswers,
        timeTakenMinutes: activeAssessment.durationMinutes || 15,
      });

      if (res && res.success) {
        setTestResultSummary(res.submission);
        // Refresh journey data in background
        const updated = await studentService.getLearningJourney();
        setData(updated);
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to submit assessment.');
    } finally {
      setSubmittingTest(false);
    }
  };

  if (!isOpen) return null;

  const overview = data?.overview || {
    overallAcademicPerformance: null,
    totalTestsCompleted: 0,
    totalLessonsCompleted: 0,
    averageTestScore: null,
    baselineScore: null,
    performanceImprovement: null,
    milestonesAchieved: 0,
    hasBaseline: false,
  };

  const student = data?.student || {
    name: 'Student',
    studentId: '',
    department: 'Computer Science',
    institution: 'ELARIS Campus',
    joiningDate: new Date(),
    daysSinceJoining: 1,
  };

  const rawProgression = data?.progressionData || [];
  const subjectList = data?.subjectPerformance || [];
  const allTests = data?.testResults || [];
  const timeline = data?.timeline || [];
  const insights = data?.insights || [];

  // Filter Test Results
  const filteredTests = allTests.filter((t: any) => {
    if (testSubjectFilter !== 'ALL' && t.subject !== testSubjectFilter) return false;
    if (testSearch.trim()) {
      const q = testSearch.toLowerCase().trim();
      const matchName = (t.testName || '').toLowerCase().includes(q);
      const matchSub = (t.subject || '').toLowerCase().includes(q);
      if (!matchName && !matchSub) return false;
    }
    if (testAttemptFilter === 'MULTI_ATTEMPT' && (t.attemptNumber || 1) <= 1) return false;
    if (testAttemptFilter === 'RECENT') {
      const daysAgo = (Date.now() - new Date(t.submittedAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysAgo > 30) return false;
    }
    return true;
  });

  // Filter Progression Graph Data
  const filteredProgression = rawProgression.filter((p: any) => {
    if (graphSubject !== 'ALL' && p.subject !== graphSubject) return false;
    return true;
  });

  // Unique subjects for filters
  const uniqueSubjects: string[] = (Array.from(new Set(allTests.map((t: any) => t.subject))).filter(Boolean) as string[]);

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modalBox} role="dialog" aria-modal="true">
        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🚀</div>
            <div>
              <h3 className={styles.modalTitle}>
                My Learning Journey &amp; Performance Tracker
                <span className={styles.badgeDayOne}>
                  🗓 Joined: Day 1 ({new Date(student.joiningDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})
                </span>
                {overview.hasBaseline ? (
                  <span className={styles.badgeBaseline}>
                    🎯 Baseline: {overview.baselineScore}%
                  </span>
                ) : (
                  <span style={{ fontSize: '0.72rem', background: '#F59E0B', color: '#FFFFFF', padding: '3px 8px', borderRadius: '12px', fontWeight: 800 }}>
                    ⚡ Baseline Pending
                  </span>
                )}
              </h3>
              <p className={styles.modalSub}>
                Verified chronological academic history &bull; Baseline improvement tracking &bull; Actual test results &amp; milestones
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close Tracker">
            &times;
          </button>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            📊 Overview
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'testResults' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('testResults')}
          >
            📝 Test Results <span className={styles.tabCount}>{overview.totalTestsCompleted}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'subjectPerformance' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('subjectPerformance')}
          >
            📚 Subject Performance <span className={styles.tabCount}>{subjectList.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'timeline' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('timeline')}
          >
            ⏳ Learning Timeline <span className={styles.tabCount}>{timeline.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'insights' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('insights')}
          >
            💡 Academic Insights <span className={styles.tabCount}>{insights.length}</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className={styles.modalBody}>
          {loading ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: '#6B21A8' }}>
              <div style={{ fontSize: '2rem', animation: 'spin 1s infinite linear' }}>⏳</div>
              <p style={{ marginTop: '12px', fontWeight: 700 }}>Loading verified student academic records...</p>
            </div>
          ) : (
            <>
              {/* TOP PERFORMANCE OVERVIEW (Dynamically calculated strictly from actual records) */}
              <div className={styles.statsGrid}>
                {/* 1. Overall Academic Performance */}
                <div className={styles.statCard}>
                  <div className={`${styles.statValue} ${styles.colorPurple}`}>
                    {overview.overallAcademicPerformance !== null ? `${overview.overallAcademicPerformance}%` : '—'}
                  </div>
                  <div className={styles.statLabel}>Overall Performance</div>
                  <div className={styles.statSub}>
                    {overview.overallAcademicPerformance !== null ? 'Latest Verified Assessment' : 'No tests taken yet'}
                  </div>
                </div>

                {/* 2. Total Tests Completed */}
                <div className={styles.statCard}>
                  <div className={`${styles.statValue} ${styles.colorBlue}`}>
                    {overview.totalTestsCompleted}
                  </div>
                  <div className={styles.statLabel}>Tests Completed</div>
                  <div className={styles.statSub}>
                    {overview.totalTestsCompleted === 1 ? '1 Verified Attempt' : `${overview.totalTestsCompleted} Total Attempts`}
                  </div>
                </div>

                {/* 3. Total Lessons Completed */}
                <div className={styles.statCard}>
                  <div className={`${styles.statValue} ${styles.colorTeal}`}>
                    {overview.totalLessonsCompleted}
                  </div>
                  <div className={styles.statLabel}>Lessons Completed</div>
                  <div className={styles.statSub}>
                    {overview.totalLessonsCompleted === 0 ? '0 Completed' : `${overview.totalLessonsCompleted} Modules Finished`}
                  </div>
                </div>

                {/* 4. Average Test Score */}
                <div className={styles.statCard}>
                  <div className={`${styles.statValue} ${styles.colorAmber}`}>
                    {overview.averageTestScore !== null ? `${overview.averageTestScore}%` : '—'}
                  </div>
                  <div className={styles.statLabel}>Average Test Score</div>
                  <div className={styles.statSub}>
                    {overview.averageTestScore !== null ? `Across ${overview.totalTestsCompleted} tests` : 'No scores recorded'}
                  </div>
                </div>

                {/* 5. Change Since Baseline */}
                <div className={styles.statCard}>
                  <div className={`${styles.statValue} ${styles.colorGreen}`}>
                    {overview.performanceImprovement !== null ? (
                      overview.performanceImprovement > 0 ? (
                        `+${overview.performanceImprovement} pts ↗`
                      ) : overview.performanceImprovement < 0 ? (
                        `${overview.performanceImprovement} pts ↘`
                      ) : (
                        `0 pts =`
                      )
                    ) : overview.hasBaseline ? (
                      `Base: ${overview.baselineScore}%`
                    ) : (
                      'Pending'
                    )}
                  </div>
                  <div className={styles.statLabel}>Change Since Baseline</div>
                  <div className={styles.statSub}>
                    {overview.performanceImprovement !== null
                      ? `vs Day 1 Baseline (${overview.baselineScore}%)`
                      : overview.hasBaseline
                      ? 'Baseline Established'
                      : 'Requires Baseline Test'}
                  </div>
                </div>

                {/* 6. Learning Milestones Achieved */}
                <div className={styles.statCard}>
                  <div className={`${styles.statValue} ${styles.colorIndigo}`}>
                    {overview.milestonesAchieved} 🎯
                  </div>
                  <div className={styles.statLabel}>Milestones Achieved</div>
                  <div className={styles.statSub}>Official Verifiable Achievements</div>
                </div>
              </div>

              {/* EMPTY STATE BANNER (For new students who haven't completed any assessment yet) */}
              {!overview.hasBaseline && overview.totalTestsCompleted === 0 && (
                <div className={styles.emptyStateBanner}>
                  <div className={styles.emptyStateContent}>
                    <div className={styles.emptyStateIcon}>🚀</div>
                    <div>
                      <h4 className={styles.emptyStateTitle}>Your learning journey starts here!</h4>
                      <p className={styles.emptyStateSub}>
                        Complete your first assessment to establish your academic baseline. All subsequent scores and improvements will be tracked from this benchmark.
                      </p>
                    </div>
                  </div>
                  <button type="button" className={styles.btnPrimary} onClick={handleLaunchDiagnostic}>
                    🎯 Take Foundational Diagnostic Assessment
                  </button>
                </div>
              )}

              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <>
                  {/* Baseline Benchmark Summary Card */}
                  <div className={styles.baselineCard}>
                    <div className={styles.baselineLeft}>
                      <div className={styles.baselineIcon}>🎯</div>
                      <div>
                        <h4 className={styles.baselineTitle}>
                          {overview.hasBaseline ? 'Day 1 Academic Baseline Established' : 'Day 1 Baseline Benchmark Pending'}
                        </h4>
                        <p className={styles.baselineDesc}>
                          {overview.hasBaseline
                            ? `Initial benchmark established via "${overview.baselineAssessmentTitle}" on ${new Date(overview.baselineEstablishedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}. All progress metrics compare dynamically against this baseline.`
                            : 'Students establish their academic baseline by taking their first diagnostic assessment. No imaginary scores or baseline values are generated.'}
                        </p>
                      </div>
                    </div>
                    <div>
                      {overview.hasBaseline ? (
                        <div className={styles.baselineScoreBadge}>
                          <span>Baseline Score:</span>
                          <strong>{overview.baselineScore}%</strong>
                        </div>
                      ) : (
                        <button type="button" className={styles.btnPrimary} onClick={handleLaunchDiagnostic}>
                          Take Diagnostic Test →
                        </button>
                      )}
                    </div>
                  </div>

                  {/* INTERACTIVE PERFORMANCE PROGRESSION GRAPH */}
                  <div className={styles.graphContainer}>
                    <div className={styles.graphHeader}>
                      <div className={styles.graphTitleBlock}>
                        <h4>📈 Academic Performance Progression (Day 1 → Today)</h4>
                        <p>Chronological score trajectory from initial baseline assessment to present date</p>
                      </div>
                      <div className={styles.graphControls}>
                        {/* Subject Filter */}
                        <select
                          className={styles.subjectSelect}
                          value={graphSubject}
                          onChange={(e) => setGraphSubject(e.target.value)}
                        >
                          <option value="ALL">All Subjects Tracked</option>
                          {uniqueSubjects.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>

                        {/* Range Pills */}
                        <div className={styles.filterPills}>
                          <button
                            type="button"
                            className={`${styles.filterPill} ${graphRange === 'weekly' ? styles.filterPillActive : ''}`}
                            onClick={() => setGraphRange('weekly')}
                          >
                            Weekly
                          </button>
                          <button
                            type="button"
                            className={`${styles.filterPill} ${graphRange === 'monthly' ? styles.filterPillActive : ''}`}
                            onClick={() => setGraphRange('monthly')}
                          >
                            Monthly
                          </button>
                          <button
                            type="button"
                            className={`${styles.filterPill} ${graphRange === 'semester' ? styles.filterPillActive : ''}`}
                            onClick={() => setGraphRange('semester')}
                          >
                            Semester-wise
                          </button>
                          <button
                            type="button"
                            className={`${styles.filterPill} ${graphRange === 'overall' ? styles.filterPillActive : ''}`}
                            onClick={() => setGraphRange('overall')}
                          >
                            Overall Journey
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* SVG Performance Graph */}
                    {filteredProgression.length > 0 ? (
                      <div className={styles.svgGraphArea}>
                        <svg width="100%" height="255" viewBox="0 0 800 255" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                          {/* Grid Lines */}
                          {[100, 75, 50, 25, 0].map((scoreLevel) => {
                            const y = 195 - (scoreLevel / 100) * 155;
                            return (
                              <g key={scoreLevel}>
                                <line x1="40" y1={y} x2="780" y2={y} stroke="#F1F5F9" strokeWidth="1" />
                                <text x="10" y={y + 4} fill="#94A3B8" fontSize="10" fontWeight="600">{scoreLevel}%</text>
                              </g>
                            );
                          })}

                          {/* Baseline Reference Line if available */}
                          {overview.hasBaseline && (
                            <g>
                              {(() => {
                                const baseY = 195 - (overview.baselineScore / 100) * 155;
                                return (
                                  <>
                                    <line
                                      x1="40"
                                      y1={baseY}
                                      x2="780"
                                      y2={baseY}
                                      stroke="#7C18D4"
                                      strokeWidth="1.5"
                                      strokeDasharray="4 4"
                                      opacity="0.6"
                                    />
                                    <text x="700" y={baseY - 6} fill="#7C18D4" fontSize="10" fontWeight="700">
                                      Baseline ({overview.baselineScore}%)
                                    </text>
                                  </>
                                );
                              })()}
                            </g>
                          )}

                          {/* Trend Line & Data Points */}
                          {(() => {
                            const totalPoints = filteredProgression.length;
                            const coords = filteredProgression.map((p: any, idx: number) => {
                              const x = totalPoints === 1 ? 400 : 80 + (idx / (totalPoints - 1)) * 640;
                              const y = 195 - (p.score / 100) * 155;
                              return { x, y, p };
                            });

                            const pathD = coords.reduce((acc: string, curr: any, idx: number) => {
                              return idx === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
                            }, '');

                            return (
                              <>
                                {/* Fill gradient under path */}
                                {coords.length > 1 && (
                                  <path
                                    d={`${pathD} L ${coords[coords.length - 1].x} 195 L ${coords[0].x} 195 Z`}
                                    fill="url(#progressionGradient)"
                                    opacity="0.25"
                                  />
                                )}
                                <defs>
                                  <linearGradient id="progressionGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#7C18D4" />
                                    <stop offset="100%" stopColor="#FFFFFF" />
                                  </linearGradient>
                                </defs>

                                {/* Connecting Line */}
                                {coords.length > 1 && (
                                  <path d={pathD} fill="none" stroke="#7C18D4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                )}

                                {/* Individual Assessment Circles */}
                                {coords.map(({ x, y, p }: any, cIdx: number) => (
                                  <g key={p.id || cIdx}>
                                    <circle
                                      cx={x}
                                      cy={y}
                                      r="6"
                                      fill={p.isBaseline ? '#10B981' : '#7C18D4'}
                                      stroke="#FFFFFF"
                                      strokeWidth="2.5"
                                      style={{ cursor: 'pointer' }}
                                    >
                                      <title>{`${p.displayLabel || p.testName}\nSubject: ${p.subject}\nScore: ${p.score}% (${p.marksObtained}/${p.totalMarks} marks)\nDate: ${p.dateFormatted} at ${p.timeFormatted || ''}\nAttempt: #${p.attemptNumber}`}</title>
                                    </circle>
                                    <text x={x} y={y - 12} textAnchor="middle" fill="#1E293B" fontSize="11" fontWeight="800">
                                      {p.score}%
                                    </text>
                                    <text x={x} y="214" textAnchor="middle" fill="#64748B" fontSize="9" fontWeight="700">
                                      {p.dateFormatted}
                                    </text>
                                    <text x={x} y="226" textAnchor="middle" fill="#7C18D4" fontSize="8" fontWeight="600">
                                      {p.timeFormatted || `Attempt #${p.attemptNumber}`}
                                    </text>
                                    <text x={x} y="238" textAnchor="middle" fill="#94A3B8" fontSize="8" fontWeight="500">
                                      {(p.subject || '').substring(0, 16)}
                                    </text>
                                  </g>
                                ))}
                              </>
                            );
                          })()}
                        </svg>
                      </div>
                    ) : (
                      <div style={{ padding: '36px', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📊</div>
                        <h5 style={{ margin: 0, color: '#1E293B', fontWeight: 800 }}>No assessment progression data to plot yet</h5>
                        <p style={{ margin: '4px 0 14px', fontSize: '0.8rem', color: '#64748B' }}>
                          Take your first diagnostic or practice assessment to generate your personalized learning growth curve.
                        </p>
                        <button type="button" className={styles.btnPrimary} onClick={handleLaunchDiagnostic}>
                          Start Diagnostic Assessment
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Subject Highlights */}
                  {subjectList.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#1E293B' }}>
                          Subject Performance Highlights
                        </h4>
                        <button type="button" className={styles.btnSecondary} onClick={() => setActiveTab('subjectPerformance')}>
                          View All Subjects ({subjectList.length}) →
                        </button>
                      </div>
                      <div className={styles.subjectCardsGrid}>
                        {subjectList.slice(0, 3).map((s: any) => (
                          <div key={s.subject} className={styles.subjectCard}>
                            <div className={styles.subjectCardTop}>
                              <h5 className={styles.subjectName}>{s.subject}</h5>
                              <span
                                className={`${styles.subjectStatusBadge} ${
                                  s.status === 'Mastered'
                                    ? styles.badgeMastered
                                    : s.status === 'Consistent'
                                    ? styles.badgeConsistent
                                    : styles.badgePractice
                                }`}
                              >
                                {s.status}
                              </span>
                            </div>
                            <div className={styles.subjectMetricsRow}>
                              <div>
                                <div className={styles.subjectMetricVal}>{s.averageScore}%</div>
                                <div className={styles.subjectMetricLbl}>Avg Score</div>
                              </div>
                              <div>
                                <div className={styles.subjectMetricVal}>{s.testsCompleted}</div>
                                <div className={styles.subjectMetricLbl}>Tests Taken</div>
                              </div>
                              <div>
                                <div className={styles.subjectMetricVal}>
                                  {s.improvement > 0 ? `+${s.improvement}%` : `${s.improvement}%`}
                                </div>
                                <div className={styles.subjectMetricLbl}>Subject Growth</div>
                              </div>
                            </div>
                            <div className={styles.subjectAreasBlock}>
                              <strong>Focus Area:</strong> {s.areasRequiringImprovement ? s.areasRequiringImprovement[0] : 'Concepts on track'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: TEST RESULTS & HISTORY */}
              {activeTab === 'testResults' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Search and Filters Bar */}
                  <div className={styles.testFilterBar}>
                    <input
                      type="text"
                      className={styles.testSearchInput}
                      placeholder="Search by test name or subject..."
                      value={testSearch}
                      onChange={(e) => setTestSearch(e.target.value)}
                    />
                    <select
                      className={styles.subjectSelect}
                      value={testSubjectFilter}
                      onChange={(e) => setTestSubjectFilter(e.target.value)}
                    >
                      <option value="ALL">All Subjects</option>
                      {uniqueSubjects.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <div className={styles.filterPills}>
                      <button
                        type="button"
                        className={`${styles.filterPill} ${testAttemptFilter === 'ALL' ? styles.filterPillActive : ''}`}
                        onClick={() => setTestAttemptFilter('ALL')}
                      >
                        All Tests
                      </button>
                      <button
                        type="button"
                        className={`${styles.filterPill} ${testAttemptFilter === 'RECENT' ? styles.filterPillActive : ''}`}
                        onClick={() => setTestAttemptFilter('RECENT')}
                      >
                        Recent (30 Days)
                      </button>
                      <button
                        type="button"
                        className={`${styles.filterPill} ${testAttemptFilter === 'MULTI_ATTEMPT' ? styles.filterPillActive : ''}`}
                        onClick={() => setTestAttemptFilter('MULTI_ATTEMPT')}
                      >
                        Multiple Attempts Only
                      </button>
                    </div>
                  </div>

                  {/* Test Cards List */}
                  {filteredTests.length > 0 ? (
                    filteredTests.map((test: any) => (
                      <div key={test.id} className={styles.testCard}>
                        <div className={styles.testCardHeader}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                              <h4 className={styles.testTitle}>{test.testName}</h4>
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  background: test.isBaseline ? '#DCFCE7' : '#F3E8FF',
                                  color: test.isBaseline ? '#15803D' : '#6B21A8',
                                  fontWeight: 800,
                                }}
                              >
                                {test.isBaseline ? '🎯 BASELINE ASSESSMENT' : `Attempt #${test.attemptNumber}`}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  background: '#EFF6FF',
                                  color: '#1D4ED8',
                                  fontWeight: 700,
                                }}
                              >
                                {test.subject}
                              </span>
                            </div>
                            <div className={styles.testMeta}>
                              Attempt ID: <code style={{ background: '#F1F5F9', padding: '1px 5px', borderRadius: '4px', fontSize: '0.72rem' }}>{test.id}</code> &bull; Submitted on {test.dateFormatted} &bull; Status: <strong style={{ color: test.isVerified ? '#059669' : '#D97706' }}>{test.testStatus}</strong>
                            </div>
                          </div>

                          <div className={styles.testScoreBox}>
                            <span
                              className={styles.testScoreNum}
                              style={{
                                color: test.percentage !== null ? (test.percentage >= 80 ? '#059669' : test.percentage >= 60 ? '#D97706' : '#DC2626') : '#D97706',
                                fontSize: test.percentage !== null ? '1.5rem' : '1.1rem',
                              }}
                            >
                              {test.percentage !== null ? `${test.percentage}%` : 'Result Awaited'}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                              ({test.marksObtained !== null ? `${test.marksObtained} / ${test.maximumMarks} marks` : 'Under Review'})
                            </span>
                          </div>
                        </div>

                        {/* Stats Row */}
                        <div className={styles.testStatsRow}>
                          <div>
                            <span>Questions: </span>
                            <strong>{test.totalQuestions}</strong>
                          </div>
                          <div>
                            <span>Correct: </span>
                            <strong style={{ color: '#059669' }}>{test.correctAnswers}</strong>
                          </div>
                          <div>
                            <span>Incorrect: </span>
                            <strong style={{ color: '#DC2626' }}>{test.incorrectAnswers}</strong>
                          </div>
                          <div>
                            <span>Duration: </span>
                            <strong>{test.timeTakenMinutes} mins</strong>
                          </div>
                          <div style={{ flex: 1, textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className={styles.btnSecondary}
                              onClick={() => setSelectedSubmission(test)}
                            >
                              👁 View Question Breakdown
                            </button>
                            <button
                              type="button"
                              className={styles.btnSecondary}
                              style={{ background: '#FAF5FF', borderColor: '#C084FC' }}
                              onClick={() => handleLaunchAssessment(test.assessmentId)}
                            >
                              🔄 Retake Test
                            </button>
                          </div>
                        </div>

                        {/* Teacher Feedback */}
                        {test.teacherFeedback && (
                          <div style={{ fontSize: '0.74rem', background: '#F8FAFC', padding: '8px 12px', borderRadius: '8px', color: '#334155' }}>
                            <strong>Instructor Feedback:</strong> {test.teacherFeedback}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '40px', textAlign: 'center', background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '2.2rem', marginBottom: '10px' }}>📝</div>
                      <h4 style={{ margin: 0, color: '#1E293B', fontWeight: 800 }}>No test results found</h4>
                      <p style={{ margin: '6px 0 16px', fontSize: '0.8rem', color: '#64748B' }}>
                        {testSearch || testSubjectFilter !== 'ALL'
                          ? 'No assessments match the selected search and filter criteria.'
                          : 'You have not completed any tests yet. Complete your first assessment to begin your permanent record.'}
                      </p>
                      <button type="button" className={styles.btnPrimary} onClick={handleLaunchDiagnostic}>
                        Take Foundational Diagnostic Test →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: SUBJECT-WISE PERFORMANCE */}
              {activeTab === 'subjectPerformance' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                        Individual Subject Performance Cards
                      </h4>
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                        Track average test scores, completed lessons, baseline improvements, and focus areas per subject
                      </p>
                    </div>
                  </div>

                  {subjectList.length > 0 ? (
                    <div className={styles.subjectCardsGrid}>
                      {subjectList.map((s: any) => (
                        <div key={s.subject} className={styles.subjectCard}>
                          <div className={styles.subjectCardTop}>
                            <div>
                              <h5 className={styles.subjectName}>{s.subject}</h5>
                              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                                {s.testsCompleted} tests &bull; {s.lessonsCompleted} lessons
                              </div>
                            </div>
                            <span
                              className={`${styles.subjectStatusBadge} ${
                                s.status === 'Mastered'
                                  ? styles.badgeMastered
                                  : s.status === 'Consistent'
                                  ? styles.badgeConsistent
                                  : styles.badgePractice
                              }`}
                            >
                              {s.status}
                            </span>
                          </div>

                          <div className={styles.subjectMetricsRow}>
                            <div>
                              <div className={styles.subjectMetricVal}>{s.averageScore}%</div>
                              <div className={styles.subjectMetricLbl}>Avg Score</div>
                            </div>
                            <div>
                              <div className={styles.subjectMetricVal}>
                                {s.latestTestResult !== null ? `${s.latestTestResult}%` : '—'}
                              </div>
                              <div className={styles.subjectMetricLbl}>Latest Score</div>
                            </div>
                            <div>
                              <div className={styles.subjectMetricVal}>
                                {s.changeSinceBaseline !== undefined && s.changeSinceBaseline !== null
                                  ? (s.changeSinceBaseline > 0 ? `+${s.changeSinceBaseline} pts ↗` : s.changeSinceBaseline < 0 ? `${s.changeSinceBaseline} pts ↘` : '0 pts =')
                                  : (s.improvement > 0 ? `+${s.improvement}% ↗` : s.improvement < 0 ? `${s.improvement}% ↘` : '0% =')}
                              </div>
                              <div className={styles.subjectMetricLbl}>vs Baseline</div>
                            </div>
                            <div>
                              <div className={styles.subjectMetricVal} style={{ fontSize: '0.82rem' }}>
                                {s.performanceTrend || 'Consistent'}
                              </div>
                              <div className={styles.subjectMetricLbl}>Trend</div>
                            </div>
                          </div>

                          <div className={styles.subjectAreasBlock}>
                            <strong style={{ color: '#581C87' }}>Areas Requiring Practice:</strong>
                            <div style={{ marginTop: '3px' }}>
                              {s.areasRequiringImprovement && s.areasRequiringImprovement.length > 0
                                ? s.areasRequiringImprovement.join(' • ')
                                : 'All fundamental concepts verified'}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                            <button
                              type="button"
                              className={styles.btnSecondary}
                              style={{ flex: 1, justifyContent: 'center' }}
                              onClick={() => setSelectedSubjectHistory(s.subject)}
                            >
                              📜 Subject History
                            </button>
                            <button
                              type="button"
                              className={styles.btnPrimary}
                              style={{ padding: '6px 12px', fontSize: '0.74rem' }}
                              onClick={() => {
                                setTestSubjectFilter(s.subject);
                                setActiveTab('testResults');
                              }}
                            >
                              Take Subject Test →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: '40px', textAlign: 'center', background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📚</div>
                      <h4 style={{ margin: 0, color: '#1E293B', fontWeight: 800 }}>No subject performance cards available yet</h4>
                      <p style={{ margin: '4px 0 16px', fontSize: '0.8rem', color: '#64748B' }}>
                        Complete an assessment or complete your first lesson to establish subject-specific performance cards.
                      </p>
                      <button type="button" className={styles.btnPrimary} onClick={handleLaunchDiagnostic}>
                        Establish Day 1 Baseline →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: LEARNING JOURNEY TIMELINE */}
              {activeTab === 'timeline' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                        Chronological Academic Journey (Day 1 → Today)
                      </h4>
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                        Verifiable timeline recording every account activation, baseline benchmark, test score, and lesson completion
                      </p>
                    </div>
                  </div>

                  {timeline.length > 0 ? (
                    <div className={styles.timelineContainer}>
                      {timeline.map((evt: any) => (
                        <div key={evt.id} className={styles.timelineItem}>
                          <div className={styles.timelineDot}>
                            {evt.type === 'ACCOUNT_ACTIVATED' ? '🚀' : evt.type === 'DIAGNOSTIC_COMPLETED' ? '🎯' : evt.type === 'LESSON_COMPLETED' ? '📖' : evt.type === 'MILESTONE_ACHIEVED' ? '🏆' : '📝'}
                          </div>
                          <div className={styles.timelineCard}>
                            <div className={styles.timelineHeader}>
                              <span className={styles.timelineDayTag}>
                                Day {evt.dayNumber || 1}
                              </span>
                              <span className={styles.timelineDate}>
                                {new Date(evt.date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <h5 className={styles.timelineTitle}>{evt.title}</h5>
                            <p className={styles.timelineDesc}>{evt.description}</p>
                            {evt.percentage !== null && evt.percentage !== undefined && (
                              <div style={{ marginTop: '8px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 10px',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    background: evt.percentage >= 80 ? '#DCFCE7' : evt.percentage >= 60 ? '#FEF3C7' : '#FEE2E2',
                                    color: evt.percentage >= 80 ? '#15803D' : evt.percentage >= 60 ? '#B45309' : '#B91C1C',
                                  }}
                                >
                                  Score: {evt.score}/{evt.totalMarks} ({evt.percentage}%)
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
                      Timeline initializing...
                    </p>
                  )}
                </div>
              )}

              {/* TAB 5: PERSONALIZED ACADEMIC INSIGHTS */}
              {activeTab === 'insights' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                      Personalized Academic Insights &amp; Recommendations
                    </h4>
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                      Actionable intelligence derived strictly from your verified test performance and historical attempt data
                    </p>
                  </div>

                  {insights.map((ins: any, idx: number) => (
                    <div key={idx} className={styles.insightCard}>
                      <div
                        className={`${styles.insightIcon} ${
                          ins.type === 'POSITIVE'
                            ? styles.insightIconPositive
                            : ins.type === 'WARNING'
                            ? styles.insightIconWarning
                            : ins.type === 'ATTENTION'
                            ? styles.insightIconAttention
                            : styles.insightIconNeutral
                        }`}
                      >
                        {ins.icon}
                      </div>
                      <div className={styles.insightContent} style={{ flex: 1 }}>
                        <h5>{ins.title}</h5>
                        <p>{ins.message}</p>
                        {ins.action === 'TAKE_DIAGNOSTIC' && (
                          <div style={{ marginTop: '10px' }}>
                            <button type="button" className={styles.btnPrimary} onClick={handleLaunchDiagnostic}>
                              🚀 Start Diagnostic Assessment Now
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* DETAILED QUESTION BREAKDOWN MODAL */}
        {selectedSubmission && (
          <div className={styles.reviewOverlay} onClick={() => setSelectedSubmission(null)}>
            <div className={styles.reviewBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.reviewHeader}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                    {selectedSubmission.testName} &bull; Attempt #{selectedSubmission.attemptNumber}
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#64748B' }}>
                    Score: {selectedSubmission.marksObtained}/{selectedSubmission.maximumMarks} ({selectedSubmission.percentage}%) &bull; Duration: {selectedSubmission.timeTakenMinutes} mins
                  </p>
                </div>
                <button type="button" className={styles.closeBtn} style={{ color: '#1E293B', background: '#F1F5F9', border: 'none' }} onClick={() => setSelectedSubmission(null)}>
                  &times;
                </button>
              </div>
              <div className={styles.reviewBody}>
                {selectedSubmission.questionBreakdown && selectedSubmission.questionBreakdown.length > 0 ? (
                  selectedSubmission.questionBreakdown.map((q: any, qIdx: number) => (
                    <div
                      key={qIdx}
                      className={`${styles.questionReviewCard} ${q.isCorrect ? styles.qCorrect : styles.qIncorrect}`}
                    >
                      <div className={styles.qHeader}>
                        <span className={styles.qNum}>QUESTION {qIdx + 1}</span>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            color: q.isCorrect ? '#059669' : '#DC2626',
                          }}
                        >
                          {q.isCorrect ? `✓ Correct (+${q.marksAwarded} marks)` : '✗ Incorrect (0 marks)'}
                        </span>
                      </div>
                      <h5 className={styles.qText}>{q.questionText}</h5>
                      <div style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div>
                          <strong>Your Answer: </strong>
                          <span style={{ color: q.isCorrect ? '#059669' : '#DC2626', fontWeight: 600 }}>
                            {q.selectedOption}
                          </span>
                        </div>
                        {!q.isCorrect && (
                          <div>
                            <strong>Correct Answer: </strong>
                            <span style={{ color: '#059669', fontWeight: 600 }}>
                              {q.correctOption}
                            </span>
                          </div>
                        )}
                      </div>
                      {q.explanation && (
                        <div className={styles.qExplanation}>
                          <strong>Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p style={{ textAlign: 'center', color: '#64748B' }}>Detailed question logs not available for this legacy entry.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SUBJECT HISTORY MODAL */}
        {selectedSubjectHistory && (
          <div className={styles.reviewOverlay} onClick={() => setSelectedSubjectHistory(null)}>
            <div className={styles.reviewBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.reviewHeader}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                    {selectedSubjectHistory} &bull; Academic Subject History
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#64748B' }}>
                    All verified tests, attempts, and lesson completions in this subject
                  </p>
                </div>
                <button type="button" className={styles.closeBtn} style={{ color: '#1E293B', background: '#F1F5F9', border: 'none' }} onClick={() => setSelectedSubjectHistory(null)}>
                  &times;
                </button>
              </div>
              <div className={styles.reviewBody}>
                {allTests.filter((t: any) => t.subject === selectedSubjectHistory).map((t: any) => (
                  <div key={t.id} className={styles.testCard}>
                    <div className={styles.testCardHeader}>
                      <div>
                        <h5 style={{ margin: 0, fontWeight: 800, color: '#1E293B' }}>{t.testName}</h5>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                          Attempt #{t.attemptNumber} &bull; {t.dateFormatted}
                        </div>
                      </div>
                      <span style={{ fontSize: '1.2rem', fontWeight: 900, color: t.percentage >= 80 ? '#059669' : '#D97706' }}>
                        {t.percentage}%
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                      Marks: {t.marksObtained}/{t.maximumMarks} &bull; Correct: {t.correctAnswers} &bull; Incorrect: {t.incorrectAnswers}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TEST RUNNER MODAL (FOR DIAGNOSTIC OR CURRICULUM ASSESSMENTS) */}
        {testRunnerOpen && activeAssessment && (
          <div className={styles.reviewOverlay}>
            <div className={styles.reviewBox} style={{ maxWidth: '900px', height: '88vh' }}>
              <div className={styles.reviewHeader}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                    {activeAssessment.title}
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#64748B' }}>
                    Subject: {activeAssessment.subject} &bull; Duration: {activeAssessment.durationMinutes || 20} mins &bull; Total Marks: {activeAssessment.totalMarks}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  style={{ color: '#1E293B', background: '#F1F5F9', border: 'none' }}
                  onClick={() => setTestRunnerOpen(false)}
                >
                  &times;
                </button>
              </div>

              <div className={styles.reviewBody}>
                {testResultSummary ? (
                  <div style={{ padding: '24px', textAlign: 'center', background: '#FAF5FF', borderRadius: '16px', border: '1px solid #D8B4FE' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🎉</div>
                    <h3 style={{ margin: 0, color: '#581C87', fontWeight: 900 }}>
                      Assessment Submitted &amp; Verified!
                    </h3>
                    <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#7C18D4', margin: '12px 0' }}>
                      {testResultSummary.score} / {testResultSummary.totalMarks} ({testResultSummary.percentage}%)
                    </div>
                    <p style={{ fontSize: '0.84rem', color: '#6B21A8', margin: '0 0 16px' }}>
                      {testResultSummary.teacherFeedback}
                    </p>
                    {testResultSummary.isBaseline && (
                      <div style={{ background: '#DCFCE7', color: '#15803D', padding: '10px 16px', borderRadius: '10px', fontWeight: 800, fontSize: '0.82rem', marginBottom: '16px' }}>
                        🎯 Official Day 1 Academic Baseline has been permanently established at {testResultSummary.percentage}%!
                      </div>
                    )}
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={() => {
                        setTestRunnerOpen(false);
                        setTestResultSummary(null);
                        setActiveTab('overview');
                      }}
                    >
                      Return to Learning Journey →
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '10px', fontSize: '0.78rem', color: '#475569' }}>
                      <strong>Instructions: </strong>{activeAssessment.instructions || 'Answer all questions carefully. Select one best answer for each question.'}
                    </div>

                    {activeAssessment.questions && activeAssessment.questions.map((q: any, qIdx: number) => {
                      const selectedOption = userAnswers[q.id];
                      return (
                        <div key={q.id || qIdx} style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#7C18D4' }}>
                              QUESTION {qIdx + 1} OF {activeAssessment.questions.length} &bull; {q.marks || 2} MARKS
                            </span>
                            {q.topic && (
                              <span style={{ fontSize: '0.7rem', background: '#F1F5F9', color: '#475569', padding: '2px 8px', borderRadius: '4px' }}>
                                {q.topic}
                              </span>
                            )}
                          </div>
                          <h5 style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B', margin: '0 0 12px' }}>
                            {q.question}
                          </h5>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {q.options && q.options.map((opt: string, optIdx: number) => {
                              const isChecked = selectedOption === optIdx;
                              return (
                                <label
                                  key={optIdx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    border: isChecked ? '1.5px solid #7C18D4' : '1px solid #E2E8F0',
                                    background: isChecked ? '#FAF5FF' : '#FFFFFF',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem',
                                    fontWeight: isChecked ? 700 : 500,
                                    color: '#1E293B',
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name={`q-${q.id}`}
                                    checked={isChecked}
                                    onChange={() => setUserAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => setTestRunnerOpen(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        disabled={submittingTest}
                        onClick={handleTestSubmit}
                      >
                        {submittingTest ? 'Grading Assessment...' : 'Submit Assessment & Record Score →'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
