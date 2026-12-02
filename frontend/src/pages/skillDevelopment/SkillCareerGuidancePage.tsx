import React, { useEffect, useState } from 'react';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

export const SkillCareerGuidancePage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [targetRole, setTargetRole] = useState('');
  const [preferredSector, setPreferredSector] = useState('');
  const [workExperienceYears, setWorkExperienceYears] = useState('0-1 Years');
  const [careerGoals, setCareerGoals] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadGuidance = () => {
    skillDevelopmentService.getCareerGuidance().then((res) => {
      setData(res);
      const cp = res.profile?.careerPreferences || {};
      setTargetRole(cp.targetRole || '');
      setPreferredSector(cp.preferredSector || '');
      setWorkExperienceYears(cp.workExperienceYears || '0-1 Years');
      setCareerGoals(cp.careerGoals || '');
    });
  };

  useEffect(() => {
    loadGuidance();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      await skillDevelopmentService.saveCareerAssessment({
        targetRole,
        preferredSector,
        workExperienceYears,
        careerGoals,
      });
      setFeedback('Career interest assessment saved and skills gap recommendations updated.');
      loadGuidance();
    } finally {
      setSaving(false);
    }
  };

  const acquiredSkills: string[] = data?.acquiredSkills || [];
  const pathways: any[] = data?.careerPathways || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>🧭 Career Guidance &amp; Readiness Planner</h2>
        <p className={styles.sectionSub}>
          Plan career paths, identify skill gaps from your actual enrolled skill records, prepare resumes/interviews, and connect with ELARIS mentors.
        </p>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}

      <div className={styles.grid2}>
        {/* Interest Assessment */}
        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Career Interest Assessment</h3>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Target Job Role</label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g. Junior Web Developer / Electrician / Data Analyst"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Preferred Sector</label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g. Software, Green Energy, Healthcare, Manufacturing"
                value={preferredSector}
                onChange={(e) => setPreferredSector(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Current Experience</label>
              <select className={styles.select} value={workExperienceYears} onChange={(e) => setWorkExperienceYears(e.target.value)}>
                <option value="Fresher (0 Years)">Fresher (0 Years)</option>
                <option value="0-1 Years">0-1 Years</option>
                <option value="1-3 Years">1-3 Years</option>
                <option value="3+ Years">3+ Years</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>90-Day Career Goal</label>
              <textarea
                className={styles.textarea}
                rows={3}
                value={careerGoals}
                onChange={(e) => setCareerGoals(e.target.value)}
                placeholder="Describe target skills, certifications, or roles..."
              />
            </div>
            <button type="submit" className={styles.primaryBtn} disabled={saving}>
              {saving ? 'Saving...' : 'Save Career Assessment'}
            </button>
          </form>
        </section>

        {/* Skills Gap + Interview/Resume Checklist */}
        <section className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 className={styles.sectionTitle}>Skills Gap &amp; Resume / Interview Guidance</h3>
          <div style={{ fontSize: '0.82rem', color: '#334155' }}>
            <strong>Recorded Skill Areas ({acquiredSkills.length}):</strong>{' '}
            {acquiredSkills.length > 0 ? acquiredSkills.join(', ') : 'Enrol in Skill Courses to populate active skills.'}
          </div>
          <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '10px', padding: '12px', fontSize: '0.8rem', color: '#475569' }}>
            <strong style={{ color: '#35106F' }}>Resume &amp; Interview Preparation Tips</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
              <li>Highlight real completed projects and verified practical skills first.</li>
              <li>Use the STAR framework (Situation, Task, Action, Result) to explain project work.</li>
              <li>Verify any certification IDs through ELARIS Verify Certificate before adding links.</li>
            </ul>
          </div>
          <div>
            <strong style={{ fontSize: '0.82rem', color: '#35106F' }}>Available Academic &amp; Career Mentors ({data?.mentors?.length || 0})</strong>
            <div style={{ display: 'grid', gap: '6px', marginTop: '6px' }}>
              {(data?.mentors || []).map((m: any) => (
                <div key={m.userId} style={{ padding: '8px 10px', border: '1px solid #EDE9FE', borderRadius: '8px', fontSize: '0.78rem' }}>
                  <strong>{m.name}</strong> &bull; {m.department} ({m.institution})
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Career Roadmap Suggestions */}
      <section className={styles.card}>
        <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Suggested Career Roadmaps ({pathways.length})</h3>
        <div className={styles.grid3}>
          {pathways.slice(0, 6).map((p) => {
            const reqSkills: string[] = p.coreSkills || p.technicalSkills || [];
            const missing = reqSkills.filter(
              (s) => !acquiredSkills.some((a) => a.toLowerCase().includes(s.toLowerCase()))
            );
            return (
              <article key={p.careerId} className={styles.card} style={{ background: '#FAF8FF' }}>
                <span className={styles.badgePurple}>{p.careerType}</span>
                <h4 style={{ margin: '6px 0 4px', color: '#35106F', fontSize: '0.92rem' }}>{p.title}</h4>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569' }}>{p.shortDescription}</p>
                <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#9A3412' }}>
                  <strong>Suggested Skills to Build:</strong> {missing.slice(0, 4).join(', ') || 'Well aligned!'}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
