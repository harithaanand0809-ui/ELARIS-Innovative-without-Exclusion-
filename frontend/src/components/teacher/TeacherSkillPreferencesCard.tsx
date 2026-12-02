import React, { useEffect, useState } from 'react';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';

interface TechCourseOption {
  courseId: string;
  title: string;
  subCategory: string;
  difficultyLevel: string;
  duration: string;
}

const LANGUAGE_OPTIONS = ['English', 'Tamil', 'Hindi', 'Telugu', 'Kannada', 'Malayalam'];

export const TeacherSkillPreferencesCard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [techCategories, setTechCategories] = useState<string[]>([]);
  const [techCourses, setTechCourses] = useState<TechCourseOption[]>([]);

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [offersPublic, setOffersPublic] = useState(false);
  const [offersPrivate, setOffersPrivate] = useState(false);
  const [publicFee, setPublicFee] = useState('499');
  const [privateFee, setPrivateFee] = useState('999');
  const [sessionDuration, setSessionDuration] = useState('60 mins');
  const [publicAvailability, setPublicAvailability] = useState('Mon, Wed, Fri 06:00 PM – 07:30 PM');
  const [privateAvailability, setPrivateAvailability] = useState('Tue, Thu, Sat Flexible Slots');
  const [languages, setLanguages] = useState<string[]>(['English']);

  useEffect(() => {
    skillDevelopmentService
      .getTeacherPreferences()
      .then((res) => {
        setTechCategories(res.technicalCategories || []);
        setTechCourses(res.availableTechnicalCourses || []);
        const p = res.preferences;
        if (p) {
          setSelectedCategories(p.technicalSkillCategories || []);
          setSelectedCourses(p.technicalCoursesOffered || []);
          setOffersPublic(Boolean(p.offersPublicSkillTutor));
          setOffersPrivate(Boolean(p.offersPrivateSkillTutor));
          setPublicFee(String(p.publicTeachingFee || 499));
          setPrivateFee(String(p.privateTeachingFee || 999));
          setSessionDuration(p.privateSessionDuration || '60 mins');
          setPublicAvailability(p.publicAvailability || 'Mon, Wed, Fri 06:00 PM – 07:30 PM');
          setPrivateAvailability(p.privateAvailability || 'Tue, Thu, Sat Flexible Slots');
          setLanguages(p.languages?.length ? p.languages : ['English']);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleItem = (arr: string[], val: string, setter: (next: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      await skillDevelopmentService.updateTeacherPreferences({
        offersPublicSkillTutor: offersPublic,
        offersPrivateSkillTutor: offersPrivate,
        technicalSkillCategories: selectedCategories,
        technicalCoursesOffered: selectedCourses,
        publicTeachingFee: Number(publicFee || 0),
        privateTeachingFee: Number(privateFee || 0),
        privateSessionDuration: sessionDuration,
        publicAvailability,
        privateAvailability,
        languages,
      });
      setFeedback('Paid Technical Skill Teaching preferences saved! You will appear only under your selected courses & options.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not save teaching preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1.5px solid #E9D5FF',
        borderRadius: '16px',
        padding: '20px',
        marginTop: '18px',
      }}
    >
      <h3 style={{ margin: '0 0 4px', color: '#35106F', fontSize: '1.08rem', fontWeight: 800 }}>
        ⚡ Technical Skill Courses &amp; Paid Tutor Preferences
      </h3>
      <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: '#64748B' }}>
        Select the 12 Technical Skill categories &amp; specific courses you want to teach in the Skill Development Portal, and configure separate Public &amp; Private paid teaching fees.
      </p>

      {feedback && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '10px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.82rem', fontWeight: 700 }}>
          {feedback}
        </div>
      )}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '10px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.82rem', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div>Loading skill teaching configuration...</div>
      ) : (
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <strong style={{ fontSize: '0.84rem', color: '#35106F' }}>1. Select Technical Skill Categories ({selectedCategories.length}/12)</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
              {techCategories.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleItem(selectedCategories, cat, setSelectedCategories)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '9999px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: active ? '1px solid #5B16A8' : '1px solid #DDD6FE',
                      background: active ? '#5B16A8' : '#FAF8FF',
                      color: active ? '#FFFFFF' : '#35106F',
                    }}
                  >
                    {active ? '✓ ' : ''}{cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <strong style={{ fontSize: '0.84rem', color: '#35106F' }}>2. Select Individual Courses Offered ({selectedCourses.length})</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '6px', marginTop: '8px' }}>
              {techCourses.map((c) => {
                const checked = selectedCourses.includes(c.courseId);
                return (
                  <label
                    key={c.courseId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: '1px solid #EDE9FE',
                      background: checked ? '#F5F3FF' : '#FFFFFF',
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(selectedCourses, c.courseId, setSelectedCourses)}
                    />
                    <span>
                      <strong>{c.title}</strong> ({c.subCategory})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '12px' }}>
            {/* Public Paid Teaching Box */}
            <div style={{ border: '1px solid #DDD6FE', borderRadius: '12px', padding: '12px', background: '#FAF8FF' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: '#35106F', fontSize: '0.88rem' }}>
                <input type="checkbox" checked={offersPublic} onChange={(e) => setOffersPublic(e.target.checked)} />
                <span>Enable Public Tutor (Paid Teaching)</span>
              </label>
              <div style={{ marginTop: '8px', display: 'grid', gap: '6px', fontSize: '0.78rem' }}>
                <label>
                  Public Teaching Fee (INR ₹)
                  <input
                    type="number"
                    min={0}
                    value={publicFee}
                    onChange={(e) => setPublicFee(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '8px', border: '1px solid #DDD6FE', marginTop: '3px' }}
                  />
                </label>
                <label>
                  Public Cohort Availability
                  <input
                    type="text"
                    value={publicAvailability}
                    onChange={(e) => setPublicAvailability(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '8px', border: '1px solid #DDD6FE', marginTop: '3px' }}
                  />
                </label>
              </div>
            </div>

            {/* Private Paid Teaching Box */}
            <div style={{ border: '1px solid #FDBA74', borderRadius: '12px', padding: '12px', background: '#FFF7ED' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: '#9A3412', fontSize: '0.88rem' }}>
                <input type="checkbox" checked={offersPrivate} onChange={(e) => setOffersPrivate(e.target.checked)} />
                <span>Enable Private Tutor (Paid 1-on-1 Teaching)</span>
              </label>
              <div style={{ marginTop: '8px', display: 'grid', gap: '6px', fontSize: '0.78rem' }}>
                <label>
                  Private Teaching Fee (INR ₹)
                  <input
                    type="number"
                    min={0}
                    value={privateFee}
                    onChange={(e) => setPrivateFee(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FDBA74', marginTop: '3px' }}
                  />
                </label>
                <label>
                  Private Session Duration &amp; Availability
                  <input
                    type="text"
                    value={privateAvailability}
                    onChange={(e) => setPrivateAvailability(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FDBA74', marginTop: '3px' }}
                  />
                </label>
                <label>
                  Session Duration
                  <input
                    type="text"
                    value={sessionDuration}
                    onChange={(e) => setSessionDuration(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FDBA74', marginTop: '3px' }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <strong style={{ fontSize: '0.82rem', color: '#35106F' }}>Teaching Languages: </strong>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleItem(languages, lang, setLanguages)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: '1px solid #DDD6FE',
                      background: active ? '#EA580C' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#475569',
                    }}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={saving}
              style={{
                background: 'linear-gradient(135deg, #5B16A8 0%, #EA580C 100%)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '9px 18px',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              {saving ? 'Saving Preferences...' : 'Save Technical Skill Teaching Preferences'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
