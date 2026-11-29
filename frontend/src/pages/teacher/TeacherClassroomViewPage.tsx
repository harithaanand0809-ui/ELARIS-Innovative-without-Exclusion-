import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { classService } from '../../services/classService';
import { PublicClass } from '../../types';
import styles from './TeacherClassroomViewPage.module.css';

export const TeacherClassroomViewPage: React.FC = () => {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<PublicClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<{ text: string; isSuccess: boolean } | null>(null);

  const showToast = (text: string, isSuccess = true) => {
    setToastMsg({ text, isSuccess });
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadClasses = async () => {
    setLoading(true);
    try {
      const data = await classService.getTeacherClasses();
      setClasses(Array.isArray(data) ? data : []);
    } catch (err: any) {
      showToast('Could not fetch classroom records.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleToggleStatus = async (cls: PublicClass) => {
    const nextStatus = cls.status === 'published' ? 'unpublished' : 'published';
    try {
      const res = await classService.toggleClassStatus(cls.id, nextStatus as any);
      if (res.success) {
        setClasses((prev) =>
          prev.map((c) => (c.id === cls.id ? { ...c, status: res.status as any } : c))
        );
        showToast(
          res.status === 'published'
            ? `Class published! It is now live in the Student Portal.`
            : `Class unpublished. It is now hidden from the Student Portal.`,
          true
        );
      }
    } catch (err: any) {
      showToast('Failed to update class status.', false);
    }
  };

  const handleDelete = async (classId: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) {
      return;
    }

    try {
      const res = await classService.deleteClass(classId);
      if (res.success) {
        setClasses((prev) => prev.filter((c) => c.id !== classId));
        showToast(`Class "${title}" deleted successfully.`, true);
      }
    } catch (err: any) {
      showToast('Error deleting classroom.', false);
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* BANNER */}
      <div className={styles.banner}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate('/teacher/dashboard')}
          title="Return to Dashboard"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <div className={styles.bannerContent}>
          <div className={styles.bannerIcon}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
            </svg>
          </div>
          <h2 className={styles.bannerTitle}>Teacher Portal: Public Classroom</h2>
          <span className={styles.bannerDivider}>|</span>
          <span className={styles.bannerSubtitle}>Manage and assign public classes for students</span>
        </div>
      </div>

      {/* TABS & SHORTCUTS */}
      <div className={styles.navTabsRow} style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className={`${styles.tabPill} ${styles.tabPillActive}`}>
            👥 My Assigned Classes ({classes.length})
          </button>
        </div>
        <button
          type="button"
          className={styles.tabPill}
          style={{ background: 'linear-gradient(135deg, #7C18D4 0%, #5B16A8 100%)', color: '#FFFFFF', border: 'none' }}
          onClick={() => navigate('/teacher/create-class')}
        >
          ➕ Create New Public Class
        </button>
      </div>

      {/* CLASSES LIST */}
      <div className={styles.classesListContainer}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
            Loading your classroom records...
          </div>
        ) : classes.length === 0 ? (
          <div className={styles.detailsCard} style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🏫</div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B', margin: '0 0 8px 0' }}>
              No Public Classes Created Yet
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#64748B', maxWidth: '440px', margin: '0 auto 20px auto' }}>
              You haven't published or assigned any public classes yet. Use the class creation form to set up curriculum, schedule, and assign classes to students.
            </p>
            <button
              type="button"
              className={styles.openMeetButton}
              onClick={() => navigate('/teacher/create-class')}
            >
              ➕ Create Your First Public Class
            </button>
          </div>
        ) : (
          classes.map((cls) => {
            const isPub = cls.status === 'published';
            const enrolled = cls.enrolled || 0;
            const capacity = cls.capacity || 100;

            return (
              <div key={cls.id} className={styles.classCardItem}>
                <div className={styles.cardHeaderRow}>
                  <div>
                    <h3 className={styles.classTitle}>{cls.className || cls.subject}</h3>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#7C18D4' }}>
                      📖 Subject: {cls.subject} &bull; {cls.department} ({cls.grade || 'All Years'})
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className={isPub ? styles.activeBadge : styles.badgeDraft}>
                      {isPub && <span className={styles.greenDot} />}
                      {isPub ? 'PUBLISHED (Live in Student Portal)' : 'DRAFT (Hidden from Students)'}
                    </span>
                  </div>
                </div>

                {cls.description && (
                  <p style={{ fontSize: '0.84rem', color: '#475569', margin: '2px 0 6px 0', lineHeight: 1.5 }}>
                    {cls.description}
                  </p>
                )}

                <div className={styles.infoGrid} style={{ background: '#FFFFFF', padding: '12px', borderRadius: '10px', border: '1px solid #EDE9FE' }}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>📅 Schedule:</span>
                    <span className={styles.infoValue}>{cls.day} &bull; {cls.startTime} &ndash; {cls.endTime}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>👥 Enrolled Students:</span>
                    <span className={styles.infoValue}>
                      {enrolled} of {capacity} Maximum Seats ({Math.round((enrolled / capacity) * 100)}% Filled)
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>🎯 Target Audience:</span>
                    <span className={styles.infoValue}>{cls.targetAudience || 'All Eligible Students'}</span>
                  </div>
                  {cls.learningMaterials && cls.learningMaterials.length > 0 && (
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>📚 Materials:</span>
                      <span className={styles.infoValue}>
                        {cls.learningMaterials.map((m) => (typeof m === 'string' ? m : m.title)).join(', ')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Management Toolbar */}
                <div className={styles.actionsToolbar}>
                  <button
                    type="button"
                    className={isPub ? styles.btnUnpublish : styles.btnPublish}
                    onClick={() => handleToggleStatus(cls)}
                    title={isPub ? 'Remove from student portal' : 'Publish to student portal'}
                  >
                    {isPub ? '⏸ Unpublish from Student Portal' : '✓ Publish to Student Portal'}
                  </button>

                  <button
                    type="button"
                    className={styles.btnDelete}
                    onClick={() => handleDelete(cls.id, cls.className || cls.subject)}
                    title="Delete classroom permanently"
                  >
                    🗑 Delete Class
                  </button>

                  {cls.mode === 'online' && cls.meetUrl && (
                    <a
                      href={cls.meetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnMeetSmall}
                    >
                      <span>📹 Open Google Meet</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* TOAST ALERT */}
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: toastMsg.isSuccess ? '#065F46' : '#991B1B',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '0.88rem',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            zIndex: 99999,
          }}
        >
          {toastMsg.text}
        </div>
      )}
    </div>
  );
};
