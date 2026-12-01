import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from '../public/DedicatedDashboardCommon.module.css';

export const IslDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/isl/login');
  };

  return (
    <div className={styles.dashboardWrapper}>
      {/* TOP NAVIGATION BAR */}
      <header className={styles.topNavBar}>
        <div className={styles.navBrandArea}>
          <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.navLogo} />
          <div
            className={styles.portalTitlePill}
            style={{ background: '#CCFBF1', color: '#0F766E', border: '1px solid #99F6E4' }}
          >
            <span>🤟</span>
            <span>ISL Portal &bull; Indian Sign Language</span>
          </div>
        </div>

        <div className={styles.navUserArea}>
          <div className={styles.userInfoBox}>
            <span className={styles.userName}>{user?.name || 'ISL Scholar'}</span>
            <span className={styles.userRoleBadge}>
              ID: {user?.studentId || user?.portalLearnerId || 'ISL-2026-ACTIVE'} &bull; ISL Learner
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
            background: 'linear-gradient(135deg, #064E3B 0%, #0D9488 50%, #047857 100%)',
          }}
        >
          <div className={styles.bannerText}>
            <div className={styles.bannerBadge} style={{ background: 'rgba(20, 184, 166, 0.25)', borderColor: '#2DD4BF' }}>
              <span>🤟</span>
              <span>Visual Accessible Learning Active</span>
            </div>
            <h1 className={styles.bannerTitle}>வணக்கம் / Welcome, {user?.name || 'Scholar'}!</h1>
            <p className={styles.bannerSubtitle}>
              Your accessible visual classroom is ready. All modules feature native Indian Sign Language video instructors, 3D gesture avatar mirror feedback, and synchronized multilingual subtitles.
            </p>
          </div>
          <div className={styles.bannerVisual}>🤟</div>
        </section>

        {/* STATS OVERVIEW */}
        <section className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#CCFBF1', color: '#0D9488' }}>
              🎥
            </div>
            <div>
              <div className={styles.statValue}>18 Videos</div>
              <div className={styles.statLabel}>ISL Lessons Completed</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#ECFDF5', color: '#059669' }}>
              🪞
            </div>
            <div>
              <div className={styles.statValue}>94% Match</div>
              <div className={styles.statLabel}>Sign Gesture Accuracy</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#EFF6FF', color: '#2563EB' }}>
              👥
            </div>
            <div>
              <div className={styles.statValue}>3 Sessions</div>
              <div className={styles.statLabel}>Live Deaf Educator Circles</div>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIconBox} style={{ background: '#FAF5FF', color: '#7C18D4' }}>
              🧏
            </div>
            <div>
              <div className={styles.statValue}>Bilingual</div>
              <div className={styles.statLabel}>ISL + Subtitle Sync</div>
            </div>
          </div>
        </section>

        {/* TWO COLUMN GRID */}
        <div className={styles.gridTwoSection}>
          {/* LEFT: ISL Video Lessons & Interactive Avatar Mirror */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeaderRow}>
              <h2 className={styles.cardTitle}>
                <span>🤟</span>
                <span>Active ISL Visual Modules</span>
              </h2>
              <span className={styles.cardActionLink} style={{ color: '#0D9488' }}>Browse All Lessons &rarr;</span>
            </div>

            <div className={styles.itemList}>
              <div className={styles.interactiveItem}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemIcon}>🧏</span>
                  <div>
                    <h3 className={styles.itemTitle}>ISL Foundational Vocabulary: Academic & Science Terms</h3>
                    <p className={styles.itemDesc}>Lesson 4 of 12 &bull; 4K Native Sign Video &bull; Subtitles: English + Tamil</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.itemActionBtn}
                  style={{ background: '#0D9488', color: '#FFF' }}
                >
                  Watch Sign Video
                </button>
              </div>

              <div className={styles.interactiveItem}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemIcon}>🪞</span>
                  <div>
                    <h3 className={styles.itemTitle}>3D AI Sign Mirror: Hand Gesture Practice Lab</h3>
                    <p className={styles.itemDesc}>Interactive webcam gesture comparison & real-time feedback</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.itemActionBtn}
                  style={{ background: '#CCFBF1', color: '#0F766E', border: '1px solid #99F6E4' }}
                >
                  Open Sign Mirror
                </button>
              </div>

              <div className={styles.interactiveItem}>
                <div className={styles.itemLeft}>
                  <span className={styles.itemIcon}>💬</span>
                  <div>
                    <h3 className={styles.itemTitle}>Inclusive Classroom Live Circle: Deaf Educator Forum</h3>
                    <p className={styles.itemDesc}>Weekly video exchange with bilingual sign-fluent mentors</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.itemActionBtn}
                  style={{ background: '#F1F5F9', color: '#475569' }}
                >
                  Join Room
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Visual Settings & Accessibility Profile */}
          <div className={styles.contentCard}>
            <div className={styles.cardHeaderRow}>
              <h2 className={styles.cardTitle}>
                <span>⚙️</span>
                <span>Visual Accessibility Profile</span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: '#F0FDFA', border: '1px solid #CCFBF1', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F766E' }}>
                  🎥 Sign Speed & Video Quality
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px', lineHeight: 1.4 }}>
                  Playback Speed: 1.0x &bull; High Definition 1080p &bull; Mirrored Camera View Active.
                </div>
                <button
                  type="button"
                  style={{
                    marginTop: '10px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: 'none',
                    background: '#0D9488',
                    color: '#FFF',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Adjust Video Settings
                </button>
              </div>

              <div style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#6B21A8' }}>
                  🤟 ISL Certification Progression
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px', lineHeight: 1.4 }}>
                  Level: Beginner &bull; 6 Modules remaining for the National ISL Visual Communicator Certificate.
                </div>
                <button
                  type="button"
                  style={{
                    marginTop: '10px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: '1px solid #D8B4FE',
                    background: '#FFF',
                    color: '#6B21A8',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  View Certificate Milestones
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
