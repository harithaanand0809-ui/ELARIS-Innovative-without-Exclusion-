import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

interface SummaryProgress {
  overallProgress: number;
  completedCourses: number;
  earnedCertifications: number;
  coursesInProgress: number;
  enrolledCourses: number;
  assessmentsCompleted: number;
  jobApplications: number;
}

const TIME_FILTERS = [
  { key: 'month', label: 'This Month' },
  { key: '3months', label: 'Last 3 Months' },
  { key: 'year', label: 'This Year' },
  { key: 'all', label: 'All Time' },
];

const SKILL_GOALS = [
  {
    id: 'Learn Skills',
    icon: '🛠️',
    desc: 'Explore curated skill tracks and continue enrolled lessons.',
    route: '/skill-development/skill-courses',
    secondaryRoute: '/skill-development/my-learning',
    secondaryLabel: 'Go to My Learning',
  },
  {
    id: 'Get Certified',
    icon: '🏅',
    desc: 'Practise topic assessments and earn verified skill certificates.',
    route: '/skill-development/practice',
    secondaryRoute: '/skill-development/certifications',
    secondaryLabel: 'View Certifications',
  },
  {
    id: 'Find a Job',
    icon: '💼',
    desc: 'Discover jobs, internships & apprenticeships and track applications.',
    route: '/skill-development/jobs',
    secondaryRoute: '/skill-development/career-guidance',
    secondaryLabel: 'Open Career Guidance',
  },
  {
    id: 'Upgrade Skills',
    icon: '🚀',
    desc: 'Advance into intermediate/advanced technical tracks & assessments.',
    route: '/skill-development/upgrade-skills',
    secondaryRoute: '/skill-development/practice',
    secondaryLabel: 'Open Skill Assessments',
  },
];

