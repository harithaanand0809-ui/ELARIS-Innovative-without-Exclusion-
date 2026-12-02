import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from '../public/PortalAuthCommon.module.css';

export const IslRegisterPage: React.FC = () => {
  const { islLearnerRegister } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    preferredCommunicationLanguage: 'Indian Sign Language (ISL)',
    islLearningExperience: 'None / First Time',
    learningLevel: 'Beginner',
    preferredLearningMode: 'Visual Interactive AI',
    state: 'Tamil Nadu',
    district: 'Tiruchirappalli',
    accessibilityPreferences: {
      highContrastVisuals: false,
      subtitlesCaptionsAlways: true,
      avatarMirrorAssistance: true,
      hapticFeedbackEnabled: false,
      customNotes: '',
    },
    termsAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setForm((prev) => ({ ...prev, [name]: checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleAccessPrefChange = (prefKey: string, val: boolean | string) => {
    setForm((prev) => ({
      ...prev,
      accessibilityPreferences: {
        ...prev.accessibilityPreferences,
        [prefKey]: val,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const fullName = form.fullName.trim();
    const dateOfBirth = form.dateOfBirth.trim();
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanPhone = form.phone.trim();
    const stateVal = form.state.trim();
    const districtVal = form.district.trim();

    if (
      !fullName ||
      !dateOfBirth ||
      !cleanEmail ||
      !cleanPhone ||
      !form.password ||
      !form.confirmPassword ||
      !form.preferredCommunicationLanguage ||
      !form.islLearningExperience ||
      !form.learningLevel ||
      !form.preferredLearningMode ||
      !stateVal ||
      !districtVal
    ) {
      setErrorMsg('Please complete all required registration fields.');
      return;
    }

    if (fullName.length < 2 || fullName.length > 100 || !/[A-Za-z\u0900-\u0D7F]/.test(fullName)) {
      setErrorMsg('Please enter a valid Full Name (at least 2 letters).');
      return;
    }

    const dobMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth);
    if (!dobMatch) {
      setErrorMsg('Please enter a valid Date of Birth.');
      return;
    }
    const [year, month, day] = [Number(dobMatch[1]), Number(dobMatch[2]), Number(dobMatch[3])];
    const parsedDob = new Date(Date.UTC(year, month - 1, day));
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (
      parsedDob.getUTCFullYear() !== year ||
      parsedDob.getUTCMonth() !== month - 1 ||
      parsedDob.getUTCDate() !== day ||
      parsedDob > todayUtc
    ) {
      setErrorMsg('Please enter a valid Date of Birth that is not in the future.');
      return;
    }
    let age = todayUtc.getUTCFullYear() - year;
    const monthDiff = todayUtc.getUTCMonth() - (month - 1);
    if (monthDiff < 0 || (monthDiff === 0 && todayUtc.getUTCDate() < day)) {
      age -= 1;
    }
    if (age < 4 || age > 110) {
      setErrorMsg('Please enter a valid Date of Birth (learner age must be between 4 and 110 years).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid Email Address.');
      return;
    }

    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (!/^[+\d\s()-]+$/.test(cleanPhone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
      setErrorMsg('Please enter a valid 10 to 15 digit Mobile Number.');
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

    if (stateVal.length < 2 || districtVal.length < 2) {
      setErrorMsg('Please enter a valid State and District.');
      return;
    }

    if (!form.termsAccepted) {
      setErrorMsg('Please accept the Terms and Accessibility guidelines to proceed.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        fullName,
        dateOfBirth,
        email: cleanEmail,
        phone: cleanPhone,
        state: stateVal,
        district: districtVal,
      };
      const res = await islLearnerRegister(payload);
      setSuccessMsg(res.message || 'Registration successful! Redirecting to ISL Learner Login...');
      setTimeout(() => {
        navigate('/isl/login', {
          state: {
            registrationSuccess:
              res.message || 'ISL Portal account created successfully! Please sign in to continue.',
            registeredEmail: cleanEmail,
          },
        });
      }, 1200);
    } catch (err: any) {
      console.error('ISL learner registration error:', err);
      setErrorMsg(err.message || 'Registration failed. Please verify your details and try again.');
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
              'linear-gradient(135deg, rgba(53, 16, 111, 0.94) 0%, rgba(91, 22, 168, 0.86) 50%, rgba(18, 3, 36, 0.96) 100%), url("/assets/campus-animation.gif") center/cover no-repeat',
          }}
        >
          <div className={styles.heroTop}>
            <div className={styles.brandBadge}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.heroLogo} />
              <div className={styles.heroTagline}>Innovation Without Exclusion</div>
            </div>
            <div className={styles.portalBadge} style={{ background: 'rgba(124, 58, 237, 0.28)', borderColor: '#D8B4FE' }}>
              <span>🤟</span>
              <span>ISL Registration</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroMainTitle}>Join the ISL Visual Learning Community.</h1>
            <p className={styles.heroSubtitle}>
              Whether you are a complete beginner learning sign vocabulary, an intermediate student pursuing bilingual academics, an advanced communicator, or a returning ISL scholar, ELARIS provides full visual accessibility.
            </p>

            <div className={styles.heroFeaturesList}>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🧏</span>
                <span>Tailored for Deaf, Hard-of-Hearing, and ISL Enthusiasts</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🎥</span>
                <span>High-definition sign video lessons paired with synchronized subtitles</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🤖</span>
                <span>3D AI Gesture Avatar for continuous practice & mirror feedback</span>
              </div>
            </div>
          </div>

          <div className={styles.heroFooterNote}>
            ELARIS National Centre for Sign Language & Inclusive Education
          </div>
        </div>

        {/* RIGHT REGISTRATION FORM */}
        <div className={styles.authPanelSection}>
          <div className={styles.authCard} style={{ maxWidth: '640px' }}>
            <div className={styles.authTopBar}>
              <Link to="/isl/login" className={styles.backLink}>
                &larr; Back to ISL Login
              </Link>
              <div className={styles.portalIndicator}>
                <span className={styles.portalIconBadge} style={{ background: '#F3EEFF', color: '#5B16A8' }}>🤟</span>
                <span>ISL Portal</span>
              </div>
            </div>

            <div className={styles.authHeader}>
              <h2 className={styles.authTitle} style={{ color: '#35106F' }}>ISL Learner Registration</h2>
              <p className={styles.authSubtitle}>
                Create your visual learning profile and customize your communication preferences.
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
                    placeholder="e.g. Vignesh Waran"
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
                    max={new Date().toISOString().split('T')[0]}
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
                    placeholder="vignesh@example.com"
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

              {/* ISL Experience & Level */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Learning Level</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="learningLevel"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.learningLevel}
                    onChange={handleChange}
                  >
                    <option value="Beginner">Beginners (New to ISL / Basic Gestures)</option>
                    <option value="Intermediate">Intermediate Learners (Conversational Signs)</option>
                    <option value="Advanced">Advanced Learners (Academic & Fluent Signing)</option>
                    <option value="Returning ISL Learner">Returning ISL Learners (Refresher Course)</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>ISL Learning Experience</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="islLearningExperience"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.islLearningExperience}
                    onChange={handleChange}
                  >
                    <option value="None / First Time">None / First Time Learner</option>
                    <option value="Under 1 Year">Under 1 Year Experience</option>
                    <option value="1-3 Years">1-3 Years Experience</option>
                    <option value="Native / Fluent Signer">Native / Fluent Signer</option>
                  </select>
                </div>
              </div>

              {/* Mode & Preferred Language */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Preferred Communication Language</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="preferredCommunicationLanguage"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.preferredCommunicationLanguage}
                    onChange={handleChange}
                  >
                    <option value="Indian Sign Language (ISL)">Indian Sign Language (ISL)</option>
                    <option value="ISL with English Subtitles">ISL with English Subtitles</option>
                    <option value="ISL with Tamil Subtitles">ISL with Tamil Subtitles</option>
                    <option value="ISL with Hindi Subtitles">ISL with Hindi Subtitles</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Preferred Learning Mode</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="preferredLearningMode"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.preferredLearningMode}
                    onChange={handleChange}
                  >
                    <option value="Visual Interactive AI">Visual Interactive AI (Avatar Mirror)</option>
                    <option value="Video Sign Modules">Video Sign Modules (Deaf Educators)</option>
                    <option value="Live Deaf Educator Sessions">Live Deaf Educator Sessions</option>
                    <option value="Blended Classroom">Blended Inclusive Classroom</option>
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
                    placeholder="e.g. Tiruchirappalli"
                    value={form.district}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Accessibility Preferences (Optional) */}
              <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px 14px', marginTop: '4px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#5B16A8', marginBottom: '8px' }}>
                  ♿ Accessibility & Visual Preferences (Optional)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: '#35106F', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.accessibilityPreferences.subtitlesCaptionsAlways}
                      onChange={(e) => handleAccessPrefChange('subtitlesCaptionsAlways', e.target.checked)}
                      style={{ accentColor: '#5B16A8' }}
                    />
                    <span>Always Display Captions</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: '#35106F', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.accessibilityPreferences.avatarMirrorAssistance}
                      onChange={(e) => handleAccessPrefChange('avatarMirrorAssistance', e.target.checked)}
                      style={{ accentColor: '#5B16A8' }}
                    />
                    <span>3D Sign Avatar Mirror</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: '#35106F', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.accessibilityPreferences.highContrastVisuals}
                      onChange={(e) => handleAccessPrefChange('highContrastVisuals', e.target.checked)}
                      style={{ accentColor: '#5B16A8' }}
                    />
                    <span>High Contrast Visuals</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: '#35106F', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.accessibilityPreferences.hapticFeedbackEnabled}
                      onChange={(e) => handleAccessPrefChange('hapticFeedbackEnabled', e.target.checked)}
                      style={{ accentColor: '#5B16A8' }}
                    />
                    <span>Haptic Vibration Prompts</span>
                  </label>
                </div>
              </div>

              {/* Terms Checkbox */}
              <div className={styles.checkboxRow} style={{ marginTop: '4px' }}>
                <input
                  type="checkbox"
                  id="islTermsAccepted"
                  name="termsAccepted"
                  checked={form.termsAccepted}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="islTermsAccepted">
                  I agree to the ELARIS ISL Accessible Learning charter and visual classroom guidelines.
                </label>
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
                style={{ background: 'linear-gradient(135deg, #5B16A8 0%, #7C3AED 100%)' }}
              >
                {loading ? 'Creating Your Account...' : 'Create ISL Portal Account →'}
              </button>

              <div className={styles.toggleAuthRow}>
                <span>Already have an ISL account?</span>
                <Link to="/isl/login" className={styles.toggleAuthBtn} style={{ color: '#5B16A8' }}>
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
