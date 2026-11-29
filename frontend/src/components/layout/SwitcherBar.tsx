import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const SwitcherBar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="global-switcher-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflowX: 'auto' }}>
        <span style={{ color: '#C4B5FD', fontWeight: 700, fontSize: '11px', whiteSpace: 'nowrap' }}>ELARIS Platform:</span>
        <nav className="global-switcher-links">
          <NavLink to="/login" className={({ isActive }) => `global-switcher-link ${isActive ? 'active' : ''}`}>Login / Register</NavLink>
          <NavLink to="/student/dashboard" className={({ isActive }) => `global-switcher-link ${isActive ? 'active' : ''}`}>Student Portal</NavLink>
          <NavLink to="/teacher/dashboard" className={({ isActive }) => `global-switcher-link ${isActive ? 'active' : ''}`}>Teacher Portal</NavLink>
          <NavLink to="/admin/dashboard" className={({ isActive }) => `global-switcher-link ${isActive ? 'active' : ''}`} style={{ background: '#7C18D4', color: '#FFFFFF', fontWeight: 800 }}>Admin Portal ★</NavLink>
          <NavLink to="/admin/users" className={({ isActive }) => `global-switcher-link ${isActive ? 'active' : ''}`}>User Admin</NavLink>
        </nav>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {isAuthenticated && user ? (
          <span style={{ color: '#E2E8F0', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>👤 <strong>{user.name}</strong> <code style={{ background: 'rgba(255,255,255,0.15)', padding: '1px 5px', borderRadius: '4px' }}>{user.adminRole || user.role}</code></span>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                background: 'rgba(239, 68, 68, 0.25)',
                border: '1px solid #EF4444',
                color: '#FCA5A5',
                padding: '1px 7px',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              Logout
            </button>
          </span>
        ) : (
          <span style={{ color: '#A78BFA', fontSize: '10px', whiteSpace: 'nowrap' }}>ELARIS Platform &bull; System Active</span>
        )}
      </div>
    </header>
  );
};
