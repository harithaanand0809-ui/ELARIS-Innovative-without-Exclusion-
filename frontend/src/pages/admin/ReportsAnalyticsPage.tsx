import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const ReportsAnalyticsPage: React.FC = () => {
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportNotice, setExportNotice] = useState('');

  const fetchReports = () => {
    setLoading(true);
    adminService.getReportsSummary()
      .then((data) => setSummary(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const exportCSV = () => {
    if (!summary) return;
    const rows = [
      ['Metric', 'Value', 'Source Stream'],
      ['Total Registered Users', summary.totalUsers || 0, 'Users Directory'],
      ['Enrolled Students', summary.students || 0, 'Student Directory'],
      ['Faculty Teachers', summary.teachers || 0, 'Faculty Directory'],
      ['Active Classrooms', summary.classrooms || 0, 'Classrooms Registry'],
      ['Scholarships Managed', summary.scholarships || 0, 'Scholarships Registry'],
      ['BPL Welfare Applications', summary.bplApplications || 0, 'Welfare Applications'],
      ['Logged Attendance Records', summary.attendanceLogs || 0, 'Attendance Registry'],
      ['Safety & Incident Reports', summary.safetyIncidents || 0, 'Safety Registry'],
      ['Report Timestamp', summary.generatedAt ? new Date(summary.generatedAt).toISOString() : new Date().toISOString(), 'System Timestamp']
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `elaris_analytics_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportNotice('✓ Institutional report successfully exported as CSV.');
    setTimeout(() => setExportNotice(''), 4000);
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Institutional Reports & Platform Analytics</h1>
          <p className={styles.pageDesc}>Real-time system health, academic engagement, and welfare analytics computed across platform streams</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={styles.btnSecondary} onClick={() => window.print()}>
            🖨️ Print Report
          </button>
          <button className={styles.btnPrimary} onClick={exportCSV}>
            📥 Export CSV Audit
          </button>
        </div>
      </div>

      {exportNotice && (
        <div style={{ background: '#ECFDF5', border: '1.5px solid #10B981', color: '#065F46', padding: '10px 16px', borderRadius: '12px', marginBottom: '16px', fontSize: '0.82rem', fontWeight: 700 }}>
          {exportNotice}
        </div>
      )}

      {loading ? (
        <div className={styles.loadingSpinner}>Aggregating platform analytics...</div>
      ) : (
        <>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Total Platform Accounts</span>
              <span className={styles.statVal}>{summary?.totalUsers || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Verified Students, Teachers & Staff</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Active Classrooms</span>
              <span className={styles.statVal} style={{ color: '#059669' }}>{summary?.classrooms || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Curriculum & Digital Sections</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Welfare Beneficiaries</span>
              <span className={styles.statVal} style={{ color: '#D97706' }}>{summary?.bplApplications || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>BPL & Equal Access Subsidies</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Safety Incidents</span>
              <span className={styles.statVal} style={{ color: '#DC2626' }}>{summary?.safetyIncidents || 0}</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Campus & Digital Reports</span>
            </div>
          </div>

          <div className={styles.tableCard} style={{ marginTop: '20px' }}>
            <div className={styles.tableHeader}>
              <div className={styles.tableTitle}>Key Performance Indicators (Platform Aggregate)</div>
              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Generated at: {summary?.generatedAt ? new Date(summary.generatedAt).toLocaleString() : 'Just now'}
              </span>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Metric Description</th>
                  <th>Current Count</th>
                  <th>Status & Engagement</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 700 }}>User Base</td>
                  <td>Student Registrations</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.students || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgeActive}`}>Active In Learning</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Faculty</td>
                  <td>Teacher & Educator Accounts</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.teachers || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgeActive}`}>Class Facilitators</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Academics</td>
                  <td>Classrooms & Virtual Rooms</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.classrooms || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgeActive}`}>Operational</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Equal Access</td>
                  <td>Scholarship Programs</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.scholarships || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgePending}`}>Verified & Granted</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Welfare</td>
                  <td>BPL Subsidy Requests</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.bplApplications || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgePending}`}>Review & Subsidized</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Compliance</td>
                  <td>Attendance Records Processed</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.attendanceLogs || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgeActive}`}>Audited</span></td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Safety</td>
                  <td>Reported Grievances & Flags</td>
                  <td style={{ fontWeight: 800, color: 'var(--elaris-purple)' }}>{summary?.safetyIncidents || 0}</td>
                  <td><span className={`${styles.badge} ${styles.badgeResolved}`}>Monitored</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
export default ReportsAnalyticsPage;
