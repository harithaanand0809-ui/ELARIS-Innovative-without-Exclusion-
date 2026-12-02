import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from '../public/PortalAuthCommon.module.css';

export const SkillDevelopmentLoginPage: React.FC = () => {
  const { skillLearnerLogin, forgotPassword } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('skill.candidate@elaris.edu');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Forgot password modal
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotResult, setForgotResult] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!identifier.trim()) {
      setErrorMsg('Please enter your registered email address or mobile number.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your account password.');
      return;
    }

    setLoading(true);
    try {
      await skillLearnerLogin({
        emailOrPhone: identifier.trim(),
        password,
        rememberMe,
      });
      navigate('/skill-development/dashboard');
    } catch (err: any) {
      console.error('Skill development login error:', err);
      setErrorMsg(
        err.message || 'Invalid credentials or account is not registered under Skill Development Portal.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    try {
      const res = await forgotPassword(forgotEmail.trim());
      setForgotResult(res.message || 'Password reset link sent to your registered email.');
      setTimeout(() => {
        setForgotModalOpen(false);
        setForgotResult(null);
        setForgotEmail('');
      }, 3000);
    } catch (err: any) {
      setForgotResult('Error requesting password reset link.');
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
              'linear-gradient(135deg, rgba(53, 16, 111, 0.94) 0%, rgba(91, 22, 168, 0.88) 58%, rgba(234, 88, 12, 0.28) 100%), linear-gradient(180deg, rgba(18, 3, 36, 0.55) 0%, rgba(53, 16, 111, 0.92) 100%), url("/assets/campus-animation.gif") center/cover no-repeat',
          }}
        >
          <div className={styles.heroTop}>
            <div className={styles.brandBadge}>
              <div style={{ background: 'rgba(255, 255, 255, 0.95)', padding: '6px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', boxShadow: '0 4px 12px rgba(18, 3, 36, 0.22)' }}>
                <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.heroLogo} style={{ filter: 'none' }} />
              </div>
              <div className={styles.heroTagline} style={{ color: '#FED7AA' }}>Innovation Without Exclusion</div>
            </div>
            <div
              className={styles.portalBadge}
              style={{
                background: 'linear-gradient(135deg, rgba(91, 22, 168, 0.85) 0%, rgba(124, 24, 212, 0.85) 100%)',
                border: '1px solid #FB923C',
                color: '#FFFFFF',
              }}
            >
              <span>⚡</span>
              <span>Skill Development Portal</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroMainTitle} style={{ color: '#FFFFFF' }}>
              Master Industry Skills.<br />
              <span style={{ color: '#FED7AA' }}>Build Practical Careers.</span>
            </h1>
            <p className={styles.heroSubtitle} style={{ color: '#F3EEFF' }}>
              Empowering youth, career switchers, and ambitious learners with hands-on technical certifications, digital competencies, vocational masterclasses, and portfolio projects.
            </p>

            <div className={styles.heroFeaturesList}>
              <div
                className={styles.heroFeatureItem}
                style={{ background: 'rgba(243, 238, 255, 0.95)', border: '1px solid #D8B4FE', color: '#1E1B4B' }}
              >
                <span className={styles.featureIcon} style={{ background: '#EDE9FE', color: '#5B16A8', padding: '6px 9px', borderRadius: '10px', border: '1px solid #DDD6FE' }}>💻</span>
                <span>Job-ready digital skills: Cloud, Web, AI, Data & Design</span>
              </div>
              <div
                className={styles.heroFeatureItem}
                style={{ background: 'rgba(243, 238, 255, 0.95)', border: '1px solid #D8B4FE', color: '#1E1B4B' }}
              >
                <span className={styles.featureIcon} style={{ background: '#FFF7ED', color: '#EA580C', padding: '6px 9px', borderRadius: '10px', border: '1px solid #FDBA74' }}>🛠️</span>
                <span>Hands-on vocational labs with industry mentor code reviews</span>
              </div>
              <div
                className={styles.heroFeatureItem}
                style={{ background: 'rgba(243, 238, 255, 0.95)', border: '1px solid #D8B4FE', color: '#1E1B4B' }}
              >
                <span className={styles.featureIcon} style={{ background: '#EDE9FE', color: '#5B16A8', padding: '6px 9px', borderRadius: '10px', border: '1px solid #DDD6FE' }}>📜</span>
                <span>Recognized micro-credentials & verified digital project portfolios</span>
              </div>
            </div>
          </div>

          <div className={styles.heroFooterNote} style={{ color: '#EDE9FE' }}>
            ELARIS Practical Skills & Vocational Acceleration Hub
          </div>
        </div>

        {/* RIGHT AUTH CARD */}
        <div className={styles.authPanelSection} style={{ background: '#FAF8FF' }}>
          <div className={styles.authCard} style={{ background: '#FFFFFF', borderColor: '#E9D5FF', boxShadow: '0 12px 32px rgba(91, 22, 168, 0.1)' }}>
            <div className={styles.authTopBar}>
              <Link to="/login" className={styles.backLink}>
                &larr; Back to Portal Selection
              </Link>
              <div className={styles.portalIndicator} style={{ color: '#35106F' }}>
                <span className={styles.portalIconBadge} style={{ background: '#F3EEFF', color: '#5B16A8', border: '1px solid #FDBA74' }}>⚡</span>
                <span>Skill Development</span>
              </div>
            </div>

            <div className={styles.authHeader}>
              <h2 className={styles.authTitle} style={{ color: '#35106F' }}>Skill Development Sign In</h2>
              <p className={styles.authSubtitle} style={{ color: '#334155' }}>
                Access your interactive skill bootcamps, practical labs, and project certifications.
              </p>
            </div>

            {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

            <form onSubmit={handleSubmit} className={styles.authForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel} style={{ color: '#1E1B4B' }}>
                  <span>Email Address or Mobile Number</span>
                  <span className={styles.requiredMark} style={{ color: '#EA580C' }}>*</span>
                </label>
                <div className={styles.inputWrap}>
                  <svg className={styles.inputIcon} style={{ color: '#7C18D4' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    style={{ borderColor: '#D8B4FE', color: '#1E1B4B' }}
                    placeholder="e.g. skill.candidate@elaris.edu or 9876543210"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <div className={styles.actionRow}>
                  <label className={styles.formLabel} style={{ color: '#1E1B4B' }}>
                    <span>Password</span>
                    <span className={styles.requiredMark} style={{ color: '#EA580C' }}>*</span>
                  </label>
                  <button
                    type="button"
                    className={styles.forgotLink}
                    style={{ color: '#EA580C' }}
                    onClick={() => setForgotModalOpen(true)}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className={styles.inputWrap}>
                  <svg className={styles.inputIcon} style={{ color: '#7C18D4' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    className={styles.formInput}
                    style={{ borderColor: '#D8B4FE', color: '#1E1B4B' }}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.togglePassBtn}
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? '👁️' : '🔒'}
                  </button>
                </div>
              </div>

              <div className={styles.checkboxRow} style={{ color: '#334155' }}>
                <input
                  type="checkbox"
                  id="rememberSkillSession"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label htmlFor="rememberSkillSession">Remember my session on this device</label>
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
                style={{
                  background: 'linear-gradient(135deg, #5B16A8 0%, #7C18D4 100%)',
                  color: '#FFFFFF',
                  border: '1px solid #EA580C',
                  boxShadow: '0 6px 18px rgba(91, 22, 168, 0.25)',
                }}
              >
                {loading ? 'Authenticating...' : 'Sign In to Skill Development Hub →'}
              </button>

              <div className={styles.toggleAuthRow} style={{ color: '#334155' }}>
                <span>New to Skill Development?</span>
                <Link to="/skill-development/register" className={styles.toggleAuthBtn} style={{ color: '#5B16A8' }}>
                  Register for Skill Tracks
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* FORGOT PASSWORD MODAL */}
      {forgotModalOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalBox} style={{ border: '1.5px solid #E9D5FF' }}>
            <div className={styles.modalHeader}>
              <h3 style={{ color: '#35106F' }}>Reset Password</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setForgotModalOpen(false)}
              >
                &times;
              </button>
            </div>
            <p className={styles.authSubtitle} style={{ marginBottom: '14px', color: '#334155' }}>
              Enter your registered email address to receive password recovery instructions.
            </p>
            {forgotResult && <div className={styles.successAlert} style={{ marginBottom: '12px' }}>{forgotResult}</div>}
            <form onSubmit={handleForgotSubmit}>
              <div className={styles.formGroup} style={{ marginBottom: '16px' }}>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  className={styles.formInput}
                  style={{ paddingLeft: '14px', borderColor: '#D8B4FE', color: '#1E1B4B' }}
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  style={{
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: '1px solid #DDD6FE',
                    background: '#F5F3FF',
                    color: '#5B16A8',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                  onClick={() => setForgotModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 18px',
                    borderRadius: '20px',
                    border: '1px solid #EA580C',
                    background: 'linear-gradient(135deg, #5B16A8 0%, #7C18D4 100%)',
                    color: '#FFF',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  Send Recovery Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
