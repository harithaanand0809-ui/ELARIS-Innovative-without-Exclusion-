import React, { useState, useEffect, useCallback } from 'react';
import { studentService } from '../../services/studentService';
import styles from './HealthWellnessExplorerModal.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'all' | 'recommended' | 'emergency' | 'welfareTracker' | 'bookmarks';
}

export const HealthWellnessExplorerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialTab = 'all',
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'recommended' | 'emergency' | 'welfareTracker' | 'bookmarks'>(initialTab);

  // Schemes Data State
  const [schemes, setSchemes] = useState<any[]>([]);
  const [recommendedList, setRecommendedList] = useState<any[]>([]);
  const [welfareRequests, setWelfareRequests] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(1050);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);

  // Filters State
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string>('All');
  const [sector, setSector] = useState<string>('All');
  const [coverageType, setCoverageType] = useState<string>('All');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('recommended');

  // Selected Scheme for Detailed View
  const [selectedScheme, setSelectedScheme] = useState<any | null>(null);

  // Welfare Support Request Dialog
  const [requestTarget, setRequestTarget] = useState<any | null>(null);
  const [supportType, setSupportType] = useState<string>('Medical Assistance');
  const [urgencyLevel, setUrgencyLevel] = useState<string>('Normal');
  const [requestDesc, setRequestDesc] = useState<string>('');
  const [studentNotes, setStudentNotes] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [docRef, setDocRef] = useState<string>('');
  const [submittingRequest, setSubmittingRequest] = useState<boolean>(false);
  const [requestSuccessMsg, setRequestSuccessMsg] = useState<string | null>(null);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (initialTab) setActiveTab(initialTab);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, initialTab]);

  // Load Schemes
  const loadSchemes = useCallback(async (pageNum: number = 1) => {
    setLoading(true);
    try {
      const params: any = {
        page: pageNum,
        limit: 12,
        sortBy,
      };

      if (search.trim()) params.search = search.trim();
      if (category !== 'All') params.category = category;
      if (sector !== 'All') params.sector = sector;
      if (coverageType !== 'All') params.coverageType = coverageType;
      if (stateFilter !== 'All') params.state = stateFilter;
      if (activeTab === 'emergency') params.emergencyOnly = true;
      if (activeTab === 'bookmarks') params.bookmarkedOnly = true;

      const res = await studentService.getHealthWellnessSchemes(params);
      if (res && res.success) {
        setSchemes(res.schemes || []);
        const total = res.totalCount !== undefined ? res.totalCount : (res.total || 0);
        setTotalCount(total);
        setPage(res.page || 1);
        setTotalPages(res.totalPages || 1);
      }
    } catch (err) {
      console.error('Error loading health schemes:', err);
    } finally {
      setLoading(false);
    }
  }, [search, category, sector, coverageType, stateFilter, sortBy, activeTab]);

  // Load Recommended
  const loadRecommended = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentService.getRecommendedHealthSchemes();
      if (res && res.success) {
        setRecommendedList(res.recommended || []);
      }
    } catch (err) {
      console.error('Error loading recommended health schemes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load Student Welfare Requests
  const loadWelfareRequests = useCallback(async () => {
    setLoading(true);
    try {
      const requests = await studentService.getStudentWelfareRequests();
      setWelfareRequests(requests || []);
    } catch (err) {
      console.error('Error loading student welfare requests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Trigger loads based on activeTab
  useEffect(() => {
    if (!isOpen) return;

    if (activeTab === 'recommended') {
      loadRecommended();
    } else if (activeTab === 'welfareTracker') {
      loadWelfareRequests();
    } else {
      loadSchemes(1);
    }
  }, [isOpen, activeTab, loadSchemes, loadRecommended, loadWelfareRequests]);

  // Toggle Bookmark
  const handleToggleBookmark = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await studentService.bookmarkHealthScheme(id);
      if (activeTab === 'recommended') {
        loadRecommended();
      } else {
        loadSchemes(page);
      }
    } catch (err) {
      console.error('Bookmark error:', err);
    }
  };

  // Open Welfare Request Dialog
  const handleOpenRequest = (scheme: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRequestTarget(scheme);
    setSupportType('Medical Assistance');
    setUrgencyLevel('Normal');
    setRequestDesc('');
    setStudentNotes('');
    setContactPhone('');
    setDocRef('');
    setRequestSuccessMsg(null);
  };

  // Submit Welfare Support Request
  const handleSubmitWelfareRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget || !requestDesc.trim()) return;

    setSubmittingRequest(true);
    try {
      const res = await studentService.submitWelfareRequest({
        schemeId: requestTarget.id || requestTarget.schemeId,
        schemeTitle: requestTarget.title,
        provider: requestTarget.provider,
        category: requestTarget.category,
        requestDescription: requestDesc.trim(),
        notes: studentNotes.trim(),
        supportType,
        urgencyLevel,
        supportingDocuments: docRef ? [docRef.trim()] : [],
        contactPhone: contactPhone.trim(),
      });

      setRequestSuccessMsg(res.message || 'Support request submitted successfully!');
      setTimeout(() => {
        setRequestTarget(null);
        setRequestSuccessMsg(null);
        loadWelfareRequests();
        setActiveTab('welfareTracker');
      }, 1500);
    } catch (err: any) {
      alert('Failed to submit welfare request: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setCategory('All');
    setSector('All');
    setCoverageType('All');
    setStateFilter('All');
    setSortBy('recommended');
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🧡</div>
            <div>
              <h2 className={styles.headerTitle}>
                ELARIS Student Health & Welfare Scheme Explorer
                <span className={styles.badgeTotal}>1,050+ Welfare Opportunities</span>
              </h2>
              <p className={styles.headerSub}>
                Central & State Healthcare Insurance, Free Checkups, Mental Health, Disability Aids & Institutional Welfare
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close Explorer">&times;</button>
        </div>

        {/* 24x7 Emergency Helplines Banner */}
        <div className={styles.emergencyBanner}>
          <div>
            <strong>🚨 24/7 National Emergency & Medical Helplines:</strong>
          </div>
          <div className={styles.emergencyPills}>
            <span className={styles.emergencyPill}>🚑 Medical / Trauma: 108</span>
            <span className={styles.emergencyPill}>🧠 Tele-MANAS Mental Health: 14416</span>
            <span className={styles.emergencyPill}>🛡️ Ayushman Bharat: 14555</span>
            <span className={styles.emergencyPill}>👩 Women's Helpline: 181</span>
            <span className={styles.emergencyPill}>🩺 TN Health: 104</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'all' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('all')}
          >
            🌐 All Health & Welfare Schemes
            <span className={styles.tabCount}>1,050</span>
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'recommended' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('recommended')}
          >
            🎯 Recommended for You
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'emergency' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('emergency')}
          >
            🚨 Emergency & Cashless Care
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'welfareTracker' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('welfareTracker')}
          >
            📋 My Welfare Requests & Tracker
            {welfareRequests.length > 0 && <span className={styles.tabCount}>{welfareRequests.length}</span>}
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'bookmarks' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('bookmarks')}
          >
            ★ Saved Bookmarks
          </button>
        </div>

        {/* Filter Toolbar (Shown for All, Emergency, Bookmarks) */}
        {activeTab !== 'welfareTracker' && (
          <div className={styles.toolbar}>
            {/* Search + Sort Row */}
            <div className={styles.searchRow}>
              <div className={styles.searchBox}>
                <span className={styles.searchIcon}>🔍</span>
                <input
                  type="text"
                  placeholder="Search by scheme title, hospital, medical benefit, mental health, or state..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={styles.searchInput}
                />
                {search && (
                  <button type="button" className={styles.clearSearchBtn} onClick={() => setSearch('')}>
                    &times;
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={styles.sortSelect}
              >
                <option value="recommended">🌟 Recommended for Me</option>
                <option value="assistance">💰 Financial Grant: Highest First</option>
                <option value="recent">✨ Recently Added</option>
                <option value="verified">✓ Recently Verified</option>
                <option value="alpha">🔤 Alphabetical (A-Z)</option>
                <option value="deadline">📅 Nearest Application Deadline</option>
              </select>
            </div>

            {/* Filter Dropdowns & Sector Chips */}
            <div className={styles.filtersRow}>
              {/* Sector Chips */}
              <div className={styles.sectorChips}>
                {['All', 'Central Government', 'State Government', 'Hospital Trust', 'NGO / Foundation'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`${styles.sectorChip} ${sector === s ? styles.sectorChipActive : ''}`}
                    onClick={() => setSector(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>

              {/* Category Dropdown */}
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={styles.categorySelect}
              >
                <option value="All">All 9 Scheme Categories</option>
                <option value="Government Health Insurance">Government Health Insurance</option>
                <option value="Student Healthcare">Student Healthcare</option>
                <option value="Mental Health and Wellness">Mental Health and Wellness</option>
                <option value="Disability and Special Medical Support">Disability and Special Medical Support</option>
                <option value="Financial Medical Assistance">Financial Medical Assistance</option>
                <option value="Women and Girls' Health">Women and Girls' Health</option>
                <option value="Nutrition and Wellness">Nutrition and Wellness</option>
                <option value="State and District-Level Schemes">State and District-Level Schemes</option>
                <option value="Private and NGO Healthcare Support">Private and NGO Healthcare Support</option>
              </select>

              {/* Coverage Type Dropdown */}
              <select
                value={coverageType}
                onChange={(e) => setCoverageType(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="All">All Coverage Types</option>
                <option value="Cashless Treatment">Cashless Hospital Treatment</option>
                <option value="Free Healthcare">Free Healthcare & Diagnostics</option>
                <option value="Financial Grant">Financial Grants for Critical Illness</option>
                <option value="Counselling & Support">Free Counselling & Mental Support</option>
                <option value="Assistive Devices">Assistive Devices for PwD</option>
              </select>

              {/* State Filter */}
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="All">All India & States</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Telangana">Telangana</option>
                <option value="Kerala">Kerala</option>
                <option value="Gujarat">Gujarat</option>
                <option value="Rajasthan">Rajasthan</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="West Bengal">West Bengal</option>
                <option value="Delhi">Delhi</option>
              </select>

              {(search || category !== 'All' || sector !== 'All' || coverageType !== 'All' || stateFilter !== 'All') && (
                <button type="button" className={styles.resetBtn} onClick={handleResetFilters}>
                  ✕ Reset Filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className={styles.modalBody}>
          {/* TAB: MY WELFARE REQUESTS & TRACKER */}
          {activeTab === 'welfareTracker' && (
            <div>
              <div className={styles.resultsBar}>
                <div className={styles.resultsCount}>
                  Track your official health and welfare assistance requests submitted to the ELARIS Welfare Board
                </div>
                <button
                  type="button"
                  className={styles.detailsBtn}
                  onClick={() => setActiveTab('all')}
                >
                  + Browse More Health Schemes
                </button>
              </div>

              {welfareRequests.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📋</div>
                  <h4 className={styles.emptyTitle}>No Welfare Requests Submitted Yet</h4>
                  <p className={styles.emptyDesc}>
                    Students in need of medical grants, psychological counselling, assistive devices, or emergency healthcare can submit official support requests directly through any scheme card.
                  </p>
                  <button type="button" className={styles.applyBtn} onClick={() => setActiveTab('all')}>
                    Browse 1,050 Health & Wellness Schemes &rarr;
                  </button>
                </div>
              ) : (
                <table className={styles.trackerTable}>
                  <thead>
                    <tr>
                      <th>Request ID</th>
                      <th>Welfare Scheme</th>
                      <th>Support Type & Urgency</th>
                      <th>Submission Date</th>
                      <th>Request Status</th>
                      <th>Admin Remarks & Next Steps</th>
                    </tr>
                  </thead>
                  <tbody>
                    {welfareRequests.map((req) => (
                      <tr key={req.id || req.requestId}>
                        <td>
                          <code>{req.id || req.requestId}</code>
                        </td>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0F172A' }}>{req.schemeTitle}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{req.provider}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{req.supportType}</div>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              color: req.urgencyLevel === 'Emergency' ? '#DC2626' : req.urgencyLevel === 'Urgent' ? '#D97706' : '#2563EB',
                            }}
                          >
                            ● {req.urgencyLevel}
                          </span>
                        </td>
                        <td>
                          {req.submittedAt ? new Date(req.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recently'}
                        </td>
                        <td>
                          <span
                            className={`${styles.statusPill} ${
                              req.requestStatus === 'Approved'
                                ? styles.statusApproved
                                : req.requestStatus === 'Rejected'
                                ? styles.statusRejected
                                : req.requestStatus === 'Under Review'
                                ? styles.statusReview
                                : req.requestStatus === 'Additional Information Required'
                                ? styles.statusActionReq
                                : styles.statusSubmitted
                            }`}
                          >
                            {req.requestStatus || req.status || 'Submitted'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                            <div>{req.adminRemarks || 'Your request is under verification by institutional welfare officers.'}</div>
                            {req.requiredFollowup && (
                              <div style={{ color: '#7C18D4', fontWeight: 700, marginTop: '2px' }}>
                                Action: {req.requiredFollowup}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB: RECOMMENDED FOR YOU */}
          {activeTab === 'recommended' && (
            <div>
              <div className={styles.resultsBar}>
                <div className={styles.resultsCount}>
                  Showing <strong>{recommendedList.length}</strong> Personalized Healthcare Schemes matched to your enrolled department, state, and welfare profile
                </div>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#64748B' }}>
                  Evaluating eligibility and state healthcare entitlements...
                </div>
              ) : recommendedList.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🔍</div>
                  <h4 className={styles.emptyTitle}>No exact personalized matches found</h4>
                  <p className={styles.emptyDesc}>Try exploring all schemes using the All Health & Welfare Schemes tab.</p>
                </div>
              ) : (
                <div className={styles.schemeGrid}>
                  {recommendedList.map((s) => (
                    <SchemeCard
                      key={s.id || s.schemeId}
                      item={s}
                      onViewDetails={() => setSelectedScheme(s)}
                      onRequestSupport={() => handleOpenRequest(s)}
                      onToggleBookmark={(e) => handleToggleBookmark(s.id || s.schemeId, e)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TABS: ALL, EMERGENCY, BOOKMARKS */}
          {activeTab !== 'welfareTracker' && activeTab !== 'recommended' && (
            <div>
              <div className={styles.resultsBar}>
                <div className={styles.resultsCount}>
                  Showing <strong>{schemes.length}</strong> of <strong>{totalCount}</strong> verified opportunities (Page {page} of {totalPages})
                </div>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#64748B' }}>
                  Loading genuine healthcare and welfare opportunities...
                </div>
              ) : schemes.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📂</div>
                  <h4 className={styles.emptyTitle}>No health schemes found</h4>
                  <p className={styles.emptyDesc}>
                    No records match your selected category or search query. Try clearing your filters.
                  </p>
                  <button type="button" className={styles.detailsBtn} onClick={handleResetFilters}>
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className={styles.schemeGrid}>
                    {schemes.map((s) => (
                      <SchemeCard
                        key={s.id || s.schemeId}
                        item={s}
                        onViewDetails={() => setSelectedScheme(s)}
                        onRequestSupport={() => handleOpenRequest(s)}
                        onToggleBookmark={(e) => handleToggleBookmark(s.id || s.schemeId, e)}
                      />
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className={styles.paginationBar}>
                      <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page <= 1}
                        onClick={() => loadSchemes(page - 1)}
                      >
                        &larr; Previous
                      </button>
                      <span className={styles.pageInfo}>
                        Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                      </span>
                      <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page >= totalPages}
                        onClick={() => loadSchemes(page + 1)}
                      >
                        Next &rarr;
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* NESTED SCHEME DETAILS MODAL */}
        {selectedScheme && (
          <div className={styles.detailsOverlay} onClick={() => setSelectedScheme(null)}>
            <div className={styles.detailsModal} onClick={(e) => e.stopPropagation()}>
              <div className={styles.detailsHeader}>
                <div>
                  <div className={styles.tagsGroup} style={{ marginBottom: '6px' }}>
                    <span className={styles.sectorBadge}>{selectedScheme.sector}</span>
                    <span className={styles.categoryBadge}>{selectedScheme.category}</span>
                    <span className={styles.coverageBadge}>{selectedScheme.coverageType}</span>
                    <span className={styles.verifiedBadge}>✓ Health Ministry / Agency Verified</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0F172A', fontWeight: 800 }}>
                    {selectedScheme.title}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                    Administered by: <strong>{selectedScheme.provider}</strong> &bull; Scheme ID: <code>{selectedScheme.id || selectedScheme.schemeId}</code>
                  </div>
                </div>
                <button type="button" className={styles.closeBtn} onClick={() => setSelectedScheme(null)} style={{ color: '#334155' }}>
                  &times;
                </button>
              </div>

              <div className={styles.detailsBody}>
                {/* Financial Grant & Helpline Box */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', background: '#F1F5F9', padding: '14px', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>HEALTHCARE ASSISTANCE / COVER</div>
                    <div style={{ color: '#059669', fontSize: '1.15rem', fontWeight: 900 }}>{selectedScheme.financialAssistance}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>COVERAGE AREA</div>
                    <div style={{ color: '#1E293B', fontSize: '1rem', fontWeight: 800 }}>{selectedScheme.states?.join(', ') || 'All India'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>24x7 EMERGENCY CONTACT</div>
                    <div style={{ color: '#E11D48', fontSize: '1.05rem', fontWeight: 800 }}>{selectedScheme.emergencyContact || '108 / 104'}</div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div className={styles.sectionHeading}>📖 Scheme Overview & Scope</div>
                  <p style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5, margin: 0 }}>
                    {selectedScheme.description}
                  </p>
                </div>

                {/* Healthcare Benefits */}
                <div>
                  <div className={styles.sectionHeading}>🏥 Healthcare & Medical Benefits</div>
                  <ul className={styles.checklist}>
                    {selectedScheme.benefitsList && selectedScheme.benefitsList.length > 0 ? (
                      selectedScheme.benefitsList.map((ben: string, i: number) => (
                        <li key={i} className={styles.checklistItem}>
                          <span className={styles.checkIcon}>✓</span>
                          <span>{ben}</span>
                        </li>
                      ))
                    ) : (
                      <li className={styles.checklistItem}>
                        <span className={styles.checkIcon}>✓</span>
                        <span>{selectedScheme.benefits}</span>
                      </li>
                    )}
                  </ul>
                </div>

                {/* Eligibility Criteria */}
                <div>
                  <div className={styles.sectionHeading}>🎯 Eligibility Conditions</div>
                  <ul className={styles.checklist}>
                    {selectedScheme.eligibilityCriteria?.map((crit: string, i: number) => (
                      <li key={i} className={styles.checklistItem}>
                        <span className={styles.checkIcon}>•</span>
                        <span>{crit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Required Documents */}
                <div>
                  <div className={styles.sectionHeading}>📄 Required Documents Checklist</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {selectedScheme.requiredDocuments?.map((doc: string, i: number) => (
                      <span key={i} style={{ background: '#EDE9FE', color: '#6D28D9', padding: '4px 10px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600 }}>
                        📋 {doc}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.detailsFooter}>
                <button type="button" className={styles.detailsBtn} onClick={() => setSelectedScheme(null)}>
                  Close
                </button>
                <button
                  type="button"
                  className={styles.requestSupportBtn}
                  onClick={() => {
                    handleOpenRequest(selectedScheme);
                    setSelectedScheme(null);
                  }}
                >
                  Submit Official Support Request 🤝
                </button>
                <a
                  href={selectedScheme.officialApplicationUrl || selectedScheme.officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.applyBtn}
                >
                  Apply on Official Portal ↗
                </a>
              </div>
            </div>
          </div>
        )}

        {/* NESTED STUDENT WELFARE REQUEST MODAL */}
        {requestTarget && (
          <div className={styles.detailsOverlay} onClick={() => setRequestTarget(null)}>
            <div className={styles.detailsModal} style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
              <div className={styles.detailsHeader}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A', fontWeight: 800 }}>
                    Submit Official Welfare Support Request
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                    For Scheme: <strong>{requestTarget.title}</strong>
                  </div>
                </div>
                <button type="button" className={styles.closeBtn} onClick={() => setRequestTarget(null)} style={{ color: '#334155' }}>
                  &times;
                </button>
              </div>

              <form onSubmit={handleSubmitWelfareRequest}>
                <div className={styles.detailsBody} style={{ gap: '12px' }}>
                  {requestSuccessMsg && (
                    <div style={{ background: '#ECFDF5', color: '#047857', padding: '10px 14px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: 700 }}>
                      ✓ {requestSuccessMsg}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Welfare Assistance Type
                      </label>
                      <select
                        value={supportType}
                        onChange={(e) => setSupportType(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                      >
                        <option value="Medical Assistance">Medical Assistance & Inpatient Care</option>
                        <option value="Mental Health Support">Mental Health & Psychological Support</option>
                        <option value="Disability Device">Disability Assistive Device</option>
                        <option value="Emergency Grant">Emergency Hospitalization Grant</option>
                        <option value="Health Insurance Enrollment">Health Insurance Card Enrollment</option>
                        <option value="Nutrition & Wellness">Nutrition & Wellness Supplement</option>
                        <option value="Other Welfare Assistance">Other Welfare Assistance</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Medical Urgency Level
                      </label>
                      <select
                        value={urgencyLevel}
                        onChange={(e) => setUrgencyLevel(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                      >
                        <option value="Normal">Normal (Routine Wellness Support)</option>
                        <option value="Urgent">Urgent (Upcoming Procedure / Treatment)</option>
                        <option value="Emergency">🚨 Critical / Emergency Hospitalization</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Contact Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210 (For fast welfare officer outreach)"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Detailed Medical / Welfare Requirement Description
                    </label>
                    <textarea
                      placeholder="Explain your medical condition, required treatment, hospital name, or psychological support needed..."
                      value={requestDesc}
                      onChange={(e) => setRequestDesc(e.target.value)}
                      style={{ width: '100%', minHeight: '75px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Supporting Documents Reference / Hospital Estimate (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Hospital Admission Slip / Prescription No. GH-2026-9481"
                      value={docRef}
                      onChange={(e) => setDocRef(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Personal Notes / Special Circumstances
                    </label>
                    <textarea
                      placeholder="Add any additional context regarding family income or hosteller status..."
                      value={studentNotes}
                      onChange={(e) => setStudentNotes(e.target.value)}
                      style={{ width: '100%', minHeight: '50px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>

                <div className={styles.detailsFooter}>
                  <button type="button" className={styles.detailsBtn} onClick={() => setRequestTarget(null)}>
                    Cancel
                  </button>
                  <button type="submit" className={styles.applyBtn} disabled={submittingRequest}>
                    {submittingRequest ? 'Submitting...' : 'Submit Official Support Request →'}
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

// Sub-component: Individual Health & Wellness Scheme Card
const SchemeCard: React.FC<{
  item: any;
  onViewDetails: () => void;
  onRequestSupport: () => void;
  onToggleBookmark: (e: React.MouseEvent) => void;
}> = ({ item, onViewDetails, onRequestSupport, onToggleBookmark }) => {
  const isBookmarked = item.bookmarks && item.bookmarks.length > 0;

  return (
    <div className={styles.card}>
      <div>
        {/* Top Badges & Bookmark */}
        <div className={styles.cardTop}>
          <div className={styles.tagsGroup}>
            <span className={styles.sectorBadge}>{item.sector}</span>
            <span className={styles.categoryBadge}>{item.category}</span>
            <span className={styles.coverageBadge}>{item.coverageType}</span>
            {item.isVerified && <span className={styles.verifiedBadge}>✓ Verified</span>}
          </div>
          <button
            type="button"
            className={`${styles.bookmarkBtn} ${isBookmarked ? styles.bookmarked : ''}`}
            onClick={onToggleBookmark}
            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark this scheme'}
          >
            ★
          </button>
        </div>

        {/* Title & Provider */}
        <h4 className={styles.cardTitle}>{item.title}</h4>
        <div className={styles.cardProvider}>🏛 {item.provider}</div>

        {/* Personalized Match Ribbon (If present) */}
        {item.matchLabel && (
          <div
            className={`${styles.matchRibbon} ${
              item.matchType === 'ELIGIBLE'
                ? styles.matchEligible
                : item.matchType === 'POTENTIAL'
                ? styles.matchPotential
                : styles.matchNot
            }`}
          >
            <span>{item.matchType === 'ELIGIBLE' ? '🎯' : 'ℹ️'}</span>
            <span>{item.matchLabel}</span>
          </div>
        )}

        {/* Highlights Box */}
        <div className={styles.highlightsBox}>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>Healthcare Benefit</span>
            <span className={styles.assistanceAmount}>{item.financialAssistance}</span>
          </div>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>Coverage Area</span>
            <span className={styles.highlightValue}>
              {item.states?.slice(0, 2).join(', ')}
            </span>
          </div>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>Application Deadline</span>
            <span className={styles.highlightValue}>📅 {item.applicationDeadline || '2026-12-31'}</span>
          </div>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>24x7 Emergency Contact</span>
            <span className={styles.emergencyPhone}>📞 {item.emergencyContact || '108 / 104'}</span>
          </div>
        </div>

        {/* Description snippet */}
        <p className={styles.cardDesc}>{item.description}</p>
      </div>

      {/* Action Buttons */}
      <div className={styles.cardActions}>
        <button type="button" className={styles.detailsBtn} onClick={onViewDetails} title="View complete details">
          👁 Details
        </button>
        <button type="button" className={styles.requestSupportBtn} onClick={onRequestSupport} title="Submit Official Support Request">
          Request Aid 🤝
        </button>
        <a
          href={item.officialApplicationUrl || item.officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.applyBtn}
          title="Direct link to official government/foundation portal"
        >
          Apply Officially ↗
        </a>
      </div>
    </div>
  );
};