export const SkillDevelopmentDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [period, setPeriod] = useState('all');
  const [selectedGoal, setSelectedGoal] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<SummaryProgress>({
    overallProgress: 0,
    completedCourses: 0,
    earnedCertifications: 0,
    coursesInProgress: 0,
    enrolledCourses: 0,
    assessmentsCompleted: 0,
    jobApplications: 0,
  });

  const loadSummary = async (selectedPeriod: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await skillDevelopmentService.getDashboardSummary(selectedPeriod);
      if (data.progress) setProgress(data.progress);
      if (data.selectedSkillGoal !== undefined) setSelectedGoal(data.selectedSkillGoal || '');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load your learning records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary(period);
  }, [period]);

  const handleGoalSelect = async (goalId: string) => {
    if (savingGoal) return;
    setSavingGoal(true);
    try {
      const res = await skillDevelopmentService.updateSkillGoal(goalId);
      setSelectedGoal(res.selectedSkillGoal || goalId);
    } catch {
      // keep previous state on error
    } finally {
      setSavingGoal(false);
    }
  };

  const activeGoalObj = SKILL_GOALS.find((g) => g.id === selectedGoal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* A. WELCOME BANNER */}
      <section className={styles.heroBanner}>
        <div>
          <span className={styles.accentPill}>Explore Skills &rarr; Learn &rarr; Practise &rarr; Get Certified &rarr; Find Employment</span>
          <h2 className={styles.heroTitle}>
            Welcome, <span>Skill Learner!</span>
          </h2>
          <p className={styles.heroSubtitle}>
            Build industry-ready skills, earn certifications and unlock better career opportunities.
          </p>
        </div>
        <img
          src="/assets/3rd dashboard elaris.png.jpeg"
          alt="Skill Development Learning Journey"
          style={{
            width: '210px',
            height: '115px',
            objectFit: 'cover',
            borderRadius: '14px',
            border: '2px solid #FDBA74',
            boxShadow: '0 6px 16px rgba(91, 22, 168, 0.14)',
          }}
        />
      </section>

      {error && <div className={styles.alertError}>{error}</div>}

      {/* B. MY PROGRESS WITH TIME FILTER */}
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h3 className={styles.sectionTitle}>My Progress</h3>
            <p className={styles.sectionSub}>Calculated live from your enrolled courses, assessments, and issued certificates.</p>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {TIME_FILTERS.map((tf) => (
              <button
                key={tf.key}
                type="button"
                className={`${styles.filterPill} ${period === tf.key ? styles.filterPillActive : ''}`}
                onClick={() => setPeriod(tf.key)}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.grid4}>
          <button type="button" className={styles.statTile} onClick={() => navigate('/skill-development/my-learning')}>
            <span className={styles.statVal}>{loading ? '...' : `${progress.overallProgress}%`}</span>
            <span className={styles.statLbl}>Overall Learning Progress</span>
          </button>
          <button type="button" className={styles.statTile} onClick={() => navigate('/skill-development/my-learning')}>
            <span className={styles.statVal}>{loading ? '...' : progress.completedCourses}</span>
            <span className={styles.statLbl}>Completed Courses</span>
          </button>
          <button type="button" className={styles.statTile} onClick={() => navigate('/skill-development/certifications')}>
            <span className={styles.statVal}>{loading ? '...' : progress.earnedCertifications}</span>
            <span className={styles.statLbl}>Earned Certifications</span>
          </button>
          <button type="button" className={styles.statTile} onClick={() => navigate('/skill-development/my-learning')}>
            <span className={styles.statVal}>{loading ? '...' : progress.coursesInProgress}</span>
            <span className={styles.statLbl}>Courses in Progress</span>
          </button>
        </div>
      </section>

      {/* C. MY SKILL PATH (4 SELECTABLE GOALS) */}
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h3 className={styles.sectionTitle}>My Skill Path</h3>
            <p className={styles.sectionSub}>Choose your goal and discover the right learning path.</p>
          </div>
          {selectedGoal && (
            <span className={styles.badgeOrange}>Selected Goal: {selectedGoal}</span>
          )}
        </div>

        <div className={styles.grid4}>
          {SKILL_GOALS.map((g) => {
            const isSelected = selectedGoal === g.id;
            return (
              <button
                key={g.id}
                type="button"
                className={`${styles.goalCard} ${isSelected ? styles.goalCardActive : ''}`}
                onClick={() => handleGoalSelect(g.id)}
                disabled={savingGoal}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '1.25rem' }}>{g.icon}</span>
                  {isSelected && <span className={styles.badgeOrange}>Active</span>}
                </div>
                <strong style={{ fontSize: '0.92rem', color: '#35106F' }}>{g.id}</strong>
                <span style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.4 }}>{g.desc}</span>
              </button>
            );
          })}
        </div>

        {activeGoalObj && (
          <div style={{ marginTop: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className={styles.primaryBtn} onClick={() => navigate(activeGoalObj.route)}>
              Open Recommended Path &rarr;
            </button>
            <button type="button" className={styles.secondaryBtn} onClick={() => navigate(activeGoalObj.secondaryRoute)}>
              {activeGoalObj.secondaryLabel}
            </button>
          </div>
        )}
      </section>

      {/* D. LEARNING SUMMARY CARDS (4 CARDS) */}
      <section className={styles.grid4}>
        <button type="button" className={styles.card} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => navigate('/skill-development/my-learning')}>
          <div style={{ fontSize: '1.3rem' }}>📚</div>
          <div style={{ fontWeight: 800, color: '#35106F', marginTop: '4px' }}>My Learning</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#EA580C', marginTop: '4px' }}>{progress.enrolledCourses}</div>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Enrolled courses</div>
        </button>

        <button type="button" className={styles.card} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => navigate('/skill-development/my-learning')}>
          <div style={{ fontSize: '1.3rem' }}>📈</div>
          <div style={{ fontWeight: 800, color: '#35106F', marginTop: '4px' }}>Learning Progress</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#5B16A8', marginTop: '4px' }}>{progress.overallProgress}%</div>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Actual completion rate</div>
        </button>

        <button type="button" className={styles.card} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => navigate('/skill-development/certifications')}>
          <div style={{ fontSize: '1.3rem' }}>🎓</div>
          <div style={{ fontWeight: 800, color: '#35106F', marginTop: '4px' }}>Certifications</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#5B16A8', marginTop: '4px' }}>{progress.earnedCertifications}</div>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Earned verified certificates</div>
        </button>

        <button type="button" className={styles.card} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => navigate('/skill-development/jobs')}>
          <div style={{ fontSize: '1.3rem' }}>📝</div>
          <div style={{ fontWeight: 800, color: '#35106F', marginTop: '4px' }}>Job Applications</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#EA580C', marginTop: '4px' }}>{progress.jobApplications}</div>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Submitted / tracked applications</div>
        </button>
      </section>

      {/* E. FOUR MAIN DASHBOARD PANELS */}
      <div className={styles.grid2}>
        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>🛠️ Skill Courses</h3>
            <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/skill-courses')}>
              Browse All &rarr;
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {['Technical Skills', 'Digital & AI Skills', 'Vocational Skills', 'Soft Skills'].map((cat) => (
              <button
                key={cat}
                type="button"
                className={styles.panelItemBtn}
                onClick={() => navigate(`/skill-development/skill-courses?category=${encodeURIComponent(cat)}`)}
              >
                <span>{cat}</span>
                <span>&rarr;</span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>🇮🇳 Government &amp; NSDC Schemes</h3>
            <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/schemes')}>
              All Schemes &rarr;
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {['NSDC Training Programmes', 'PMKVY / Skill India', 'DDU-GKY', 'NAPS Apprenticeship'].map((schemeCat) => (
              <button
                key={schemeCat}
                type="button"
                className={styles.panelItemBtn}
                onClick={() => navigate(`/skill-development/schemes?category=${encodeURIComponent(schemeCat)}`)}
              >
                <span>{schemeCat}</span>
                <span>&rarr;</span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>💼 Jobs &amp; Internships</h3>
            <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/jobs')}>
              View Opportunities &rarr;
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { label: 'Job Opportunities', type: 'Full-Time Job' },
              { label: 'Internship Opportunities', type: 'Internship' },
              { label: 'Apprenticeships', type: 'Apprenticeship' },
              { label: 'Placement Support', type: 'Placement Support' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                className={styles.panelItemBtn}
                onClick={() => navigate(`/skill-development/jobs?type=${encodeURIComponent(item.type)}`)}
              >
                <span>{item.label}</span>
                <span>&rarr;</span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>🧰 Resources &amp; Tools</h3>
            <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/resources')}>
              Open Hub &rarr;
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { label: 'E-Library', tab: 'elibrary' },
              { label: 'Learning Resources', tab: 'resources' },
              { label: 'Learning Tools', tab: 'tools' },
            ].map((item) => (
              <button
                key={item.tab}
                type="button"
                className={styles.panelItemBtn}
                onClick={() => navigate(`/skill-development/resources?tab=${item.tab}`)}
              >
                <span>{item.label}</span>
                <span>&rarr;</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
