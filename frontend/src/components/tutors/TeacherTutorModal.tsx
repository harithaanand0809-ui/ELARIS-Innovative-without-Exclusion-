import React, { useState, useEffect } from 'react';
import {
  tutorService,
  TutorProfile,
  TutorMentorshipRequest,
  PrivateSlot,
} from '../../services/tutorService';
import {
  staffDirectoryService,
  StaffMember,
  StaffMessageItem,
  StaffMentorshipRequestItem,
} from '../../services/staffDirectoryService';
import styles from './TutorAssignmentModal.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const TeacherTutorModal: React.FC<Props> = ({ isOpen, onClose }) => {
  // Three Main Tabs: directory (default), requests, settings
  const [activeTab, setActiveTab] = useState<'directory' | 'requests' | 'settings'>('directory');

  // Staff Directory State
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedQualification, setSelectedQualification] = useState('ALL');
  const [selectedLanguage, setSelectedLanguage] = useState('ALL');
  const [selectedAvailability, setSelectedAvailability] = useState('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');
  const [filterOptions, setFilterOptions] = useState<{
    categories: string[];
    subjects: string[];
    departments: string[];
    languages: string[];
  }>({
    categories: [],
    subjects: [],
    departments: [],
    languages: [],
  });

  // Detailed Profile Modal
  const [selectedProfile, setSelectedProfile] = useState<StaffMember | null>(null);

  // Private Messaging State
  const [chatRecipient, setChatRecipient] = useState<StaffMember | null>(null);
  const [chatMessages, setChatMessages] = useState<StaffMessageItem[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);

  // Peer Mentorship / Doubt Request State
  const [mentorshipTarget, setMentorshipTarget] = useState<StaffMember | null>(null);
  const [peerSubject, setPeerSubject] = useState('');
  const [doubtProblem, setDoubtProblem] = useState('');
  const [doubtDesc, setDoubtDesc] = useState('');
  const [doubtMeetingTime, setDoubtMeetingTime] = useState('Flexible');
  const [peerSubmitting, setPeerSubmitting] = useState(false);

  // Peer Collaboration Requests History View
  const [showPeerRequestsModal, setShowPeerRequestsModal] = useState(false);
  const [peerRequests, setPeerRequests] = useState<StaffMentorshipRequestItem[]>([]);
  const [peerRequestsLoading, setPeerRequestsLoading] = useState(false);

  // Existing Tutor Desk State (Student Requests & Capacity Settings)
  const [profile, setProfile] = useState<TutorProfile | null>(null);
  const [requests, setRequests] = useState<TutorMentorshipRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Accept / Meeting Modal State for Student Requests
  const [selectedReq, setSelectedReq] = useState<TutorMentorshipRequest | null>(null);
  const [meetUrlInput, setMeetUrlInput] = useState('');
  const [decisionNote, setDecisionNote] = useState('');

  // Settings Form State
  const [offersPublic, setOffersPublic] = useState(true);
  const [publicCapacity, setPublicCapacity] = useState(5);
  const [publicDays, setPublicDays] = useState('Mon, Wed, Fri');
  const [publicTiming, setPublicTiming] = useState('6:00 PM – 7:30 PM');
  const [offersPrivate, setOffersPrivate] = useState(true);
  const [privateSlots, setPrivateSlots] = useState<PrivateSlot[]>([]);

  // New Slot Input
  const [newSlotDay, setNewSlotDay] = useState('Saturday');
  const [newSlotStart, setNewSlotStart] = useState('10:00 AM');
  const [newSlotEnd, setNewSlotEnd] = useState('11:00 AM');

  // Load Staff Directory dynamically from MongoDB
  const loadStaffDirectory = async () => {
    try {
      setDirectoryLoading(true);
      const res = await staffDirectoryService.getStaffDirectory({
        search: searchQuery.trim() || undefined,
        category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
        subject: selectedSubject !== 'ALL' ? selectedSubject : undefined,
        qualification: selectedQualification !== 'ALL' ? selectedQualification : undefined,
        language: selectedLanguage !== 'ALL' ? selectedLanguage : undefined,
        availability: selectedAvailability !== 'ALL' ? selectedAvailability : undefined,
        department: selectedDepartment !== 'ALL' ? selectedDepartment : undefined,
        sort: sortBy,
      });

      if (res.success) {
        setStaffList(res.staff || []);
        if (res.filters) {
          setFilterOptions(res.filters);
        }
      }
    } catch (err: any) {
      console.error('Failed to load staff directory:', err);
    } finally {
      setDirectoryLoading(false);
    }
  };

  // Load existing Tutor and Student Mentorship data
  const loadTeacherData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [profRes, reqsRes] = await Promise.all([
        tutorService.getTutorProfile(),
        tutorService.getTutorIncomingRequests(),
      ]);

      if (profRes.tutor) {
        const t = profRes.tutor;
        setProfile(t);
        setOffersPublic(t.offersPublicMentorship ?? true);
        setPublicCapacity(t.publicCapacity || 5);
        setPublicDays(t.publicDays || 'Mon, Wed, Fri');
        setPublicTiming(t.publicTiming || '6:00 PM – 7:30 PM');
        setOffersPrivate(t.offersPrivateMentorship ?? true);
        setPrivateSlots(t.privateSlots || []);
      }
      setRequests(reqsRes.requests || []);
    } catch (err: any) {
      console.error('Failed to load teacher tutor data:', err);
      setError(err?.response?.data?.error || 'Failed to load mentorship requests.');
    } finally {
      setLoading(false);
    }
  };

  // Load Chat Conversation with a staff colleague
  const openChatWithStaff = async (staff: StaffMember) => {
    setChatRecipient(staff);
    setChatLoading(true);
    try {
      const res = await staffDirectoryService.getStaffMessages(staff.id);
      if (res.success) {
        setChatMessages(res.messages || []);
      }
    } catch (err) {
      console.error('Failed to load chat messages:', err);
    } finally {
      setChatLoading(false);
    }
  };

  // Send Direct Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatRecipient || !chatInput.trim() || chatSending) return;

    try {
      setChatSending(true);
      const res = await staffDirectoryService.sendStaffMessage({
        recipientId: chatRecipient.id,
        recipientName: chatRecipient.name,
        recipientRole: chatRecipient.staffCategory,
        content: chatInput.trim(),
        subject: `Academic Collaboration with ${chatRecipient.name}`,
      });

      if (res.success && res.message) {
        setChatMessages((prev) => [...prev, res.message]);
        setChatInput('');
      }
    } catch (err: any) {
      alert('Failed to send message: ' + (err?.response?.data?.error || err.message));
    } finally {
      setChatSending(false);
    }
  };

  // Open Peer Mentorship / Doubt Request Modal
  const openMentorshipRequest = (staff: StaffMember) => {
    setMentorshipTarget(staff);
    setPeerSubject(staff.subject || staff.expertise || '');
    setDoubtProblem('');
    setDoubtDesc('');
    setDoubtMeetingTime('Flexible / mutually convenient time');
  };

  // Submit Peer Mentorship Request
  const handleSubmitPeerRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorshipTarget || !peerSubject.trim() || !doubtProblem.trim() || peerSubmitting) return;

    try {
      setPeerSubmitting(true);
      const res = await staffDirectoryService.createStaffMentorshipRequest({
        targetStaffId: mentorshipTarget.id,
        targetStaffName: mentorshipTarget.name,
        targetStaffCategory: mentorshipTarget.staffCategory,
        subject: peerSubject.trim(),
        doubtProblem: doubtProblem.trim(),
        description: doubtDesc.trim(),
        preferredMeetingTime: doubtMeetingTime.trim(),
      });

      if (res.success) {
        setSuccessMsg(`Mentorship & doubt request successfully sent to ${mentorshipTarget.name}!`);
        setMentorshipTarget(null);
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    } catch (err: any) {
      alert('Failed to submit doubt request: ' + (err?.response?.data?.error || err.message));
    } finally {
      setPeerSubmitting(false);
    }
  };

  // Load Peer Collaboration Requests
  const loadPeerRequests = async () => {
    setPeerRequestsLoading(true);
    try {
      const res = await staffDirectoryService.getStaffMentorshipRequests();
      if (res.success) {
        setPeerRequests(res.requests || []);
      }
    } catch (err) {
      console.error('Failed to load peer requests:', err);
    } finally {
      setPeerRequestsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadStaffDirectory();
      loadTeacherData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeTab === 'directory') {
      loadStaffDirectory();
    }
  }, [
    searchQuery,
    selectedCategory,
    selectedSubject,
    selectedQualification,
    selectedLanguage,
    selectedAvailability,
    selectedDepartment,
    sortBy,
  ]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedSubject('ALL');
    setSelectedQualification('ALL');
    setSelectedLanguage('ALL');
    setSelectedAvailability('ALL');
    setSelectedDepartment('ALL');
    setSortBy('name');
  };

  const handleOpenActionModal = (req: TutorMentorshipRequest) => {
    setSelectedReq(req);
    setMeetUrlInput(req.meetUrl || '');
    setDecisionNote('');
  };

  const handleUpdateStatus = async (status: 'Accepted' | 'Rejected' | 'Completed' | 'Active Mentorship') => {
    if (!selectedReq) return;
    try {
      setActionLoading(true);
      await tutorService.tutorUpdateRequestStatus(selectedReq.id, {
        status,
        meetUrl: meetUrlInput.trim() || undefined,
        note: decisionNote.trim() || undefined,
      });
      setSuccessMsg(`Mentorship request successfully marked as "${status}".`);
      setSelectedReq(null);
      await loadTeacherData();
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddSlot = () => {
    const slotId = `slot-${Date.now()}`;
    const newSlot: PrivateSlot = {
      slotId,
      day: newSlotDay,
      startTime: newSlotStart,
      endTime: newSlotEnd,
      isBooked: false,
    };
    setPrivateSlots([...privateSlots, newSlot]);
  };

  const handleRemoveSlot = (slotId: string) => {
    const slot = privateSlots.find((s) => s.slotId === slotId);
    if (slot?.isBooked) {
      if (!window.confirm('This slot is currently booked by a student! Removing it will cancel their booking. Continue?')) {
        return;
      }
    }
    setPrivateSlots(privateSlots.filter((s) => s.slotId !== slotId));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setError(null);
      await tutorService.updateTutorProfile({
        offersPublicMentorship: offersPublic,
        publicCapacity: Number(publicCapacity),
        publicDays,
        publicTiming,
        offersPrivateMentorship: offersPrivate,
        privateSlots,
      });
      setSuccessMsg('Tutor mentorship capacities and time slots successfully updated!');
      await loadTeacherData();
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to update settings.');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isOpen) return null;

  const pendingCount = requests.filter((r) => r.status === 'Pending Approval').length;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleBox}>
            <div className={styles.headerIcon}>🤝</div>
            <div>
              <h2 className={styles.title}>ELARIS Staff &amp; Collaboration Desk</h2>
              <p className={styles.subtitle}>
                Connect with teachers, mentors, interns, and professionals. Share knowledge, resolve doubts, and collaborate to make learning better.
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            &times;
          </button>
        </div>

        {/* THREE MAIN TABS */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'directory' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('directory')}
          >
            👥 Staff Directory
            {staffList.length > 0 && <span className={styles.tabCount}>{staffList.length}</span>}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'requests' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            📥 Student Mentorship Requests{' '}
            {pendingCount > 0 && <span className={styles.tabCount}>{pendingCount} Pending</span>}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'settings' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            ⚙️ Capacity &amp; 1-to-1 Time Slots
          </button>
        </div>

        {/* BODY */}
        <div className={styles.modalBody}>
          {successMsg && (
            <div style={{ background: '#DCFCE7', color: '#15803D', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 700 }}>
              ✓ {successMsg}
            </div>
          )}
          {error && (
            <div style={{ background: '#FEE2E2', color: '#DC2626', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 700 }}>
              ⚠️ {error}
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════ */}
          {/* TAB 1: STAFF DIRECTORY & COLLABORATION                   */}
          {/* ═════════════════════════════════════════════════════════ */}
          {activeTab === 'directory' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Top Search and Filters Card */}
              <div className={styles.directoryControls}>
                <div className={styles.directoryTopBar}>
                  <div className={styles.searchContainer}>
                    <span className={styles.searchIcon}>🔍</span>
                    <input
                      type="text"
                      className={styles.searchInput}
                      placeholder="Search by name, subject, expertise, qualification, or staff category..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.btnPeerRequests}
                    onClick={() => {
                      loadPeerRequests();
                      setShowPeerRequestsModal(true);
                    }}
                  >
                    <span>📋 My Doubt &amp; Mentorship Requests</span>
                  </button>
                </div>

                {/* Filters Row */}
                <div className={styles.filtersRow}>
                  {/* Category Filter */}
                  <select
                    className={styles.filterSelect}
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                  >
                    <option value="ALL">All Categories</option>
                    <option value="Teaching Professionals">Teaching Professionals</option>
                    <option value="Other Degree Professionals">Other Degree Professionals</option>
                    <option value="Interns / Trainees">Interns / Trainees</option>
                    <option value="Mentors">Mentors</option>
                    <option value="Academic Coordinators">Academic Coordinators</option>
                    <option value="Subject Experts">Subject Experts</option>
                    <option value="Other Authorized ELARIS Staff">Other Authorized Staff</option>
                  </select>

                  {/* Subject Filter */}
                  <select
                    className={styles.filterSelect}
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                  >
                    <option value="ALL">All Subjects / Domains</option>
                    {filterOptions.subjects.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>

                  {/* Availability Filter */}
                  <select
                    className={styles.filterSelect}
                    value={selectedAvailability}
                    onChange={(e) => setSelectedAvailability(e.target.value)}
                  >
                    <option value="ALL">All Availability</option>
                    <option value="Available">Available</option>
                    <option value="Available for Mentoring">Available for Mentoring</option>
                  </select>

                  {/* Language Filter */}
                  <select
                    className={styles.filterSelect}
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                  >
                    <option value="ALL">All Languages</option>
                    {filterOptions.languages.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>

                  {/* Department Filter */}
                  <select
                    className={styles.filterSelect}
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                  >
                    <option value="ALL">All Departments</option>
                    {filterOptions.departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>

                  {/* Sort By */}
                  <select
                    className={styles.filterSelect}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="name">Sort: Name (A–Z)</option>
                    <option value="recent">Sort: Recently Joined</option>
                    <option value="expertise">Sort: Expertise</option>
                  </select>

                  <button
                    type="button"
                    className={styles.btnResetFilters}
                    onClick={handleResetFilters}
                  >
                    Reset Filters
                  </button>
                </div>
              </div>

              {/* Staff Grid */}
              {directoryLoading ? (
                <div style={{ textAlign: 'center', padding: '50px 20px', color: '#64748B' }}>
                  <div style={{ fontSize: '1.8rem', marginBottom: '10px' }}>⏳</div>
                  <div>Loading verified staff members from MongoDB...</div>
                </div>
              ) : staffList.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>👥</div>
                  <h3 className={styles.emptyTitle}>No Staff Members Available Yet</h3>
                  <p className={styles.emptyText}>
                    Verified teachers, mentors, and interns will appear here when they join the ELARIS network.
                  </p>
                </div>
              ) : (
                <div className={styles.staffGrid}>
                  {staffList.map((staff) => {
                    let catClass = styles.catTeaching;
                    if (staff.staffCategory === 'Other Degree Professionals') catClass = styles.catDegree;
                    else if (staff.staffCategory === 'Interns / Trainees') catClass = styles.catIntern;
                    else if (staff.staffCategory === 'Mentors') catClass = styles.catMentor;
                    else if (staff.staffCategory === 'Academic Coordinators') catClass = styles.catCoordinator;
                    else if (staff.staffCategory === 'Subject Experts') catClass = styles.catExpert;

                    const isAvailable = staff.availability.toLowerCase().includes('available');

                    return (
                      <div key={staff.id} className={styles.staffCard}>
                        <div>
                          {/* Card Top */}
                          <div className={styles.staffCardTop}>
                            <img
                              src={staff.avatar}
                              alt={staff.name}
                              className={styles.staffAvatar}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = '/assets/student -icons.png.jpeg';
                              }}
                            />
                            <div className={styles.staffInfo}>
                              <div className={styles.staffNameRow}>
                                <h4 className={styles.staffName} title={staff.name}>
                                  {staff.name}
                                </h4>
                                <span className={`${styles.staffCategoryPill} ${catClass}`}>
                                  {staff.staffCategory}
                                </span>
                              </div>
                              <p className={styles.staffDesignation}>{staff.designation}</p>
                            </div>
                          </div>

                          {/* Meta Details */}
                          <div className={styles.staffMetaDetails} style={{ marginTop: '12px' }}>
                            <div className={styles.staffMetaLine}>
                              <span className={styles.metaLabel}>Subject / Area:</span>
                              <span className={styles.metaValue} title={staff.subject}>
                                {staff.subject}
                              </span>
                            </div>
                            <div className={styles.staffMetaLine}>
                              <span className={styles.metaLabel}>Qualification:</span>
                              <span className={styles.metaValue} title={staff.qualification}>
                                {staff.qualification}
                              </span>
                            </div>
                            <div className={styles.staffMetaLine}>
                              <span className={styles.metaLabel}>Expertise:</span>
                              <span className={styles.metaValue} title={staff.expertise}>
                                {staff.expertise}
                              </span>
                            </div>
                            <div className={styles.staffMetaLine}>
                              <span className={styles.metaLabel}>Experience:</span>
                              <span className={styles.metaValue}>{staff.experience}</span>
                            </div>
                            <div className={styles.staffMetaLine}>
                              <span className={styles.metaLabel}>Languages:</span>
                              <span className={styles.metaValue}>{staff.languages.join(', ')}</span>
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className={styles.staffCardFooter}>
                          <span className={`${styles.availabilityBadge} ${isAvailable ? styles.availGreen : styles.availAmber}`}>
                            ● {staff.availability}
                          </span>
                          <div className={styles.cardActionBtns}>
                            <button
                              type="button"
                              className={`${styles.btnCardAction} ${styles.btnViewProf}`}
                              onClick={() => setSelectedProfile(staff)}
                            >
                              <span>👁️</span>
                              <span>View Profile</span>
                            </button>
                            <button
                              type="button"
                              className={`${styles.btnCardAction} ${styles.btnMsg}`}
                              onClick={() => openChatWithStaff(staff)}
                            >
                              <span>💬</span>
                              <span>Send Message</span>
                            </button>
                            <button
                              type="button"
                              className={`${styles.btnCardAction} ${styles.btnMentorReq}`}
                              onClick={() => openMentorshipRequest(staff)}
                            >
                              <span>🤝</span>
                              <span>Request Mentorship</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════ */}
          {/* TAB 2: STUDENT MENTORSHIP REQUESTS (PRESERVED)           */}
          {/* ═════════════════════════════════════════════════════════ */}
          {activeTab === 'requests' && (
            <div>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                  Loading incoming mentorship requests...
                </div>
              ) : requests.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📭</div>
                  <h3 className={styles.emptyTitle}>No Student Mentorship Requests</h3>
                  <p className={styles.emptyText}>
                    No students have currently submitted mentorship requests for your profile.
                  </p>
                </div>
              ) : (
                <div className={styles.requestsList}>
                  {requests.map((r) => {
                    let statusClass = styles.statusPending;
                    if (r.status === 'Accepted') statusClass = styles.statusAccepted;
                    else if (r.status === 'Active Mentorship' || r.status === 'Tutor Assigned') statusClass = styles.statusActive;
                    else if (r.status === 'Rejected' || r.status === 'Cancelled') statusClass = styles.statusRejected;

                    return (
                      <div key={r.id} className={styles.requestCard}>
                        <div className={styles.requestCardHeader}>
                          <div className={styles.requestTitle}>
                            <span>👤 {r.studentName}</span>
                            <span className={`${styles.badgeType} ${r.mentorshipType === 'PUBLIC' ? styles.badgePublic : styles.badgePrivate}`}>
                              {r.mentorshipType === 'PUBLIC' ? '👥 Public Cohort' : '🔒 1-to-1 Private'}
                            </span>
                          </div>
                          <span className={`${styles.statusPill} ${statusClass}`}>
                            ● {r.status}
                          </span>
                        </div>

                        <div className={styles.requestMetaGrid}>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Student ID</span>
                            <span className={styles.requestMetaValue}><code>{r.studentId}</code></span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Subject / Topic</span>
                            <span className={styles.requestMetaValue}>{r.subject}</span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Mentorship Purpose</span>
                            <span className={styles.requestMetaValue}>{r.reason || 'Concept Clarification'}</span>
                          </div>
                          <div className={styles.requestMetaItem}>
                            <span className={styles.requestMetaLabel}>Requested Slot / Schedule</span>
                            <span className={styles.requestMetaValue}>
                              {r.selectedSlotDetails
                                ? `${r.selectedSlotDetails.day}: ${r.selectedSlotDetails.startTime} – ${r.selectedSlotDetails.endTime}`
                                : r.preferredSchedule || 'Flexible'}
                            </span>
                          </div>
                        </div>

                        {r.message && (
                          <p className={styles.requestMessage}>
                            &ldquo;{r.message}&rdquo;
                          </p>
                        )}

                        {r.meetUrl && (
                          <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                            📹 Meeting URL:{' '}
                            <a href={r.meetUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
                              {r.meetUrl}
                            </a>
                          </div>
                        )}

                        <div className={styles.requestCardActions}>
                          <button
                            type="button"
                            className={styles.btnRequest}
                            style={{ width: 'auto', padding: '6px 14px', fontSize: '0.78rem' }}
                            onClick={() => handleOpenActionModal(r)}
                          >
                            Review &amp; Schedule / Respond →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════ */}
          {/* TAB 3: CAPACITY & SLOTS SETTINGS (PRESERVED)             */}
          {/* ═════════════════════════════════════════════════════════ */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Public Mentorship Settings */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#1E1B4B' }}>
                      👥 Public Mentorship Cohort Settings
                    </h3>
                    <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: '#64748B' }}>
                      Enables multiple students to attend group mentoring and revision classes together
                    </p>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: '#7C18D4' }}>
                    <input
                      type="checkbox"
                      checked={offersPublic}
                      onChange={(e) => setOffersPublic(e.target.checked)}
                    />
                    Enable Public Mentorship
                  </label>
                </div>

                {offersPublic && (
                  <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Max Student Capacity (Seats)</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        className={styles.formInput}
                        value={publicCapacity}
                        onChange={(e) => setPublicCapacity(Number(e.target.value))}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Cohort Meeting Days</label>
                      <input
                        type="text"
                        className={styles.formInput}
                        placeholder="e.g. Mon, Wed, Fri"
                        value={publicDays}
                        onChange={(e) => setPublicDays(e.target.value)}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Meeting Timings</label>
                      <input
                        type="text"
                        className={styles.formInput}
                        placeholder="e.g. 6:00 PM – 7:30 PM"
                        value={publicTiming}
                        onChange={(e) => setPublicTiming(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Private Mentorship Settings */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#1E1B4B' }}>
                      🔒 1-to-1 Private Tutoring Non-Overlapping Slots
                    </h3>
                    <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: '#64748B' }}>
                      Exclusive 1-to-1 mentoring sessions. When booked by a student, the slot is locked to prevent double booking.
                    </p>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: '#7C18D4' }}>
                    <input
                      type="checkbox"
                      checked={offersPrivate}
                      onChange={(e) => setOffersPrivate(e.target.checked)}
                    />
                    Enable Private Mentorship
                  </label>
                </div>

                {offersPrivate && (
                  <div>
                    {/* List Existing Slots */}
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
                        Configured Slots ({privateSlots.length})
                      </div>
                      {privateSlots.length === 0 ? (
                        <div style={{ fontSize: '0.78rem', color: '#94A3B8', fontStyle: 'italic' }}>
                          No private slots configured. Add slots below.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {privateSlots.map((s) => (
                            <div
                              key={s.slotId}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '8px 12px',
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: '8px',
                                fontSize: '0.8rem',
                              }}
                            >
                              <div>
                                <strong>{s.day}</strong> &bull; {s.startTime} – {s.endTime}
                                {s.isBooked && (
                                  <span style={{ marginLeft: '10px', color: '#DC2626', fontWeight: 700 }}>
                                    🔒 Booked by {s.bookedByStudentName || 'Student'}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                style={{ background: '#FEE2E2', color: '#DC2626', border: 'none', padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                                onClick={() => handleRemoveSlot(s.slotId)}
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Add Slot Subform */}
                    <div style={{ background: '#FAF8FE', border: '1px dashed #DDD6FE', borderRadius: '10px', padding: '14px' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#6D28D9', marginBottom: '8px' }}>
                        ➕ Add New Non-Overlapping Slot
                      </div>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <select
                          className={styles.selectBox}
                          value={newSlotDay}
                          onChange={(e) => setNewSlotDay(e.target.value)}
                        >
                          <option value="Monday">Monday</option>
                          <option value="Tuesday">Tuesday</option>
                          <option value="Wednesday">Wednesday</option>
                          <option value="Thursday">Thursday</option>
                          <option value="Friday">Friday</option>
                          <option value="Saturday">Saturday</option>
                          <option value="Sunday">Sunday</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Start e.g. 10:00 AM"
                          className={styles.formInput}
                          style={{ width: '140px' }}
                          value={newSlotStart}
                          onChange={(e) => setNewSlotStart(e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder="End e.g. 11:30 AM"
                          className={styles.formInput}
                          style={{ width: '140px' }}
                          value={newSlotEnd}
                          onChange={(e) => setNewSlotEnd(e.target.value)}
                        />
                        <button
                          type="button"
                          className={styles.btnRequest}
                          style={{ width: 'auto', padding: '8px 16px', fontSize: '0.78rem' }}
                          onClick={handleAddSlot}
                        >
                          Add Slot
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className={styles.btnRequest}
                  style={{ width: 'auto', minWidth: '180px' }}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Saving Settings...' : 'Save Mentorship Profile Settings'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════ */}
      {/* DETAILED STAFF PROFILE MODAL                             */}
      {/* ═════════════════════════════════════════════════════════ */}
      {selectedProfile && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999999,
            padding: '16px',
          }}
          onClick={() => setSelectedProfile(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
              border: '1px solid #E9D5FF',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #7C18D4 0%, #5B16A8 100%)',
                padding: '24px',
                color: '#FFFFFF',
                borderRadius: '19px 19px 0 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <img
                  src={selectedProfile.avatar}
                  alt={selectedProfile.name}
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    border: '3px solid #FFFFFF',
                    objectFit: 'cover',
                  }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/assets/student -icons.png.jpeg';
                  }}
                />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                    {selectedProfile.name}
                  </h3>
                  <div style={{ color: '#E9D5FF', fontSize: '0.84rem', marginTop: '2px' }}>
                    {selectedProfile.designation} &bull; {selectedProfile.department}
                  </div>
                  <span
                    style={{
                      display: 'inline-block',
                      background: 'rgba(255, 255, 255, 0.2)',
                      padding: '2px 10px',
                      borderRadius: '12px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      marginTop: '6px',
                    }}
                  >
                    ✓ {selectedProfile.staffCategory}
                  </span>
                </div>
              </div>
              <button
                type="button"
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  color: '#FFFFFF',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                }}
                onClick={() => setSelectedProfile(null)}
              >
                &times;
              </button>
            </div>

            {/* Profile Content */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Introduction Bio */}
              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: '0.88rem', fontWeight: 800, color: '#1E1B4B' }}>
                  Professional Introduction
                </h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                  {selectedProfile.bio}
                </p>
              </div>

              {/* Grid of Key Info */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                  background: '#FAF8FE',
                  border: '1px solid #F1E8FD',
                  borderRadius: '12px',
                  padding: '16px',
                }}
              >
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Main Subject / Area
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.subject}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Qualification
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.qualification}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Specialization &amp; Expertise
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.expertise}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Professional Experience
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.experience}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Languages Known
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.languages.join(', ')}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Availability &amp; Mode
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.availability} &bull; {selectedProfile.mode} Mode
                  </span>
                </div>
                {selectedProfile.officialEmail && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                      Official Institutional Email (Staff Contact)
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                      <code>{selectedProfile.officialEmail}</code>
                    </span>
                  </div>
                )}
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#7C18D4' }}>
                    Academic Recognition
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1E293B' }}>
                    {selectedProfile.achievements}
                  </span>
                </div>
              </div>

              {/* Action Buttons inside Profile */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px' }}>
                <button
                  type="button"
                  style={{
                    padding: '8px 16px',
                    background: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => setSelectedProfile(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  style={{
                    padding: '8px 16px',
                    background: '#7C18D4',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    const prof = selectedProfile;
                    setSelectedProfile(null);
                    openChatWithStaff(prof);
                  }}
                >
                  💬 Send Message
                </button>
                <button
                  type="button"
                  style={{
                    padding: '8px 16px',
                    background: '#10B981',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    const prof = selectedProfile;
                    setSelectedProfile(null);
                    openMentorshipRequest(prof);
                  }}
                >
                  🤝 Request Mentorship
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════ */}
      {/* PRIVATE 1-TO-1 CHAT MODAL                                */}
      {/* ═════════════════════════════════════════════════════════ */}
      {chatRecipient && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999999,
            padding: '16px',
          }}
          onClick={() => setChatRecipient(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '560px',
              width: '100%',
              height: '560px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
              overflow: 'hidden',
              border: '1px solid #E9D5FF',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Chat Header */}
            <div
              style={{
                padding: '16px 20px',
                background: 'linear-gradient(135deg, #FAF5FF 0%, #F3E8FF 100%)',
                borderBottom: '1px solid #E9D5FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img
                  src={chatRecipient.avatar}
                  alt={chatRecipient.name}
                  style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/assets/student -icons.png.jpeg';
                  }}
                />
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#1E1B4B' }}>
                    {chatRecipient.name}
                  </h4>
                  <div style={{ fontSize: '0.74rem', color: '#6D28D9' }}>
                    {chatRecipient.designation} &bull; {chatRecipient.staffCategory}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setChatRecipient(null)}
              >
                &times;
              </button>
            </div>

            {/* Chat History Messages */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                background: '#FAF8FE',
              }}
            >
              {chatLoading ? (
                <div style={{ textAlign: 'center', color: '#94A3B8', marginTop: '40px' }}>
                  Loading conversation history...
                </div>
              ) : chatMessages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94A3B8', marginTop: '60px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>💬</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#475569' }}>
                    Start Collaboration with {chatRecipient.name}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94A3B8', marginTop: '4px' }}>
                    Send an academic doubt, pedagogy question, or technical request.
                  </div>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isMine = msg.senderRole === 'teacher' || msg.senderName.includes('Anitha');
                  return (
                    <div
                      key={msg.messageId}
                      style={{
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                        maxWidth: '80%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isMine ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          background: isMine
                            ? 'linear-gradient(135deg, #7C18D4 0%, #6817B8 100%)'
                            : '#FFFFFF',
                          color: isMine ? '#FFFFFF' : '#1E293B',
                          padding: '10px 14px',
                          borderRadius: isMine ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                          border: isMine ? 'none' : '1px solid #E2E8F0',
                          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
                          fontSize: '0.82rem',
                          lineHeight: 1.45,
                        }}
                      >
                        {msg.content}
                      </div>
                      <span style={{ fontSize: '0.68rem', color: '#94A3B8', marginTop: '3px' }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={handleSendMessage}
              style={{
                padding: '14px 18px',
                background: '#FFFFFF',
                borderTop: '1px solid #E9D5FF',
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                placeholder={`Message ${chatRecipient.name}...`}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  border: '1.5px solid #DDD6FE',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  outline: 'none',
                }}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button
                type="submit"
                style={{
                  padding: '10px 18px',
                  background: '#7C18D4',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  opacity: chatSending ? 0.7 : 1,
                }}
                disabled={chatSending}
              >
                {chatSending ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════ */}
      {/* PEER MENTORSHIP / DOUBT REQUEST MODAL                    */}
      {/* ═════════════════════════════════════════════════════════ */}
      {mentorshipTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999999,
            padding: '16px',
          }}
          onClick={() => setMentorshipTarget(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
              border: '1px solid #E9D5FF',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#1E1B4B' }}>
                  🤝 Request Peer Mentorship / Doubt Clarification
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Colleague: <strong>{mentorshipTarget.name}</strong> ({mentorshipTarget.staffCategory})
                </p>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setMentorshipTarget(null)}>
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitPeerRequest} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className={styles.formLabel}>Subject or Area of Expertise</label>
                <input
                  type="text"
                  className={styles.formInput}
                  value={peerSubject}
                  onChange={(e) => setPeerSubject(e.target.value)}
                  placeholder="e.g. Python Asyncio, Discrete Math, Mechanical CAD"
                  required
                />
              </div>

              <div>
                <label className={styles.formLabel}>Doubt or Problem Title</label>
                <input
                  type="text"
                  className={styles.formInput}
                  value={doubtProblem}
                  onChange={(e) => setDoubtProblem(e.target.value)}
                  placeholder="e.g. Pedagogy tips for explaining Recursive Graph Algorithms"
                  required
                />
              </div>

              <div>
                <label className={styles.formLabel}>Short Description &amp; Context</label>
                <textarea
                  className={styles.formTextarea}
                  rows={3}
                  value={doubtDesc}
                  onChange={(e) => setDoubtDesc(e.target.value)}
                  placeholder="Provide brief details on what assistance or discussion you would like..."
                />
              </div>

              <div>
                <label className={styles.formLabel}>Preferred Meeting Time</label>
                <input
                  type="text"
                  className={styles.formInput}
                  value={doubtMeetingTime}
                  onChange={(e) => setDoubtMeetingTime(e.target.value)}
                  placeholder="e.g. Weekdays 5:00 PM – 6:00 PM, or Saturday morning"
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  style={{
                    padding: '8px 16px',
                    background: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => setMentorshipTarget(null)}
                  disabled={peerSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 18px',
                    background: '#10B981',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                  disabled={peerSubmitting}
                >
                  {peerSubmitting ? 'Submitting Request...' : 'Submit Mentorship Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════ */}
      {/* PEER COLLABORATION REQUESTS STATUS MODAL                  */}
      {/* ═════════════════════════════════════════════════════════ */}
      {showPeerRequestsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999999,
            padding: '16px',
          }}
          onClick={() => setShowPeerRequestsModal(false)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
              border: '1px solid #E9D5FF',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#1E1B4B' }}>
                  📋 My Peer Collaboration &amp; Doubt Requests
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Track requests submitted to colleagues or incoming peer consultation requests
                </p>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setShowPeerRequestsModal(false)}>
                &times;
              </button>
            </div>

            {peerRequestsLoading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                Loading collaboration requests...
              </div>
            ) : peerRequests.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>🤝</div>
                <h4 className={styles.emptyTitle}>No Collaboration Requests Yet</h4>
                <p className={styles.emptyText}>
                  Use the Staff Directory to discover colleagues and request academic assistance.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {peerRequests.map((pr) => {
                  let badgeColor = '#FEF3C7';
                  let textColor = '#B45309';
                  if (pr.status === 'Accepted') {
                    badgeColor = '#DCFCE7';
                    textColor = '#15803D';
                  } else if (pr.status === 'Rejected') {
                    badgeColor = '#FEE2E2';
                    textColor = '#DC2626';
                  }

                  return (
                    <div
                      key={pr.requestId}
                      style={{
                        background: '#FAF8FE',
                        border: '1px solid #E9D5FF',
                        borderRadius: '12px',
                        padding: '14px 16px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong>{pr.doubtProblem}</strong>
                          <div style={{ fontSize: '0.76rem', color: '#6D28D9', marginTop: '2px' }}>
                            Subject: {pr.subject} &bull; With: {pr.targetStaffName}
                          </div>
                        </div>
                        <span
                          style={{
                            background: badgeColor,
                            color: textColor,
                            padding: '3px 10px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                          }}
                        >
                          ● {pr.status}
                        </span>
                      </div>
                      {pr.description && (
                        <p style={{ margin: '8px 0 4px', fontSize: '0.78rem', color: '#475569' }}>
                          &ldquo;{pr.description}&rdquo;
                        </p>
                      )}
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '6px' }}>
                        Preferred Time: <strong>{pr.preferredMeetingTime}</strong>
                      </div>
                      {pr.responseMessage && (
                        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', padding: '8px 10px', borderRadius: '8px', fontSize: '0.76rem', marginTop: '8px', color: '#15803D' }}>
                          Colleague Response: {pr.responseMessage}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════ */}
      {/* ACTION RESPOND MODAL (STUDENT REQUESTS)                  */}
      {/* ═════════════════════════════════════════════════════════ */}
      {selectedReq && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999999,
            padding: '16px',
          }}
          onClick={() => setSelectedReq(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              padding: '24px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 800, color: '#1E1B4B' }}>
              Respond to Student Request
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#64748B' }}>
              Student: <strong>{selectedReq.studentName}</strong> &bull; Subject: <strong>{selectedReq.subject}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
              <div>
                <label className={styles.formLabel}>Google Meet / Live Video Link</label>
                <input
                  type="url"
                  className={styles.formInput}
                  placeholder="https://meet.google.com/xyz-uvw-rst"
                  value={meetUrlInput}
                  onChange={(e) => setMeetUrlInput(e.target.value)}
                />
              </div>
              <div>
                <label className={styles.formLabel}>Response Note for Student</label>
                <textarea
                  className={styles.formTextarea}
                  placeholder="e.g. Accepted! Please review chapter 4 before our call."
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={styles.btnCancel}
                onClick={() => setSelectedReq(null)}
                disabled={actionLoading}
              >
                Close
              </button>
              <button
                type="button"
                style={{ background: '#FEE2E2', color: '#DC2626', border: '1px solid #FCA5A5', padding: '8px 14px', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                onClick={() => handleUpdateStatus('Rejected')}
                disabled={actionLoading}
              >
                Reject Request
              </button>
              <button
                type="button"
                className={styles.btnRequest}
                style={{ width: 'auto', padding: '8px 16px' }}
                onClick={() => handleUpdateStatus('Accepted')}
                disabled={actionLoading}
              >
                Accept &amp; Attach Meet Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
