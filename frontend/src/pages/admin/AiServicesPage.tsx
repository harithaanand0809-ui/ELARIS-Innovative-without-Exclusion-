import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const AiServicesPage: React.FC = () => {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getAiServicesHealth()
      .then((data) => setServices(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>AI Services Monitoring & Diagnostics</h1>
          <p className={styles.pageDesc}>Real-time telemetry and health monitoring for LiveLingo, STT, TTS, ISL, and Ask ELARIS AI</p>
        </div>
      </div>

      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Service Name</th>
                <th>Model / Engine</th>
                <th>Status</th>
                <th>Latency (ms)</th>
                <th>Requests (24h)</th>
                <th>Error Rate</th>
                <th>Last Health Check</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>Querying AI health probes...</td></tr>
              ) : services.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>No AI services configured.</td></tr>
              ) : (
                services.map((s) => (
                  <tr key={s.serviceId}>
                    <td>
                      <div style={{ fontWeight: 800 }}>{s.serviceName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.description}</div>
                    </td>
                    <td><code style={{ fontSize: '0.72rem' }}>{s.modelName}</code></td>
                    <td>
                      <span className={`${styles.badge} ${s.status === 'ONLINE' ? styles.badgeGreen : s.status === 'DEGRADED' ? styles.badgeOrange : styles.badgeRed}`}>
                        ● {s.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: s.latencyMs < 150 ? '#059669' : '#D97706' }}>
                      {s.latencyMs} ms
                    </td>
                    <td>{Number(s.requestCount).toLocaleString()} reqs</td>
                    <td>
                      <span style={{ color: s.errorCount === 0 ? '#059669' : '#DC2626', fontWeight: 700 }}>
                        {((s.errorCount / s.requestCount) * 100).toFixed(2)}% ({s.errorCount} errs)
                      </span>
                    </td>
                    <td style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      {new Date(s.lastCheck).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
