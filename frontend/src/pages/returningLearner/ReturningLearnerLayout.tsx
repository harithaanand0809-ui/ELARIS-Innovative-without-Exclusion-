import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import { FloatingAiChatWidget } from '../../components/ai/FloatingAiChatWidget';
import styles from './ReturningLearnerLayout.module.css';

export const ReturningLearnerLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Dynamic portal name based on active authenticated learner identity
  const getPortalName = () => {
    if (user?.role === 'isl_student') {
      return 'ISL Learner';
    }
    if (user?.role === 'skill_learner') {
      return 'Skill Development';
    }
    if (user?.role === 'returning_learner') {
      return 'Returning Learner';
    }

    const id = (user?.studentId || user?.portalLearnerId || user?.userId || user?.id || '').toUpperCase();
    if (id.startsWith('ISL') || user?.email?.toLowerCase().includes('isl')) {
      return 'ISL Learner';
    }
    if (id.startsWith('SD') || user?.email?.toLowerCase().includes('skill')) {
      return 'Skill Development';
    }
    if (id.startsWith('RL') || user?.email?.toLowerCase().includes('return')) {
      return 'Returning Learner';
    }

    return 'Returning Learner';
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      alert(`Searching for: ${searchQuery.trim()}`);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/returning-learner/login');
  };

  return (
    <div className={styles.appContainer}>
      <SwitcherBar />
      <div className={styles.mainLayout}>
        <div className={styles.bgSwoosh} aria-hidden="true" />

        {/* 3. LEFT SIDEBAR */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}>
            <NavLink to="/returning-learner/dashboard" className={styles.brandLink}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.brandLogo} />
            </NavLink>

            <div className={styles.portalPill}>
              <svg viewBox="0 0 24 24" className={styles.iconSmall} fill="currentColor">
                <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
              </svg>
              <span>{getPortalName()}</span>
            </div>

            <ul className={styles.navList}>
              <li>
                <NavLink
                  to="/returning-learner/dashboard"
                  end
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🏠</span>
                  <span>Dashboard</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/public-classroom"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🏛️</span>
                  <span>Public Classroom</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/private-classroom"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🔒</span>
                  <span>Private Classroom</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/tutor-assignment"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>👥</span>
                  <span>Tutor Assignment</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/certificates"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🎓</span>
                  <span>My Certificates</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/education-eligibility"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🛡️</span>
                  <span>Education Eligibility</span>
                </NavLink>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItem}
                  onClick={() => {
                    const el = document.getElementById('resume-learning-card');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span className={styles.navIcon}>🔄</span>
                  <span>Resume My Education</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItem}
                  onClick={() => {
                    const el = document.getElementById('opportunities-card');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span className={styles.navIcon}>💼</span>
                  <span>Learning Opportunities</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItem}
                  onClick={() => {
                    const el = document.getElementById('tutor-card');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span className={styles.navIcon}>🎓</span>
                  <span>Tutor Assignment</span>
                </button>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/tests"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>📝</span>
                  <span>Test Management</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/homework"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>📚</span>
                  <span>Homework Management</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/my-learning"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>💡</span>
                  <span>My Learning</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/government-support"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🏛️</span>
                  <span>Government Support</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/financial-assistance"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>💰</span>
                  <span>Financial Assistance</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/scholarships"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>🏅</span>
                  <span>Scholarships & Support</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/returning-learner/doubts"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>❓</span>
                  <span>Doubt Clearing</span>
                </NavLink>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItem}
                  onClick={() => {
                    const el = document.getElementById('progress-card');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span className={styles.navIcon}>📊</span>
                  <span>Education Progress</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItem}
                  onClick={() => {
                    const el = document.getElementById('doubt-card');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span className={styles.navIcon}>💬</span>
                  <span>Help & Support</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItem}
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                >
                  <span className={styles.navIcon}>👤</span>
                  <span>My Profile</span>
                </button>
              </li>
            </ul>
          </div>
        </aside>

        {/* CONTENT AREA & TOPBAR */}
        <div className={styles.contentArea}>
          {/* WELCOME HEADER AND SEARCH BAR */}
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <h1 className={styles.welcomeUserHeading}>
                Welcome Back, <span>{user?.name || 'Returning Learner'}</span>
              </h1>
              <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
                <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  placeholder="Search bridge courses, classrooms, ebooks..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </form>
            </div>

            <div className={styles.topbarRight}>
              <button type="button" className={styles.iconBtn} title="Notifications">
                <span>🔔</span>
                <span className={styles.notifBadge}>2</span>
              </button>

              <div className={styles.profileMenuWrap}>
                <button
                  type="button"
                  className={styles.profileBtn}
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                >
                  <img
                    src={user?.avatar || '/assets/student -icons.png.jpeg'}
                    alt={user?.name || 'User'}
                    className={styles.userAvatar}
                  />
                  <div className={styles.profileInfo}>
                    <span className={styles.profileName}>{user?.name || 'Returning Scholar'}</span>
                    <span className={styles.profileRole}>Returning Learner</span>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>▼</span>
                </button>

                {userMenuOpen && (
                  <div className={styles.profileDropdown}>
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid #F1F5F9' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#1E1B4B' }}>
                        {user?.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                        ID: {user?.studentId || user?.portalLearnerId || 'RL-2026-ACTIVE'}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#7C18D4', fontWeight: 600 }}>
                        {user?.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.dropdownItem}
                      onClick={() => {
                        setUserMenuOpen(false);
                      }}
                    >
                      <span>👤</span>
                      <span>View Profile Details</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}
                      onClick={handleSignOut}
                    >
                      <span>🚪</span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* VIEWPORT SCROLL */}
          <main className={styles.viewportScroll}>
            <Outlet />
          </main>
        </div>
      </div>

      {/* Floating ELARIS AI Assistant */}
      <FloatingAiChatWidget />
    </div>
  );
};
