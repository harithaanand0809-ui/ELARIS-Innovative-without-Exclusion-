import React, { useState, useEffect, useMemo, useCallback } from 'react';
import styles from './PrivateClassroomModal.module.css';
import { studentService } from '../../services/studentService';

interface PrivateClassroomItem {
  classId: string;
  code: string;
  className: string;
  subject: string;
  teacherName: string;
  teacherId?: string;
  department: string;
  academicYear?: string;
  description?: string;
  capacity?: number;
  schedule?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  codeExpiresAt?: string | null;
  members?: string[];
  enrolledCount?: number;
  availableSeats?: number;
  meetUrl?: string | null;
  hasValidMeetUrl?: boolean;
  learningMaterials?: Array<{
    id: string;
    title: string;
    type: string;
    url?: string;
    uploadedAt?: string;
  }>;
  assignments?: Array<{
    id: string;
    title: string;
    dueDate: string;
    totalMarks: number;
    description: string;
    submissionCount?: number;
  }>;
  announcements?: Array<{
    id: string;
    title: string;
    message: string;
    date: string;
  }>;
}

interface PrivateClassroomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnrolled?: () => void;
}

export const PrivateClassroomModal: React.FC<PrivateClassroomModalProps> = ({
  isOpen,
  onClose,
  onEnrolled,
}) => {
  const [classrooms, setClassrooms] = useState<PrivateClassroomItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Invitation Code Form State
  const [inviteCode, setInviteCode] = useState<string>('');
  const [submittingCode, setSubmittingCode] = useState<boolean>(false);
  const [validationMsg, setValidationMsg] = useState<string>('');
  const [msgType, setMsgType] = useState<'success' | 'warning' | 'error' | 'info' | ''>('');

  // Active Drawer States (for Materials, Assignments, or Full Details)
  const [drawerType, setDrawerType] = useState<'materials' | 'assignments' | 'details' | null>(null);
  const [selectedClass, setSelectedClass] = useState<PrivateClassroomItem | null>(null);

  // 1. Fetch enrolled classrooms
  const loadClassrooms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentService.getPrivateClassrooms();
      
      // Strict deduplication by unique classId
      const uniqueMap = new Map<string, PrivateClassroomItem>();
      (data || []).forEach((c: any) => {
        if (c && c.classId && !uniqueMap.has(c.classId)) {
          uniqueMap.set(c.classId, c);
        }
      });

      setClassrooms(Array.from(uniqueMap.values()));
    } catch (err) {
      console.error('Failed to load private classrooms:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadClassrooms();
      setValidationMsg('');
      setMsgType('');
      setInviteCode('');
      setDrawerType(null);
      setSelectedClass(null);
    }
  }, [isOpen, loadClassrooms]);

  // 2. Submit invitation code
  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inviteCode.trim();
    if (!code) {
      setValidationMsg('Please enter a valid invitation code.');
      setMsgType('error');
      return;
    }

    setSubmittingCode(true);
    setValidationMsg('Validating invitation code with academic server...');
    setMsgType('info');

    try {
      const res = await studentService.joinPrivateClassroom(code);

      if (res.alreadyEnrolled) {
        setValidationMsg(res.message || 'Already enrolled: You are already enrolled in this classroom.');
        setMsgType('info');
      } else if (res.success) {
        setValidationMsg(res.message || 'Valid code: Classroom found. You can join.');
        setMsgType('success');
        setInviteCode('');
        await loadClassrooms();
        if (onEnrolled) onEnrolled();
      } else {
        setValidationMsg(res.error || 'Failed to join private classroom.');
        setMsgType('error');
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || 'Please enter a valid invitation code.';
      setValidationMsg(errorMsg);

      if (errorMsg.includes('Expired code')) {
        setMsgType('warning');
      } else if (errorMsg.includes('Full classroom')) {
        setMsgType('warning');
      } else if (errorMsg.includes('Inactive classroom')) {
        setMsgType('error');
      } else {
        setMsgType('error');
      }
    } finally {
      setSubmittingCode(false);
    }
  };

  // Quick helper for test codes
  const handleQuickCode = (code: string) => {
    setInviteCode(code);
    setValidationMsg('');
    setMsgType('');
  };

  // Deduplicated classrooms list memo
  const deduplicatedClassrooms = useMemo(() => {
    const map = new Map<string, PrivateClassroomItem>();
    classrooms.forEach((c) => {
      if (c && c.classId && !map.has(c.classId)) {
        map.set(c.classId, c);
      }
    });
    return Array.from(map.values());
  }, [classrooms]);

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>

        {/* ─────────────────────────────────────────────────────────────
            STICKY HEADER (FIXED AT TOP)
            ───────────────────────────────────────────────────────────── */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🔒</div>
            <div>
              <h3 className={styles.headerTitle}>
                Private Classrooms
                <span className={styles.authBadgeHeader}>Authorized Access ✓</span>
              </h3>
              <p className={styles.headerSubtitle}>
                Access invitation-only cohorts, institutional laboratories, and exclusive faculty mentorship sessions
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close Private Classroom Modal"
          >
            &times;
          </button>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            STICKY INVITATION CODE FORM & VALIDATION BAR
            ───────────────────────────────────────────────────────────── */}
        <div className={styles.inviteSection}>
          <form onSubmit={handleJoinClassroom} className={styles.inviteForm}>
            <div className={styles.inviteInputRow}>
              <div className={styles.inviteInputContainer}>
                <span className={styles.inviteIcon}>🔑</span>
                <input
                  type="text"
                  placeholder="Enter authorized classroom invitation code (e.g. ELARIS-AIML-2026)"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  className={styles.inviteInput}
                  disabled={submittingCode}
                />
              </div>
              <button
                type="submit"
                className={styles.joinButton}
                disabled={submittingCode || !inviteCode.trim()}
              >
                <span>{submittingCode ? 'Validating...' : 'Join Classroom →'}</span>
              </button>
            </div>

            {/* Validation Message Banners */}
            {validationMsg && (
              <div
                className={
                  msgType === 'success'
                    ? styles.alertSuccess
                    : msgType === 'warning'
                    ? styles.alertWarning
                    : msgType === 'info'
                    ? styles.alertInfo
                    : styles.alertError
                }
              >
                <span>
                  {msgType === 'success' && '✓'}
                  {msgType === 'warning' && '⚠️'}
                  {msgType === 'info' && 'ℹ️'}
                  {msgType === 'error' && '✕'}
                </span>
                <span>{validationMsg}</span>
              </div>
            )}

            {/* Quick Demo Code Helpers for Evaluation */}
            <div className={styles.testCodesRow}>
              <span>Try invitation codes:</span>
              <button
                type="button"
                className={styles.testCodeChip}
                onClick={() => handleQuickCode('ELARIS-AIML-2026')}
                title="Active ML Lab (Dr. C. Vijay)"
              >
                ELARIS-AIML-2026 (Join ML Lab)
              </button>
              <button
                type="button"
                className={styles.testCodeChip}
                onClick={() => handleQuickCode('ELARIS-AIML-SEC-B')}
                title="Active ML Lab Section B (Same Name, Distinct ID)"
              >
                ELARIS-AIML-SEC-B (Section B)
              </button>
              <button
                type="button"
                className={styles.testCodeChip}
                onClick={() => handleQuickCode('EXPIRED-OS-2025')}
                title="Expired Code Validation"
              >
                EXPIRED-OS-2025 (Expired Demo)
              </button>
              <button
                type="button"
                className={styles.testCodeChip}
                onClick={() => handleQuickCode('FULL-CLOUD-2026')}
                title="Full Classroom Validation"
              >
                FULL-CLOUD-2026 (Full Capacity Demo)
              </button>
              <button
                type="button"
                className={styles.testCodeChip}
                onClick={() => handleQuickCode('INACTIVE-ARCH-2026')}
                title="Inactive Classroom Validation"
              >
                INACTIVE-ARCH-2026 (Inactive Demo)
              </button>
            </div>
          </form>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            SCROLLABLE CONTENT BODY (MANDATORY VERTICAL SCROLLING)
            ───────────────────────────────────────────────────────────── */}
        <div className={styles.contentBody}>
          <div className={styles.sectionHeaderRow}>
            <h4 className={styles.sectionTitle}>
              <span>Your Enrolled Private Classrooms</span>
              <span className={styles.classroomCountPill}>{deduplicatedClassrooms.length}</span>
            </h4>
          </div>

          {loading ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIcon}>⏳</div>
              <div className={styles.emptyStateTitle}>Loading Enrolled Classrooms...</div>
              <p className={styles.emptyStateSub}>Fetching your authenticated institutional private classroom cohorts</p>
            </div>
          ) : deduplicatedClassrooms.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIcon}>🚪</div>
              <div className={styles.emptyStateTitle}>No Private Classrooms Joined Yet</div>
              <p className={styles.emptyStateSub}>
                Enter an authorized invitation code provided by your instructor or institution above to join a private laboratory cohort.
              </p>
            </div>
          ) : (
            <div className={styles.classroomGrid}>
              {deduplicatedClassrooms.map((cls) => {
                const materialsCount = (cls.learningMaterials || []).length;
                const assignmentsCount = (cls.assignments || []).length;
                const announcementsCount = (cls.announcements || []).length;
                const hasValidMeet = !!cls.meetUrl && (cls.meetUrl.startsWith('http://') || cls.meetUrl.startsWith('https://'));

                return (
                  <div key={cls.classId} className={styles.card}>
                    <div>
                      {/* Top Row: Subject & Enrollment Badge */}
                      <div className={styles.cardTopRow}>
                        <span className={styles.subjectPill}>{cls.subject}</span>
                        <span className={styles.enrolledBadge}>✓ Enrolled</span>
                      </div>

                      {/* Classroom Title */}
                      <h4 className={styles.cardTitle}>{cls.className}</h4>

                      {/* Teacher Row */}
                      <p className={styles.teacherRow}>
                        <span>👨‍🏫 Instructor:</span>
                        <span className={styles.teacherName}>{cls.teacherName}</span>
                      </p>

                      {/* Department & Academic Year */}
                      <p className={styles.departmentText}>
                        🏛️ {cls.department} {cls.academicYear ? `• ${cls.academicYear}` : ''}
                      </p>

                      {/* Classroom Description */}
                      <p className={styles.cardDescription}>{cls.description}</p>
                    </div>

                    <div>
                      {/* Schedule & Capacity Meta Box */}
                      <div className={styles.cardMetaBox}>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>📅 Schedule:</span>
                          <span className={styles.metaValue}>{cls.schedule || 'Weekly Lab Sessions'}</span>
                        </div>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>👥 Seats:</span>
                          <span className={styles.metaValue}>
                            {cls.enrolledCount ?? (cls.members || []).length} / {cls.capacity || 40} Enrolled
                          </span>
                        </div>
                        <div className={styles.metaItem}>
                          <span className={styles.metaLabel}>🔑 Invitation Code:</span>
                          <span className={styles.metaValue} style={{ fontFamily: 'monospace', color: '#7C18D4' }}>
                            {cls.code}
                          </span>
                        </div>
                      </div>

                      {/* Quick Chips: Materials, Assignments, Announcements */}
                      <div className={styles.quickChipsRow}>
                        <button
                          type="button"
                          className={styles.quickChip}
                          onClick={() => {
                            setSelectedClass(cls);
                            setDrawerType('materials');
                          }}
                        >
                          📄 {materialsCount} Materials
                        </button>
                        <button
                          type="button"
                          className={styles.quickChip}
                          onClick={() => {
                            setSelectedClass(cls);
                            setDrawerType('assignments');
                          }}
                        >
                          📝 {assignmentsCount} Assignments
                        </button>
                        <button
                          type="button"
                          className={styles.quickChip}
                          onClick={() => {
                            setSelectedClass(cls);
                            setDrawerType('details');
                          }}
                        >
                          📢 {announcementsCount} Notices
                        </button>
                      </div>

                      {/* Action Buttons */}
                      <div className={styles.cardActions}>
                        <div className={styles.cardButtonsRow}>
                          <button
                            type="button"
                            className={styles.btnPrimary}
                            onClick={() => {
                              setSelectedClass(cls);
                              setDrawerType('details');
                            }}
                          >
                            <span>📖 Open Classroom</span>
                          </button>
                          <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={() => {
                              setSelectedClass(cls);
                              setDrawerType('materials');
                            }}
                          >
                            <span>📁 View Materials</span>
                          </button>
                        </div>

                        {/* Join Google Meet Button: ONLY rendered when valid meet link exists */}
                        {hasValidMeet && (
                          <a
                            href={cls.meetUrl!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.btnMeet}
                          >
                            <span>📹 Join Google Meet Session</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ─────────────────────────────────────────────────────────────
            INTERACTIVE SLIDE-OVER DRAWER (FOR MATERIALS / ASSIGNMENTS / DETAILS)
            ───────────────────────────────────────────────────────────── */}
        {drawerType && selectedClass && (
          <div className={styles.drawerOverlay} onClick={() => setDrawerType(null)}>
            <div className={styles.drawerBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.drawerHeader}>
                <div>
                  <h4 className={styles.drawerTitle}>
                    {drawerType === 'materials' && '📁 Learning Materials'}
                    {drawerType === 'assignments' && '📝 Assignments & Assessments'}
                    {drawerType === 'details' && '📖 Classroom Overview & Notices'}
                  </h4>
                  <p className={styles.drawerSub}>
                    {selectedClass.className} • {selectedClass.teacherName}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.drawerCloseBtn}
                  onClick={() => setDrawerType(null)}
                >
                  &times;
                </button>
              </div>

              <div className={styles.drawerBody}>
                {/* 1. LEARNING MATERIALS VIEW */}
                {drawerType === 'materials' && (
                  <>
                    {(selectedClass.learningMaterials || []).length === 0 ? (
                      <p style={{ color: '#6B7280', fontSize: '0.85rem' }}>No materials uploaded yet.</p>
                    ) : (
                      selectedClass.learningMaterials!.map((mat) => (
                        <div key={mat.id} className={styles.drawerItemCard}>
                          <div className={styles.drawerItemHeader}>
                            <h5 className={styles.drawerItemTitle}>{mat.title}</h5>
                            <span className={styles.subjectPill}>{mat.type}</span>
                          </div>
                          <p className={styles.drawerItemDesc}>
                            Uploaded: {new Date(mat.uploadedAt || Date.now()).toLocaleDateString()}
                          </p>
                          {mat.url && (
                            <a
                              href={mat.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                color: '#7C18D4',
                                fontWeight: 700,
                                fontSize: '0.82rem',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <span>📥 Download / View Resource →</span>
                            </a>
                          )}
                        </div>
                      ))
                    )}
                  </>
                )}

                {/* 2. ASSIGNMENTS VIEW */}
                {drawerType === 'assignments' && (
                  <>
                    {(selectedClass.assignments || []).length === 0 ? (
                      <p style={{ color: '#6B7280', fontSize: '0.85rem' }}>No assignments posted yet.</p>
                    ) : (
                      selectedClass.assignments!.map((asg) => (
                        <div key={asg.id} className={styles.drawerItemCard}>
                          <div className={styles.drawerItemHeader}>
                            <h5 className={styles.drawerItemTitle}>{asg.title}</h5>
                            <span className={styles.enrolledBadge}>{asg.totalMarks} Marks</span>
                          </div>
                          <p className={styles.drawerItemDesc}>{asg.description}</p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#7C18D4', fontWeight: 600 }}>
                            <span>⏰ Due: {asg.dueDate}</span>
                            <span>👥 Submissions: {asg.submissionCount ?? 0}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </>
                )}

                {/* 3. CLASSROOM OVERVIEW & ANNOUNCEMENTS VIEW */}
                {drawerType === 'details' && (
                  <>
                    <div className={styles.drawerItemCard}>
                      <h5 className={styles.drawerItemTitle}>Instructor & Classroom Specifications</h5>
                      <p style={{ fontSize: '0.84rem', color: '#4B5563', margin: '8px 0' }}>
                        <strong>Instructor:</strong> {selectedClass.teacherName}<br />
                        <strong>Department:</strong> {selectedClass.department}<br />
                        <strong>Academic Term:</strong> {selectedClass.academicYear}<br />
                        <strong>Weekly Schedule:</strong> {selectedClass.schedule}<br />
                        <strong>Authorized Invite Code:</strong> <code>{selectedClass.code}</code><br />
                        <strong>Enrolled Scholars:</strong> {selectedClass.enrolledCount ?? (selectedClass.members || []).length} / {selectedClass.capacity || 40}
                      </p>
                    </div>

                    <h5 style={{ margin: '12px 0 6px 0', fontSize: '0.95rem', fontWeight: 800, color: '#1F2937' }}>
                      Recent Classroom Announcements
                    </h5>
                    {(selectedClass.announcements || []).length === 0 ? (
                      <p style={{ color: '#6B7280', fontSize: '0.85rem' }}>No announcements posted.</p>
                    ) : (
                      selectedClass.announcements!.map((anc) => (
                        <div key={anc.id} className={styles.drawerItemCard}>
                          <div className={styles.drawerItemHeader}>
                            <h5 className={styles.drawerItemTitle}>📢 {anc.title}</h5>
                            <span style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600 }}>{anc.date}</span>
                          </div>
                          <p className={styles.drawerItemDesc}>{anc.message}</p>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
