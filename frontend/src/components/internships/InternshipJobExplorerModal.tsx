import React, { useState, useEffect, useCallback, useMemo } from 'react';
import styles from './InternshipJobExplorerModal.module.css';
import {
  studentService,
  OpportunityItem,
  OpportunityApplicationItem,
  StudentResumeItem,
  CompanyItem,
  OpportunityFilterParams,
} from '../../services/studentService';

interface InternshipJobExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'explore' | 'tamilnadu' | 'recommended' | 'tracker' | 'resumes' | 'employers';

const OPPORTUNITY_TYPES = [
  { key: '', label: 'All Opportunities' },
  { key: 'Internship', label: 'Internships', count: '540+' },
  { key: 'Full-Time Job', label: 'Full-Time Jobs', count: '260+' },
  { key: 'Part-Time', label: 'Part-Time Roles', count: '80+' },
  { key: 'Apprenticeship', label: 'Apprenticeships (NATS/NAPS)', count: '150+' },
  { key: 'Government / PSU', label: 'Govt & PSU Recruitment', count: '60+' },
  { key: 'Remote / WFH', label: 'Remote / WFH', count: '100+' },
];

const TN_DISTRICTS = [
  'All Districts',
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Tiruppur',
  'Erode',
  'Vellore',
  'Krishnagiri / Hosur',
  'Thanjavur',
  'Tirunelveli',
  'Kanchipuram',
  'Dindigul',
  'Tuticorin',
  'Cuddalore',
];

const DEPARTMENTS = [
  'All Departments',
  'CSE',
  'IT',
  'AI & Data Science',
  'ECE',
  'EEE',
  'Mechanical',
  'Mechatronics & Robotics',
  'Civil',
  'Automobile',
  'Design',
  'Business / Finance',
];

