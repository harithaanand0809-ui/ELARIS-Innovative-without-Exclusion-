import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { CertificateViewModal } from '../../components/certificates/CertificateViewModal';
import styles from './AdminCommon.module.css';

export const CertificateAdminPage: React.FC = () => {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    totalIssued: 0,
    validCount: 0,
    revokedCount: 0,
    publicClassroomCount: 0,
    privateClassroomCount: 0,
    courseCompletionCount: 0,
    assessmentCount: 0,
    workshopCount: 0,
    specialAchievementCount: 0,
    topRankersCount: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedCert, setSelectedCert] = useState<any | null>(null);
  const [viewingCert, setViewingCert] = useState<any | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const [teacherRequests, setTeacherRequests] = useState<any[]>([]);

  // Issue Form State
  const [newCert, setNewCert] = useState({
    studentId: 'usr-student-999',
    studentName: 'Ananya Sharma',
    studentDepartment: 'B.E. Computer Science and Engineering',
    category: 'PUBLIC_CLASSROOM',
    certificateType: 'Top 1 (Gold Medal Honors)',
    title: 'Advanced Data Structures & Algorithms - Gold Honors',
    rank: 1,
    score: 100,
    totalMarks: 100,
    percentage: 100,
    grade: 'O (Outstanding)',
    skillsAcquired: 'Dynamic Programming, Graph Algorithms, Tree Structures',
    templateId: 'gold_honors',
    issuingOrganization: 'ELARIS Public Classroom Academic Council',
    issuingAuthority: 'Prof. Dr. R. Sundaram, Dean of Academic Affairs',
  });

  const fetchCerts = () => {
    setLoading(true);
    adminService
      .getCertificates({
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: searchQuery || undefined,
      })
      .then((data) => {
        setCertificates(data.certificates);
        if (data.analytics) setAnalytics(data.analytics);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const fetchRequests = () => {
    adminService
      .getCertificateRequests()
      .then((data) => setTeacherRequests(data))
      .catch(console.error);
  };

  useEffect(() => {
    fetchCerts();
    fetchRequests();
  }, [categoryFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCerts();
  };

  const handleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCert || !revokeReason.trim()) {
      alert('Mandatory revocation reason is required.');
      return;
    }

    try {
      await adminService.revokeCertificate(selectedCert.id || selectedCert.certificateNumber, revokeReason.trim());
      setSelectedCert(null);
      setRevokeReason('');
      fetchCerts();
      alert('Certificate revoked with immutable audit trail.');
    } catch (err: any) {
      alert('Action failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReissue = async (cert: any) => {
    const remarks = prompt(`Enter administrative remarks to reinstate ${cert.certificateNumber}:`, 'Administrative review completed and criteria verified.');
    if (remarks === null) return;

    try {
      await adminService.reissueCertificate(cert.id || cert.certificateNumber, remarks);
      fetchCerts();
      alert(`Certificate ${cert.certificateNumber} successfully re-instated.`);
    } catch (err: any) {
      alert('Reissue failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminService.issueCertificate({
        ...newCert,
        skillsAcquired: newCert.skillsAcquired.split(',').map((s) => s.trim()),
      });
      setShowIssueModal(false);
      fetchCerts();
      alert(`Certificate issued successfully! Recipient has been notified.`);
    } catch (err: any) {
      alert('Failed to issue certificate: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReviewRequest = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    try {
      await adminService.reviewCertificateRequest(requestId, action, action === 'APPROVE' ? 'Approved by Admin' : 'Review criteria not met');
      fetchRequests();
      fetchCerts();
      alert(`Teacher request has been ${action === 'APPROVE' ? 'approved and certificate issued' : 'rejected'}.`);
    } catch (err: any) {
      alert('Action failed: ' + err.message);
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Digital Certificates & Credentials Ledger</h1>
          <p className={styles.pageDesc}>
            Manage, issue, audit, and verify accredited academic credentials across Public Classrooms, Courses, and Special Achievements
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setShowRequestsModal(true)}
          >
            📋 Faculty Recommendations ({teacherRequests.filter((r) => r.status === 'PENDING').length})
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setShowIssueModal(true)}
          >
            + Issue New Certificate
          </button>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px', marginBottom: '20px' }}>
        <div className={styles.cardBox} style={{ padding: '14px 18px' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Total Issued</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: '4px 0 0 0' }}>{analytics.totalIssued}</h3>
        </div>
        <div className={styles.cardBox} style={{ padding: '14px 18px', borderLeft: '4px solid #10B981' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Active & Valid</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#059669', margin: '4px 0 0 0' }}>{analytics.validCount}</h3>
        </div>
        <div className={styles.cardBox} style={{ padding: '14px 18px', borderLeft: '4px solid #EF4444' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Revoked</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#DC2626', margin: '4px 0 0 0' }}>{analytics.revokedCount}</h3>
        </div>
        <div className={styles.cardBox} style={{ padding: '14px 18px', borderLeft: '4px solid #F59E0B' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Top Rankers (1–5)</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#D97706', margin: '4px 0 0 0' }}>{analytics.topRankersCount}</h3>
        </div>
        <div className={styles.cardBox} style={{ padding: '14px 18px', borderLeft: '4px solid #7C18D4' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Public Classes</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#7C18D4', margin: '4px 0 0 0' }}>{analytics.publicClassroomCount}</h3>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className={styles.cardBox} style={{ padding: '14px 20px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '280px' }}>
            <input
              type="text"
              placeholder="Search by ID, recipient, course, or department..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.input}
              style={{ padding: '6px 12px' }}
            />
            <button type="submit" className={styles.primaryBtn} style={{ padding: '6px 14px' }}>Search</button>
          </form>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>Category:</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={styles.select}
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
              >
                <option value="ALL">All Categories</option>
                <option value="PUBLIC_CLASSROOM">Public Classroom</option>
                <option value="PRIVATE_CLASSROOM">Private Classroom</option>
                <option value="COURSE_COMPLETION">Course Completion</option>
                <option value="ASSESSMENT_ACHIEVEMENT">Assessment Achievement</option>
                <option value="WORKSHOP_TRAINING">Workshops & Training</option>
                <option value="SPECIAL_ACHIEVEMENT">Special Achievements</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={styles.select}
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
              >
                <option value="ALL">All Statuses</option>
                <option value="VALID">Valid Only</option>
                <option value="REVOKED">Revoked Only</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Certificates Data Table */}
      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Credential ID</th>
                <th>Recipient Scholar</th>
                <th>Award / Title</th>
                <th>Category & Type</th>
                <th>Rank / Score</th>
                <th>Issue Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px' }}>Loading certificates ledger...</td>
                </tr>
              ) : certificates.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '2rem' }}>🎓</span>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1E293B' }}>No Certificates Issued Yet</h4>
                      <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B', maxWidth: '450px' }}>
                        Certificates will appear here when students complete eligible learning activities and their achievements are verified.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                certificates.map((c) => (
                  <tr key={c.id || c.certificateNumber}>
                    <td>
                      <code>{c.certificateNumber}</code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: '#0F172A' }}>{c.studentName}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{c.studentDepartment}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#1E293B', fontSize: '0.84rem' }}>{c.title}</div>
                      <div style={{ fontSize: '0.7rem', color: '#7C18D4' }}>{c.issuingOrganization}</div>
                    </td>
                    <td>
                      <span className={styles.badge} style={{ background: '#F1F5F9', color: '#334155', display: 'block', marginBottom: '2px' }}>
                        {c.category?.replace(/_/g, ' ')}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{c.certificateType}</span>
                    </td>
                    <td>
                      {c.rank ? (
                        <span className={styles.badge} style={{ background: c.rank === 1 ? '#FEF3C7' : c.rank === 2 ? '#F1F5F9' : '#FAF5FF', color: c.rank === 1 ? '#B45309' : '#334155', fontWeight: 800 }}>
                          {c.rank === 1 ? '🥇 Rank #1' : c.rank === 2 ? '🥈 Rank #2' : c.rank === 3 ? '🥉 Rank #3' : `🎖️ Rank #${c.rank}`}
                        </span>
                      ) : c.percentage ? (
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#059669' }}>{c.percentage}% ({c.grade || 'A'})</span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Verified</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.76rem' }}>{c.issueDate}</td>
                    <td>
                      <span className={`${styles.badge} ${c.status === 'VALID' || c.verified ? styles.badgeGreen : styles.badgeRed}`}>
                        {c.status === 'VALID' || c.verified ? 'VALID CREDENTIAL ✓' : 'REVOKED ⚠'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                          onClick={() => setViewingCert(c)}
                        >
                          👁️ View
                        </button>
                        <a
                          href={`/verify-certificate/${c.certificateNumber}`}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.72rem', textDecoration: 'none' }}
                        >
                          🛡️ URL
                        </a>
                        {c.status === 'VALID' || c.verified ? (
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                            onClick={() => setSelectedCert(c)}
                          >
                            Revoke
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.primaryBtn}
                            style={{ padding: '3px 8px', fontSize: '0.72rem', background: '#059669' }}
                            onClick={() => handleReissue(c)}
                          >
                            Reissue
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revocation Modal */}
      {selectedCert && (
        <div className={styles.modalOverlay} onClick={() => setSelectedCert(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Revoke Credential: {selectedCert.certificateNumber}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedCert(null)}>&times;</button>
            </div>
            <form onSubmit={handleRevoke} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                You are executing an immutable administrative revocation for credential <strong>{selectedCert.certificateNumber}</strong> awarded to <strong>{selectedCert.studentName}</strong>.
              </p>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                  Mandatory Audit Revocation Reason
                </label>
                <textarea
                  placeholder="e.g. Assessment integrity review or non-fulfillment of lab modules..."
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  style={{ width: '100%', minHeight: '80px', padding: '10px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setSelectedCert(null)}>Cancel</button>
                <button type="submit" className={styles.dangerBtn}>Confirm Revocation &rarr;</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Certificate Modal */}
      {showIssueModal && (
        <div className={styles.modalOverlay} onClick={() => setShowIssueModal(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Issue New Academic Certificate</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setShowIssueModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleIssueSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Recipient Student ID</label>
                  <input
                    type="text"
                    value={newCert.studentId}
                    onChange={(e) => setNewCert({ ...newCert, studentId: e.target.value })}
                    className={styles.input}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Student Name</label>
                  <input
                    type="text"
                    value={newCert.studentName}
                    onChange={(e) => setNewCert({ ...newCert, studentName: e.target.value })}
                    className={styles.input}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Category</label>
                  <select
                    value={newCert.category}
                    onChange={(e) => setNewCert({ ...newCert, category: e.target.value })}
                    className={styles.select}
                  >
                    <option value="PUBLIC_CLASSROOM">Public Classroom</option>
                    <option value="PRIVATE_CLASSROOM">Private Classroom</option>
                    <option value="COURSE_COMPLETION">Course Completion</option>
                    <option value="ASSESSMENT_ACHIEVEMENT">Assessment Achievement</option>
                    <option value="WORKSHOP_TRAINING">Workshops & Training</option>
                    <option value="SPECIAL_ACHIEVEMENT">Special Achievement</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Certificate Type</label>
                  <input
                    type="text"
                    value={newCert.certificateType}
                    onChange={(e) => setNewCert({ ...newCert, certificateType: e.target.value })}
                    className={styles.input}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Certificate Title</label>
                <input
                  type="text"
                  value={newCert.title}
                  onChange={(e) => setNewCert({ ...newCert, title: e.target.value })}
                  className={styles.input}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700 }}>Cohort Rank</label>
                  <input
                    type="number"
                    value={newCert.rank || ''}
                    onChange={(e) => setNewCert({ ...newCert, rank: Number(e.target.value) || 0 })}
                    className={styles.input}
                    placeholder="1 to 5"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700 }}>Score</label>
                  <input
                    type="number"
                    value={newCert.score || ''}
                    onChange={(e) => setNewCert({ ...newCert, score: Number(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700 }}>Percentage</label>
                  <input
                    type="number"
                    value={newCert.percentage || ''}
                    onChange={(e) => setNewCert({ ...newCert, percentage: Number(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700 }}>Grade</label>
                  <input
                    type="text"
                    value={newCert.grade}
                    onChange={(e) => setNewCert({ ...newCert, grade: e.target.value })}
                    className={styles.input}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Verified Skills (Comma Separated)</label>
                <input
                  type="text"
                  value={newCert.skillsAcquired}
                  onChange={(e) => setNewCert({ ...newCert, skillsAcquired: e.target.value })}
                  className={styles.input}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setShowIssueModal(false)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn}>Generate & Issue Certificate &rarr;</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Faculty Recommendations Modal */}
      {showRequestsModal && (
        <div className={styles.modalOverlay} onClick={() => setShowRequestsModal(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Faculty Certificate Recommendations</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setShowRequestsModal(false)}>&times;</button>
            </div>
            <div style={{ maxHeight: '450px', overflowY: 'auto' }}>
              {teacherRequests.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '20px', color: '#64748B' }}>No pending recommendations submitted by faculty.</p>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Faculty</th>
                      <th>Student</th>
                      <th>Achievement</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacherRequests.map((req) => (
                      <tr key={req.id}>
                        <td>{req.teacherName}</td>
                        <td style={{ fontWeight: 800 }}>{req.studentName}</td>
                        <td style={{ fontSize: '0.8rem' }}>{req.achievementTitle}</td>
                        <td style={{ fontSize: '0.75rem', color: '#475569' }}>{req.recommendationReason}</td>
                        <td>
                          <span className={styles.badge} style={{ background: req.status === 'APPROVED' ? '#DCFCE7' : req.status === 'PENDING' ? '#FEF3C7' : '#FEE2E2', color: req.status === 'APPROVED' ? '#15803D' : req.status === 'PENDING' ? '#B45309' : '#B91C1C' }}>
                            {req.status}
                          </span>
                        </td>
                        <td>
                          {req.status === 'PENDING' && (
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                type="button"
                                className={styles.primaryBtn}
                                style={{ padding: '3px 8px', fontSize: '0.7rem', background: '#059669' }}
                                onClick={() => handleReviewRequest(req.id, 'APPROVE')}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className={styles.dangerBtn}
                                style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                                onClick={() => handleReviewRequest(req.id, 'REJECT')}
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* High-Fidelity Parchment Certificate View Modal */}
      {viewingCert && (
        <CertificateViewModal
          certificate={viewingCert}
          onClose={() => setViewingCert(null)}
        />
      )}
    </div>
  );
};
