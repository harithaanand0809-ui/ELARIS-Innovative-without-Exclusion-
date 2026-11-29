import React from 'react';
import { NavLink } from 'react-router-dom';
import { SwitcherBar } from '../../components/layout/SwitcherBar';

export const NotFoundPage: React.FC = () => {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#F8F6FC' }}>
      <SwitcherBar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '4rem', fontWeight: 900, color: '#5B16A8', marginBottom: '8px' }}>404</h1>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1E0A3C', marginBottom: '12px' }}>Page Not Found</h2>
        <p style={{ fontSize: '0.9rem', color: '#64748B', maxWidth: '420px', marginBottom: '24px' }}>
          The requested page could not be found. Use the switcher bar at the top or return to the main dashboard.
        </p>
        <NavLink
          to="/student/dashboard"
          style={{
            background: 'linear-gradient(135deg, #7C18D4 0%, #5B16A8 100%)',
            color: '#FFFFFF',
            textDecoration: 'none',
            padding: '10px 28px',
            borderRadius: '999px',
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          Return to Dashboard &rarr;
        </NavLink>
      </div>
    </div>
  );
};
