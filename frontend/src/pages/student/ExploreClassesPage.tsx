import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { classService } from '../../services/classService';
import { useAuth } from '../../context/AuthContext';
import { PublicClass } from '../../types';
import styles from './ExploreClassesPage.module.css';

export const ExploreClassesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [classes, setClasses] = useState<PublicClass[]>([]);
  const [enrolledClassIds, setEnrolledClassIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedMode, setSelectedMode] = useState('all');
  const [toastMsg, setToastMsg] = useState<{ text: string; isSuccess: boolean } | null>(null);

  // Modal for Google Meet Pending Setup
  const [meetModalClass, setMeetModalClass] = useState<string | null>(null);

  const showToast = (text: string, isSuccess = true) => {
    setToastMsg({ text, isSuccess });
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [fetchedClasses, enrollments] = await Promise.all([
        classService.getPublicClasses(),
        classService.getStudentEnrollments().catch(() => []),
      ]);

      const raw = Array.isArray(fetchedClasses) ? fetchedClasses : [];

      // Robust deduplication by unique classroom ID (Requirement 3: unique classroom display)
      const uniqueClassMap = new Map<string, PublicClass>();
      for (const c of raw) {
        if (!c) continue;
        const cid = String(c.id || (c as any)._id);
        if (cid && !uniqueClassMap.has(cid)) {
          // Deduplicate learning materials within the classroom
          let cleanMaterials = c.learningMaterials;
          if (Array.isArray(cleanMaterials)) {
            const matSet = new Set<string>();
            cleanMaterials = cleanMaterials.filter((m: any) => {
              const title = typeof m === 'string' ? m.trim() : (m?.title || '').trim();
              if (!title || matSet.has(title.toLowerCase())) return false;
              matSet.add(title.toLowerCase());
              return true;
            });
          }
          uniqueClassMap.set(cid, { ...c, id: cid, learningMaterials: cleanMaterials });
        }
      }

      setClasses(Array.from(uniqueClassMap.values()));
      const safeEnrollments = Array.isArray(enrollments) ? enrollments : [];
      setEnrolledClassIds(new Set(safeEnrollments.map((e) => e?.classId).filter(Boolean)));
    } catch (err: any) {
      if (!silent) showToast('Could not load classes from backend.', false);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    loadData();

    // Re-fetch automatically when window/tab is focused or returns
    const onFocus = () => {
      if (isMounted) loadData(true);
    };
    window.addEventListener('focus', onFocus);

    // Periodic polling every 10s for real-time updates when teacher publishes
    const interval = setInterval(() => {
      if (isMounted) loadData(true);
    }, 10000);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, []);

  const safeClasses = Array.isArray(classes) ? classes : [];
  const subjects = Array.from(
    new Set(
      safeClasses
        .map((c) => (c?.subject ? c.subject.trim() : ''))
        .filter(Boolean)
    )
  );

  const filteredClasses = safeClasses.filter((c) => {
    if (!c) return false;
    const q = searchQuery.toLowerCase().trim();
    const matchQ =
      !q ||
      (c.subject && c.subject.toLowerCase().includes(q)) ||
      (c.teacher && c.teacher.toLowerCase().includes(q)) ||
      (c.department && c.department.toLowerCase().includes(q)) ||
      (c.day && c.day.toLowerCase().includes(q));

    const matchSub = selectedSubject === 'all' || c.subject === selectedSubject;
    const matchMode = selectedMode === 'all' || c.mode === selectedMode;

    return matchQ && matchSub && matchMode;
  });

  const handleEnroll = async (classId: string, subjectName: string) => {
    if (enrolledClassIds.has(classId)) {
      showToast('You are already registered for this class.', false);
      return;
    }

    try {
      const res = await classService.enrollInClass({
        classId,
        studentId: user?.userId || 'student-001',
        studentName: user?.name || 'Student',
      });

      if (res.success) {
        setEnrolledClassIds((prev) => new Set([...prev, classId]));
        setClasses((prev) =>
          prev.map((c) =>
            c.id === classId || (c as any)._id === classId
              ? { ...c, enrolled: res.enrolledCount }
              : c
          )
        );
        showToast(`Successfully registered for ${subjectName}!`, true);
      }
    } catch (err: any) {
      showToast(err.message || 'Enrollment failed.', false);
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* BANNER */}
      <div className={styles.banner}>
        <div className={styles.bannerLeft}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() => navigate('/student/public-classroom')}
            title="Back to Landing"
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
            <h2 className={styles.bannerTitle}>Explore Classes</h2>
            <span className={styles.bannerDivider}>|</span>
            <span className={styles.bannerSubtitle}>Active classes created by verified teachers</span>
          </div>
        </div>
        <div className={styles.bannerRightBadge}>
          <span className={styles.liveDot} />
          <span>Teacher Portal Backend Synced</span>
        </div>
      </div>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className={styles.filterToolbar}>
        <div className={styles.searchBox}>
          <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by subject, teacher name, department, or day..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <select
          className={styles.selectFilter}
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          className={styles.selectFilter}
          value={selectedMode}
          onChange={(e) => setSelectedMode(e.target.value)}
        >
          <option value="all">All Modes</option>
          <option value="online">Online (Google Meet)</option>
          <option value="offline">Offline (In-person)</option>
        </select>

        <div className={styles.countBadge}>
          {filteredClasses.length} Active {filteredClasses.length === 1 ? 'Class' : 'Classes'}
        </div>
      </div>

      {/* CLASSES GRID OR EMPTY STATE */}
      <div className={styles.scrollGridContainer}>
        {loading ? (
          <div className={styles.loadingState}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>⏳</div>
            Connecting to live classroom database...
          </div>
        ) : safeClasses.length === 0 ? (
          /* PRIMARY EMPTY STATE: When no teacher has published or assigned any class yet */
          <div className={styles.emptyStateContainer}>
            <div className={styles.emptyIconCircle}>
              <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" />
              </svg>
            </div>
            <h3 className={styles.emptyTitle}>No Classes Available Yet</h3>
            <p className={styles.emptyDesc}>
              Teachers haven't published any public classes yet. Please check back later to explore new learning opportunities.
            </p>
            <button
              type="button"
              className={styles.emptyRefreshBtn}
              onClick={() => loadData()}
              title="Refresh and check for newly published classes"
            >
              <span>↻</span> Check for Classes
            </button>
          </div>
        ) : filteredClasses.length === 0 ? (
          /* FILTER EMPTY STATE: When classes exist in DB but search/filter yields 0 */
          <div className={styles.emptyStateContainer}>
            <div className={styles.emptyIconCircle}>
              <span style={{ fontSize: '1.8rem' }}>🔍</span>
            </div>
            <h3 className={styles.emptyTitle}>No Matching Classes Found</h3>
            <p className={styles.emptyDesc}>
              No active classes match your current search criteria. Try clearing or adjusting your filters.
            </p>
            <button
              type="button"
              className={styles.emptyRefreshBtn}
              onClick={() => {
                setSearchQuery('');
                setSelectedSubject('all');
                setSelectedMode('all');
              }}
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className={styles.grid}>
            {filteredClasses.map((c) => {
              const isEnrolled = enrolledClassIds.has(c.id);
              const capacity = c.capacity || 100;
              const enrolled = c.enrolled || 0;
              const available = Math.max(0, capacity - enrolled);
              const pct = Math.min(100, Math.round((enrolled / capacity) * 100));
              const isOnline = c.mode === 'online';
              const hasMeet = Boolean(c.hasValidMeetUrl && c.meetUrl);

              const teacherInitial = (c.teacher || 'T').replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';

              return (
                <article key={c.id} className={styles.classCard}>
                  <div className={styles.cardHeader}>
                    <div className={styles.badgeRow}>
                      <span className={styles.statusBadge}>
                        <span className={styles.statusDot} />
                        Active
                      </span>
                      <span className={styles.modeBadge}>
                        {isOnline ? '📹 Online (Google Meet)' : '🏢 Offline (In-person)'}
                      </span>
                      <span className={styles.assignedBadge}>Teacher Assigned</span>
                    </div>
                  </div>

                  {/* Classroom Name */}
                  <h3 className={styles.subjectTitle}>{c.className || c.subject}</h3>

                  {/* Subject Tag */}
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7C18D4', marginTop: '-4px' }}>
                    📖 {c.subject}
                  </div>

                  {/* Teacher Row */}
                  <div className={styles.teacherRow}>
                    <div className={styles.teacherAvatar}>{teacherInitial}</div>
                    <span>{c.teacher}</span>
                  </div>

                  {/* Class Description */}
                  {c.description && (
                    <p className={styles.classDesc}>{c.description}</p>
                  )}

                  {/* Class Details: Class/Grade, Department, Schedule */}
                  <div className={styles.detailsBox}>
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Class / Grade:</span>
                      <span className={styles.detailValue}>
                        {c.grade || 'All Years'} &bull; {c.department}
                      </span>
                    </div>
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Schedule:</span>
                      <span className={styles.detailValue}>
                        {c.day} &bull; {c.startTime} &ndash; {c.endTime}
                      </span>
                    </div>
                    {c.targetAudience && (
                      <div className={styles.detailRow}>
                        <span className={styles.detailLabel}>Eligible:</span>
                        <span className={styles.detailValue}>{c.targetAudience}</span>
                      </div>
                    )}
                  </div>

                  {/* Available Learning Materials */}
                  <div className={styles.materialsBox}>
                    <div className={styles.materialsTitle}>
                      <span>📚 Learning Materials</span>
                      {c.learningMaterials && c.learningMaterials.length > 0 && (
                        <span style={{ fontSize: '0.7rem', background: '#EDE9FE', color: '#6B21A8', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                          {c.learningMaterials.length} Available
                        </span>
                      )}
                    </div>
                    {c.learningMaterials && c.learningMaterials.length > 0 ? (
                      <div className={styles.materialsList}>
                        {c.learningMaterials.map((m, idx) => {
                          const title = typeof m === 'string' ? m : m.title;
                          const url = typeof m === 'object' && m.url ? m.url : null;
                          return url ? (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.materialTag}
                              style={{ textDecoration: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Click to preview or download"
                            >
                              📥 {title}
                            </a>
                          ) : (
                            <span key={idx} className={styles.materialTag}>
                              📄 {title}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                        Curriculum syllabus, lecture slides & notes
                      </span>
                    )}
                  </div>

                  {/* Capacity Bar */}
                  <div className={styles.capacitySection}>
                    <div className={styles.capacityHeader}>
                      <span>Available Seats: <strong style={{ color: '#15803D' }}>{available}</strong> of {capacity}</span>
                      <span>{pct}% Enrolled</span>
                    </div>
                    <div className={styles.barTrack}>
                      <div className={styles.barFill} style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  {/* Join Classroom Button & Meet Link */}
                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={`${styles.joinBtn} ${isEnrolled ? styles.joinBtnEnrolled : ''}`}
                      disabled={isEnrolled}
                      onClick={() => handleEnroll(c.id, c.className || c.subject)}
                    >
                      {isEnrolled ? 'Registered ✓' : 'Join Classroom'}
                    </button>

                    {isOnline && (
                      hasMeet ? (
                        <a
                          href={c.meetUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.meetBtn}
                          title="Open Google Meet"
                        >
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                            <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
                          </svg>
                          <span>Open Google Meet</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          className={styles.pendingMeetBtn}
                          onClick={() => setMeetModalClass(c.className || c.subject)}
                        >
                          Meet Pending Setup
                        </button>
                      )
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* MEET PENDING SETUP MODAL */}
      {meetModalClass && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>📹 Google Meet Link Status</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setMeetModalClass(null)}
              >
                &times;
              </button>
            </div>
            <div className={styles.modalBody}>
              <p><strong>Class:</strong> {meetModalClass}</p>
              <div className={styles.modalAlert}>
                <strong>Teacher Link Pending:</strong> The teacher has scheduled this public class, but has not yet linked an authorized Google Meet meeting room in the Teacher Portal.
              </div>
              <p className={styles.modalNote}>
                ELARIS adheres to strict authenticity standards and does not create fabricated meeting links. As soon as the teacher connects their Google Meet room, the direct link will activate here automatically.
              </p>
            </div>
            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.modalConfirmBtn}
                onClick={() => setMeetModalClass(null)}
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST ALERT */}
      {toastMsg && (
        <div className={`${styles.toast} ${toastMsg.isSuccess ? styles.toastSuccess : styles.toastWarn}`}>
          {toastMsg.text}
        </div>
      )}
    </div>
  );
};
