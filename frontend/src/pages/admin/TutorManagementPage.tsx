import React, { useState, useEffect } from 'react';
import { tutorService, TutorProfile, TutorMentorshipRequest, TutorStats } from '../../services/tutorService';
import styles from './AdminCommon.module.css';

export const TutorManagementPage: React.FC = () => {
  const [platformTutors, setPlatformTutors] = useState<TutorProfile[]>([]);
  const [requests, setRequests] = useState<TutorMentorshipRequest[]>([]);
  const [stats, setStats] = useState<TutorStats>({
    totalVerified: 0,
    publicCount: 0,
    privateCount: 0,
    availableCount: 0,
    fullyAssignedCount: 0,
    pendingRequests: 0,
    activeAssignments: 0,
    completedAssignments: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [tutorTab, setTutorTab] = useState<'ALL' | 'PUBLIC' | 'PRIVATE' | 'AVAILABLE' | 'FULLY_ASSIGNED'>('ALL');
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Status Update Modal
  const [activeReqModal, setActiveReqModal] = useState<TutorMentorshipRequest | null>(null);
  const [newStatus, setNewStatus] = useState<string>('Accepted');
  const [meetUrlInput, setMeetUrlInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [updating, setUpdating] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await tutorService.getAdminTutors({
        category: tutorTab,
        requestStatus: requestStatusFilter,
        search: searchQuery,
      });
      setPlatformTutors(data.platformTutors || []);
      setRequests(data.requests || []);
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to load admin tutor data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [tutorTab, requestStatusFilter]);

  const handleToggleVerification = async (id: string, currentStatus: boolean) => {
    try {
      await tutorService.updateTutorVerification(id, !currentStatus, 'Verification updated by administrator.');
      alert(`Tutor verification status set to ${!currentStatus ? 'VERIFIED ✓' : 'UNVERIFIED'}.`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update verification.');
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await tutorService.updateTutorStatus(id, nextStatus, `Status updated to ${nextStatus} by administrator.`);
      alert(`Tutor status updated to ${nextStatus.toUpperCase()}.`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update status.');
    }
  };

  const handleOpenStatusModal = (req: TutorMentorshipRequest) => {
    setActiveReqModal(req);
    setNewStatus(req.status);
    setMeetUrlInput(req.meetUrl || '');
    setNoteInput('');
  };

  const handleSaveRequestStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReqModal) return;

    try {
      setUpdating(true);
      await tutorService.updateRequestStatus(activeReqModal.id, {
        status: newStatus as any,
        meetUrl: meetUrlInput.trim() || undefined,
        note: noteInput.trim() || undefined,
      });
      alert(`Mentorship request status updated to "${newStatus}".`);
      setActiveReqModal(null);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update request status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelAssignment = async (requestId: string, studentName: string) => {
    if (!window.confirm(`Are you sure you want to cancel the mentorship assignment for ${studentName}? This will immediately release the reserved tutor slot or cohort capacity.`)) {
      return;
    }
    try {
      await tutorService.adminCancelAssignment(requestId);
      alert('Mentorship assignment cancelled and capacity/slot restored.');
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to cancel assignment.');
    }
  };

  // Filtered tutors based on search query
  const filteredTutors = platformTutors.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      (t.institution && t.institution.toLowerCase().includes(q))
    );
  });

  return (
    <div>
      {/* PAGE HEADER */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Tutor Assignment & Mentorship Management</h1>
          <p className={styles.pageDesc}>
            Manage public cohort capacities, 1-to-1 private tutoring slots, tutor verifications, and student mentorship assignments
          </p>
        </div>
      </div>

      {/* KPI STATS CARDS */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Verified Tutors</span>
          <span className={styles.statVal} style={{ color: '#7C18D4' }}>{stats.totalVerified}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Public Cohort Tutors</span>
          <span className={styles.statVal} style={{ color: '#2563EB' }}>{stats.publicCount}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Private 1-to-1 Tutors</span>
          <span className={styles.statVal} style={{ color: '#059669' }}>{stats.privateCount}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Available For Assignment</span>
          <span className={styles.statVal} style={{ color: '#10B981' }}>{stats.availableCount}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Fully Assigned</span>
          <span className={styles.statVal} style={{ color: '#D97706' }}>{stats.fullyAssignedCount}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Pending Student Requests</span>
          <span className={styles.statVal} style={{ color: '#DC2626' }}>{stats.pendingRequests}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Active Mentorships</span>
          <span className={styles.statVal} style={{ color: '#6D28D9' }}>{stats.activeAssignments}</span>
        </div>
      </div>

      {/* TUTORS REPOSITORY DESK */}
      <div className={styles.cardBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1E1B4B' }}>
              Platform Peer Tutors & Faculty Mentors
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
              Inspect capacities, non-overlapping private time slots, credentials, and verification status
            </p>
          </div>

          {/* Search Input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              type="text"
              placeholder="Search tutor by name, ID, or subject..."
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ minWidth: '240px' }}
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {(['ALL', 'PUBLIC', 'PRIVATE', 'AVAILABLE', 'FULLY_ASSIGNED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={tutorTab === tab ? styles.primaryBtn : styles.secondaryBtn}
              style={{ padding: '6px 14px', fontSize: '0.76rem' }}
              onClick={() => setTutorTab(tab)}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Tutors Table */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tutor ID</th>
                <th>Tutor Name & Institution</th>
                <th>Subject & Expertise</th>
                <th>Mentorship Mode</th>
                <th>Capacity / Slot Availability</th>
                <th>Status</th>
                <th>Verification</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                    Loading verified tutors...
                  </td>
                </tr>
              ) : filteredTutors.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                    No tutors found matching this category filter.
                  </td>
                </tr>
              ) : (
                filteredTutors.map((t) => {
                  const unbookedCount = t.privateSlots?.filter((s) => !s.isBooked).length || 0;
                  const totalSlots = t.privateSlots?.length || 0;
                  const isPublicFull = t.currentAssignedCount >= t.publicCapacity;

                  return (
                    <tr key={t.id}>
                      <td><code>{t.id}</code></td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#1E293B' }}>{t.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#6D28D9' }}>{t.qualification}</div>
                        {t.institution && (
                          <div style={{ fontSize: '0.70rem', color: '#64748B' }}>🏫 {t.institution}</div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{t.subject}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          Languages: {t.languages.join(', ')}
                        </div>
                        {t.areasOfExpertise && t.areasOfExpertise.length > 0 && (
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                            {t.areasOfExpertise.slice(0, 2).map((a) => (
                              <span key={a} style={{ fontSize: '0.65rem', background: '#F1F5F9', padding: '1px 5px', borderRadius: '4px' }}>
                                #{a}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          {t.offersPublicMentorship && (
                            <span className={`${styles.badge} ${styles.badgePurple}`}>👥 Public</span>
                          )}
                          {t.offersPrivateMentorship && (
                            <span className={`${styles.badge} ${styles.badgeBlue}`}>🔒 1-to-1 Private</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.74rem' }}>
                          {t.offersPublicMentorship && (
                            <div style={{ marginBottom: '4px' }}>
                              <strong>Public Cohort:</strong> {t.currentAssignedCount} / {t.publicCapacity} Enrolled{' '}
                              <span style={{ color: isPublicFull ? '#DC2626' : '#15803D', fontWeight: 700 }}>
                                {isPublicFull ? '(FULL)' : `(${t.publicCapacity - t.currentAssignedCount} spots left)`}
                              </span>
                            </div>
                          )}
                          {t.offersPrivateMentorship && (
                            <div>
                              <strong>Private Slots:</strong> {unbookedCount} / {totalSlots} Open
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            t.status === 'active' ? styles.badgeGreen : styles.badgeRed
                          }`}
                        >
                          {t.status?.toUpperCase() || 'ACTIVE'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            t.isVerified ? styles.badgeGreen : styles.badgeOrange
                          }`}
                        >
                          {t.isVerified ? 'VERIFIED ✓' : 'UNVERIFIED'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <button
                            type="button"
                            className={t.isVerified ? styles.dangerBtn : styles.successBtn}
                            style={{ padding: '4px 8px', fontSize: '0.70rem', width: '100%' }}
                            onClick={() => handleToggleVerification(t.id, t.isVerified)}
                          >
                            {t.isVerified ? 'Revoke Verification' : 'Verify Tutor ✓'}
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            style={{ padding: '4px 8px', fontSize: '0.70rem', width: '100%' }}
                            onClick={() => handleToggleStatus(t.id, t.status)}
                          >
                            {t.status === 'active' ? 'Suspend Tutor' : 'Activate Tutor'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* STUDENT MENTORSHIP REQUESTS STREAM */}
      <div className={styles.cardBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1E1B4B' }}>
              Student Mentorship Requests Stream
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
              Track live student requests, schedule Google Meet sessions, and reassign or cancel bookings
            </p>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Filter by Status:</span>
            <select
              className={styles.selectInput}
              value={requestStatusFilter}
              onChange={(e) => setRequestStatusFilter(e.target.value)}
            >
              <option value="ALL">All Requests ({requests.length})</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Accepted">Accepted</option>
              <option value="Tutor Assigned">Tutor Assigned</option>
              <option value="Session Scheduled">Session Scheduled</option>
              <option value="Active Mentorship">Active Mentorship</option>
              <option value="Completed">Completed</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Requests Table */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Student</th>
                <th>Tutor Assigned</th>
                <th>Type</th>
                <th>Subject & Schedule</th>
                <th>Status</th>
                <th>Meeting URL</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                    No student mentorship requests found matching this filter.
                  </td>
                </tr>
              ) : (
                requests.map((r) => {
                  let badgeStyle = styles.badgeOrange;
                  if (r.status === 'Accepted') badgeStyle = styles.badgeBlue;
                  else if (r.status === 'Active Mentorship' || r.status === 'Tutor Assigned') badgeStyle = styles.badgeGreen;
                  else if (r.status === 'Rejected' || r.status === 'Cancelled') badgeStyle = styles.badgeRed;

                  return (
                    <tr key={r.id}>
                      <td><code>{r.id}</code></td>
                      <td>
                        <div style={{ fontWeight: 800 }}>{r.studentName}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {r.studentDepartment || 'Enrolled Student'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#7C18D4' }}>{r.tutorName}</div>
                        <div style={{ fontSize: '0.70rem', color: '#64748B' }}>ID: {r.tutorId}</div>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${r.mentorshipType === 'PUBLIC' ? styles.badgePurple : styles.badgeBlue}`}>
                          {r.mentorshipType === 'PUBLIC' ? '👥 Public' : '🔒 1-to-1 Private'}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{r.subject}</div>
                        <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                          {r.selectedSlotDetails
                            ? `${r.selectedSlotDetails.day}: ${r.selectedSlotDetails.startTime} – ${r.selectedSlotDetails.endTime}`
                            : r.preferredSchedule || 'Evenings'}
                        </div>
                        {r.message && (
                          <div style={{ fontSize: '0.70rem', color: '#64748B', fontStyle: 'italic', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            "{r.message}"
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`${styles.badge} ${badgeStyle}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        {r.meetUrl ? (
                          <a
                            href={r.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700, textDecoration: 'underline' }}
                          >
                            Meet Link ↗
                          </a>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>None</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            style={{ padding: '4px 8px', fontSize: '0.70rem' }}
                            onClick={() => handleOpenStatusModal(r)}
                          >
                            Update
                          </button>
                          {['Pending Approval', 'Accepted', 'Tutor Assigned', 'Session Scheduled'].includes(r.status) && (
                            <button
                              type="button"
                              className={styles.dangerBtn}
                              style={{ padding: '4px 8px', fontSize: '0.70rem' }}
                              onClick={() => handleCancelAssignment(r.id, r.studentName)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* UPDATE STATUS MODAL */}
      {activeReqModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '16px',
          }}
          onClick={() => setActiveReqModal(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              padding: '24px',
              width: '100%',
              maxWidth: '480px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 800, color: '#1E1B4B' }}>
              Update Mentorship Request #{activeReqModal.id}
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: '#64748B' }}>
              Student: <strong>{activeReqModal.studentName}</strong> &bull; Tutor: <strong>{activeReqModal.tutorName}</strong>
            </p>

            <form onSubmit={handleSaveRequestStatus}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Lifecycle Status *
                </label>
                <select
                  className={styles.selectInput}
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <option value="Pending Approval">Pending Approval</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Tutor Assigned">Tutor Assigned</option>
                  <option value="Session Scheduled">Session Scheduled</option>
                  <option value="Active Mentorship">Active Mentorship</option>
                  <option value="Completed">Completed</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Live Meeting URL (Google Meet / Zoom)
                </label>
                <input
                  type="url"
                  className={styles.searchInput}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  value={meetUrlInput}
                  onChange={(e) => setMeetUrlInput(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Status Update Note / Instructions
                </label>
                <textarea
                  className={styles.searchInput}
                  placeholder="e.g. Scheduled for Friday 6 PM via Google Meet. Link attached."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  style={{ width: '100%', height: '70px', padding: '8px 14px', borderRadius: '8px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setActiveReqModal(null)}
                  disabled={updating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={updating}
                >
                  {updating ? 'Saving Changes...' : 'Save & Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
