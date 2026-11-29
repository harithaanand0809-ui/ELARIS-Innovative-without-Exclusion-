import React, { useState, useEffect, useCallback } from 'react';
import { studentService } from '../../services/studentService';
import styles from './ScholarshipExplorerModal.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'all' | 'recommended' | 'closingSoon' | 'tracker' | 'bookmarks';
}

export const ScholarshipExplorerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialTab = 'all',
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'recommended' | 'closingSoon' | 'tracker' | 'bookmarks'>(initialTab);
  
  // Data State
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [recommendedList, setRecommendedList] = useState<any[]>([]);
  const [trackerItems, setTrackerItems] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(1050);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);

  // Filters State
  const [search, setSearch] = useState<string>('');
  const [sector, setSector] = useState<string>('All');
  const [educationLevel, setEducationLevel] = useState<string>('All');
  const [department, setDepartment] = useState<string>('All');
  const [academicYear, setAcademicYear] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('deadline');

  // Selected for Details Popup
  const [selectedScholarship, setSelectedScholarship] = useState<any | null>(null);

  // Quick Tracker Add / Edit Popup
  const [trackingTarget, setTrackingTarget] = useState<any | null>(null);
  const [trackStatus, setTrackStatus] = useState<string>('Planning to Apply');
  const [trackNotes, setTrackNotes] = useState<string>('');
  const [trackRef, setTrackRef] = useState<string>('');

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

  // Fetch Scholarships for 'all', 'closingSoon', 'bookmarks'
  const loadScholarships = useCallback(async (pageNum: number = 1) => {
    setLoading(true);
    try {
      const params: any = {
        page: pageNum,
        limit: 12,
        sortBy: activeTab === 'closingSoon' ? 'deadline' : sortBy,
      };

      if (search.trim()) params.search = search.trim();
      if (sector !== 'All') params.sector = sector;
      if (educationLevel !== 'All') params.educationLevel = educationLevel;
      if (department !== 'All') params.department = department;
      if (academicYear !== 'All') params.academicYear = academicYear;
      if (statusFilter !== 'All') params.status = statusFilter;
      if (activeTab === 'bookmarks') params.bookmarkedOnly = true;

      const res = await studentService.getScholarships(params);
      if (res && res.success) {
        setScholarships(res.scholarships || []);
        setTotalCount(res.totalCount !== undefined ? res.totalCount : (res.total || 0));
        setPage(res.page || 1);
        setTotalPages(res.totalPages || 1);
      }
    } catch (err) {
      console.error('Error loading scholarships:', err);
    } finally {
      setLoading(false);
    }
  }, [search, sector, educationLevel, department, academicYear, statusFilter, sortBy, activeTab]);

  // Fetch Recommended for Me
  const loadRecommended = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentService.getRecommendedScholarships();
      if (res && res.success) {
        setRecommendedList(res.recommended || []);
      }
    } catch (err) {
      console.error('Error loading recommended scholarships:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Tracker
  const loadTracker = useCallback(async () => {
    setLoading(true);
    try {
      const items = await studentService.getScholarshipTracker();
      setTrackerItems(items || []);
    } catch (err) {
      console.error('Error loading scholarship tracker:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Trigger loads based on activeTab
  useEffect(() => {
    if (!isOpen) return;

    if (activeTab === 'recommended') {
      loadRecommended();
    } else if (activeTab === 'tracker') {
      loadTracker();
    } else {
      loadScholarships(1);
    }
  }, [isOpen, activeTab, loadScholarships, loadRecommended, loadTracker]);

  // Toggle Bookmark
  const handleToggleBookmark = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await studentService.bookmarkScholarship(id);
      if (activeTab === 'recommended') {
        loadRecommended();
      } else {
        loadScholarships(page);
      }
    } catch (err) {
      console.error('Bookmark error:', err);
    }
  };

  // Open Tracker Add Dialog
  const handleOpenTracker = (item: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setTrackingTarget(item);
    setTrackStatus('Planning to Apply');
    setTrackNotes('');
    setTrackRef('');
  };

  // Save to Tracker
  const handleSaveTracker = async () => {
    if (!trackingTarget) return;
    try {
      await studentService.addToScholarshipTracker({
        scholarshipId: trackingTarget.id || trackingTarget.scholarshipId,
        scholarshipTitle: trackingTarget.title,
        provider: trackingTarget.provider,
        category: trackingTarget.category,
        amount: trackingTarget.amount,
        deadline: trackingTarget.deadline,
        officialUrl: trackingTarget.officialUrl || trackingTarget.officialApplicationUrl,
        trackingStatus: trackStatus,
        notes: trackNotes,
        applicationReference: trackRef,
      });
      setTrackingTarget(null);
      loadTracker();
      alert(`"${trackingTarget.title}" saved to your Scholarship Tracker!`);
    } catch (err) {
      alert('Failed to save to tracker.');
    }
  };

  // Update Tracker Item Status Directly
  const handleUpdateStatus = async (item: any, newStatus: string) => {
    try {
      await studentService.updateScholarshipTrackerStatus(item.id || item.scholarshipId, {
        trackingStatus: newStatus,
        status: newStatus,
      });
      loadTracker();
    } catch (err) {
      alert('Failed to update status.');
    }
  };

  // Delete from Tracker
  const handleDeleteTracker = async (id: string) => {
    if (!window.confirm('Remove this scholarship from your tracker?')) return;
    try {
      await studentService.deleteFromScholarshipTracker(id);
      loadTracker();
    } catch (err) {
      alert('Failed to remove item.');
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setSector('All');
    setEducationLevel('All');
    setDepartment('All');
    setAcademicYear('All');
    setStatusFilter('All');
    setSortBy('deadline');
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🎓</div>
            <div>
              <h2 className={styles.headerTitle}>
                ELARIS Scholarship Explorer
                <span className={styles.badgeTotal}>1,050+ Verified Opportunities</span>
              </h2>
              <p className={styles.headerSub}>
                Comprehensive Central Govt, State Govt, Corporate, and NGO scholarships with direct official application portals
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close Explorer">&times;</button>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'all' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('all')}
          >
            🌐 All Scholarships
            <span className={styles.tabCount}>1,050</span>
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'recommended' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('recommended')}
          >
            🎯 Recommended for Me
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'closingSoon' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('closingSoon')}
          >
            ⏳ Closing Soon
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'tracker' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('tracker')}
          >
            📋 Application Tracker
            {trackerItems.length > 0 && <span className={styles.tabCount}>{trackerItems.length}</span>}
          </button>
          <button
            type="button"
            className={`${styles.tabItem} ${activeTab === 'bookmarks' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('bookmarks')}
          >
            ★ Saved Bookmarks
          </button>
        </div>

        {/* Search & Filter Toolbar (Shown for All, Closing Soon, Bookmarks) */}
        {activeTab !== 'tracker' && (
          <div className={styles.toolbar}>
            {/* Search + Sort Row */}
            <div className={styles.searchRow}>
              <div className={styles.searchBox}>
                <span className={styles.searchIcon}>🔍</span>
                <input
                  type="text"
                  placeholder="Search by scholarship title, ministry, corporate sponsor, or eligibility..."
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
                <option value="deadline">📅 Deadline: Nearest First</option>
                <option value="amount">💰 Grant: Highest First</option>
                <option value="recent">✨ Recently Added</option>
                <option value="verified">✓ Recently Verified</option>
                <option value="alpha">🔤 Alphabetical (A-Z)</option>
              </select>
            </div>

            {/* Filter Dropdowns + Sector Chips */}
            <div className={styles.filtersRow}>
              {/* Sector Chips */}
              <div className={styles.sectorChips}>
                {['All', 'Central Govt', 'State Govt', 'Corporate', 'NGO / Foundation', 'University', 'International'].map((s) => (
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

              {/* Department Dropdown */}
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="All">All Departments</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Mechatronics">Mechatronics</option>
                <option value="Mechanical">Mechanical</option>
                <option value="Electrical & Electronics">Electrical & Electronics</option>
                <option value="Electronics & Communication">Electronics & Communication</option>
                <option value="Civil Engineering">Civil Engineering</option>
                <option value="Artificial Intelligence">Artificial Intelligence</option>
                <option value="Information Technology">Information Technology</option>
              </select>

              {/* Education Level */}
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="All">All Education Levels</option>
                <option value="Diploma">Diploma</option>
                <option value="Undergraduate">Undergraduate (B.E./B.Tech/B.Sc)</option>
                <option value="Postgraduate">Postgraduate (M.E./M.Tech/MBA)</option>
                <option value="PhD / Doctoral">PhD / Doctoral</option>
                <option value="Research">Research Fellowship</option>
              </select>

              {/* Academic Year */}
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="All">All Academic Years</option>
                <option value="First Year">1st Year Students</option>
                <option value="Second Year">2nd Year Students</option>
                <option value="Third Year">3rd Year Students</option>
                <option value="Fourth Year">4th Year Students</option>
              </select>

              {/* Application Status */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="All">All Statuses</option>
                <option value="Open">● Open for Application</option>
                <option value="Upcoming">● Upcoming Schemes</option>
                <option value="Closed">● Currently Closed</option>
              </select>

              {(search || sector !== 'All' || department !== 'All' || educationLevel !== 'All' || academicYear !== 'All' || statusFilter !== 'All') && (
                <button type="button" className={styles.resetBtn} onClick={handleResetFilters}>
                  ✕ Reset Filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className={styles.modalBody}>
          {/* TAB: APPLICATION TRACKER */}
          {activeTab === 'tracker' && (
            <div>
              <div className={styles.resultsBar}>
                <div className={styles.resultsCount}>
                  Track and manage your scholarship applications, status, and deadlines
                </div>
                <button
                  type="button"
                  className={styles.detailsBtn}
                  onClick={() => setActiveTab('all')}
                >
                  + Browse More Scholarships
                </button>
              </div>

              {trackerItems.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📋</div>
                  <h4 className={styles.emptyTitle}>Your Scholarship Tracker is Empty</h4>
                  <p className={styles.emptyDesc}>
                    You haven't tracked any scholarships yet. Explore 1,000+ schemes and click <strong>"+ Tracker"</strong> to record your application progress.
                  </p>
                  <button type="button" className={styles.applyBtn} onClick={() => setActiveTab('all')}>
                    Browse All 1,050 Scholarships &rarr;
                  </button>
                </div>
              ) : (
                <table className={styles.trackerTable}>
                  <thead>
                    <tr>
                      <th>Scholarship Opportunity</th>
                      <th>Grant Amount</th>
                      <th>Deadline</th>
                      <th>Current Tracking Status</th>
                      <th>Application Ref & Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trackerItems.map((item) => (
                      <tr key={item.id || item.scholarshipId}>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0F172A' }}>{item.scholarshipTitle}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{item.provider}</div>
                        </td>
                        <td style={{ color: '#059669', fontWeight: 800 }}>{item.amount || '—'}</td>
                        <td>{item.deadline}</td>
                        <td>
                          <select
                            value={item.trackingStatus || item.status || 'Planning to Apply'}
                            onChange={(e) => handleUpdateStatus(item, e.target.value)}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1px solid #CBD5E1',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              background: '#F8FAFC',
                            }}
                          >
                            <option value="Interested">Interested</option>
                            <option value="Saved">Saved</option>
                            <option value="Planning to Apply">Planning to Apply</option>
                            <option value="Application Started">Application Started</option>
                            <option value="Application Submitted">Application Submitted</option>
                            <option value="Awarded">🏆 Awarded</option>
                            <option value="Not Selected">Not Selected</option>
                          </select>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                            {item.applicationReference ? (
                              <div><strong>Ref:</strong> {item.applicationReference}</div>
                            ) : null}
                            <div>{item.notes || 'No personal notes.'}</div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {item.officialUrl && (
                              <a
                                href={item.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.detailsBtn}
                                style={{ padding: '4px 8px', fontSize: '0.72rem', textDecoration: 'none' }}
                              >
                                Portal ↗
                              </a>
                            )}
                            <button
                              type="button"
                              className={styles.resetBtn}
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleDeleteTracker(item.id || item.scholarshipId)}
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB: RECOMMENDED FOR ME */}
          {activeTab === 'recommended' && (
            <div>
              <div className={styles.resultsBar}>
                <div className={styles.resultsCount}>
                  Showing <strong>{recommendedList.length}</strong> Personalized Scholarships matched to your department, academic year, and state
                </div>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px' }}>Analyzing eligibility match...</div>
              ) : recommendedList.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🔍</div>
                  <h4 className={styles.emptyTitle}>No exact recommendations found</h4>
                  <p className={styles.emptyDesc}>Try exploring all scholarships using general department or sector filters.</p>
                </div>
              ) : (
                <div className={styles.scholarshipGrid}>
                  {recommendedList.map((s) => (
                    <ScholarshipCard
                      key={s.id || s.scholarshipId}
                      item={s}
                      onViewDetails={() => setSelectedScholarship(s)}
                      onAddToTracker={(e) => handleOpenTracker(s, e)}
                      onToggleBookmark={(e) => handleToggleBookmark(s.id || s.scholarshipId, e)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TABS: ALL, CLOSING SOON, BOOKMARKS */}
          {activeTab !== 'tracker' && activeTab !== 'recommended' && (
            <div>
              <div className={styles.resultsBar}>
                <div className={styles.resultsCount}>
                  Showing <strong>{scholarships.length}</strong> of <strong>{totalCount}</strong> verified opportunities (Page {page} of {totalPages})
                </div>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#64748B' }}>
                  Loading genuine scholarship records...
                </div>
              ) : scholarships.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📂</div>
                  <h4 className={styles.emptyTitle}>No scholarships found</h4>
                  <p className={styles.emptyDesc}>
                    No scholarships match your current search terms or filter combination. Try resetting your filters.
                  </p>
                  <button type="button" className={styles.detailsBtn} onClick={handleResetFilters}>
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className={styles.scholarshipGrid}>
                    {scholarships.map((s) => (
                      <ScholarshipCard
                        key={s.id || s.scholarshipId}
                        item={s}
                        onViewDetails={() => setSelectedScholarship(s)}
                        onAddToTracker={(e) => handleOpenTracker(s, e)}
                        onToggleBookmark={(e) => handleToggleBookmark(s.id || s.scholarshipId, e)}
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
                        onClick={() => loadScholarships(page - 1)}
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
                        onClick={() => loadScholarships(page + 1)}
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

        {/* NESTED DETAILS MODAL */}
        {selectedScholarship && (
          <div className={styles.detailsOverlay} onClick={() => setSelectedScholarship(null)}>
            <div className={styles.detailsModal} onClick={(e) => e.stopPropagation()}>
              <div className={styles.detailsHeader}>
                <div>
                  <div className={styles.tagsGroup} style={{ marginBottom: '6px' }}>
                    <span className={styles.sectorBadge}>{selectedScholarship.sector}</span>
                    <span className={styles.categoryBadge}>{selectedScholarship.category}</span>
                    <span className={styles.verifiedBadge}>✓ Govt / Agency Verified</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0F172A', fontWeight: 800 }}>
                    {selectedScholarship.title}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                    Offered by: <strong>{selectedScholarship.provider}</strong> &bull; Scheme ID: <code>{selectedScholarship.id || selectedScholarship.scholarshipId}</code>
                  </div>
                </div>
                <button type="button" className={styles.closeBtn} onClick={() => setSelectedScholarship(null)} style={{ color: '#334155' }}>
                  &times;
                </button>
              </div>

              <div className={styles.detailsBody}>
                {/* Financial Assistance & Deadline Box */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', background: '#F1F5F9', padding: '14px', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>FINANCIAL GRANT</div>
                    <div style={{ color: '#059669', fontSize: '1.2rem', fontWeight: 900 }}>{selectedScholarship.amount}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>APPLICATION DEADLINE</div>
                    <div style={{ color: '#DC2626', fontSize: '1.1rem', fontWeight: 800 }}>
                      {selectedScholarship.deadline || selectedScholarship.applicationDeadline || '2026-12-31'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>MAX FAMILY INCOME</div>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1E293B' }}>
                      {selectedScholarship.maximumFamilyIncome ? `≤ ₹${selectedScholarship.maximumFamilyIncome.toLocaleString('en-IN')}/yr` : 'No Income Ceiling'}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div className={styles.sectionHeading}>📖 Scheme Overview</div>
                  <p style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5, margin: 0 }}>
                    {selectedScholarship.description}
                  </p>
                </div>

                {/* Key Eligibility Criteria */}
                <div>
                  <div className={styles.sectionHeading}>🎯 Mandatory Eligibility Criteria</div>
                  <ul className={styles.checklist}>
                    {selectedScholarship.eligibilityCriteria?.map((crit: string, i: number) => (
                      <li key={i} className={styles.checklistItem}>
                        <span className={styles.checkIcon}>✓</span>
                        <span>{crit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Eligible Target Audience */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>ELIGIBLE DEPARTMENTS</div>
                    <div style={{ fontSize: '0.8rem', color: '#1E293B' }}>
                      {selectedScholarship.eligibleDepartments?.join(', ') || 'All Engineering & Technology'}
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>ELIGIBLE ACADEMIC YEARS</div>
                    <div style={{ fontSize: '0.8rem', color: '#1E293B' }}>
                      {selectedScholarship.eligibleYears?.join(', ') || 'All Academic Years'}
                    </div>
                  </div>
                </div>

                {/* Required Documents Checklist */}
                <div>
                  <div className={styles.sectionHeading}>📄 Required Documents Checklist</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {selectedScholarship.requiredDocuments?.map((doc: string, i: number) => (
                      <span key={i} style={{ background: '#EDE9FE', color: '#6D28D9', padding: '4px 10px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600 }}>
                        📋 {doc}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Selection & Renewal */}
                {selectedScholarship.selectionProcedure && (
                  <div>
                    <div className={styles.sectionHeading}>⚖️ Selection Procedure</div>
                    <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                      {selectedScholarship.selectionProcedure}
                    </p>
                  </div>
                )}
              </div>

              <div className={styles.detailsFooter}>
                <button type="button" className={styles.detailsBtn} onClick={() => setSelectedScholarship(null)}>
                  Close
                </button>
                <button
                  type="button"
                  className={styles.trackBtn}
                  onClick={(e) => {
                    handleOpenTracker(selectedScholarship, e);
                    setSelectedScholarship(null);
                  }}
                >
                  + Add to Tracker
                </button>
                <a
                  href={selectedScholarship.officialUrl || selectedScholarship.officialApplicationUrl}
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

        {/* TRACKER SAVE MODAL DIALOG */}
        {trackingTarget && (
          <div className={styles.detailsOverlay} onClick={() => setTrackingTarget(null)}>
            <div className={styles.detailsModal} style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
              <div className={styles.detailsHeader}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A', fontWeight: 800 }}>
                  Add to Application Tracker
                </h3>
                <button type="button" className={styles.closeBtn} onClick={() => setTrackingTarget(null)} style={{ color: '#334155' }}>
                  &times;
                </button>
              </div>

              <div className={styles.detailsBody} style={{ gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1E293B' }}>{trackingTarget.title}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{trackingTarget.provider} &bull; Deadline: {trackingTarget.deadline}</div>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Current Application Status
                  </label>
                  <select
                    value={trackStatus}
                    onChange={(e) => setTrackStatus(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                  >
                    <option value="Interested">Interested (Reviewing Requirements)</option>
                    <option value="Planning to Apply">Planning to Apply</option>
                    <option value="Application Started">Application Started (Drafting)</option>
                    <option value="Application Submitted">Application Submitted</option>
                    <option value="Awarded">Awarded / Sanctioned</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Application Reference No. (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. NSP-2026-TN-98124"
                    value={trackRef}
                    onChange={(e) => setTrackRef(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Personal Notes / Action Items
                  </label>
                  <textarea
                    placeholder="e.g. Need to obtain Income Certificate from Taluk office before Dec 10..."
                    value={trackNotes}
                    onChange={(e) => setTrackNotes(e.target.value)}
                    style={{ width: '100%', minHeight: '60px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <div className={styles.detailsFooter}>
                <button type="button" className={styles.detailsBtn} onClick={() => setTrackingTarget(null)}>
                  Cancel
                </button>
                <button type="button" className={styles.applyBtn} onClick={handleSaveTracker}>
                  Save in My Tracker &rarr;
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Sub-component: Individual Scholarship Card
const ScholarshipCard: React.FC<{
  item: any;
  onViewDetails: () => void;
  onAddToTracker: (e: React.MouseEvent) => void;
  onToggleBookmark: (e: React.MouseEvent) => void;
}> = ({ item, onViewDetails, onAddToTracker, onToggleBookmark }) => {
  const isBookmarked = item.bookmarks && item.bookmarks.length > 0;

  return (
    <div className={styles.card}>
      <div>
        {/* Top Badges & Bookmark */}
        <div className={styles.cardTop}>
          <div className={styles.tagsGroup}>
            <span className={styles.sectorBadge}>{item.sector}</span>
            <span className={styles.categoryBadge}>{item.category}</span>
            {item.isVerified && <span className={styles.verifiedBadge}>✓ Verified</span>}
          </div>
          <button
            type="button"
            className={`${styles.bookmarkBtn} ${isBookmarked ? styles.bookmarked : ''}`}
            onClick={onToggleBookmark}
            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark this scholarship'}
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
            <span className={styles.highlightLabel}>Financial Grant</span>
            <span className={styles.grantAmount}>{item.amount}</span>
          </div>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>Eligibility Scope</span>
            <span className={styles.highlightValue}>
              {item.eligibleDepartments?.slice(0, 2).join(', ')}
            </span>
          </div>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>Application Deadline</span>
            <span className={styles.highlightValue}>📅 {item.deadline || item.applicationDeadline || '2026-12-31'}</span>
          </div>
          <div className={styles.highlightRow}>
            <span className={styles.highlightLabel}>Family Income Limit</span>
            <span className={styles.highlightValue}>
              {item.maximumFamilyIncome && item.maximumFamilyIncome > 0
                ? `≤ ₹${item.maximumFamilyIncome.toLocaleString('en-IN')}/yr`
                : 'No Income Limit'}
            </span>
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
        <button type="button" className={styles.trackBtn} onClick={onAddToTracker} title="Add to Tracker">
          + Tracker
        </button>
        <a
          href={item.officialUrl || item.officialApplicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.applyBtn}
          title="Direct link to official application portal"
        >
          Apply Officially ↗
        </a>
      </div>
    </div>
  );
};
