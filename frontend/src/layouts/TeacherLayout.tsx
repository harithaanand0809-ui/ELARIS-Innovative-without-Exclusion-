import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SwitcherBar } from '../components/layout/SwitcherBar';
import { TeacherAiChatModal } from '../components/teacher/TeacherAiChatModal';
import styles from './TeacherLayout.module.css';

export const TeacherLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const isDedicatedAiPage = location.pathname.startsWith('/teacher/ai');
  const isDashboard = location.pathname === '/teacher/dashboard' || location.pathname === '/teacher' || location.pathname === '/teacher/';
  const hideFloatingAi = isDedicatedAiPage || isDashboard;

  return (
    <div className={styles.appContainer}>
      <SwitcherBar />
      <div className={styles.mainLayout}>
        {/* SIDEBAR */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}>
            <NavLink to="/teacher/dashboard" className={styles.brandLink}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.brandLogo} />
            </NavLink>

            <ul className={styles.navList}>
              <li>
                <NavLink to="/teacher/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
                  </span>
                  <span>Dashboard</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/public-classroom" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                  </span>
                  <span>My Classes</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/student-requests" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5zM19 1h-2v2h2v2h2V3h2V1h-2V-1h-2v2z"/></svg>
                  </span>
                  <span>Students</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/test-analytics" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>
                  </span>
                  <span>Tests &amp; Homework</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/study-materials" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>
                  </span>
                  <span>Resources</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/ebooks" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/></svg>
                  </span>
                  <span>E-Books</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/earnings" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>
                  </span>
                  <span>Earnings</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/teacher/verification"
                  className={({ isActive }) =>
                    `${styles.navItem} ${
                      isActive ||
                      location.pathname.startsWith('/teacher/verification') ||
                      location.pathname.startsWith('/teacher/credentials')
                        ? styles.navItemActive
                        : ''
                    }`
                  }
                >
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                    </svg>
                  </span>
                  <span>Verification &amp; Credentials</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/teacher/profile"
                  className={({ isActive }) =>
                    `${styles.navItem} ${
                      isActive || location.pathname.startsWith('/teacher/profile')
                        ? styles.navItemActive
                        : ''
                    }`
                  }
                >
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  </span>
                  <span>Profile</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/teacher/settings"
                  className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                  </span>
                  <span>Settings</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/teacher/ai-assistant" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z"/></svg>
                  </span>
                  <span>Ask ELARIS AI</span>
                </NavLink>
              </li>
            </ul>
          </div>
        </aside>

        {/* CONTENT AREA */}
        <div className={styles.contentArea}>
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <div className={styles.gradCapBadge}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
                </svg>
              </div>
              <div className={styles.topbarText}>
                <div className={styles.portalTitle}>Teacher Portal</div>
                <div className={styles.portalSubtitle}>Teach &bull; Mentor &bull; Guide &bull; Collaborate</div>
              </div>
            </div>

            <div className={styles.searchWrap}>
              <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="Search students, classes, e-books..."
                className={styles.searchInput}
              />
            </div>

            <div className={styles.topbarRight}>
              <button
                type="button"
                className={styles.logoutBtn}
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Logout
              </button>
            </div>
          </header>

          <main className={styles.pageContainer}>
            <Outlet />
          </main>
        </div>
      </div>

      {/* Floating Ask ELARIS AI Assistant Button & Modal */}
      {!hideFloatingAi && (
        <button
          type="button"
          className={styles.floatingAiButton}
          onClick={() => setIsAiModalOpen(true)}
          title="Open Ask ELARIS AI Teaching Assistant"
          aria-label="Open Ask ELARIS AI"
        >
          <span className={styles.floatingAiIcon}>✨</span>
          <span className={styles.floatingAiLabel}>Ask ELARIS AI</span>
        </button>
      )}

      <TeacherAiChatModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
      />
    </div>
  );
};
