import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F8F6FC', color: '#5B16A8', fontFamily: 'inherit' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '4px solid #DDD6FE', borderTopColor: '#5B16A8', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <p style={{ fontWeight: 700, fontSize: '0.9rem' }}>Verifying institutional access...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If role restriction is set, verify authorization
  if (allowedRoles && allowedRoles.length > 0) {
    const adminRoles = ['primary_admin', 'admin', 'moderator'];
    const isUserAdmin = adminRoles.includes(user.role);
    const requiresAdmin = allowedRoles.some((r) => adminRoles.includes(r));

    const isMatch = allowedRoles.includes(user.role) || (requiresAdmin && isUserAdmin);

    if (!isMatch) {
      console.warn(`[Route Guard Blocked]: User with role '${user.role}' attempted unauthorized access to '${location.pathname}'.`);
      // Redirect to user's rightful dashboard
      if (isUserAdmin) {
        return <Navigate to="/admin/dashboard" replace />;
      }
      if (user.role === 'teacher') {
        return <Navigate to="/teacher/dashboard" replace />;
      }
      if (user.role === 'returning_learner') {
        return <Navigate to="/returning-learner/dashboard" replace />;
      }
      if (user.role === 'skill_learner') {
        return <Navigate to="/skill-development/dashboard" replace />;
      }
      if (user.role === 'isl_student') {
        return <Navigate to="/isl/dashboard" replace />;
      }
      return <Navigate to="/student/dashboard" replace />;
    }
  }

  return children;
};
