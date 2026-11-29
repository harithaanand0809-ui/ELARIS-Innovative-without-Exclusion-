import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { SwitcherBar } from '../components/layout/SwitcherBar';
import { useAuth } from '../context/AuthContext';
import styles from './AdminLayout.module.css';

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchVal, setSearchVal] = useState('');

  const adminName = user?.name || 'Dr. S. Sundaresan';
  const adminRole = user?.adminRole ? `${user.adminRole.toUpperCase()} ADMIN` : 'SYSTEM ADMIN';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchVal.trim()) return;
    navigate(`/admin/users?q=${encodeURIComponent(searchVal.trim())}`);
  };

  return (
    <div className={styles.adminContainer}>
      <SwitcherBar />
      <div className={styles.mainLayout}>
        {/* Subtle Background Glow */}
        <div className={styles.bgSwoosh} aria-hidden="true" />

        {/* ADMIN SIDEBAR */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}>
            <NavLink to="/admin/dashboard" className={styles.brandLink}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.brandLogo} />
            </NavLink>

            <div className={styles.portalPill}>
              <svg viewBox="0 0 24 24" className={styles.iconSmall} fill="currentColor">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 2.18l7 3.12v4.7c0 4.54-3.14 8.78-7 9.88-3.86-1.1-7-5.34-7-9.88V6.3l7-3.12z" />
              </svg>
              <span>Admin Portal</span>
            </div>

            <ul className={styles.navList}>
              <li className={styles.navSectionLabel}>Overview</li>
              <li>
                <NavLink to="/admin/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📊</span>
                  <span>Dashboard</span>
                </NavLink>
              </li>

              <li className={styles.navSectionLabel}>Users & People</li>
              <li>
                <NavLink to="/admin/users" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>👥</span>
                  <span>User Management</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/students" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🎓</span>
                  <span>Students</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/teachers" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>👩‍🏫</span>
                  <span>Teachers</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/tutors" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🧑‍🎓</span>
                  <span>Peer Tutors</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/mentors" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🎓</span>
                  <span>Academic Mentors</span>
                </NavLink>
              </li>

              <li className={styles.navSectionLabel}>Academics</li>
              <li>
                <NavLink to="/admin/classrooms" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🏫</span>
                  <span>Classrooms</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/resources" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📚</span>
                  <span>Learning Resources</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/ebooks" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📖</span>
                  <span>E-Book Library</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/progress" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📈</span>
                  <span>Student Progress</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/attendance" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📅</span>
                  <span>Attendance Monitor</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/assessments" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📝</span>
                  <span>Assessments</span>
                </NavLink>
              </li>

              <li className={styles.navSectionLabel}>Welfare & Grants</li>
              <li>
                <NavLink to="/admin/bpl" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📄</span>
                  <span>BPL Verification</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/scholarships" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🏅</span>
                  <span>Scholarships</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/support" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🤝</span>
                  <span>Support Schemes</span>
                </NavLink>
              </li>

              <li className={styles.navSectionLabel}>Protection & Trust</li>
              <li>
                <NavLink to="/admin/safety" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🛡️</span>
                  <span>Safety & Moderation</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/certificates" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🏆</span>
                  <span>Certificates</span>
                </NavLink>
              </li>

              <li className={styles.navSectionLabel}>Platform System</li>
              <li>
                <NavLink to="/admin/reports" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📊</span>
                  <span>Reports & Analytics</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/ai-services" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>🤖</span>
                  <span>AI Services Health</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/notifications" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📢</span>
                  <span>Announcements</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/audit-logs" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>📜</span>
                  <span>Audit Logs</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/finance" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>💳</span>
                  <span>Platform Financials</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/settings" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>⚙️</span>
                  <span>System Settings</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/profile" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>👤</span>
                  <span>Admin Profile</span>
                </NavLink>
              </li>
            </ul>
          </div>
        </aside>

        {/* MAIN ADMIN AREA */}
        <div className={styles.contentArea}>
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <div className={styles.gradCapBadge}>
                <svg viewBox="0 0 24 24" style={{ width: 18, height: 18 }} fill="currentColor">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 2.18l7 3.12v4.7c0 4.54-3.14 8.78-7 9.88-3.86-1.1-7-5.34-7-9.88V6.3l7-3.12z" />
                </svg>
              </div>
              <div className={styles.topbarText}>
                <span className={styles.portalTitle}>Admin Portal</span>
                <span className={styles.portalSubtitle}>Govern • Oversee • Verify • System Control</span>
              </div>
            </div>

            <form className={styles.searchForm} onSubmit={handleSearchSubmit}>
              <div className={styles.searchWrap}>
                <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="text"
                  placeholder="Search users, classrooms, welfare records, logs..."
                  className={styles.searchInput}
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                />
              </div>
            </form>

            <div className={styles.topbarRight}>
              <button
                className={styles.iconBtn}
                title="Announcements & Alerts"
                onClick={() => navigate('/admin/notifications')}
              >
                <svg viewBox="0 0 24 24" style={{ width: 17, height: 17 }} fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className={styles.notifDot}></span>
              </button>

              <div className={styles.userBadge} onClick={() => navigate('/admin/profile')} title="Admin Profile & Security">
                <div className={styles.userAvatar}>{(adminName || 'A').charAt(0).toUpperCase()}</div>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{adminName}</span>
                  <span className={styles.userRoleBadge}>{adminRole}</span>
                </div>
              </div>
            </div>
          </header>

          <main className={styles.pageContainer}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
export default AdminLayout;
