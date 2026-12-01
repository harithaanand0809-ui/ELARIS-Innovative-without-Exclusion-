import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  financialAssistanceService,
  FinancialAssistanceOpportunityItem,
  FinancialAssistanceTrackerItem,
  FinancialAssistanceSavedItem,
  TrackerApplicationStatus,
  AssistanceStats
} from '../../services/financialAssistanceService';
import styles from './FinancialAssistancePage.module.css';

const TRACKER_STATUSES: TrackerApplicationStatus[] = [
  'Interested',
  'Checking Eligibility',
  'Preparing Documents',
  'Ready to Apply',
  'Applied',
  'Awaiting Response',
  'Additional Documents Required',
  'Approved',
  'Rejected',
  'Closed'
];

const FILTER_OPTIONS = [
  'All Opportunities',
  'Bank Education Loans',
  'Government Assistance',
  'Fee Concessions',
  'Fee Reimbursement',
  'Educational Grants',
  'Interest Subsidies',
  'Charitable Trusts',
  'Corporate CSR',
  'Institutional Aid',
  'Emergency Support',
  'Break Recovery Aid'
];

export const FinancialAssistancePage: React.FC = () => {
  const navigate = useNavigate();

  // Tab State: 'catalogue' | 'tracker' | 'saved'
  const [activeTab, setActiveTab] = useState<'catalogue' | 'tracker' | 'saved'>('catalogue');

  // Catalogue State
  const [opportunities, setOpportunities] = useState<FinancialAssistanceOpportunityItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [stats, setStats] = useState<AssistanceStats | null>(null);
  const [loadingOpportunities, setLoadingOpportunities] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const PAGE_SIZE = 24;

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('All Opportunities');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // Tracker & Saved Opportunities State
  const [trackerItems, setTrackerItems] = useState<FinancialAssistanceTrackerItem[]>([]);
  const [savedOpportunities, setSavedOpportunities] = useState<FinancialAssistanceSavedItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loadingTracker, setLoadingTracker] = useState<boolean>(false);
  const [loadingSaved, setLoadingSaved] = useState<boolean>(false);

  // Modal States
  const [selectedOpportunity, setSelectedOpportunity] = useState<FinancialAssistanceOpportunityItem | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);

  // Update Status / Notes Modal State
  const [trackerEditModalOpen, setTrackerEditModalOpen] = useState<boolean>(false);
  const [editingTrackerItem, setEditingTrackerItem] = useState<FinancialAssistanceTrackerItem | null>(null);
  const [formStatus, setFormStatus] = useState<TrackerApplicationStatus>('Interested');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formAppDate, setFormAppDate] = useState<string>('');
  const [updatingTracker, setUpdatingTracker] = useState<boolean>(false);

  // History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [historyItem, setHistoryItem] = useState<FinancialAssistanceTrackerItem | null>(null);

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

  // Load Opportunities from API
  const loadOpportunities = useCallback(async () => {
    setLoadingOpportunities(true);
    try {
      let providerType = '';
      let category = '';
      let isLoan: boolean | string = '';

      if (selectedFilter === 'Bank Education Loans') {
        isLoan = true;
      } else if (selectedFilter === 'Government Assistance') {
        providerType = 'Government';
      } else if (selectedFilter === 'Fee Concessions') {
        category = 'Fee Concessions';
      } else if (selectedFilter === 'Fee Reimbursement') {
        category = 'Fee Reimbursement';
      } else if (selectedFilter === 'Educational Grants') {
        category = 'Educational Grants';
      } else if (selectedFilter === 'Interest Subsidies') {
        category = 'Interest Subsidy';
      } else if (selectedFilter === 'Charitable Trusts') {
        providerType = 'Charitable Trust';
      } else if (selectedFilter === 'Corporate CSR') {
        providerType = 'Corporate CSR';
      } else if (selectedFilter === 'Institutional Aid') {
        providerType = 'Higher Education Institution';
      } else if (selectedFilter === 'Emergency Support') {
        category = 'Emergency Assistance';
      } else if (selectedFilter === 'Break Recovery Aid') {
        category = 'Break Recovery Aid';
      }

      const res = await financialAssistanceService.getOpportunities({
        search: debouncedSearch,
        providerType,
        category,
        isLoan,
        status: selectedStatus,
        page: currentPage,
        limit: PAGE_SIZE
      });

      setOpportunities(res.opportunities);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages || Math.ceil(res.totalCount / PAGE_SIZE) || 1);
      setStats(res.stats);
    } catch (err) {
      console.error('Failed to load financial assistance opportunities:', err);
      showToast('Failed to load financial assistance catalogue.', 'error');
    } finally {
      setLoadingOpportunities(false);
    }
  }, [debouncedSearch, selectedFilter, selectedStatus, currentPage]);

  // Load Tracker Items
  const loadTracker = useCallback(async () => {
    setLoadingTracker(true);
    try {
      const items = await financialAssistanceService.getTracker();
      setTrackerItems(items);
    } catch (err) {
      console.error('Failed to load tracker:', err);
    } finally {
      setLoadingTracker(false);
    }
  }, []);

  // Load Saved Opportunities
  const loadSaved = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const res = await financialAssistanceService.getSavedOpportunities();
      setSavedOpportunities(res.savedOpportunities);
      setSavedIds(new Set(res.savedIds));
    } catch (err) {
      console.error('Failed to load saved opportunities:', err);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  useEffect(() => {
    loadTracker();
    loadSaved();
  }, [loadTracker, loadSaved]);

  // Tracked IDs Set
  const trackedAssistanceIds = useMemo(() => {
    return new Set(trackerItems.map((t) => t.assistanceId));
  }, [trackerItems]);

  // ─────────────────────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────────────────────

  // Add to Tracker
  const handleAddToTracker = async (opportunity: FinancialAssistanceOpportunityItem) => {
    if (trackedAssistanceIds.has(opportunity.assistanceId)) {
      showToast('This opportunity is already present in your Financial Support Tracker.', 'error');
      return;
    }

    try {
      const newItem = await financialAssistanceService.addToTracker({
        assistanceId: opportunity.assistanceId,
        status: 'Interested',
        personalNotes: 'Added from Financial Assistance Catalogue.'
      });
      setTrackerItems((prev) => [newItem, ...prev]);
      showToast(`"${opportunity.assistanceName}" added to your application tracker!`, 'success');
    } catch (err: any) {
      console.error('Add to tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to add opportunity to tracker.', 'error');
    }
  };

  // Toggle Save / Bookmark
  const handleToggleSave = async (opportunity: FinancialAssistanceOpportunityItem) => {
    const isSaved = savedIds.has(opportunity.assistanceId);
    try {
      if (isSaved) {
        await financialAssistanceService.unsaveOpportunity(opportunity.assistanceId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(opportunity.assistanceId);
          return next;
        });
        setSavedOpportunities((prev) => prev.filter((s) => s.assistanceId !== opportunity.assistanceId));
        showToast(`Removed "${opportunity.assistanceName}" from saved opportunities.`, 'success');
      } else {
        const newSaved = await financialAssistanceService.saveOpportunity(opportunity.assistanceId);
        setSavedIds((prev) => new Set(prev).add(opportunity.assistanceId));
        setSavedOpportunities((prev) => [newSaved, ...prev]);
        showToast(`Saved "${opportunity.assistanceName}" to explore later!`, 'success');
      }
    } catch (err) {
      console.error('Save toggle error:', err);
      showToast('Failed to update saved status.', 'error');
    }
  };

  // Open Details Modal
  const handleOpenDetails = (opportunity: FinancialAssistanceOpportunityItem) => {
    setSelectedOpportunity(opportunity);
    setDetailModalOpen(true);
  };

  // Open Edit Modal for Tracker
  const handleOpenEditTracker = (item: FinancialAssistanceTrackerItem) => {
    setEditingTrackerItem(item);
    setFormStatus(item.status);
    setFormNotes(item.personalNotes || '');
    setFormAppDate(item.applicationDate || '');
    setTrackerEditModalOpen(true);
  };

  // Save Tracker Updates
  const handleSaveTrackerUpdates = async () => {
    if (!editingTrackerItem) return;
    setUpdatingTracker(true);

    try {
      const updated = await financialAssistanceService.updateTrackerStatus(editingTrackerItem.trackerId, {
        status: formStatus,
        personalNotes: formNotes,
        applicationDate: formAppDate
      });

      setTrackerItems((prev) =>
        prev.map((t) => (t.trackerId === editingTrackerItem.trackerId ? updated : t))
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
  const handleRemoveTracker = async (item: FinancialAssistanceTrackerItem) => {
    try {
      await financialAssistanceService.removeFromTracker(item.trackerId);
      setTrackerItems((prev) => prev.filter((t) => t.trackerId !== item.trackerId));
      showToast(`Removed "${item.assistanceName}" from your tracker.`, 'success');
    } catch (err: any) {
      console.error('Remove tracker error:', err);
      showToast(err.response?.data?.error || 'Failed to remove opportunity.', 'error');
    }
  };

  // Open History Modal
  const handleOpenHistory = (item: FinancialAssistanceTrackerItem) => {
    setHistoryItem(item);
    setHistoryModalOpen(true);
  };

  // Clear all search and filters
  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedFilter('All Opportunities');
    setSelectedStatus('');
  };

  return (
    <div className={styles.pageContainer}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. HEADER BANNER & STATS                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.headerBanner}>
        <div className={styles.bannerTop}>
          <span className={styles.bannerIcon}>💰</span>
          <h1 className={styles.bannerTitle}>Financial Assistance</h1>
        </div>

        <p className={styles.bannerSubtitle}>
          Discover genuine education loans, tuition fee concessions, institutional fee waivers, and charitable grants
          to reduce the cost of restarting or continuing your education.
        </p>

        {stats && (
          <div className={styles.statsRow}>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.totalAll.toLocaleString()}</span>
              <span className={styles.statPillLabel}>Verified Opportunities</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.loansCount}</span>
              <span className={styles.statPillLabel}>Bank Education Loans</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.grantsCount}</span>
              <span className={styles.statPillLabel}>Grants & Concessions</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.govCount}</span>
              <span className={styles.statPillLabel}>Government Programmes</span>
            </div>
            <div className={styles.statPill}>
              <span className={styles.statPillVal}>{stats.trustsCount + stats.csrCount}</span>
              <span className={styles.statPillLabel}>Charitable Trusts & CSR</span>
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
          <span>💰 Assistance Catalogue</span>
          <span className={styles.tabBadge}>{totalCount.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'tracker' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('tracker')}
        >
          <span>📋 My Financial Support Tracker</span>
          <span className={styles.tabBadge}>{trackerItems.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.navTab} ${activeTab === 'saved' ? styles.navTabActive : ''}`}
          onClick={() => setActiveTab('saved')}
        >
          <span>⭐ Saved Opportunities</span>
          <span className={styles.tabBadge}>{savedOpportunities.length}</span>
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 1: FINANCIAL ASSISTANCE CATALOGUE                         */}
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
                placeholder="Search by assistance name, bank or provider, education level, state, category..."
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
                Showing <strong>{opportunities.length.toLocaleString()}</strong> of{' '}
                <strong>{totalCount.toLocaleString()}</strong> verified financial assistance opportunities
              </span>

              {(selectedFilter !== 'All Opportunities' || searchQuery || selectedStatus) && (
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

          {/* GRID OF OPPORTUNITIES */}
          {loadingOpportunities ? (
            <div className={styles.loadingCard}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading verified financial assistance opportunities...</p>
            </div>
          ) : opportunities.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>🔍</span>
              <h3 className={styles.emptyTitle}>No financial assistance opportunities found</h3>
              <p className={styles.emptyMessage}>
                No financial assistance opportunities found. Try changing your search or filters.
              </p>
              <button
                type="button"
                className={styles.btnActionPrimary}
                onClick={handleClearFilters}
              >
                <span>🔄</span> View All Opportunities
              </button>
            </div>
          ) : (
            <div className={styles.schemeGrid}>
              {opportunities.map((opp) => {
                const inTracker = trackedAssistanceIds.has(opp.assistanceId);
                const isSaved = savedIds.has(opp.assistanceId);

                return (
                  <div
                    key={opp.assistanceId}
                    className={`${styles.schemeCard} ${opp.isLoan ? styles.schemeCardLoan : ''}`}
                  >
                    <div className={styles.schemeCardHeader}>
                      <div className={styles.badgeRow}>
                        <span className={styles.providerBadge}>{opp.providerType}</span>
                        <span className={styles.categoryBadge}>{opp.assistanceCategory}</span>
                        {opp.isLoan ? (
                          <span className={styles.loanBadge}>🏦 Education Loan (Repayable)</span>
                        ) : (
                          <span className={styles.grantBadge}>🎁 Non-Repayable Grant / Waiver</span>
                        )}
                      </div>

                      <h3 className={styles.schemeTitle}>{opp.assistanceName}</h3>
                      <p className={styles.schemeDept}>{opp.providerName}</p>
                    </div>

                    <p className={styles.schemeDescription}>{opp.description}</p>

                    <div className={styles.schemeMetaBox}>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Financial Benefit:</span>
                        <span
                          className={`${styles.metaValueHighlight} ${
                            opp.isLoan ? styles.metaValueHighlightLoan : styles.metaValueHighlightGrant
                          }`}
                        >
                          {opp.financialBenefit}
                        </span>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Repayment & Terms:</span>
                        <span className={styles.metaSubValue}>{opp.repaymentConditions}</span>
                      </div>

                      {opp.isLoan && opp.interestRate && opp.interestRate !== 'N/A' && (
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Verified Interest Rate:</span>
                          <span className={styles.metaSubValue}>{opp.interestRate}</span>
                        </div>
                      )}

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Eligible Levels:</span>
                        <div className={styles.pillGroup}>
                          {opp.eligibleEducationLevel.map((lvl) => (
                            <span key={lvl} className={styles.smallPill}>
                              {lvl}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Application Deadline:</span>
                        <span className={styles.metaSubValue}>{opp.applicationDeadline}</span>
                      </div>
                    </div>

                    <div className={styles.verificationNoteRow}>
                      <span className={styles.verifiedCheck}>✓ Verified</span>
                      <span className={styles.sourceText}>Source: {opp.source}</span>
                    </div>

                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenDetails(opp)}
                      >
                        <span>👁️</span> View Details
                      </button>

                      <button
                        type="button"
                        className={`${styles.btnActionTracker} ${
                          inTracker ? styles.btnActionTrackerActive : ''
                        }`}
                        onClick={() => handleAddToTracker(opp)}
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
                        onClick={() => handleToggleSave(opp)}
                        title={isSaved ? 'Remove from saved' : 'Save opportunity'}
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
                Showing {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, totalCount)} of {totalCount.toLocaleString()} verified opportunities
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
      {/* TAB 2: MY FINANCIAL SUPPORT TRACKER                           */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'tracker' && (
        <section className={styles.trackerSection}>
          <div className={styles.trackerNoticeBanner}>
            <span className={styles.noticeIcon}>ℹ️</span>
            <div>
              <strong>Personal Tracking Space:</strong> These application statuses and notes are maintained
              directly by you to track your funding search and submissions. ELARIS provides verified information
              and direct links to official funding portals.
            </div>
          </div>

          {loadingTracker ? (
            <div className={styles.loadingCard}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading your financial support tracker...</p>
            </div>
          ) : trackerItems.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>📋</span>
              <h3 className={styles.emptyTitle}>Your tracker is empty</h3>
              <p className={styles.emptyMessage}>
                You haven't added any financial assistance opportunities yet.
              </p>
              <button
                type="button"
                className={styles.btnActionPrimary}
                onClick={() => setActiveTab('catalogue')}
              >
                <span>➕</span> Explore Assistance Catalogue
              </button>
            </div>
          ) : (
            <div className={styles.trackerGrid}>
              {trackerItems.map((item) => (
                <div key={item.trackerId} className={styles.trackerCard}>
                  <div className={styles.trackerCardTop}>
                    <div className={styles.trackerTitleBox}>
                      <div className={styles.badgeRow}>
                        <span className={styles.trackerStatusBadge} data-status={item.status}>
                          {item.status}
                        </span>
                        <span className={styles.categoryBadge}>{item.assistanceCategory}</span>
                        {item.isLoan ? (
                          <span className={styles.loanBadge}>🏦 Repayable Loan</span>
                        ) : (
                          <span className={styles.grantBadge}>🎁 Non-Repayable Grant</span>
                        )}
                      </div>
                      <h3 className={styles.schemeTitle}>{item.assistanceName}</h3>
                      <p className={styles.schemeDept}>{item.providerName}</p>
                    </div>

                    <div className={styles.trackerDatesBox}>
                      <span className={styles.dateLabel}>Date Added:</span>
                      <span className={styles.dateVal}>
                        {new Date(item.dateAdded).toLocaleDateString()}
                      </span>
                      {item.applicationDate && (
                        <>
                          <span className={styles.dateLabel}>Application Date:</span>
                          <span className={styles.dateVal}>{item.applicationDate}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {item.personalNotes && (
                    <div className={styles.notesBlock}>
                      <span className={styles.notesLabel}>Personal Notes:</span>
                      <p className={styles.notesText}>{item.personalNotes}</p>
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

                    {item.officialApplicationLink ? (
                      <a
                        href={item.officialApplicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.btnActionApply}
                      >
                        <span>🔗</span> Open Official Application
                      </a>
                    ) : null}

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
      {/* TAB 3: SAVED OPPORTUNITIES                                    */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'saved' && (
        <section className={styles.savedSection}>
          {loadingSaved ? (
            <div className={styles.loadingCard}>
              <span className={styles.spinner}>⏳</span>
              <p>Loading your saved financial assistance...</p>
            </div>
          ) : savedOpportunities.length === 0 ? (
            <div className={styles.emptyStateCard}>
              <span className={styles.emptyIcon}>⭐</span>
              <h3 className={styles.emptyTitle}>No saved opportunities</h3>
              <p className={styles.emptyMessage}>
                No saved opportunities yet. Save assistance options you want to explore later.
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
              {savedOpportunities.map((saved) => (
                <div key={saved.savedId} className={styles.schemeCard}>
                  <div className={styles.schemeCardHeader}>
                    <div className={styles.badgeRow}>
                      <span className={styles.categoryBadge}>{saved.assistanceCategory}</span>
                      {saved.isLoan ? (
                        <span className={styles.loanBadge}>🏦 Repayable Loan</span>
                      ) : (
                        <span className={styles.grantBadge}>🎁 Non-Repayable Grant</span>
                      )}
                    </div>
                    <h3 className={styles.schemeTitle}>{saved.assistanceName}</h3>
                    <p className={styles.schemeDept}>{saved.providerName}</p>
                  </div>

                  {saved.opportunity && (
                    <div className={styles.schemeMetaBox}>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Benefit:</span>
                        <span className={styles.metaValueHighlight}>
                          {saved.opportunity.financialBenefit}
                        </span>
                      </div>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>Repayment Terms:</span>
                        <span className={styles.metaSubValue}>
                          {saved.opportunity.repaymentConditions}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className={styles.cardActions}>
                    {saved.opportunity && (
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenDetails(saved.opportunity!)}
                      >
                        <span>👁️</span> View Details
                      </button>
                    )}

                    <button
                      type="button"
                      className={styles.btnActionDelete}
                      onClick={async () => {
                        await financialAssistanceService.unsaveOpportunity(saved.assistanceId);
                        setSavedIds((prev) => {
                          const next = new Set(prev);
                          next.delete(saved.assistanceId);
                          return next;
                        });
                        setSavedOpportunities((prev) =>
                          prev.filter((s) => s.assistanceId !== saved.assistanceId)
                        );
                        showToast(`Removed from saved opportunities.`, 'success');
                      }}
                    >
                      <span>🗑️</span> Remove Saved Opportunity
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 1: COMPLETE OPPORTUNITY DETAILS                         */}
      {/* ───────────────────────────────────────────────────────────── */}
      {detailModalOpen && selectedOpportunity && (
        <div className={styles.modalBackdrop} onClick={() => setDetailModalOpen(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleBox}>
                <div className={styles.badgeRow}>
                  <span className={styles.providerBadge}>{selectedOpportunity.providerType}</span>
                  <span className={styles.categoryBadge}>{selectedOpportunity.assistanceCategory}</span>
                  {selectedOpportunity.isLoan ? (
                    <span className={styles.loanBadge}>🏦 Repayable Education Loan</span>
                  ) : (
                    <span className={styles.grantBadge}>🎁 Non-Repayable Financial Aid</span>
                  )}
                </div>
                <h2 className={styles.modalTitle}>{selectedOpportunity.assistanceName}</h2>
                <p className={styles.modalSubtitle}>{selectedOpportunity.providerName}</p>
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
              {/* Description */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>📖 Assistance Description</h4>
                <p className={styles.sectionContent}>{selectedOpportunity.description}</p>
              </div>

              {/* Financial Benefit & Repayment */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>💰 Financial Benefit & Loan Terms</h4>
                <p className={styles.sectionContent}>
                  <strong>Funding Amount:</strong> {selectedOpportunity.financialBenefit}
                </p>
                <p className={styles.sectionContent}>
                  <strong>Repayment Conditions:</strong> {selectedOpportunity.repaymentConditions}
                </p>
                {selectedOpportunity.isLoan && (
                  <p className={styles.sectionContent}>
                    <strong>Interest Rate:</strong> {selectedOpportunity.interestRate}
                  </p>
                )}
              </div>

              {/* Who Can Apply */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>🎯 Eligible Learners & Beneficiaries</h4>
                <div className={styles.pillGroup}>
                  {selectedOpportunity.intendedBeneficiaries.map((b) => (
                    <span key={b} className={styles.smallPill}>
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Eligibility Requirements */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>✅ Eligibility Requirements</h4>
                <ul className={styles.criteriaList}>
                  {selectedOpportunity.eligibilityRequirements.map((req, i) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              </div>

              {/* Required Documents */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>📄 Required Documents</h4>
                <ul className={styles.documentsList}>
                  {selectedOpportunity.requiredDocuments.map((doc, i) => (
                    <li key={i}>{doc}</li>
                  ))}
                </ul>
              </div>

              {/* Application Process */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>📝 Application Process & Deadlines</h4>
                <p className={styles.sectionContent}>
                  <strong>Application Window:</strong> {selectedOpportunity.applicationStartDate} to{' '}
                  {selectedOpportunity.applicationDeadline}
                </p>
                <p className={styles.sectionContent} style={{ whiteSpace: 'pre-line' }}>
                  {selectedOpportunity.applicationProcess}
                </p>
              </div>

              {/* Official Source & Verification */}
              <div className={styles.detailSection}>
                <h4 className={styles.sectionHeading}>🏛️ Official Source & Verification</h4>
                <p className={styles.sectionContent}>
                  <strong>Source:</strong> {selectedOpportunity.source}
                </p>
                <p className={styles.sectionContent}>
                  <strong>Last Verified:</strong> {selectedOpportunity.lastVerifiedDate}
                </p>
              </div>

              {/* Disclaimer Notice */}
              <div className={styles.disclaimerNotice}>
                <span>⚠️</span>
                <div>
                  <strong>Official Notice:</strong> ELARIS provides verified financial aid information and direct links to official
                  provider portals. ELARIS is not affiliated with any bank, trust, or government department, does not issue
                  loans or grants directly, and does not evaluate or approve applications. All applications must be submitted
                  directly through official channels.
                </div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <div className={styles.footerLeft}>
                <button
                  type="button"
                  className={styles.modalBtnTracker}
                  onClick={() => {
                    handleAddToTracker(selectedOpportunity);
                  }}
                  disabled={trackedAssistanceIds.has(selectedOpportunity.assistanceId)}
                >
                  <span>
                    {trackedAssistanceIds.has(selectedOpportunity.assistanceId)
                      ? '✓ In Tracker'
                      : '➕ Add to My Financial Support Tracker'}
                  </span>
                </button>

                <button
                  type="button"
                  className={styles.modalBtnSave}
                  onClick={() => {
                    handleToggleSave(selectedOpportunity);
                  }}
                >
                  <span>
                    {savedIds.has(selectedOpportunity.assistanceId) ? '★ Saved' : '☆ Save Opportunity'}
                  </span>
                </button>
              </div>

              <div className={styles.footerRight}>
                {selectedOpportunity.officialInformationLink && (
                  <a
                    href={selectedOpportunity.officialInformationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondaryLink}
                  >
                    <span>🌐</span> Visit Official Website
                  </a>
                )}

                {selectedOpportunity.officialApplicationLink ? (
                  <a
                    href={selectedOpportunity.officialApplicationLink}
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
                <h3 className={styles.modalTitle}>Update Tracker Status & Notes</h3>
                <p className={styles.modalSubtitle}>{editingTrackerItem.assistanceName}</p>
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
                  placeholder="Record application reference number, required documents collected, branch contacts, or next steps..."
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
                <p className={styles.modalSubtitle}>{historyItem.assistanceName}</p>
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
