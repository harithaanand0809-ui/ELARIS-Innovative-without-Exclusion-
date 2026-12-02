import React, { useState, useEffect } from 'react';
import { classService } from '../../services/classService';
import { resolveApiUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { CertificateViewModal } from './CertificateViewModal';
import styles from './TeacherCertificateModal.module.css';

interface TeacherCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CERTIFICATE_TYPES = [
  'Course Completion Certificate',
  'Academic Excellence Certificate',
  'Merit Certificate',
  'Participation Certificate',
  'Attendance Achievement Certificate',
  'Special Achievement Certificate',
  'Other',
];

export const TeacherCertificateModal: React.FC<TeacherCertificateModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  // Active Feature: 'ISSUE' or 'VIEW_ISSUED'
  const [activeFeature, setActiveFeature] = useState<'ISSUE' | 'VIEW_ISSUED'>('ISSUE');

  // Common State
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [enrolledStudents, setEnrolledStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);

  // Issue Certificate Form State
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [certificateType, setCertificateType] = useState<string>('Course Completion Certificate');
  const [certificateTitle, setCertificateTitle] = useState<string>('');
  const [achievementDescription, setAchievementDescription] = useState<string>('');
  const [issueDate, setIssueDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [issuingAuthority, setIssuingAuthority] = useState<string>(
    user?.name ? `${user.name}, Faculty Lead & Academic Mentor` : 'Dr. Anitha Subramaniam, Faculty Lead'
  );
  const [remarks, setRemarks] = useState<string>('');

  // Issuance Status State
  const [issuing, setIssuing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successCert, setSuccessCert] = useState<any | null>(null);

  // View Issued Certificates State
  const [issuedCerts, setIssuedCerts] = useState<any[]>([]);
  const [loadingIssued, setLoadingIssued] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterClassroom, setFilterClassroom] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState<string>('');

  // Preview & View Certificate Modal
  const [previewCert, setPreviewCert] = useState<any | null>(null);

  // Revocation Modal State
  const [revokingCert, setRevokingCert] = useState<any | null>(null);
  const [revocationReason, setRevocationReason] = useState<string>('');
  const [revoking, setRevoking] = useState<boolean>(false);

  // Load Classrooms
  const loadClassrooms = async () => {
    try {
      const list = await classService.getTeacherCertificateClassrooms();
      setClassrooms(list);
      if (list.length > 0 && !selectedClassId) {
        setSelectedClassId(list[0].classId);
      }
    } catch (err) {
      console.error('Failed to load classrooms:', err);
    }
  };

  // Load Enrolled Students when classroom changes
  const loadStudents = async (classId: string) => {
    if (!classId) return;
    setLoadingStudents(true);
    try {
      const list = await classService.getClassroomStudents(classId);
      setEnrolledStudents(list);
      if (list.length > 0) {
        setSelectedStudentId(list[0].studentId);
      } else {
        setSelectedStudentId('');
      }

      // Automatically update default title based on classroom and type
      const cls = classrooms.find((c) => c.classId === classId);
      if (cls) {
        const clsName = cls.className || cls.subject || 'Classroom';
        setCertificateTitle(`${clsName} - ${certificateType}`);
        setAchievementDescription(
          `For commendable academic performance, dedication, and active participation in ${clsName}.`
        );
      }
    } catch (err) {
      console.error('Failed to load students:', err);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Load Issued Certificates
  const loadIssuedCertificates = async () => {
    setLoadingIssued(true);
    try {
      const list = await classService.getTeacherIssuedCertificates({
        search: searchQuery || undefined,
        classroomId: filterClassroom !== 'ALL' ? filterClassroom : undefined,
        certificateType: filterType !== 'ALL' ? filterType : undefined,
        status: filterStatus !== 'ALL' ? filterStatus : undefined,
        issueDate: filterDate || undefined,
      });
      setIssuedCerts(list);
    } catch (err) {
      console.error('Failed to load issued certificates:', err);
    } finally {
      setLoadingIssued(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadClassrooms();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedClassId) {
      loadStudents(selectedClassId);
    }
  }, [selectedClassId]);

  useEffect(() => {
    if (activeFeature === 'VIEW_ISSUED' && isOpen) {
      loadIssuedCertificates();
    }
  }, [activeFeature, isOpen, filterClassroom, filterType, filterStatus, filterDate, searchQuery]);

  // Handle Certificate Type Change
  const handleTypeChange = (newType: string) => {
    setCertificateType(newType);
    const cls = classrooms.find((c) => c.classId === selectedClassId);
    const clsName = cls?.className || cls?.subject || 'Course';
    setCertificateTitle(`${clsName} - ${newType}`);
  };

  // Handle Issue Certificate Submit
  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessCert(null);

    if (!selectedClassId) {
      setErrorMsg('Please select a classroom.');
      return;
    }
    if (!selectedStudentId) {
      setErrorMsg('Please select an enrolled student.');
      return;
    }
    if (!certificateTitle.trim()) {
      setErrorMsg('Certificate Title is required.');
      return;
    }
    if (!achievementDescription.trim()) {
      setErrorMsg('Achievement Description is required.');
      return;
    }

    setIssuing(true);
    try {
      const res = await classService.issueTeacherCertificate({
        classroomId: selectedClassId,
        studentId: selectedStudentId,
        certificateType,
        certificateTitle: certificateTitle.trim(),
        achievementDescription: achievementDescription.trim(),
        issueDate,
        issuingAuthority: issuingAuthority.trim(),
        remarks: remarks.trim(),
      });

      if (res.success && res.certificate) {
        setSuccessCert(res.certificate);
        // Refresh issued list in background
        loadIssuedCertificates();
      } else {
        setErrorMsg(res.message || 'Failed to issue certificate.');
      }
    } catch (err: any) {
      console.error('Issue certificate error:', err);
      setErrorMsg(err.response?.data?.error || err.message || 'Failed to issue certificate.');
    } finally {
      setIssuing(false);
    }
  };

  // Handle Preview Click
  const handlePreview = () => {
    const cls = classrooms.find((c) => c.classId === selectedClassId);
    const student = enrolledStudents.find((s) => s.studentId === selectedStudentId);

    const mockCert = {
      certificateId: 'PREVIEW-CERT-2026',
      certificateNumber: 'PREVIEW-CERT-2026',
      studentName: student?.name || 'Selected Student',
      studentNameSnapshot: student?.name || 'Selected Student',
      studentId: selectedStudentId || 'STU-ID',
      studentDepartment: student?.department || 'Computer Science and Engineering',
      title: certificateTitle || 'Certificate Title',
      achievementTitle: certificateTitle || 'Certificate Title',
      achievementDescription: achievementDescription || 'Achievement Description Preview',
      courseTitle: cls?.className || cls?.subject || 'Classroom Name',
      issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
      issuingAuthority: issuingAuthority,
      issueDate: issueDate || new Date().toISOString().split('T')[0],
      verificationStatus: 'Valid',
      status: 'VALID',
      templateId: certificateType.toLowerCase().includes('excellence')
        ? 'gold_honors'
        : certificateType.toLowerCase().includes('merit')
        ? 'merit_distinction'
        : 'standard_completion',
    };

    setPreviewCert(mockCert);
  };

  // Handle Revoke Submit
  const handleConfirmRevoke = async () => {
    if (!revokingCert) return;
    if (!revocationReason.trim()) {
      alert('Please enter a reason for revoking this certificate.');
      return;
    }

    setRevoking(true);
    try {
      const id = revokingCert.certificateId || revokingCert.certificateNumber || revokingCert.id;
      const res = await classService.revokeTeacherCertificate(id, revocationReason.trim());
      if (res.success) {
        setRevokingCert(null);
        setRevocationReason('');
        loadIssuedCertificates();
        alert(`Certificate ${id} has been successfully revoked.`);
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to revoke certificate.');
    } finally {
      setRevoking(false);
    }
  };

  if (!isOpen) return null;

  const currentStudent = enrolledStudents.find((s) => s.studentId === selectedStudentId);

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.certModalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.certModalHeader}>
          <div className={styles.headerTitleWrap}>
            <span className={styles.headerIcon}>🏆</span>
            <div>
              <h3>Certificate Management</h3>
              <p className={styles.certModalSubtitle}>
                Issue authenticated credentials and manage certificates awarded to your students
              </p>
            </div>
          </div>
          <button type="button" className={styles.certModalClose} onClick={onClose} title="Close">
            &times;
          </button>
        </div>

        <div className={styles.certModalBody}>
          {/* Feature Switcher: 2 Clearly Separated Options */}
          <div className={styles.featureSwitcherRow}>
            {/* Feature A – Issue Certificate */}
            <div
              className={`${styles.featureCard} ${activeFeature === 'ISSUE' ? styles.featureCardActive : ''}`}
              onClick={() => {
                setActiveFeature('ISSUE');
                setSuccessCert(null);
                setErrorMsg('');
              }}
              role="button"
              tabIndex={0}
            >
              <span className={styles.featureIcon}>🎓</span>
              <div className={styles.featureContent}>
                <h4>Issue Certificate</h4>
                <p>Create and issue achievement, course completion, participation, and recognition certificates to your students.</p>
              </div>
            </div>

            {/* Feature B – View Issued Certificates */}
            <div
              className={`${styles.featureCard} ${activeFeature === 'VIEW_ISSUED' ? styles.featureCardActive : ''}`}
              onClick={() => {
                setActiveFeature('VIEW_ISSUED');
                setSuccessCert(null);
                setErrorMsg('');
              }}
              role="button"
              tabIndex={0}
            >
              <span className={styles.featureIcon}>📜</span>
              <div className={styles.featureContent}>
                <h4>View Issued Certificates</h4>
                <p>View, manage, and download certificates previously issued to your students.</p>
              </div>
            </div>
          </div>

          {/* ───────────────────────────────────────────────────────────── */}
          {/* FEATURE A: ISSUE CERTIFICATE FORM */}
          {/* ───────────────────────────────────────────────────────────── */}
          {activeFeature === 'ISSUE' && (
            <div className={styles.formContainer}>
              <div className={styles.sectionHeader}>
                <h4 className={styles.sectionTitle}>
                  <span>📝</span>
                  <span>Certificate Issuance Form</span>
                </h4>
                <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  Auto-published to Student E-Certificates Wallet
                </span>
              </div>

              {/* Error Message */}
              {errorMsg && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', padding: '10px 14px', color: '#991B1B', fontSize: '0.85rem' }}>
                  ⚠️ {errorMsg}
                </div>
              )}

              {/* Success Banner */}
              {successCert && (
                <div className={styles.successBanner}>
                  <div className={styles.successText}>
                    <h5>🎉 Certificate Successfully Issued!</h5>
                    <p>
                      Certificate ID: <strong>{successCert.certificateId || successCert.certificateNumber}</strong> has been saved and published directly to <strong>{successCert.studentName || 'the student'}</strong>&apos;s Digital Certificates in the Student Portal.
                    </p>
                  </div>
                  <div className={styles.successActions}>
                    <button
                      type="button"
                      className={styles.btnSuccessDownload}
                      onClick={() => {
                        const id = successCert.certificateId || successCert.certificateNumber;
                        window.open(resolveApiUrl(`/api/student/certificates/${id}/download`), '_blank');
                      }}
                    >
                      📥 Download PDF
                    </button>
                    <button
                      type="button"
                      className={styles.btnSuccessDownload}
                      style={{ background: '#7C18D4' }}
                      onClick={() => setActiveFeature('VIEW_ISSUED')}
                    >
                      📜 View in Issued List
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleIssueSubmit}>
                {/* 1. Classroom & Student Selection */}
                <div className={styles.formGrid2Col}>
                  {/* Select Classroom */}
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>
                      Select Classroom <span className={styles.requiredStar}>*</span>
                    </label>
                    <select
                      className={styles.selectInput}
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      required
                    >
                      {classrooms.map((c) => (
                        <option key={c.classId} value={c.classId}>
                          {c.className} ({c.isPublic ? 'Public Classroom' : 'Private Classroom'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Student */}
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>
                      Select Student <span className={styles.requiredStar}>*</span>
                      {loadingStudents && <span style={{ fontSize: '0.75rem', color: '#7C18D4' }}>(Loading...)</span>}
                    </label>
                    <select
                      className={styles.selectInput}
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      required
                      disabled={loadingStudents || enrolledStudents.length === 0}
                    >
                      {enrolledStudents.length === 0 ? (
                        <option value="">No enrolled students in this classroom</option>
                      ) : (
                        enrolledStudents.map((s) => (
                          <option key={s.studentId} value={s.studentId}>
                            {s.name} (ID: {s.displayId || s.studentId})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                {/* Verified Recipient Badge */}
                {currentStudent && (
                  <div className={styles.studentRecipientBadge}>
                    <span>👤</span>
                    <span>
                      Recipient: <strong>{currentStudent.name}</strong> &bull; ID: <code>{currentStudent.displayId || currentStudent.studentId}</code> &bull; {currentStudent.department || 'Enrolled Student'}
                    </span>
                  </div>
                )}

                {/* 2. Certificate Details */}
                <div className={styles.formGrid2Col} style={{ marginTop: '16px' }}>
                  {/* Certificate Type */}
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>
                      Certificate Type <span className={styles.requiredStar}>*</span>
                    </label>
                    <select
                      className={styles.selectInput}
                      value={certificateType}
                      onChange={(e) => handleTypeChange(e.target.value)}
                      required
                    >
                      {CERTIFICATE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Issue Date */}
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>
                      Issue Date <span className={styles.requiredStar}>*</span>
                    </label>
                    <input
                      type="date"
                      className={styles.textInput}
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Certificate Title */}
                <div className={styles.inputGroup} style={{ marginTop: '14px' }}>
                  <label className={styles.inputLabel}>
                    Certificate Title <span className={styles.requiredStar}>*</span>
                  </label>
                  <input
                    type="text"
                    className={styles.textInput}
                    placeholder="e.g. Advanced Data Structures & Algorithms - Course Completion"
                    value={certificateTitle}
                    onChange={(e) => setCertificateTitle(e.target.value)}
                    required
                  />
                </div>

                {/* Achievement Description */}
                <div className={styles.inputGroup} style={{ marginTop: '14px' }}>
                  <label className={styles.inputLabel}>
                    Achievement Description <span className={styles.requiredStar}>*</span>
                  </label>
                  <textarea
                    rows={3}
                    className={styles.textareaInput}
                    placeholder="Describe the student's accomplishment, core skills mastered, and dedication..."
                    value={achievementDescription}
                    onChange={(e) => setAchievementDescription(e.target.value)}
                    required
                  />
                </div>

                {/* Issuing Authority & Remarks */}
                <div className={styles.formGrid2Col} style={{ marginTop: '14px' }}>
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Issuing Teacher / Authority</label>
                    <input
                      type="text"
                      className={styles.textInput}
                      value={issuingAuthority}
                      onChange={(e) => setIssuingAuthority(e.target.value)}
                      required
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Optional Remarks</label>
                    <input
                      type="text"
                      className={styles.textInput}
                      placeholder="e.g. Completed final evaluation with distinction"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>
                </div>

                {/* Form Action Buttons */}
                <div className={styles.formActionsBar}>
                  <button type="button" className={styles.btnCancel} onClick={onClose}>
                    Cancel
                  </button>
                  <button type="button" className={styles.btnPreview} onClick={handlePreview}>
                    <span>👁️</span>
                    <span>Preview Certificate</span>
                  </button>
                  <button type="submit" className={styles.btnIssue} disabled={issuing}>
                    {issuing ? (
                      <>
                        <span>⏳</span>
                        <span>Generating &amp; Publishing...</span>
                      </>
                    ) : (
                      <>
                        <span>📜</span>
                        <span>Issue Certificate</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ───────────────────────────────────────────────────────────── */}
          {/* FEATURE B: VIEW ISSUED CERTIFICATES */}
          {/* ───────────────────────────────────────────────────────────── */}
          {activeFeature === 'VIEW_ISSUED' && (
            <div className={styles.issuedContainer}>
              <div className={styles.sectionHeader}>
                <h4 className={styles.sectionTitle}>
                  <span>📜</span>
                  <span>Issued Certificates Registry ({issuedCerts.length})</span>
                </h4>
                <button
                  type="button"
                  className={styles.actionBtnSmall}
                  style={{ background: '#FAF5FF', borderColor: '#DDD6FE', color: '#7C18D4' }}
                  onClick={loadIssuedCertificates}
                >
                  🔄 Refresh Records
                </button>
              </div>

              {/* Filters & Search */}
              <div className={styles.filterControlsRow}>
                {/* Search */}
                <div className={styles.searchInputWrap}>
                  <span className={styles.searchIcon}>🔍</span>
                  <input
                    type="text"
                    className={styles.searchInput}
                    placeholder="Search by student name, ID, or title..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {/* Classroom Filter */}
                <select
                  className={styles.filterSelect}
                  value={filterClassroom}
                  onChange={(e) => setFilterClassroom(e.target.value)}
                >
                  <option value="ALL">All Classrooms</option>
                  {classrooms.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      {c.className}
                    </option>
                  ))}
                </select>

                {/* Certificate Type Filter */}
                <select
                  className={styles.filterSelect}
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                >
                  <option value="ALL">All Certificate Types</option>
                  {CERTIFICATE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  className={styles.filterSelect}
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Valid">Valid</option>
                  <option value="Revoked">Revoked</option>
                </select>
              </div>

              {/* Table List */}
              {loadingIssued ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#7C18D4' }}>
                  Querying issued certificate ledger...
                </div>
              ) : issuedCerts.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyStateIcon}>📜</div>
                  <h4>No Issued Certificates Found</h4>
                  <p>Certificates you issue to your students will appear here. Switch to &quot;Issue Certificate&quot; to issue your first certificate.</p>
                </div>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.issuedTable}>
                    <thead>
                      <tr>
                        <th>Recipient</th>
                        <th>Classroom</th>
                        <th>Certificate Title</th>
                        <th>Type</th>
                        <th>Issue Date</th>
                        <th>Certificate ID</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issuedCerts.map((cert) => {
                        const isRevoked = cert.verificationStatus === 'Revoked' || cert.status === 'REVOKED';
                        const certNum = cert.certificateNumber || cert.certificateId || cert.id;

                        return (
                          <tr key={cert._id || cert.id || certNum}>
                            <td>
                              <div className={styles.studentCell}>
                                <span className={styles.studentNameText}>
                                  {cert.studentNameSnapshot || cert.studentName}
                                </span>
                                <span className={styles.studentIdSubtext}>
                                  ID: {cert.studentId}
                                </span>
                              </div>
                            </td>
                            <td>{cert.courseTitle || cert.classroomId}</td>
                            <td style={{ fontWeight: 600 }}>{cert.achievementTitle || cert.title}</td>
                            <td>
                              <span className={styles.certTypeBadge}>
                                {cert.certificateType || 'Course Completion'}
                              </span>
                            </td>
                            <td>{cert.issueDate || (cert.issuedAt ? new Date(cert.issuedAt).toISOString().split('T')[0] : '2026-11-28')}</td>
                            <td>
                              <code style={{ fontSize: '0.78rem', background: '#F1F5F9', padding: '2px 6px', borderRadius: '4px' }}>
                                {certNum}
                              </code>
                            </td>
                            <td>
                              {isRevoked ? (
                                <span className={styles.statusRevoked}>⚠️ Revoked</span>
                              ) : (
                                <span className={styles.statusValid}>✓ Issued</span>
                              )}
                            </td>
                            <td>
                              <div className={styles.actionsCell}>
                                <button
                                  type="button"
                                  className={`${styles.actionBtnSmall} ${styles.btnView}`}
                                  onClick={() => setPreviewCert(cert)}
                                  title="View Certificate Preview"
                                >
                                  👁️ View
                                </button>
                                <a
                                  href={resolveApiUrl(`/api/student/certificates/${certNum}/download`)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`${styles.actionBtnSmall} ${styles.btnDownload}`}
                                  title="Download Official PDF"
                                >
                                  📥 PDF
                                </a>
                                {!isRevoked && (
                                  <button
                                    type="button"
                                    className={`${styles.actionBtnSmall} ${styles.btnRevoke}`}
                                    onClick={() => setRevokingCert(cert)}
                                    title="Revoke Certificate"
                                  >
                                    ✕ Revoke
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full Certificate Preview Modal */}
      {previewCert && (
        <CertificateViewModal
          certificate={previewCert}
          onClose={() => setPreviewCert(null)}
        />
      )}

      {/* Revocation Prompt Modal */}
      {revokingCert && (
        <div className={styles.revokeModalOverlay} onClick={() => setRevokingCert(null)}>
          <div className={styles.revokeModalBox} onClick={(e) => e.stopPropagation()}>
            <h4>⚠️ Revoke Issued Certificate</h4>
            <p>
              Are you sure you want to revoke certificate <strong>{revokingCert.certificateId || revokingCert.certificateNumber}</strong> issued to <strong>{revokingCert.studentNameSnapshot || revokingCert.studentName}</strong>?
            </p>
            <p style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Revoking will immediately mark this credential as invalid in the student&apos;s wallet and public verification ledger.
            </p>
            <textarea
              className={styles.revokeTextarea}
              placeholder="State the reason for revocation (e.g. Typo in achievement description, Reissuing updated certificate)..."
              value={revocationReason}
              onChange={(e) => setRevocationReason(e.target.value)}
              required
            />
            <div className={styles.revokeActions}>
              <button
                type="button"
                className={styles.btnCancel}
                onClick={() => setRevokingCert(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.btnConfirmRevoke}
                onClick={handleConfirmRevoke}
                disabled={revoking}
              >
                {revoking ? 'Revoking...' : 'Confirm Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
