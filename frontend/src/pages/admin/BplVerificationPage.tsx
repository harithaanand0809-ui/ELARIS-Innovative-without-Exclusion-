import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { adminService } from '../../services/adminService';
import { resolveBackendUrl } from '../../services/api';
import styles from './AdminCommon.module.css';

export const BplVerificationPage: React.FC = () => {
  const [applications, setApplications] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({
    total: 0,
    pending: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchApps = () => {
    setLoading(true);
    adminService
      .getBplApplications({ q: searchQuery, status: statusFilter !== 'all' ? statusFilter : undefined })
      .then((data: any) => {
        if (Array.isArray(data)) {
          setApplications(data);
        } else if (data?.applications) {
          setApplications(data.applications);
          if (data.stats) setStats(data.stats);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchApps();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchApps();
  };

  const handleApprove = async (app: any) => {
    try {
      const targetId = app.applicationId || app.studentId || app._id;
      const res = await adminService.approveBplApplication(
        targetId,
        reviewReason.trim() || 'AAY Ration card and annual income confirmed eligible.'
      );
      setActionMsg(`Approved BPL Free Access for ${app.studentName}.`);
      setSelectedApp(null);
      setReviewReason('');
      fetchApps();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Approval failed.');
    }
  };

  const handleReject = async (app: any) => {
    if (!reviewReason.trim()) {
      alert('Please enter a specific reason for rejection in the notes field.');
      return;
    }
    try {
      const targetId = app.applicationId || app.studentId || app._id;
      const res = await adminService.rejectBplApplication(targetId, reviewReason.trim());
      setActionMsg(`Rejected application for ${app.studentName}.`);
      setSelectedApp(null);
      setReviewReason('');
      fetchApps();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Rejection failed.');
    }
  };

  const handleRequestResubmission = async (app: any) => {
    const notes = reviewReason.trim() || 'Please re-upload a clearer scan of your Tahsildar Income Certificate.';
    try {
      const targetId = app.applicationId || app.studentId || app._id;
      const res = await adminService.requestResubmissionBplApplication(targetId, notes);
      setActionMsg(`Requested resubmission from ${app.studentName}.`);
      setSelectedApp(null);
      setReviewReason('');
      fetchApps();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Resubmission request failed.');
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <div style={{ fontSize: '0.78rem', color: '#7C18D4', fontWeight: 700, marginBottom: '4px' }}>
            Admin Portal / Welfare & Grants / BPL Verification
          </div>
          <h1 className={styles.pageTitle}>BPL Verification & Management</h1>
          <p className={styles.pageDesc}>
            Review student applications, verify eligibility, and manage educational assistance records.
          </p>
        </div>
      </div>

      {actionMsg && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #10B981',
            color: '#065F46',
            padding: '12px 18px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          ✓ {actionMsg}
        </div>
      )}

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#FAF5FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            📑
          </div>
          <div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1E293B' }}>{stats.total || applications.length}</div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>Total Applications</div>
          </div>
        </div>

        <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            ⏳
          </div>
          <div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#D97706' }}>
              {stats.pending || applications.filter((a) => a.status === 'pending').length}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>Pending Verification</div>
          </div>
        </div>

        <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            ✓
          </div>
          <div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#059669' }}>
              {stats.approved || applications.filter((a) => a.status === 'verified' || a.isVerified).length}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>Approved Applications</div>
          </div>
        </div>

        <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            ❌
          </div>
          <div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#DC2626' }}>
              {stats.rejected || applications.filter((a) => a.status === 'rejected').length}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>Rejected Applications</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          background: '#FFFFFF',
          padding: '14px 18px',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          marginBottom: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            placeholder="Search by student name, ID, or application ref..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.84rem',
            }}
          />
          <button type="submit" className={styles.secondaryBtn} style={{ padding: '8px 14px' }}>
            🔍 Search
          </button>
        </form>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.82rem',
              background: '#FFFFFF',
            }}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="verified">Approved / Verified</option>
            <option value="rejected">Rejected</option>
            <option value="more_information_required">Resubmission Required</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>App ID</th>
                <th>Student</th>
                <th>Department</th>
                <th>Submitted Documents</th>
                <th>Annual Income</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '28px' }}>
                    Loading BPL applications...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '28px' }}>
                    No BPL applications found matching criteria.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.applicationId || app.studentId}>
                    <td>
                      <code style={{ background: '#FAF5FF', color: '#7C18D4', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                        {app.applicationId || 'BPL-2026-001'}
                      </code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: '#1E293B' }}>{app.studentName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{app.studentId}</div>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: '#475569' }}>
                      <div>{app.department || 'Computer Science and Engineering'}</div>
                      <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>{app.academicYear || '1st Year'}</div>
                    </td>
                    <td style={{ fontSize: '0.74rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <span>
                          🪪 {app.files?.rationCard?.name || 'Ration_Card_BPL.jpg'}
                        </span>
                        <span>
                          📜 {app.files?.incomeCert?.name || 'Income_Certificate.pdf'}
                        </span>
                      </div>
                    </td>
                    <td style={{ color: '#059669', fontWeight: 800 }}>
                      ₹{Number(app.annualFamilyIncome || app.annualIncome || 120000).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          app.isVerified || app.status === 'verified' || app.status === 'approved'
                            ? styles.badgeGreen
                            : app.status === 'rejected'
                            ? styles.badgeRed
                            : styles.badgeOrange
                        }`}
                      >
                        {app.status?.toUpperCase() || 'PENDING'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        style={{ padding: '5px 12px', fontSize: '0.76rem', fontWeight: 700 }}
                        onClick={() => {
                          setSelectedApp(app);
                          setReviewReason(app.verificationNotes || app.rejectionReason || '');
                        }}
                      >
                        Inspect & Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* INSPECT & REVIEW MODAL */}
      {selectedApp &&
        typeof document !== 'undefined' &&
        ReactDOM.createPortal(
          <div
            className={styles.modalOverlay}
            onClick={() => setSelectedApp(null)}
            style={{ zIndex: 99999, background: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(5px)' }}
          >
            <div
              className={styles.modalBox}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '680px', width: '92vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}
            >
              <div className={styles.modalHeader}>
                <h3 className={styles.modalTitle}>
                  Review BPL Application: {selectedApp.studentName}
                </h3>
                <button type="button" className={styles.closeBtn} onClick={() => setSelectedApp(null)}>
                  &times;
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '4px' }}>
                {/* Applicant Info Summary */}
                <div
                  style={{
                    background: '#FAF8FF',
                    padding: '14px',
                    borderRadius: '10px',
                    border: '1.5px solid #DDD6FE',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    fontSize: '0.8rem',
                  }}
                >
                  <div>
                    <strong>Application Ref:</strong> {selectedApp.applicationId || 'BPL-2026-001'}
                  </div>
                  <div>
                    <strong>Student ID:</strong> {selectedApp.studentId}
                  </div>
                  <div>
                    <strong>Ration Card No:</strong> {selectedApp.bplCardNumber || 'TN-BPL-04-984210'}
                  </div>
                  <div>
                    <strong>Cardholder Name:</strong> {selectedApp.cardholderName || selectedApp.studentName}
                  </div>
                  <div>
                    <strong>Category:</strong> {selectedApp.cardCategory || 'AAY'}
                  </div>
                  <div>
                    <strong>Taluk / District:</strong> {selectedApp.rationTaluk || 'Coimbatore North'}, {selectedApp.rationDistrict || 'Coimbatore'}
                  </div>
                  <div>
                    <strong>Stated Annual Income:</strong> ₹
                    {Number(selectedApp.annualFamilyIncome || selectedApp.annualIncome || 120000).toLocaleString('en-IN')}
                  </div>
                  <div>
                    <strong>Eligibility Ceiling:</strong> &le; ₹1,50,000 / year
                  </div>
                </div>

                {/* Uploaded Documents Preview Section */}
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '6px' }}>
                    Submitted Verification Documents:
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {/* Front-Side Card */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: '#F8FAFC',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '0.82rem',
                      }}
                    >
                      <span>🪪 Ration Card (Front): {selectedApp.files?.rationCardFront?.name || selectedApp.files?.rationCard?.name || 'Ration_Card_Front.pdf'}</span>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() =>
                          window.open(
                            resolveBackendUrl(
                              selectedApp.files?.rationCardFront?.fileUrl ||
                                selectedApp.files?.rationCard?.fileUrl ||
                                '/uploads/bpl/ration_card_janushree.pdf'
                            ),
                            '_blank'
                          )
                        }
                      >
                        ↗ View PDF
                      </button>
                    </div>

                    {/* Back-Side Card (if available) */}
                    {selectedApp.files?.rationCardBack && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: '#F8FAFC',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          fontSize: '0.82rem',
                        }}
                      >
                        <span>🪪 Ration Card (Back): {selectedApp.files?.rationCardBack?.name}</span>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                          onClick={() =>
                            window.open(resolveBackendUrl(selectedApp.files.rationCardBack.fileUrl), '_blank')
                          }
                        >
                          ↗ View PDF
                        </button>
                      </div>
                    )}

                    {/* Income Certificate */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: '#F8FAFC',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '0.82rem',
                      }}
                    >
                      <span>📜 Income Certificate: {selectedApp.files?.incomeCert?.name || 'Income_Certificate.pdf'}</span>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() =>
                          window.open(
                            resolveBackendUrl(
                              selectedApp.files?.incomeCert?.fileUrl ||
                                '/uploads/bpl/income_cert_janushree.pdf'
                            ),
                            '_blank'
                          )
                        }
                      >
                        ↗ View PDF
                      </button>
                    </div>

                    {/* Supporting Documents (if available) */}
                    {selectedApp.files?.supportingDocs && selectedApp.files.supportingDocs.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: '#F8FAFC',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          fontSize: '0.82rem',
                        }}
                      >
                        <span>📑 Supporting Proof: {selectedApp.files.supportingDocs[0]?.name || 'Student_ID.pdf'}</span>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                          onClick={() =>
                            window.open(resolveBackendUrl(selectedApp.files.supportingDocs[0]?.fileUrl), '_blank')
                          }
                        >
                          ↗ View PDF
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Reviewer Audit Notes */}
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '6px' }}>
                    Administrative Verification Notes / Rejection Reason:
                  </label>
                  <textarea
                    placeholder="Record verification decision reasons or specific rejection cause..."
                    value={reviewReason}
                    onChange={(e) => setReviewReason(e.target.value)}
                    style={{
                      width: '100%',
                      minHeight: '75px',
                      padding: '10px',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      fontSize: '0.82rem',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => handleRequestResubmission(selectedApp)}
                    style={{ color: '#D97706', borderColor: '#FDE68A' }}
                  >
                    Request Resubmission
                  </button>
                  <button
                    type="button"
                    className={styles.dangerBtn}
                    onClick={() => handleReject(selectedApp)}
                  >
                    Reject Application
                  </button>
                  <button
                    type="button"
                    className={styles.successBtn}
                    onClick={() => handleApprove(selectedApp)}
                  >
                    Approve BPL Free Access ✓
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default BplVerificationPage;
