import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';

interface PortalNavItem {
  label: string;
  dashboardTo: string;
  loginTo: string;
  allowedRoles?: UserRole[];
  matchPrefix: string;
  exact?: boolean;
  isPrimaryBadge?: boolean;
}

const ADMIN_ROLES: UserRole[] = ['primary_admin', 'admin', 'moderator'];

export const SwitcherBar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const canAccessPortal = (allowedRoles?: UserRole[]) => {
    if (!isAuthenticated || !user || !allowedRoles || allowedRoles.length === 0) return false;
    const isAdmin = ADMIN_ROLES.includes(user.role);
    const adminAllowed = allowedRoles.some((r) => ADMIN_ROLES.includes(r));
    return allowedRoles.includes(user.role) || (isAdmin && adminAllowed);
  };

  const portalOptions: PortalNavItem[] = [
    {
      label: 'ELARIS Platform',
      dashboardTo: '/',
      loginTo: '/login',
      allowedRoles: ['student', 'teacher', 'returning_learner', 'skill_learner', 'isl_student', 'primary_admin', 'admin', 'moderator'],
      matchPrefix: '/',
      exact: true,
    },
    {
      label: 'Login / Register',
      dashboardTo: '/login',
      loginTo: '/login',
      matchPrefix: '/login',
    },
    {
      label: 'Student Portal',
      dashboardTo: '/student/dashboard',
      loginTo: '/login',
      allowedRoles: ['student'],
      matchPrefix: '/student',
    },
    {
      label: 'Teacher Portal',
      dashboardTo: '/teacher/dashboard',
      loginTo: '/login',
      allowedRoles: ['teacher'],
      matchPrefix: '/teacher',
    },
    {
      label: 'Returning Learner Portal',
      dashboardTo: '/returning-learner/dashboard',
      loginTo: '/returning-learner/login',
      allowedRoles: ['returning_learner', 'primary_admin', 'admin'],
      matchPrefix: '/returning-learner',
    },
    {
      label: 'Skill Development Portal',
      dashboardTo: '/skill-development/dashboard',
      loginTo: '/skill-development/login',
      allowedRoles: ['skill_learner', 'primary_admin', 'admin'],
      matchPrefix: '/skill-development',
    },
    {
      label: 'ISL Portal',
      dashboardTo: '/isl/dashboard',
      loginTo: '/isl/login',
      allowedRoles: ['isl_student', 'primary_admin', 'admin'],
      matchPrefix: '/isl',
    },
    {
      label: 'Admin Portal',
      dashboardTo: '/admin/dashboard',
      loginTo: '/login',
      allowedRoles: ADMIN_ROLES,
      matchPrefix: '/admin',
      isPrimaryBadge: true,
    },
  ];

  const isPortalSelected = (item: PortalNavItem) => {
    if (item.exact) return pathname === item.matchPrefix;
    if (item.matchPrefix === '/admin') {
      return pathname.startsWith('/admin') && pathname !== '/admin/users';
    }
    if (item.matchPrefix === '/login') {
      return pathname === '/login';
    }
    return pathname.startsWith(item.matchPrefix);
  };

  return (
    <header className="global-switcher-bar" aria-label="ELARIS Platform Portal Taskbar">
      <div className="global-switcher-left">
        <nav className="global-switcher-links">
          {portalOptions.map((item) => {
            const targetPath =
              item.label === 'Login / Register'
                ? item.loginTo
                : canAccessPortal(item.allowedRoles)
                ? item.dashboardTo
                : item.loginTo;
            const active = isPortalSelected(item);

            return (
              <Link
                key={item.label}
                to={targetPath}
                className={`global-switcher-link ${active ? 'active' : ''} ${
                  item.isPrimaryBadge ? 'admin-badge' : ''
                }`.trim()}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            to={canAccessPortal(ADMIN_ROLES) ? '/admin/users' : '/login'}
            className={`global-switcher-link ${pathname === '/admin/users' ? 'active' : ''}`.trim()}
          >
            User Admin
          </Link>
        </nav>
      </div>

      <div className="global-switcher-right">
        {isAuthenticated && user ? (
          <span className="global-switcher-user">
            <span>
              👤 <strong>{user.name}</strong>{' '}
              <code className="global-switcher-role">{user.adminRole || user.role}</code>
            </span>
            <button type="button" onClick={handleLogout} className="global-switcher-logout">
              Logout
            </button>
          </span>
        ) : (
          <span className="global-switcher-status">ELARIS Platform &bull; System Active</span>
        )}
      </div>
    </header>
  );
};
