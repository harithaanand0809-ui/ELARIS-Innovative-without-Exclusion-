import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { StudentItem, StudentStats, CreateStudentPayload, UpdateStudentPayload } from '../../types';
import styles from './AdminCommon.module.css';

export const StudentManagementPage: React.FC = () => {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [bplFilter, setBplFilter] = useState('all');
  const [academicYearFilter, setAcademicYearFilter] = useState('all');

  // Modal States
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [dossierData, setDossierData] = useState<any | null>(null);
  const [dossierTab, setDossierTab] = useState<'profile' | 'academics' | 'welfare' | 'logs'>('profile');

  // Add Student Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<CreateStudentPayload>({
    name: '',
    email: '',
    phone: '',
    password: '',
    studentId: '',
    institution: 'Government College of Technology',
    department: 'B.E. Computer Science and Engineering',
    yearOfStudy: '1st Year',
    preferredLanguage: 'ta',
    teachingLanguage: 'en',
    bio: '',
  });

  // Edit Student Modal
  const [editModalStudent, setEditModalStudent] = useState<StudentItem | null>(null);
  const [editForm, setEditForm] = useState<UpdateStudentPayload>({
    name: '',
    phone: '',
    department: '',
    institution: '',
    yearOfStudy: '',
    preferredLanguage: 'ta',
    teachingLanguage: 'en',
    bio: '',
  });

  // Status Action Modal (Suspend / Activate)
  const [statusModalStudent, setStatusModalStudent] = useState<StudentItem | null>(null);
  const [statusAction, setStatusAction] = useState<'active' | 'suspended'>('suspended');
  const [statusReason, setStatusReason] = useState('');

  // Password Reset Modal
  const [resetModalStudent, setResetModalStudent] = useState<StudentItem | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetReason, setResetReason] = useState('');

  // Verification Modal
  const [verifyModalStudent, setVerifyModalStudent] = useState<StudentItem | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<'verified' | 'rejected'>('verified');
  const [verifyReason, setVerifyReason] = useState('');

  // Toast / Status Message
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const fetchStudents = () => {
    setLoading(true);
    adminService
      .getStudents({
        q: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        verification: verificationFilter !== 'all' ? verificationFilter : undefined,
        bpl: bplFilter !== 'all' ? bplFilter : undefined,
        academicYear: academicYearFilter !== 'all' ? academicYearFilter : undefined,
      })
      .then((data) => {
        setStudents(data.students || []);
        if (data.stats) {
          setStats(data.stats);
        }
      })
      .catch((err) => {
        console.error('Error fetching students:', err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStudents();
  }, [statusFilter, verificationFilter, bplFilter, academicYearFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStudents();
  };

  const notify = (msg: string) => {
    setBannerMessage(msg);
    setTimeout(() => setBannerMessage(null), 4000);
  };

  // 1. Open Dossier
  const handleOpenDossier = async (student: StudentItem) => {
    setSelectedStudent(student);
    setDossierTab('profile');
    setDossierLoading(true);
    try {
      const data = await adminService.getStudentDetails(student.userId);
      setDossierData(data);
    } catch (err: any) {
      console.error(err);
      setDossierData(null);
    } finally {
      setDossierLoading(false);
    }
  };

  // 2. Add Student
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name || !addForm.email) {
      alert('Please provide student name and email.');
      return;
    }
    try {
      const res = await adminService.createStudent(addForm);
      notify(res.message);
      setShowAddModal(false);
      setAddForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        studentId: '',
        institution: 'Government College of Technology',
        department: 'B.E. Computer Science and Engineering',
        yearOfStudy: '1st Year',
        preferredLanguage: 'ta',
        teachingLanguage: 'en',
        bio: '',
      });
      fetchStudents();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to create student account.');
    }
  };

  // 3. Edit Student
  const handleOpenEdit = (student: StudentItem) => {
    setEditModalStudent(student);
    setEditForm({
      name: student.name || '',
      phone: student.phone || '',
      department: student.department || '',
      institution: student.institution || '',
      yearOfStudy: student.yearOfStudy || '',
      preferredLanguage: student.studentProfile?.preferredLanguage || 'ta',
      teachingLanguage: student.studentProfile?.teachingLanguage || 'en',
      bio: student.studentProfile?.bio || '',
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalStudent) return;
    try {
      const res = await adminService.updateStudentProfile(editModalStudent.userId, editForm);
      notify(res.message);
      setEditModalStudent(null);
      fetchStudents();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to update student profile.');
    }
  };

  // 4. Update Status (Suspend / Reactivate)
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalStudent) return;
    if (statusAction === 'suspended' && !statusReason.trim()) {
      alert('A reason is mandatory when suspending a student account.');
      return;
    }
    try {
      const res = await adminService.updateStudentStatus(statusModalStudent.userId, statusAction, statusReason);
      notify(res.message);
      setStatusModalStudent(null);
      setStatusReason('');
      fetchStudents();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to update account status.');
    }
  };

  // 5. Verification
  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyModalStudent) return;
    try {
      const res = await adminService.updateStudentVerification(verifyModalStudent.userId, verifyStatus, verifyReason);
      notify(res.message);
      setVerifyModalStudent(null);
      setVerifyReason('');
      fetchStudents();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to update verification status.');
    }
  };

  // 6. Reset Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalStudent) return;
    if (!newPassword || newPassword.length < 6) {
      alert('New password must be at least 6 characters.');
      return;
    }
    try {
      const res = await adminService.adminResetPassword(resetModalStudent.userId, newPassword, resetReason);
      notify(res.message || 'Password reset successfully.');
      setResetModalStudent(null);
      setNewPassword('');
      setResetReason('');
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to reset password.');
    }
  };

  // 7. Delete Student
  const handleDeleteStudent = async (student: StudentItem) => {
    if (!window.confirm(`Are you sure you want to PERMANENTLY delete student ${student.name} (${student.userId})? This action cannot be undone.`)) {
      return;
    }
    try {
      const res = await adminService.deleteStudent(student.userId);
      notify(res.message);
      fetchStudents();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to delete student.');
    }
  };

  // 8. Export CSV
  const handleExportCsv = () => {
    if (students.length === 0) {
      alert('No students to export.');
      return;
    }
    const headers = ['User ID', 'Name', 'Email', 'Phone', 'Institution', 'Department', 'Year', 'Status', 'Verification', 'BPL Status'];
    const rows = students.map((s) => [
      s.userId,
      `"${s.name.replace(/"/g, '""')}"`,
      s.email,
      s.phone || '',
      `"${(s.institution || '').replace(/"/g, '""')}"`,
      `"${(s.department || '').replace(/"/g, '""')}"`,
      s.yearOfStudy || '',
      s.status,
      s.verificationStatus,
      s.bplStatus,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `elaris-students-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const languageMap: Record<string, string> = {
    ta: 'Tamil (தமிழ்)',
    en: 'English',
    hi: 'Hindi (हिन्दी)',
    te: 'Telugu (తెలుగు)',
    kn: 'Kannada (ಕನ್ನಡ)',
    ml: 'Malayalam (മലയാളം)',
    ur: 'Urdu (اردو)',
    mr: 'Marathi (मराठी)',
    bn: 'Bengali (বাংলা)',
  };

  return (
    <div>
      {/* PAGE HEADER */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Student Management & Academic Oversight</h1>
          <p className={styles.pageDesc}>
            Comprehensive control of enrolled scholars, profile verification, BPL welfare eligibility, and institutional rosters
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className={styles.secondaryBtn} onClick={handleExportCsv}>
            ⬇ Export CSV
          </button>
          <button type="button" className={styles.primaryBtn} onClick={() => setShowAddModal(true)}>
            + Add New Student
          </button>
        </div>
      </div>

      {bannerMessage && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #10B981',
            color: '#065F46',
            padding: '12px 18px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '0.86rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>✓ {bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065F46', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* STATS KPI CARDS */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #7C18D4' }}>
          <span className={styles.statLabel}>Total Enrolled Students</span>
          <span className={styles.statVal} style={{ color: '#7C18D4' }}>
            {stats?.total ?? students.length}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Verified platform scholars</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #059669' }}>
          <span className={styles.statLabel}>Active Scholars</span>
          <span className={styles.statVal} style={{ color: '#059669' }}>
            {stats?.active ?? students.filter((s) => s.status === 'active').length}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>● Operational Accounts</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #D97706' }}>
          <span className={styles.statLabel}>Pending Verification</span>
          <span className={styles.statVal} style={{ color: '#D97706' }}>
            {stats?.pendingVerification ?? students.filter((s) => s.verificationStatus === 'pending').length}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#D97706', fontWeight: 700 }}>Requires Review</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #2563EB', background: '#F8FAFC' }}>
          <span className={styles.statLabel}>BPL Beneficiaries</span>
          <span className={styles.statVal} style={{ color: '#2563EB' }}>
            {stats?.bplVerified ?? students.filter((s) => s.bplStatus === 'verified').length}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#2563EB', fontWeight: 700 }}>Welfare Subsidized</span>
        </div>
      </div>

      {/* FILTER & SEARCH CONTROLS */}
      <div className={styles.cardBox}>
        <form onSubmit={handleSearchSubmit} className={styles.filterRow}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search student by Name, Student ID, Email, Department, or College..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className={styles.selectInput}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Status: All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </select>

          <select
            className={styles.selectInput}
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
          >
            <option value="all">Verification: All</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            className={styles.selectInput}
            value={bplFilter}
            onChange={(e) => setBplFilter(e.target.value)}
          >
            <option value="all">BPL Scheme: All</option>
            <option value="bpl_verified">BPL Verified</option>
            <option value="bpl_pending">BPL Pending</option>
            <option value="non_bpl">Non-BPL / General</option>
          </select>

          <select
            className={styles.selectInput}
            value={academicYearFilter}
            onChange={(e) => setAcademicYearFilter(e.target.value)}
          >
            <option value="all">Academic Year: All</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>

          <button type="submit" className={styles.secondaryBtn}>
            🔍 Search
          </button>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setVerificationFilter('all');
              setBplFilter('all');
              setAcademicYearFilter('all');
              fetchStudents();
            }}
          >
            ↺ Reset
          </button>
        </form>

        {/* STUDENT ROSTER DATA TABLE */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Scholar</th>
                <th>Student ID</th>
                <th>Academic Affiliation</th>
                <th>Mother Tongue</th>
                <th>BPL Scheme</th>
                <th>Account Status</th>
                <th>Verification</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                    Loading student directory...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                    No students matching the current filter criteria.
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const isBplVerified = student.bplStatus === 'verified' || student.bplRecord?.isVerified;
                  const isBplPending = student.bplStatus === 'pending';

                  return (
                    <tr key={student.userId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={student.avatar || '/assets/student -icons.png.jpeg'}
                            alt={student.name}
                            style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #DDD6FE' }}
                          />
                          <div>
                            <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{student.name}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <code style={{ background: '#F3EEFF', color: '#7C18D4', padding: '2px 6px', borderRadius: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
                          {student.studentId || student.userId}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{student.department || 'Computer Science & Engineering'}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {student.institution || 'GCT'} &bull; {student.yearOfStudy || '1st Year'}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.78rem', color: '#4B5563', fontWeight: 600 }}>
                          {languageMap[student.studentProfile?.preferredLanguage || 'ta'] || 'Tamil'}
                        </span>
                      </td>
                      <td>
                        {isBplVerified ? (
                          <span className={`${styles.badge} ${styles.badgeGreen}`} title="BPL Subsidized">
                            🏷️ Verified
                          </span>
                        ) : isBplPending ? (
                          <span className={`${styles.badge} ${styles.badgeOrange}`} title="Under Review">
                            ⏳ Pending
                          </span>
                        ) : (
                          <span className={`${styles.badge} ${styles.badgeBlue}`}>General</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            student.status === 'active' ? styles.badgeGreen : styles.badgeRed
                          }`}
                        >
                          {student.status.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            student.verificationStatus === 'verified'
                              ? styles.badgeGreen
                              : student.verificationStatus === 'pending'
                              ? styles.badgeOrange
                              : styles.badgeRed
                          }`}
                        >
                          {student.verificationStatus.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={() => handleOpenDossier(student)}
                            title="View Student Dossier"
                            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                          >
                            📂 Dossier
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={() => handleOpenEdit(student)}
                            title="Edit Student Profile"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={() => {
                              setVerifyModalStudent(student);
                              setVerifyStatus(student.verificationStatus === 'verified' ? 'rejected' : 'verified');
                            }}
                            title="Verify Student Credentials"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          >
                            🛡️ Verify
                          </button>
                          <button
                            type="button"
                            className={student.status === 'active' ? styles.dangerBtn : styles.successBtn}
                            onClick={() => {
                              setStatusModalStudent(student);
                              setStatusAction(student.status === 'active' ? 'suspended' : 'active');
                            }}
                            title="Suspend or Activate Account"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          >
                            {student.status === 'active' ? '⏸ Suspend' : '▶ Activate'}
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={() => setResetModalStudent(student)}
                            title="Reset Password"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          >
                            🔑
                          </button>
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            onClick={() => handleDeleteStudent(student)}
                            title="Delete Student"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          >
                            🗑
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

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: VIEW STUDENT DOSSIER
      ───────────────────────────────────────────────────────────── */}
      {selectedStudent && (
        <div className={styles.modalOverlay} onClick={() => setSelectedStudent(null)}>
          <div
            className={styles.modalBox}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '750px', maxHeight: '90vh' }}
          >
            <div className={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img
                  src={selectedStudent.avatar || '/assets/student -icons.png.jpeg'}
                  alt={selectedStudent.name}
                  style={{ width: 44, height: 44, borderRadius: '50%', border: '2px solid #7C18D4' }}
                />
                <div>
                  <h3 className={styles.modalTitle}>{selectedStudent.name}</h3>
                  <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    Student Dossier &bull; <code>{selectedStudent.userId}</code> &bull; {selectedStudent.email}
                  </div>
                </div>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedStudent(null)}>
                &times;
              </button>
            </div>

            {/* DOSSIER TABS */}
            <div style={{ display: 'flex', gap: '10px', borderBottom: '1.5px solid var(--elaris-border)', paddingBottom: '8px' }}>
              <button
                type="button"
                onClick={() => setDossierTab('profile')}
                className={styles.secondaryBtn}
                style={{
                  background: dossierTab === 'profile' ? '#7C18D4' : '#FAF8FF',
                  color: dossierTab === 'profile' ? '#FFFFFF' : 'var(--elaris-royal-purple)',
                  fontWeight: 700,
                }}
              >
                👤 Profile Details
              </button>
              <button
                type="button"
                onClick={() => setDossierTab('academics')}
                className={styles.secondaryBtn}
                style={{
                  background: dossierTab === 'academics' ? '#7C18D4' : '#FAF8FF',
                  color: dossierTab === 'academics' ? '#FFFFFF' : 'var(--elaris-royal-purple)',
                  fontWeight: 700,
                }}
              >
                🏫 Academics & Classes ({dossierData?.enrollments?.length || selectedStudent.enrolledCount || 0})
              </button>
              <button
                type="button"
                onClick={() => setDossierTab('welfare')}
                className={styles.secondaryBtn}
                style={{
                  background: dossierTab === 'welfare' ? '#7C18D4' : '#FAF8FF',
                  color: dossierTab === 'welfare' ? '#FFFFFF' : 'var(--elaris-royal-purple)',
                  fontWeight: 700,
                }}
              >
                🤝 Welfare & BPL Status
              </button>
              <button
                type="button"
                onClick={() => setDossierTab('logs')}
                className={styles.secondaryBtn}
                style={{
                  background: dossierTab === 'logs' ? '#7C18D4' : '#FAF8FF',
                  color: dossierTab === 'logs' ? '#FFFFFF' : 'var(--elaris-royal-purple)',
                  fontWeight: 700,
                }}
              >
                📜 Audit Logs
              </button>
            </div>

            {/* TAB CONTENT */}
            {dossierLoading ? (
              <p style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>Loading student records...</p>
            ) : (
              <div style={{ fontSize: '0.84rem', lineHeight: '1.6' }}>
                {dossierTab === 'profile' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div style={{ background: '#FAF8FF', padding: '14px', borderRadius: '10px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--elaris-royal-purple)', marginBottom: '8px' }}>Personal Information</div>
                      <div><strong>Full Name:</strong> {selectedStudent.name}</div>
                      <div><strong>Email:</strong> {selectedStudent.email}</div>
                      <div><strong>Phone:</strong> {selectedStudent.phone || 'Not provided'}</div>
                      <div><strong>Student ID / Roll No:</strong> {selectedStudent.studentId || selectedStudent.userId}</div>
                      <div><strong>Registration Date:</strong> {new Date(selectedStudent.registeredAt || Date.now()).toLocaleDateString()}</div>
                      <div><strong>Last Login:</strong> {new Date(selectedStudent.lastLogin || Date.now()).toLocaleString()}</div>
                    </div>

                    <div style={{ background: '#FAF8FF', padding: '14px', borderRadius: '10px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--elaris-royal-purple)', marginBottom: '8px' }}>Institutional Enrollment</div>
                      <div><strong>Institution:</strong> {selectedStudent.institution || 'Government College of Technology'}</div>
                      <div><strong>Department:</strong> {selectedStudent.department || 'B.E. Computer Science'}</div>
                      <div><strong>Year of Study:</strong> {selectedStudent.yearOfStudy || '1st Year'}</div>
                      <div><strong>Mother Tongue:</strong> {languageMap[dossierData?.profile?.preferredLanguage || 'ta'] || 'Tamil'}</div>
                      <div><strong>Teaching Language:</strong> {languageMap[dossierData?.profile?.teachingLanguage || 'en'] || 'English'}</div>
                      <div>
                        <strong>Account Status:</strong>{' '}
                        <span className={`${styles.badge} ${selectedStudent.status === 'active' ? styles.badgeGreen : styles.badgeRed}`}>
                          {selectedStudent.status}
                        </span>
                      </div>
                    </div>

                    {dossierData?.profile?.bio && (
                      <div style={{ gridColumn: 'span 2', background: '#F8FAFC', padding: '12px', borderRadius: '10px' }}>
                        <strong>Student Bio:</strong> {dossierData.profile.bio}
                      </div>
                    )}
                  </div>
                )}

                {dossierTab === 'academics' && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', color: 'var(--elaris-royal-purple)' }}>Enrolled Classrooms</h4>
                    {dossierData?.enrollments && dossierData.enrollments.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {dossierData.enrollments.map((en: any, idx: number) => (
                          <div key={idx} style={{ background: '#FAF8FF', border: '1px solid #E2E8F0', padding: '12px', borderRadius: '8px' }}>
                            <div style={{ fontWeight: 700, color: '#1E293B' }}>{en.classDetails?.subject || en.classId}</div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                              Instructor: {en.classDetails?.teacher || 'Faculty'} &bull; Department: {en.classDetails?.department} &bull; Mode: {en.classDetails?.mode || 'online'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '4px' }}>
                              Enrolled on: {new Date(en.enrolledAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#64748B', fontStyle: 'italic' }}>No active class enrollments recorded.</p>
                    )}

                    <h4 style={{ margin: '16px 0 10px', color: 'var(--elaris-royal-purple)' }}>Recent Attendance Records</h4>
                    {dossierData?.attendance && dossierData.attendance.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {dossierData.attendance.map((att: any, idx: number) => (
                          <div key={idx} style={{ background: att.status === 'present' ? '#ECFDF5' : '#FEF2F2', padding: '6px 12px', borderRadius: '6px', fontSize: '0.74rem' }}>
                            <strong>{att.subject || 'Class'}</strong>: <span style={{ color: att.status === 'present' ? '#059669' : '#DC2626', fontWeight: 700 }}>{att.status.toUpperCase()}</span> ({att.date})
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#64748B', fontStyle: 'italic' }}>No attendance flags recorded.</p>
                    )}
                  </div>
                )}

                {dossierTab === 'welfare' && (
                  <div>
                    <div style={{ background: '#FAF5FF', border: '1.5px solid #DDD6FE', padding: '16px', borderRadius: '12px', marginBottom: '14px' }}>
                      <h4 style={{ margin: '0 0 10px', color: 'var(--elaris-royal-purple)' }}>BPL Free Access Programme</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div><strong>Verification Status:</strong> {dossierData?.bpl?.isVerified ? '✅ Verified Beneficiary' : '⏳ Pending / Unverified'}</div>
                        <div><strong>Annual Household Income:</strong> {dossierData?.bpl?.annualIncome ? `₹${dossierData.bpl.annualIncome.toLocaleString('en-IN')}` : 'Not declared'}</div>
                        <div><strong>Ration Card Verified:</strong> {dossierData?.bpl?.rationCardVerified ? 'Yes' : 'No'}</div>
                        <div><strong>Income Certificate Verified:</strong> {dossierData?.bpl?.incomeVerified ? 'Yes' : 'No'}</div>
                      </div>
                    </div>

                    <h4 style={{ margin: '0 0 10px', color: 'var(--elaris-royal-purple)' }}>Applied Support Schemes</h4>
                    {dossierData?.supportRequests && dossierData.supportRequests.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {dossierData.supportRequests.map((req: any, idx: number) => (
                          <div key={idx} style={{ background: '#F8FAFC', padding: '10px', borderRadius: '8px' }}>
                            <strong>{req.programmeTitle || 'Support Scheme'}:</strong> Status: <span style={{ fontWeight: 700 }}>{req.status}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#64748B', fontStyle: 'italic' }}>No welfare support requests logged.</p>
                    )}
                  </div>
                )}

                {dossierTab === 'logs' && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', color: 'var(--elaris-royal-purple)' }}>Administrative Audit Trail</h4>
                    {dossierData?.auditLogs && dossierData.auditLogs.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {dossierData.auditLogs.map((log: any, idx: number) => (
                          <div key={idx} style={{ background: '#F8FAFC', padding: '10px', borderRadius: '8px', borderLeft: '3px solid #7C18D4' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                              <span>{log.action}</span>
                              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{new Date(log.timestamp).toLocaleString()}</span>
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#4B5563' }}>{log.reason}</div>
                            <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Actor: {log.actorName} ({log.actorRole})</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#64748B', fontStyle: 'italic' }}>No administrative audit events recorded for this scholar.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1.5px solid var(--elaris-border)', paddingTop: '12px' }}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setSelectedStudent(null)}>
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: ADD NEW STUDENT
      ───────────────────────────────────────────────────────────── */}
      {showAddModal && (
        <div className={styles.modalOverlay} onClick={() => setShowAddModal(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>+ Direct Student Registration</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setShowAddModal(false)}>
                &times;
              </button>
            </div>

            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Full Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    placeholder="e.g. Anand Kumar R"
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    placeholder="student@elaris.edu"
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    placeholder="+91 98765 43210"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Student Roll No / ID
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    placeholder="Optional (auto-generated if blank)"
                    value={addForm.studentId}
                    onChange={(e) => setAddForm({ ...addForm, studentId: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Institution
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    value={addForm.institution}
                    onChange={(e) => setAddForm({ ...addForm, institution: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Department
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    value={addForm.department}
                    onChange={(e) => setAddForm({ ...addForm, department: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Academic Year
                  </label>
                  <select
                    className={styles.selectInput}
                    style={{ width: '100%' }}
                    value={addForm.yearOfStudy}
                    onChange={(e) => setAddForm({ ...addForm, yearOfStudy: e.target.value })}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Mother Tongue
                  </label>
                  <select
                    className={styles.selectInput}
                    style={{ width: '100%' }}
                    value={addForm.preferredLanguage}
                    onChange={(e) => setAddForm({ ...addForm, preferredLanguage: e.target.value })}
                  >
                    <option value="ta">Tamil (தமிழ்)</option>
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="kn">Kannada (ಕನ್ನಡ)</option>
                    <option value="ml">Malayalam (മലയാളം)</option>
                    <option value="ur">Urdu (اردو)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Initial Password
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    placeholder="Default: password123"
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  Create Student Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: EDIT STUDENT PROFILE
      ───────────────────────────────────────────────────────────── */}
      {editModalStudent && (
        <div className={styles.modalOverlay} onClick={() => setEditModalStudent(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Edit Student: {editModalStudent.name}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setEditModalStudent(null)}>
                &times;
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Institution
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    value={editForm.institution}
                    onChange={(e) => setEditForm({ ...editForm, institution: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Department
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    style={{ width: '100%' }}
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Year of Study
                  </label>
                  <select
                    className={styles.selectInput}
                    style={{ width: '100%' }}
                    value={editForm.yearOfStudy}
                    onChange={(e) => setEditForm({ ...editForm, yearOfStudy: e.target.value })}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                    Mother Tongue
                  </label>
                  <select
                    className={styles.selectInput}
                    style={{ width: '100%' }}
                    value={editForm.preferredLanguage}
                    onChange={(e) => setEditForm({ ...editForm, preferredLanguage: e.target.value })}
                  >
                    <option value="ta">Tamil (தமிழ்)</option>
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="kn">Kannada (ಕನ್ನಡ)</option>
                    <option value="ml">Malayalam (മലയാളം)</option>
                    <option value="ur">Urdu (اردو)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Student Bio / Notes
                </label>
                <textarea
                  rows={2}
                  className={styles.searchInput}
                  style={{ width: '100%', height: 'auto', padding: '8px 12px', borderRadius: '10px' }}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setEditModalStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 4: STATUS (SUSPEND / ACTIVATE)
      ───────────────────────────────────────────────────────────── */}
      {statusModalStudent && (
        <div className={styles.modalOverlay} onClick={() => setStatusModalStudent(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {statusAction === 'suspended' ? '⏸ Suspend Student Account' : '▶ Reactivate Student Account'}
              </h3>
              <button type="button" className={styles.closeBtn} onClick={() => setStatusModalStudent(null)}>
                &times;
              </button>
            </div>

            <form onSubmit={handleStatusSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.84rem', color: '#4B5563' }}>
                You are about to change the account status for <strong>{statusModalStudent.name}</strong> (
                <code>{statusModalStudent.userId}</code>) to <strong style={{ color: statusAction === 'suspended' ? '#DC2626' : '#059669' }}>{statusAction.toUpperCase()}</strong>.
              </p>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Administrative Reason {statusAction === 'suspended' && '*'}
                </label>
                <textarea
                  rows={3}
                  required={statusAction === 'suspended'}
                  className={styles.searchInput}
                  style={{ width: '100%', height: 'auto', padding: '8px 12px', borderRadius: '10px' }}
                  placeholder="Specify the reason for this account status update (recorded in audit logs)..."
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setStatusModalStudent(null)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className={statusAction === 'suspended' ? styles.dangerBtn : styles.successBtn}
                >
                  Confirm {statusAction === 'suspended' ? 'Suspension' : 'Activation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 5: VERIFY STUDENT
      ───────────────────────────────────────────────────────────── */}
      {verifyModalStudent && (
        <div className={styles.modalOverlay} onClick={() => setVerifyModalStudent(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Student Verification Oversight</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setVerifyModalStudent(null)}>
                &times;
              </button>
            </div>

            <form onSubmit={handleVerifySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.84rem', color: '#4B5563' }}>
                Adjust verification status for <strong>{verifyModalStudent.name}</strong> ({verifyModalStudent.institution}).
              </p>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Verification Status
                </label>
                <select
                  className={styles.selectInput}
                  style={{ width: '100%' }}
                  value={verifyStatus}
                  onChange={(e) => setVerifyStatus(e.target.value as any)}
                >
                  <option value="verified">Verified (Approved)</option>
                  <option value="rejected">Rejected (Insufficient Documentation)</option>
                  <option value="pending">Pending (Under Review)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Verification Notes
                </label>
                <textarea
                  rows={2}
                  className={styles.searchInput}
                  style={{ width: '100%', height: 'auto', padding: '8px 12px', borderRadius: '10px' }}
                  placeholder="e.g. Identity verified against institutional roll sheet."
                  value={verifyReason}
                  onChange={(e) => setVerifyReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setVerifyModalStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  Update Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 6: RESET PASSWORD
      ───────────────────────────────────────────────────────────── */}
      {resetModalStudent && (
        <div className={styles.modalOverlay} onClick={() => setResetModalStudent(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>🔑 Reset Student Password</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setResetModalStudent(null)}>
                &times;
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.84rem', color: '#4B5563' }}>
                Set a new password for scholar <strong>{resetModalStudent.name}</strong> ({resetModalStudent.email}).
              </p>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  New Password (min 6 characters) *
                </label>
                <input
                  type="password"
                  required
                  className={styles.searchInput}
                  style={{ width: '100%' }}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Administrative Reason
                </label>
                <input
                  type="text"
                  className={styles.searchInput}
                  style={{ width: '100%' }}
                  placeholder="e.g. Student requested password recovery at academic desk."
                  value={resetReason}
                  onChange={(e) => setResetReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setResetModalStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  Set New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
