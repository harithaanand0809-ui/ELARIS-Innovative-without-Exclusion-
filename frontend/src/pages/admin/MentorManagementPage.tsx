import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const MentorManagementPage: React.FC = () => {
  const [mentors, setMentors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMentor, setSelectedMentor] = useState<any | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const fetchMentors = () => {
    setLoading(true);
    adminService.getMentors()
      .then((data: any) => setMentors(Array.isArray(data) ? data : (data?.mentors || [])))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMentors();
  }, []);

  const handleDecision = async (mentorId: string, status: string) => {
    const reason = actionReason.trim() || `Administrative decision: marked as ${status}`;
    try {
      const res = await adminService.updateMentorVerification(mentorId, status, reason);
      setActionMsg(res.message);
      setSelectedMentor(null);
      setActionReason('');
      fetchMentors();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Operation failed');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Academic & Career Mentor Management</h1>
          <p className={styles.pageDesc}>Verify qualifications, domain expertise, and active mentorship connections</p>
        </div>
      </div>

      {actionMsg && (
        <div style={{ background: '#ECFDF5', border: '1.5px solid #10B981', color: '#065F46', padding: '10px 16px', borderRadius: '12px', marginBottom: '16px', fontSize: '0.82rem', fontWeight: 700 }}>
          ✓ {actionMsg}
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Mentors</span>
          <span className={styles.statVal}>{mentors.length}</span>
          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Higher Education & Career Mentors</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Verified Mentors</span>
          <span className={styles.statVal} style={{ color: '#059669' }}>
            {mentors.filter((m) => m.verificationStatus === 'verified').length}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>Active for Student Discovery</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Pending Verification</span>
          <span className={styles.statVal} style={{ color: '#D97706' }}>
            {mentors.filter((m) => m.verificationStatus === 'pending').length}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#D97706', fontWeight: 700 }}>Review Queue</span>
        </div>
      </div>

      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Mentor ID</th>
                <th>Mentor Name</th>
                <th>Domain / Specialization</th>
                <th>Institution / Background</th>
                <th>Verification Status</th>
                <th>Account</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    Loading mentor records...
                  </td>
                </tr>
              ) : mentors.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#94A3B8' }}>
                    No mentors currently registered.
                  </td>
                </tr>
              ) : (
                mentors.map((m) => (
                  <tr key={m.userId}>
                    <td><code>{m.userId}</code></td>
                    <td>
                      <strong style={{ color: 'var(--text-primary)' }}>{m.name}</strong>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{m.email}</div>
                    </td>
                    <td>{m.department || 'Higher Education Guidance'}</td>
                    <td>{m.institution || 'State Technical Directorate'}</td>
                    <td>
                      <span className={`${styles.badge} ${m.verificationStatus === 'verified' ? styles.badgeGreen : styles.badgeOrange}`}>
                        {m.verificationStatus || 'verified'}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${m.status === 'active' ? styles.badgeGreen : styles.badgeRed}`}>
                        {m.status || 'active'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                          onClick={() => setSelectedMentor(m)}
                        >
                          Review & Verify
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedMentor && (
        <div className={styles.modalOverlay} onClick={() => setSelectedMentor(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Mentor Verification: {selectedMentor.name}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedMentor(null)}>&times;</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.82rem' }}>
                <div><strong>Mentor ID:</strong> {selectedMentor.userId}</div>
                <div><strong>Email:</strong> {selectedMentor.email}</div>
                <div><strong>Phone:</strong> {selectedMentor.phone || 'N/A'}</div>
                <div><strong>Domain:</strong> {selectedMentor.department}</div>
                <div><strong>Qualifications:</strong> {selectedMentor.qualifications || 'Ph.D. / M.Tech'}</div>
                <div><strong>Experience:</strong> {selectedMentor.teachingExperience || '10+ Years Mentorship'}</div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Administrative Review Reason / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Verified university credentials and domain record"
                  className={styles.searchInput}
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={() => handleDecision(selectedMentor.userId, 'rejected')}
                >
                  Reject Application
                </button>
                <button
                  type="button"
                  className={styles.successBtn}
                  onClick={() => handleDecision(selectedMentor.userId, 'verified')}
                >
                  ✓ Approve & Verify Mentor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