export const InternshipJobExplorerModal: React.FC<InternshipJobExplorerModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('explore');

  // Search & Filtering States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [locationScope, setLocationScope] = useState('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedWorkMode, setSelectedWorkMode] = useState('');
  const [selectedCompensation, setSelectedCompensation] = useState('');
  const [isFresherOnly, setIsFresherOnly] = useState(false);
  const [sortBy, setSortBy] = useState('tamil_nadu_first');
  const [currentPage, setCurrentPage] = useState(1);

  // Data States
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [totalOpportunities, setTotalOpportunities] = useState(1190);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Recommendations Data
  const [recommendedData, setRecommendedData] = useState<{
    recommendedInternships: OpportunityItem[];
    fresherJobs: OpportunityItem[];
    departmentOpportunities: OpportunityItem[];
    paidInternships: OpportunityItem[];
    remoteOpportunities: OpportunityItem[];
    closingSoon: OpportunityItem[];
  } | null>(null);

  // Applications Tracker Data
  const [applications, setApplications] = useState<OpportunityApplicationItem[]>([]);
  const [applicationStatusFilter, setApplicationStatusFilter] = useState('');
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});

  // Resumes Data
  const [resumes, setResumes] = useState<StudentResumeItem[]>([]);
  const [newResumeHeadline, setNewResumeHeadline] = useState('');
  const [isUploadingResume, setIsUploadingResume] = useState(false);

  // Employers Data
  const [companies, setCompanies] = useState<CompanyItem[]>([]);

  // Selected Opportunity for Detail Modal
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);

  // Add-to-Tracker Dialog State
  const [trackDialogOpp, setTrackDialogOpp] = useState<OpportunityItem | null>(null);
  const [trackStatus, setTrackStatus] = useState<'Saved' | 'Ready to Apply' | 'Applied'>('Applied');
  const [trackNotes, setTrackNotes] = useState('');
  const [trackInterviewDate, setTrackInterviewDate] = useState('');
  const [isSubmittingTrack, setIsSubmittingTrack] = useState(false);

  // Quick Inline Notes Update
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [tempNotes, setTempNotes] = useState('');

  // Toast Notification Message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Fetch Opportunities for Explore Tab
  const fetchOpportunities = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: OpportunityFilterParams = {
        search: searchQuery.trim(),
        type: selectedType,
        locationScope,
        district: selectedDistrict && selectedDistrict !== 'All Districts' ? selectedDistrict : '',
        department: selectedDepartment && selectedDepartment !== 'All Departments' ? selectedDepartment : '',
        workMode: selectedWorkMode,
        compensation: selectedCompensation,
        isFresher: isFresherOnly ? 'true' : '',
        sortBy,
        page: currentPage,
        limit: 18,
      };

      const res = await studentService.getOpportunities(params);
      if (res && res.success) {
        setOpportunities(res.opportunities || []);
        setTotalOpportunities(res.total || 0);
        setTotalPages(res.totalPages || 1);
      }
    } catch (e) {
      console.error('Failed to fetch opportunities:', e);
    } finally {
      setIsLoading(false);
    }
  }, [
    searchQuery,
    selectedType,
    locationScope,
    selectedDistrict,
    selectedDepartment,
    selectedWorkMode,
    selectedCompensation,
    isFresherOnly,
    sortBy,
    currentPage,
  ]);

  // 2. Fetch Applications
  const fetchApplications = useCallback(async () => {
    try {
      const res = await studentService.getStudentApplications(applicationStatusFilter);
      if (res && res.success) {
        setApplications(res.applications || []);
        setStatusCounts(res.statusCounts || {});
      }
    } catch (e) {
      console.error('Failed to fetch applications:', e);
    }
  }, [applicationStatusFilter]);

  // 3. Fetch Resumes
  const fetchResumes = useCallback(async () => {
    try {
      const list = await studentService.getStudentResumes();
      setResumes(list);
    } catch (e) {
      console.error('Failed to fetch resumes:', e);
    }
  }, []);

  // 4. Fetch Companies
  const fetchCompanies = useCallback(async () => {
    try {
      const list = await studentService.getCompanies();
      setCompanies(list);
    } catch (e) {
      console.error('Failed to fetch companies:', e);
    }
  }, []);

  // 5. Fetch Recommendations
  const fetchRecommendations = useCallback(async () => {
    try {
      const data = await studentService.getRecommendedOpportunities();
      setRecommendedData(data);
    } catch (e) {
      console.error('Failed to fetch recommendations:', e);
    }
  }, []);

  // Initial Data Load & Tab Changes
  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'explore' || activeTab === 'tamilnadu') {
      fetchOpportunities();
    } else if (activeTab === 'recommended') {
      if (!recommendedData) fetchRecommendations();
    } else if (activeTab === 'tracker') {
      fetchApplications();
    } else if (activeTab === 'resumes') {
      fetchResumes();
    } else if (activeTab === 'employers') {
      if (companies.length === 0) fetchCompanies();
    }
  }, [isOpen, activeTab, fetchOpportunities, fetchApplications, fetchResumes, fetchCompanies, fetchRecommendations, recommendedData, companies.length]);

  // Keyboard navigation & lock body scroll
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedOpportunity) setSelectedOpportunity(null);
        else if (trackDialogOpp) setTrackDialogOpp(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose, selectedOpportunity, trackDialogOpp]);

  // Toggle Save Bookmark
  const handleToggleSave = async (opp: OpportunityItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await studentService.toggleSaveOpportunity(opp.opportunityId || opp._id);
      if (res && res.success) {
        showToast(res.isSaved ? 'Opportunity saved to your profile! ⭐' : 'Removed from saved opportunities.');
        // Update local state
        setOpportunities((prev) =>
          prev.map((o) =>
            o.opportunityId === opp.opportunityId || o._id === opp._id ? { ...o, isSaved: res.isSaved } : o
          )
        );
        if (selectedOpportunity && (selectedOpportunity.opportunityId === opp.opportunityId || selectedOpportunity._id === opp._id)) {
          setSelectedOpportunity({ ...selectedOpportunity, isSaved: res.isSaved });
        }
      }
    } catch (e) {
      console.error('Failed to toggle save:', e);
    }
  };

  // Open Application Tracking Dialog
  const handleOpenTrackDialog = (opp: OpportunityItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setTrackDialogOpp(opp);
    setTrackStatus('Applied');
    setTrackNotes('');
    setTrackInterviewDate('');
  };

  // Submit Application Track Record
  const handleSubmitTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackDialogOpp) return;
    setIsSubmittingTrack(true);
    try {
      const defaultResume = resumes.find((r) => r.isDefault);
      const res = await studentService.trackOpportunityApplication({
        opportunityId: trackDialogOpp.opportunityId || trackDialogOpp._id,
        status: trackStatus,
        studentNotes: trackNotes,
        resumeUsedTitle: defaultResume ? defaultResume.fileName : 'Primary Technical Resume',
        interviewDate: trackInterviewDate || undefined,
      });

      if (res && res.success) {
        showToast('Application tracked successfully in My Applications! 📋');
        setTrackDialogOpp(null);
        // Refresh opportunities state
        setOpportunities((prev) =>
          prev.map((o) =>
            o.opportunityId === trackDialogOpp.opportunityId || o._id === trackDialogOpp._id
              ? { ...o, isApplied: true, applicationStatus: trackStatus }
              : o
          )
        );
        if (selectedOpportunity) {
          setSelectedOpportunity({ ...selectedOpportunity, isApplied: true, applicationStatus: trackStatus });
        }
        fetchApplications();
      }
    } catch (err) {
      console.error('Failed to track application:', err);
      showToast('Error recording application.');
    } finally {
      setIsSubmittingTrack(false);
    }
  };

  // Update Status in Tracker Tab
  const handleUpdateAppStatus = async (appId: string, newStatus: string) => {
    try {
      const res = await studentService.updateStudentApplication(appId, { status: newStatus });
      if (res && res.success) {
        showToast(`Status updated to ${newStatus} ✓`);
        fetchApplications();
      }
    } catch (e) {
      console.error('Failed to update status:', e);
    }
  };

  // Save Inline Notes
  const handleSaveInlineNotes = async (appId: string) => {
    try {
      const res = await studentService.updateStudentApplication(appId, { studentNotes: tempNotes });
      if (res && res.success) {
        showToast('Notes updated successfully!');
        setEditingNotesId(null);
        fetchApplications();
      }
    } catch (e) {
      console.error('Failed to update notes:', e);
    }
  };

  // Upload Resume
  const handleUploadResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingResume(true);
    try {
      const res = await studentService.uploadStudentResume({
        fileName: file.name,
        headline: newResumeHeadline.trim() || 'Verified Student Technical Resume',
        fileSize: file.size,
      });

      if (res && res.success) {
        showToast('Resume uploaded and set as active default! 📄');
        setNewResumeHeadline('');
        fetchResumes();
      }
    } catch (err) {
      console.error('Failed to upload resume:', err);
      showToast('Error uploading resume.');
    } finally {
      setIsUploadingResume(false);
    }
  };

  // Delete Resume
  const handleDeleteResume = async (resumeId: string) => {
    if (!window.confirm('Are you sure you want to remove this resume record?')) return;
    try {
      await studentService.deleteStudentResume(resumeId);
      showToast('Resume removed.');
      fetchResumes();
    } catch (e) {
      console.error('Failed to delete resume:', e);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedType('');
    setLocationScope('ALL');
    setSelectedDistrict('');
    setSelectedDepartment('');
    setSelectedWorkMode('');
    setSelectedCompensation('');
    setIsFresherOnly(false);
    setSortBy('tamil_nadu_first');
    setCurrentPage(1);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>💼</div>
            <div className={styles.headerText}>
              <div className={styles.headerTitleRow}>
                <h2 className={styles.headerTitle}>ELARIS Internship & Job Opportunities</h2>
                <span className={styles.countBadge}>1,190+ Verified Records</span>
                <span className={styles.tnPriorityHighlight}>🏛️ Tamil Nadu Priority Active</span>
              </div>
              <p className={styles.headerSubtitle}>
                Discover internships, fresher engineering roles, apprenticeships (NATS/NAPS), and placement opportunities with verified application portals
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div
            style={{
              position: 'absolute',
              top: '72px',
              right: '24px',
              zIndex: 100010,
              background: '#10B981',
              color: '#FFFFFF',
              padding: '10px 18px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.84rem',
              boxShadow: '0 8px 20px rgba(16, 185, 129, 0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'explore' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('explore')}
          >
            <span>🏢 Explore Opportunities</span>
            <span className={styles.tabBadge}>{totalOpportunities}</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'tamilnadu' ? styles.activeTab : ''}`}
            onClick={() => {
              setActiveTab('tamilnadu');
              setLocationScope('TAMIL_NADU');
            }}
          >
            <span>🏛️ Tamil Nadu First</span>
            <span className={styles.tabBadge}>880+ Openings</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'recommended' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('recommended')}
          >
            <span>🎯 Recommended For You</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'tracker' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('tracker')}
          >
            <span>📑 My Applications</span>
            {applications.length > 0 && <span className={styles.tabBadge}>{applications.length}</span>}
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'resumes' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('resumes')}
          >
            <span>📄 My Resumes & Documents</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'employers' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('employers')}
          >
            <span>🏢 Verified Employers</span>
            <span className={styles.tabBadge}>30+</span>
          </button>
        </div>

        {/* Content Container with Smooth Vertical Scrolling */}
        <div className={styles.contentArea}>
          {/* ─────────────────────────────────────────────────────────────
              TAB 1: EXPLORE OPPORTUNITIES
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'explore' && (
            <div>
              {/* Search & Filter Bar */}
              <div className={styles.searchFilterSection}>
                <div className={styles.searchBarRow}>
                  <div className={styles.searchInputWrapper}>
                    <span className={styles.searchIcon}>🔍</span>
                    <input
                      type="text"
                      className={styles.searchInput}
                      placeholder="Search roles, companies (Zoho, Freshworks, TVS, L&T, BHEL), skills (React, Python, CAD), or locations..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className={styles.clearBtn}
                        onClick={() => {
                          setSearchQuery('');
                          setCurrentPage(1);
                        }}
                      >
                        &times;
                      </button>
                    )}
                  </div>

                  <select
                    className={styles.sortSelect}
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="tamil_nadu_first">🏛️ Tamil Nadu First (Default)</option>
                    <option value="recent">🕒 Recently Added</option>
                    <option value="deadline">⏳ Deadline: Approaching Soon</option>
                    <option value="vacancies">👥 Most Vacancies</option>
                    <option value="remote">💻 Remote / WFH First</option>
                  </select>
                </div>

                {/* Opportunity Type Filter Chips */}
                <div className={styles.chipsContainer}>
                  <div className={styles.chipsRow}>
                    {OPPORTUNITY_TYPES.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        className={`${styles.chip} ${selectedType === t.key ? styles.activeChip : ''}`}
                        onClick={() => {
                          setSelectedType(t.key);
                          setCurrentPage(1);
                        }}
                      >
                        <span>{t.label}</span>
                        {t.count && <span className={styles.chipBadge}>{t.count}</span>}
                      </button>
                    ))}
                  </div>

                  {/* Location Scope Chips */}
                  <div className={styles.chipsRow}>
                    <button
                      type="button"
                      className={`${styles.chip} ${locationScope === 'ALL' ? styles.activeChip : ''}`}
                      onClick={() => {
                        setLocationScope('ALL');
                        setCurrentPage(1);
                      }}
                    >
                      <span>🌐 All Locations (Pan-India & Global)</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.chip} ${locationScope === 'TAMIL_NADU' ? styles.activeChip : ''}`}
                      onClick={() => {
                        setLocationScope('TAMIL_NADU');
                        setCurrentPage(1);
                      }}
                    >
                      <span>🏛️ Tamil Nadu (Chennai, CBE, Madurai, Salem, Hosur)</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.chip} ${locationScope === 'PAN_INDIA' ? styles.activeChip : ''}`}
                      onClick={() => {
                        setLocationScope('PAN_INDIA');
                        setCurrentPage(1);
                      }}
                    >
                      <span>🇮🇳 Pan-India Openings</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.chip} ${locationScope === 'OTHER_STATES' ? styles.activeChip : ''}`}
                      onClick={() => {
                        setLocationScope('OTHER_STATES');
                        setCurrentPage(1);
                      }}
                    >
                      <span>🏙️ Other States (KA, KL, TS, AP, MH)</span>
                    </button>
                  </div>
                </div>

                {/* Secondary Dropdown Filter Row */}
                <div className={styles.filterRow}>
                  <select
                    className={styles.filterSelect}
                    value={selectedDistrict}
                    onChange={(e) => {
                      setSelectedDistrict(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    {TN_DISTRICTS.map((d) => (
                      <option key={d} value={d === 'All Districts' ? '' : d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    className={styles.filterSelect}
                    value={selectedDepartment}
                    onChange={(e) => {
                      setSelectedDepartment(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept === 'All Departments' ? '' : dept}>
                        {dept}
                      </option>
                    ))}
                  </select>

                  <select
                    className={styles.filterSelect}
                    value={selectedWorkMode}
                    onChange={(e) => {
                      setSelectedWorkMode(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="">All Work Modes</option>
                    <option value="On-site">🏢 On-site Only</option>
                    <option value="Remote">💻 100% Remote / WFH</option>
                    <option value="Hybrid">🔄 Hybrid</option>
                  </select>

                  <select
                    className={styles.filterSelect}
                    value={selectedCompensation}
                    onChange={(e) => {
                      setSelectedCompensation(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="">All Compensation</option>
                    <option value="Paid">💰 Paid / Stipend Provided</option>
                    <option value="Standard Stipend">📜 Standard NATS / NAPS Stipend</option>
                  </select>

                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={isFresherOnly}
                      onChange={(e) => {
                        setIsFresherOnly(e.target.checked);
                        setCurrentPage(1);
                      }}
                    />
                    <span>Fresher Friendly (0 Exp)</span>
                  </label>

                  <button type="button" className={styles.resetBtn} onClick={handleResetFilters}>
                    ↺ Reset Filters
                  </button>
                </div>
              </div>

              {/* Results Meta */}
              <div className={styles.resultsMetaBar}>
                <div>
                  Showing <span className={styles.resultsCount}>{opportunities.length}</span> of{' '}
                  <span className={styles.resultsCount}>{totalOpportunities}</span> opportunities
                  {locationScope === 'TAMIL_NADU' && ' in Tamil Nadu'}
                </div>
                <div>Page {currentPage} of {totalPages}</div>
              </div>

              {/* Opportunities Grid */}
              {isLoading ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#7C18D4' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>⏳</div>
                  <strong>Loading opportunities from MongoDB...</strong>
                </div>
              ) : opportunities.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', background: '#FFFFFF', borderRadius: '16px' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🔍</div>
                  <h4 style={{ margin: '0 0 6px', color: '#1E293B' }}>No opportunities found</h4>
                  <p style={{ color: '#64748B', fontSize: '0.85rem' }}>
                    Try broadening your search keywords or resetting district and department filters.
                  </p>
                  <button type="button" className={styles.viewBtn} style={{ maxWidth: '180px', margin: '14px auto 0' }} onClick={handleResetFilters}>
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className={styles.opportunitiesGrid}>
                  {opportunities.map((opp) => (
                    <div
                      key={opp.opportunityId || opp._id}
                      className={styles.opportunityCard}
                      onClick={() => setSelectedOpportunity(opp)}
                    >
                      <div className={styles.cardHeader}>
                        {opp.companyLogo ? (
                          <img
                            src={opp.companyLogo}
                            alt={opp.companyName}
                            className={styles.companyLogo}
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className={styles.companyLogoFallback}>
                            {(opp.companyName || 'E').charAt(0)}
                          </div>
                        )}
                        <div className={styles.headerInfo}>
                          <div className={styles.companyName}>{opp.companyName || opp.company}</div>
                          <h4 className={styles.opportunityTitle}>{opp.title || opp.role}</h4>
                        </div>
                      </div>

                      {/* Badges Row */}
                      <div className={styles.badgesRow}>
                        {opp.isTamilNaduPriority && (
                          <span className={styles.tnBadge}>🏛️ Tamil Nadu</span>
                        )}
                        <span className={styles.typeBadge}>{opp.opportunityType}</span>
                        <span className={styles.modeBadge}>{opp.workMode}</span>
                        {opp.isFresherFriendly && (
                          <span className={styles.fresherBadge}>Fresher Friendly ✓</span>
                        )}
                      </div>

                      {/* Short Description */}
                      <p className={styles.cardDesc}>{opp.shortDescription}</p>

                      {/* Meta Details */}
                      <div className={styles.cardMeta}>
                        <div className={styles.metaRow}>
                          <span className={styles.metaKey}>📍 Location:</span>
                          <span className={styles.metaVal}>{opp.location}</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaKey}>💰 Package / Stipend:</span>
                          <span className={styles.compensationVal}>
                            {opp.stipendOrSalary || opp.stipend || opp.salaryRange || 'As per norms'}
                          </span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaKey}>⏳ Application Deadline:</span>
                          <span className={styles.metaVal}>{opp.applicationDeadline || opp.deadline || 'Rolling basis'}</span>
                        </div>
                        {opp.vacanciesCount && (
                          <div className={styles.metaRow}>
                            <span className={styles.metaKey}>👥 Open Vacancies:</span>
                            <span className={styles.metaVal}>{opp.vacanciesCount} seats</span>
                          </div>
                        )}
                      </div>

                      {/* Skills Tags */}
                      <div className={styles.skillsRow}>
                        {(opp.requiredSkills || opp.skills || []).slice(0, 3).map((s, idx) => (
                          <span key={idx} className={styles.skillPill}>
                            {s}
                          </span>
                        ))}
                        {(opp.requiredSkills || opp.skills || []).length > 3 && (
                          <span className={styles.skillMore}>
                            +{(opp.requiredSkills || opp.skills || []).length - 3} more
                          </span>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={styles.viewBtn}
                          onClick={() => setSelectedOpportunity(opp)}
                        >
                          View Details &rarr;
                        </button>

                        <button
                          type="button"
                          className={`${styles.saveBtn} ${opp.isSaved ? styles.savedActive : ''}`}
                          title={opp.isSaved ? 'Saved to profile' : 'Save opportunity'}
                          onClick={(e) => handleToggleSave(opp, e)}
                        >
                          {opp.isSaved ? '★' : '☆'}
                        </button>

                        {opp.isApplied ? (
                          <span className={styles.trackedPill}>
                            ✓ {opp.applicationStatus || 'Applied'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={styles.trackBtn}
                            onClick={(e) => handleOpenTrackDialog(opp, e)}
                            title="Add to My Applications Tracker"
                          >
                            + Track
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className={styles.paginationRow}>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={currentPage === 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      document.querySelector(`.${styles.contentArea}`)?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    &larr; Previous Page
                  </button>

                  <span className={styles.pageInfo}>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={currentPage >= totalPages}
                    onClick={() => {
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                      document.querySelector(`.${styles.contentArea}`)?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Next Page &rarr;
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 2: TAMIL NADU FIRST SPOTLIGHT
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'tamilnadu' && (
            <div>
              {/* Hero Banner */}
              <div className={styles.tnHeroBanner}>
                <div className={styles.tnHeroLeft}>
                  <h3 className={styles.tnHeroTitle}>
                    <span>🏛️ Tamil Nadu Student Employment & Internship Hub</span>
                  </h3>
                  <p className={styles.tnHeroSub}>
                    Direct career openings across Chennai, Coimbatore, Madurai, Trichy, Salem, Tiruppur, Erode, Hosur, and Vellore with premier tech enterprises, core manufacturing industries, and Tamil Nadu e-Governance Agency (TNeGA).
                  </p>
                  <div className={styles.tnHeroStats}>
                    <div className={styles.tnStatItem}>
                      <div className={styles.tnStatNum}>880+</div>
                      <div className={styles.tnStatLabel}>Tamil Nadu Opportunities</div>
                    </div>
                    <div className={styles.tnStatItem}>
                      <div className={styles.tnStatNum}>16+</div>
                      <div className={styles.tnStatLabel}>Districts Covered</div>
                    </div>
                    <div className={styles.tnStatItem}>
                      <div className={styles.tnStatNum}>100%</div>
                      <div className={styles.tnStatLabel}>Verified Employer Portals</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* District Quick Filter Row */}
              <div className={styles.districtSelectorRow}>
                <div className={styles.districtSelectorTitle}>Filter by Tamil Nadu Industrial Zone & District:</div>
                <div className={styles.chipsRow}>
                  {TN_DISTRICTS.map((dist) => (
                    <button
                      key={dist}
                      type="button"
                      className={`${styles.chip} ${(selectedDistrict === dist || (dist === 'All Districts' && !selectedDistrict)) ? styles.activeChip : ''}`}
                      onClick={() => {
                        setSelectedDistrict(dist === 'All Districts' ? '' : dist);
                        setCurrentPage(1);
                      }}
                    >
                      {dist}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reusable Opportunities Grid for TN */}
              <div className={styles.opportunitiesGrid}>
                {opportunities
                  .filter((o) => o.isTamilNaduPriority || o.state === 'Tamil Nadu')
                  .map((opp) => (
                    <div
                      key={opp.opportunityId || opp._id}
                      className={styles.opportunityCard}
                      onClick={() => setSelectedOpportunity(opp)}
                    >
                      <div className={styles.cardHeader}>
                        {opp.companyLogo ? (
                          <img
                            src={opp.companyLogo}
                            alt={opp.companyName}
                            className={styles.companyLogo}
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className={styles.companyLogoFallback}>
                            {(opp.companyName || 'E').charAt(0)}
                          </div>
                        )}
                        <div className={styles.headerInfo}>
                          <div className={styles.companyName}>{opp.companyName || opp.company}</div>
                          <h4 className={styles.opportunityTitle}>{opp.title || opp.role}</h4>
                        </div>
                      </div>

                      <div className={styles.badgesRow}>
                        <span className={styles.tnBadge}>📍 {opp.district || 'Tamil Nadu'}</span>
                        <span className={styles.typeBadge}>{opp.opportunityType}</span>
                        <span className={styles.modeBadge}>{opp.workMode}</span>
                        {opp.isFresherFriendly && (
                          <span className={styles.fresherBadge}>Fresher Friendly ✓</span>
                        )}
                      </div>

                      <p className={styles.cardDesc}>{opp.shortDescription}</p>

                      <div className={styles.cardMeta}>
                        <div className={styles.metaRow}>
                          <span className={styles.metaKey}>📍 Campus / Hub:</span>
                          <span className={styles.metaVal}>{opp.location}</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaKey}>💰 Monthly Stipend / CTC:</span>
                          <span className={styles.compensationVal}>
                            {opp.stipendOrSalary || opp.stipend || opp.salaryRange}
                          </span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaKey}>⏳ Apply Before:</span>
                          <span className={styles.metaVal}>{opp.applicationDeadline || opp.deadline}</span>
                        </div>
                      </div>

                      <div className={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={styles.viewBtn}
                          onClick={() => setSelectedOpportunity(opp)}
                        >
                          View Details &rarr;
                        </button>
                        <button
                          type="button"
                          className={`${styles.saveBtn} ${opp.isSaved ? styles.savedActive : ''}`}
                          onClick={(e) => handleToggleSave(opp, e)}
                        >
                          {opp.isSaved ? '★' : '☆'}
                        </button>
                        {opp.isApplied ? (
                          <span className={styles.trackedPill}>
                            ✓ {opp.applicationStatus || 'Applied'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={styles.trackBtn}
                            onClick={(e) => handleOpenTrackDialog(opp, e)}
                          >
                            + Track
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 3: RECOMMENDED FOR YOU
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'recommended' && (
            <div className={styles.recContainer}>
              {recommendedData ? (
                <>
                  {/* Section 1: Recommended Internships */}
                  <div>
                    <div className={styles.recSectionHeader}>
                      <div className={styles.recTitleRow}>
                        <span style={{ fontSize: '1.4rem' }}>⭐</span>
                        <div>
                          <h4 className={styles.recSectionTitle}>Top Recommended Internships</h4>
                          <p className={styles.recSectionSub}>High-impact internship programs matching your academic background</p>
                        </div>
                      </div>
                    </div>
                    <div className={styles.recScrollRow}>
                      {(recommendedData.recommendedInternships || []).slice(0, 6).map((opp) => (
                        <div key={opp._id} className={styles.opportunityCard} onClick={() => setSelectedOpportunity(opp)}>
                          <div className={styles.cardHeader}>
                            <div className={styles.companyLogoFallback}>{(opp.companyName || 'E').charAt(0)}</div>
                            <div className={styles.headerInfo}>
                              <div className={styles.companyName}>{opp.companyName}</div>
                              <h5 className={styles.opportunityTitle}>{opp.title}</h5>
                            </div>
                          </div>
                          <div className={styles.badgesRow}>
                            <span className={styles.typeBadge}>{opp.opportunityType}</span>
                            <span className={styles.modeBadge}>{opp.workMode}</span>
                          </div>
                          <div className={styles.cardMeta}>
                            <div className={styles.metaRow}>
                              <span className={styles.metaKey}>Stipend:</span>
                              <span className={styles.compensationVal}>{opp.stipendOrSalary}</span>
                            </div>
                            <div className={styles.metaRow}>
                              <span className={styles.metaKey}>Location:</span>
                              <span className={styles.metaVal}>{opp.location}</span>
                            </div>
                          </div>
                          <button type="button" className={styles.viewBtn} style={{ marginTop: 'auto' }}>
                            View Role &rarr;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 2: Fresher & Entry-Level Jobs */}
                  <div>
                    <div className={styles.recSectionHeader}>
                      <div className={styles.recTitleRow}>
                        <span style={{ fontSize: '1.4rem' }}>🎓</span>
                        <div>
                          <h4 className={styles.recSectionTitle}>Fresher &amp; Graduate Trainee Roles (GET / Junior Engineer)</h4>
                          <p className={styles.recSectionSub}>Full-time campus &amp; off-campus positions with zero prior experience required</p>
                        </div>
                      </div>
                    </div>
                    <div className={styles.recScrollRow}>
                      {(recommendedData.fresherJobs || []).slice(0, 6).map((opp) => (
                        <div key={opp._id} className={styles.opportunityCard} onClick={() => setSelectedOpportunity(opp)}>
                          <div className={styles.cardHeader}>
                            <div className={styles.companyLogoFallback}>{(opp.companyName || 'E').charAt(0)}</div>
                            <div className={styles.headerInfo}>
                              <div className={styles.companyName}>{opp.companyName}</div>
                              <h5 className={styles.opportunityTitle}>{opp.title}</h5>
                            </div>
                          </div>
                          <div className={styles.badgesRow}>
                            <span className={styles.typeBadge}>Full-Time</span>
                            <span className={styles.fresherBadge}>0 Yrs Exp</span>
                          </div>
                          <div className={styles.cardMeta}>
                            <div className={styles.metaRow}>
                              <span className={styles.metaKey}>CTC:</span>
                              <span className={styles.compensationVal}>{opp.stipendOrSalary}</span>
                            </div>
                            <div className={styles.metaRow}>
                              <span className={styles.metaKey}>Location:</span>
                              <span className={styles.metaVal}>{opp.location}</span>
                            </div>
                          </div>
                          <button type="button" className={styles.viewBtn} style={{ marginTop: 'auto' }}>
                            View Role &rarr;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 3: Paid Internships */}
                  <div>
                    <div className={styles.recSectionHeader}>
                      <div className={styles.recTitleRow}>
                        <span style={{ fontSize: '1.4rem' }}>💰</span>
                        <div>
                          <h4 className={styles.recSectionTitle}>High Stipend Paid Internships</h4>
                          <p className={styles.recSectionSub}>Opportunities offering competitive compensation and pre-placement offers (PPO)</p>
                        </div>
                      </div>
                    </div>
                    <div className={styles.recScrollRow}>
                      {(recommendedData.paidInternships || []).slice(0, 6).map((opp) => (
                        <div key={opp._id} className={styles.opportunityCard} onClick={() => setSelectedOpportunity(opp)}>
                          <div className={styles.cardHeader}>
                            <div className={styles.companyLogoFallback}>{(opp.companyName || 'E').charAt(0)}</div>
                            <div className={styles.headerInfo}>
                              <div className={styles.companyName}>{opp.companyName}</div>
                              <h5 className={styles.opportunityTitle}>{opp.title}</h5>
                            </div>
                          </div>
                          <div className={styles.badgesRow}>
                            <span className={styles.typeBadge}>{opp.opportunityType}</span>
                            <span className={styles.modeBadge}>{opp.workMode}</span>
                          </div>
                          <div className={styles.cardMeta}>
                            <div className={styles.metaRow}>
                              <span className={styles.metaKey}>Monthly Stipend:</span>
                              <span className={styles.compensationVal}>{opp.stipendOrSalary}</span>
                            </div>
                          </div>
                          <button type="button" className={styles.viewBtn} style={{ marginTop: 'auto' }}>
                            View Role &rarr;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 4: Remote Opportunities */}
                  <div>
                    <div className={styles.recSectionHeader}>
                      <div className={styles.recTitleRow}>
                        <span style={{ fontSize: '1.4rem' }}>💻</span>
                        <div>
                          <h4 className={styles.recSectionTitle}>100% Remote &amp; Work-from-Home Roles</h4>
                          <p className={styles.recSectionSub}>Work flexibly from home across software, design, data analysis, and technical content</p>
                        </div>
                      </div>
                    </div>
                    <div className={styles.recScrollRow}>
                      {(recommendedData.remoteOpportunities || []).slice(0, 6).map((opp) => (
                        <div key={opp._id} className={styles.opportunityCard} onClick={() => setSelectedOpportunity(opp)}>
                          <div className={styles.cardHeader}>
                            <div className={styles.companyLogoFallback}>{(opp.companyName || 'E').charAt(0)}</div>
                            <div className={styles.headerInfo}>
                              <div className={styles.companyName}>{opp.companyName}</div>
                              <h5 className={styles.opportunityTitle}>{opp.title}</h5>
                            </div>
                          </div>
                          <div className={styles.badgesRow}>
                            <span className={styles.modeBadge}>100% Remote</span>
                            <span className={styles.typeBadge}>{opp.opportunityType}</span>
                          </div>
                          <div className={styles.cardMeta}>
                            <div className={styles.metaRow}>
                              <span className={styles.metaKey}>Stipend:</span>
                              <span className={styles.compensationVal}>{opp.stipendOrSalary}</span>
                            </div>
                          </div>
                          <button type="button" className={styles.viewBtn} style={{ marginTop: 'auto' }}>
                            View Role &rarr;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '50px 0', color: '#7C18D4' }}>
                  ⏳ Loading personalized opportunity recommendations...
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 4: MY APPLICATIONS TRACKER
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'tracker' && (
            <div>
              {/* Tracker Stats Row */}
              <div className={styles.trackerStatsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#EDE9FE', color: '#7C18D4' }}>📑</div>
                  <div>
                    <div className={styles.statNumber}>{applications.length}</div>
                    <div className={styles.statName}>Total Tracked</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#EFF6FF', color: '#2563EB' }}>📤</div>
                  <div>
                    <div className={styles.statNumber}>{statusCounts['Applied'] || 0}</div>
                    <div className={styles.statName}>Applied on Portal</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#FEF3C7', color: '#B45309' }}>👀</div>
                  <div>
                    <div className={styles.statNumber}>{statusCounts['Application Under Review'] || 0}</div>
                    <div className={styles.statName}>Under Review</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#FAF5FF', color: '#7C18D4' }}>🎙️</div>
                  <div>
                    <div className={styles.statNumber}>{statusCounts['Interview Scheduled'] || 0}</div>
                    <div className={styles.statName}>Interview Stage</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#D1FAE5', color: '#047857' }}>🎉</div>
                  <div>
                    <div className={styles.statNumber}>{statusCounts['Selected'] || 0}</div>
                    <div className={styles.statName}>Selected / Offers</div>
                  </div>
                </div>
              </div>

              {/* Status Filter Chips */}
              <div className={styles.chipsRow} style={{ marginBottom: '16px' }}>
                <button
                  type="button"
                  className={`${styles.chip} ${!applicationStatusFilter ? styles.activeChip : ''}`}
                  onClick={() => setApplicationStatusFilter('')}
                >
                  All Statuses ({applications.length})
                </button>
                {['Saved', 'Ready to Apply', 'Applied', 'Application Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`${styles.chip} ${applicationStatusFilter === st ? styles.activeChip : ''}`}
                    onClick={() => setApplicationStatusFilter(st)}
                  >
                    {st} ({statusCounts[st] || 0})
                  </button>
                ))}
              </div>

              {/* Applications List */}
              {applications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', background: '#FFFFFF', borderRadius: '16px' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📑</div>
                  <h4 style={{ margin: '0 0 6px', color: '#1E293B' }}>No tracked applications yet</h4>
                  <p style={{ color: '#64748B', fontSize: '0.85rem' }}>
                    When you view and apply to opportunities, click &quot;+ Track&quot; or &quot;Apply on Official Website&quot; to keep your applications organized here.
                  </p>
                  <button
                    type="button"
                    className={styles.viewBtn}
                    style={{ maxWidth: '220px', margin: '14px auto 0' }}
                    onClick={() => setActiveTab('explore')}
                  >
                    Browse Opportunities &rarr;
                  </button>
                </div>
              ) : (
                <div className={styles.trackerList}>
                  {applications.map((app) => (
                    <div key={app._id} className={styles.trackerCard}>
                      <div className={styles.trackerCardTop}>
                        <div className={styles.trackerOppInfo}>
                          <h4 className={styles.trackerTitle}>{app.opportunityTitle}</h4>
                          <div className={styles.trackerCompany}>{app.companyName}</div>
                        </div>

                        {/* Status Selector */}
                        <div>
                          <select
                            className={`${styles.trackerStatusSelect} ${
                              app.status === 'Applied'
                                ? styles.statusApplied
                                : app.status === 'Application Under Review'
                                ? styles.statusReview
                                : app.status === 'Shortlisted'
                                ? styles.statusShortlisted
                                : app.status === 'Interview Scheduled'
                                ? styles.statusInterview
                                : app.status === 'Selected'
                                ? styles.statusSelected
                                : app.status === 'Rejected'
                                ? styles.statusRejected
                                : styles.statusSaved
                            }`}
                            value={app.status}
                            onChange={(e) => handleUpdateAppStatus(app._id, e.target.value)}
                          >
                            <option value="Saved">⭐ Saved</option>
                            <option value="Ready to Apply">📝 Ready to Apply</option>
                            <option value="Applied">📤 Applied on Portal</option>
                            <option value="Application Under Review">👀 Application Under Review</option>
                            <option value="Shortlisted">✨ Shortlisted</option>
                            <option value="Interview Scheduled">🎙️ Interview Scheduled</option>
                            <option value="Selected">🎉 Selected / Offer Received</option>
                            <option value="Rejected">❌ Rejected</option>
                            <option value="Withdrawn">🚫 Withdrawn</option>
                          </select>
                        </div>
                      </div>

                      {/* Meta Row */}
                      <div className={styles.trackerMetaRow}>
                        <span><strong>Applied / Logged:</strong> {new Date(app.appliedDate || app.createdAt).toLocaleDateString()}</span>
                        {app.resumeUsedTitle && (
                          <span><strong>Resume Attached:</strong> 📄 {app.resumeUsedTitle}</span>
                        )}
                        {app.interviewDate && (
                          <span style={{ color: '#7C18D4', fontWeight: 700 }}>
                            🗓️ <strong>Interview Date:</strong> {new Date(app.interviewDate).toLocaleDateString()}
                          </span>
                        )}
                        {app.officialPortalUrl && (
                          <a
                            href={app.officialPortalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#2563EB', fontWeight: 600, textDecoration: 'none' }}
                          >
                            Official Career Portal ↗
                          </a>
                        )}
                      </div>

                      {/* Student Notes Editor */}
                      {editingNotesId === app._id ? (
                        <div className={styles.trackerNotesRow}>
                          <input
                            type="text"
                            className={styles.notesInput}
                            placeholder="Add your interview rounds, test score, or mentor feedback..."
                            value={tempNotes}
                            onChange={(e) => setTempNotes(e.target.value)}
                          />
                          <button
                            type="button"
                            className={styles.saveNotesBtn}
                            onClick={() => handleSaveInlineNotes(app._id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className={styles.dialogCancelBtn}
                            onClick={() => setEditingNotesId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: '#475569' }}>
                          <div>
                            <strong>Notes:</strong> {app.studentNotes || <em style={{ color: '#94A3B8' }}>No notes added yet</em>}
                          </div>
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#7C18D4', cursor: 'pointer', fontWeight: 600, fontSize: '0.76rem' }}
                            onClick={() => {
                              setEditingNotesId(app._id);
                              setTempNotes(app.studentNotes || '');
                            }}
                          >
                            ✏️ Edit Notes
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 5: MY RESUMES & DOCUMENTS
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'resumes' && (
            <div className={styles.resumeContainer}>
              {/* Left Column: Upload New Resume */}
              <div className={styles.resumeCardBox}>
                <h4 className={styles.resumeCardTitle}>Upload &amp; Manage Technical Resumes</h4>
                <p className={styles.resumeCardSub}>
                  Keep your updated technical CV ready for instant attachment when applying for verified internships and jobs.
                </p>

                <div className={styles.uploadDropArea}>
                  <div className={styles.uploadIcon}>📄</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Upload Resume (PDF Format)
                  </div>
                  <p style={{ fontSize: '0.76rem', color: '#64748B', margin: 0 }}>
                    Standard formats: PDF (Recommended, up to 10MB)
                  </p>

                  <input
                    type="text"
                    placeholder="Resume Headline (e.g. Full-Stack / Robotics CV 2026)"
                    className={styles.dialogInput}
                    style={{ width: '100%', maxWidth: '340px', marginTop: '6px' }}
                    value={newResumeHeadline}
                    onChange={(e) => setNewResumeHeadline(e.target.value)}
                  />

                  <label className={styles.uploadTriggerBtn} style={{ marginTop: '8px' }}>
                    {isUploadingResume ? 'Uploading...' : 'Select PDF File →'}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className={styles.uploadInput}
                      onChange={handleUploadResume}
                      disabled={isUploadingResume}
                    />
                  </label>
                </div>

                <div style={{ marginTop: '20px', background: '#F8FAFC', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ margin: '0 0 6px', fontSize: '0.82rem', color: '#1E293B' }}>💡 ELARIS Placement Tip:</h5>
                  <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748B', lineHeight: 1.5 }}>
                    For Tamil Nadu IT companies (Zoho, Freshworks), emphasize live project links and GitHub repositories. For core engineering (TVS, Ashok Leyland, TEAL), highlight mechanical design projects, CAD certifications, and hands-on laboratory workshops.
                  </p>
                </div>
              </div>

              {/* Right Column: Existing Resumes */}
              <div className={styles.resumeCardBox}>
                <h4 className={styles.resumeCardTitle}>Your Stored Resumes ({resumes.length})</h4>
                <p className={styles.resumeCardSub}>The default resume is automatically selected when submitting application trackers.</p>

                {resumes.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#94A3B8' }}>
                    No resumes uploaded yet. Upload your first PDF resume on the left!
                  </div>
                ) : (
                  <div>
                    {resumes.map((resItem) => (
                      <div key={resItem._id || resItem.resumeId} className={styles.resumeItem}>
                        <div className={styles.resumeItemLeft}>
                          <div className={styles.resumeFileIcon}>📄</div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span className={styles.resumeFileName}>{resItem.fileName}</span>
                              {resItem.isDefault && <span className={styles.defaultPill}>Active Default</span>}
                            </div>
                            <div className={styles.resumeItemMeta}>
                              {resItem.headline} &bull; {(resItem.fileSize / 1024).toFixed(0)} KB &bull; Uploaded {new Date(resItem.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            className={styles.dialogCancelBtn}
                            style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                            onClick={() => handleDeleteResume(resItem.resumeId || resItem._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 6: VERIFIED EMPLOYERS
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'employers' && (
            <div>
              <div style={{ marginBottom: '18px' }}>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.15rem', color: '#1E293B', fontWeight: 800 }}>
                  Verified Hiring Employers &amp; Institutional Recruitment Portals
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B' }}>
                  Explore 30+ leading private corporations, Tamil Nadu manufacturing giants, and Government Apprenticeship bodies offering genuine student placements
                </p>
              </div>

              <div className={styles.companiesGrid}>
                {companies.map((comp: any) => (
                  <div key={comp.companyId || comp._id} className={styles.companyProfileCard}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      {comp.logo ? (
                        <img
                          src={comp.logo}
                          alt={comp.companyName || comp.name}
                          style={{ width: '42px', height: '42px', borderRadius: '10px', objectFit: 'contain' }}
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className={styles.companyLogoFallback}>
                          {((comp.companyName || comp.name || 'C') as string).charAt(0)}
                        </div>
                      )}
                      <div>
                        <h4 style={{ margin: '0 0 2px', fontSize: '0.95rem', color: '#1E293B', fontWeight: 700 }}>
                          {comp.companyName || comp.name}
                        </h4>
                        <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{comp.industry}</div>
                      </div>
                    </div>

                    <p style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45, margin: '0 0 12px', flex: 1 }}>
                      {comp.description}
                    </p>

                    <div style={{ background: '#F8FAFC', padding: '8px 12px', borderRadius: '8px', fontSize: '0.74rem', color: '#334155', marginBottom: '12px' }}>
                      <strong>HQ &amp; Campuses:</strong> {comp.headquarters}
                      {(comp.operatingLocations || comp.tamilNaduLocations) && (comp.operatingLocations || comp.tamilNaduLocations).length > 0 && (
                        <div>
                          <strong>Operating Presence:</strong> {(comp.operatingLocations || comp.tamilNaduLocations).join(', ')}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '14px' }}>
                      {(comp.hiringDomains || []).map((h: string, i: number) => (
                        <span key={i} className={styles.skillPill}>
                          {h}
                        </span>
                      ))}
                    </div>

                    <a
                      href={comp.officialWebsite || comp.officialCareerUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.viewBtn}
                      style={{ textDecoration: 'none', textAlign: 'center', display: 'block' }}
                    >
                      Official Careers Portal ↗
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ─────────────────────────────────────────────────────────────
            FULL 22-FIELD OPPORTUNITY DETAIL MODAL
            ───────────────────────────────────────────────────────────── */}
        {selectedOpportunity && (
          <div className={styles.detailOverlay} onClick={() => setSelectedOpportunity(null)}>
            <div className={styles.detailBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.detailHeader}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                      {selectedOpportunity.companyName || selectedOpportunity.company} &bull; {selectedOpportunity.industry}
                    </span>
                    {selectedOpportunity.isTamilNaduPriority && (
                      <span className={styles.tnBadge} style={{ background: 'rgba(16, 185, 129, 0.25)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.4)' }}>
                        🏛️ Tamil Nadu Priority
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#FFFFFF', fontWeight: 800 }}>
                    {selectedOpportunity.title || selectedOpportunity.role}
                  </h3>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => setSelectedOpportunity(null)}
                >
                  &times;
                </button>
              </div>

              <div className={styles.detailBody}>
                {/* Section 1: Overview & Location */}
                <div className={styles.detailSection}>
                  <div className={styles.detailSectionHeading}>📌 Role Overview &amp; Location</div>
                  <div className={styles.detailGrid2}>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Opportunity Type</span>
                      <span className={styles.detailValue}>{selectedOpportunity.opportunityType}</span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Work Mode</span>
                      <span className={styles.detailValue}>{selectedOpportunity.workMode}</span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Location / Campus</span>
                      <span className={styles.detailValue}>{selectedOpportunity.location}</span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>State &amp; District</span>
                      <span className={styles.detailValue}>
                        {selectedOpportunity.district ? `${selectedOpportunity.district}, ` : ''}{selectedOpportunity.state}
                      </span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Package / Monthly Stipend</span>
                      <span className={styles.detailValue} style={{ color: '#059669', fontWeight: 800 }}>
                        {selectedOpportunity.stipendOrSalary || selectedOpportunity.stipend || selectedOpportunity.salaryRange || 'As per norms'}
                      </span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Duration / Contract</span>
                      <span className={styles.detailValue}>
                        {selectedOpportunity.internshipDuration || selectedOpportunity.workingHours || 'Full-Time / Regular'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section 2: Detailed Role Description */}
                <div className={styles.detailSection}>
                  <div className={styles.detailSectionHeading}>📖 Role Description &amp; Responsibilities</div>
                  <p style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.6, margin: '0 0 12px', whiteSpace: 'pre-line' }}>
                    {selectedOpportunity.detailedDescription || selectedOpportunity.shortDescription}
                  </p>

                  {selectedOpportunity.responsibilities && selectedOpportunity.responsibilities.length > 0 && (
                    <div>
                      <strong style={{ fontSize: '0.8rem', color: '#1E293B', display: 'block', marginBottom: '6px' }}>
                        Key Responsibilities:
                      </strong>
                      <ul className={styles.bulletList}>
                        {selectedOpportunity.responsibilities.map((r, idx) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Section 3: Eligibility & Qualifications */}
                <div className={styles.detailSection}>
                  <div className={styles.detailSectionHeading}>🎓 Eligibility Criteria</div>
                  <div className={styles.detailGrid2}>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Eligible Departments</span>
                      <span className={styles.detailValue}>
                        {(selectedOpportunity.requiredDepartments || []).join(', ') || 'Any Technical Department'}
                      </span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Eligible Degrees</span>
                      <span className={styles.detailValue}>
                        {(selectedOpportunity.eligibleDegrees || []).join(', ') || 'B.E. / B.Tech / Diploma / Science'}
                      </span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Academic Years</span>
                      <span className={styles.detailValue}>
                        {(selectedOpportunity.eligibleAcademicYears || []).join(', ') || 'All Years & Freshers'}
                      </span>
                    </div>
                    <div className={styles.detailField}>
                      <span className={styles.detailLabel}>Minimum Qualification</span>
                      <span className={styles.detailValue}>{selectedOpportunity.qualification}</span>
                    </div>
                  </div>
                </div>

                {/* Section 4: Skills Required */}
                <div className={styles.detailSection}>
                  <div className={styles.detailSectionHeading}>⚡ Skills &amp; Competencies</div>
                  <div style={{ marginBottom: '10px' }}>
                    <span className={styles.detailLabel}>Required Technical Skills:</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                      {(selectedOpportunity.requiredSkills || selectedOpportunity.skills || []).map((sk, idx) => (
                        <span key={idx} className={styles.skillPill} style={{ background: '#EDE9FE', color: '#7C18D4', fontWeight: 600 }}>
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selectedOpportunity.preferredSkills && selectedOpportunity.preferredSkills.length > 0 && (
                    <div>
                      <span className={styles.detailLabel}>Preferred / Value-Added Skills:</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                        {selectedOpportunity.preferredSkills.map((sk, idx) => (
                          <span key={idx} className={styles.skillPill}>
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 5: Benefits & Perks */}
                {selectedOpportunity.benefits && selectedOpportunity.benefits.length > 0 && (
                  <div className={styles.detailSection}>
                    <div className={styles.detailSectionHeading}>🎁 Benefits &amp; Mentorship</div>
                    <ul className={styles.bulletList}>
                      {selectedOpportunity.benefits.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Section 6: Selection Process & Required Documents */}
                <div className={styles.detailSection}>
                  <div className={styles.detailSectionHeading}>📋 Selection Process &amp; Documents</div>
                  <p style={{ fontSize: '0.82rem', color: '#334155', margin: '0 0 10px' }}>
                    <strong>Hiring Process:</strong> {selectedOpportunity.selectionProcess || 'Online Technical Assessment followed by Interview Rounds'}
                  </p>
                  {selectedOpportunity.requiredDocuments && selectedOpportunity.requiredDocuments.length > 0 && (
                    <div>
                      <strong style={{ fontSize: '0.8rem', color: '#1E293B', display: 'block', marginBottom: '6px' }}>
                        Required Documents for Application:
                      </strong>
                      <ul className={styles.bulletList}>
                        {selectedOpportunity.requiredDocuments.map((doc, idx) => (
                          <li key={idx}>{doc}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Section 7: Official Safety & Anti-Fraud Notice */}
                <div className={styles.officialNoticeBox}>
                  <span style={{ fontSize: '1.25rem' }}>⚠️</span>
                  <div>
                    <strong>Official Safety &amp; Anti-Fraud Advisory:</strong> ELARIS links directly to verified corporate career portals, AICTE, NATS, and Government recruitment systems. Genuine recruiters NEVER ask candidates for application fees, training charges, or security deposits.
                  </div>
                </div>
              </div>

              {/* Detail Modal Footer */}
              <div className={styles.detailFooter}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    className={`${styles.saveBtn} ${selectedOpportunity.isSaved ? styles.savedActive : ''}`}
                    onClick={(e) => handleToggleSave(selectedOpportunity, e)}
                    title={selectedOpportunity.isSaved ? 'Saved to profile' : 'Save opportunity'}
                  >
                    {selectedOpportunity.isSaved ? '★' : '☆'}
                  </button>

                  <button
                    type="button"
                    className={styles.trackBtn}
                    onClick={() => handleOpenTrackDialog(selectedOpportunity)}
                  >
                    {selectedOpportunity.isApplied ? `✓ Tracked (${selectedOpportunity.applicationStatus || 'Applied'})` : '+ Add to Application Tracker'}
                  </button>
                </div>

                <a
                  href={selectedOpportunity.officialApplicationUrl || selectedOpportunity.officialUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.applyPrimaryBtn}
                  onClick={() => {
                    // Automatically prompt tracking when visiting official portal
                    if (!selectedOpportunity.isApplied) {
                      setTimeout(() => {
                        handleOpenTrackDialog(selectedOpportunity);
                      }, 400);
                    }
                  }}
                >
                  <span>Apply on Official Website ↗</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            RECORD APPLICATION IN TRACKER DIALOG
            ───────────────────────────────────────────────────────────── */}
        {trackDialogOpp && (
          <div className={styles.trackDialogOverlay} onClick={() => setTrackDialogOpp(null)}>
            <div className={styles.trackDialogBox} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.dialogTitle}>📋 Add to Application Tracker</h3>
              <p className={styles.dialogSub}>
                Track your application progress for <strong>{trackDialogOpp.title}</strong> at <strong>{trackDialogOpp.companyName}</strong>.
              </p>

              <form onSubmit={handleSubmitTrack} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className={styles.dialogFormGroup}>
                  <label className={styles.dialogLabel}>Current Application Stage</label>
                  <select
                    className={styles.dialogSelect}
                    value={trackStatus}
                    onChange={(e) => setTrackStatus(e.target.value as any)}
                  >
                    <option value="Applied">📤 Applied on Official Portal</option>
                    <option value="Ready to Apply">📝 Ready to Apply (Gathering Documents)</option>
                    <option value="Saved">⭐ Saved for Later</option>
                    <option value="Application Under Review">👀 Application Under Review</option>
                    <option value="Shortlisted">✨ Shortlisted</option>
                    <option value="Interview Scheduled">🎙️ Interview Scheduled</option>
                  </select>
                </div>

                <div className={styles.dialogFormGroup}>
                  <label className={styles.dialogLabel}>Technical Resume Attached</label>
                  <select className={styles.dialogSelect}>
                    {resumes.map((r) => (
                      <option key={r.resumeId} value={r.fileName}>
                        {r.fileName} {r.isDefault ? '(Active Default)' : ''}
                      </option>
                    ))}
                    {resumes.length === 0 && <option value="Standard Technical CV">Standard Technical Resume (PDF)</option>}
                  </select>
                </div>

                <div className={styles.dialogFormGroup}>
                  <label className={styles.dialogLabel}>Upcoming Interview / Assessment Date (Optional)</label>
                  <input
                    type="date"
                    className={styles.dialogInput}
                    value={trackInterviewDate}
                    onChange={(e) => setTrackInterviewDate(e.target.value)}
                  />
                </div>

                <div className={styles.dialogFormGroup}>
                  <label className={styles.dialogLabel}>Personal Notes &amp; Application Reference</label>
                  <textarea
                    rows={3}
                    className={styles.dialogTextarea}
                    placeholder="E.g. Application ID: ZOHO-2026-9812. Completed first coding round on HackerEarth. Round 2 scheduled next Tuesday."
                    value={trackNotes}
                    onChange={(e) => setTrackNotes(e.target.value)}
                  />
                </div>

                <div className={styles.dialogActions}>
                  <button
                    type="button"
                    className={styles.dialogCancelBtn}
                    onClick={() => setTrackDialogOpp(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={styles.dialogSubmitBtn}
                    disabled={isSubmittingTrack}
                  >
                    {isSubmittingTrack ? 'Saving...' : 'Save to My Applications ✓'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default InternshipJobExplorerModal;
