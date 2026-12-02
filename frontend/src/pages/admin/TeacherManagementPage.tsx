import React, { useState, useEffect } from 'react';
import {
  teacherRegistrationService,
  TeacherRegistrationRecord,
} from '../../services/teacherRegistrationService';
import { resolveBackendUrl } from '../../services/api';
import styles from './AdminCommon.module.css';

export const TeacherManagementPage: React.FC = () => {
  const [registrations, setRegistrations] = useState<TeacherRegistrationRecord[]>([]);
  const [stats, setStats] = useState<any>({
    total: 0,
    teachingProfessionalCount: 0,
    otherDegreeCount: 0,
    pendingReview: 0,
    underVerification: 0,
    additionalDocsRequired: 0,
    verified: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'teaching_professional' | 'other_degree_professional' | 'intern_trainee'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Registration for Review Modal
  const [selectedApp, setSelectedApp] = useState<TeacherRegistrationRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Decision Form States
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [additionalDocsInput, setAdditionalDocsInput] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // Individual Doc Reject Prompt State
  const [rejectingDocKey, setRejectingDocKey] = useState<string | null>(null);
  const [docRejectionReason, setDocRejectionReason] = useState('');

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const data = await teacherRegistrationService.getRegistrations({
        templateType: activeTab === 'all' ? undefined : activeTab,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: searchQuery.trim() || undefined,
      });
      setRegistrations(data.registrations || []);
      setStats(data.stats || {});
    } catch (err: any) {
      console.error('Failed to fetch teacher registrations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, [activeTab, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRegistrations();
  };

  // Open review modal and prefill default permissions based on template
  const handleOpenReview = (app: TeacherRegistrationRecord) => {
    setSelectedApp(app);
    setAdminNotes(app.adminVerification?.adminNotes || '');
    setRejectionReason(app.adminVerification?.rejectionReason || '');
    setAdditionalDocsInput(app.adminVerification?.additionalDocsRequested?.join(', ') || '');
    setActionMsg(null);
    setRejectingDocKey(null);
    setDocRejectionReason('');

    if (app.adminVerification?.authorizedPermissions && app.adminVerification.authorizedPermissions.length > 0) {
      setSelectedPermissions(app.adminVerification.authorizedPermissions);
    } else if (app.templateType === 'intern_trainee') {
      setSelectedPermissions(['intern_trainee', 'doubt_clearing', 'material_prep', 'student_mentoring']);
    } else if (app.templateType === 'teaching_professional') {
      setSelectedPermissions(['create_classroom', 'teach_course', 'conduct_assessment', 'issue_certificate']);
    } else {
      setSelectedPermissions(['mentor_student', 'guest_lecture', 'doubt_clearing', 'share_resources']);
    }
  };

  // Refresh single application inside modal
  const refreshSingleApp = async (id: string) => {
    try {
      const res = await teacherRegistrationService.getRegistrationById(id);
      setSelectedApp(res.registration);
      // Also update in list
      setRegistrations((prev) =>
        prev.map((item) => (item.registrationId === id ? res.registration : item))
      );
    } catch (err) {
      console.error('Failed to refresh application:', err);
    }
  };

  // Approve / Reject individual document
  const handleUpdateDocStatus = async (
    docKey: string,
    status: 'approved' | 'rejected' | 'pending',
    reason?: string
  ) => {
    if (!selectedApp) return;
    setActionLoading(true);
    setActionMsg(null);
    try {
      await teacherRegistrationService.adminUpdateDocStatus(
        selectedApp.registrationId,
        docKey,
        status,
        reason
      );
      await refreshSingleApp(selectedApp.registrationId);
      setRejectingDocKey(null);
      setDocRejectionReason('');
      setActionMsg({
        type: 'success',
        text: `Document status updated to "${status}".`,
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update document status.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Request Additional Documents
  const handleRequestDocs = async () => {
    if (!selectedApp) return;
    const docs = additionalDocsInput
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);

    if (docs.length === 0) {
      setActionMsg({
        type: 'error',
        text: 'Please specify at least one document name to request.',
      });
      return;
    }

    setActionLoading(true);
    setActionMsg(null);
    try {
      await teacherRegistrationService.adminRequestAdditionalDocs(
        selectedApp.registrationId,
        docs,
        adminNotes
      );
      await refreshSingleApp(selectedApp.registrationId);
      fetchRegistrations();
      setActionMsg({
        type: 'success',
        text: 'Application updated to "Additional Documents Required". Applicant notified.',
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to request additional documents.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Set Under Verification
  const handleSetUnderVerification = async () => {
    if (!selectedApp) return;
    setActionLoading(true);
    setActionMsg(null);
    try {
      await teacherRegistrationService.adminSetStatus(selectedApp.registrationId, {
        status: 'Under Verification',
        adminNotes,
      });
      await refreshSingleApp(selectedApp.registrationId);
      fetchRegistrations();
      setActionMsg({
        type: 'success',
        text: 'Application status moved to "Under Verification".',
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update status.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Final Approve Registration
  const handleApproveRegistration = async () => {
    if (!selectedApp) return;
    setActionLoading(true);
    setActionMsg(null);
    try {
      await teacherRegistrationService.adminSetStatus(selectedApp.registrationId, {
        status: 'Verified',
        adminNotes: adminNotes || 'All professional credentials and documents verified successfully.',
        authorizedPermissions: selectedPermissions,
      });
      await refreshSingleApp(selectedApp.registrationId);
      fetchRegistrations();
      setActionMsg({
        type: 'success',
        text: 'Teacher application verified and approved! Assigned permissions activated.',
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to approve application.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Final Reject Registration
  const handleRejectRegistration = async () => {
    if (!selectedApp) return;
    if (!rejectionReason.trim()) {
      setActionMsg({
        type: 'error',
        text: 'Please provide a clear reason for rejecting this application.',
      });
      return;
    }
    setActionLoading(true);
    setActionMsg(null);
    try {
      await teacherRegistrationService.adminSetStatus(selectedApp.registrationId, {
        status: 'Rejected',
        rejectionReason,
        adminNotes,
      });
      await refreshSingleApp(selectedApp.registrationId);
      fetchRegistrations();
      setActionMsg({
        type: 'success',
        text: 'Teacher application has been rejected.',
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to reject application.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Intern Trainee Lifecycle Actions
  const handleInternSetStatus = async (status: string) => {
    if (!selectedApp) return;
    setActionLoading(true);
    setActionMsg(null);
    try {
      await teacherRegistrationService.adminSetStatus(selectedApp.registrationId, {
        status,
        adminNotes: adminNotes || `Status updated to ${status} by administrator.`,
        authorizedPermissions: selectedPermissions,
      });
      await refreshSingleApp(selectedApp.registrationId);
      fetchRegistrations();
      setActionMsg({
        type: 'success',
        text: `Intern application updated to "${status}" successfully.`,
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err.response?.data?.message || `Failed to update status to ${status}.`,
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Verified':
        return <span className={`${styles.badge} ${styles.badgeGreen}`}>Verified ✓</span>;
      case 'Approved':
        return <span className={`${styles.badge} ${styles.badgeGreen}`}>Approved ✓</span>;
      case 'Internship In Progress':
        return <span className={`${styles.badge} ${styles.badgePurple}`}>Internship In Progress</span>;
      case 'Internship Completed':
        return (
          <span
            className={styles.badge}
            style={{ background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}
          >
            Internship Completed ✓
          </span>
        );
      case 'Certificate Issued':
        return (
          <span
            className={styles.badge}
            style={{ background: '#EDE9FE', color: '#5B21B6', border: '1px solid #C4B5FD' }}
          >
            Certificate Issued 📜
          </span>
        );
      case 'Pending Review':
      case 'Pending Submission':
        return <span className={`${styles.badge} ${styles.badgeOrange}`}>{status}</span>;
      case 'Under Verification':
      case 'Under Review':
        return <span className={`${styles.badge} ${styles.badgePurple}`}>{status}</span>;
      case 'Additional Documents Required':
        return (
          <span
            className={styles.badge}
            style={{ background: '#FFFBEB', color: '#B45309', border: '1px solid #FCD34D' }}
          >
            Additional Docs Needed
          </span>
        );
      case 'Rejected':
        return (
          <span
            className={styles.badge}
            style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FCA5A5' }}
          >
            Rejected
          </span>
        );
      default:
        return <span className={styles.badge}>{status}</span>;
    }
  };

  const availablePermissionsList =
    selectedApp?.templateType === 'intern_trainee'
      ? [
          { key: 'intern_trainee', label: 'Intern / Trainee Access' },
          { key: 'doubt_clearing', label: 'Student Doubt Clearing & Discussions' },
          { key: 'material_prep', label: 'Study Material & Notes Preparation' },
          { key: 'student_mentoring', label: 'Peer & Junior Student Mentoring' },
          { key: 'teaching_assistant', label: 'Teaching Assistant in Scheduled Classrooms' },
        ]
      : selectedApp?.templateType === 'teaching_professional'
      ? [
          { key: 'create_classroom', label: 'Create & Manage Classrooms' },
          { key: 'teach_course', label: 'Conduct Live Classes & Lectures' },
          { key: 'conduct_assessment', label: 'Create Assessments & Grade Tests' },
          { key: 'issue_certificate', label: 'Recommend & Issue Certificates' },
          { key: 'public_listing', label: 'Listed as Verified Faculty in Public Directory' },
        ]
      : [
          { key: 'mentor_student', label: '1-on-1 Student Mentoring' },
          { key: 'guest_lecture', label: 'Conduct Guest Masterclasses & Workshops' },
          { key: 'doubt_clearing', label: 'Doubt Clearing & Q&A Sessions' },
          { key: 'share_resources', label: 'Upload & Share Industry Study Resources' },
          { key: 'industry_talks', label: 'Industry & Career Guidance Panels' },
        ];

  return (
    <div>
      {/* PAGE HEADER */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Teacher Credentials &amp; Professional Verification</h1>
          <p className={styles.pageDesc}>
            Review and verify applications for Teaching Professionals, Other Degree Professionals &amp; Intern Trainees
          </p>
        </div>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Applications</span>
          <span className={styles.statVal}>{stats.total || 0}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #7C3AED' }}>
          <span className={styles.statLabel}>🎓 Teaching Qualified (T1)</span>
          <span className={styles.statVal} style={{ color: '#7C3AED' }}>{stats.teachingProfessionalCount || 0}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #4C1D95' }}>
          <span className={styles.statLabel}>💼 Other Degree (T2)</span>
          <span className={styles.statVal} style={{ color: '#4C1D95' }}>{stats.otherDegreeCount || 0}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #0284C7' }}>
          <span className={styles.statLabel}>🧑‍🎓 Intern Trainee (T3)</span>
          <span className={styles.statVal} style={{ color: '#0284C7' }}>{stats.internTraineeCount || 0}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #D97706' }}>
          <span className={styles.statLabel}>Pending Review</span>
          <span className={styles.statVal} style={{ color: '#D97706' }}>{stats.pendingReview || 0}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #059669' }}>
          <span className={styles.statLabel}>Verified / Approved</span>
          <span className={styles.statVal} style={{ color: '#059669' }}>{stats.verified || 0}</span>
        </div>
      </div>

      {/* TAB NAVIGATION */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '18px',
        borderBottom: '2px solid #EDE9FE',
        paddingBottom: '12px',
        flexWrap: 'wrap'
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          style={{
            padding: '8px 18px',
            borderRadius: '20px',
            border: activeTab === 'all' ? '2px solid #7C3AED' : '1px solid #E5E7EB',
            background: activeTab === 'all' ? '#EDE9FE' : '#FFFFFF',
            color: activeTab === 'all' ? '#5B21B6' : '#4B5563',
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          All Applications ({stats.total || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('teaching_professional')}
          style={{
            padding: '8px 18px',
            borderRadius: '20px',
            border: activeTab === 'teaching_professional' ? '2px solid #7C3AED' : '1px solid #E5E7EB',
            background: activeTab === 'teaching_professional' ? '#EDE9FE' : '#FFFFFF',
            color: activeTab === 'teaching_professional' ? '#5B21B6' : '#4B5563',
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          🎓 Teaching Professional Verification ({stats.teachingProfessionalCount || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('other_degree_professional')}
          style={{
            padding: '8px 18px',
            borderRadius: '20px',
            border: activeTab === 'other_degree_professional' ? '2px solid #7C3AED' : '1px solid #E5E7EB',
            background: activeTab === 'other_degree_professional' ? '#EDE9FE' : '#FFFFFF',
            color: activeTab === 'other_degree_professional' ? '#5B21B6' : '#4B5563',
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          💼 Other Degree Professional ({stats.otherDegreeCount || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('intern_trainee')}
          style={{
            padding: '8px 18px',
            borderRadius: '20px',
            border: activeTab === 'intern_trainee' ? '2px solid #7C3AED' : '1px solid #E5E7EB',
            background: activeTab === 'intern_trainee' ? '#EDE9FE' : '#FFFFFF',
            color: activeTab === 'intern_trainee' ? '#5B21B6' : '#4B5563',
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          🧑‍🎓 Intern Trainee Verification ({stats.internTraineeCount || 0})
        </button>
      </div>

      {/* FILTER & SEARCH ROW */}
      <div className={styles.cardBox}>
        <div className={styles.filterRow}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1 }}>
            <input
              type="text"
              placeholder="Search by faculty name, email, registration ID, subject, institution..."
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className={styles.secondaryBtn}>
              Search
            </button>
          </form>

          <select
            className={styles.selectInput}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Verification Statuses</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Under Verification">Under Verification</option>
            <option value="Additional Documents Required">Additional Documents Required</option>
            <option value="Verified">Verified</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* REGISTRATIONS TABLE */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Registration ID</th>
                <th>Applicant Profile</th>
                <th>Pathway &amp; Category</th>
                <th>Specialization &amp; Exp</th>
                <th>Documents Status</th>
                <th>Verification Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: '#6B7280' }}>
                    Loading teacher applications...
                  </td>
                </tr>
              ) : registrations.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: '#6B7280' }}>
                    No teacher applications found for the selected criteria.
                  </td>
                </tr>
              ) : (
                registrations.map((app) => {
                  const totalDocs = app.documents?.length || 0;
                  const approvedDocs = app.documents?.filter((d) => d.verificationStatus === 'approved').length || 0;
                  const uploadedDocs = app.documents?.filter((d) => d.fileUrl).length || 0;

                  return (
                    <tr key={app.registrationId}>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#6D28D9', fontSize: '0.78rem' }}>
                          {app.registrationId}
                        </span>
                        <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>
                          {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#111827' }}>
                          {app.teacherProfile?.fullName || 'N/A'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#6B7280' }}>
                          {app.teacherProfile?.email || 'N/A'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>
                          {app.teacherProfile?.mobileNumber || ''} &bull; {app.teacherProfile?.state || ''}
                        </div>
                      </td>
                      <td>
                        <div style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background:
                            app.templateType === 'intern_trainee'
                              ? '#E0F2FE'
                              : app.templateType === 'teaching_professional'
                              ? '#EDE9FE'
                              : '#F3E8FF',
                          color:
                            app.templateType === 'intern_trainee'
                              ? '#0369A1'
                              : app.templateType === 'teaching_professional'
                              ? '#6D28D9'
                              : '#581C87',
                          marginBottom: '4px'
                        }}>
                          {app.templateType === 'intern_trainee'
                            ? '🧑‍🎓 Intern Trainee'
                            : app.templateType === 'teaching_professional'
                            ? '🎓 Teaching Professional'
                            : '💼 Other Degree'}
                        </div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#374151' }}>
                          {app.registrationCategory}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1F2937' }}>
                          {app.templateType === 'intern_trainee'
                            ? `${app.teacherProfile?.currentEducation || 'College Student'} (${app.teacherProfile?.currentYearSemester || 'Active'})`
                            : app.templateType === 'teaching_professional'
                            ? app.teacherProfile?.teachingSubject || app.teachingInfo?.subjectsCanTeach?.join(', ') || 'General'
                            : app.teachingInfo?.mainAreaOfExpertise || app.teacherProfile?.highestQualification || 'Expert'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>
                          {app.templateType === 'intern_trainee'
                            ? `Institution: ${app.teacherProfile?.collegeInstitutionName || 'College'} • Duration: ${app.teacherProfile?.preferredInternshipDuration || '3-6 Mo'}`
                            : app.templateType === 'teaching_professional'
                            ? `Exp: ${app.teacherProfile?.teachingExperience || 'Fresher'} • Mode: ${app.teacherProfile?.preferredTeachingMode || 'Both'}`
                            : `Exp: ${app.teacherProfile?.yearsOfWorkExperience || '1+ Year'} • College: ${app.teacherProfile?.collegeUniversity || 'Accredited'}`}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background: approvedDocs === totalDocs && totalDocs > 0 ? '#ECFDF5' : '#FEF3C7',
                            color: approvedDocs === totalDocs && totalDocs > 0 ? '#047857' : '#B45309'
                          }}>
                            {approvedDocs}/{totalDocs} Approved
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#6B7280' }}>
                            ({uploadedDocs} uploaded)
                          </span>
                        </div>
                      </td>
                      <td>{getStatusBadge(app.status)}</td>
                      <td>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => handleOpenReview(app)}
                          style={{
                            background: '#7C3AED',
                            color: '#FFFFFF',
                            borderColor: '#7C3AED',
                            padding: '6px 14px',
                            fontSize: '0.76rem'
                          }}
                        >
                          Review &amp; Verify &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMPREHENSIVE APPLICATION REVIEW MODAL */}
      {selectedApp && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedApp(null)}
          style={{ padding: '24px 16px', overflowY: 'auto' }}
        >
          <div
            className={styles.modalBox}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '880px', width: '100%', maxHeight: '90vh', overflowY: 'auto', borderRadius: '20px' }}
          >
            {/* MODAL HEADER */}
            <div className={styles.modalHeader} style={{ borderBottom: '1.5px solid #F3F4F6', paddingBottom: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h3 className={styles.modalTitle} style={{ margin: 0, fontSize: '1.15rem' }}>
                    Review Application: {selectedApp.teacherProfile?.fullName}
                  </h3>
                  {getStatusBadge(selectedApp.status)}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#6B7280', marginTop: '4px' }}>
                  ID: <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{selectedApp.registrationId}</span> &bull;{' '}
                  {selectedApp.templateType === 'intern_trainee'
                    ? '🧑‍🎓 Intern Trainee Verification'
                    : selectedApp.templateType === 'teaching_professional'
                    ? '🎓 Teaching Professional Verification'
                    : '💼 Other Degree Professional'}{' '}
                  &bull; Category: <strong>{selectedApp.registrationCategory}</strong>
                </div>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedApp(null)}>
                &times;
              </button>
            </div>

            {/* ACTION ALERT NOTIFICATIONS */}
            {actionMsg && (
              <div
                style={{
                  margin: '14px 0',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: actionMsg.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                  color: actionMsg.type === 'success' ? '#065F46' : '#991B1B',
                  border: `1px solid ${actionMsg.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                {actionMsg.text}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '16px' }}>
              {/* SECTION 1: PROFILE DETAILS */}
              <div style={{ background: '#FAF8FF', padding: '16px', borderRadius: '14px', border: '1px solid #DDD6FE' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#4C1D95', fontSize: '0.88rem', fontWeight: 800 }}>
                  👤 Personal &amp; Contact Information
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '0.78rem' }}>
                  <div><strong>Email:</strong> {selectedApp.teacherProfile?.email || 'N/A'}</div>
                  <div><strong>Mobile:</strong> {selectedApp.teacherProfile?.mobileNumber || 'N/A'}</div>
                  <div><strong>Date of Birth:</strong> {selectedApp.teacherProfile?.dateOfBirth ? new Date(selectedApp.teacherProfile.dateOfBirth).toLocaleDateString() : 'N/A'}</div>
                  <div><strong>State:</strong> {selectedApp.teacherProfile?.state || 'N/A'}</div>
                  <div><strong>District:</strong> {selectedApp.teacherProfile?.district || 'N/A'}</div>
                  <div><strong>PIN Code:</strong> {selectedApp.teacherProfile?.pincode || 'N/A'}</div>
                  <div style={{ gridColumn: '1 / -1' }}><strong>Address:</strong> {selectedApp.teacherProfile?.residentialAddress || 'N/A'}</div>
                </div>
              </div>

              {/* SECTION 2: ACADEMIC & PROFESSIONAL QUALIFICATIONS */}
              <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#1E293B', fontSize: '0.88rem', fontWeight: 800 }}>
                  🎓 Academic Qualifications &amp; Professional Experience
                </h4>
                {selectedApp.templateType === 'intern_trainee' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '0.78rem' }}>
                    <div><strong>Current Education:</strong> {selectedApp.teacherProfile?.currentEducation || 'N/A'}</div>
                    <div><strong>Year / Semester:</strong> {selectedApp.teacherProfile?.currentYearSemester || 'N/A'}</div>
                    <div><strong>College / Institution:</strong> {selectedApp.teacherProfile?.collegeInstitutionName || 'N/A'}</div>
                    <div><strong>Preferred Duration:</strong> {selectedApp.teacherProfile?.preferredInternshipDuration || '3 Months'}</div>
                    <div><strong>Internship Status:</strong> {selectedApp.internshipDetails?.internshipStatus || 'Pending Selection'}</div>
                    <div><strong>Assigned Mentor:</strong> {selectedApp.internshipDetails?.mentorAssigned || 'Dr. M. Sangeetha (Senior Department Mentor)'}</div>
                    {selectedApp.internshipDetails?.performanceScore && (
                      <div><strong>Performance Score:</strong> {selectedApp.internshipDetails.performanceScore} / 100</div>
                    )}
                    {selectedApp.internshipDetails?.certificateId && (
                      <div><strong>Certificate ID:</strong> {selectedApp.internshipDetails.certificateId}</div>
                    )}
                  </div>
                ) : selectedApp.templateType === 'teaching_professional' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '0.78rem' }}>
                    <div><strong>Teaching Subject:</strong> {selectedApp.teacherProfile?.teachingSubject || 'N/A'}</div>
                    <div><strong>Teaching Experience:</strong> {selectedApp.teacherProfile?.teachingExperience || 'N/A'}</div>
                    <div><strong>Employment Status:</strong> {selectedApp.teacherProfile?.currentEmploymentStatus || 'N/A'}</div>
                    <div><strong>Preferred Mode:</strong> {selectedApp.teacherProfile?.preferredTeachingMode || 'N/A'}</div>
                    <div><strong>Grade Levels:</strong> {selectedApp.teachingInfo?.gradeLevelsCanTeach?.join(', ') || 'N/A'}</div>
                    <div><strong>Curriculum:</strong> {selectedApp.teachingInfo?.curriculumPreference?.join(', ') || 'N/A'}</div>
                    <div><strong>Languages:</strong> {selectedApp.teachingInfo?.languagesKnown?.join(', ') || 'N/A'}</div>
                    <div><strong>Available Hours:</strong> {selectedApp.teachingInfo?.availableTeachingHours || 'Flexible'}</div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '0.78rem' }}>
                    <div><strong>Highest Qualification:</strong> {selectedApp.teacherProfile?.highestQualification || 'N/A'}</div>
                    <div><strong>Degree / Specialization:</strong> {selectedApp.teacherProfile?.degreeSpecialization || 'N/A'}</div>
                    <div><strong>College / University:</strong> {selectedApp.teacherProfile?.collegeUniversity || 'N/A'}</div>
                    <div><strong>Graduation Year:</strong> {selectedApp.teacherProfile?.yearOfGraduation || 'N/A'}</div>
                    <div><strong>Professional Status:</strong> {selectedApp.teacherProfile?.currentProfessionalStatus || 'N/A'}</div>
                    <div><strong>Years of Work Exp:</strong> {selectedApp.teacherProfile?.yearsOfWorkExperience || 'N/A'}</div>
                    <div><strong>Area of Expertise:</strong> {selectedApp.teachingInfo?.mainAreaOfExpertise || 'N/A'}</div>
                    <div><strong>Practical Skills:</strong> {selectedApp.teachingInfo?.practicalSkills?.join(', ') || 'N/A'}</div>
                    <div><strong>Topics to Teach:</strong> {selectedApp.teachingInfo?.subjectsCanTeach?.join(', ') || 'N/A'}</div>
                    <div><strong>Target Learner Levels:</strong> {selectedApp.teachingInfo?.learnerLevelsCanTeach?.join(', ') || 'N/A'}</div>
                  </div>
                )}
              </div>

              {/* SECTION 3: APPLICANT DECLARATION */}
              <div style={{ background: '#FFFBEB', padding: '12px 16px', borderRadius: '12px', border: '1px solid #FCD34D' }}>
                <div style={{ fontSize: '0.76rem', color: '#92400E' }}>
                  <strong>Applicant Declaration Confirmed:</strong> {selectedApp.declaration?.declarationText || 'I confirm that the submitted qualifications and documents are genuine and belong to me.'}
                </div>
                {selectedApp.declaration?.acceptedAt && (
                  <div style={{ fontSize: '0.7rem', color: '#B45309', marginTop: '4px' }}>
                    Confirmed on {new Date(selectedApp.declaration.acceptedAt).toLocaleString()}
                  </div>
                )}
              </div>

              {/* SECTION 4: DOCUMENT-BY-DOCUMENT VERIFICATION */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0, color: '#4C1D95', fontSize: '0.9rem', fontWeight: 800 }}>
                    📑 Document Verification Checklist ({selectedApp.documents?.length || 0} Documents)
                  </h4>
                  <span style={{ fontSize: '0.74rem', color: '#6B7280' }}>
                    Carefully review each document before marking approved
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {selectedApp.documents?.map((doc, idx) => {
                    const isUploaded = Boolean(doc.fileUrl);
                    const isRejectingThis = rejectingDocKey === doc.docKey;

                    return (
                      <div
                        key={doc.docKey || idx}
                        style={{
                          background: '#FFFFFF',
                          border: `1.5px solid ${doc.verificationStatus === 'approved' ? '#A7F3D0' : doc.verificationStatus === 'rejected' ? '#FECACA' : '#E5E7EB'}`,
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#111827' }}>
                                {doc.docTitle}
                              </span>
                              {doc.isRequired ? (
                                <span style={{ fontSize: '0.66rem', background: '#FEE2E2', color: '#B91C1C', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                  REQUIRED
                                </span>
                              ) : (
                                <span style={{ fontSize: '0.66rem', background: '#F3F4F6', color: '#6B7280', padding: '2px 6px', borderRadius: '4px' }}>
                                  OPTIONAL
                                </span>
                              )}
                              <span style={{
                                fontSize: '0.68rem',
                                padding: '2px 8px',
                                borderRadius: '10px',
                                fontWeight: 700,
                                background: doc.verificationStatus === 'approved' ? '#ECFDF5' : doc.verificationStatus === 'rejected' ? '#FEF2F2' : '#FFFBEB',
                                color: doc.verificationStatus === 'approved' ? '#047857' : doc.verificationStatus === 'rejected' ? '#DC2626' : '#B45309',
                                textTransform: 'capitalize'
                              }}>
                                {doc.verificationStatus || 'Pending Review'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#6B7280', marginTop: '2px' }}>
                              {doc.category}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {isUploaded ? (
                              <a
                                href={resolveBackendUrl(doc.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  background: '#EDE9FE',
                                  color: '#6D28D9',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  textDecoration: 'none'
                                }}
                              >
                                <span>👁️ View / Download</span>
                                <span style={{ fontSize: '0.68rem', opacity: 0.8 }}>({doc.fileSize ? `${Math.round(doc.fileSize / 1024)} KB` : 'File'})</span>
                              </a>
                            ) : (
                              <span style={{ fontSize: '0.74rem', color: '#9CA3AF', fontStyle: 'italic' }}>
                                Not Uploaded Yet
                              </span>
                            )}

                            {isUploaded && (
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() => handleUpdateDocStatus(doc.docKey, 'approved')}
                                  style={{
                                    padding: '5px 12px',
                                    borderRadius: '6px',
                                    background: doc.verificationStatus === 'approved' ? '#059669' : '#ECFDF5',
                                    color: doc.verificationStatus === 'approved' ? '#FFFFFF' : '#059669',
                                    border: '1px solid #6EE7B7',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  {doc.verificationStatus === 'approved' ? '✓ Approved' : 'Approve ✓'}
                                </button>
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() => setRejectingDocKey(isRejectingThis ? null : doc.docKey)}
                                  style={{
                                    padding: '5px 12px',
                                    borderRadius: '6px',
                                    background: doc.verificationStatus === 'rejected' ? '#DC2626' : '#FEF2F2',
                                    color: doc.verificationStatus === 'rejected' ? '#FFFFFF' : '#DC2626',
                                    border: '1px solid #FCA5A5',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  {doc.verificationStatus === 'rejected' ? '✗ Rejected' : 'Reject ✗'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* REJECTION REASON PROMPT */}
                        {isRejectingThis && (
                          <div style={{
                            marginTop: '8px',
                            padding: '10px',
                            background: '#FEF2F2',
                            borderRadius: '8px',
                            border: '1px solid #FECACA',
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center'
                          }}>
                            <input
                              type="text"
                              placeholder="Reason for rejecting this document (e.g. illegible, expired, mismatched name)..."
                              value={docRejectionReason}
                              onChange={(e) => setDocRejectionReason(e.target.value)}
                              style={{
                                flex: 1,
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: '1px solid #FCA5A5',
                                fontSize: '0.76rem'
                              }}
                            />
                            <button
                              type="button"
                              disabled={actionLoading || !docRejectionReason.trim()}
                              onClick={() => handleUpdateDocStatus(doc.docKey, 'rejected', docRejectionReason)}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                background: '#DC2626',
                                color: '#FFFFFF',
                                border: 'none',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              Confirm Rejection
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingDocKey(null);
                                setDocRejectionReason('');
                              }}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                background: '#FFFFFF',
                                border: '1px solid #D1D5DB',
                                fontSize: '0.74rem',
                                cursor: 'pointer'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        )}

                        {/* PREVIOUS REJECTION REASON DISPLAY */}
                        {doc.rejectionReason && !isRejectingThis && (
                          <div style={{ fontSize: '0.72rem', color: '#DC2626', background: '#FEF2F2', padding: '4px 8px', borderRadius: '4px' }}>
                            <strong>Rejection Note:</strong> {doc.rejectionReason}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 5: ADMIN DECISION & PERMISSIONS ASSIGNMENT */}
              <div style={{ background: '#FAF5FF', border: '1.5px solid #DDD6FE', borderRadius: '16px', padding: '18px' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#4C1D95', fontSize: '0.92rem', fontWeight: 800 }}>
                  ⚖️ Admin Verification Decision &amp; Permission Allocation
                </h4>

                {/* PERMISSIONS CHECKLIST */}
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.78rem', color: '#374151', marginBottom: '6px' }}>
                    Authorized Faculty / Mentoring Permissions (Granted upon Verification):
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                    {availablePermissionsList.map((perm) => (
                      <label
                        key={perm.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '0.76rem',
                          background: selectedPermissions.includes(perm.key) ? '#EDE9FE' : '#FFFFFF',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid #DDD6FE',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes(perm.key)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedPermissions([...selectedPermissions, perm.key]);
                            } else {
                              setSelectedPermissions(selectedPermissions.filter((p) => p !== perm.key));
                            }
                          }}
                        />
                        <span style={{ fontWeight: selectedPermissions.includes(perm.key) ? 700 : 500, color: '#374151' }}>
                          {perm.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* ADMIN NOTES */}
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.78rem', color: '#374151', marginBottom: '4px' }}>
                    Admin Review Remarks / Verification Notes:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Degree certificate verified with state registry; bonafide confirmed."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #D1D5DB',
                      fontSize: '0.78rem'
                    }}
                  />
                </div>

                {/* ADDITIONAL DOCS REQUEST INPUT */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.78rem', color: '#374151', marginBottom: '4px' }}>
                    Request Additional Documents (Comma-separated):
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="e.g. Updated School ID Card, Consolidated UG Marksheet, Experience Letter"
                      value={additionalDocsInput}
                      onChange={(e) => setAdditionalDocsInput(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #D1D5DB',
                        fontSize: '0.78rem'
                      }}
                    />
                    <button
                      type="button"
                      disabled={actionLoading || !additionalDocsInput.trim()}
                      onClick={handleRequestDocs}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        background: '#D97706',
                        color: '#FFFFFF',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        cursor: 'pointer'
                      }}
                    >
                      Request Additional Docs
                    </button>
                  </div>
                </div>

                {/* REJECTION REASON INPUT (IF REJECTING) */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.78rem', color: '#991B1B', marginBottom: '4px' }}>
                    Rejection Reason (Required only if rejecting registration):
                  </label>
                  <input
                    type="text"
                    placeholder="Specify why this registration is being rejected (e.g. invalid credentials, unverified institution)..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #FCA5A5',
                      fontSize: '0.78rem'
                    }}
                  />
                </div>

                {/* ACTION BUTTONS FOOTER */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap', borderTop: '1px solid #EDE9FE', paddingTop: '14px' }}>
                  {selectedApp.templateType === 'intern_trainee' ? (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={handleSetUnderVerification}
                        className={styles.secondaryBtn}
                        style={{ fontSize: '0.78rem' }}
                      >
                        Under Review ⏳
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading || !rejectionReason.trim()}
                        onClick={handleRejectRegistration}
                        className={styles.dangerBtn}
                        style={{ fontSize: '0.78rem' }}
                      >
                        Reject Application ✗
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleInternSetStatus('Approved')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                          color: '#FFFFFF',
                          border: 'none',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                        }}
                      >
                        Approve &amp; Select Intern ✓
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleInternSetStatus('Internship In Progress')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          background: '#7C3AED',
                          color: '#FFFFFF',
                          border: 'none',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Start Internship (In Progress)
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleInternSetStatus('Internship Completed')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          background: '#0D9488',
                          color: '#FFFFFF',
                          border: 'none',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Mark Internship Completed ✓
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleInternSetStatus('Certificate Issued')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          background: '#4338CA',
                          color: '#FFFFFF',
                          border: 'none',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Issue Certificate 📜
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={handleSetUnderVerification}
                        className={styles.secondaryBtn}
                        style={{ fontSize: '0.78rem' }}
                      >
                        Move to Under Verification ⏳
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading || !rejectionReason.trim()}
                        onClick={handleRejectRegistration}
                        className={styles.dangerBtn}
                        style={{ fontSize: '0.78rem' }}
                      >
                        Reject Application ✗
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={handleApproveRegistration}
                        style={{
                          padding: '8px 20px',
                          borderRadius: '20px',
                          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                          color: '#FFFFFF',
                          border: 'none',
                          fontWeight: 800,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
                        }}
                      >
                        Approve &amp; Grant Verified Faculty Status ✓
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
