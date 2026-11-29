import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const AttendanceAdminPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Correction Modal
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState('PRESENT');
  const [reason, setReason] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const fetchAttendance = () => {
    setLoading(true);
    adminService.getAttendanceRecords()
      .then((data) => setRecords(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const handleCorrect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord || !reason.trim()) {
      alert('A mandatory administrative audit reason is required to correct attendance.');
      return;
    }

    try {
      const res = await adminService.correctAttendance(selectedRecord.id, newStatus, reason.trim());
      setActionMsg(res.message);
      setSelectedRecord(null);
      setReason('');
      fetchAttendance();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Correction failed.');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Classroom Attendance Monitor & Auditing</h1>
          <p className={styles.pageDesc}>Audit classroom session attendance registers with strict authorized correction tracking</p>
        </div>
      </div>

      {actionMsg && (
        <div style={{ background: '#ECFDF5', border: '1px solid #10B981', color: '#065F46', padding: '10px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.82rem', fontWeight: 700 }}>
          {actionMsg}
        </div>
      )}

      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Student ID</th>
                <th>Subject & Session</th>
                <th>Classroom</th>
                <th>Date</th>
                <th>Status</th>
                <th>Verified By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '24px' }}>Loading attendance records...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '24px' }}>No attendance records found.</td></tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id}>
                    <td><code>{r.id}</code></td>
                    <td style={{ fontWeight: 800 }}>{r.studentId}</td>
                    <td>
                      <div>{r.subject}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{r.session}</div>
                    </td>
                    <td>{r.classroom}</td>
                    <td>{r.date}</td>
                    <td>
                      <span className={`${styles.badge} ${r.status === 'PRESENT' ? styles.badgeGreen : styles.badgeRed}`}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.74rem', color: '#475569' }}>{r.verifiedBy}</td>
                    <td>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                        onClick={() => {
                          setSelectedRecord(r);
                          setNewStatus(r.status === 'PRESENT' ? 'ABSENT' : 'PRESENT');
                        }}
                      >
                        Correct Attendance
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRecord && (
        <div className={styles.modalOverlay} onClick={() => setSelectedRecord(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Authorized Attendance Correction</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedRecord(null)}>&times;</button>
            </div>
            <form onSubmit={handleCorrect} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ background: '#FAF5FF', padding: '10px', borderRadius: '8px', fontSize: '0.8rem' }}>
                <div><strong>Student:</strong> {selectedRecord.studentId}</div>
                <div><strong>Subject:</strong> {selectedRecord.subject} ({selectedRecord.date})</div>
                <div><strong>Current Recorded Status:</strong> <span className={`${styles.badge} ${selectedRecord.status === 'PRESENT' ? styles.badgeGreen : styles.badgeRed}`}>{selectedRecord.status}</span></div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Corrected Status</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className={styles.selectInput} style={{ width: '100%' }}>
                  <option value="PRESENT">PRESENT</option>
                  <option value="ABSENT">ABSENT</option>
                  <option value="LATE">LATE</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                  Mandatory Administrative Correction Reason
                </label>
                <textarea
                  placeholder="e.g. Authorized medical leave certificate produced and approved by HOD..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  style={{ width: '100%', minHeight: '80px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setSelectedRecord(null)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn}>Save Correction with Audit Trail &rarr;</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
