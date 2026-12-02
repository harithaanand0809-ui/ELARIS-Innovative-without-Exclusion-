import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

export const SkillUpgradePage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [skillLevel, setSkillLevel] = useState<string>('Beginner');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getUpgradeSkills();
      setData(res);
      setSelectedSkills(res.selectedSkillsToImprove || []);
      setSkillLevel(res.currentSkillLevel || 'Beginner');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load upgrade skill recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleSkillSelection = (sk: string) => {
    setSelectedSkills((prev) =>
      prev.includes(sk) ? prev.filter((item) => item !== sk) : [...prev, sk].slice(0, 8)
    );
  };

  const handleSaveTargets = async () => {
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await skillDevelopmentService.updateUpgradeSkills({
        skillsToImprove: selectedSkills,
        currentSkillLevel: skillLevel,
      });
      setFeedback('Updated your target improvement skills and level.');
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not save target skills.');
    } finally {
      setSaving(false);
    }
  };

  const handleOptionalEnroll = async (courseId: string, title: string) => {
    if (enrollingId) return;
    setEnrollingId(courseId);
    setError('');
    try {
      const res = await skillDevelopmentService.enrollInCourse(courseId);
      setFeedback(
        res.alreadyEnrolled
          ? `Already enrolled in "${title}".`
          : `Enrolled in "${title}". Continue lessons inside My Learning.`
      );
      loadData();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Enrollment failed.');
    } finally {
      setEnrollingId(null);
    }
  };

  if (loading) {
    return <div className={styles.card}>Loading personalized Upgrade Skills planner...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>🚀 Upgrade Skills</h2>
            <p className={styles.sectionSub}>
              Advance your existing capabilities with tailored intermediate/advanced courses, hands-on projects, and skill benchmarks.
            </p>
          </div>
          <span className={styles.badgeOrange}>Current Level: {data?.currentSkillLevel || skillLevel}</span>
        </div>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}
      {error && <div className={styles.alertError}>{error}</div>}

      {/* Current Profile & Target Skills Selection */}
      <div className={styles.grid2}>
        <section className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 className={styles.sectionTitle}>Current Skills &amp; Level</h3>
          <div style={{ fontSize: '0.82rem', color: '#475569' }}>
            <strong>Recorded Active Skills ({data?.currentSkills?.length || 0}):</strong>{' '}
            {(data?.currentSkills || []).length > 0
              ? data.currentSkills.join(', ')
              : 'Enrol in Skill Courses or select focus skills on the right to track growth.'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#35106F' }}>Skill Level:</label>
            <select
              className={styles.select}
              style={{ maxWidth: '220px' }}
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value)}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Professional Transition">Professional Transition</option>
            </select>
          </div>

          <h4 style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#35106F' }}>Suggested Next Learning Steps</h4>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.8rem', color: '#334155', display: 'grid', gap: '4px' }}>
            {(data?.suggestedNextSteps || []).map((step: string, i: number) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        </section>

        <section className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 className={styles.sectionTitle}>Select Skills to Improve (max 8)</h3>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(data?.availableSkillAreas || []).map((sk: string) => {
              const active = selectedSkills.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => toggleSkillSelection(sk)}
                  className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
                >
                  {active ? '✓ ' : '+ '}
                  {sk}
                </button>
              );
            })}
          </div>
          <div>
            <button type="button" className={styles.primaryBtn} disabled={saving} onClick={handleSaveTargets}>
              {saving ? 'Updating...' : 'Save Selected Skills & Refresh Path'}
            </button>
          </div>
        </section>
      </div>

      {/* Progress in Selected Skills */}
      <section className={styles.card}>
        <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Progress in Focus Skills</h3>
        <div className={styles.grid3}>
          {(data?.skillProgress || []).map((sp: any) => (
            <div key={sp.skill} style={{ border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px', background: '#FAF8FF' }}>
              <strong style={{ color: '#35106F', fontSize: '0.88rem' }}>{sp.skill}</strong>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px' }}>
                Enrolled: {sp.enrolledCourses} &bull; Completed: {sp.completedCourses} &bull; Progress: {sp.progressPercent}%
              </div>
              <div style={{ height: '6px', background: '#EDE9FE', borderRadius: '999px', overflow: 'hidden', marginTop: '6px' }}>
                <div style={{ width: `${sp.progressPercent}%`, height: '100%', background: 'linear-gradient(90deg, #5B16A8, #EA580C)' }} />
              </div>
              <div style={{ fontSize: '0.74rem', color: '#5B16A8', fontWeight: 700, marginTop: '6px' }}>
                Best Assessment Score: {sp.bestAssessmentScore !== null ? `${sp.bestAssessmentScore}%` : 'Not attempted yet'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Intermediate/Advanced Courses (No auto-enrollment!) */}
      <section className={styles.card}>
        <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>
          Recommended Intermediate &amp; Advanced Tracks ({data?.recommendedCourses?.length || 0})
        </h3>
        {(data?.recommendedCourses || []).length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: '#64748B' }}>
            No matching intermediate/advanced courses found for the current skill filter. Try selecting additional skill areas above.
          </div>
        ) : (
          <div className={styles.grid2}>
            {data.recommendedCourses.map((c: any) => (
              <article key={c.courseId} className={styles.card} style={{ background: '#FAF8FF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span className={styles.badgePurple}>{c.subCategory}</span>
                  <span className={styles.badgeOrange}>{c.difficultyLevel} &bull; {c.duration}</span>
                </div>
                <h4 style={{ margin: '6px 0 4px', color: '#35106F', fontSize: '0.94rem' }}>{c.title}</h4>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569' }}>{c.description}</p>
                <div style={{ fontSize: '0.75rem', color: '#334155', marginTop: '6px' }}>
                  <strong>Prerequisites:</strong> {c.prerequisites}
                </div>
                <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {c.isEnrolled ? (
                    <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/my-learning')}>
                      Continue in My Learning ({c.enrollment?.progressPercent || 0}%) &rarr;
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      disabled={enrollingId === c.courseId}
                      onClick={() => handleOptionalEnroll(c.courseId, c.title)}
                    >
                      {enrollingId === c.courseId ? 'Enrolling...' : 'Enrol in Track'}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Practical Projects & Relevant Assessments */}
      <div className={styles.grid2}>
        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Practical Upskilling Projects</h3>
          {(data?.practicalProjects || []).length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Select target skills above to view hands-on project ideas.</div>
          ) : (
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.82rem', color: '#334155', display: 'grid', gap: '6px' }}>
              {data.practicalProjects.map((proj: string, idx: number) => (
                <li key={idx}>{proj}</li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Relevant Skill Assessments</h3>
          {(data?.relevantAssessments || []).length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Open Practice &amp; Assessment to take any skill quiz.</div>
          ) : (
            <div style={{ display: 'grid', gap: '8px' }}>
              {data.relevantAssessments.map((asmt: any) => (
                <div key={asmt.assessmentId} style={{ border: '1px solid #EDE9FE', borderRadius: '10px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '0.82rem', color: '#35106F' }}>{asmt.title}</strong>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      {asmt.subject} &bull; {asmt.bestScore !== null ? `Best: ${asmt.bestScore}%` : 'Not attempted'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => navigate(`/skill-development/practice?assessmentId=${encodeURIComponent(asmt.assessmentId)}`)}
                  >
                    Practise &rarr;
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
