import React, { useState, useEffect } from 'react';
import { classService } from '../../services/classService';
import styles from './PrivateClassroomModal.module.css';

interface TeacherPrivateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeacherPrivateClassModal: React.FC<TeacherPrivateClassModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // New classroom form
  const [className, setClassName] = useState('');
  const [subject, setSubject] = useState('Computer Science & Engineering');
  const [department, setDepartment] = useState('B.E. Computer Science and Engineering');
  const [academicYear, setAcademicYear] = useState('2025-2026 (Semester 4)');
  const [schedule, setSchedule] = useState('Mondays & Wednesdays (10:00 AM – 11:30 AM)');
  const [capacity, setCapacity] = useState('35');
  const [meetUrl, setMeetUrl] = useState('https://meet.google.com/pvt-room-test');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const data = await classService.getTeacherPrivateClasses();
      setClasses(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchClasses();
      setShowCreateForm(false);
      setFeedbackMsg('');
    }
  }, [isOpen]);

  const handleCreatePrivateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      alert('Please enter classroom name.');
      return;
    }

    setCreating(true);
    try {
      await classService.createTeacherPrivateClass({
        className: className.trim(),
        teacher: 'Dr. K. Swaminathan',
        teacherId: 'usr-teacher-001',
        subject: subject.trim(),
        department: department.trim(),
        academicYear: academicYear.trim(),
        schedule: schedule.trim(),
        capacity: parseInt(capacity, 10) || 35,
        meetUrl: meetUrl.trim() || null,
        description: description.trim(),
      });

      setFeedbackMsg(`✓ Private classroom "${className}" created successfully with unique invitation code!`);
      setShowCreateForm(false);
      setClassName('');
      setDescription('');
      fetchClasses();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to create private classroom.');
    } finally {
      setCreating(false);
    }
  };

  const handleRegenerateCode = async (classId: string) => {
    if (!window.confirm('Generate a new invitation code? The previous code will no longer work.')) return;
    try {
      const res = await classService.regeneratePrivateClassCode(classId);
      setFeedbackMsg(res.message);
      fetchClasses();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err: any) {
      alert('Failed to regenerate code.');
    }
  };

  const handleToggleStatus = async (classId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await classService.togglePrivateClassStatus(classId, nextStatus);
      fetchClasses();
    } catch (err) {
      alert('Failed to update status.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Sticky Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🔐</div>
            <div>
              <h3 className={styles.headerTitle}>
                My Private Classroom
                <span className={styles.authBadgeHeader}>Instructor Portal ✓</span>
              </h3>
              <p className={styles.headerSubtitle}>
                Create and manage private classrooms, invite students, manage enrollment, organize learning sessions, and conduct private classes
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose}>&times;</button>
        </div>

        {/* Action Bar */}
        <div className={styles.inviteSection}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#6B21A8' }}>
              Instructor: Dr. K. Swaminathan &bull; {classes.length} Active Cohorts
            </span>
            <button
              type="button"
              className={styles.joinButton}
              onClick={() => setShowCreateForm(!showCreateForm)}
            >
              <span>{showCreateForm ? '✕ Close Form' : '➕ Create New Private Classroom'}</span>
            </button>
          </div>

          {feedbackMsg && (
            <div className={styles.alertSuccess}>
              <span>{feedbackMsg}</span>
            </div>
          )}

          {/* New Classroom Form Drawer/Panel */}
          {showCreateForm && (
            <form onSubmit={handleCreatePrivateClass} style={{ background: '#ffffff', border: '1.5px solid #DDD6FE', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' }}>
              <h5 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#1F2937' }}>Create New Invitation-Only Classroom</h5>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4B5563' }}>Classroom Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Distributed Systems & Microservices Lab"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className={styles.inviteInput}
                    style={{ padding: '8px 12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4B5563' }}>Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className={styles.inviteInput}
                    style={{ padding: '8px 12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4B5563' }}>Schedule</label>
                  <input
                    type="text"
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    className={styles.inviteInput}
                    style={{ padding: '8px 12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4B5563' }}>Student Capacity</label>
                  <input
                    type="number"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className={styles.inviteInput}
                    style={{ padding: '8px 12px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4B5563' }}>Google Meet Link</label>
                  <input
                    type="text"
                    value={meetUrl}
                    onChange={(e) => setMeetUrl(e.target.value)}
                    className={styles.inviteInput}
                    style={{ padding: '8px 12px' }}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className={styles.joinButton}
                style={{ alignSelf: 'flex-start', padding: '10px 20px' }}
              >
                <span>{creating ? 'Creating Classroom...' : 'Publish Private Classroom ✓'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Scrollable Classrooms List */}
        <div className={styles.contentBody}>
          <div className={styles.classroomGrid}>
            {loading ? (
              <div className={styles.emptyState}>Loading private cohorts...</div>
            ) : classes.length === 0 ? (
              <div className={styles.emptyState}>No private classrooms created yet.</div>
            ) : (
              classes.map((cls) => (
                <div key={cls.classId} className={styles.card}>
                  <div>
                    <div className={styles.cardTopRow}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span className={styles.subjectPill}>{cls.subject}</span>
                        <code style={{ fontSize: '0.72rem', background: '#F1F5F9', color: '#475569', padding: '2px 6px', borderRadius: '4px' }}>{cls.classId}</code>
                      </div>
                      <span
                        className={cls.status === 'ACTIVE' ? styles.enrolledBadge : styles.alertError}
                        style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                      >
                        {cls.status}
                      </span>
                    </div>
                    <h4 className={styles.cardTitle}>{cls.className}</h4>
                    <p className={styles.teacherRow}>
                      <span>🏛️ {cls.department}</span>
                    </p>
                    <p className={styles.cardDescription}>{cls.description}</p>
                  </div>

                  <div>
                    <div className={styles.cardMetaBox}>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>🔑 Invitation Code:</span>
                        <code style={{ background: '#EDE9FE', color: '#6B21A8', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                          {cls.code}
                        </code>
                      </div>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>👥 Enrolled / Capacity:</span>
                        <span className={styles.metaValue}>{cls.enrolledCount || 0} / {cls.capacity || 40} Scholars</span>
                      </div>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>📅 Schedule:</span>
                        <span className={styles.metaValue}>{cls.schedule}</span>
                      </div>
                    </div>

                    <div className={styles.cardActions}>
                      <div className={styles.cardButtonsRow}>
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          onClick={() => handleRegenerateCode(cls.classId)}
                          title="Generate new unique invite code"
                        >
                          🔄 Regenerate Code
                        </button>
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          style={{
                            background: cls.status === 'ACTIVE' ? '#FEF3C7' : '#D1FAE5',
                            color: cls.status === 'ACTIVE' ? '#92400E' : '#065F46',
                          }}
                          onClick={() => handleToggleStatus(cls.classId, cls.status)}
                        >
                          {cls.status === 'ACTIVE' ? '⏸️ Deactivate' : '▶️ Activate'}
                        </button>
                      </div>

                      {cls.meetUrl && (
                        <a
                          href={cls.meetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.btnMeet}
                        >
                          📹 Launch Google Meet Room
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
