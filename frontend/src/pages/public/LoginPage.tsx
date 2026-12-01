import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from './LoginPage.module.css';

export const LoginPage: React.FC = () => {
  const {
    studentLogin,
    teacherLogin,
    adminLogin,
    studentRegister,
    teacherRegister,
    forgotPassword,
  } = useAuth();
  const { lang, setLanguage, t, languages, speakText } = useI18n();
  const navigate = useNavigate();

  // Active Role Tab: 'student' | 'teacher' | 'admin' | 'returning_learner'
  const [activeTab, setActiveTab] = useState<'student' | 'teacher' | 'admin' | 'returning_learner'>('student');

  // Mode: 'login' | 'register' (Only available for student & teacher)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Shared Login Credentials
  const [loginIdentifier, setLoginIdentifier] = useState('janushree.cs@elaris.edu');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Student Registration State
  const [stdForm, setStdForm] = useState({
    name: '',
    studentId: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: 'Computer Science and Engineering',
    yearOfStudy: '1st Year',
    phone: '',
  });

  // Teacher Registration State
  const [tchForm, setTchForm] = useState({
    name: '',
    employeeId: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: 'Computer Science and Engineering',
    designation: 'Assistant Professor',
    phone: '',
  });

  // UI States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Language Menu & Forgot Password Modal
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotResult, setForgotResult] = useState<string | null>(null);

  const filteredLanguages = languages.filter(
    (l) =>
      l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(langSearch.toLowerCase())
  );
  const currentLangMeta = languages.find((l) => l.code === lang) || languages[0];

  // Tab switch handler with sensible defaults
  const handleTabChange = (tab: 'student' | 'teacher' | 'admin' | 'returning_learner') => {
    setActiveTab(tab);
    setAuthMode('login');
    setErrorMsg('');
    setSuccessMsg('');

    if (tab === 'student') {
      setLoginIdentifier('janushree.cs@elaris.edu');
      setLoginPassword('password123');
    } else if (tab === 'teacher') {
      setLoginIdentifier('anitha.cse@elaris.edu');
      setLoginPassword('password123');
    } else if (tab === 'admin') {
      setLoginIdentifier('admin@elaris.edu');
      setLoginPassword('password123');
    }
  };

  // Submit Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!loginIdentifier.trim()) {
      setErrorMsg(t('errIdentifierRequired', 'Please enter your registered email, username, or ID.'));
      return;
    }
    if (!loginPassword.trim()) {
      setErrorMsg(t('errPasswordRequired', 'Please enter your account password.'));
      return;
    }

    setLoading(true);
    try {
      const payload = {
        emailOrPhone: loginIdentifier.trim(),
        password: loginPassword,
        rememberMe,
      };

      if (activeTab === 'student') {
        await studentLogin(payload);
        navigate('/student/dashboard');
      } else if (activeTab === 'teacher') {
        await teacherLogin(payload);
        navigate('/teacher/dashboard');
      } else if (activeTab === 'admin') {
        await adminLogin(payload);
        navigate('/admin/dashboard');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setErrorMsg(err.message || t('errInvalidCredentials', 'Invalid credentials. Please verify your role and details.'));
    } finally {
      setLoading(false);
    }
  };

  // Submit Student Registration
  const handleStudentRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!stdForm.name || !stdForm.studentId || !stdForm.email || !stdForm.password || !stdForm.confirmPassword || !stdForm.phone) {
      setErrorMsg(t('errAllFieldsRequired', 'All registration fields are required.'));
      return;
    }

    if (stdForm.password !== stdForm.confirmPassword) {
      setErrorMsg(t('errPasswordsMismatch', 'Passwords do not match.'));
      return;
    }

    if (stdForm.password.length < 6) {
      setErrorMsg(t('errPasswordLength', 'Password must be at least 6 characters long.'));
      return;
    }

    setLoading(true);
    try {
      const res = await studentRegister(stdForm);
      setSuccessMsg(res.message);
      setTimeout(() => {
        navigate('/student/dashboard');
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || t('errStudentRegFailed', 'Student registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  // Submit Teacher Registration
  const handleTeacherRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!tchForm.name || !tchForm.employeeId || !tchForm.email || !tchForm.password || !tchForm.confirmPassword || !tchForm.phone) {
      setErrorMsg(t('errAllFieldsRequired', 'All registration fields are required.'));
      return;
    }

    if (tchForm.password !== tchForm.confirmPassword) {
      setErrorMsg(t('errPasswordsMismatch', 'Passwords do not match.'));
      return;
    }

    if (tchForm.password.length < 6) {
      setErrorMsg(t('errPasswordLength', 'Password must be at least 6 characters long.'));
      return;
    }

    setLoading(true);
    try {
      const res = await teacherRegister(tchForm);
      setSuccessMsg(res.message || t('msgTeacherPending', 'Application submitted for administrative verification.'));
      // Switch back to login with notice
      setTimeout(() => {
        setAuthMode('login');
      }, 2500);
    } catch (err: any) {
      setErrorMsg(err.message || t('errTeacherRegFailed', 'Teacher registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    try {
      const res = await forgotPassword(forgotEmail.trim());
      setForgotResult(res.message || t('resetSent', 'Reset link sent! Check your inbox.'));
      setTimeout(() => {
        setForgotModalOpen(false);
        setForgotResult(null);
        setForgotEmail('');
      }, 3500);
    } catch (err: any) {
      setForgotResult(t('resetError', 'Error requesting password reset link.'));
    }
  };

  return (
    <div className={styles.loginPageContainer}>
      <SwitcherBar />

      <div className={styles.splitWrapper}>
        {/* LEFT 60% CAMPUS HERO SECTION */}
        <div className={styles.campusHeroSection}>
          <div className={styles.campusBgOverlay} />

          <div className={styles.campusContent}>
            <div className={styles.brandBadge}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.heroLogo} />
              <div className={styles.heroTagline}>{t('tagline', 'Innovation Without Exclusion')}</div>
            </div>

            <div className={styles.heroTextGroup}>
              <h1 className={styles.heroMainTitle}>
                {t('welcome', 'Welcome to ELARIS')}
              </h1>
              <p className={styles.heroSubtitle}>
                {t('subtitle', 'Your Journey Towards Inclusive Learning Begins Here.')}
              </p>

              <div className={styles.heroFeaturesPills}>
                <span className={styles.featurePill}>{t('featureInclusiveClassrooms', '🎓 Inclusive Classrooms')}</span>
                <span className={styles.featurePill}>{t('featureExpertFaculty', '👩‍🏫 Expert Faculty')}</span>
                <span className={styles.featurePill}>{t('featureCentralGovernance', '🛡️ Central Governance')}</span>
                <span className={styles.featurePill}>{t('featureWelfareAccess', '🤝 Welfare & BPL Access')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 40% AUTH CARD SECTION */}
        <div className={styles.authPanelSection}>
          <div className={styles.authCard}>
            {/* Top Language Bar */}
            <div className={styles.langSelectorRow}>
              <div className={styles.langDropdownWrap}>
                <button
                  type="button"
                  className={styles.langButton}
                  onClick={() => setLangMenuOpen(!langMenuOpen)}
                  title={t('selectLang', 'Select Interface Language')}
                >
                  <span className={styles.globeIcon}>🌐</span>
                  <span>{currentLangMeta.nativeName} ({currentLangMeta.name})</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {langMenuOpen && (
                  <div className={styles.langMenuDropdown}>
                    <input
                      type="text"
                      className={styles.langSearchInput}
                      placeholder={t('searchLang', 'Search language...')}
                      value={langSearch}
                      onChange={(e) => setLangSearch(e.target.value)}
                      autoFocus
                    />
                    <div className={styles.langListScroll}>
                      {filteredLanguages.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          className={`${styles.langOption} ${l.code === lang ? styles.langOptionActive : ''}`}
                          onClick={() => {
                            setLanguage(l.code);
                            setLangMenuOpen(false);
                            speakText(l.nativeName);
                          }}
                        >
                          <span className={styles.langNative}>{l.nativeName}</span>
                          <span className={styles.langEnglish}>{l.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                className={styles.speakBtn}
                title={t('listenWelcome', 'Listen to Welcome')}
                onClick={() => speakText(t('welcomeAudioText', 'Welcome to ELARIS Institutional Portal'))}
              >
                🔊
              </button>
            </div>

            {/* PORTAL SELECTION CARDS GRID (6 TILES: Student, Teacher, Admin, Returning Learner, Skill Dev, ISL) */}
            <div className={styles.portalCardsGrid} role="tablist" aria-label="ELARIS Portals">
              {/* Card 1: Student Portal */}
              <div
                role="tab"
                tabIndex={0}
                aria-selected={activeTab === 'student'}
                className={`${styles.portalCard} ${activeTab === 'student' ? styles.portalCardActive : ''}`}
                onClick={() => handleTabChange('student')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTabChange('student');
                  }
                }}
              >
                <div className={styles.portalCardIcon}>🎓</div>
                <div className={styles.portalCardContent}>
                  <span className={styles.portalCardTitle}>Student Portal</span>
                  <span className={styles.portalCardSub}>Learn &bull; Attend &bull; Grow</span>
                </div>
              </div>

              {/* Card 2: Teacher Portal */}
              <div
                role="tab"
                tabIndex={0}
                aria-selected={activeTab === 'teacher'}
                className={`${styles.portalCard} ${activeTab === 'teacher' ? styles.portalCardActive : ''}`}
                onClick={() => handleTabChange('teacher')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTabChange('teacher');
                  }
                }}
              >
                <div className={styles.portalCardIcon}>👩‍🏫</div>
                <div className={styles.portalCardContent}>
                  <span className={styles.portalCardTitle}>Teacher Portal</span>
                  <span className={styles.portalCardSub}>Teach &bull; Guide &bull; Mentor</span>
                </div>
              </div>

              {/* Card 3: Admin Portal */}
              <div
                role="tab"
                tabIndex={0}
                aria-selected={activeTab === 'admin'}
                className={`${styles.portalCard} ${activeTab === 'admin' ? styles.portalCardActive : ''}`}
                onClick={() => handleTabChange('admin')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTabChange('admin');
                  }
                }}
              >
                <div className={styles.portalCardIcon}>🛡️</div>
                <div className={styles.portalCardContent}>
                  <span className={styles.portalCardTitle}>Admin Portal</span>
                  <span className={styles.portalCardSub}>Govern &bull; Oversee &bull; Control</span>
                </div>
              </div>

              {/* Card 4: Returning Learner */}
              <div
                role="tab"
                tabIndex={0}
                aria-selected={false}
                className={styles.portalCard}
                onClick={() => navigate('/returning-learner/login')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate('/returning-learner/login');
                  }
                }}
              >
                <div className={styles.portalCardIcon}>🎓</div>
                <div className={styles.portalCardContent}>
                  <span className={styles.portalCardTitle}>Returning Learner</span>
                  <span className={styles.portalCardSub}>Resume Your Education &bull; Rebuild Your Future</span>
                </div>
              </div>

              {/* Card 5: Skill Development */}
              <div
                role="tab"
                tabIndex={0}
                aria-selected={false}
                className={styles.portalCard}
                onClick={() => navigate('/skill-development/login')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate('/skill-development/login');
                  }
                }}
              >
                <div className={styles.portalCardIcon}>⚡</div>
                <div className={styles.portalCardContent}>
                  <span className={styles.portalCardTitle}>Skill Development</span>
                  <span className={styles.portalCardSub}>Practical Skills &bull; Career Pathways</span>
                </div>
              </div>

              {/* Card 6: ISL Portal */}
              <div
                role="tab"
                tabIndex={0}
                aria-selected={false}
                className={styles.portalCard}
                onClick={() => navigate('/isl/login')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate('/isl/login');
                  }
                }}
              >
                <div className={styles.portalCardIcon}>🤟</div>
                <div className={styles.portalCardContent}>
                  <span className={styles.portalCardTitle}>ISL Portal</span>
                  <span className={styles.portalCardSub}>Indian Sign Language &bull; Visual Learning</span>
                </div>
              </div>
            </div>

            {/* CARD TITLE & SUBTITLE */}
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                {activeTab === 'returning_learner'
                  ? 'Returning Learner'
                  : authMode === 'register'
                  ? activeTab === 'student'
                    ? t('studentRegisterTitle', 'Student Registration')
                    : t('teacherRegisterTitle', 'Teacher Registration')
                  : activeTab === 'student'
                  ? t('studentLoginTitle', 'Student Portal Login')
                  : activeTab === 'teacher'
                  ? t('teacherLoginTitle', 'Teacher Portal Login')
                  : t('adminLoginTitle', 'Central Admin Login')}
              </h2>
              <p className={styles.cardSubtitle}>
                {activeTab === 'returning_learner'
                  ? 'Resume Your Education • Rebuild Your Future'
                  : authMode === 'register'
                  ? t('registerSubtitle', 'Complete your institutional profile to enroll')
                  : activeTab === 'admin'
                  ? t('adminLoginSubtitle', 'Restricted access for authorized platform administrators')
                  : activeTab === 'teacher'
                  ? t('teacherLoginSubtitle', 'Enter your verified credentials to enter your workspace')
                  : t('studentLoginSubtitle', 'Enter your verified credentials to enter your workspace')}
              </p>
            </div>

            {/* ERROR & SUCCESS MESSAGES */}
            {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}
            {successMsg && <div className={styles.successAlert}>{successMsg}</div>}

            {/* RETURNING LEARNER DISPLAY CARD (DISPLAY-ONLY, NO SEPARATE LOGIN) */}
            {activeTab === 'returning_learner' && (
              <div className={styles.returningLearnerCardBox}>
                <div className={styles.returningHeroBadge}>
                  <span className={styles.returningLargeIcon}>🎓</span>
                  <div>
                    <h3 className={styles.returningTitle}>Returning Learner</h3>
                    <p className={styles.returningTagline}>Resume Your Education &bull; Rebuild Your Future</p>
                  </div>
                </div>

                <div className={styles.returningInfoBody}>
                  <p className={styles.returningInfoText}>
                    Empowering students who took an academic break or discontinued formal studies to resume their learning journey with dedicated bridge learning pathways and support schemes.
                  </p>

                  <div className={styles.returningFeaturesList}>
                    <div className={styles.returningFeatureItem}>
                      <span className={styles.featureBullet}>●</span>
                      <span>Access bridge courses, remedial tutorials, and self-paced study materials</span>
                    </div>
                    <div className={styles.returningFeatureItem}>
                      <span className={styles.featureBullet}>●</span>
                      <span>Eligible for re-entry educational grants and scholarship support</span>
                    </div>
                    <div className={styles.returningFeatureItem}>
                      <span className={styles.featureBullet}>●</span>
                      <span>Connect with supportive faculty mentors and inclusive classrooms</span>
                    </div>
                  </div>

                  <div className={styles.returningNotice}>
                    ℹ️ Returning learners sign in with their standard student credentials to automatically activate personalized education restart pathways.
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.returningSwitchBtn}
                  onClick={() => handleTabChange('student')}
                >
                  Sign In with Student Account &rarr;
                </button>
              </div>
            )}

            {/* 1. LOGIN FORM (SHARED STRUCTURE FOR ALL 3 ROLES) */}
            {authMode === 'login' && activeTab !== 'returning_learner' && (
              <form onSubmit={handleLoginSubmit} className={styles.authForm}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    {activeTab === 'student'
                      ? t('studentIdentifierLabel', 'Student ID / Email / Username')
                      : activeTab === 'teacher'
                      ? t('teacherIdentifierLabel', 'Employee ID / Official Email')
                      : t('adminIdentifierLabel', 'Admin ID / Directorate Email')}
                  </label>
                  <div className={styles.inputWrap}>
                    <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                    <input
                      type="text"
                      required
                      className={styles.formInput}
                      placeholder={
                        activeTab === 'student'
                          ? t('studentIdentifierPlaceholder', 'e.g. janushree.cs@elaris.edu or STU1024')
                          : activeTab === 'teacher'
                          ? t('teacherIdentifierPlaceholder', 'e.g. anitha.cse@elaris.edu or EMP2048')
                          : t('adminIdentifierPlaceholder', 'e.g. admin@elaris.edu')
                      }
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <div className={styles.passwordLabelRow}>
                    <label className={styles.formLabel}>{t('passwordLabel', 'Password')}</label>
                    <button
                      type="button"
                      className={styles.forgotLink}
                      onClick={() => setForgotModalOpen(true)}
                    >
                      {t('forgotPassword', 'Forgot Password?')}
                    </button>
                  </div>
                  <div className={styles.inputWrap}>
                    <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      className={styles.formInput}
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className={styles.togglePassBtn}
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? t('hidePassword', 'Hide password') : t('showPassword', 'Show password')}
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>
                </div>

                <div className={styles.rememberRow}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>{t('rememberMe', 'Remember my session')}</span>
                  </label>
                </div>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading
                    ? t('authenticating', 'Authenticating...')
                    : activeTab === 'student'
                    ? t('studentSignInBtn', 'Sign In to Student Dashboard →')
                    : activeTab === 'teacher'
                    ? t('teacherSignInBtn', 'Sign In to Teacher Portal →')
                    : t('adminSignInBtn', 'Access Central Administration →')}
                </button>

                {/* ROLE-SPECIFIC FOOTER ACTIONS */}
                {activeTab === 'student' && (
                  <div className={styles.toggleAuthRow}>
                    <span>{t('newStudent', 'New student?')}</span>
                    <button
                      type="button"
                      className={styles.toggleAuthBtn}
                      onClick={() => {
                        setAuthMode('register');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                    >
                      {t('createStudentAccount', 'Create Student Account')}
                    </button>
                  </div>
                )}

                {activeTab === 'teacher' && (
                  <div className={styles.toggleAuthRow}>
                    <span>{t('joiningFaculty', 'Joining faculty?')}</span>
                    <button
                      type="button"
                      className={styles.toggleAuthBtn}
                      onClick={() => {
                        setAuthMode('register');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                    >
                      {t('registerTeacherBtn', 'Register as Teacher / Instructor')}
                    </button>
                  </div>
                )}

                {activeTab === 'admin' && (
                  <div className={styles.adminNoticeBox}>
                    <div className={styles.adminNoticeTitle}>
                      <span>🔒</span>
                      <span>{t('adminNoticeTitle', 'Administrative Security Notice')}</span>
                    </div>
                    {t(
                      'adminNoticeBody',
                      'Public registration for Administrative, Moderator, or Primary Admin roles is strictly prohibited. Admin accounts are provisioned exclusively through the Primary Administrator interface.'
                    )}
                  </div>
                )}
              </form>
            )}

            {/* 2. STUDENT REGISTRATION FORM */}
            {authMode === 'register' && activeTab === 'student' && (
              <form onSubmit={handleStudentRegisterSubmit} className={styles.authForm}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('fullNameLabel', 'Full Legal Name *')}</label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder={t('fullNamePlaceholder', 'e.g. Kavitha Murugan')}
                    value={stdForm.name}
                    onChange={(e) => setStdForm({ ...stdForm, name: e.target.value })}
                  />
                </div>

                <div className={styles.formGrid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('studentIdLabel', 'Student ID / Roll No *')}</label>
                    <input
                      type="text"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('studentIdPlaceholder', 'e.g. 24CSE042')}
                      value={stdForm.studentId}
                      onChange={(e) => setStdForm({ ...stdForm, studentId: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('yearOfStudyLabel', 'Year of Study *')}</label>
                    <select
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      value={stdForm.yearOfStudy}
                      onChange={(e) => setStdForm({ ...stdForm, yearOfStudy: e.target.value })}
                    >
                      <option value="1st Year">{t('year1', '1st Year')}</option>
                      <option value="2nd Year">{t('year2', '2nd Year')}</option>
                      <option value="3rd Year">{t('year3', '3rd Year')}</option>
                      <option value="4th Year">{t('year4', '4th Year')}</option>
                    </select>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('departmentLabel', 'Department *')}</label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder={t('deptCSE', 'Computer Science and Engineering')}
                    value={stdForm.department}
                    onChange={(e) => setStdForm({ ...stdForm, department: e.target.value })}
                  />
                </div>

                <div className={styles.formGrid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('officialEmailLabel', 'Official Email *')}</label>
                    <input
                      type="email"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('emailPlaceholderStudent', 'student@elaris.edu')}
                      value={stdForm.email}
                      onChange={(e) => setStdForm({ ...stdForm, email: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('phoneLabel', 'Mobile Phone Number *')}</label>
                    <input
                      type="tel"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('phonePlaceholder', '+91 98765 43210')}
                      value={stdForm.phone}
                      onChange={(e) => setStdForm({ ...stdForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className={styles.formGrid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('setPasswordLabel', 'Set Password *')}</label>
                    <input
                      type="password"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder="••••••••"
                      value={stdForm.password}
                      onChange={(e) => setStdForm({ ...stdForm, password: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('confirmPasswordLabel', 'Confirm Password *')}</label>
                    <input
                      type="password"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder="••••••••"
                      value={stdForm.confirmPassword}
                      onChange={(e) => setStdForm({ ...stdForm, confirmPassword: e.target.value })}
                    />
                  </div>
                </div>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading ? t('registering', 'Registering...') : t('submitStudentReg', 'Create Student Account →')}
                </button>

                <div className={styles.toggleAuthRow}>
                  <span>{t('alreadyHaveAccount', 'Already have an account?')}</span>
                  <button
                    type="button"
                    className={styles.toggleAuthBtn}
                    onClick={() => {
                      setAuthMode('login');
                      setErrorMsg('');
                    }}
                  >
                    {t('backToLogin', 'Sign In')}
                  </button>
                </div>
              </form>
            )}

            {/* 3. TEACHER REGISTRATION FORM */}
            {authMode === 'register' && activeTab === 'teacher' && (
              <div>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(109, 40, 217, 0.08), rgba(124, 58, 237, 0.04))',
                  border: '1.5px solid #DDD6FE',
                  borderRadius: '14px',
                  padding: '16px',
                  marginBottom: '18px',
                  textAlign: 'left'
                }}>
                  <div style={{ fontWeight: 800, color: '#4C1D95', fontSize: '0.92rem', marginBottom: '4px' }}>
                    ✨ Dedicated Professional Teacher Registration &amp; Verification
                  </div>
                  <p style={{ fontSize: '0.78rem', color: '#6B7280', margin: '0 0 12px 0', lineHeight: 1.4 }}>
                    Choose your verified professional pathway to access dedicated 4-step credential verification:
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => navigate('/teacher/register?template=teaching_professional')}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '10px',
                        background: '#7C3AED',
                        color: '#FFFFFF',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        boxShadow: '0 4px 10px rgba(124, 58, 237, 0.25)'
                      }}
                    >
                      👩‍🏫 Teaching Professional<br />
                      <span style={{ fontSize: '0.66rem', fontWeight: 400, opacity: 0.9 }}>(B.Ed, M.Ed, D.El.Ed)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/teacher/register?template=other_degree_professional')}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '10px',
                        background: '#4C1D95',
                        color: '#FFFFFF',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        boxShadow: '0 4px 10px rgba(76, 29, 149, 0.25)'
                      }}
                    >
                      💼 Other Degree<br />
                      <span style={{ fontSize: '0.66rem', fontWeight: 400, opacity: 0.9 }}>(Engg, Science, Industry)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/teacher/register?template=intern_trainee')}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '10px',
                        background: '#0284C7',
                        color: '#FFFFFF',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        boxShadow: '0 4px 10px rgba(2, 132, 199, 0.25)'
                      }}
                    >
                      🧑‍🎓 Intern Trainee<br />
                      <span style={{ fontSize: '0.66rem', fontWeight: 400, opacity: 0.9 }}>(College Students 3-6 Mo)</span>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleTeacherRegisterSubmit} className={styles.authForm}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('fullNameLabel', 'Faculty Full Name *')}</label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder={t('fullNamePlaceholder', 'e.g. Dr. A. Ramanathan')}
                    value={tchForm.name}
                    onChange={(e) => setTchForm({ ...tchForm, name: e.target.value })}
                  />
                </div>

                <div className={styles.formGrid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('employeeIdLabel', 'Employee ID *')}</label>
                    <input
                      type="text"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('employeeIdPlaceholder', 'e.g. FAC-2048')}
                      value={tchForm.employeeId}
                      onChange={(e) => setTchForm({ ...tchForm, employeeId: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('designationLabel', 'Designation *')}</label>
                    <input
                      type="text"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('desigAsstProf', 'Assistant Professor')}
                      value={tchForm.designation}
                      onChange={(e) => setTchForm({ ...tchForm, designation: e.target.value })}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('departmentLabel', 'Department *')}</label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    style={{ paddingLeft: '14px' }}
                    placeholder={t('deptCSE', 'Computer Science and Engineering')}
                    value={tchForm.department}
                    onChange={(e) => setTchForm({ ...tchForm, department: e.target.value })}
                  />
                </div>

                <div className={styles.formGrid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('institutionalEmailLabel', 'Official Email *')}</label>
                    <input
                      type="email"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('emailPlaceholderTeacher', 'faculty@elaris.edu')}
                      value={tchForm.email}
                      onChange={(e) => setTchForm({ ...tchForm, email: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('phoneLabel', 'Mobile Phone Number *')}</label>
                    <input
                      type="tel"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder={t('phonePlaceholder', '+91 94440 12345')}
                      value={tchForm.phone}
                      onChange={(e) => setTchForm({ ...tchForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className={styles.formGrid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('setPasswordLabel', 'Set Password *')}</label>
                    <input
                      type="password"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder="••••••••"
                      value={tchForm.password}
                      onChange={(e) => setTchForm({ ...tchForm, password: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>{t('confirmPasswordLabel', 'Confirm Password *')}</label>
                    <input
                      type="password"
                      required
                      className={styles.formInput}
                      style={{ paddingLeft: '14px' }}
                      placeholder="••••••••"
                      value={tchForm.confirmPassword}
                      onChange={(e) => setTchForm({ ...tchForm, confirmPassword: e.target.value })}
                    />
                  </div>
                </div>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading ? t('registering', 'Registering...') : t('submitTeacherReg', 'Submit Faculty Application →')}
                </button>

                <div className={styles.toggleAuthRow}>
                  <span>{t('alreadyHaveAccount', 'Already have an account?')}</span>
                  <button
                    type="button"
                    className={styles.toggleAuthBtn}
                    onClick={() => {
                      setAuthMode('login');
                      setErrorMsg('');
                    }}
                  >
                    {t('backToLogin', 'Sign In')}
                  </button>
                </div>
              </form>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* FORGOT PASSWORD MODAL */}
      {forgotModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <h3>{t('forgotTitle', 'Reset Password')}</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setForgotModalOpen(false)}
              >
                &times;
              </button>
            </div>
            {forgotResult ? (
              <div className={styles.successAlert}>{forgotResult}</div>
            ) : (
              <form onSubmit={handleForgotSubmit}>
                <p className={styles.modalDesc}>
                  {t('forgotSubtitle', "Enter your registered institutional email address. We will verify your account and issue a secure reset link.")}
                </p>
                <input
                  type="email"
                  required
                  placeholder={t('forgotEmailPlaceholder', 'name@elaris.edu')}
                  className={styles.modalInput}
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => setForgotModalOpen(false)}
                  >
                    {t('backToLogin', 'Cancel')}
                  </button>
                  <button type="submit" className={styles.confirmBtn}>
                    {t('sendReset', 'Send Reset Link')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
