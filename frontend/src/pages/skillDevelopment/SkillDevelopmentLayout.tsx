import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SwitcherBar } from '../../components/layout/SwitcherBar';
import { FloatingAiChatWidget } from '../../components/ai/FloatingAiChatWidget';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

interface SearchResultsState {
  courses: Array<{ courseId: string; title: string; category: string; subCategory: string }>;
  opportunities: Array<{ opportunityId: string; title: string; companyName: string }>;
  schemes: Array<{ schemeId: string; schemeName: string; schemeCategory: string }>;
  classrooms: Array<{ id: string; className?: string; subject: string; teacher: string }>;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

const SIDEBAR_ITEMS = [
  { to: '/skill-development/dashboard', label: 'Dashboard', icon: '🏠', end: true },
  { to: '/skill-development/public-classroom', label: 'Public Classroom', icon: '🏛️' },
  { to: '/skill-development/private-classroom', label: 'Private Classroom', icon: '🔒' },
  { to: '/skill-development/skill-courses', label: 'Skill Courses', icon: '🛠️' },
  { to: '/skill-development/my-learning', label: 'My Learning', icon: '📚' },
  { to: '/skill-development/practice', label: 'Practice & Assessment', icon: '📝' },
  { to: '/skill-development/certifications', label: 'Certifications', icon: '🏅' },
  { to: '/skill-development/schemes', label: 'Government & NSDC Schemes', icon: '🇮🇳' },
  { to: '/skill-development/jobs', label: 'Jobs & Internships', icon: '💼' },
  { to: '/skill-development/career-guidance', label: 'Career Guidance', icon: '🧭' },
];

export const SkillDevelopmentLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultsState | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const loadNotifications = () => {
    skillDevelopmentService
      .getNotifications()
      .then((res) => setNotifications(res.notifications || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      skillDevelopmentService
        .globalSearch(q)
        .then((res) => {
          setSearchResults({
            courses: res.courses || [],
            opportunities: res.opportunities || [],
            schemes: res.schemes || [],
            classrooms: res.classrooms || [],
          });
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNotificationClick = async (n: NotificationItem) => {
    setNotifOpen(false);
    if (!n.read) {
      await skillDevelopmentService.markNotificationRead(n.id).catch(() => {});
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    }
    if (n.link && n.link.startsWith('/skill-development')) {
      navigate(n.link);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/skill-development/login');
  };

  return (
    <div className={styles.portalShell}>
      <SwitcherBar />

      <div className={styles.mainBody}>
        {/* LEFT SIDEBAR NAVIGATION */}
        <aside className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ''}`} aria-label="Skill Development Navigation">
          <div className={styles.sidebarTop}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <NavLink to="/skill-development/dashboard" className={styles.brandLink} onClick={() => setMobileNavOpen(false)}>
                <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.brandLogo} />
              </NavLink>
              {mobileNavOpen && (
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  style={{ border: 'none', background: 'transparent', fontSize: '1.1rem', cursor: 'pointer', color: '#5B16A8' }}
                >
                  ✕
                </button>
              )}
            </div>

            <div className={styles.portalPill}>
              <span>⚡</span>
              <span>Skill Development Learner</span>
            </div>

            <ul className={styles.navList}>
              {SIDEBAR_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.sidebarBottom}>
            <NavLink
              to="/skill-development/profile"
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
            >
              <span>👤</span>
              <span>My Profile</span>
            </NavLink>
            <NavLink
              to="/skill-development/settings"
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
            >
              <span>⚙️</span>
              <span>Settings</span>
            </NavLink>
          </div>
        </aside>

        {/* CONTENT COLUMN */}
        <div className={styles.contentColumn}>
          {/* TOP NAVIGATION BAR */}
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <button
                type="button"
                className={styles.mobileMenuBtn}
                onClick={() => setMobileNavOpen((p) => !p)}
                aria-label="Toggle navigation menu"
              >
                ☰ Menu
              </button>

              <div>
                <h1 className={styles.portalHeaderTitle}>Skill Development Learner – Portal</h1>
                <div className={styles.portalHeaderSubtitle}>
                  Learn &middot; Upskill &middot; Get Certified &middot; Get Employed
                </div>
              </div>

              <div className={styles.searchWrap}>
                <span className={styles.searchIcon}>🔍</span>
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Search skills, courses, jobs, or NSDC schemes..."
                  value={searchQuery}
                  onFocus={() => searchResults && setSearchOpen(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchOpen && searchResults && (
                  <div className={styles.searchDropdown}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '0.76rem', color: '#5B16A8' }}>Search Results</strong>
                      <button
                        type="button"
                        onClick={() => setSearchOpen(false)}
                        style={{ border: 'none', background: 'transparent', fontSize: '0.74rem', cursor: 'pointer', color: '#64748B' }}
                      >
                        Close
                      </button>
                    </div>
                    {searchResults.courses.map((c) => (
                      <button
                        key={c.courseId}
                        type="button"
                        className={styles.panelItemBtn}
                        style={{ marginBottom: '4px' }}
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/skill-development/skill-courses?category=${encodeURIComponent(c.category)}&q=${encodeURIComponent(c.title)}`);
                        }}
                      >
                        <span>🛠️ {c.title}</span>
                        <span className={styles.badgePurple}>{c.category}</span>
                      </button>
                    ))}
                    {searchResults.schemes.map((s) => (
                      <button
                        key={s.schemeId}
                        type="button"
                        className={styles.panelItemBtn}
                        style={{ marginBottom: '4px' }}
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/skill-development/schemes?q=${encodeURIComponent(s.schemeName)}`);
                        }}
                      >
                        <span>🇮🇳 {s.schemeName}</span>
                        <span className={styles.badgeOrange}>Scheme</span>
                      </button>
                    ))}
                    {searchResults.opportunities.map((o) => (
                      <button
                        key={o.opportunityId}
                        type="button"
                        className={styles.panelItemBtn}
                        style={{ marginBottom: '4px' }}
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/skill-development/jobs?q=${encodeURIComponent(o.title)}`);
                        }}
                      >
                        <span>💼 {o.title} ({o.companyName})</span>
                        <span className={styles.badgeGreen}>Opportunity</span>
                      </button>
                    ))}
                    {searchResults.courses.length === 0 &&
                      searchResults.schemes.length === 0 &&
                      searchResults.opportunities.length === 0 && (
                        <div style={{ fontSize: '0.8rem', color: '#64748B', padding: '6px' }}>
                          No matching courses, schemes, or jobs found for &ldquo;{searchQuery}&rdquo;.
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>

            <div className={styles.topbarRight}>
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => {
                    setNotifOpen((p) => !p);
                    setProfileMenuOpen(false);
                    loadNotifications();
                  }}
                  title="Notifications"
                  aria-label="Notifications"
                >
                  🔔
                  {unreadCount > 0 && <span className={styles.notifBadge}>{unreadCount}</span>}
                </button>
                {notifOpen && (
                  <div className={styles.popoverDropdown} style={{ width: '320px', left: 'auto', right: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.82rem', color: '#35106F', marginBottom: '8px' }}>
                      Notifications ({notifications.length})
                    </div>
                    {notifications.length === 0 ? (
                      <div style={{ fontSize: '0.78rem', color: '#64748B' }}>No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px',
                            borderRadius: '10px',
                            border: '1px solid #EDE9FE',
                            background: n.read ? '#FFFFFF' : '#F5F3FF',
                            marginBottom: '6px',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.78rem', color: '#35106F' }}>{n.title}</div>
                          <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>{n.message}</div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className={styles.profileTrigger}
                  onClick={() => {
                    setProfileMenuOpen((p) => !p);
                    setNotifOpen(false);
                  }}
                >
                  <img
                    src={user?.avatar || '/assets/student -icons.png.jpeg'}
                    alt={user?.name || 'Skill Learner'}
                    className={styles.userAvatar}
                  />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#35106F' }}>{user?.name || 'Skill Learner'}</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B' }}>
                      {user?.portalLearnerId || user?.studentId || 'SD-LEARNER'}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#64748B' }}>▼</span>
                </button>

                {profileMenuOpen && (
                  <div className={styles.popoverDropdown} style={{ width: '210px', left: 'auto', right: 0 }}>
                    <button
                      type="button"
                      className={styles.navItem}
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/skill-development/profile');
                      }}
                    >
                      <span>👤</span>
                      <span>My Profile</span>
                    </button>
                    <button
                      type="button"
                      className={styles.navItem}
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/skill-development/settings');
                      }}
                    >
                      <span>⚙️</span>
                      <span>Settings</span>
                    </button>
                    <button
                      type="button"
                      className={styles.navItem}
                      style={{ color: '#B91C1C' }}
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

          {/* VERTICAL SCROLLABLE MAIN CONTENT */}
          <main className={styles.pageMain}>
            <Outlet />
          </main>
        </div>
      </div>

      <FloatingAiChatWidget />
    </div>
  );
};
