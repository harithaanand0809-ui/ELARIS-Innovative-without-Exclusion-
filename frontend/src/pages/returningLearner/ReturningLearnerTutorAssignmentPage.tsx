import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { tutorService, TutorProfile, TutorMentorshipRequest, PrivateSlot } from '../../services/tutorService';
import styles from './ReturningLearnerTutorAssignmentPage.module.css';

export const ReturningLearnerTutorAssignmentPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Tab State: 'public' | 'private'
  const [activeTab, setActiveTab] = useState<'public' | 'private'>('public');

  // Core Data States
  const [tutors, setTutors] = useState<TutorProfile[]>([]);
  const [requests, setRequests] = useState<TutorMentorshipRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedLanguage, setSelectedLanguage] = useState('ALL');
  const [selectedMode, setSelectedMode] = useState('ALL');

  // Modals & Forms State
  const [profileTutor, setProfileTutor] = useState<TutorProfile | null>(null);
  const [requestTargetTutor, setRequestTargetTutor] = useState<TutorProfile | null>(null);

  // Request Form Fields
  const [formSubject, setFormSubject] = useState('');
  const [formLearningLevel, setFormLearningLevel] = useState('Higher Secondary / Bridge Course');
  const [formLearningRequirements, setFormLearningRequirements] = useState('Concept Clarification & Doubt Catch-up');
  const [formLanguage, setFormLanguage] = useState('English');
  const [formMode, setFormMode] = useState<'online' | 'offline' | 'both'>('online');
  const [formSchedule, setFormSchedule] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Toast Notification
  const [toast, setToast] = useState<{ message: string; isSuccess: boolean } | null>(null);

  const showToast = (message: string, isSuccess = true) => {
    setToast({ message, isSuccess });
    setTimeout(() => setToast(null), 4000);
  };

  const studentIdentifier = user?.studentId || user?.portalLearnerId || user?.userId || '';

  // Load Authoritative Tutors and Requests
  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [tutorsRes, requestsRes] = await Promise.all([
        tutorService.getTutors({ type: 'all' }),
        tutorService.getStudentTutorRequests({ studentId: studentIdentifier }),
      ]);
      setTutors(tutorsRes.tutors || []);
      setRequests(requestsRes || []);
    } catch (err: any) {
      if (!silent) {
        showToast('Failed to load faculty records: ' + (err.message || 'Network error'), false);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Public vs Private Requests Separation (Strict Isolation)
  const publicRequests = useMemo(() => {
    return requests.filter((r) => r.mentorshipType === 'PUBLIC');
  }, [requests]);

  const privateRequests = useMemo(() => {
    return requests.filter((r) => r.mentorshipType === 'PRIVATE');
  }, [requests]);

  // Distinct Subjects across tutors
  const distinctSubjects = useMemo(() => {
    const subs = new Set<string>();
    tutors.forEach((t) => {
      if (t.subject) subs.add(t.subject.trim());
      t.subjects?.forEach((s) => subs.add(s.trim()));
    });
    return Array.from(subs);
  }, [tutors]);

  // Distinct Languages across tutors
  const distinctLanguages = useMemo(() => {
    const langs = new Set<string>();
    tutors.forEach((t) => {
      t.languages?.forEach((l) => langs.add(l.trim()));
    });
    return Array.from(langs);
  }, [tutors]);

  // Filtered Public Tutors
  const filteredPublicTutors = useMemo(() => {
    return tutors.filter((t) => {
      if (!t.offersPublicMentorship) return false;
      const q = searchQuery.toLowerCase().trim();
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.qualification.toLowerCase().includes(q) ||
        t.experience.toLowerCase().includes(q) ||
        t.areasOfExpertise?.some((e) => e.toLowerCase().includes(q));

      const matchSub =
        selectedSubject === 'ALL' ||
        t.subject.toLowerCase() === selectedSubject.toLowerCase() ||
        t.subjects?.some((s) => s.toLowerCase() === selectedSubject.toLowerCase());

      const matchLang =
        selectedLanguage === 'ALL' ||
        t.languages?.some((l) => l.toLowerCase() === selectedLanguage.toLowerCase());

      const matchMode = selectedMode === 'ALL' || t.mode === selectedMode || t.mode === 'both';

      return matchQ && matchSub && matchLang && matchMode;
    });
  }, [tutors, searchQuery, selectedSubject, selectedLanguage, selectedMode]);

  // Filtered Private Tutors
  const filteredPrivateTutors = useMemo(() => {
    return tutors.filter((t) => {
      if (!t.offersPrivateMentorship) return false;
      const q = searchQuery.toLowerCase().trim();
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.qualification.toLowerCase().includes(q) ||
        t.experience.toLowerCase().includes(q) ||
        t.areasOfExpertise?.some((e) => e.toLowerCase().includes(q));

      const matchSub =
        selectedSubject === 'ALL' ||
        t.subject.toLowerCase() === selectedSubject.toLowerCase() ||
        t.subjects?.some((s) => s.toLowerCase() === selectedSubject.toLowerCase());

      const matchLang =
        selectedLanguage === 'ALL' ||
        t.languages?.some((l) => l.toLowerCase() === selectedLanguage.toLowerCase());

      const matchMode = selectedMode === 'ALL' || t.mode === selectedMode || t.mode === 'both';

      return matchQ && matchSub && matchLang && matchMode;
    });
  }, [tutors, searchQuery, selectedSubject, selectedLanguage, selectedMode]);

  // Open Request Modal for a Tutor
  const handleOpenRequest = (tutor: TutorProfile) => {
    setRequestTargetTutor(tutor);
    setFormSubject(tutor.subject || tutor.subjects?.[0] || '');
    setFormLearningLevel('Higher Secondary / Bridge Course');
    setFormLearningRequirements('Concept Clarification & Doubt Catch-up');
    setFormLanguage(tutor.languages?.[0] || 'English');
    setFormMode(tutor.mode === 'offline' ? 'offline' : 'online');
    setFormSchedule(activeTab === 'public' ? (tutor.publicDays || 'Mon, Wed, Fri') : '');
    setSelectedSlotId('');
    setFormMessage('');
  };

  // Submit Tutor Request
  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTargetTutor) return;

    if (!formSubject.trim()) {
      showToast('Please specify the required learning subject.', false);
      return;
    }

    if (activeTab === 'private' && !selectedSlotId) {
      showToast('Please select an available time slot for private tutoring.', false);
      return;
    }

    if (!formMessage.trim()) {
      showToast('Please enter your academic background or learning goals.', false);
      return;
    }

    setSubmittingRequest(true);
    try {
      const payload = {
        tutorId: requestTargetTutor.id,
        tutorName: requestTargetTutor.name,
        mentorshipType: activeTab === 'public' ? ('PUBLIC' as const) : ('PRIVATE' as const),
        subject: formSubject.trim(),
        learningLevel: formLearningLevel,
        learningRequirements: formLearningRequirements,
        preferredSchedule: formSchedule || (activeTab === 'public' ? requestTargetTutor.publicDays : undefined),
        preferredLanguage: formLanguage,
        modePreference: formMode,
        message: formMessage.trim(),
        selectedSlotId: activeTab === 'private' ? selectedSlotId : undefined,
      };

      const res = await tutorService.createTutorRequest(payload);
      if (res.success) {
        showToast(
          activeTab === 'public'
            ? `Public mentorship request submitted to ${requestTargetTutor.name}!`
            : `Private 1-on-1 mentorship requested with ${requestTargetTutor.name}!`,
          true
        );
        setRequestTargetTutor(null);
        await loadData(true);
      }
    } catch (err: any) {
      showToast(err?.response?.data?.error || err.message || 'Failed to submit tutor request.', false);
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Cancel Pending Request
  const handleCancelRequest = async (reqId: string, tutorName: string) => {
    if (!window.confirm(`Are you sure you want to cancel your mentorship request with ${tutorName}?`)) return;

    try {
      const res = await tutorService.cancelTutorRequest(reqId);
      if (res.success) {
        showToast('Mentorship request cancelled.', true);
        await loadData(true);
      }
    } catch (err: any) {
      showToast(err?.response?.data?.error || err.message || 'Failed to cancel request.', false);
    }
  };

  // Stats Counters
  const publicCount = tutors.filter((t) => t.offersPublicMentorship).length;
  const privateCount = tutors.filter((t) => t.offersPrivateMentorship).length;
  const activeRequestsCount = requests.filter((r) =>
    ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'].includes(r.status)
  ).length;
  const approvedMentorsCount = requests.filter((r) =>
    ['Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'].includes(r.status)
  ).length;

  return (
    <div className={styles.container}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. TOP HEADER BANNER & STATS STRIP */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.bannerLeft}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => navigate('/returning-learner/dashboard')}
              title="Return to Returning Learner Dashboard"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>

            <div className={styles.titleArea}>
              <div className={styles.breadcrumb}>
                <span>Returning Learner Portal</span>
                <span>/</span>
                <span>Tutor Assignment</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>👥</span> Tutor Assignment &amp; Faculty Mentorship
              </h1>
              <p className={styles.bannerSubtitle}>
                Browse verified academic faculty &bull; Request free Public Cohort learning or dedicated 1-on-1 Private Mentorship
              </p>
            </div>
          </div>

          <div className={styles.policyBadge}>
            <span>✓</span>
            <span>Two Independent Workflows &bull; Verified Faculty Profiles &bull; Zero Duplicate Records</span>
          </div>
        </div>

        {/* STATS STRIP */}
        <div className={styles.statsStrip}>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🏛️</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{publicCount}</span>
              <span className={styles.statLabel}>Public Faculty Available</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🔒</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{privateCount}</span>
              <span className={styles.statLabel}>Private Tutors Available</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>⏳</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{activeRequestsCount}</span>
              <span className={styles.statLabel}>Active Mentorship Requests</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🎓</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{approvedMentorsCount}</span>
              <span className={styles.statLabel}>Approved Faculty Mentors</span>
            </div>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. TWO CLEARLY SEPARATED TABS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'public' ? styles.tabButtonActive : ''}`}
          onClick={() => {
            setActiveTab('public');
            setSearchQuery('');
            setSelectedSubject('ALL');
          }}
        >
          <span>🏛️ Public Classroom Tutor Assignment</span>
          <span className={styles.tabCountBadge}>{filteredPublicTutors.length} Faculty</span>
        </button>

        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'private' ? styles.tabButtonActive : ''}`}
          onClick={() => {
            setActiveTab('private');
            setSearchQuery('');
            setSelectedSubject('ALL');
          }}
        >
          <span>🔒 Private Classroom Tutor Assignment</span>
          <span className={styles.tabCountBadge}>{filteredPrivateTutors.length} Tutors</span>
        </button>
      </div>

      {/* TAB DESCRIPTION BANNER */}
      {activeTab === 'public' ? (
        <div className={styles.tabInfoCard}>
          <div className={styles.tabInfoContent}>
            <span className={styles.tabInfoIcon}>🏛️</span>
            <div>
              <h3 className={styles.tabInfoTitle}>Public Classroom Tutor Assignment Workflow</h3>
              <p className={styles.tabInfoDesc}>
                Request eligible faculty mentors for free public cohort classes. Once your request is accepted, your teacher assigns a public class that automatically appears in your <strong>Public Classroom</strong>.
              </p>
            </div>
          </div>
          <span className={styles.tabInfoBadge}>
            ✓ 100% Free Public Classrooms &bull; No Student Fees &bull; University Supported
          </span>
        </div>
      ) : (
        <div className={`${styles.tabInfoCard} ${styles.tabInfoCardPrivate}`}>
          <div className={styles.tabInfoContent}>
            <span className={styles.tabInfoIcon}>🔒</span>
            <div>
              <h3 className={styles.tabInfoTitle}>Private Classroom Tutor Assignment Workflow</h3>
              <p className={styles.tabInfoDesc}>
                Request dedicated 1-on-1 private tutoring with personalized schedules. Once accepted, your private tutor schedules sessions that appear directly in your <strong>Private Classroom</strong>.
              </p>
            </div>
          </div>
          <span className={styles.tabInfoBadge}>
            🔒 Confidential 1-on-1 Tutoring &bull; Reserved Scheduling Slots
          </span>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. AVAILABLE TEACHERS SECTION (TAB-SPECIFIC) */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="available-teachers-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>
              {activeTab === 'public' ? '👨‍🏫' : '👩‍🏫'}
            </span>
            <div>
              <h2 className={styles.sectionTitle}>
                {activeTab === 'public'
                  ? 'Available Teachers for Public Classrooms'
                  : 'Available Tutors for Private Classrooms'}
              </h2>
              <p className={styles.sectionSubtitle}>
                {activeTab === 'public'
                  ? 'Expert faculty providing open educational cohort classes for returning scholars'
                  : 'Specialized tutors providing dedicated 1-on-1 academic mentorship and flexible pacing'}
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {activeTab === 'public'
              ? `${filteredPublicTutors.length} Public Teachers`
              : `${filteredPrivateTutors.length} Private Tutors`}
          </span>
        </div>

        {/* SEARCH & FILTERS ROW */}
        <div className={styles.filtersRow}>
          <div className={styles.searchBox}>
            <span style={{ color: '#94A3B8' }}>🔍</span>
            <input
              type="text"
              placeholder={`Search ${activeTab === 'public' ? 'public teachers' : 'private tutors'} by name, subject, or qualification...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
              >
                ✕
              </button>
            )}
          </div>

          <select
            className={styles.filterSelect}
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          >
            <option value="ALL">All Subjects</option>
            {distinctSubjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
          >
            <option value="ALL">All Languages</option>
            {distinctLanguages.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
          >
            <option value="ALL">All Modes</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </select>

          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => loadData()}
            title="Refresh list from live database"
          >
            <span>↻</span> Refresh
          </button>
        </div>

        {/* TEACHER PROFILE CARDS */}
        {loading ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>⏳</span>
            <h3 className={styles.emptyTitle}>Connecting to Teacher Directory...</h3>
            <p className={styles.emptyDesc}>Retrieving verified faculty profiles from database.</p>
          </div>
        ) : (activeTab === 'public' ? filteredPublicTutors : filteredPrivateTutors).length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>🔍</span>
            <h3 className={styles.emptyTitle}>No Faculty Profiles Found</h3>
            <p className={styles.emptyDesc}>
              No teachers match your current filters. Try resetting the search query or selecting &quot;All Subjects&quot;.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {(activeTab === 'public' ? filteredPublicTutors : filteredPrivateTutors).map((tutor) => {
              const initial = tutor.name.replace(/Dr\.|Ms\.|Mr\.|Prof\./g, '').trim().charAt(0) || 'T';
              const availableSlots = tutor.privateSlots?.filter((s) => !s.isBooked) || [];

              return (
                <article key={tutor.id} className={styles.tutorCard}>
                  <div className={styles.tutorCardTop}>
                    <div className={styles.avatar}>{initial}</div>
                    <div className={styles.tutorMetaHead}>
                      <div className={styles.nameRow}>
                        <h4 className={styles.tutorName}>{tutor.name}</h4>
                        {tutor.isVerified && (
                          <span className={styles.verifiedBadge}>✓ Verified</span>
                        )}
                      </div>
                      <p className={styles.institution}>{tutor.institution || 'Anna University, Chennai'}</p>
                      <div className={styles.ratingRow}>
                        <span>★ {tutor.rating || 4.9}</span>
                        <span style={{ color: '#64748B', fontWeight: 500 }}>
                          ({tutor.totalReviews || 24} reviews)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.qualRow}>
                    🎓 <strong>{tutor.qualification}</strong> &bull; {tutor.experience}
                  </div>

                  {/* Specializations / Expertise */}
                  {tutor.areasOfExpertise && tutor.areasOfExpertise.length > 0 && (
                    <div className={styles.specializationList}>
                      {tutor.areasOfExpertise.map((exp, idx) => (
                        <span key={idx} className={styles.specBadge}>{exp}</span>
                      ))}
                    </div>
                  )}

                  <div className={styles.detailsGrid}>
                    <div className={styles.detailCol}>
                      <span className={styles.detailColLabel}>Primary Subject:</span>
                      <span className={styles.detailColVal}>{tutor.subject}</span>
                    </div>
                    <div className={styles.detailCol}>
                      <span className={styles.detailColLabel}>Teaching Languages:</span>
                      <span className={styles.detailColVal}>{tutor.languages?.join(', ') || 'English'}</span>
                    </div>
                    <div className={styles.detailCol}>
                      <span className={styles.detailColLabel}>Learning Mode:</span>
                      <span className={styles.detailColVal}>
                        {tutor.mode === 'online' ? '📹 Online' : tutor.mode === 'offline' ? '🏢 Offline' : '📹 Online & 🏢 Offline'}
                      </span>
                    </div>
                    <div className={styles.detailCol}>
                      <span className={styles.detailColLabel}>Tuition Fee:</span>
                      <span className={styles.detailColVal} style={{ color: '#15803D' }}>
                        {activeTab === 'public' ? '100% Free Public' : 'Institutional / Subsidized'}
                      </span>
                    </div>
                  </div>

                  {/* Availability Block */}
                  {activeTab === 'public' ? (
                    <div className={styles.availabilityBox}>
                      <span>📅</span>
                      <div>
                        <strong>Public Cohort:</strong> {tutor.publicDays || 'Mon, Wed, Fri'} ({tutor.publicTiming || '06:00 PM – 07:30 PM'}) &bull; Capacity: {tutor.publicCapacity || 5}
                      </div>
                    </div>
                  ) : (
                    <div className={`${styles.availabilityBox} ${styles.availabilityBoxPrivate}`}>
                      <span>🔒</span>
                      <div>
                        <strong>Private Tutoring:</strong> {availableSlots.length} Available Slots
                        {availableSlots.length > 0 && (
                          <span> ({availableSlots[0].day} {availableSlots[0].startTime})</span>
                        )}
                      </div>
                    </div>
                  )}

                  <p className={styles.tutorIntro}>
                    &quot;Specialized in foundational concept clarity, remedial bridge courses, and flexible pacing tailored for returning scholars.&quot;
                  </p>

                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={() => setProfileTutor(tutor)}
                      title="View full credentials and profile"
                    >
                      View Profile
                    </button>

                    <button
                      type="button"
                      className={`${styles.btnRequest} ${activeTab === 'private' ? styles.btnRequestPrivate : ''}`}
                      onClick={() => handleOpenRequest(tutor)}
                      title={`Submit request to ${tutor.name}`}
                    >
                      <span>+</span> {activeTab === 'public' ? 'Request Public Tutor' : 'Request Private Tutor'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 4. TUTOR REQUEST STATUS TRACKING (TAB-SPECIFIC) */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.section} id="request-tracking-section">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>📋</span>
            <div>
              <h2 className={styles.sectionTitle}>
                {activeTab === 'public'
                  ? 'Public Classroom Tutor Requests'
                  : 'Private Classroom Tutor Requests'}
              </h2>
              <p className={styles.sectionSubtitle}>
                {activeTab === 'public'
                  ? 'Track submitted public classroom mentorship requests and faculty approvals'
                  : 'Track submitted private 1-on-1 tutoring requests and slot confirmations'}
              </p>
            </div>
          </div>
          <span className={styles.sectionCount}>
            {activeTab === 'public'
              ? `${publicRequests.length} Public Requests`
              : `${privateRequests.length} Private Requests`}
          </span>
        </div>

        {(activeTab === 'public' ? publicRequests : privateRequests).length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>📝</span>
            <h3 className={styles.emptyTitle}>
              {activeTab === 'public'
                ? 'No Public Tutor Requests Submitted Yet'
                : 'No Private Tutor Requests Submitted Yet'}
            </h3>
            <p className={styles.emptyDesc}>
              {activeTab === 'public'
                ? 'You have not submitted any public mentorship requests yet. Browse the available teachers above and click "Request Public Tutor" to begin.'
                : 'You have not submitted any private tutoring requests yet. Browse the private tutors above and select an available slot to request dedicated 1-on-1 mentorship.'}
            </p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.requestsTable}>
              <thead>
                <tr>
                  <th>Teacher Name</th>
                  <th>Subject &amp; Scope</th>
                  <th>{activeTab === 'public' ? 'Cohort Schedule' : 'Requested Slot'}</th>
                  <th>Request Date</th>
                  <th>Status</th>
                  <th>Faculty Response / Notes</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {(activeTab === 'public' ? publicRequests : privateRequests).map((req) => {
                  const reqDate = req.createdAt
                    ? new Date(req.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Recent';

                  const isPending = req.status === 'Pending Approval';
                  const isAccepted = ['Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'].includes(req.status);
                  const isRejected = req.status === 'Rejected';
                  const isCancelled = req.status === 'Cancelled';

                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>{req.tutorName}</strong>
                      </td>
                      <td>
                        <strong>{req.subject}</strong>
                        {req.learningLevel && (
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                            {req.learningLevel}
                          </div>
                        )}
                      </td>
                      <td>
                        {activeTab === 'public'
                          ? req.preferredSchedule || 'Public Cohort'
                          : req.selectedSlotDetails?.day
                          ? `${req.selectedSlotDetails.day} (${req.selectedSlotDetails.startTime})`
                          : req.preferredSchedule || 'Flexible'}
                      </td>
                      <td>{reqDate}</td>
                      <td>
                        {isPending && (
                          <span className={styles.badgePending}>
                            <span>⏳</span> Pending Review
                          </span>
                        )}
                        {isAccepted && (
                          <span className={styles.badgeAccepted}>
                            <span>✓</span> Accepted
                          </span>
                        )}
                        {isRejected && (
                          <span className={styles.badgeRejected}>
                            <span>✕</span> Rejected
                          </span>
                        )}
                        {isCancelled && (
                          <span className={styles.badgeCancelled}>
                            <span>—</span> Cancelled
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B', maxWidth: '240px' }}>
                        {req.sessionNotes ||
                          (isAccepted
                            ? (activeTab === 'public' ? 'Accepted! Public class assigned to Public Classroom.' : 'Accepted! Private class assigned to Private Classroom.')
                            : isPending
                            ? 'Awaiting faculty review in Teacher Portal'
                            : 'Request concluded.')}
                      </td>
                      <td>
                        {isPending && (
                          <button
                            type="button"
                            className={styles.btnCancelReq}
                            onClick={() => handleCancelRequest(req.id, req.tutorName)}
                            title="Cancel this pending request"
                          >
                            Cancel
                          </button>
                        )}
                        {isAccepted && (
                          <button
                            type="button"
                            className={styles.btnGoClassroom}
                            onClick={() =>
                              navigate(
                                activeTab === 'public'
                                  ? '/returning-learner/public-classroom'
                                  : '/returning-learner/private-classroom'
                              )
                            }
                            title={`Go to ${activeTab === 'public' ? 'Public Classroom' : 'Private Classroom'}`}
                          >
                            <span>▶</span> {activeTab === 'public' ? 'Public Classroom' : 'Private Classroom'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 5. FULL TEACHER PROFILE MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {profileTutor && (
        <div className={styles.modalOverlay} onClick={() => setProfileTutor(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                👨‍🏫 Faculty Profile: {profileTutor.name}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setProfileTutor(null)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Institution &amp; Verification</span>
                <p className={styles.modalSectionText}>
                  {profileTutor.institution || 'Anna University, Chennai'} &bull; Status: {profileTutor.status}
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Educational Qualifications</span>
                <p className={styles.modalSectionText}>
                  <strong>{profileTutor.qualification}</strong>
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Teaching Experience</span>
                <p className={styles.modalSectionText}>
                  {profileTutor.experience}
                </p>
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Subjects &amp; Areas of Expertise</span>
                <p className={styles.modalSectionText}>
                  Primary: <strong>{profileTutor.subject}</strong>
                </p>
                {profileTutor.subjects && (
                  <div className={styles.specializationList} style={{ marginTop: '6px' }}>
                    {profileTutor.subjects.map((sub, idx) => (
                      <span key={idx} className={styles.specBadge}>{sub}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.modalSection}>
                <span className={styles.modalSectionLabel}>Teaching Languages &amp; Mode</span>
                <p className={styles.modalSectionText}>
                  Languages: {profileTutor.languages?.join(', ') || 'English'}
                  <br />
                  Mode: {profileTutor.mode === 'online' ? 'Online (Google Meet)' : profileTutor.mode === 'offline' ? 'In-Person Campus' : 'Online & In-Person'}
                </p>
              </div>

              {activeTab === 'public' ? (
                <div className={styles.modalSection}>
                  <span className={styles.modalSectionLabel}>Public Classroom Availability</span>
                  <p className={styles.modalSectionText}>
                    Cohort Schedule: <strong>{profileTutor.publicDays || 'Mon, Wed, Fri'} ({profileTutor.publicTiming || '06:00 PM – 07:30 PM'})</strong>
                    <br />
                    Capacity: <strong>{profileTutor.publicCapacity || 5} students max</strong>
                    <br />
                    Tuition Fee: <strong style={{ color: '#15803D' }}>100% Free Public Education</strong>
                  </p>
                </div>
              ) : (
                <div className={styles.modalSection}>
                  <span className={styles.modalSectionLabel}>Private Tutoring Availability</span>
                  <p className={styles.modalSectionText}>
                    Available 1-on-1 Slots: <strong>{profileTutor.privateSlots?.filter((s) => !s.isBooked).length || 0} slots</strong>
                    <br />
                    Arrangement: <strong>Institutional Subsidized / Free Sponsorship</strong>
                  </p>
                </div>
              )}
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setProfileTutor(null)}
              >
                Close
              </button>
              <button
                type="button"
                className={`${styles.btnRequest} ${activeTab === 'private' ? styles.btnRequestPrivate : ''}`}
                onClick={() => {
                  const target = profileTutor;
                  setProfileTutor(null);
                  handleOpenRequest(target);
                }}
              >
                <span>+</span> Request This Teacher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 6. REQUEST TUTOR FORM MODAL / DRAWER */}
      {/* ───────────────────────────────────────────────────────────── */}
      {requestTargetTutor && (
        <div className={styles.modalOverlay} onClick={() => setRequestTargetTutor(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {activeTab === 'public'
                  ? `🏛️ Request Public Classroom Tutor: ${requestTargetTutor.name}`
                  : `🔒 Request Private Classroom Tutor: ${requestTargetTutor.name}`}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setRequestTargetTutor(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitRequest}>
              <div className={styles.modalBody}>
                {/* Selected Teacher Summary Banner */}
                <div className={styles.qualRow} style={{ borderLeftColor: activeTab === 'public' ? '#7C18D4' : '#FF7A00' }}>
                  <strong>Selected Faculty:</strong> {requestTargetTutor.name} ({requestTargetTutor.institution || 'Anna University'})
                  <br />
                  <strong>Classroom Type:</strong> {activeTab === 'public' ? 'Public Classroom (100% Free Cohort)' : 'Private Classroom (Dedicated 1-on-1)'}
                </div>

                {/* Required Subject */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Required Subject *</label>
                  <select
                    className={styles.formSelect}
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    required
                  >
                    <option value={requestTargetTutor.subject}>{requestTargetTutor.subject}</option>
                    {requestTargetTutor.subjects
                      ?.filter((s) => s !== requestTargetTutor.subject)
                      .map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                  </select>
                </div>

                {/* Learning Level */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Academic Return / Learning Level</label>
                  <select
                    className={styles.formSelect}
                    value={formLearningLevel}
                    onChange={(e) => setFormLearningLevel(e.target.value)}
                  >
                    <option value="Higher Secondary / Bridge Course">Higher Secondary / Bridge Course (12th Grade)</option>
                    <option value="Secondary School Restart">Secondary School Restart (10th Grade)</option>
                    <option value="Diploma to Degree Catch-up">Diploma to Degree Catch-up</option>
                    <option value="Undergraduate Re-entry">Undergraduate Re-entry</option>
                    <option value="Foundational Concept Refresh">Foundational Concept Refresh</option>
                  </select>
                </div>

                {/* Learning Requirements / Reason */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Learning Requirements &amp; Focus</label>
                  <select
                    className={styles.formSelect}
                    value={formLearningRequirements}
                    onChange={(e) => setFormLearningRequirements(e.target.value)}
                  >
                    <option value="Concept Clarification & Doubt Catch-up">Concept Clarification &amp; Doubt Catch-up</option>
                    <option value="Bridge Course Foundations">Bridge Course Foundations</option>
                    <option value="Remedial Catch-up & Syllabus Revision">Remedial Catch-up &amp; Syllabus Revision</option>
                    <option value="Examination & Credit Continuation Prep">Examination &amp; Credit Continuation Prep</option>
                    <option value="Practical & Numerical Problem Solving">Practical &amp; Numerical Problem Solving</option>
                  </select>
                </div>

                {/* Preferred Language & Mode */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Preferred Language</label>
                    <select
                      className={styles.formSelect}
                      value={formLanguage}
                      onChange={(e) => setFormLanguage(e.target.value)}
                    >
                      {requestTargetTutor.languages?.map((lang) => (
                        <option key={lang} value={lang}>{lang}</option>
                      )) || <option value="English">English</option>}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Preferred Learning Mode</label>
                    <select
                      className={styles.formSelect}
                      value={formMode}
                      onChange={(e) => setFormMode(e.target.value as any)}
                    >
                      <option value="online">Online (Google Meet)</option>
                      <option value="offline">In-Person Campus</option>
                      <option value="both">Flexible / Hybrid</option>
                    </select>
                  </div>
                </div>

                {/* Private Slot Picker (for Private tab) */}
                {activeTab === 'private' && (
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Select 1-on-1 Mentorship Slot *</label>
                    <div className={styles.slotsPicker}>
                      {requestTargetTutor.privateSlots?.map((slot) => {
                        const isSelected = selectedSlotId === slot.slotId;
                        return (
                          <div
                            key={slot.slotId}
                            className={`${styles.slotChip} ${isSelected ? styles.slotChipActive : ''} ${
                              slot.isBooked ? styles.slotChipBooked : ''
                            }`}
                            onClick={() => {
                              if (!slot.isBooked) setSelectedSlotId(slot.slotId);
                            }}
                          >
                            <span>📅 {slot.day}</span>
                            <span style={{ fontSize: '0.74rem', color: '#6817B8', fontWeight: 600 }}>
                              {slot.startTime} - {slot.endTime}
                            </span>
                            {slot.isBooked && (
                              <span style={{ color: '#BE123C', fontSize: '0.68rem', fontWeight: 700 }}>
                                Reserved
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Additional Message */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Learning Goals &amp; Introduction Message *</label>
                  <textarea
                    className={styles.formTextarea}
                    placeholder="Briefly describe your academic background, areas where you need help, and your return timeline..."
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setRequestTargetTutor(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`${styles.btnRequest} ${activeTab === 'private' ? styles.btnRequestPrivate : ''}`}
                  disabled={submittingRequest}
                >
                  {submittingRequest
                    ? 'Submitting Request...'
                    : activeTab === 'public'
                    ? 'Submit Public Mentorship Request'
                    : 'Submit Private Mentorship Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 7. TOAST FEEDBACK */}
      {/* ───────────────────────────────────────────────────────────── */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.isSuccess ? styles.toastSuccess : styles.toastError
          }`}
        >
          <span>{toast.isSuccess ? '✓' : '✕'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
