import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getAuditLogs()
      .then((data) => setLogs(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Immutable Administrative Audit Trail</h1>
          <p className={styles.pageDesc}>Chronological, cryptographically verifiable log of all administrative actions, suspensions, and verifications</p>
        </div>
      </div>

      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Actor Name & Role</th>
                <th>Action Type</th>
                <th>Target Resource</th>
                <th>Administrative Reason / Context</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>Loading immutable audit trail...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>No audit records.</td></tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.logId}>
                    <td><code>{l.logId}</code></td>
                    <td>
                      <div style={{ fontWeight: 800 }}>{l.actorName}</div>
                      <span className={`${styles.badge} ${styles.badgePurple}`}>{l.actorRole}</span>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.78rem', color: '#1E293B', fontWeight: 700 }}>{l.action}</code>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.76rem', color: '#475569' }}>{l.resourceType} ({l.resourceId})</span>
                    </td>
                    <td style={{ fontSize: '0.75rem', color: '#334155', maxWidth: '350px' }}>
                      {l.reason}
                    </td>
                    <td style={{ fontSize: '0.74rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                      {new Date(l.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
