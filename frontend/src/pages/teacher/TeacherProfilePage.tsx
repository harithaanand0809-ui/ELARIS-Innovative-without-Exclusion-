import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { resolveBackendUrl } from '../../services/api';
import { TeacherSkillPreferencesCard } from '../../components/teacher/TeacherSkillPreferencesCard';
import styles from './TeacherProfilePage.module.css';

export const TeacherProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Profile Form Fields
  const [name, setName] = useState(user?.name || 'Dr. Anitha Subramaniam');
  const [email, setEmail] = useState(user?.email || 'anitha.cse@elaris.edu');
  const [phone, setPhone] = useState(user?.phone || '+91 94440 12345');
  const [department, setDepartment] = useState(user?.department || 'Computer Science & Engineering');
  const [designation, setDesignation] = useState(user?.designation || 'Associate Professor & Head of Department');
  const [institution, setInstitution] = useState(user?.institution || 'Government College of Technology, Coimbatore');
  const [employeeId, setEmployeeId] = useState('GCT-FAC-2018-042');
  const [officeHours, setOfficeHours] = useState('Monday - Friday, 3:00 PM - 5:00 PM');
  const [officeRoom, setOfficeRoom] = useState('Room 304, CS Department Building');
  const [bio, setBio] = useState(
    'Dedicated computer science educator with over 8 years of university teaching experience. Passionate about algorithms, modern data structures, full-stack systems, and bridging digital education equity across rural and urban institutions through the ELARIS platform.'
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({
      name,
      phone,
      department,
      designation,
      institution,
    });
    setIsEditModalOpen(false);
    showToast('Teacher Profile updated successfully!');
  };

  return (
    <div className={styles.profileContainer}>
      {/* Header */}
      <div className={styles.profileHeader}>
        <div className={styles.headerTitleWrap}>
          <h1>
            <span>👤</span>
            <span>Teacher Profile</span>
          </h1>
          <p>Personal Details, Academic Department &amp; Teaching Profile</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.editBtn}
            onClick={() => setIsEditModalOpen(true)}
          >
            <span>✏️</span>
            <span>Edit Profile</span>
          </button>
          <Link to="/teacher/verification" className={styles.credentialsBtn}>
            <span>🛡️</span>
            <span>Verification &amp; Credentials</span>
          </Link>
        </div>
      </div>

      {/* Hero Card */}
      <div className={styles.heroCard}>
        <div className={styles.heroLeft}>
          <div className={styles.avatarWrap}>
            {user?.avatar && user.avatar.startsWith('/') ? (
              <img src={resolveBackendUrl(user.avatar)} alt={name} className={styles.avatarImg} />
            ) : (
              <span>{name.charAt(0)}</span>
            )}
            <div className={styles.verifiedCheckBadge} title="Verified Teaching Professional">
              ✓
            </div>
          </div>
          <div className={styles.heroDetails}>
            <h2>{name}</h2>
            <div className={styles.heroMeta}>
              <span className={styles.roleBadge}>👩‍🏫 {designation}</span>
              <span className={styles.statusPill}>● Verified Educator</span>
              <span>•</span>
              <span>{department}</span>
            </div>
            <div style={{ fontSize: '13.5px', color: '#64748B' }}>
              📍 {institution} &bull; ID: <strong>{employeeId}</strong>
            </div>
          </div>
        </div>

        <div className={styles.heroStats}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>8+</span>
            <span className={styles.statLabel}>Years Exp</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.statItem}>
            <span className={styles.statValue}>4</span>
            <span className={styles.statLabel}>Active Classes</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.statItem}>
            <span className={styles.statValue}>74</span>
            <span className={styles.statLabel}>Students</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.statItem}>
            <span className={styles.statValue}>4.9 ⭐</span>
            <span className={styles.statLabel}>Faculty Rating</span>
          </div>
        </div>
      </div>

      {/* Notice Card: Clear separation informing teacher that Verification & Credentials is in its dedicated portal */}
      <div className={styles.verificationNoticeCard}>
        <div className={styles.noticeContent}>
          <span className={styles.noticeIcon}>🛡️</span>
          <div className={styles.noticeText}>
            <h4>Professional Verification &amp; Credentials Portal</h4>
            <p>
              Looking to view your government teaching certification, degree verification, or intern credentials?
              Verification forms and document submissions are managed under the dedicated <strong>Verification &amp; Credentials</strong> section.
            </p>
          </div>
        </div>
        <Link to="/teacher/verification" className={styles.btnPortalRedirect}>
          <span>View Verification Portal</span>
          <span>&rarr;</span>
        </Link>
      </div>

      {/* Two Column Grid */}
      <div className={styles.sectionsGrid}>
        {/* Personal & Contact Details */}
        <div className={styles.infoCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardIcon}>📋</span>
            <h3>Personal &amp; Contact Details</h3>
          </div>
          <div className={styles.detailsList}>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Full Name:</span>
              <span className={styles.detailValue}>{name}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Email Address:</span>
              <span className={styles.detailValue}>{email}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Mobile Number:</span>
              <span className={styles.detailValue}>{phone}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Employee ID:</span>
              <span className={styles.detailValue}>{employeeId}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Office Location:</span>
              <span className={styles.detailValue}>{officeRoom}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Consultation Hours:</span>
              <span className={styles.detailValue}>{officeHours}</span>
            </div>
          </div>
        </div>

        {/* Academic & Teaching Info */}
        <div className={styles.infoCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardIcon}>🎓</span>
            <h3>Academic &amp; Teaching Profile</h3>
          </div>
          <div className={styles.detailsList}>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Institution:</span>
              <span className={styles.detailValue}>{institution}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Department:</span>
              <span className={styles.detailValue}>{department}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Highest Degree:</span>
              <span className={styles.detailValue}>Ph.D. in Computer Science (Anna Univ)</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Teaching Languages:</span>
              <span className={styles.detailValue}>English, Tamil</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Teaching Mode:</span>
              <span className={styles.detailValue}>Classroom &amp; Hybrid Virtual</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Account Status:</span>
              <span className={styles.detailValue} style={{ color: '#059669' }}>Active &bull; Good Standing</span>
            </div>
          </div>
        </div>
      </div>

      {/* Specialization Subjects */}
      <div className={styles.infoCardFull}>
        <div className={styles.cardHeader}>
          <span className={styles.cardIcon}>📚</span>
          <h3>Subject Specializations &amp; Courses</h3>
        </div>
        <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#64748B' }}>
          Courses and curriculum modules actively instructed by this faculty member:
        </p>
        <div className={styles.tagList}>
          <span className={styles.tagPill}>Data Structures &amp; Algorithms</span>
          <span className={styles.tagPill}>Operating Systems &amp; Concurrency</span>
          <span className={styles.tagPill}>Object-Oriented Programming (Java/C++)</span>
          <span className={styles.tagPill}>Full-Stack Web Architectures</span>
          <span className={styles.tagPill}>Database Management Systems</span>
          <span className={styles.tagPill}>Software Engineering Methodologies</span>
        </div>
      </div>

      {/* Biography */}
      <div className={styles.infoCardFull}>
        <div className={styles.cardHeader}>
          <span className={styles.cardIcon}>📝</span>
          <h3>Faculty Biography &amp; Philosophy</h3>
        </div>
        <p className={styles.bioText}>{bio}</p>
      </div>

      {/* Skill Development Paid Technical Instruction Preferences */}
      <TeacherSkillPreferencesCard />

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className={styles.modalBackdrop} onClick={() => setIsEditModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Edit Teacher Profile</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setIsEditModalOpen(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveProfile}>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label>Full Name</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Contact Phone</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Designation / Title</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Department</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Institution</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Office / Consultation Hours</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={officeHours}
                    onChange={(e) => setOfficeHours(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Faculty Biography</label>
                  <textarea
                    rows={4}
                    className={styles.formTextarea}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setIsEditModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.saveBtn}>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && <div className={styles.toastNotification}>{toastMsg}</div>}
    </div>
  );
};
