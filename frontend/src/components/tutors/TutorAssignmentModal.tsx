import React, { useState, useEffect, useMemo } from 'react';
import styles from './TutorAssignmentModal.module.css';
import {
  tutorService,
  TutorProfile,
  TutorMentorshipRequest,
  PrivateSlot,
} from '../../services/tutorService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const TutorAssignmentModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'public' | 'private' | 'myRequests'>('public');
  const [tutors, setTutors] = useState<TutorProfile[]>([]);
  const [myRequests, setMyRequests] = useState<TutorMentorshipRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('ALL');

  // Request Form Drawer State
  const [selectedTutor, setSelectedTutor] = useState<TutorProfile | null>(null);
  const [mentorshipType, setMentorshipType] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [formSubject, setFormSubject] = useState<string>('');
  const [formReason, setFormReason] = useState<string>('Concept Clarification');
  const [formSchedule, setFormSchedule] = useState<string>('Evenings (6:00 PM – 8:00 PM)');
  const [formLanguage, setFormLanguage] = useState<string>('');
  const [formMode, setFormMode] = useState<'online' | 'offline' | 'both'>('online');
  const [formMessage, setFormMessage] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [tutorsRes, requestsRes] = await Promise.all([
        tutorService.getTutors({ type: 'all' }),
        tutorService.getMyRequests(),
      ]);
      setTutors(tutorsRes.tutors || []);
      setMyRequests(requestsRes.requests || []);
    } catch (err: any) {
      console.error('Failed to load tutors data:', err);
      setError(err?.response?.data?.error || 'Failed to load tutors and mentorship data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  // Extract all distinct subjects across tutors for filter dropdown
  const allSubjects = useMemo(() => {
    const subs = new Set<string>();
    tutors.forEach((t) => {
      if (t.subject) subs.add(t.subject);
      t.subjects?.forEach((s) => subs.add(s));
    });
    return Array.from(subs);
  }, [tutors]);

  // Filtered Public Tutors
  const publicTutors = useMemo(() => {
    return tutors.filter((t) => {
      if (!t.offersPublicMentorship) return false;
      if (selectedSubjectFilter !== 'ALL') {
        const matchesSubject =
          t.subject.toLowerCase() === selectedSubjectFilter.toLowerCase() ||
          t.subjects?.some((s) => s.toLowerCase() === selectedSubjectFilter.toLowerCase());
        if (!matchesSubject) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = t.name.toLowerCase().includes(q);
        const matchesSub = t.subject.toLowerCase().includes(q);
        const matchesInst = t.institution?.toLowerCase().includes(q);
        const matchesLang = t.languages.some((l) => l.toLowerCase().includes(q));
        if (!matchesName && !matchesSub && !matchesInst && !matchesLang) return false;
      }
      return true;
    });
  }, [tutors, selectedSubjectFilter, searchQuery]);

  // Filtered Private Tutors
  const privateTutors = useMemo(() => {
    return tutors.filter((t) => {
      if (!t.offersPrivateMentorship) return false;
      if (selectedSubjectFilter !== 'ALL') {
        const matchesSubject =
          t.subject.toLowerCase() === selectedSubjectFilter.toLowerCase() ||
          t.subjects?.some((s) => s.toLowerCase() === selectedSubjectFilter.toLowerCase());
        if (!matchesSubject) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = t.name.toLowerCase().includes(q);
        const matchesSub = t.subject.toLowerCase().includes(q);
        const matchesInst = t.institution?.toLowerCase().includes(q);
        const matchesLang = t.languages.some((l) => l.toLowerCase().includes(q));
        if (!matchesName && !matchesSub && !matchesInst && !matchesLang) return false;
      }
      return true;
    });
  }, [tutors, selectedSubjectFilter, searchQuery]);

  // Open Request Drawer
  const handleOpenRequest = (tutor: TutorProfile, type: 'PUBLIC' | 'PRIVATE') => {
    setSelectedTutor(tutor);
    setMentorshipType(type);
    setFormSubject(tutor.subject || (tutor.subjects && tutor.subjects[0]) || '');
    setFormLanguage(tutor.languages[0] || 'English');
    setFormReason('Concept Clarification');
    setFormMessage('');
    setFormError(null);
    setFormSuccess(null);

    if (type === 'PRIVATE') {
      const firstAvailableSlot = tutor.privateSlots?.find((s) => !s.isBooked);
      setSelectedSlotId(firstAvailableSlot ? firstAvailableSlot.slotId : '');
      setFormSchedule(
        firstAvailableSlot
          ? `${firstAvailableSlot.day}: ${firstAvailableSlot.startTime} – ${firstAvailableSlot.endTime}`
          : ''
      );
    } else {
      setSelectedSlotId('');
      setFormSchedule(
        tutor.publicDays && tutor.publicTiming
          ? `${tutor.publicDays} (${tutor.publicTiming})`
          : 'Evenings (6:00 PM – 8:00 PM)'
      );
    }
  };

  // Close Request Drawer
  const handleCloseRequest = () => {
    setSelectedTutor(null);
    setFormError(null);
    setFormSuccess(null);
  };

  // Submit Mentorship Request
  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTutor) return;
    if (!formMessage.trim()) {
      setFormError('Please describe the concept or topic you need assistance with.');
      return;
    }
    if (mentorshipType === 'PRIVATE' && !selectedSlotId) {
      setFormError('Please select an available 1-to-1 time slot for private mentorship.');
      return;
    }

    try {
      setActionLoading(true);
      setFormError(null);

      await tutorService.createRequest({
        tutorId: selectedTutor.id,
        tutorName: selectedTutor.name,
        mentorshipType,
        subject: formSubject,
        reason: formReason,
        preferredSchedule: formSchedule,
        preferredLanguage: formLanguage,
        modePreference: formMode,
        message: formMessage.trim(),
        selectedSlotId: mentorshipType === 'PRIVATE' ? selectedSlotId : undefined,
      });

      setFormSuccess('Mentorship request successfully submitted! Tutor desk has been notified.');
      await loadData();
      setTimeout(() => {
        handleCloseRequest();
        setActiveTab('myRequests');
      }, 1200);
    } catch (err: any) {
      console.error('Request failed:', err);
      setFormError(err?.response?.data?.error || 'Failed to submit mentorship request.');
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel Request
  const handleCancelRequest = async (requestId: string, tutorName: string) => {
    if (!window.confirm(`Are you sure you want to cancel your mentorship request with ${tutorName}? This will immediately release the reserved slot/capacity.`)) {
      return;
    }

    try {
      setActionLoading(true);
      await tutorService.cancelRequest(requestId);
      alert('Mentorship request cancelled. The allocated capacity or time slot has been released.');
      await loadData();
    } catch (err: any) {
      console.error('Cancellation failed:', err);
      alert(err?.response?.data?.error || 'Failed to cancel mentorship request.');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleBox}>
            <div className={styles.headerIcon}>🎓</div>
            <div>
              <h2 className={styles.title}>Tutor Assignment & Mentorship</h2>
              <p className={styles.subtitle}>
                Connect with verified peer tutors and institutional academic mentors
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close Modal">
            &times;
          </button>
        </div>

        {/* TABS BAR */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'public' ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setActiveTab('public');
              handleCloseRequest();
            }}
          >
            👥 Public Tutors <span className={styles.tabCount}>{publicTutors.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'private' ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setActiveTab('private');
              handleCloseRequest();
            }}
          >
            🔒 Private Tutors <span className={styles.tabCount}>{privateTutors.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'myRequests' ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setActiveTab('myRequests');
              handleCloseRequest();
            }}
          >
            📋 My Mentorship <span className={styles.tabCount}>{myRequests.length}</span>
          </button>
        </div>

        {/* MODAL BODY */}
        <div className={styles.modalBody}>
          {error && (
            <div style={{ background: '#FEE2E2', color: '#DC2626', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600 }}>
              ⚠️ {error}
            </div>
          )}

          {/* REQUEST APPLICATION FORM DRAWER */}
          {selectedTutor && (
            <div className={styles.requestFormCard}>
              <div className={styles.formHeader}>
                <div>
                  <h3 className={styles.formTitle}>
                    Request {mentorshipType === 'PUBLIC' ? '👥 Public' : '🔒 1-to-1 Private'} Mentorship: {selectedTutor.name}
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#6D28D9', marginTop: '3px', fontWeight: 600 }}>
                    {selectedTutor.qualification} &bull; {selectedTutor.institution || 'Anna University / Partner Institution'}
                  </div>
                </div>
                <button type="button" className={styles.btnCancel} onClick={handleCloseRequest}>
                  Cancel
                </button>
              </div>

              {formSuccess && (
                <div style={{ background: '#DCFCE7', color: '#15803D', padding: '12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, marginBottom: '14px' }}>
                  ✓ {formSuccess}
                </div>
              )}
              {formError && (
                <div style={{ background: '#FEE2E2', color: '#DC2626', padding: '12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, marginBottom: '14px' }}>
                  ⚠️ {formError}
                </div>
              )}

              <form onSubmit={handleSubmitRequest}>
                <div className={styles.formGrid}>
                  {/* Subject Focus */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Subject Focus *</label>
                    <select
                      className={styles.formSelect}
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      required
                    >
                      <option value={selectedTutor.subject}>{selectedTutor.subject}</option>
                      {selectedTutor.subjects
                        ?.filter((s) => s !== selectedTutor.subject)
                        .map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      {selectedTutor.areasOfExpertise?.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>

                  {/* Mentorship Purpose / Reason */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Reason for Mentorship *</label>
                    <select
                      className={styles.formSelect}
                      value={formReason}
                      onChange={(e) => setFormReason(e.target.value)}
                      required
                    >
                      <option value="Concept Clarification">Concept Clarification & Deep Dive</option>
                      <option value="Exam Preparation">Semester Exam / GATE Preparation</option>
                      <option value="Project Guidance">Capstone / Academic Project Guidance</option>
                      <option value="Remedial Assistance">Remedial Subject Assistance</option>
                      <option value="Advanced Research">Advanced Topic / Research Guidance</option>
                    </select>
                  </div>

                  {/* Communication Language */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Preferred Language *</label>
                    <select
                      className={styles.formSelect}
                      value={formLanguage}
                      onChange={(e) => setFormLanguage(e.target.value)}
                      required
                    >
                      {selectedTutor.languages.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>

                  {/* Mode Preference */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Delivery Mode *</label>
                    <select
                      className={styles.formSelect}
                      value={formMode}
                      onChange={(e) => setFormMode(e.target.value as any)}
                      required
                    >
                      <option value="online">Online (ELARIS Live / Google Meet)</option>
                      <option value="offline">In-Person Campus Mentorship</option>
                      <option value="both">Hybrid (Both)</option>
                    </select>
                  </div>

                  {/* Schedule / Slot Selector */}
                  {mentorshipType === 'PUBLIC' ? (
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Public Batch Schedule</label>
                      <input
                        type="text"
                        className={styles.formInput}
                        value={formSchedule}
                        readOnly
                        style={{ background: '#F8FAFC', fontWeight: 600 }}
                      />
                    </div>
                  ) : (
                    <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                      <label className={styles.formLabel}>
                        Select Available 1-to-1 Time Slot (Locks slot exclusively for you) *
                      </label>
                      {(!selectedTutor.privateSlots || selectedTutor.privateSlots.length === 0) ? (
                        <div style={{ fontSize: '0.8rem', color: '#DC2626' }}>No private slots currently listed.</div>
                      ) : (
                        <div className={styles.slotList}>
                          {selectedTutor.privateSlots.map((slot) => {
                            const isSelected = selectedSlotId === slot.slotId;
                            return (
                              <div
                                key={slot.slotId}
                                className={`${styles.slotItem} ${isSelected ? styles.slotItemSelected : ''} ${
                                  slot.isBooked ? styles.slotItemBooked : ''
                                }`}
                                onClick={() => {
                                  if (!slot.isBooked) {
                                    setSelectedSlotId(slot.slotId);
                                    setFormSchedule(`${slot.day}: ${slot.startTime} – ${slot.endTime}`);
                                  }
                                }}
                              >
                                <div>
                                  <strong>{slot.day}</strong> &bull; {slot.startTime} – {slot.endTime}
                                </div>
                                <span style={{ fontSize: '0.7rem' }}>
                                  {slot.isBooked ? '❌ Booked / Unavailable' : isSelected ? '✓ Selected Slot' : 'Available'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Concept / Doubt Message */}
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Specific Concept / Doubt Details *</label>
                    <textarea
                      className={styles.formTextarea}
                      value={formMessage}
                      onChange={(e) => setFormMessage(e.target.value)}
                      placeholder="e.g. Need assistance understanding Dijkstra's and Floyd-Warshall graph pathfinding algorithms, time complexity analysis, and preparation for unit test."
                      required
                    />
                  </div>
                </div>

                <div className={styles.formActions}>
                  <button type="button" className={styles.btnCancel} onClick={handleCloseRequest} disabled={actionLoading}>
                    Cancel
                  </button>
                  <button type="submit" className={styles.btnRequest} style={{ width: 'auto', minWidth: '180px' }} disabled={actionLoading}>
                    {actionLoading ? 'Submitting Request...' : 'Submit Mentorship Request →'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 1: PUBLIC TUTORS */}
          {activeTab === 'public' && !selectedTutor && (
            <>
              {/* Filter Controls */}
              <div className={styles.filterBar}>
                <div className={styles.searchBox}>
                  <span>🔍</span>
                  <input
                    type="text"
                    placeholder="Search by tutor name, institution, or keyword..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94A3B8' }}
                      onClick={() => setSearchQuery('')}
                    >
                      &times;
                    </button>
                  )}
                </div>

                <select
                  className={styles.selectBox}
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                >
                  <option value="ALL">All Subject Focuses</option>
                  {allSubjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                  Loading public peer tutors...
                </div>
              ) : publicTutors.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>👥</div>
                  <h3 className={styles.emptyTitle}>No Public Tutors Found</h3>
                  <p className={styles.emptyText}>
                    No verified tutors match your current filter criteria or all public capacities are full.
                  </p>
                </div>
              ) : (
                <div className={styles.tutorGrid}>
                  {publicTutors.map((t) => {
                    const isFull = t.currentAssignedCount >= t.publicCapacity;
                    const pct = Math.min(100, Math.round((t.currentAssignedCount / (t.publicCapacity || 1)) * 100));

                    return (
                      <div key={t.id} className={styles.tutorCard}>
                        <div className={styles.cardHeader}>
                          <div className={styles.tutorAvatar}>
                            {t.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                          </div>
                          <div className={styles.tutorInfo}>
                            <h4 className={styles.tutorName}>
                              {t.name}
                              {t.isVerified && <span className={styles.badgeVerified}>VERIFIED ✓</span>}
                            </h4>
                            <div className={styles.qualification}>{t.qualification}</div>
                            {t.institution && <div className={styles.institution}>🏫 {t.institution}</div>}
                          </div>
                        </div>

                        {/* Public Badge & Ratings */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`${styles.badgeType} ${styles.badgePublic}`}>👥 Public Cohort</span>
                          {t.rating && t.rating > 0 ? (
                            <div className={styles.ratingBox}>
                              ⭐ {t.rating.toFixed(1)} {t.totalReviews ? `(${t.totalReviews})` : ''}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Verified Peer Mentor</span>
                          )}
                        </div>

                        {/* Capacity Bar */}
                        <div className={styles.capacityBox}>
                          <div className={styles.capacityText}>
                            <span style={{ color: '#475569' }}>Cohort Capacity</span>
                            <span style={{ color: isFull ? '#EF4444' : '#15803D' }}>
                              {t.currentAssignedCount} / {t.publicCapacity} Enrolled {isFull ? '(FULL)' : ''}
                            </span>
                          </div>
                          <div className={styles.barTrack}>
                            <div
                              className={`${styles.barFill} ${isFull ? styles.barFillFull : ''}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Meta details */}
                        <div className={styles.cardMeta}>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Subject Focus:</span>
                            <span className={styles.metaVal}>{t.subject}</span>
                          </div>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Cohort Schedule:</span>
                            <span className={styles.metaVal}>
                              {t.publicDays ? `${t.publicDays} (${t.publicTiming || 'Evenings'})` : 'Flexible / Weekly'}
                            </span>
                          </div>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Languages:</span>
                            <span className={styles.metaVal}>{t.languages.join(', ')}</span>
                          </div>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Mentorship Mode:</span>
                            <span className={styles.metaVal} style={{ textTransform: 'capitalize' }}>{t.mode}</span>
                          </div>
                        </div>

                        {/* Expertise Tags */}
                        {t.areasOfExpertise && t.areasOfExpertise.length > 0 && (
                          <div className={styles.tagList}>
                            {t.areasOfExpertise.slice(0, 3).map((tag) => (
                              <span key={tag} className={styles.tagPill}>#{tag}</span>
                            ))}
                          </div>
                        )}

                        {/* Action Button */}
                        <button
                          type="button"
                          className={styles.btnRequest}
                          disabled={isFull}
                          onClick={() => handleOpenRequest(t, 'PUBLIC')}
                        >
                          {isFull ? 'Cohort Full ✕' : 'Request Public Mentorship →'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 2: PRIVATE TUTORS */}
          {activeTab === 'private' && !selectedTutor && (
            <>
              {/* Filter Controls */}
              <div className={styles.filterBar}>
                <div className={styles.searchBox}>
                  <span>🔍</span>
                  <input
                    type="text"
                    placeholder="Search 1-to-1 private mentors by name, subject, or university..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94A3B8' }}
                      onClick={() => setSearchQuery('')}
                    >
                      &times;
                    </button>
                  )}
                </div>

                <select
                  className={styles.selectBox}
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                >
                  <option value="ALL">All Subject Specializations</option>
                  {allSubjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                  Loading 1-to-1 private tutors...
                </div>
              ) : privateTutors.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🔒</div>
                  <h3 className={styles.emptyTitle}>No Private Tutors Available</h3>
                  <p className={styles.emptyText}>
                    All private 1-to-1 time slots are currently booked. Please check back later or explore public cohorts.
                  </p>
                </div>
              ) : (
                <div className={styles.tutorGrid}>
                  {privateTutors.map((t) => {
                    const unbookedSlots = t.privateSlots?.filter((s) => !s.isBooked) || [];
                    const hasSlots = unbookedSlots.length > 0;

                    return (
                      <div key={t.id} className={styles.tutorCard}>
                        <div className={styles.cardHeader}>
                          <div className={styles.tutorAvatar} style={{ background: 'linear-gradient(135deg, #4C1D95 0%, #7C18D4 100%)' }}>
                            {t.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                          </div>
                          <div className={styles.tutorInfo}>
                            <h4 className={styles.tutorName}>
                              {t.name}
                              {t.isVerified && <span className={styles.badgeVerified}>VERIFIED ✓</span>}
                            </h4>
                            <div className={styles.qualification}>{t.qualification}</div>
                            {t.institution && <div className={styles.institution}>🏫 {t.institution}</div>}
                          </div>
                        </div>

                        {/* Private Badge & Ratings */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`${styles.badgeType} ${styles.badgePrivate}`}>🔒 1-to-1 Dedicated</span>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: hasSlots ? '#15803D' : '#EF4444' }}>
                            {unbookedSlots.length} slot{unbookedSlots.length !== 1 ? 's' : ''} available
                          </span>
                        </div>

                        {/* Meta details */}
                        <div className={styles.cardMeta}>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Specialization:</span>
                            <span className={styles.metaVal}>{t.subject}</span>
                          </div>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Experience:</span>
                            <span className={styles.metaVal}>{t.experience}</span>
                          </div>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Languages:</span>
                            <span className={styles.metaVal}>{t.languages.join(', ')}</span>
                          </div>
                          <div className={styles.metaRow}>
                            <span className={styles.metaLabel}>Mode:</span>
                            <span className={styles.metaVal} style={{ textTransform: 'capitalize' }}>{t.mode}</span>
                          </div>
                        </div>

                        {/* Selectable Slots Preview */}
                        <div>
                          <div className={styles.slotsHeader}>Available Time Slots (Non-Overlapping):</div>
                          <div className={styles.slotList}>
                            {t.privateSlots?.map((slot) => (
                              <div
                                key={slot.slotId}
                                className={`${styles.slotItem} ${slot.isBooked ? styles.slotItemBooked : ''}`}
                                style={{ cursor: slot.isBooked ? 'not-allowed' : 'default' }}
                              >
                                <span>{slot.day}: {slot.startTime} – {slot.endTime}</span>
                                <span style={{ fontSize: '0.68rem', fontWeight: 600, color: slot.isBooked ? '#EF4444' : '#10B981' }}>
                                  {slot.isBooked ? 'Locked' : 'Open'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Action Button */}
                        <button
                          type="button"
                          className={styles.btnRequest}
                          disabled={!hasSlots}
                          onClick={() => handleOpenRequest(t, 'PRIVATE')}
                        >
                          {hasSlots ? 'Request Private Tutor →' : 'All Slots Booked ✕'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 3: MY MENTORSHIP REQUESTS */}
          {activeTab === 'myRequests' && !selectedTutor && (
            <div>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                  Loading your mentorship requests...
                </div>
              ) : myRequests.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📋</div>
                  <h3 className={styles.emptyTitle}>No Mentorship Requests Yet</h3>
                  <p className={styles.emptyText}>
                    You haven't requested any peer tutoring sessions yet. Browse public cohorts or private 1-to-1 tutors to get started!
                  </p>
                  <button
                    type="button"
                    className={styles.btnRequest}
                    style={{ margin: '14px auto 0', width: 'auto', padding: '8px 20px' }}
                    onClick={() => setActiveTab('public')}
                  >
                    Browse Available Tutors →
                  </button>
                </div>
              ) : (
                <div className={styles.requestsList}>
                  {myRequests.map((req) => {
                    // Status style mapping
                    let statusClass = styles.statusPending;
                    if (req.status === 'Accepted') statusClass = styles.statusAccepted;
                    else if (req.status === 'Tutor Assigned') statusClass = styles.statusAssigned;
                    else if (req.status === 'Session Scheduled') statusClass = styles.statusScheduled;
                    else if (req.status === 'Active Mentorship') statusClass = styles.statusActive;
                    else if (req.status === 'Completed') statusClass = styles.statusCompleted;
                    else if (req.status === 'Rejected') statusClass = styles.statusRejected;
                    else if (req.status === 'Cancelled') statusClass = styles.statusCancelled;

                    const canCancel = ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Session Scheduled'].includes(req.status);

                    return (
                      <div key={req.id} className={styles.requestCard}>
                        <div className={styles.requestCardHeader}>
                          <div className={styles.requestTitle}>
                            <span>🎓 {req.tutorName}</span>
                            <span className={`${styles.badgeType} ${req.mentorshipType === 'PUBLIC' ? styles.badgePublic : styles.badgePrivate}`}>
                              {req.mentorshipType === 'PUBLIC' ? '👥 Public Cohort' : '🔒 1-to-1 Private'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={`${styles.statusPill} ${statusClass}`}>
                              ● {req.status}
                            </span>
                          </div>
                        </div>

                        {/* Request Meta Info */}
                        <div className={styles.requestMetaGrid}>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Reference ID</span>
                            <span className={styles.requestMetaValue}><code>{req.id}</code></span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Subject Focus</span>
                            <span className={styles.requestMetaValue}>{req.subject}</span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Purpose</span>
                            <span className={styles.requestMetaValue}>{req.reason || 'Academic Support'}</span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Schedule / Slot</span>
                            <span className={styles.requestMetaValue}>
                              {req.selectedSlotDetails
                                ? `${req.selectedSlotDetails.day}: ${req.selectedSlotDetails.startTime} – ${req.selectedSlotDetails.endTime}`
                                : req.preferredSchedule || 'Flexible'}
                            </span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Request Date</span>
                            <span className={styles.requestMetaValue}>
                              {new Date(req.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Request Message */}
                        {req.message && (
                          <p className={styles.requestMessage}>
                            &ldquo;{req.message}&rdquo;
                          </p>
                        )}

                        {/* Actions: Meeting Link & Cancellation */}
                        <div className={styles.requestCardActions}>
                          {req.meetUrl && !['Rejected', 'Cancelled'].includes(req.status) && (
                            <a
                              href={req.meetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.btnMeet}
                            >
                              📹 Join Live Meeting (Google Meet) &rarr;
                            </a>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              className={styles.btnCancelRequest}
                              disabled={actionLoading}
                              onClick={() => handleCancelRequest(req.id, req.tutorName)}
                            >
                              Cancel Mentorship Request
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
