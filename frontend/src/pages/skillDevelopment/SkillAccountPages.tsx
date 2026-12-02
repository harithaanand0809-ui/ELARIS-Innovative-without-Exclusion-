import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

export const SkillProfilePage: React.FC = () => {
  const { updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualification, setQualification] = useState('');
  const [skillLevel, setSkillLevel] = useState('Beginner');
  const [trainingMode, setTrainingMode] = useState('Online Self-Paced');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [bio, setBio] = useState('');
  const [enrollments, setEnrollments] = useState<any[]>([]);

  useEffect(() => {
    skillDevelopmentService
      .getProfileAndSettings()
      .then((res) => {
        const u = res.user || {};
        const p = res.profile || {};
        setFullName(p.fullName || u.name || '');
        setEmail(p.email || u.email || '');
        setPhone(p.phone || u.phone || '');
        setQualification(p.educationalQualification || '');
        setSkillLevel(p.currentSkillLevel || 'Beginner');
        setTrainingMode(p.preferredTrainingMode || 'Online Self-Paced');
        setStateName(p.state || u.state || '');
        setDistrict(p.district || u.district || '');
        setBio(p.bio || '');
        setEnrollments(res.enrollments || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      await skillDevelopmentService.updateProfileAndSettings({
        fullName,
        phone,
        educationalQualification: qualification,
        currentSkillLevel: skillLevel,
        preferredTrainingMode: trainingMode,
        state: stateName,
        district,
        bio,
      });
      updateUser({ name: fullName, phone });
      setFeedback('Your Skill Learner Profile was updated cleanly.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className={styles.card}>Loading learner profile...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>👤 My Profile</h2>
        <p className={styles.sectionSub}>Authenticated personal information, education, skill preferences, and active enrolments.</p>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}
      {error && <div className={styles.alertError}>{error}</div>}

      <div className={styles.grid2}>
        <section className={styles.card}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Full Name</label>
              <input className={styles.input} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Registered Email (Read-only)</label>
              <input className={styles.input} value={email} disabled />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Phone</label>
              <input className={styles.input} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Educational Background</label>
              <input className={styles.input} value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. Diploma / B.E. / Class 12" />
            </div>
            <div className={styles.grid2}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Skill Level</label>
                <select className={styles.select} value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)}>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Professional Transition">Professional Transition</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Training Mode</label>
                <select className={styles.select} value={trainingMode} onChange={(e) => setTrainingMode(e.target.value)}>
                  <option value="Online Self-Paced">Online Self-Paced</option>
                  <option value="Live Mentorship">Live Mentorship</option>
                  <option value="Hybrid Practical Labs">Hybrid Practical Labs</option>
                  <option value="Apprenticeship Track">Apprenticeship Track</option>
                </select>
              </div>
            </div>
            <div className={styles.grid2}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>State</label>
                <input className={styles.input} value={stateName} onChange={(e) => setStateName(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>District</label>
                <input className={styles.input} value={district} onChange={(e) => setDistrict(e.target.value)} />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Skill Bio</label>
              <textarea className={styles.textarea} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            <button type="submit" className={styles.primaryBtn} disabled={saving}>
              {saving ? 'Saving Profile...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Enrolled Skill Courses ({enrollments.length})</h3>
          {enrollments.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: '#64748B' }}>No active enrolments recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {enrollments.map((en) => (
                <div key={en.enrollmentId} style={{ padding: '10px', borderRadius: '10px', border: '1px solid #EDE9FE', background: '#FAF8FF' }}>
                  <div style={{ fontWeight: 700, color: '#35106F', fontSize: '0.84rem' }}>{en.courseTitle}</div>
                  <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                    {en.category} &bull; {en.progressPercent}% complete ({en.status})
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export const SkillSettingsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [lang, setLang] = useState('en');
  const [notifPrefs, setNotifPrefs] = useState({
    classroomInvites: true,
    tutorUpdates: true,
    assessmentsAndCerts: true,
    jobAndSchemeAlerts: true,
  });
  const [privacyPrefs, setPrivacyPrefs] = useState({
    showProfileToTutors: true,
    showCertificatesInVerification: true,
  });

  useEffect(() => {
    skillDevelopmentService
      .getProfileAndSettings()
      .then((res) => {
        const p = res.profile || {};
        setLang(p.preferredLearningLanguage || 'en');
        if (p.notificationPreferences) setNotifPrefs(p.notificationPreferences);
        if (p.privacyPreferences) setPrivacyPrefs(p.privacyPreferences);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      await skillDevelopmentService.updateProfileAndSettings({
        preferredLearningLanguage: lang,
        notificationPreferences: notifPrefs,
        privacyPreferences: privacyPrefs,
      });
      setFeedback('Account notification, language, and privacy preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className={styles.card}>Loading settings...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>⚙️ Account Settings</h2>
        <p className={styles.sectionSub}>Manage learning language, notification alerts, and profile privacy on your existing ELARIS account.</p>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}

      <section className={styles.card}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '580px' }}>
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>Preferred Learning Language</label>
            <select className={styles.select} value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="en">English</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="kn">Kannada (ಕನ್ನಡ)</option>
              <option value="ml">Malayalam (മലയാളം)</option>
            </select>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.84rem', color: '#35106F' }}>Notification Preferences</strong>
            {[
              { key: 'classroomInvites', label: 'Public & Private Classroom invitations and schedules' },
              { key: 'tutorUpdates', label: 'Paid Tutor request acceptance, payment & scheduling updates' },
              { key: 'assessmentsAndCerts', label: 'Practice assessment results & certification updates' },
              { key: 'jobAndSchemeAlerts', label: 'NSDC Schemes & Job opportunity tracker alerts' },
            ].map((item) => (
              <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
                <input
                  type="checkbox"
                  checked={(notifPrefs as any)[item.key]}
                  onChange={(e) => setNotifPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.84rem', color: '#35106F' }}>Privacy &amp; Security Options</strong>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
              <input
                type="checkbox"
                checked={privacyPrefs.showProfileToTutors}
                onChange={(e) => setPrivacyPrefs((p) => ({ ...p, showProfileToTutors: e.target.checked }))}
              />
              <span>Share educational background with verified teachers when requesting paid tuition</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
              <input
                type="checkbox"
                checked={privacyPrefs.showCertificatesInVerification}
                onChange={(e) => setPrivacyPrefs((p) => ({ ...p, showCertificatesInVerification: e.target.checked }))}
              />
              <span>Allow public employer verification via ELARIS Certificate Verification URL</span>
            </label>
          </div>

          <button type="submit" className={styles.primaryBtn} disabled={saving}>
            {saving ? 'Saving Preferences...' : 'Save Preferences'}
          </button>
        </form>
      </section>
    </div>
  );
};
