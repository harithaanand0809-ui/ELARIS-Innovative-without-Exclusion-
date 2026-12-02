import React, { useEffect, useState } from 'react';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

interface ClassroomItem {
  classroomId: string;
  className: string;
  courseName: string;
  teacherName: string;
  teacherId?: string;
  description: string;
  learningLevel: string;
  teachingLanguage: string;
  schedule?: string;
  scheduledSessions?: string;
  sessionStatus?: 'Upcoming' | 'Live' | 'Rescheduled' | 'Completed' | 'Cancelled';
  status?: string;
  invitationStatus?: string;
  learnerJoinState?: string;
  meetUrl?: string | null;
  hasValidMeetUrl?: boolean;
  canJoin?: boolean;
  googleClassroomLink?: string | null;
  classCode: string;
  learningMaterials?: Array<{ id: string; title: string; type: string; url: string }>;
}

const SESSION_BADGE_MAP: Record<string, string> = {
  Live: styles.badgeGreen,
  Upcoming: styles.badgePurple,
  Rescheduled: styles.badgeOrange,
  Completed: styles.badgePurple,
  Cancelled: styles.badgeOrange,
};

const ClassroomPortalView: React.FC<{ mode: 'PUBLIC' | 'PRIVATE' }> = ({ mode }) => {
  const isPublic = mode === 'PUBLIC';
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<ClassroomItem | null>(null);
  const [teacherModal, setTeacherModal] = useState<ClassroomItem | null>(null);

  const loadClassrooms = async () => {
    setLoading(true);
    setError('');
    try {
      const data = isPublic
        ? await skillDevelopmentService.getPublicClassrooms()
        : await skillDevelopmentService.getPrivateClassrooms();
      setClassrooms(data.classrooms || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load classrooms.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClassrooms();
  }, [mode]);

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`Copied ${label}: ${text}`);
    } catch {
      setFeedback(`${label}: ${text}`);
    }
  };

  const handleJoinMeetClass = async (cls: ClassroomItem) => {
    setError('');
    setFeedback('');
    const targetUrl = cls.meetUrl || cls.googleClassroomLink;
    if (!targetUrl || !cls.hasValidMeetUrl) {
      setError(`No valid teacher-provided Google Meet link is configured for "${cls.className}". Please contact your teacher.`);
      return;
    }
    if (cls.sessionStatus === 'Cancelled' || cls.sessionStatus === 'Completed') {
      setError(`Session "${cls.className}" is currently marked as ${cls.sessionStatus}. Joining is disabled.`);
      return;
    }

    // Open actual teacher-provided Google Meet URL; never claim learner joined just from opening URL
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    try {
      await skillDevelopmentService.updateGoogleClassroomState({
        classroomId: cls.classroomId,
        classroomType: mode,
        nextState: 'Invitation Opened',
      });
      setFeedback(
        `Opened teacher-provided Google Meet link for "${cls.className}". Membership updates only when confirmed.`
      );
      loadClassrooms();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Meet link opened, but classroom status could not be updated.');
    }
  };

  const handleConfirmMembership = async (
    cls: ClassroomItem,
    nextState: 'Awaiting Confirmation' | 'Joined'
  ) => {
    setError('');
    try {
      await skillDevelopmentService.updateGoogleClassroomState({
        classroomId: cls.classroomId,
        classroomType: mode,
        nextState,
      });
      setFeedback(`Classroom attendance confirmation updated to "${nextState}".`);
      loadClassrooms();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update confirmation state.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>
              {isPublic ? '🏛️ Public Skill Classroom' : '🔒 Private Skill Classroom'}
            </h2>
            <p className={styles.sectionSub}>
              {isPublic
                ? 'Join authorised teacher-published public skill cohorts using their verified Google Meet session links and schedules.'
                : 'Access private sessions assigned exclusively to your learner account with verified teacher Google Meet links.'}
            </p>
          </div>
          <button type="button" className={styles.secondaryBtn} onClick={loadClassrooms}>
            ↻ Refresh Schedule
          </button>
        </div>

        <div className={styles.badgePurple}>
          Authorised schedules reuse teacher-created sessions and real Google Meet links. Opening a link does not fabricate attendance.
        </div>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}
      {error && <div className={styles.alertError}>{error}</div>}

      {loading ? (
        <div className={styles.card}>Loading {isPublic ? 'public' : 'private'} classrooms...</div>
      ) : classrooms.length === 0 ? (
        <div className={styles.card}>
          <strong style={{ color: '#35106F' }}>
            {isPublic ? 'No published public classrooms available yet.' : 'No private classrooms assigned to your learner account yet.'}
          </strong>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#64748B' }}>
            {isPublic
              ? 'Visit Skill Courses -> Technical Skills -> Public Tutor to request a teacher-led public cohort, or check back after teachers schedule sessions.'
              : 'Request a Private Tutor in Technical Skills and complete verification to receive your dedicated Private Classroom session.'}
          </p>
        </div>
      ) : (
        <div className={styles.grid2}>
          {classrooms.map((cls) => {
            const joinState = (isPublic ? cls.learnerJoinState : cls.invitationStatus) || 'Available';
            const sessStatus = cls.sessionStatus || 'Upcoming';
            const meetUrl = cls.meetUrl || cls.googleClassroomLink || '';
            const hasMeet = Boolean(cls.hasValidMeetUrl && meetUrl);
            const scheduleText = isPublic ? cls.schedule : cls.scheduledSessions;
            return (
              <article key={cls.classroomId} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#35106F' }}>{cls.className}</h3>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#EA580C', marginTop: '2px' }}>
                      Course: {cls.courseName}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span className={SESSION_BADGE_MAP[sessStatus] || styles.badgePurple}>{sessStatus}</span>
                    {joinState !== 'Available' && (
                      <span className={joinState === 'Joined' ? styles.badgeGreen : styles.badgePurple}>{joinState}</span>
                    )}
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.45 }}>{cls.description}</p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.78rem', color: '#334155', background: '#FAF8FF', padding: '10px', borderRadius: '10px' }}>
                  <div><strong>Teacher:</strong> {cls.teacherName}</div>
                  <div><strong>Level:</strong> {cls.learningLevel}</div>
                  <div><strong>Schedule:</strong> {scheduleText}</div>
                  <div><strong>Class Code:</strong> {cls.classCode}</div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <strong>Google Meet Link:</strong>{' '}
                    {hasMeet ? (
                      <a href={meetUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#5B16A8', fontWeight: 700, wordBreak: 'break-all' }}>
                        {meetUrl}
                      </a>
                    ) : (
                      <span style={{ color: '#B45309', fontWeight: 700 }}>
                        Not provided by teacher yet
                      </span>
                    )}
                  </div>
                </div>

                {!hasMeet && (
                  <div style={{ fontSize: '0.76rem', color: '#B45309', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '8px', padding: '6px 10px' }}>
                    ⚠ Valid teacher-provided Google Meet link is missing for this session.
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                  {cls.canJoin && hasMeet ? (
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => handleJoinMeetClass(cls)}
                    >
                      Join Class (Google Meet) ↗
                    </button>
                  ) : (
                    <button type="button" className={styles.secondaryBtn} disabled title="Requires active schedule and valid Google Meet link">
                      {sessStatus === 'Cancelled' ? 'Session Cancelled' : sessStatus === 'Completed' ? 'Session Completed' : 'Meet Link Unavailable'}
                    </button>
                  )}

                  <button type="button" className={styles.secondaryBtn} onClick={() => handleCopyText(cls.classCode, 'class code')}>
                    Copy Code
                  </button>
                  <button type="button" className={styles.secondaryBtn} onClick={() => setSelectedDetail(cls)}>
                    Class Details
                  </button>
                  <button type="button" className={styles.secondaryBtn} onClick={() => setTeacherModal(cls)}>
                    Teacher Details
                  </button>

                  {joinState === 'Invitation Opened' && (
                    <button
                      type="button"
                      className={styles.orangeBtn}
                      onClick={() => handleConfirmMembership(cls, 'Joined')}
                    >
                      Confirm Class Attendance
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedDetail && (
        <div className={styles.modalBackdrop} onClick={() => setSelectedDetail(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>{selectedDetail.className}</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setSelectedDetail(null)}>Close</button>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#334155' }}>{selectedDetail.description}</p>
            <div style={{ display: 'grid', gap: '6px', fontSize: '0.84rem' }}>
              <div><strong>Course:</strong> {selectedDetail.courseName}</div>
              <div><strong>Teacher:</strong> {selectedDetail.teacherName}</div>
              <div><strong>Session Status:</strong> {selectedDetail.sessionStatus || 'Upcoming'}</div>
              <div><strong>Schedule:</strong> {isPublic ? selectedDetail.schedule : selectedDetail.scheduledSessions}</div>
              <div><strong>Class Code:</strong> {selectedDetail.classCode}</div>
              <div>
                <strong>Google Meet Joining Link:</strong>{' '}
                {selectedDetail.hasValidMeetUrl && selectedDetail.meetUrl ? (
                  <a href={selectedDetail.meetUrl} target="_blank" rel="noopener noreferrer">
                    {selectedDetail.meetUrl}
                  </a>
                ) : (
                  <span style={{ color: '#B45309' }}>No valid Google Meet link has been added by the teacher.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {teacherModal && (
        <div className={styles.modalBackdrop} onClick={() => setTeacherModal(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Teacher Details</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setTeacherModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: '0.92rem', fontWeight: 800, color: '#35106F', margin: '0 0 6px' }}>{teacherModal.teacherName}</p>
            <p style={{ fontSize: '0.84rem', color: '#475569', margin: 0 }}>
              Authorised ELARIS Educator leading &ldquo;{teacherModal.className}&rdquo; ({teacherModal.courseName} &bull; {teacherModal.teachingLanguage}).
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export const SkillPublicClassroomPage: React.FC = () => <ClassroomPortalView mode="PUBLIC" />;
export const SkillPrivateClassroomPage: React.FC = () => <ClassroomPortalView mode="PRIVATE" />;
