import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from '../public/PortalAuthCommon.module.css';

const AVAILABLE_SKILL_AREAS = [
  'Digital Skills',
  'Computer Skills',
  'Technical Skills',
  'Vocational Training',
  'Communication Skills',
  'Professional Skills',
  'Other Skills',
];

export const SkillDevelopmentRegisterPage: React.FC = () => {
  const { skillLearnerRegister } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    educationalQualification: 'Undergraduate Degree',
    currentSkillLevel: 'Beginner',
    interestedSkillAreas: ['Digital Skills', 'Technical Skills'] as string[],
    preferredTrainingMode: 'Online Self-Paced',
    preferredLearningLanguage: 'en',
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    termsAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setForm((prev) => ({ ...prev, [name]: checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSkillToggle = (area: string) => {
    setForm((prev) => {
      const exists = prev.interestedSkillAreas.includes(area);
      const updated = exists
        ? prev.interestedSkillAreas.filter((item) => item !== area)
        : [...prev.interestedSkillAreas, area];
      return { ...prev, interestedSkillAreas: updated };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (
      !form.fullName ||
      !form.dateOfBirth ||
      !form.email ||
      !form.phone ||
      !form.password ||
      !form.confirmPassword ||
      !form.educationalQualification ||
      !form.currentSkillLevel ||
      !form.preferredTrainingMode ||
      !form.preferredLearningLanguage ||
      !form.state ||
      !form.district
    ) {
      setErrorMsg('Please complete all required registration fields.');
      return;
    }

    if (form.interestedSkillAreas.length === 0) {
      setErrorMsg('Please select at least one interested skill area.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (!form.termsAccepted) {
      setErrorMsg('Please accept the Terms and Conditions to proceed.');
      return;
    }

    setLoading(true);
    try {
      const res = await skillLearnerRegister(form);
      setSuccessMsg(res.message || 'Registration successful! Opening Skill Hub...');
      setTimeout(() => {
        navigate('/skill-development/dashboard');
      }, 1200);
    } catch (err: any) {
      console.error('Skill development registration error:', err);
      setErrorMsg(err.message || 'Registration failed. An account with this email/phone may already exist.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.portalAuthContainer}>
      <SwitcherBar />

      <div className={styles.splitWrapper}>
        {/* LEFT HERO BANNER */}
        <div
          className={styles.heroSection}
          style={{
            background:
              'linear-gradient(135deg, rgba(30, 27, 75, 0.94) 0%, rgba(67, 24, 255, 0.82) 50%, rgba(15, 23, 42, 0.96) 100%), url("/assets/campus-animation.gif") center/cover no-repeat',
          }}
        >
          <div className={styles.heroTop}>
            <div className={styles.brandBadge}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.heroLogo} />
              <div className={styles.heroTagline}>Innovation Without Exclusion</div>
            </div>
            <div className={styles.portalBadge}>
              <span>⚡</span>
              <span>Skill Registration</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroMainTitle}>Upgrade Your Practical Skills.</h1>
            <p className={styles.heroSubtitle}>
              Join a vibrant community of practical builders. Choose your target domains—from web development and digital literacy to vocational trades and workplace communication—and start learning immediately.
            </p>

            <div className={styles.heroFeaturesList}>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🚀</span>
                <span>Immediate access to verified starter bootcamps & code sandboxes</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🎯</span>
                <span>Curated progression from Beginner to Job-Ready Practitioner</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>👥</span>
                <span>Peer learning groups & direct industry mentor feedback</span>
              </div>
            </div>
          </div>

          <div className={styles.heroFooterNote}>
            ELARIS Career & Vocational Enablement Ecosystem
          </div>
        </div>

        {/* RIGHT REGISTRATION FORM */}
        <div className={styles.authPanelSection}>
          <div className={styles.authCard} style={{ maxWidth: '640px' }}>
            <div className={styles.authTopBar}>
              <Link to="/skill-development/login" className={styles.backLink}>
                &larr; Back to Skill Login
              </Link>
              <div className={styles.portalIndicator}>
                <span className={styles.portalIconBadge} style={{ background: '#EDE9FE', color: '#4318FF' }}>⚡</span>
                <span>Skill Development</span>
              </div>
            </div>

            <div className={styles.authHeader}>
              <h2 className={styles.authTitle}>Skill Learner Registration</h2>
              <p className={styles.authSubtitle}>
                Tell us about your learning goals and preferred skill domains to get started.
              </p>
            </div>

            {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}
            {successMsg && <div className={styles.successAlert}>{successMsg}</div>}

            <form onSubmit={handleSubmit} className={styles.authForm}>
              {/* Personal Details */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Full Name</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Priya Natarajan"
                    value={form.fullName}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Date of Birth</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    value={form.dateOfBirth}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Email Address</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="priya@example.com"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Mobile Number</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Password Fields */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Password</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <div className={styles.inputWrap}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder="Minimum 6 characters"
                      value={form.password}
                      onChange={handleChange}
                    />
                    <button
                      type="button"
                      className={styles.togglePassBtn}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Confirm Password</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="Repeat password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Qualification & Skill Level */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Educational Qualification</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="educationalQualification"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.educationalQualification}
                    onChange={handleChange}
                  >
                    <option value="Secondary School (10th)">Secondary School (10th)</option>
                    <option value="Higher Secondary (12th)">Higher Secondary (12th)</option>
                    <option value="Diploma / ITI / Polytechnic">Diploma / ITI / Polytechnic</option>
                    <option value="Undergraduate Degree">Undergraduate Degree</option>
                    <option value="Postgraduate Degree">Postgraduate Degree</option>
                    <option value="Other / Self-Taught">Other / Self-Taught</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Current Skill Level</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="currentSkillLevel"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.currentSkillLevel}
                    onChange={handleChange}
                  >
                    <option value="Beginner">Beginner (Foundations & Basics)</option>
                    <option value="Intermediate">Intermediate (Some Practical Experience)</option>
                    <option value="Advanced">Advanced (Experienced Builder)</option>
                    <option value="Professional Transition">Professional Transition (Career Pivot)</option>
                  </select>
                </div>
              </div>

              {/* Interested Skill Areas Multi-Select Pills */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  <span>Interested Skill Areas (Select all that apply)</span>
                  <span className={styles.requiredMark}>*</span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                  {AVAILABLE_SKILL_AREAS.map((area) => {
                    const isSelected = form.interestedSkillAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => handleSkillToggle(area)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          border: isSelected ? '1.5px solid #4318FF' : '1px solid #CBD5E1',
                          background: isSelected ? '#EDE9FE' : '#F8FAFC',
                          color: isSelected ? '#4318FF' : '#475569',
                          fontWeight: isSelected ? 700 : 500,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Training Mode & Language */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Preferred Training Mode</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="preferredTrainingMode"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.preferredTrainingMode}
                    onChange={handleChange}
                  >
                    <option value="Online Self-Paced">Online Self-Paced</option>
                    <option value="Live Mentorship">Live Mentorship</option>
                    <option value="Hybrid Practical Labs">Hybrid Practical Labs</option>
                    <option value="Apprenticeship Track">Apprenticeship Track</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Preferred Learning Language</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="preferredLearningLanguage"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.preferredLearningLanguage}
                    onChange={handleChange}
                  >
                    <option value="en">English</option>
                    <option value="ta">Tamil (தமிழ்)</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="kn">Kannada (ಕನ್ನಡ)</option>
                    <option value="ml">Malayalam (മലയാളം)</option>
                  </select>
                </div>
              </div>

              {/* State & District */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>State</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="text"
                    name="state"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Tamil Nadu"
                    value={form.state}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>District</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="text"
                    name="district"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Coimbatore"
                    value={form.district}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Terms Checkbox */}
              <div className={styles.checkboxRow} style={{ marginTop: '4px' }}>
                <input
                  type="checkbox"
                  id="skillTermsAccepted"
                  name="termsAccepted"
                  checked={form.termsAccepted}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="skillTermsAccepted">
                  I agree to the ELARIS Skill Hub terms of learning, code of conduct, and micro-certification standards.
                </label>
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
                style={{ background: 'linear-gradient(135deg, #4318FF 0%, #3B82F6 100%)' }}
              >
                {loading ? 'Creating Your Account...' : 'Create Skill Development Account →'}
              </button>

              <div className={styles.toggleAuthRow}>
                <span>Already have a Skill account?</span>
                <Link to="/skill-development/login" className={styles.toggleAuthBtn} style={{ color: '#4318FF' }}>
                  Sign In Here
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
