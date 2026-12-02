import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { resolveBackendUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import styles from './AdminProfilePage.module.css';

const DEFAULT_ADMIN_PERMISSIONS = [
  'User Management',
  'Student Management',
  'Teacher Management',
  'E-Book Management',
  'Public Classroom',
  'Welfare & Schemes',
  'System Settings',
  'Audit & Security Logs',
];

export const AdminProfilePage: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Edit Mode Toggle
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // Edit Profile Form State
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [designation, setDesignation] = useState<string>('');
  const [institution, setInstitution] = useState<string>('');
  const [avatar, setAvatar] = useState<string>('');
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);
  const [profileMsg, setProfileMsg] = useState<string>('');
  const [profileErr, setProfileErr] = useState<string>('');

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showCurrentPw, setShowCurrentPw] = useState<boolean>(false);
  const [showNewPw, setShowNewPw] = useState<boolean>(false);
  const [showConfirmPw, setShowConfirmPw] = useState<boolean>(false);
  const [savingPw, setSavingPw] = useState<boolean>(false);
  const [pwMsg, setPwMsg] = useState<string>('');
  const [pwErr, setPwErr] = useState<string>('');

  // Synchronize form fields with active profile
  const syncFormWithProfile = (data: any) => {
    setName(data?.name || '');
    setPhone(data?.phone || '');
    setDepartment(data?.department || '');
    setDesignation(data?.designation || data?.role || '');
    setInstitution(data?.institution || 'Government College of Technology (GCT)');
    setAvatar(data?.avatar || '');
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await adminService.getAdminProfile();
      if (data) {
        setProfile(data);
        syncFormWithProfile(data);
      } else if (user) {
        setProfile(user);
        syncFormWithProfile(user);
      }
    } catch (err: any) {
      if (user) {
        setProfile(user);
        syncFormWithProfile(user);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Cancel edit restores original profile values
  const handleCancelEdit = () => {
    setIsEditing(false);
    syncFormWithProfile(profile);
    setProfileMsg('');
    setProfileErr('');
  };

  // Profile Update Submit
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');

    if (!name.trim()) {
      setProfileErr('Full Legal Name is required.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await adminService.updateAdminProfile({
        name: name.trim(),
        phone: phone.trim(),
        department: department.trim(),
        designation: designation.trim(),
        institution: institution.trim(),
        avatar: avatar.trim(),
      });
      setProfileMsg(res.message || 'Administrator profile successfully updated.');
      setIsEditing(false);
      fetchProfile();
    } catch (err: any) {
      setProfileErr(err.response?.data?.error || err.message || 'Failed to update administrator profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Direct Avatar Photo File Upload
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setProfileErr('Image file size must be less than 5MB.');
      return;
    }

    setUploadingAvatar(true);
    setProfileMsg('');
    setProfileErr('');

    try {
      const res = await adminService.uploadAdminAvatar(file);
      if (res.avatarUrl) {
        setAvatar(res.avatarUrl);
        setProfile((prev: any) => ({ ...prev, avatar: res.avatarUrl }));
        setProfileMsg('Profile photo successfully uploaded and updated.');
      }
    } catch (err: any) {
      setProfileErr(err.response?.data?.error || err.message || 'Failed to upload profile photo.');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Password Strength Calculation
  const hasMinLength = newPassword.length >= 8;
  const hasUpperLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSymbol = /[^a-zA-Z0-9]/.test(newPassword);

  const strengthScore = [hasMinLength, hasUpperLower, hasNumber, hasSymbol].filter(Boolean).length;

  let strengthLabel = 'Too Weak';
  let strengthColor = '#EF4444';
  let strengthPercent = 20;

  if (newPassword.length === 0) {
    strengthLabel = 'Not Entered';
    strengthColor = '#CBD5E1';
    strengthPercent = 0;
  } else if (strengthScore === 1) {
    strengthLabel = 'Weak';
    strengthColor = '#EF4444';
    strengthPercent = 25;
  } else if (strengthScore === 2) {
    strengthLabel = 'Fair';
    strengthColor = '#F59E0B';
    strengthPercent = 50;
  } else if (strengthScore === 3) {
    strengthLabel = 'Good';
    strengthColor = '#3B82F6';
    strengthPercent = 75;
  } else if (strengthScore === 4) {
    strengthLabel = 'Strong';
    strengthColor = '#10B981';
    strengthPercent = 100;
  }

  // Change Password Submit
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');

    if (!currentPassword) {
      setPwErr('Please enter your current administrator password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr('New password and confirmation do not match.');
      return;
    }

    setSavingPw(true);
    try {
      const res = await adminService.changeAdminPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPwMsg(res.message || 'Password successfully updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      // Refresh profile to reflect updated passwordChangedAt
      fetchProfile();
    } catch (err: any) {
      setPwErr(err.response?.data?.error || err.message || 'Current password is incorrect or update failed.');
    } finally {
      setSavingPw(false);
    }
  };

  const getInitials = (fullName?: string) => {
    if (!fullName) return 'AD';
    const parts = fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return fullName.slice(0, 2).toUpperCase();
  };

  const formatDate = (dateStr?: string | Date) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className={styles.pageContainer}>
      {/* ─────────── SECTION A: PAGE HEADER & BREADCRUMB ─────────── */}
      <div className={styles.headerContainer}>
        <div className={styles.headerTextGroup}>
          <div className={styles.breadcrumb}>
            <Link to="/admin/dashboard" className={styles.breadcrumbLink}>
              Admin Portal
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span>Admin Profile &amp; Security</span>
          </div>
          <h1 className={styles.pageTitle}>Admin Profile &amp; Security</h1>
          <p className={styles.pageSubtitle}>
            Manage your personal information, account details and security settings.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={isEditing ? styles.cancelEditBtn : styles.btnPrimary}
            onClick={() => {
              if (isEditing) {
                handleCancelEdit();
              } else {
                setIsEditing(true);
                setProfileMsg('');
                setProfileErr('');
              }
            }}
          >
            {isEditing ? (
              <>
                <span>✕</span> Cancel Editing
              </>
            ) : (
              <>
                <span>✏️</span> Edit Profile
              </>
            )}
          </button>
        </div>
      </div>

      {/* Global Alerts */}
      {profileMsg && (
        <div className={styles.alertSuccess}>
          <span>✓</span>
          <span>{profileMsg}</span>
        </div>
      )}
      {profileErr && (
        <div className={styles.alertError}>
          <span>✕</span>
          <span>{profileErr}</span>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: '#64748B' }}>
          Loading administrator profile and security records...
        </div>
      ) : (
        <>
          {/* ─────────── SECTION B & C: PROFILE & EDIT CARD ─────────── */}
          <div className={styles.profileCard}>
            {/* Left Identity Column */}
            <div className={styles.identityCol}>
              <div className={styles.avatarWrapper}>
                {profile?.avatar && (profile.avatar.startsWith('http') || profile.avatar.startsWith('/uploads')) ? (
                  <img src={resolveBackendUrl(profile.avatar)} alt={profile.name} className={styles.avatarCircle} />
                ) : (
                  <div className={styles.avatarCircle}>{getInitials(profile?.name)}</div>
                )}
                <div className={styles.onlineBadge} title="Administrator Session Active" />
              </div>

              {/* Photo Upload Input & Trigger */}
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept="image/*"
                onChange={handleAvatarFileChange}
              />
              <button
                type="button"
                className={styles.avatarUploadBtn}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                title="Upload photo from device"
              >
                <span>📷</span>
                <span>{uploadingAvatar ? 'Uploading...' : 'Change Photo'}</span>
              </button>

              <h2 className={styles.adminName}>{profile?.name || 'Dr. S. Sundaresan'}</h2>
              <div className={styles.adminEmail}>{profile?.email || 'admin@elaris.edu'}</div>

              <div className={styles.badgeRow}>
                <span className={styles.roleBadge}>
                  {profile?.adminRole || profile?.role?.replace(/_/g, ' ') || 'PRIMARY ADMIN'}
                </span>
                <span className={styles.statusBadge}>
                  ● {(profile?.status || 'Active').toUpperCase()}
                </span>
              </div>

              <div className={styles.idBox}>
                ID: {profile?.adminId || profile?.userId || 'usr-admin-001'}
              </div>

              <button
                type="button"
                className={isEditing ? styles.cancelEditBtn : styles.editToggleBtn}
                onClick={() => {
                  if (isEditing) {
                    handleCancelEdit();
                  } else {
                    setIsEditing(true);
                    setProfileMsg('');
                    setProfileErr('');
                  }
                }}
              >
                {isEditing ? (
                  <>
                    <span>✕</span> Cancel Edit
                  </>
                ) : (
                  <>
                    <span>✏️</span> Edit Profile
                  </>
                )}
              </button>
            </div>

            {/* Right Details Column (View Mode OR Edit Mode) */}
            <div className={styles.detailsCol}>
              <div className={styles.colHeader}>
                <div>
                  <h3 className={styles.colTitle}>
                    {isEditing ? 'Edit Profile Information' : 'Administrator Information'}
                  </h3>
                  <p className={styles.colSubtitle}>
                    {isEditing
                      ? 'Modify institutional profile details and contact number below'
                      : 'Verified institutional administrator credentials and directory records'}
                  </p>
                </div>
              </div>

              {isEditing ? (
                /* SECTION C: EDIT FORM */
                <form onSubmit={handleUpdateProfile} className={styles.editForm}>
                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Full Legal Name *</label>
                    <input
                      type="text"
                      className={styles.inputField}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Dr. S. Sundaresan"
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Department / Office</label>
                    <input
                      type="text"
                      className={styles.inputField}
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Executive Academic Council"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Role / Designation</label>
                    <input
                      type="text"
                      className={styles.inputField}
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Primary Administrator"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Official Contact Phone</label>
                    <input
                      type="text"
                      className={styles.inputField}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 94440 12345"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Institution</label>
                    <input
                      type="text"
                      className={styles.inputField}
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="e.g. ELARIS Central Directorate"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.inputLabel}>Profile Photo URL (Optional)</label>
                    <input
                      type="text"
                      className={styles.inputField}
                      value={avatar}
                      onChange={(e) => setAvatar(e.target.value)}
                      placeholder="https://example.com/avatar.jpg"
                    />
                  </div>

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={handleCancelEdit}
                      disabled={savingProfile}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className={styles.btnPrimary}
                      disabled={savingProfile}
                    >
                      {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                /* SECTION B: VIEW MODE 2-COLUMN GRID */
                <div className={styles.infoGrid}>
                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Full Legal Name</span>
                    <span className={styles.infoValue}>{profile?.name || 'Dr. S. Sundaresan'}</span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Official Email</span>
                    <span className={styles.infoValue}>{profile?.email || 'admin@elaris.edu'}</span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Administrator ID</span>
                    <span className={styles.infoValue} style={{ fontFamily: 'Consolas, monospace' }}>
                      {profile?.adminId || profile?.userId || 'usr-admin-001'}
                    </span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Department / Office</span>
                    <span className={styles.infoValue}>
                      {profile?.department || 'Executive Academic Council'}
                    </span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Official Contact Phone</span>
                    <span className={styles.infoValue}>{profile?.phone || '+91 94440 12345'}</span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Role / Designation</span>
                    <span className={styles.infoValue}>
                      {profile?.designation || profile?.adminRole || profile?.role?.replace(/_/g, ' ') || 'Primary Administrator'}
                    </span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Account Status</span>
                    <span className={styles.infoValue} style={{ color: '#059669', fontWeight: 700 }}>
                      Active (Verified)
                    </span>
                  </div>

                  <div className={styles.infoField}>
                    <span className={styles.infoLabel}>Date Joined</span>
                    <span className={styles.infoValue}>
                      {formatDate(profile?.registeredAt || profile?.createdAt || '2026-01-15T09:00:00Z')}
                    </span>
                  </div>

                  <div className={styles.infoField} style={{ gridColumn: '1 / -1' }}>
                    <span className={styles.infoLabel}>Institution</span>
                    <span className={styles.infoValue}>
                      {profile?.institution || 'ELARIS Central Directorate • Government College of Technology'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ─────────── SECTION 3: ACCOUNT SECURITY (PASSWORD) ─────────── */}
          <div className={styles.securityCard}>
            <div className={styles.securityHeader}>
              <div className={styles.securityTitleCol}>
                <h3>
                  <span>🔒</span> Account Security &amp; Password Management
                </h3>
                <p>Protect your administrator account with a secure, encrypted password</p>
              </div>
            </div>

            {pwMsg && (
              <div className={styles.alertSuccess} style={{ marginBottom: '18px' }}>
                <span>✓</span>
                <span>{pwMsg}</span>
              </div>
            )}
            {pwErr && (
              <div className={styles.alertError} style={{ marginBottom: '18px' }}>
                <span>✕</span>
                <span>{pwErr}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword}>
              <div className={styles.passwordGrid}>
                {/* Current Password */}
                <div className={styles.formGroup}>
                  <label className={styles.inputLabel}>Current Password *</label>
                  <div className={styles.passwordInputWrapper}>
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      className={styles.passwordInput}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter existing password"
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      title={showCurrentPw ? 'Hide password' : 'Show password'}
                    >
                      {showCurrentPw ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <span className={styles.passwordHint}>Verified against secure database hash</span>
                </div>

                {/* New Password */}
                <div className={styles.formGroup}>
                  <label className={styles.inputLabel}>New Password *</label>
                  <div className={styles.passwordInputWrapper}>
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      className={styles.passwordInput}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowNewPw(!showNewPw)}
                      title={showNewPw ? 'Hide password' : 'Show password'}
                    >
                      {showNewPw ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <span className={styles.passwordHint}>Must meet strength requirements</span>
                </div>

                {/* Confirm New Password */}
                <div className={styles.formGroup}>
                  <label className={styles.inputLabel}>Confirm New Password *</label>
                  <div className={styles.passwordInputWrapper}>
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      className={styles.passwordInput}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      title={showConfirmPw ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPw ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <span className={styles.passwordHint}>Must match new password</span>
                </div>
              </div>

              {/* Password Strength Indicator & Requirements Bar */}
              {newPassword.length > 0 && (
                <div className={styles.strengthBox}>
                  <div className={styles.strengthTopRow}>
                    <span className={styles.strengthTitle}>Password Strength:</span>
                    <span className={styles.strengthBadge} style={{ color: strengthColor }}>
                      {strengthLabel}
                    </span>
                  </div>
                  <div className={styles.strengthBarTrack}>
                    <div
                      className={styles.strengthBarFill}
                      style={{ width: `${strengthPercent}%`, background: strengthColor }}
                    />
                  </div>

                  <div className={styles.requirementsGrid}>
                    <div className={`${styles.reqItem} ${hasMinLength ? styles.reqMet : styles.reqUnmet}`}>
                      <span>{hasMinLength ? '✓' : '○'}</span>
                      <span>At least 8 characters</span>
                    </div>
                    <div className={`${styles.reqItem} ${hasUpperLower ? styles.reqMet : styles.reqUnmet}`}>
                      <span>{hasUpperLower ? '✓' : '○'}</span>
                      <span>Uppercase &amp; lowercase letters</span>
                    </div>
                    <div className={`${styles.reqItem} ${hasNumber ? styles.reqMet : styles.reqUnmet}`}>
                      <span>{hasNumber ? '✓' : '○'}</span>
                      <span>At least one number (0-9)</span>
                    </div>
                    <div className={`${styles.reqItem} ${hasSymbol ? styles.reqMet : styles.reqUnmet}`}>
                      <span>{hasSymbol ? '✓' : '○'}</span>
                      <span>Special symbol (!@#$%^&amp;*)</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Security Audit Metadata Inside Security Card */}
              <div className={styles.securityAuditRow}>
                <div className={styles.secAuditItem}>
                  <span className={styles.secAuditLabel}>Last Password Changed:</span>
                  <span className={styles.secAuditVal}>
                    {formatDate(profile?.passwordChangedAt || profile?.updatedAt || '2026-01-15T09:00:00Z')}
                  </span>
                </div>
                <div className={styles.secAuditItem}>
                  <span className={styles.secAuditLabel}>Last Session Login:</span>
                  <span className={styles.secAuditVal}>
                    {formatDate(profile?.lastLogin || new Date().toISOString())}
                  </span>
                </div>
                <div className={styles.secAuditItem}>
                  <span className={styles.secAuditLabel}>Active Session Status:</span>
                  <span className={styles.secAuditVal} style={{ color: '#059669' }}>
                    Active (Verified SSL)
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={savingPw || !currentPassword || !newPassword || !confirmPassword || newPassword.length < 8}
                >
                  {savingPw ? 'Updating Password...' : '🔒 Update Password'}
                </button>
              </div>
            </form>
          </div>

          {/* ─────────── 2-COLUMN LOWER CARDS: PERMISSIONS & METADATA ─────────── */}
          <div className={styles.bottomGrid}>
            {/* SECTION 4: ADMINISTRATIVE PERMISSIONS */}
            <div className={styles.contentCard}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>
                  <span>🛡️</span> Administrative Permissions
                </h3>
                <span className={styles.cardCountBadge}>
                  {profile?.permissions?.length || DEFAULT_ADMIN_PERMISSIONS.length} Granted
                </span>
              </div>
              <div className={styles.permissionsWrap}>
                {(profile?.permissions && profile.permissions.length > 0
                  ? profile.permissions
                  : DEFAULT_ADMIN_PERMISSIONS
                ).map((perm: string, idx: number) => (
                  <div key={idx} className={styles.permissionBadge}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7C18D4" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{perm.replace(/_/g, ' ')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 5: ACCOUNT DETAILS & AUDIT */}
            <div className={styles.contentCard}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>
                  <span>ℹ️</span> Account Audit &amp; Details
                </h3>
                <span className={styles.cardCountBadge}>System Verified</span>
              </div>
              <div className={styles.metadataList}>
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Account Created:</span>
                  <span className={styles.metaVal}>
                    {formatDate(profile?.registeredAt || profile?.createdAt || '2026-01-15T09:00:00Z')}
                  </span>
                </div>
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Last Session Login:</span>
                  <span className={styles.metaVal}>
                    {formatDate(profile?.lastLogin || new Date().toISOString())}
                  </span>
                </div>
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Verification Status:</span>
                  <span className={styles.metaVal} style={{ color: '#059669' }}>
                    {(profile?.verificationStatus || 'VERIFIED').toUpperCase()}
                  </span>
                </div>
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Account Status:</span>
                  <span className={styles.metaVal} style={{ color: '#059669' }}>
                    {(profile?.status || 'ACTIVE').toUpperCase()}
                  </span>
                </div>
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Database User ID:</span>
                  <span className={styles.metaVal}>{profile?.userId || 'usr-admin-001'}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminProfilePage;
