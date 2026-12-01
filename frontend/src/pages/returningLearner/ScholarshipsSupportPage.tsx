import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  returningLearnerScholarshipService,
  ScholarshipItem,
  ScholarshipTrackerItem,
  ScholarshipSavedItem,
  TrackerApplicationStatus,
  ScholarshipStats,
  EligibilityEvaluationResult
} from '../../services/returningLearnerScholarshipService';
import styles from './ScholarshipsSupportPage.module.css';

const TRACKER_STATUSES: TrackerApplicationStatus[] = [
  'Interested',
  'Checking Eligibility',
  'Preparing Documents',
  'Ready to Apply',
  'Applied',
  'Awaiting Verification',
  'Additional Documents Required',
  'Approved',
  'Rejected',
  'Closed'
];

const FILTER_OPTIONS = [
  'All Scholarships',
  'Central Government',
  'State Government',
  'Tamil Nadu',
  'Other States',
  'School Education',
  'Higher Education',
  'Undergraduate',
  'Postgraduate',
  'Distance Education',
  'Merit-Based',
  'Need-Based',
  'Private Foundation',
  'Charitable Trust',
  'Corporate Scholarships'
];

export const ScholarshipsSupportPage: React.FC = () => {
  const navigate = useNavigate();

  // Tab State: 'catalogue' | 'tracker' | 'saved'
  const [activeTab, setActiveTab] = useState<'catalogue' | 'tracker' | 'saved'>('catalogue');

  // Catalogue State
  const [scholarships, setScholarships] = useState<ScholarshipItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [stats, setStats] = useState<ScholarshipStats | null>(null);
  const [loadingScholarships, setLoadingScholarships] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const PAGE_SIZE = 24;

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('All Scholarships');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // Tracker & Saved Scholarships State
  const [trackerItems, setTrackerItems] = useState<ScholarshipTrackerItem[]>([]);
  const [savedScholarships, setSavedScholarships] = useState<ScholarshipSavedItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loadingTracker, setLoadingTracker] = useState<boolean>(false);
  const [loadingSaved, setLoadingSaved] = useState<boolean>(false);

  // Modal States
  const [selectedScholarship, setSelectedScholarship] = useState<ScholarshipItem | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);

  // Eligibility Check State inside Modal
  const [eligibilityResult, setEligibilityResult] = useState<EligibilityEvaluationResult | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState<boolean>(false);

  // Update Status / Notes Modal State
  const [trackerEditModalOpen, setTrackerEditModalOpen] = useState<boolean>(false);
  const [editingTrackerItem, setEditingTrackerItem] = useState<ScholarshipTrackerItem | null>(null);
  const [formStatus, setFormStatus] = useState<TrackerApplicationStatus>('Interested');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formAppDate, setFormAppDate] = useState<string>('');
  const [updatingTracker, setUpdatingTracker] = useState<boolean>(false);

  // History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [historyItem, setHistoryItem] = useState<ScholarshipTrackerItem | null>(null);

  // Toast Notification State
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Reset page to 1 on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedFilter, selectedStatus]);

  // Load Scholarships from API
  const loadScholarships = useCallback(async () => {
    setLoadingScholarships(true);
    try {
      const res = await returningLearnerScholarshipService.getScholarships({
        search: debouncedSearch,
        filter: selectedFilter !== 'All Scholarships' ? selectedFilter : undefined,
        status: selectedStatus || undefined,
        page: currentPage,
        limit: PAGE_SIZE
      });

      setScholarships(res.scholarships);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages || Math.ceil(res.totalCount / PAGE_SIZE) || 1);
      setStats(res.stats);
    } catch (err) {
      console.error('Failed to load scholarships:', err);
      showToast('Failed to load scholarship catalogue.', 'error');
    } finally {
      setLoadingScholarships(false);
    }
  }, [debouncedSearch, selectedFilter, selectedStatus, currentPage]);

  // Load Tracker Items
  const loadTracker = useCallback(async () => {
    setLoadingTracker(true);
    try {
      const items = await returningLearnerScholarshipService.getTracker();
      setTrackerItems(items);
    } catch (err) {
      console.error('Failed to load tracker:', err);
    } finally {
      setLoadingTracker(false);
    }
  }, []);

  // Load Saved Scholarships
  const loadSaved = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const res = await returningLearnerScholarshipService.getSavedScholarships();
      setSavedScholarships(res.savedScholarships);
      setSavedIds(new Set(res.savedIds));
    } catch (err) {
      console.error('Failed to load saved scholarships:', err);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    loadScholarships();
  }, [loadScholarships]);

  useEffect(() => {
    loadTracker();
    loadSaved();
  }, [loadTracker, loadSaved]);

  // Tracked IDs Set
  const trackedScholarshipIds = useMemo(() => {
    return new Set(trackerItems.map((t) => t.scholarshipId));
  }, [trackerItems]);

  // ─────────────────────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────────────────────

  // Add to Tracker
  const handleAddToTracker = async (scholarship: ScholarshipItem) => {
    if (trackedScholarshipIds.has(scholarship.id)) {
      showToast('This scholarship is already present in your Scholarship Application Tracker.', 'error');
      return;
    }

    try {
      const newItem = await returningLearnerScholarshipService.addToTracker({
        scholarshipId: scholarship.id,
        status: 'Interested',
        personalNotes: 'Added from Scholarship Catalogue.'
      });
      setTrackerItems((prev) => [newItem, ...prev]);
      showToast(`"${scholarship.title}" added to your application tracker!`, 'success');
    } catch (err: any) {
      console.error('Add to tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to add scholarship to tracker.', 'error');
    }
  };

  // Toggle Save / Bookmark
  const handleToggleSave = async (scholarship: ScholarshipItem) => {
    const isSaved = savedIds.has(scholarship.id);
    try {
      if (isSaved) {
        await returningLearnerScholarshipService.unsaveScholarship(scholarship.id);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(scholarship.id);
          return next;
        });
        setSavedScholarships((prev) => prev.filter((s) => s.scholarshipId !== scholarship.id));
        showToast(`Removed "${scholarship.title}" from saved scholarships.`, 'success');
      } else {
        const newSaved = await returningLearnerScholarshipService.saveScholarship(scholarship.id);
        const itemWithSch = { ...newSaved, scholarship };
        setSavedIds((prev) => new Set(prev).add(scholarship.id));
        setSavedScholarships((prev) => [itemWithSch, ...prev]);
        showToast(`Saved "${scholarship.title}" to explore later!`, 'success');
      }
    } catch (err) {
      console.error('Save toggle error:', err);
      showToast('Failed to update saved status.', 'error');
    }
  };

  // Open Details Modal
  const handleOpenDetails = (scholarship: ScholarshipItem) => {
    setSelectedScholarship(scholarship);
    setEligibilityResult(null);
    setDetailModalOpen(true);
  };

  // Check Eligibility Handler
  const handleCheckEligibility = async (scholarship: ScholarshipItem) => {
    setCheckingEligibility(true);
    try {
      const res = await returningLearnerScholarshipService.checkEligibility(scholarship.id);
      setEligibilityResult(res);
      showToast(`Eligibility evaluated: ${res.matchPercentage}% match!`, res.isEligible ? 'success' : 'error');
    } catch (err) {
      console.error('Eligibility check error:', err);
      showToast('Failed to check eligibility.', 'error');
    } finally {
      setCheckingEligibility(false);
    }
  };

  // Open Edit Modal for Tracker
  const handleOpenEditTracker = (item: ScholarshipTrackerItem) => {
    setEditingTrackerItem(item);
    setFormStatus(item.trackingStatus || item.status || 'Interested');
    setFormNotes(item.personalNotes || item.notes || '');
    setFormAppDate(item.applicationDate || item.submissionDate || '');
    setTrackerEditModalOpen(true);
  };

  // Save Tracker Updates
  const handleSaveTrackerUpdates = async () => {
    if (!editingTrackerItem) return;
    setUpdatingTracker(true);

    try {
      const updated = await returningLearnerScholarshipService.updateTrackerStatus(
        editingTrackerItem.id || editingTrackerItem.trackerId || editingTrackerItem.scholarshipId,
        {
          status: formStatus,
          personalNotes: formNotes,
          applicationDate: formAppDate
        }
      );

      setTrackerItems((prev) =>
        prev.map((t) =>
          t.id === editingTrackerItem.id || (t.trackerId && t.trackerId === editingTrackerItem.trackerId)
            ? { ...t, ...updated }
            : t
        )
      );
      setTrackerEditModalOpen(false);
      showToast('Tracker status and notes updated successfully!', 'success');
    } catch (err: any) {
      console.error('Update tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to update tracker.', 'error');
    } finally {
      setUpdatingTracker(false);
    }
  };

  // Remove Tracker Item
  const handleRemoveTracker = async (item: ScholarshipTrackerItem) => {
    try {
      await returningLearnerScholarshipService.removeFromTracker(
        item.id || item.trackerId || item.scholarshipId
      );
      setTrackerItems((prev) => prev.filter((t) => t.id !== item.id && t.scholarshipId !== item.scholarshipId));
      showToast(`Removed "${item.scholarshipTitle}" from your tracker.`, 'success');
    } catch (err: any) {
      console.error('Remove tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to remove scholarship.', 'error');
    }
  };

  // Open History Modal
  const handleOpenHistory = (item: ScholarshipTrackerItem) => {
    setHistoryItem(item);
    setHistoryModalOpen(true);
  };

  // Clear all search and filters
  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedFilter('All Scholarships');
    setSelectedStatus('');
  };

  return (
    <div className={styles.pageContainer}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. HEADER BANNER & STATS                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.headerBanner}>
        <div className={styles.bannerTop}>
          <span className={styles.bannerIcon}>🏅</span>
          <h1 className={styles.bannerTitle}>Scholarships & Support</h1>
        </div>

        <p className={styles.bannerSubtitle}>
          Discover verified central, state, institutional, and philanthropic scholarships designed to support
          returning scholars in restarting, resuming, or completing their academic journey.
        </p>

        {stats && (
          <div className={styles.statsRow}>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.totalAll.toLocaleString()}</span>
              <span className={styles.statPillLabel}>Verified Scholarships</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.centralCount}</span>
              <span className={styles.statPillLabel}>Central Government</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.stateCount}</span>
              <span className={styles.statPillLabel}>State Government</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.meritCount + stats.needCount}</span>
              <span className={styles.statPillLabel}>Merit & Need Based</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.pvtCount}</span>
              <span className={styles.statPillLabel}>Foundations & CSR</span>
            </div>
          </div>
        )}
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. MODE NAVIGATION TABS                                       */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'catalogue' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('catalogue')}
        >
          <span>🏅 Scholarship Catalogue</span>
          <span className={styles.tabBadge}>{totalCount.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'tracker' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('tracker')}
        >
          <span>📋 My Scholarship Tracker</span>
          <span className={styles.tabBadge}>{trackerItems.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'saved' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('saved')}
        >
          <span>⭐ Saved Scholarships</span>
          <span className={styles.tabBadge}>{savedScholarships.length}</span>
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 1: SCHOLARSHIP CATALOGUE                                  */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'catalogue' && (
        <section className={styles.catalogueSection}>
          {/* SEARCH & FILTER CONTROLS */}
          <div className={styles.controlsCard}>
            <div className={styles.searchBarWrap}>
              <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Search by scholarship title, provider, education level, state, category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Quick Filter Pills */}
            <div className={styles.filterPillsRow}>
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`${styles.filterPill} ${
                    selectedFilter === opt ? styles.filterPillActive : ''
                  }`}
                  onClick={() => setSelectedFilter(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>

            {/* Active Filters Summary & Reset */}
            <div className={styles.filterStatusRow}>
              <span className={styles.resultsCountText}>
                Showing <strong>{scholarships.length.toLocaleString()}</strong> of{' '}
                <strong>{totalCount.toLocaleString()}</strong> verified scholarships
              </span>

              {(selectedFilter !== 'All Scholarships' || searchQuery || selectedStatus) && (
                <button
                  type="button"
                  className={styles.resetFiltersBtn}
                  onClick={handleClearFilters}
                >
                  <span>🔄</span> Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* GRID OF SCHOLARSHIPS */}
          {loadingScholarships ? (
            <div className={styles.loadingCard}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading verified scholarships...</p>
            </div>
          ) : scholarships.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>🔍</span>
              <h3 className={styles.emptyTitle}>No scholarships found</h3>
              <p className={styles.emptyMessage}>
                No scholarships found. Try changing your search or filters.
              </p>
              <button
                type="button"
                className={styles.btnActionPrimary}
                onClick={handleClearFilters}
              >
                <span>🔄</span> View All Scholarships
              </button>
            </div>
          ) : (
            <div className={styles.schemeGrid}>
              {scholarships.map((sch) => {
                const inTracker = trackedScholarshipIds.has(sch.id);
                const isSaved = savedIds.has(sch.id);

                return (
                  <div key={sch.id} className={styles.schemeCard}>
                    <div className={styles.schemeCardHeader}>
                      <div className={styles.badgeRow}>
                        <span className={styles.sectorBadge}>{sch.sector}</span>
                        <span className={styles.categoryBadge}>{sch.category}</span>
                        <span
                          className={
                            sch.applicationStatus === 'Open'
                              ? styles.statusBadgeOpen
                              : styles.statusBadgeClosed
                          }
                        >
                          {sch.applicationStatus}
                        </span>
                      </div>

                      <h3 className={styles.schemeTitle}>{sch.title}</h3>
                      <p className={styles.schemeDept}>{sch.provider}</p>
                    </div>

                    <p className={styles.schemeDescription}>{sch.description}</p>

                    <div className={styles.schemeMetaBox}>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Scholarship Benefit:</span>
                        <span className={styles.metaValueHighlight}>{sch.amount}</span>
                        {sch.benefits && <span className={styles.metaSubValue}>{sch.benefits}</span>}
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Eligible Levels:</span>
                        <div className={styles.pillGroup}>
                          {sch.educationLevels &&
                            sch.educationLevels.map((lvl) => (
                              <span key={lvl} className={styles.smallPill}>
                                {lvl}
                              </span>
                            ))}
                        </div>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Eligibility Criteria:</span>
                        <span className={styles.metaSubValue}>
                          {sch.minimumMarks && sch.minimumMarks > 0
                            ? `Min ${sch.minimumMarks}% Marks • `
                            : 'Open Percentage • '}
                          {sch.maximumFamilyIncome && sch.maximumFamilyIncome > 0
                            ? `Income ≤ ₹${sch.maximumFamilyIncome.toLocaleString()}`
                            : 'No Income Cap'}
                        </span>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Application Deadline:</span>
                        <span className={styles.metaSubValue}>{sch.applicationDeadline}</span>
                      </div>
                    </div>

                    <div className={styles.verificationNoteRow}>
                      <span className={styles.verifiedCheck}>✓ Verified</span>
                      <span className={styles.sourceText}>
                        Source: {sch.source || 'National Scholarship Portal (NSP)'}
                      </span>
                    </div>

                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenDetails(sch)}
                      >
                        <span>👁️</span> View Details
                      </button>

                      <button
                        type="button"
                        className={styles.btnActionElig}
                        onClick={() => {
                          handleOpenDetails(sch);
                          handleCheckEligibility(sch);
                        }}
                      >
                        <span>⚡</span> Eligibility
                      </button>

                      <button
                        type="button"
                        className={`${styles.btnActionTracker} ${
                          inTracker ? styles.btnActionTrackerActive : ''
                        }`}
                        onClick={() => handleAddToTracker(sch)}
                        disabled={inTracker}
                        title={inTracker ? 'Already in your tracker' : 'Add to personal tracker'}
                      >
                        <span>{inTracker ? '✓ In Tracker' : '➕ Add to Tracker'}</span>
                      </button>

                      <button
                        type="button"
                        className={`${styles.btnActionSave} ${
                          isSaved ? styles.btnActionSaveActive : ''
                        }`}
                        onClick={() => handleToggleSave(sch)}
                        title={isSaved ? 'Remove from saved' : 'Save scholarship'}
                      >
                        <span>{isSaved ? '★ Saved' : '☆ Save'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className={styles.paginationRow}>
              <div className={styles.paginationInfo}>
                Showing {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, totalCount)} of {totalCount.toLocaleString()} verified scholarships
              </div>
              <div className={styles.paginationControls}>
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  ← Previous
                </button>
                <span className={styles.pageIndicator}>
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 2: MY SCHOLARSHIP TRACKER                                 */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'tracker' && (
        <section className={styles.trackerSection}>
          <div className={styles.trackerNoticeBanner}>
            <span className={styles.noticeIcon}>ℹ️</span>
            <div>
              <strong>Personal Tracking Space:</strong> These application statuses and notes are maintained
              directly by you to track your scholarship submissions. ELARIS provides verified information
              and direct links to official scholarship portals.
            </div>
          </div>

          {loadingTracker ? (
            <div className={styles.loadingCard}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading your scholarship tracker...</p>
            </div>
          ) : trackerItems.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>📋</span>
              <h3 className={styles.emptyTitle}>Your tracker is empty</h3>
              <p className={styles.emptyMessage}>
                You haven't added any scholarships to your tracker yet.
              </p>
              <button
                type="button"
                className={styles.btnActionPrimary}
                onClick={() => setActiveTab('catalogue')}
              >
                <span>➕</span> Explore Scholarships
              </button>
            </div>
          ) : (
            <div className={styles.trackerGrid}>
              {trackerItems.map((item, idx) => (
                <div key={item.id || item.trackerId || `tr-${idx}`} className={styles.trackerCard}>
                  <div className={styles.trackerCardTop}>
                    <div className={styles.trackerTitleBox}>
                      <div className={styles.badgeRow}>
                        <span
                          className={styles.trackerStatusBadge}
                          data-status={item.trackingStatus || item.status}
                        >
                          {item.trackingStatus || item.status}
                        </span>
                        <span className={styles.categoryBadge}>{item.category}</span>
                        {item.amount && <span className={styles.smallPill}>{item.amount}</span>}
                      </div>
                      <h3 className={styles.schemeTitle}>{item.scholarshipTitle}</h3>
                      <p className={styles.schemeDept}>{item.provider}</p>
                    </div>

                    <div className={styles.trackerDatesBox}>
                      <span className={styles.dateLabel}>Deadline:</span>
                      <span className={styles.dateVal}>{item.deadline}</span>
                      {item.applicationDate && (
                        <>
                          <span className={styles.dateLabel}>Application Date:</span>
                          <span className={styles.dateVal}>{item.applicationDate}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {(item.personalNotes || item.notes) && (
                    <div className={styles.notesBlock}>
                      <span className={styles.notesLabel}>Personal Notes:</span>
                      <p className={styles.notesText}>{item.personalNotes || item.notes}</p>
                    </div>
                  )}

                  <div className={styles.trackerFooterActions}>
                    <button
                      type="button"
                      className={styles.btnActionPrimary}
                      onClick={() => handleOpenEditTracker(item)}
                    >
                      <span>✏️</span> Update Status & Notes
                    </button>

                    <button
                      type="button"
                      className={styles.btnActionHistory}
                      onClick={() => handleOpenHistory(item)}
                    >
                      <span>📜</span> History ({item.history ? item.history.length : 1})
                    </button>

                    {item.officialUrl ? (
                      <a
                        href={item.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.btnActionApply}
                      >
                        <span>🔗</span> Open Official Application Portal
                      </a>
                    ) : null}

                    <button
                      type="button"
                      className={styles.btnActionDelete}
                      onClick={() => handleRemoveTracker(item)}
                    >
                      <span>🗑️</span> Remove from Tracker
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 3: SAVED SCHOLARSHIPS                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'saved' && (
        <section className={styles.savedSection}>
          {loadingSaved ? (
            <div className={styles.loadingCard}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading your saved scholarships...</p>
            </div>
          ) : savedScholarships.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>⭐</span>
              <h3 className={styles.emptyTitle}>No saved scholarships</h3>
              <p className={styles.emptyMessage}>
                No saved scholarships yet. Save scholarships you want to explore later.
              </p>
              <button
                type="button"
                className={styles.btnActionPrimary}
                onClick={() => setActiveTab('catalogue')}
              >
                <span>➕</span> Browse Catalogue
              </button>
            </div>
          ) : (
            <div className={styles.savedGrid}>
              {savedScholarships.map((saved, idx) => (
                <div key={saved.savedId || saved.scholarshipId || `sv-${idx}`} className={styles.schemeCard}>
                  <div className={styles.schemeCardHeader}>
                    <div className={styles.badgeRow}>
                      <span className={styles.categoryBadge}>{saved.category}</span>
                      {saved.amount && <span className={styles.smallPill}>{saved.amount}</span>}
                    </div>
                    <h3 className={styles.schemeTitle}>{saved.scholarshipTitle}</h3>
                    <p className={styles.schemeDept}>{saved.provider}</p>
                  </div>

                  {saved.scholarship && (
                    <div className={styles.schemeMetaBox}>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Benefit:</span>
                        <span className={styles.metaValueHighlight}>
                          {saved.scholarship.amount}
                        </span>
                      </div>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Deadline:</span>
                        <span className={styles.metaSubValue}>
                          {saved.scholarship.applicationDeadline}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className={styles.cardActions}>
                    {saved.scholarship && (
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenDetails(saved.scholarship!)}
                      >
                        <span>👁️</span> View Details
                      </button>
                    )}

                    <button
                      type="button"
                      className={styles.btnActionDelete}
                      onClick={async () => {
                        await returningLearnerScholarshipService.unsaveScholarship(saved.scholarshipId);
                        setSavedIds((prev) => {
                          const next = new Set(prev);
                          next.delete(saved.scholarshipId);
                          return next;
                        });
                        setSavedScholarships((prev) =>
                          prev.filter((s) => s.scholarshipId !== saved.scholarshipId)
                        );
                        showToast(`Removed from saved scholarships.`, 'success');
                      }}
                    >
                      <span>🗑️</span> Remove Saved Scholarship
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 1: SCHOLARSHIP DETAILS & ELIGIBILITY CHECKER            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {detailModalOpen && selectedScholarship && (
        <div className={styles.modalBackdrop} onClick={() => setDetailModalOpen(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleBox}>
                <div className={styles.badgeRow}>
                  <span className={styles.sectorBadge}>{selectedScholarship.sector}</span>
                  <span className={styles.categoryBadge}>{selectedScholarship.category}</span>
                  <span
                    className={
                      selectedScholarship.applicationStatus === 'Open'
                        ? styles.statusBadgeOpen
                        : styles.statusBadgeClosed
                    }
                  >
                    {selectedScholarship.applicationStatus}
                  </span>
                </div>
                <h2 className={styles.modalTitle}>{selectedScholarship.title}</h2>
                <p className={styles.modalSubtitle}>{selectedScholarship.provider}</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setDetailModalOpen(false)}
                title="Close"
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              {/* Interactive Eligibility Checker Box */}
              <div className={styles.eligibilityCard}>
                <div className={styles.eligibilityHeader}>
                  <h4 className={styles.eligibilityTitle}>
                    <span>⚡</span> Personalized Eligibility Evaluation
                  </h4>
                  {eligibilityResult ? (
                    <span className={styles.matchScoreBadge}>
                      {eligibilityResult.matchPercentage}% Match •{' '}
                      {eligibilityResult.isEligible ? 'Eligible' : 'Requirements Missing'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={styles.btnActionElig}
                      onClick={() => handleCheckEligibility(selectedScholarship)}
                      disabled={checkingEligibility}
                    >
                      {checkingEligibility ? 'Evaluating Profile...' : 'Check My Eligibility'}
                    </button>
                  )}
                </div>

                {eligibilityResult && (
                  <>
                    <ul className={styles.criteriaListEvaluated}>
                      {eligibilityResult.criteriaResults.map((c, i) => (
                        <li
                          key={i}
                          className={`${styles.criterionItem} ${
                            c.matched ? styles.criterionMatched : styles.criterionMissing
                          }`}
                        >
                          <span>{c.matched ? '✓' : '⚠️'}</span>
                          <span>
                            <strong>{c.criterion}:</strong> {c.detail}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className={styles.learnerProfileUsedRow}>
                      <strong>Profile Evaluated:</strong> {eligibilityResult.learnerProfileUsed.educationLevel} •{' '}
                      {eligibilityResult.learnerProfileUsed.state} • Score: {eligibilityResult.learnerProfileUsed.marks}% •
                      Income: ₹{eligibilityResult.learnerProfileUsed.familyIncome.toLocaleString()}/yr
                    </div>
                  </>
                )}
              </div>

              {/* Description */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>📖 Scholarship Description</h4>
                <p className={styles.sectionContent}>{selectedScholarship.description}</p>
              </div>

              {/* Financial Benefit */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>💰 Scholarship Amount & Benefits</h4>
                <p className={styles.sectionContent}>
                  <strong>Amount:</strong> {selectedScholarship.amount}
                </p>
                {selectedScholarship.benefits && (
                  <p className={styles.sectionContent}>
                    <strong>Additional Benefits:</strong> {selectedScholarship.benefits}
                  </p>
                )}
              </div>

              {/* Eligibility Requirements */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>✅ Eligibility Requirements</h4>
                <ul className={styles.criteriaList}>
                  {selectedScholarship.eligibilityCriteria &&
                    selectedScholarship.eligibilityCriteria.map((req, i) => <li key={i}>{req}</li>)}
                  {selectedScholarship.minimumMarks && selectedScholarship.minimumMarks > 0 && (
                    <li>Minimum qualifying score: {selectedScholarship.minimumMarks}% aggregate.</li>
                  )}
                  {selectedScholarship.maximumFamilyIncome && selectedScholarship.maximumFamilyIncome > 0 && (
                    <li>
                      Annual family income limit: Up to ₹
                      {selectedScholarship.maximumFamilyIncome.toLocaleString()} from all sources.
                    </li>
                  )}
                </ul>
              </div>

              {/* Required Documents */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>📄 Required Documents</h4>
                <ul className={styles.documentsList}>
                  {selectedScholarship.requiredDocuments &&
                    selectedScholarship.requiredDocuments.map((doc, i) => <li key={i}>{doc}</li>)}
                </ul>
              </div>

              {/* Selection & Renewal */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>🔄 Selection & Renewal Process</h4>
                <p className={styles.sectionContent}>
                  <strong>Selection:</strong>{' '}
                  {selectedScholarship.selectionProcedure ||
                    'Merit-based verification through designated nodal agency.'}
                </p>
                <p className={styles.sectionContent}>
                  <strong>Renewal:</strong>{' '}
                  {selectedScholarship.renewalConditions ||
                    'Subject to maintaining passing marks and attendance in succeeding year.'}
                </p>
              </div>

              {/* Official Source & Verification */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>🏛️ Official Source & Verification</h4>
                <p className={styles.sectionContent}>
                  <strong>Source:</strong>{' '}
                  {selectedScholarship.source || 'National Scholarship Portal (scholarships.gov.in)'}
                </p>
                <p className={styles.sectionContent}>
                  <strong>Last Verified:</strong>{' '}
                  {selectedScholarship.lastVerifiedDate || '2026-11-20'}
                </p>
              </div>

              {/* Disclaimer Notice */}
              <div className={styles.disclaimerNotice}>
                <span>⚠️</span>
                <div>
                  <strong>Official Notice:</strong> ELARIS provides verified scholarship information and direct links to official
                  government and provider portals. ELARIS is not affiliated with any scholarship awarding agency, does not award
                  scholarships directly, and does not approve applications. All applications must be submitted directly through official portals.
                </div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <div className={styles.footerLeft}>
                <button
                  type="button"
                  className={styles.modalBtnTracker}
                  onClick={() => {
                    handleAddToTracker(selectedScholarship);
                  }}
                  disabled={trackedScholarshipIds.has(selectedScholarship.id)}
                >
                  <span>
                    {trackedScholarshipIds.has(selectedScholarship.id)
                      ? '✓ In Tracker'
                      : '➕ Add to My Scholarship Tracker'}
                  </span>
                </button>

                <button
                  type="button"
                  className={styles.modalBtnSave}
                  onClick={() => {
                    handleToggleSave(selectedScholarship);
                  }}
                >
                  <span>
                    {savedIds.has(selectedScholarship.id) ? '★ Saved' : '☆ Save Scholarship'}
                  </span>
                </button>
              </div>

              <div className={styles.footerRight}>
                {selectedScholarship.officialSourceUrl && (
                  <a
                    href={selectedScholarship.officialSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondaryLink}
                  >
                    <span>🌐</span> Visit Official Website
                  </a>
                )}

                {selectedScholarship.officialApplicationUrl ? (
                  <a
                    href={selectedScholarship.officialApplicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnPrimaryApply}
                  >
                    <span>🚀</span> Apply Officially
                  </a>
                ) : (
                  <span className={styles.btnDisabledApply}>
                    Official application link currently unavailable
                  </span>
                )}

                <button
                  type="button"
                  className={styles.modalBtnClose}
                  onClick={() => setDetailModalOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 2: UPDATE TRACKER STATUS & NOTES                        */}
      {/* ───────────────────────────────────────────────────────────── */}
      {trackerEditModalOpen && editingTrackerItem && (
        <div className={styles.modalBackdrop} onClick={() => setTrackerEditModalOpen(false)}>
          <div className={styles.modalCardSmall} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleBox}>
                <h3 className={styles.modalTitle}>Update Scholarship Tracker</h3>
                <p className={styles.modalSubtitle}>{editingTrackerItem.scholarshipTitle}</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setTrackerEditModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Current Application Status:</label>
                <select
                  className={styles.formSelect}
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as TrackerApplicationStatus)}
                >
                  {TRACKER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Application Submission Date (Optional):</label>
                <input
                  type="date"
                  className={styles.formInput}
                  value={formAppDate}
                  onChange={(e) => setFormAppDate(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Personal Notes & Checklist:</label>
                <textarea
                  className={styles.formTextarea}
                  placeholder="Record application reference number, required documents uploaded, or follow-up notes..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.modalBtnClose}
                onClick={() => setTrackerEditModalOpen(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.btnActionPrimary}
                onClick={handleSaveTrackerUpdates}
                disabled={updatingTracker}
              >
                <span>💾</span> {updatingTracker ? 'Saving...' : 'Save Tracker Updates'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 3: TRACKING TIMELINE HISTORY                            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {historyModalOpen && historyItem && (
        <div className={styles.modalBackdrop} onClick={() => setHistoryModalOpen(false)}>
          <div className={styles.modalCardSmall} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleBox}>
                <h3 className={styles.modalTitle}>Tracking History</h3>
                <p className={styles.modalSubtitle}>{historyItem.scholarshipTitle}</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setHistoryModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              {historyItem.history && historyItem.history.length > 0 ? (
                <div className={styles.timeline}>
                  {historyItem.history.map((entry, idx) => (
                    <div key={idx} className={styles.timelineEntry}>
                      <div className={styles.timelineDot} />
                      <div className={styles.timelineHeader}>
                        <span className={styles.timelineStatus}>{entry.status}</span>
                        <span className={styles.timelineDate}>
                          {new Date(entry.changedAt).toLocaleString()}
                        </span>
                      </div>
                      {entry.applicationDate && (
                        <span className={styles.dateVal}>
                          Applied on: {entry.applicationDate}
                        </span>
                      )}
                      {entry.notes && <p className={styles.timelineNotes}>{entry.notes}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyMessage}>No history entries recorded yet.</p>
              )}
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.modalBtnClose}
                onClick={() => setHistoryModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TOAST NOTIFICATION                                            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {toast && (
        <div className={styles.toastWrap}>
          <div
            className={`${styles.toast} ${
              toast.type === 'success' ? styles.toastSuccess : styles.toastError
            }`}
          >
            <span>{toast.type === 'success' ? '✓' : '⚠️'}</span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
