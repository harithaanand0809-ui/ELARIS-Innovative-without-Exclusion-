import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from '../public/DedicatedDashboardCommon.module.css';

export const SkillDevelopmentDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/skill-development/login');
  };

  return (
    <div className={styles.dashboardWrapper}>
      {/* TOP NAVIGATION BAR */}
      <header className={styles.topNavBar}>
        <div className={styles.navBrandArea}>
          <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.navLogo} />
          <div
            className={styles.portalTitlePill}
            style={{ background: '#EDE9FE', color: '#4318FF', border: '1px solid #C7D2FE' }}
          >
            <span>⚡</span>
            <span>Skill Development Portal</span>
          </div>
        </div>

        <div className={styles.navUserArea}>
          <div className={styles.userInfoBox}>
            <span className={styles.userName}>{user?.name || 'Skill Practitioner'}</span>
            <span className={styles.userRoleBadge}>
              ID: {user?.studentId || user?.portalLearnerId || 'SD-2026-ACTIVE'} &bull; Skill Learner
            </span>
          </div>
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      {/* MAIN DASHBOARD CONTENT */}
      <main className={styles.mainContent}>
        {/* WELCOME BANNER */}
        <section
          className={styles.welcomeBanner}
          style={{
            background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #1D4ED8 100%)',
          }}
        >
          <div className={styles.bannerText}>
            <div className={styles.bannerBadge} style={{ background: 'rgba(99, 102, 241, 0.25)', borderColor: '#818CF8' }}>
              <span>🚀</span>
              <span>Practical Skill Tracks Active</span>
            </div>
            <h1 className={styles.bannerTitle}>Welcome to Skill Hub, {user?.name || 'Learner'}!</h1>
            <p className={styles.bannerSubtitle}>
              Accelerate your industry readiness. Dive into interactive project labs, test your code and design implementations, and build an employer-verified credentials portfolio.
            </p>
          </div>
          <div className={styles.bannerVisual}>⚡</div>
        </section>

        {/* STATS OVERVIEW */}
        <section className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#EDE9FE', color: '#4318FF' }}>
              💻
            </div>
            <div>
              <div className={styles.statValue}>4 Tracks</div>
              <div className={styles.statLabel}>Enrolled Bootcamps</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#ECFDF5', color: '#059669' }}>
              🛠️
            </div>
            <div>
              <div className={styles.statValue}>7 Labs</div>
              <div className={styles.statLabel}>Completed Practical Labs</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#EFF6FF', color: '#2563EB' }}>
              📜
            </div>
            <div>
              <div className={styles.statValue}>2 Badges</div>
              <div className={styles.statLabel}>Verified Micro-Credentials</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#FFFBEB', color: '#D97706' }}>
              💼
            </div>
            <div>
              <div className={styles.statValue}>88%</div>
              <div className={styles.statLabel}>Job Readiness Score</div>
            </div>
          </div>
        </section>

        {/* TWO COLUMN GRID */}
        <div className={styles.gridTwoSection}>
          {/* LEFT: Active Skill Bootcamps */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeaderRow}>
              <h2 className={styles.cardTitle}>
                <span>🛠️</span>
                <span>Active Practical Skill Bootcamps</span>
              </h2>
              <span className={styles.cardActionLink} style={{ color: '#4318FF' }}>Explore All Tracks &rarr;</span>
            </div>

            <div className={styles.itemList}>
              <div className={styles.interactiveItem}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemIcon}>🌐</span>
                  <div>
                    <h3 className={styles.itemTitle}>Modern Web & Full-Stack Cloud Engineering</h3>
                    <p className={styles.itemDesc}>Module: REST APIs & MongoDB Integrations &bull; 80% Completed</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.itemActionBtn}
                  style={{ background: '#4318FF', color: '#FFF' }}
                >
                  Launch Lab
                </button>
              </div>

              <div className={styles.interactiveItem}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemIcon}>📊</span>
                  <div>
                    <h3 className={styles.itemTitle}>Data Analysis & Applied Machine Learning</h3>
                    <p className={styles.itemDesc}>Module: Python Pandas & Data Wrangling &bull; 45% Completed</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.itemActionBtn}
                  style={{ background: '#EDE9FE', color: '#4318FF', border: '1px solid #C7D2FE' }}
                >
                  Continue Lab
                </button>
              </div>

              <div className={styles.interactiveItem}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemIcon}>💼</span>
                  <div>
                    <h3 className={styles.itemTitle}>Workplace Communication & Tech Interview Prep</h3>
                    <p className={styles.itemDesc}>Mock Technical Rounds & Live Peer Pitch Sessions</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.itemActionBtn}
                  style={{ background: '#F1F5F9', color: '#475569' }}
                >
                  View Schedule
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Portfolio & Industry Mentors */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeaderRow}>
              <h2 className={styles.cardTitle}>
                <span>📁</span>
                <span>Verified Project Portfolio</span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#4318FF' }}>
                  ⭐ Live Capstone: Cloud Inventory API
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px', lineHeight: 1.4 }}>
                  Verified by Senior Tech Architect. Meets industry production code security benchmarks.
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                  <button
                    type="button"
                    style={{
                      padding: '5px 12px',
                      borderRadius: '16px',
                      border: 'none',
                      background: '#4318FF',
                      color: '#FFF',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    View Project
                  </button>
                  <button
                    type="button"
                    style={{
                      padding: '5px 12px',
                      borderRadius: '16px',
                      border: '1px solid #CBD5E1',
                      background: '#FFF',
                      color: '#475569',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Share Credential
                  </button>
                </div>
              </div>

              <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#166534' }}>
                  🎯 Apprenticeship Placement Match
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px', lineHeight: 1.4 }}>
                  3 hiring partners have opened applications matching your verified Digital Skills credentials.
                </div>
                <button
                  type="button"
                  style={{
                    marginTop: '10px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: '1px solid #86EFAC',
                    background: '#FFF',
                    color: '#166534',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  View Matching Openings
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
