import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import styles from '../public/PortalAuthCommon.module.css';

export const ReturningLearnerLoginPage: React.FC = () => {
  const { returningLearnerLogin, forgotPassword } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('learner.restart@elaris.edu');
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
      await returningLearnerLogin({
        emailOrPhone: identifier.trim(),
        password,
        rememberMe,
      });
      navigate('/returning-learner/dashboard');
    } catch (err: any) {
      console.error('Returning learner login error:', err);
      setErrorMsg(
        err.message || 'Invalid credentials or account is not registered under Returning Learner Portal.'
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
              <span>Returning Learner Portal</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroMainTitle}>Resume Your Education.<br />Rebuild Your Future.</h1>
            <p className={styles.heroSubtitle}>
              ELARIS welcomes you back. Whether you took a temporary break, paused for personal reasons, or want to complete your academic journey, our bridge learning pathways ensure a smooth transition.
            </p>

            <div className={styles.heroFeaturesList}>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🔄</span>
                <span>Personalized bridge courses & credit transfer acceleration</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>🤝</span>
                <span>Dedicated faculty mentorship & re-entry counseling</span>
              </div>
              <div className={styles.heroFeatureItem}>
                <span className={styles.featureIcon}>💰</span>
                <span>Direct eligibility for educational restart grants & welfare schemes</span>
              </div>
            </div>
          </div>

          <div className={styles.heroFooterNote}>
            Institutional support for adult and returning scholars &bull; ELARIS Inclusive Learning Directorate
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
                <span className={styles.portalIconBadge}>🎓</span>
                <span>Returning Learner</span>
              </div>
            </div>

            <div className={styles.authHeader}>
              <h2 className={styles.authTitle}>Returning Learner Sign In</h2>
              <p className={styles.authSubtitle}>
                Access your personalized bridge pathways and resumed learning progress.
              </p>
            </div>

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
                    placeholder="e.g. learner.restart@elaris.edu or 9876543210"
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
                  id="rememberSession"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label htmlFor="rememberSession">Remember my session on this device</label>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Authenticating...' : 'Sign In to Returning Learner Portal →'}
              </button>

              <div className={styles.toggleAuthRow}>
                <span>New Returning Learner?</span>
                <Link to="/returning-learner/register" className={styles.toggleAuthBtn}>
                  Register Account Here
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
                    background: 'linear-gradient(135deg, #7C18D4 0%, #5B16A8 100%)',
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
