import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from '../public/PortalAuthCommon.module.css';

export const IslLoginPage: React.FC = () => {
  const { islLearnerLogin, forgotPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as { registrationSuccess?: string; registeredEmail?: string } | null) || null;

  const [identifier, setIdentifier] = useState(navState?.registeredEmail || 'isl.scholar@elaris.edu');
  const [password, setPassword] = useState(navState?.registeredEmail ? '' : 'password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg] = useState(navState?.registrationSuccess || '');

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
      await islLearnerLogin({
        emailOrPhone: identifier.trim(),
        password,
        rememberMe,
      });
      navigate('/isl/dashboard');
    } catch (err: any) {
      console.error('ISL login error:', err);
      setErrorMsg(
        err.message || 'Invalid credentials or account is not registered under ISL Portal.'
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
              <span>ISL Portal &bull; Indian Sign Language</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroMainTitle}>Accessible Learning.<br />Visual Expression.</h1>
            <p className={styles.heroSubtitle}>
              A dedicated digital home for Deaf, hard-of-hearing scholars, and ISL communicators. Learn academic and vocational curricula through native sign language videos, 3D avatar mirror interpreters, and bilingual captioning.
            </p>

            <div className={styles.heroFeaturesList}>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🤟</span>
                <span>Complete curriculum taught in Indian Sign Language (ISL)</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🪞</span>
                <span>Visual AI Avatar gestures and real-time hand-sign recognition</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🧏</span>
                <span>Deaf educators & peer collaboration visual chat rooms</span>
              </div>
            </div>
          </div>

          <div className={styles.heroFooterNote}>
            In compliance with Rights of Persons with Disabilities (RPwD) &bull; ELARIS Accessibility Core
          </div>
        </div>

        {/* RIGHT AUTH CARD */}
        <div className={styles.authPanelSection}>
          <div className={styles.authCard}>
            <div className={styles.authTopBar}>
              <Link to="/login" className={styles.backLink}>
                &larr; Back to Portal Selection
              </Link>
              <div className={styles.portalIndicator}>
                <span className={styles.portalIconBadge} style={{ background: '#F3EEFF', color: '#5B16A8' }}>🤟</span>
                <span>ISL Portal</span>
              </div>
            </div>

            <div className={styles.authHeader}>
              <h2 className={styles.authTitle} style={{ color: '#35106F' }}>ISL Portal Sign In</h2>
              <p className={styles.authSubtitle}>
                Welcome to your visual sign language learning environment.
              </p>
            </div>

            {successMsg && <div className={styles.successAlert}>{successMsg}</div>}
            {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

            <form onSubmit={handleSubmit} className={styles.authForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  <span>Email Address or Mobile Number</span>
                  <span className={styles.requiredMark}>*</span>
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
                    placeholder="e.g. isl.scholar@elaris.edu or 9876543210"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <div className={styles.actionRow}>
                  <label className={styles.formLabel}>
                    <span>Password</span>
                    <span className={styles.requiredMark}>*</span>
                  </label>
                  <button
                    type="button"
                    className={styles.forgotLink}
                    style={{ color: '#5B16A8' }}
                    onClick={() => setForgotModalOpen(true)}
                  >
                    Forgot Password?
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

              <div className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  id="rememberIslSession"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label htmlFor="rememberIslSession">Remember my session on this device</label>
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
                style={{ background: 'linear-gradient(135deg, #5B16A8 0%, #7C3AED 100%)' }}
              >
                {loading ? 'Authenticating...' : 'Sign In to ISL Visual Portal →'}
              </button>

              <div className={styles.toggleAuthRow}>
                <span>New to ISL Portal?</span>
                <Link to="/isl/register" className={styles.toggleAuthBtn} style={{ color: '#5B16A8' }}>
                  Register as an ISL Learner
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* FORGOT PASSWORD MODAL */}
      {forgotModalOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <h3>Reset Password</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setForgotModalOpen(false)}
              >
                &times;
              </button>
            </div>
            <p className={styles.authSubtitle} style={{ marginBottom: '14px' }}>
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
                  style={{ paddingLeft: '14px' }}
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
                    border: '1px solid #CBD5E1',
                    background: '#F1F5F9',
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
                    border: 'none',
                    background: 'linear-gradient(135deg, #5B16A8 0%, #7C3AED 100%)',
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
