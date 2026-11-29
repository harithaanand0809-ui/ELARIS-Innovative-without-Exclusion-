import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SwitcherBar } from '../components/layout/SwitcherBar';
import { studentService } from '../services/studentService';
import { FloatingAiChatWidget } from '../components/ai/FloatingAiChatWidget';
import styles from './StudentLayout.module.css';

export const StudentLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any | null>(null);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  // Notifications
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  const fetchNotifs = () => {
    studentService.getNotifications().then((list) => {
      setNotifications(list);
    }).catch(() => {});
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 15000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchModalOpen(true);
    try {
      const results = await studentService.globalSearch(searchQuery.trim());
      setSearchResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const handleMarkNotifRead = async (id: string, link?: string) => {
    await studentService.markNotificationRead(id);
    fetchNotifs();
    if (link) {
      setNotifDropdownOpen(false);
      navigate(link);
    }
  };

  const handleMarkAllRead = async () => {
    await studentService.markAllNotificationsRead();
    fetchNotifs();
  };

  return (
    <div className={styles.appContainer}>
      <SwitcherBar />
      <div className={styles.mainLayout}>
        {/* Subtle Background Glow */}
        <div className={styles.bgSwoosh} aria-hidden="true" />

        {/* SIDEBAR */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}>
            <NavLink to="/student/dashboard" className={styles.brandLink}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.brandLogo} />
            </NavLink>

            <div className={styles.portalPill}>
              <svg viewBox="0 0 24 24" className={styles.iconSmall} fill="currentColor">
                <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
              </svg>
              <span>Student Portal</span>
            </div>

            <ul className={styles.navList}>
              <li>
                <NavLink to="/student/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
                  </span>
                  <span>Dashboard</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/public-classroom" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                  </span>
                  <span>Public Classroom</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/explore-classes" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/></svg>
                  </span>
                  <span>My Classes</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/ebooks" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/></svg>
                  </span>
                  <span>E-Books</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/certificates" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15-4-4 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z"/>
                    </svg>
                  </span>
                  <span>E-Certificates</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/bpl-apply" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                    </svg>
                  </span>
                  <span>BPL Verification</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/safety" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
                    </svg>
                  </span>
                  <span>Teen Safety</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/ai-assistant" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2a2 2 0 0 1 2 2v2h4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-1.17l-1.41 2.83A2 2 0 0 1 13.63 22H10.37a2 2 0 0 1-1.79-1.17L7.17 18H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4V4a2 2 0 0 1 2-2zm-3 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>
                    </svg>
                  </span>
                  <span>ELARIS AI</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/settings" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                  </span>
                  <span>Profile</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/student/settings" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}>
                  <span className={styles.navIcon}>
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                  </span>
                  <span>Settings</span>
                </NavLink>
              </li>
            </ul>
          </div>
        </aside>

        {/* MAIN BODY AREA */}
        <div className={styles.contentArea}>
          {/* TOPBAR */}
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <div className={styles.gradCapBadge}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
                </svg>
              </div>
              <div className={styles.topbarText}>
                <div className={styles.portalTitle}>Student Portal</div>
                <div className={styles.portalSubtitle}>Learn &bull; Attend &bull; Practice &bull; Grow</div>
              </div>
            </div>

            <form className={styles.searchForm} onSubmit={handleSearchSubmit}>
              <div className={styles.searchWrap}>
                <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  placeholder="Search classes, subjects, scholarships, tutors..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </form>

            <div className={styles.topbarRight}>
              {/* Notification Icon */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  title="Notifications"
                  onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/>
                  </svg>
                  {unreadCount > 0 && <span className={styles.notifDot} />}
                </button>

                {/* Notifications Dropdown */}
                {notifDropdownOpen && (
                  <div className={styles.notifDropdown}>
                    <div className={styles.notifHeader}>
                      <span className={styles.notifHeaderTitle}>Notifications ({unreadCount} new)</span>
                      {unreadCount > 0 && (
                        <button type="button" className={styles.markAllBtn} onClick={handleMarkAllRead}>
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className={styles.notifList}>
                      {notifications.length === 0 ? (
                        <p style={{ fontSize: '0.8rem', color: '#94A3B8', textAlign: 'center', margin: '20px 0' }}>No notifications.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`${styles.notifCard} ${!n.read ? styles.notifCardUnread : ''}`}
                            onClick={() => handleMarkNotifRead(n.id, n.link)}
                          >
                            <div className={styles.notifItemTitle}>{n.title}</div>
                            <div className={styles.notifItemMsg}>{n.message}</div>
                            <div className={styles.notifItemTime}>
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className={styles.userMenuWrapper}>
                <button
                  type="button"
                  className={styles.userBadge}
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                >
                  <div className={styles.userAvatar}>
                    {user?.name ? user.name.charAt(0) : 'S'}
                  </div>
                  <span className={styles.userName}>{user?.name || 'Student'}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>

                {userMenuOpen && (
                  <div className={styles.userDropdown}>
                    <NavLink to="/student/settings" className={styles.dropdownItem} onClick={() => setUserMenuOpen(false)}>
                      Student Profile
                    </NavLink>
                    <NavLink to="/student/settings" className={styles.dropdownItem} onClick={() => setUserMenuOpen(false)}>
                      Settings & LiveLingo
                    </NavLink>
                    <NavLink to="/profile-setup" className={styles.dropdownItem} onClick={() => setUserMenuOpen(false)}>
                      Change Profile Role
                    </NavLink>
                    <hr className={styles.dropdownDivider} />
                    <button
                      type="button"
                      className={`${styles.dropdownItem} ${styles.logoutBtn}`}
                      onClick={() => {
                        logout();
                        navigate('/login');
                      }}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* PAGE OUTLET */}
          <main className={styles.pageContainer}>
            <Outlet />
          </main>
        </div>
      </div>

      {/* GLOBAL SEARCH RESULTS MODAL */}
      {searchModalOpen && (
        <div className={styles.searchModalOverlay} onClick={() => setSearchModalOpen(false)}>
          <div className={styles.searchModalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.searchModalHeader}>
              <span className={styles.searchModalTitle}>
                Search Results for &ldquo;{searchQuery}&rdquo;
              </span>
              <button type="button" className={styles.closeSearchBtn} onClick={() => setSearchModalOpen(false)}>
                &times;
              </button>
            </div>
            <div className={styles.searchModalBody}>
              {searching ? (
                <p style={{ textAlign: 'center', padding: '20px', color: '#64748B' }}>Searching verified ELARIS records...</p>
              ) : (
                <>
                  {/* Public Classes */}
                  {searchResults?.classes?.length > 0 && (
                    <div>
                      <div className={styles.searchSectionTitle}>Public Classrooms</div>
                      {searchResults.classes.map((c: any) => (
                        <div
                          key={c.id}
                          className={styles.searchResultRow}
                          onClick={() => {
                            setSearchModalOpen(false);
                            navigate('/student/explore-classes');
                          }}
                        >
                          <div>
                            <div className={styles.resultTitle}>{c.subject}</div>
                            <div className={styles.resultSub}>{c.teacher} &bull; {c.department} &bull; {c.day} ({c.startTime})</div>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: '#7C18D4', fontWeight: 700 }}>View Class &rarr;</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Scholarships */}
                  {searchResults?.scholarships?.length > 0 && (
                    <div>
                      <div className={styles.searchSectionTitle}>Verified Scholarships</div>
                      {searchResults.scholarships.map((s: any) => (
                        <div
                          key={s.id}
                          className={styles.searchResultRow}
                          onClick={() => {
                            setSearchModalOpen(false);
                            navigate('/student/dashboard');
                          }}
                        >
                          <div>
                            <div className={styles.resultTitle}>{s.title}</div>
                            <div className={styles.resultSub}>{s.provider} &bull; {s.amount} &bull; Deadline: {s.deadline}</div>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700 }}>View Scheme &rarr;</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tutors */}
                  {searchResults?.tutors?.length > 0 && (
                    <div>
                      <div className={styles.searchSectionTitle}>Verified Peer Tutors</div>
                      {searchResults.tutors.map((t: any) => (
                        <div
                          key={t.id}
                          className={styles.searchResultRow}
                          onClick={() => {
                            setSearchModalOpen(false);
                            navigate('/student/dashboard');
                          }}
                        >
                          <div>
                            <div className={styles.resultTitle}>{t.name} &bull; {t.qualification}</div>
                            <div className={styles.resultSub}>{t.subject} &bull; Languages: {t.languages.join(', ')}</div>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: '#D97706', fontWeight: 700 }}>Request Tutor &rarr;</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Opportunities */}
                  {searchResults?.opportunities?.length > 0 && (
                    <div>
                      <div className={styles.searchSectionTitle}>Internships & Opportunities</div>
                      {searchResults.opportunities.map((o: any) => (
                        <div
                          key={o.id}
                          className={styles.searchResultRow}
                          onClick={() => {
                            setSearchModalOpen(false);
                            navigate('/student/dashboard');
                          }}
                        >
                          <div>
                            <div className={styles.resultTitle}>{o.role} at {o.company}</div>
                            <div className={styles.resultSub}>{o.location} &bull; {o.stipendOrSalary} &bull; Deadline: {o.deadline}</div>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: '#2563EB', fontWeight: 700 }}>Apply &rarr;</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {(!searchResults?.classes?.length && !searchResults?.scholarships?.length && !searchResults?.tutors?.length && !searchResults?.opportunities?.length) && (
                    <p style={{ textAlign: 'center', padding: '30px', color: '#94A3B8' }}>
                      No matching verified records found for &ldquo;{searchQuery}&rdquo;. Try searching for &ldquo;data&rdquo;, &ldquo;pragati&rdquo;, &ldquo;tutor&rdquo;, or &ldquo;web&rdquo;.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating AI Study Assistant */}
      <FloatingAiChatWidget />
    </div>
  );
};
