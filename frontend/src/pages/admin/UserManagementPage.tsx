import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Selected User Modal & Operations
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'activate' | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Password Reset Modal
  const [resetModalUser, setResetModalUser] = useState<any | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetReason, setResetReason] = useState('');

  // Edit Profile Modal
  const [editModalUser, setEditModalUser] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    department: '',
    designation: '',
    yearOfStudy: '',
  });

  // Create Admin Modal
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({
    name: '',
    adminId: '',
    email: '',
    password: '',
    confirmPassword: '',
    adminRole: 'Admin',
    department: 'Central Academic Directorate',
    permissions: ['users.read', 'users.update', 'classrooms.manage'],
  });

  const fetchUsers = () => {
    setLoading(true);
    adminService.getUsers({
      q: search || undefined,
      role: roleFilter !== 'all' ? roleFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    })
      .then((data) => setUsers(data.users))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  // 1. Suspend / Reactivate Status Change
  const handleExecuteStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !actionType) return;
    if (actionType === 'suspend' && !actionReason.trim()) {
      alert('A mandatory administrative reason is required to suspend an account.');
      return;
    }

    try {
      const newStatus = actionType === 'suspend' ? 'suspended' : 'active';
      const res = await adminService.updateUserStatus(selectedUser.userId, newStatus, actionReason);
      setActionMsg(res.message);
      setSelectedUser(null);
      setActionType(null);
      setActionReason('');
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Action failed');
    }
  };

  // 2. Approve Registration
  const handleApprove = async (u: any) => {
    if (!window.confirm(`Approve registration for ${u.name} (${u.role})? This will immediately grant active institutional access.`)) {
      return;
    }
    try {
      const res = await adminService.approveUserRegistration(u.userId, 'Approved by Administrator');
      setActionMsg(res.message);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Approval failed');
    }
  };

  // 3. Reject Registration
  const handleReject = async (u: any) => {
    const reason = window.prompt(`Enter reason for declining registration of ${u.name}:`, 'Application credentials did not meet verification criteria');
    if (reason === null) return;
    try {
      const res = await adminService.rejectUserRegistration(u.userId, reason);
      setActionMsg(res.message);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Rejection failed');
    }
  };

  // 4. Reset User Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser || !newPassword) return;
    if (newPassword.length < 6) {
      alert('New password must be at least 6 characters.');
      return;
    }
    try {
      const res = await adminService.adminResetPassword(resetModalUser.userId, newPassword, resetReason);
      setActionMsg(res.message);
      setResetModalUser(null);
      setNewPassword('');
      setResetReason('');
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Password reset failed');
    }
  };

  // 5. Edit Profile Submit
  const handleEditProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalUser) return;
    try {
      const res = await adminService.updateUserProfile(editModalUser.userId, editForm);
      setActionMsg(res.message);
      setEditModalUser(null);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Profile update failed');
    }
  };

  // 6. Create Admin Account
  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminForm.password !== adminForm.confirmPassword) {
      alert('Passwords do not match.');
      return;
    }
    try {
      const res = await adminService.createAdminUser(adminForm);
      setActionMsg(res.message);
      setCreateAdminOpen(false);
      setAdminForm({
        name: '',
        adminId: '',
        email: '',
        password: '',
        confirmPassword: '',
        adminRole: 'Admin',
        department: 'Central Academic Directorate',
        permissions: ['users.read', 'users.update', 'classrooms.manage'],
      });
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to create admin user');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>User Account Administration</h1>
          <p className={styles.pageDesc}>Directory of students, faculty, peer mentors, and authorized platform administrators</p>
        </div>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => setCreateAdminOpen(true)}
        >
          🛡️ + Provision Admin Account
        </button>
      </div>

      {actionMsg && (
        <div style={{ background: '#ECFDF5', border: '1.5px solid #10B981', color: '#065F46', padding: '10px 16px', borderRadius: '12px', marginBottom: '16px', fontSize: '0.82rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>✓ {actionMsg}</span>
          <button type="button" onClick={() => setActionMsg('')} style={{ background: 'none', border: 'none', color: '#065F46', cursor: 'pointer', fontSize: '1rem', fontWeight: 800 }}>&times;</button>
        </div>
      )}

      {/* SEARCH AND FILTERS */}
      <div className={styles.cardBox} style={{ padding: '16px' }}>
        <form onSubmit={handleSearchSubmit} className={styles.filterRow}>
          <input
            type="text"
            placeholder="Search by name, student/emp ID, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={styles.selectInput}>
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="teacher">Teachers</option>
            <option value="tutor">Tutors</option>
            <option value="mentor">Mentors</option>
            <option value="admin">Administrators</option>
            <option value="moderator">Moderators</option>
            <option value="primary_admin">Primary Admin</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={styles.selectInput}>
            <option value="all">All Statuses</option>
            <option value="active">Active Accounts</option>
            <option value="pending">Pending Approval</option>
            <option value="suspended">Suspended Accounts</option>
            <option value="rejected">Rejected Accounts</option>
          </select>
          <button type="submit" className={styles.primaryBtn}>Filter Users</button>
        </form>

        {/* USERS DATA TABLE */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>User / Roll ID</th>
                <th>Name & Email</th>
                <th>Role</th>
                <th>Department / Designation</th>
                <th>Verification</th>
                <th>Status</th>
                <th>Registered</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    Loading user records...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: '#94A3B8' }}>
                    No users matching criteria found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.userId}>
                    <td>
                      <code style={{ fontSize: '0.74rem', background: '#F1F5F9', padding: '3px 7px', borderRadius: '6px', color: '#334155', fontWeight: 700 }}>
                        {u.studentId || u.employeeId || u.adminId || u.userId}
                      </code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{u.name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{u.email}</div>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${u.role.includes('admin') ? styles.badgePurple : u.role === 'teacher' ? styles.badgeBlue : styles.badgeOrange}`}>
                        {u.adminRole || u.role}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      <div>{u.department || 'General'}</div>
                      {(u.designation || u.yearOfStudy) && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{u.designation || u.yearOfStudy}</div>
                      )}
                    </td>
                    <td>
                      <span className={`${styles.badge} ${u.verificationStatus === 'verified' ? styles.badgeGreen : u.verificationStatus === 'pending' ? styles.badgeOrange : styles.badgeRed}`}>
                        {u.verificationStatus || 'verified'}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${u.status === 'active' ? styles.badgeGreen : u.status === 'pending' ? styles.badgeOrange : styles.badgeRed}`}>
                        {u.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {u.registeredAt ? new Date(u.registeredAt).toLocaleDateString() : 'Active'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                        {/* Approval / Rejection for pending accounts */}
                        {u.verificationStatus === 'pending' ? (
                          <>
                            <button
                              type="button"
                              className={styles.successBtn}
                              style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                              onClick={() => handleApprove(u)}
                              title="Approve registration"
                            >
                              ✓ Approve
                            </button>
                            <button
                              type="button"
                              className={styles.dangerBtn}
                              style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                              onClick={() => handleReject(u)}
                              title="Reject registration"
                            >
                              ✕ Reject
                            </button>
                          </>
                        ) : null}

                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                          onClick={() => setSelectedUser(u)}
                          title="View complete profile details"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                          onClick={() => {
                            setEditModalUser(u);
                            setEditForm({
                              name: u.name || '',
                              phone: u.phone || '',
                              department: u.department || '',
                              designation: u.designation || '',
                              yearOfStudy: u.yearOfStudy || '',
                            });
                          }}
                          title="Edit permitted profile fields"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                          onClick={() => {
                            setResetModalUser(u);
                            setNewPassword('');
                            setResetReason('Administrator password update');
                          }}
                          title="Reset account password"
                        >
                          🔑 Reset
                        </button>

                        {u.status === 'active' ? (
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType('suspend');
                            }}
                            title="Suspend user account"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.successBtn}
                            style={{ padding: '3px 8px', fontSize: '0.7rem' }}
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType('activate');
                            }}
                            title="Reactivate user account"
                          >
                            Reactivate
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

      {/* 1. USER DETAILS & SUSPENSION MODAL */}
      {selectedUser && (
        <div className={styles.modalOverlay} onClick={() => { setSelectedUser(null); setActionType(null); }}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {actionType ? `Confirm ${actionType.toUpperCase()}: ${selectedUser.name}` : `User Profile: ${selectedUser.name}`}
              </h3>
              <button type="button" className={styles.closeBtn} onClick={() => { setSelectedUser(null); setActionType(null); }}>&times;</button>
            </div>

            {actionType ? (
              <form onSubmit={handleExecuteStatusChange} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                  You are about to <strong>{actionType}</strong> account <strong>{selectedUser.name}</strong> ({selectedUser.email}).
                  This event will be recorded in the immutable audit trail.
                </p>
                {actionType === 'suspend' && (
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '6px' }}>
                      Mandatory Administrative Reason
                    </label>
                    <textarea
                      placeholder="Specify the reason for suspension (e.g. Code of conduct violation, security hold)..."
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      style={{ width: '100%', minHeight: '80px', padding: '10px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                      required
                    />
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button type="button" className={styles.secondaryBtn} onClick={() => setActionType(null)}>Cancel</button>
                  <button type="submit" className={actionType === 'suspend' ? styles.dangerBtn : styles.successBtn}>
                    Confirm {actionType.toUpperCase()} & Record Log
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem' }}>
                  <div><strong>User ID:</strong> {selectedUser.userId}</div>
                  <div><strong>Role:</strong> {selectedUser.adminRole || selectedUser.role}</div>
                  <div><strong>Email:</strong> {selectedUser.email}</div>
                  <div><strong>Phone:</strong> {selectedUser.phone || 'N/A'}</div>
                  <div><strong>Status:</strong> {selectedUser.status}</div>
                  <div><strong>Verification:</strong> {selectedUser.verificationStatus}</div>
                  <div><strong>Department:</strong> {selectedUser.department || 'N/A'}</div>
                  <div><strong>Designation / Year:</strong> {selectedUser.designation || selectedUser.yearOfStudy || 'N/A'}</div>
                  <div><strong>Institution:</strong> {selectedUser.institution || 'N/A'}</div>
                  <div><strong>Registered At:</strong> {selectedUser.registeredAt ? new Date(selectedUser.registeredAt).toLocaleString() : 'N/A'}</div>
                </div>

                {selectedUser.suspensionReason && (
                  <div style={{ background: '#FEF2F2', padding: '10px', borderRadius: '8px', border: '1px solid #FECACA', fontSize: '0.76rem', color: '#991B1B' }}>
                    <strong>Suspension Reason on Record:</strong> {selectedUser.suspensionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                  {selectedUser.verificationStatus === 'pending' && (
                    <button type="button" className={styles.successBtn} onClick={() => { handleApprove(selectedUser); setSelectedUser(null); }}>
                      ✓ Approve Registration
                    </button>
                  )}
                  {selectedUser.status === 'active' ? (
                    <button type="button" className={styles.dangerBtn} onClick={() => setActionType('suspend')}>
                      Suspend Account
                    </button>
                  ) : (
                    <button type="button" className={styles.successBtn} onClick={() => setActionType('activate')}>
                      Reactivate Account
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. ADMIN-PROVISIONED ACCOUNT MODAL */}
      {createAdminOpen && (
        <div className={styles.modalOverlay} onClick={() => setCreateAdminOpen(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Provision Administrator Account</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setCreateAdminOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateAdminSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Lakshmi Narayanan"
                  className={styles.searchInput}
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Admin ID *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ADM-3012"
                    className={styles.searchInput}
                    value={adminForm.adminId}
                    onChange={(e) => setAdminForm({ ...adminForm, adminId: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Admin Role Tier *
                  </label>
                  <select
                    className={styles.selectInput}
                    style={{ width: '100%' }}
                    value={adminForm.adminRole}
                    onChange={(e) => setAdminForm({ ...adminForm, adminRole: e.target.value })}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Moderator">Moderator</option>
                    <option value="Primary Admin">Primary Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Official Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin.name@elaris.edu"
                  className={styles.searchInput}
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Administrative Directorate / Department *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Examinations & Welfare Directorate"
                  className={styles.searchInput}
                  value={adminForm.department}
                  onChange={(e) => setAdminForm({ ...adminForm, department: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Min 6 characters"
                    className={styles.searchInput}
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Confirm password"
                    className={styles.searchInput}
                    value={adminForm.confirmPassword}
                    onChange={(e) => setAdminForm({ ...adminForm, confirmPassword: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setCreateAdminOpen(false)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn}>Create Administrator & Log Audit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. RESET PASSWORD MODAL */}
      {resetModalUser && (
        <div className={styles.modalOverlay} onClick={() => setResetModalUser(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Reset Password: {resetModalUser.name}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setResetModalUser(null)}>&times;</button>
            </div>
            <form onSubmit={handleResetPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>
                Set a new password for account <strong>{resetModalUser.email}</strong>. Active sessions will be terminated.
              </p>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  New Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password (min 6 characters)"
                  className={styles.searchInput}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Reason for Reset
                </label>
                <input
                  type="text"
                  placeholder="e.g. User requested password assistance"
                  className={styles.searchInput}
                  value={resetReason}
                  onChange={(e) => setResetReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setResetModalUser(null)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn}>Update Password</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. EDIT PROFILE MODAL */}
      {editModalUser && (
        <div className={styles.modalOverlay} onClick={() => setEditModalUser(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Edit Profile: {editModalUser.name}</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setEditModalUser(null)}>&times;</button>
            </div>
            <form onSubmit={handleEditProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  className={styles.searchInput}
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  className={styles.searchInput}
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Department
                </label>
                <input
                  type="text"
                  className={styles.searchInput}
                  value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                />
              </div>
              {editModalUser.role === 'teacher' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Designation
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    value={editForm.designation}
                    onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                  />
                </div>
              )}
              {editModalUser.role === 'student' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Year of Study
                  </label>
                  <input
                    type="text"
                    className={styles.searchInput}
                    value={editForm.yearOfStudy}
                    onChange={(e) => setEditForm({ ...editForm, yearOfStudy: e.target.value })}
                  />
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setEditModalUser(null)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn}>Save Profile Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
