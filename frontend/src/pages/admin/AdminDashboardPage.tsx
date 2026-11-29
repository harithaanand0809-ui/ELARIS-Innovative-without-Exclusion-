import React, { useState, useEffect } from 'react';
import { adminService, AdminStats } from '../../services/adminService';
import { useNavigate } from 'react-router-dom';
import styles from './AdminCommon.module.css';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getDashboardOverview()
      .then((data) => {
        setStats(data.stats);
        setRecentActivity(data.recentActivity);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Platform Operational Overview</h1>
          <p className={styles.pageDesc}>Real-time metrics, user ecosystem stats, and critical audit streams</p>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={() => navigate('/admin/notifications')}>
          + Broadcast Announcement
        </button>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>Loading real-time platform statistics...</p>
      ) : (
        <>
          {/* STATS KPI GRID */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard} onClick={() => navigate('/admin/users')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Total Users</span>
              <span className={styles.statVal}>{stats?.totalUsers || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>● System Active</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/students')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Students</span>
              <span className={styles.statVal} style={{ color: '#7C18D4' }}>{stats?.totalStudents || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Enrolled Scholars</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/teachers')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Teachers</span>
              <span className={styles.statVal}>{stats?.totalTeachers || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Verified Instructors</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/tutors')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Tutors & Mentors</span>
              <span className={styles.statVal}>{(stats?.totalTutors || 0) + (stats?.totalMentors || 0)}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Peer Mentors</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/classrooms')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Active Classrooms</span>
              <span className={styles.statVal} style={{ color: '#2563EB' }}>{stats?.activeClassrooms || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{stats?.publicClasses} Public &bull; {stats?.privateClasses} Private</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/scholarships')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Scholarships</span>
              <span className={styles.statVal} style={{ color: '#D97706' }}>{stats?.totalScholarships || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>{stats?.verifiedScholarships} Verified</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/bpl')} style={{ cursor: 'pointer', background: '#FAF5FF', borderColor: '#D8B4FE' }}>
              <span className={styles.statLabel} style={{ color: '#7C18D4' }}>BPL Verification</span>
              <span className={styles.statVal} style={{ color: '#7C18D4' }}>{stats?.pendingBpl || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#7C18D4', fontWeight: 700 }}>Review Queue</span>
            </div>
            <div className={styles.statCard} onClick={() => navigate('/admin/safety')} style={{ cursor: 'pointer' }}>
              <span className={styles.statLabel}>Safety Desk</span>
              <span className={styles.statVal} style={{ color: '#DC2626' }}>{stats?.pendingSafety || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#DC2626', fontWeight: 700 }}>Incident Reports</span>
            </div>
          </div>

          {/* TWO COLUMN STREAM */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px' }}>
            {/* Quick Actions & Module Status */}
            <div className={styles.cardBox}>
              <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 800, color: 'var(--elaris-royal-purple)' }}>Administrative Quick Launch</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/students')}>
                  🎓 Student Roster
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/users')}>
                  👥 User Directory
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/bpl')}>
                  📄 BPL Free Access
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/scholarships')}>
                  🏅 Manage Schemes
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/attendance')}>
                  📅 Attendance Logs
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/ai-services')}>
                  🤖 AI Diagnostics
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/admin/audit-logs')}>
                  📜 Audit Trail
                </button>
              </div>

              <div style={{ marginTop: '20px', padding: '14px', background: '#FAF8FF', borderRadius: '12px', border: '1.5px solid var(--elaris-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.84rem', color: 'var(--elaris-royal-purple)' }}>ELARIS Platform Engine</strong>
                  <span className={`${styles.badge} ${styles.badgeGreen}`}>Operational ● Online</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  High-availability cloud cluster connected. Express REST endpoints active on Port 8787.
                </p>
              </div>
            </div>

            {/* Recent Audit Activities */}
            <div className={styles.cardBox}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--elaris-royal-purple)' }}>Recent Audit Stream</h3>
                <button type="button" style={{ background: 'none', border: 'none', color: 'var(--elaris-purple-light)', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }} onClick={() => navigate('/admin/audit-logs')}>
                  View All &rarr;
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {recentActivity.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No recent audit activity recorded.</p>
                ) : (
                  recentActivity.map((log) => (
                    <div key={log.logId} style={{ padding: '8px 12px', background: '#FAF8FF', borderRadius: '10px', border: '1.5px solid var(--elaris-border)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-primary)' }}>{log.action}</span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>By {log.actorName} ({log.actorRole})</span>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>{log.reason}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
