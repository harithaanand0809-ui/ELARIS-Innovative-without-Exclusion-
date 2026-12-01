import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  governmentEducationService,
  GovernmentEducationSchemeItem,
  GovernmentSchemeTrackerItem,
  GovernmentSavedSchemeItem,
  TrackerApplicationStatus,
  SchemeStats
} from '../../services/governmentEducationService';
import styles from './GovernmentEducationSupportPage.module.css';

const TRACKER_STATUSES: TrackerApplicationStatus[] = [
  'Interested',
  'Preparing Documents',
  'Ready to Apply',
  'Applied',
  'Awaiting Verification',
  'Additional Documents Required',
  'Approved',
  'Rejected',
  'Closed'
];

export const GovernmentEducationSupportPage: React.FC = () => {
  const navigate = useNavigate();

  // Tab State: 'catalogue' | 'tracker' | 'saved'
  const [activeTab, setActiveTab] = useState<'catalogue' | 'tracker' | 'saved'>('catalogue');

  // Scheme Catalogue State
  const [schemes, setSchemes] = useState<GovernmentEducationSchemeItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [stats, setStats] = useState<SchemeStats | null>(null);
  const [loadingSchemes, setLoadingSchemes] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const PAGE_SIZE = 24;

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('All Schemes');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // Tracker & Saved Schemes State
  const [trackerItems, setTrackerItems] = useState<GovernmentSchemeTrackerItem[]>([]);
  const [savedSchemes, setSavedSchemes] = useState<GovernmentSavedSchemeItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loadingTracker, setLoadingTracker] = useState<boolean>(false);
  const [loadingSaved, setLoadingSaved] = useState<boolean>(false);

  // Modal States
  const [selectedScheme, setSelectedScheme] = useState<GovernmentEducationSchemeItem | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);

  // Update Status / Notes Modal State
  const [trackerEditModalOpen, setTrackerEditModalOpen] = useState<boolean>(false);
  const [editingTrackerItem, setEditingTrackerItem] = useState<GovernmentSchemeTrackerItem | null>(null);
  const [formStatus, setFormStatus] = useState<TrackerApplicationStatus>('Interested');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formAppDate, setFormAppDate] = useState<string>('');
  const [updatingTracker, setUpdatingTracker] = useState<boolean>(false);

  // History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [historyItem, setHistoryItem] = useState<GovernmentSchemeTrackerItem | null>(null);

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

  // Reset page to 1 when filters or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedFilter, selectedStatus]);

  // Load Schemes
  const loadSchemes = useCallback(async () => {
    setLoadingSchemes(true);
    try {
      let level = '';
      let state = '';
      let category = '';

      if (selectedFilter === 'Central Government') {
        level = 'Central';
      } else if (selectedFilter === 'State Government') {
        level = 'State';
      } else if (selectedFilter === 'Tamil Nadu') {
        state = 'Tamil Nadu';
      } else if (selectedFilter === 'Other States and UTs') {
        state = 'Other States and UTs';
      } else if (selectedFilter !== 'All Schemes') {
        category = selectedFilter;
      }

      const res = await governmentEducationService.getSchemes({
        search: debouncedSearch,
        level,
        state,
        category,
        status: selectedStatus,
        page: currentPage,
        limit: PAGE_SIZE
      });

      setSchemes(res.schemes);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages || Math.ceil(res.totalCount / PAGE_SIZE) || 1);
      setStats(res.stats);
    } catch (err) {
      console.error('Failed to load schemes:', err);
      showToast('Failed to load government scheme catalogue.', 'error');
    } finally {
      setLoadingSchemes(false);
    }
  }, [debouncedSearch, selectedFilter, selectedStatus, currentPage]);

  // Load Tracker Items
  const loadTracker = useCallback(async () => {
    setLoadingTracker(true);
    try {
      const items = await governmentEducationService.getTracker();
      setTrackerItems(items);
    } catch (err) {
      console.error('Failed to load tracker:', err);
    } finally {
      setLoadingTracker(false);
    }
  }, []);

  // Load Saved Schemes
  const loadSaved = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const res = await governmentEducationService.getSavedSchemes();
      setSavedSchemes(res.savedSchemes);
      setSavedIds(new Set(res.savedIds));
    } catch (err) {
      console.error('Failed to load saved schemes:', err);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    loadSchemes();
  }, [loadSchemes]);

  useEffect(() => {
    loadTracker();
    loadSaved();
  }, [loadTracker, loadSaved]);

  // Tracked IDs Set
  const trackedSchemeIds = useMemo(() => {
    return new Set(trackerItems.map((t) => t.schemeId));
  }, [trackerItems]);

  // ─────────────────────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────────────────────

  // Add to Tracker
  const handleAddToTracker = async (scheme: GovernmentEducationSchemeItem) => {
    if (trackedSchemeIds.has(scheme.schemeId)) {
      showToast('This scheme is already present in your Government Scheme Tracker.', 'error');
      return;
    }

    try {
      const newItem = await governmentEducationService.addToTracker({
        schemeId: scheme.schemeId,
        status: 'Interested',
        personalNotes: 'Added from Government Scheme Catalogue.'
      });
      setTrackerItems((prev) => [newItem, ...prev]);
      showToast(`"${scheme.schemeName}" added to your application tracker!`, 'success');
    } catch (err: any) {
      console.error('Add to tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to add scheme to tracker.', 'error');
    }
  };

  // Toggle Save / Bookmark Scheme
  const handleToggleSave = async (scheme: GovernmentEducationSchemeItem) => {
    const isSaved = savedIds.has(scheme.schemeId);
    try {
      if (isSaved) {
        await governmentEducationService.unsaveScheme(scheme.schemeId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(scheme.schemeId);
          return next;
        });
        setSavedSchemes((prev) => prev.filter((s) => s.schemeId !== scheme.schemeId));
        showToast(`Removed "${scheme.schemeName}" from saved schemes.`, 'success');
      } else {
        const savedItem = await governmentEducationService.saveScheme(scheme.schemeId);
        setSavedIds((prev) => new Set([...prev, scheme.schemeId]));
        setSavedSchemes((prev) => [{ ...savedItem, scheme }, ...prev]);
        showToast(`Saved "${scheme.schemeName}" to your bookmarks!`, 'success');
      }
    } catch (err: any) {
      console.error('Save scheme error:', err);
      showToast(err.response?.data?.error || 'Failed to update saved scheme.', 'error');
    }
  };

  // Open Scheme Details
  const handleOpenDetails = (scheme: GovernmentEducationSchemeItem) => {
    setSelectedScheme(scheme);
    setDetailModalOpen(true);
  };

  // Open Tracker Edit Modal
  const handleOpenTrackerEdit = (item: GovernmentSchemeTrackerItem) => {
    setEditingTrackerItem(item);
    setFormStatus(item.status);
    setFormNotes(item.personalNotes || '');
    setFormAppDate(item.applicationDate || '');
    setTrackerEditModalOpen(true);
  };

  // Save Tracker Updates
  const handleSaveTrackerUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrackerItem) return;

    setUpdatingTracker(true);
    try {
      const updated = await governmentEducationService.updateTrackerStatus(
        editingTrackerItem.trackerId,
        {
          status: formStatus,
          personalNotes: formNotes.trim(),
          applicationDate: formAppDate
        }
      );
      setTrackerItems((prev) =>
        prev.map((t) => (t.trackerId === updated.trackerId ? updated : t))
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
  const handleRemoveTracker = async (item: GovernmentSchemeTrackerItem) => {
    try {
      await governmentEducationService.removeFromTracker(item.trackerId);
      setTrackerItems((prev) => prev.filter((t) => t.trackerId !== item.trackerId));
      showToast(`Removed "${item.schemeName}" from your tracker.`, 'success');
    } catch (err: any) {
      console.error('Remove tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to remove scheme.', 'error');
    }
  };

  // Open History Modal
  const handleOpenHistory = (item: GovernmentSchemeTrackerItem) => {
    setHistoryItem(item);
    setHistoryModalOpen(true);
  };

  // Clear all search and filters
  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedFilter('All Schemes');
    setSelectedStatus('');
  };

  // Filter Categories List
  const FILTER_OPTIONS = [
    'All Schemes',
    'Central Government',
    'State Government',
    'Tamil Nadu',
    'Other States and UTs',
    'School Education',
    'Higher Education',
    'Adult Education',
    'Distance Education',
    'Education Loans',
    'Grants and Assistance',
    'Scholarships and Fellowships'
  ];

  return (
    <div className={styles.container}>
      {/* Toast Alert */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === 'success' ? styles.toastSuccess : styles.toastError
          }`}
          role="alert"
        >
          <span>{toast.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. TOP HEADER BANNER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.bannerLeft}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => navigate('/returning-learner/dashboard')}
              aria-label="Back to Dashboard"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>

            <div className={styles.titleArea}>
              <div className={styles.breadcrumb}>
                <span>Returning Learner</span>
                <span>/</span>
                <span>Government Education Support</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>🏛️</span> Government Education Support
              </h1>
            </div>
          </div>
        </div>

        <p className={styles.bannerSubtitle}>
          Discover verified government education support schemes, access official application portals,
          and track your applications in your personal space.
        </p>

        {stats && (
          <div className={styles.statsRow}>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.totalAll.toLocaleString()}</span>
              <span className={styles.statPillLabel}>Verified Schemes</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.centralCount}</span>
              <span className={styles.statPillLabel}>Central Government</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.tnCount}</span>
              <span className={styles.statPillLabel}>Tamil Nadu State</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.stateCount + stats.utCount - stats.tnCount}</span>
              <span className={styles.statPillLabel}>Other States & UTs</span>
            </div>
          </div>
        )}
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. MODE NAVIGATION TABS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'catalogue' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('catalogue')}
        >
          <span>🏛️ Scheme Catalogue</span>
          <span className={styles.tabBadge}>{totalCount.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'tracker' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('tracker')}
        >
          <span>📋 My Government Scheme Tracker</span>
          <span className={styles.tabBadge}>{trackerItems.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'saved' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('saved')}
        >
          <span>⭐ Saved Schemes</span>
          <span className={styles.tabBadge}>{savedSchemes.length}</span>
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 1: SCHEME CATALOGUE */}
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
                placeholder="Search by scheme name, department, state, education level, or category..."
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
                Showing <strong>{schemes.length.toLocaleString()}</strong> of{' '}
                <strong>{totalCount.toLocaleString()}</strong> verified government schemes
              </span>

              {(selectedFilter !== 'All Schemes' || searchQuery || selectedStatus) && (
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

          {/* SCHEMES GRID OR EMPTY STATE */}
          {loadingSchemes ? (
            <div className={styles.loadingBox}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading verified government schemes...</p>
            </div>
          ) : schemes.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>🔍</span>
              <h3 className={styles.emptyTitle}>No schemes found</h3>
              <p className={styles.emptyMessage}>
                No schemes found. Try changing your search or filters.
              </p>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={handleClearFilters}
              >
                <span>🔄</span> View All Schemes
              </button>
            </div>
          ) : (
            <div className={styles.schemeGrid}>
              {schemes.map((scheme) => {
                const inTracker = trackedSchemeIds.has(scheme.schemeId);
                const isSaved = savedIds.has(scheme.schemeId);

                return (
                  <div key={scheme.schemeId} className={styles.schemeCard}>
                    <div className={styles.schemeCardHeader}>
                      <div className={styles.badgeRow}>
                        <span
                          className={`${styles.levelBadge} ${
                            scheme.governmentLevel === 'Central'
                              ? styles.levelCentral
                              : scheme.stateOrUt === 'Tamil Nadu'
                              ? styles.levelTN
                              : styles.levelState
                          }`}
                        >
                          {scheme.governmentLevel === 'Central'
                            ? 'Central Government'
                            : `${scheme.governmentLevel} • ${scheme.stateOrUt}`}
                        </span>

                        <span className={styles.categoryBadge}>{scheme.schemeCategory}</span>
                      </div>

                      <h3 className={styles.schemeTitle}>{scheme.schemeName}</h3>
                      <p className={styles.schemeDept}>{scheme.ministryOrDepartment}</p>
                    </div>

                    <p className={styles.schemeDescription}>{scheme.schemeDescription}</p>

                    <div className={styles.schemeMetaBox}>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Benefits:</span>
                        <span className={styles.metaValueHighlight}>{scheme.benefitsProvided}</span>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Eligible Levels:</span>
                        <div className={styles.pillGroup}>
                          {scheme.eligibleEducationLevel.map((lvl) => (
                            <span key={lvl} className={styles.smallPill}>
                              {lvl}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Deadline:</span>
                        <span className={styles.metaDeadline}>{scheme.applicationDeadline}</span>
                      </div>
                    </div>

                    <div className={styles.verificationNoteRow}>
                      <span className={styles.verifiedCheck}>✓ Verified</span>
                      <span className={styles.sourceText}>Source: {scheme.source}</span>
                    </div>

                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenDetails(scheme)}
                      >
                        <span>👁️</span> View Details
                      </button>

                      <button
                        type="button"
                        className={`${styles.btnActionTracker} ${
                          inTracker ? styles.btnActionTrackerActive : ''
                        }`}
                        onClick={() => handleAddToTracker(scheme)}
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
                        onClick={() => handleToggleSave(scheme)}
                        title={isSaved ? 'Remove from saved' : 'Save scheme'}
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
                Showing {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, totalCount)} of {totalCount.toLocaleString()} verified schemes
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
      {/* TAB 2: MY GOVERNMENT SCHEME TRACKER */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'tracker' && (
        <section className={styles.trackerSection}>
          <div className={styles.trackerNoticeBanner}>
            <span className={styles.noticeIcon}>ℹ️</span>
            <div>
              <h4 className={styles.noticeTitle}>Personal Application Tracker</h4>
              <p className={styles.noticeText}>
                These statuses are your personal application tracking records. Government approvals and
                formal verifications are determined solely by respective government authorities on their official portals.
              </p>
            </div>
          </div>

          {loadingTracker ? (
            <div className={styles.loadingBox}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading your scheme tracker...</p>
            </div>
          ) : trackerItems.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>📋</span>
              <h3 className={styles.emptyTitle}>Tracker is Empty</h3>
              <p className={styles.emptyMessage}>
                You haven't added any schemes to your tracker yet. Explore government education support schemes and add the ones you are interested in.
              </p>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => setActiveTab('catalogue')}
              >
                <span>🏛️</span> Explore Government Schemes
              </button>
            </div>
          ) : (
            <div className={styles.trackerGrid}>
              {trackerItems.map((item) => (
                <div key={item.trackerId} className={styles.trackerCard}>
                  <div className={styles.trackerCardTop}>
                    <div className={styles.trackerHeaderLeft}>
                      <span className={styles.trackerStatusBadge} data-status={item.status}>
                        ● {item.status}
                      </span>
                      <h3 className={styles.trackerSchemeTitle}>{item.schemeName}</h3>
                      <p className={styles.trackerDept}>{item.ministryOrDepartment}</p>
                    </div>

                    <div className={styles.trackerDatesBox}>
                      <span className={styles.dateLabel}>Date Added:</span>
                      <span className={styles.dateVal}>
                        {new Date(item.dateAdded).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                      {item.applicationDate && (
                        <>
                          <span className={styles.dateLabel}>Application Date:</span>
                          <span className={styles.dateVal}>{item.applicationDate}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className={styles.notesBlock}>
                    <span className={styles.notesLabel}>Personal Notes:</span>
                    <p className={styles.notesText}>
                      {item.personalNotes || 'No notes added yet. Click "Update Status & Notes" to record details.'}
                    </p>
                  </div>

                  <div className={styles.trackerFooterActions}>
                    <button
                      type="button"
                      className={styles.btnActionPrimary}
                      onClick={() => handleOpenTrackerEdit(item)}
                    >
                      <span>✏️</span> Update Status & Notes
                    </button>

                    {item.officialApplicationLink ? (
                      <a
                        href={item.officialApplicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.btnActionApply}
                      >
                        <span>🚀</span> Open Official Portal ↗
                      </a>
                    ) : (
                      <span className={styles.linkUnavailableText}>
                        Official application link currently unavailable
                      </span>
                    )}

                    <button
                      type="button"
                      className={styles.btnActionHistory}
                      onClick={() => handleOpenHistory(item)}
                    >
                      <span>📜</span> History ({item.history?.length || 1})
                    </button>

                    <button
                      type="button"
                      className={styles.btnActionDelete}
                      onClick={() => handleRemoveTracker(item)}
                    >
                      <span>🗑️</span> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 3: MY SAVED SCHEMES */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'saved' && (
        <section className={styles.savedSection}>
          {loadingSaved ? (
            <div className={styles.loadingBox}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading your saved schemes...</p>
            </div>
          ) : savedSchemes.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>⭐</span>
              <h3 className={styles.emptyTitle}>No Saved Schemes</h3>
              <p className={styles.emptyMessage}>
                No saved schemes yet. Save schemes you want to explore later.
              </p>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => setActiveTab('catalogue')}
              >
                <span>🏛️</span> Explore Government Schemes
              </button>
            </div>
          ) : (
            <div className={styles.savedGrid}>
              {savedSchemes.map((saved) => (
                <div key={saved.savedId} className={styles.savedCard}>
                  <div className={styles.savedHeader}>
                    <h3 className={styles.savedTitle}>{saved.schemeName}</h3>
                    <span className={styles.savedDate}>
                      Saved:{' '}
                      {new Date(saved.savedAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>

                  <p className={styles.savedDept}>{saved.ministryOrDepartment}</p>

                  <div className={styles.savedActions}>
                    {saved.scheme && (
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenDetails(saved.scheme!)}
                      >
                        <span>👁️</span> Open Scheme Details
                      </button>
                    )}

                    {saved.officialApplicationLink && (
                      <a
                        href={saved.officialApplicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.btnActionApply}
                      >
                        <span>🌐</span> Visit Official Website ↗
                      </a>
                    )}

                    <button
                      type="button"
                      className={styles.btnActionDelete}
                      onClick={() =>
                        saved.scheme && handleToggleSave(saved.scheme)
                      }
                    >
                      <span>🗑️</span> Remove Saved Scheme
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 1: SCHEME DETAILS MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {detailModalOpen && selectedScheme && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleGroup}>
                <span className={styles.modalIcon}>🏛️</span>
                <div>
                  <div className={styles.badgeRow}>
                    <span
                      className={`${styles.levelBadge} ${
                        selectedScheme.governmentLevel === 'Central'
                          ? styles.levelCentral
                          : selectedScheme.stateOrUt === 'Tamil Nadu'
                          ? styles.levelTN
                          : styles.levelState
                      }`}
                    >
                      {selectedScheme.governmentLevel === 'Central'
                        ? 'Central Government'
                        : `${selectedScheme.governmentLevel} • ${selectedScheme.stateOrUt}`}
                    </span>
                    <span className={styles.categoryBadge}>{selectedScheme.schemeCategory}</span>
                    <span className={styles.statusPill}>Status: {selectedScheme.currentSchemeStatus}</span>
                  </div>
                  <h2 className={styles.modalHeading}>{selectedScheme.schemeName}</h2>
                  <p className={styles.modalDept}>{selectedScheme.ministryOrDepartment}</p>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setDetailModalOpen(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              {/* Description */}
              <div className={styles.detailSection}>
                <h4 className={styles.detailHeading}>Description</h4>
                <p className={styles.detailParagraph}>{selectedScheme.schemeDescription}</p>
              </div>

              {/* Benefits Provided */}
              <div className={styles.detailSection}>
                <h4 className={styles.detailHeading}>Benefits Provided</h4>
                <p className={styles.detailHighlight}>{selectedScheme.benefitsProvided}</p>
              </div>

              {/* Who Can Apply / Intended Beneficiaries */}
              <div className={styles.detailSection}>
                <h4 className={styles.detailHeading}>Who Can Apply & Intended Beneficiaries</h4>
                <div className={styles.pillGroup}>
                  {selectedScheme.intendedBeneficiaries.map((b) => (
                    <span key={b} className={styles.beneficiaryPill}>
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Eligibility Requirements */}
              <div className={styles.detailSection}>
                <h4 className={styles.detailHeading}>Eligibility Requirements</h4>
                <ul className={styles.checkList}>
                  {selectedScheme.eligibilityRequirements.map((req, idx) => (
                    <li key={idx}>✓ {req}</li>
                  ))}
                </ul>
              </div>

              {/* Required Documents */}
              <div className={styles.detailSection}>
                <h4 className={styles.detailHeading}>Required Documents</h4>
                <div className={styles.docsGrid}>
                  {selectedScheme.requiredDocuments.map((doc, idx) => (
                    <span key={idx} className={styles.docItem}>
                      📄 {doc}
                    </span>
                  ))}
                </div>
              </div>

              {/* Application Instructions */}
              <div className={styles.detailSection}>
                <h4 className={styles.detailHeading}>Application Instructions</h4>
                <p className={styles.detailParagraph}>{selectedScheme.applicationProcess}</p>
              </div>

              {/* Deadlines & Verification */}
              <div className={styles.metaInfoBox}>
                <div className={styles.metaInfoCol}>
                  <span className={styles.metaInfoLabel}>Application Start Date:</span>
                  <span className={styles.metaInfoVal}>{selectedScheme.applicationStartDate}</span>
                </div>
                <div className={styles.metaInfoCol}>
                  <span className={styles.metaInfoLabel}>Application Deadline:</span>
                  <span className={styles.metaInfoValHighlight}>{selectedScheme.applicationDeadline}</span>
                </div>
                <div className={styles.metaInfoCol}>
                  <span className={styles.metaInfoLabel}>Official Source:</span>
                  <span className={styles.metaInfoVal}>{selectedScheme.source}</span>
                </div>
                <div className={styles.metaInfoCol}>
                  <span className={styles.metaInfoLabel}>Last Verified Date:</span>
                  <span className={styles.metaInfoVal}>{selectedScheme.lastVerifiedDate}</span>
                </div>
              </div>

              {/* ELARIS Non-Affiliation Disclaimer */}
              <div className={styles.disclaimerBox}>
                <p>
                  <strong>Notice:</strong> ELARIS provides verified educational information and direct links
                  to official government portals. ELARIS does not process, review, or submit government
                  applications directly. All applications must be submitted on the respective official government portal.
                </p>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <div className={styles.footerLeft}>
                <button
                  type="button"
                  className={styles.modalBtnTracker}
                  onClick={() => {
                    handleAddToTracker(selectedScheme);
                  }}
                  disabled={trackedSchemeIds.has(selectedScheme.schemeId)}
                >
                  {trackedSchemeIds.has(selectedScheme.schemeId)
                    ? '✓ In Your Tracker'
                    : '➕ Add to My Tracker'}
                </button>

                <button
                  type="button"
                  className={styles.modalBtnSave}
                  onClick={() => {
                    handleToggleSave(selectedScheme);
                  }}
                >
                  {savedIds.has(selectedScheme.schemeId) ? '★ Saved' : '☆ Save Scheme'}
                </button>
              </div>

              <div className={styles.footerRight}>
                {selectedScheme.officialInformationLink && (
                  <a
                    href={selectedScheme.officialInformationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondaryLink}
                  >
                    Visit Official Website ↗
                  </a>
                )}

                {selectedScheme.officialApplicationLink ? (
                  <a
                    href={selectedScheme.officialApplicationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnPrimaryApply}
                  >
                    Apply on Official Portal ↗
                  </a>
                ) : (
                  <span className={styles.linkUnavailableText}>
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
      {/* MODAL 2: UPDATE TRACKER STATUS & NOTES MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {trackerEditModalOpen && editingTrackerItem && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCardSmall}>
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>Update Application Tracker</h3>
                <p className={styles.modalSubtitle}>{editingTrackerItem.schemeName}</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setTrackerEditModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveTrackerUpdate} className={styles.modalForm}>
              <div className={styles.modalBodySmall}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel} htmlFor="tracker-status-select">
                    Current Application Status <span className={styles.requiredStar}>*</span>
                  </label>
                  <select
                    id="tracker-status-select"
                    className={styles.formSelect}
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as TrackerApplicationStatus)}
                    required
                  >
                    {TRACKER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel} htmlFor="tracker-app-date">
                    Application Date <span className={styles.optionalNote}>(optional)</span>
                  </label>
                  <input
                    id="tracker-app-date"
                    type="date"
                    className={styles.formInput}
                    value={formAppDate}
                    onChange={(e) => setFormAppDate(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel} htmlFor="tracker-notes">
                    Personal Notes & Next Steps
                  </label>
                  <textarea
                    id="tracker-notes"
                    className={styles.formTextarea}
                    rows={4}
                    placeholder="e.g. Gathered Aadhaar and 12th marksheet; need Tahsildar income certificate next Tuesday."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.modalActionsSmall}>
                <button
                  type="button"
                  className={styles.modalCancelBtn}
                  onClick={() => setTrackerEditModalOpen(false)}
                  disabled={updatingTracker}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.modalSubmitBtn}
                  disabled={updatingTracker}
                >
                  {updatingTracker ? 'Saving Changes...' : 'Save Tracker Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 3: TRACKING HISTORY MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {historyModalOpen && historyItem && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCardSmall}>
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>Tracking History</h3>
                <p className={styles.modalSubtitle}>{historyItem.schemeName}</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setHistoryModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBodySmall}>
              {historyItem.history && historyItem.history.length > 0 ? (
                <div className={styles.historyTimeline}>
                  {historyItem.history.map((h, idx) => (
                    <div key={idx} className={styles.timelineItem}>
                      <div className={styles.timelineDot} />
                      <div className={styles.timelineContent}>
                        <div className={styles.timelineHeader}>
                          <span className={styles.trackerStatusBadge} data-status={h.status}>
                            {h.status}
                          </span>
                          <span className={styles.timelineTime}>
                            {new Date(h.changedAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        {h.notes && <p className={styles.timelineNotes}>{h.notes}</p>}
                        {h.applicationDate && (
                          <span className={styles.timelineAppDate}>
                            Application Date: {h.applicationDate}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyTimelineText}>No previous status changes recorded yet.</p>
              )}
            </div>

            <div className={styles.modalActionsSmall}>
              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={() => setHistoryModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
