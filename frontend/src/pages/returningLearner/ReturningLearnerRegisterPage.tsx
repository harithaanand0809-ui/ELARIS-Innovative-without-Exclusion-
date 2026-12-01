import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from '../public/PortalAuthCommon.module.css';

export const ReturningLearnerRegisterPage: React.FC = () => {
  const { returningLearnerRegister } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '',
    gender: 'Prefer not to say',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    previousEducationLevel: 'Higher Secondary (12th Grade)',
    lastCompletedClass: '11th Standard Completed',
    lastStudiedYear: '2023',
    previousInstitution: '',
    state: 'Tamil Nadu',
    district: 'Chennai',
    preferredLearningLanguage: 'en',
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
      !form.previousEducationLevel ||
      !form.lastCompletedClass ||
      !form.lastStudiedYear ||
      !form.state ||
      !form.district
    ) {
      setErrorMsg('Please complete all required registration fields.');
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
      const res = await returningLearnerRegister(form);
      setSuccessMsg(res.message || 'Registration successful! Redirecting to your dashboard...');
      setTimeout(() => {
        navigate('/returning-learner/dashboard');
      }, 1200);
    } catch (err: any) {
      console.error('Returning learner registration error:', err);
      setErrorMsg(err.message || 'Registration failed. An account with this email/phone may already exist.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.portalAuthContainer}>
      <SwitcherBar />

      <div className={styles.splitWrapper}>
        {/* LEFT HERO SECTION */}
        <div
          className={styles.heroSection}
          style={{
            background:
              'linear-gradient(135deg, rgba(46, 16, 101, 0.94) 0%, rgba(88, 28, 135, 0.88) 50%, rgba(18, 3, 36, 0.95) 100%), url("/assets/campus-animation.gif") center/cover no-repeat',
          }}
        >
          <div className={styles.heroTop}>
            <div className={styles.brandBadge}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.heroLogo} />
              <div className={styles.heroTagline}>Innovation Without Exclusion</div>
            </div>
            <div className={styles.portalBadge}>
              <span>🎓</span>
              <span>New Learner Registration</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroMainTitle}>Begin Your Academic Return.</h1>
            <p className={styles.heroSubtitle}>
              Register as a Returning Learner to seamlessly pick up where you left off. Tell us about your previous educational background, and we will formulate an accredited continuation pathway tailored to your needs.
            </p>

            <div className={styles.heroFeaturesList}>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>📝</span>
                <span>Zero complex paperwork during initial registration</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🎯</span>
                <span>Automated bridge module recommendations based on qualification</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🛡️</span>
                <span>Complete confidentiality and institutional scholarship guidance</span>
              </div>
            </div>
          </div>

          <div className={styles.heroFooterNote}>
            ELARIS Directorate for Continuing & Inclusive Education
          </div>
        </div>

        {/* RIGHT REGISTRATION FORM */}
        <div className={styles.authPanelSection}>
          <div className={styles.authCard} style={{ maxWidth: '640px' }}>
            <div className={styles.authTopBar}>
              <Link to="/returning-learner/login" className={styles.backLink}>
                &larr; Back to Learner Login
              </Link>
              <div className={styles.portalIndicator}>
                <span className={styles.portalIconBadge}>🎓</span>
                <span>Returning Learner</span>
              </div>
            </div>

            <div className={styles.authHeader}>
              <h2 className={styles.authTitle}>Returning Learner Registration</h2>
              <p className={styles.authSubtitle}>
                Fill in your past academic background to activate your resumed learning portal.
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
                    placeholder="e.g. Ramesh Kumar S"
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
                    placeholder="ramesh@example.com"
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

              {/* Educational History */}
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Previous Education Level</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <select
                    name="previousEducationLevel"
                    required
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.previousEducationLevel}
                    onChange={handleChange}
                  >
                    <option value="Middle School (Class 6-8)">Middle School (Class 6-8)</option>
                    <option value="Secondary School (10th Grade)">Secondary School (10th Grade)</option>
                    <option value="Higher Secondary (12th Grade)">Higher Secondary (12th Grade)</option>
                    <option value="Diploma / Polytechnic">Diploma / Polytechnic</option>
                    <option value="Undergraduate (Discontinued)">Undergraduate (Discontinued)</option>
                    <option value="Vocational Certification">Vocational Certification</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Last Completed Class / Qualification</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="text"
                    name="lastCompletedClass"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. 10th Standard / 1st Year B.Sc"
                    value={form.lastCompletedClass}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Last Studied Year</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <input
                    type="text"
                    name="lastStudiedYear"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. 2021"
                    value={form.lastStudiedYear}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Previous School / Institution</span>
                    <span className={styles.optionalMark}>(Optional)</span>
                  </label>
                  <input
                    type="text"
                    name="previousInstitution"
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Govt Higher Secondary School"
                    value={form.previousInstitution}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Location & Language */}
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
                    placeholder="e.g. Madurai"
                    value={form.district}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.formGridTwoCol}>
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

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <span>Gender</span>
                    <span className={styles.optionalMark}>(Optional)</span>
                  </label>
                  <select
                    name="gender"
                    className={styles.formSelect}
                    style={{ paddingLeft: '14px' }}
                    value={form.gender}
                    onChange={handleChange}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-Binary">Non-Binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              {/* Terms Checkbox */}
              <div className={styles.checkboxRow} style={{ marginTop: '4px' }}>
                <input
                  type="checkbox"
                  id="termsAccepted"
                  name="termsAccepted"
                  checked={form.termsAccepted}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="termsAccepted">
                  I confirm that the academic details provided are accurate and agree to the ELARIS Terms of Inclusive Education and Bridge Progression policies.
                </label>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Creating Your Account...' : 'Create Returning Learner Account →'}
              </button>

              <div className={styles.toggleAuthRow}>
                <span>Already have an account?</span>
                <Link to="/returning-learner/login" className={styles.toggleAuthBtn}>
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
