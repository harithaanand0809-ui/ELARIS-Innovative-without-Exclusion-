import React, { useState, useEffect, useRef } from 'react';
import styles from './TransportExplorerModal.module.css';
import { studentService } from '../../services/studentService';

interface TransportExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TransportExplorerModal: React.FC<TransportExplorerModalProps> = ({
  isOpen,
  onClose,
}) => {
  // Navigation & View state
  const [activeTab, setActiveTab] = useState<'all' | 'tn' | 'free' | 'recommended' | 'applications'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Categories & Metadata
  const [categories, setCategories] = useState<{ name: string; icon: string; description: string; count: number }[]>([]);
  const [states, setStates] = useState<{ name: string; count: number }[]>([]);
  const [transportTypes, setTransportTypes] = useState<{ name: string; count: number }[]>([]);
  const [totalSchemes, setTotalSchemes] = useState<number>(0);
  const [freeCount, setFreeCount] = useState<number>(0);
  const [tnCount, setTnCount] = useState<number>(0);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBenefitType, setSelectedBenefitType] = useState<string>('All');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedTransportType, setSelectedTransportType] = useState<string>('All');
  const [selectedEligibility, setSelectedEligibility] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('default'); // Default: Free first & Tamil Nadu first!
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(false);

  // Schemes listing state
  const [schemes, setSchemes] = useState<any[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Recommended state
  const [recommendedSchemes, setRecommendedSchemes] = useState<any[]>([]);
  const [studentProfile, setStudentProfile] = useState<any>(null);

  // Details dialog state
  const [selectedSchemeForDetails, setSelectedSchemeForDetails] = useState<any | null>(null);

  // Travel Pass Application dialog state
  const [selectedSchemeForApp, setSelectedSchemeForApp] = useState<any | null>(null);
  const [appPassType, setAppPassType] = useState<string>('Free Student Bus Pass');
  const [appSource, setAppSource] = useState<string>('');
  const [appDestination, setAppDestination] = useState<string>('College Campus');
  const [appRoute, setAppRoute] = useState<string>('');
  const [appRequirements, setAppRequirements] = useState<string>('');
  const [appPhone, setAppPhone] = useState<string>('');
  const [isSubmittingApp, setIsSubmittingApp] = useState<boolean>(false);
  const [appSuccessMsg, setAppSuccessMsg] = useState<string>('');

  // Student Submitted Applications state
  const [myApplications, setMyApplications] = useState<any[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState<boolean>(false);

  // Ref to scroll container
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Lock background body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      loadCategories();
      loadRecommended();
      loadStudentApplications();
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const loadCategories = async () => {
    try {
      const data = await studentService.getTransportCategories();
      if (data) {
        setCategories(data.categories || []);
        setStates(data.states || []);
        setTransportTypes(data.transportTypes || []);
        setTotalSchemes(data.totalSchemes || 1050);
        setFreeCount(data.freeCount || 459);
        setTnCount(data.tnCount || 695);
      }
    } catch (err) {
      console.error('Failed to load transport categories', err);
    }
  };

  const loadRecommended = async () => {
    try {
      const data = await studentService.getRecommendedTransportSchemes();
      if (data && data.recommended) {
        setRecommendedSchemes(data.recommended);
        setStudentProfile(data.studentProfile);
      }
    } catch (err) {
      console.error('Failed to load recommended transport schemes', err);
    }
  };

  const loadStudentApplications = async () => {
    setIsLoadingApps(true);
    try {
      const list = await studentService.getStudentTransportApplications();
      setMyApplications(list || []);
    } catch (err) {
      console.error('Failed to load travel pass applications', err);
    } finally {
      setIsLoadingApps(false);
    }
  };

  // Fetch schemes from backend (debounced)
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      fetchSchemes(1, false);
    }, 250);

    return () => clearTimeout(timer);
  }, [
    isOpen,
    activeTab,
    searchQuery,
    selectedCategory,
    selectedBenefitType,
    selectedState,
    selectedTransportType,
    selectedEligibility,
    sortBy,
    bookmarkedOnly,
  ]);

  const fetchSchemes = async (pageNum: number, isAppend: boolean) => {
    if (isAppend) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }

    try {
      const params: any = {
        page: pageNum,
        limit: 12,
        search: searchQuery.trim() || undefined,
        category: selectedCategory !== 'All' ? selectedCategory : undefined,
        benefitType: selectedBenefitType !== 'All' ? selectedBenefitType : undefined,
        state: activeTab === 'tn' ? 'Tamil Nadu' : selectedState !== 'All' ? selectedState : undefined,
        isFree: activeTab === 'free' ? true : undefined,
        isTamilNadu: activeTab === 'tn' ? true : undefined,
        transportType: selectedTransportType !== 'All' ? selectedTransportType : undefined,
        eligibility: selectedEligibility !== 'All' ? selectedEligibility : undefined,
        sortBy,
        bookmarkedOnly: bookmarkedOnly || undefined,
      };

      const res = await studentService.getTransportSchemes(params);

      if (res && res.schemes) {
        if (isAppend) {
          setSchemes((prev) => [...prev, ...res.schemes]);
        } else {
          setSchemes(res.schemes);
        }
        setPage(pageNum);
        setHasMore(res.hasMore || false);
        if (res.total) setTotalSchemes(res.total);
        if (res.freeCount) setFreeCount(res.freeCount);
        if (res.tnCount) setTnCount(res.tnCount);
      }
    } catch (err) {
      console.error('Failed to fetch transport schemes', err);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const handleLoadMore = () => {
    if (hasMore && !isLoadingMore) {
      fetchSchemes(page + 1, true);
    }
  };

  const handleToggleBookmark = async (schemeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await studentService.bookmarkTransportScheme(schemeId);
      if (res && res.success) {
        setSchemes((prev) =>
          prev.map((s) =>
            s.schemeId === schemeId || s.id === schemeId
              ? { ...s, isBookmarked: res.bookmarked, bookmarkCount: res.bookmarkCount }
              : s
          )
        );
        setRecommendedSchemes((prev) =>
          prev.map((s) =>
            s.schemeId === schemeId || s.id === schemeId
              ? { ...s, isBookmarked: res.bookmarked }
              : s
          )
        );
      }
    } catch (err) {
      console.error('Failed to toggle bookmark', err);
    }
  };

  const handleSubmitApplication = async () => {
    if (!selectedSchemeForApp) return;
    if (!appRequirements.trim()) {
      alert('Please enter your daily travel requirements or commuting route.');
      return;
    }

    setIsSubmittingApp(true);
    try {
      const res = await studentService.submitTransportApplication({
        schemeId: selectedSchemeForApp.schemeId || selectedSchemeForApp.id,
        passType: appPassType,
        sourceLocation: appSource,
        destinationLocation: appDestination,
        routeDetails: appRoute,
        travelRequirements: appRequirements,
        contactPhone: appPhone,
      });

      if (res && res.success) {
        setAppSuccessMsg('Official Student Travel Pass Application submitted successfully to the Campus Transport Directorate.');
        setAppRequirements('');
        setAppSource('');
        setAppRoute('');
        setAppPhone('');
        loadStudentApplications();
        setTimeout(() => {
          setSelectedSchemeForApp(null);
          setAppSuccessMsg('');
          setActiveTab('applications');
        }, 1500);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit transport application');
    } finally {
      setIsSubmittingApp(false);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedBenefitType('All');
    setSelectedState('All');
    setSelectedTransportType('All');
    setSelectedEligibility('All');
    setSortBy('default');
    setBookmarkedOnly(false);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* 1. FIXED MODAL HEADER */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🚌</div>
            <div>
              <h2 className={styles.headerTitle}>
                Transport Concession & Travel Pass
                <span className={styles.badgeTotal}>{totalSchemes.toLocaleString()}+ Genuine Schemes</span>
                <span className={styles.badgeTnPriority}>⭐ Tamil Nadu First</span>
              </h2>
              <p className={styles.headerSub}>
                Comprehensive Student Bus Passes, Railway Concessions, Metro Transit & Rural Mobility Explorer
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            title="Close Explorer"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {/* 2. PRIORITY TIER & HOTLINES BANNER */}
        <div className={styles.priorityRibbon}>
          <div className={styles.priorityPillGroup}>
            <span className={styles.priorityItemFree} title="Free travel schemes appear first!">
              🟢 Priority 1: 100% Free Travel First ({freeCount} Schemes)
            </span>
            <span className={styles.priorityItemTN} title="Tamil Nadu schemes prioritized within every tier">
              ⭐ Tamil Nadu Primary ({tnCount} Schemes)
            </span>
            <span className={styles.priorityItemSubsidized}>
              🟡 Priority 2: 50% - 75% Subsidized
            </span>
          </div>

          <div className={styles.hotlineGroup}>
            <a href="tel:18004256151" className={styles.hotlineItem} title="TNSTC Helpline">
              🛣️ TNSTC: 1800-425-6151
            </a>
            <a href="tel:04423455858" className={styles.hotlineItem} title="MTC Chennai Helpline">
              🏙️ MTC: 044-23455858
            </a>
            <a href="tel:139" className={styles.hotlineItem} title="Indian Railways Passenger Enquiry">
              🚆 Southern Railway: 139
            </a>
            <a href="tel:18604251515" className={styles.hotlineItem} title="Chennai Metro Customer Care">
              🚇 CMRL: 1860-425-1515
            </a>
          </div>
        </div>

        {/* 3. TAB NAVIGATION */}
        <div className={styles.tabNav}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('all')}
          >
            🌐 All Concessions ({totalSchemes.toLocaleString()}+)
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'tn' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('tn')}
          >
            ⭐ Tamil Nadu Special ({tnCount})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'free' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('free')}
          >
            🟢 100% Free Travel Only ({freeCount})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'recommended' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('recommended')}
          >
            🎯 Recommended for You
            {recommendedSchemes.length > 0 && (
              <span className={styles.tabBadge}>{recommendedSchemes.length}</span>
            )}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'applications' ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setActiveTab('applications');
              loadStudentApplications();
            }}
          >
            📋 My Travel Passes & Applications
            {myApplications.length > 0 && (
              <span className={styles.tabBadge}>{myApplications.length}</span>
            )}
          </button>
        </div>

        {/* 4. 16 CATEGORIES PILLS CAROUSEL (Visible on All, TN, and Free tabs) */}
        {(activeTab === 'all' || activeTab === 'tn' || activeTab === 'free') && (
          <div className={styles.categoryPills}>
            <button
              type="button"
              className={`${styles.catPill} ${selectedCategory === 'All' ? styles.catPillActive : ''}`}
              onClick={() => setSelectedCategory('All')}
            >
              <span>🌐 All 16 Categories</span>
              <span className={styles.catCount}>{totalSchemes}</span>
            </button>
            {categories.map((c) => (
              <button
                key={c.name}
                type="button"
                className={`${styles.catPill} ${selectedCategory === c.name ? styles.catPillActive : ''}`}
                onClick={() => setSelectedCategory(c.name)}
                title={c.description}
              >
                <span>{c.icon} {c.name}</span>
                <span className={styles.catCount}>{c.count}</span>
              </button>
            ))}
          </div>
        )}

        {/* 5. SEARCH & MULTI-FILTER TOOLBAR */}
        {(activeTab === 'all' || activeTab === 'tn' || activeTab === 'free') && (
          <div className={styles.toolbar}>
            <div className={styles.searchRow}>
              <div className={styles.searchBox}>
                <span className={styles.searchIcon}>🔍</span>
                <input
                  type="text"
                  placeholder="Search by scheme title, transport corporation (TNSTC, MTC, Southern Railway), district, route..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={styles.searchInput}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    onClick={() => setSearchQuery('')}
                  >
                    &times;
                  </button>
                )}
              </div>
            </div>

            <div className={styles.filtersRow}>
              {/* Benefit Type */}
              <select
                className={styles.filterSelect}
                value={selectedBenefitType}
                onChange={(e) => setSelectedBenefitType(e.target.value)}
              >
                <option value="All">All Benefit Types</option>
                <option value="FREE TRAVEL">🟢 100% Free Travel</option>
                <option value="HIGHLY SUBSIDIZED">🟡 Highly Subsidized (50-75% Off)</option>
                <option value="LOW-COST PASS">🔵 Low-Cost Pass (20-40% Off)</option>
                <option value="TRAVEL ASSISTANCE">🟣 Travel Assistance / Grant</option>
              </select>

              {/* State Filter (Disabled if TN special tab is selected) */}
              {activeTab !== 'tn' && (
                <select
                  className={styles.filterSelect}
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                >
                  <option value="All">All States (Tamil Nadu First)</option>
                  <option value="Tamil Nadu">Tamil Nadu (Primary Focus)</option>
                  <option value="Karnataka">Karnataka (KSRTC & BMTC)</option>
                  <option value="Kerala">Kerala (KSRTC)</option>
                  <option value="Andhra Pradesh">Andhra Pradesh (APSRTC)</option>
                  <option value="Telangana">Telangana (TSRTC)</option>
                  <option value="Maharashtra">Maharashtra (MSRTC & BEST)</option>
                  <option value="Delhi">Delhi (DTC & DMRC)</option>
                  <option value="Gujarat">Gujarat (GSRTC)</option>
                  <option value="Rajasthan">Rajasthan (RSRTC)</option>
                  <option value="Uttar Pradesh">Uttar Pradesh (UPSRTC)</option>
                  <option value="West Bengal">West Bengal (WBTC)</option>
                </select>
              )}

              {/* Transport Type */}
              <select
                className={styles.filterSelect}
                value={selectedTransportType}
                onChange={(e) => setSelectedTransportType(e.target.value)}
              >
                <option value="All">All Transport Modes</option>
                <option value="Bus">Government & City Bus</option>
                <option value="Suburban Train">Suburban Train (Southern Railway)</option>
                <option value="Metro">Metro Rail (CMRL & Rapid Transit)</option>
                <option value="Intercity">Intercity Express (SETC)</option>
                <option value="Rural Transport">Rural Feeder Mini-Bus</option>
              </select>

              {/* Eligibility */}
              <select
                className={styles.filterSelect}
                value={selectedEligibility}
                onChange={(e) => setSelectedEligibility(e.target.value)}
              >
                <option value="All">All Beneficiaries</option>
                <option value="All Enrolled Students">All Enrolled Students</option>
                <option value="Rural Scholars">Rural Scholars</option>
                <option value="Hostel Boarders">Hostel Boarders</option>
                <option value="Differently-Abled Students">Differently-Abled Students</option>
                <option value="BPL Students">BPL / Ration Card Scholars</option>
              </select>

              {/* Sort By (Explicit user requirements) */}
              <select
                className={styles.filterSelect}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="default">Sort: Free Schemes First & Tamil Nadu First</option>
                <option value="tn_first">Sort: Tamil Nadu First</option>
                <option value="discount_first">Sort: Highest Subsidy Percentage First</option>
                <option value="cost_first">Sort: Lowest Student Travel Cost First</option>
                <option value="deadline">Sort: Nearest Application Deadline</option>
                <option value="recent">Sort: Recently Added</option>
                <option value="verified">Sort: Recently Verified</option>
                <option value="alphabetical">Sort: Alphabetical (A-Z)</option>
              </select>

              {/* Bookmarked Filter */}
              <label className={styles.filterCheckboxLabel}>
                <input
                  type="checkbox"
                  checked={bookmarkedOnly}
                  onChange={(e) => setBookmarkedOnly(e.target.checked)}
                />
                ★ My Bookmarked
              </label>

              {/* Reset button */}
              {(searchQuery ||
                selectedCategory !== 'All' ||
                selectedBenefitType !== 'All' ||
                selectedState !== 'All' ||
                selectedTransportType !== 'All' ||
                selectedEligibility !== 'All' ||
                sortBy !== 'default' ||
                bookmarkedOnly) && (
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={handleResetFilters}
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* 6. MODAL BODY: DEDICATED INDEPENDENT VERTICAL SCROLL AREA */}
        <div className={styles.modalBody} ref={scrollContainerRef}>
          {/* TAB 1, 2, 3: SCHEME LISTINGS */}
          {(activeTab === 'all' || activeTab === 'tn' || activeTab === 'free') && (
            <>
              <div className={styles.resultsBar}>
                <span className={styles.resultsCount}>
                  Showing <strong>{schemes.length}</strong> of <strong>{totalSchemes.toLocaleString()}</strong> verified transport opportunities
                  {activeTab === 'tn' && ' (Tamil Nadu Special Focus)'}
                  {activeTab === 'free' && ' (100% Free Travel Only)'}
                  {selectedCategory !== 'All' && ` in ${selectedCategory}`}
                </span>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                  ⚡ Free schemes prioritized &bull; Tamil Nadu displayed first
                </span>
              </div>

              {isLoading ? (
                <div className={styles.loadingState}>
                  <div className={styles.spinner} />
                  <span>Loading genuine Transport concessions & travel passes...</span>
                </div>
              ) : schemes.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🚌</div>
                  <h4 className={styles.emptyTitle}>No matching transport schemes found</h4>
                  <p className={styles.emptySub}>
                    Try adjusting your search keywords, clearing specific transport filters, or exploring all Tamil Nadu and national concessions.
                  </p>
                  <button type="button" className={styles.btnLoadMore} onClick={handleResetFilters}>
                    Reset Search & Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className={styles.schemeGrid}>
                    {schemes.map((s) => {
                      let benefitBadgeClass = styles.badgeBenefitFree;
                      if (s.benefitType === 'HIGHLY SUBSIDIZED') benefitBadgeClass = styles.badgeBenefitSubsidized;
                      else if (s.benefitType === 'LOW-COST PASS') benefitBadgeClass = styles.badgeBenefitLowCost;
                      else if (s.benefitType === 'TRAVEL ASSISTANCE') benefitBadgeClass = styles.badgeBenefitAssistance;

                      return (
                        <div
                          key={s.schemeId || s.id}
                          className={`${styles.card} ${s.isFree ? styles.cardFree : ''} ${s.isTamilNadu ? styles.cardTN : ''}`}
                        >
                          <div>
                            <div className={styles.cardTop}>
                              <div className={styles.tagsGroup}>
                                <span className={benefitBadgeClass}>{s.benefitType || 'CONCESSION'}</span>
                                {s.isTamilNadu && <span className={styles.badgeTN}>⭐ Tamil Nadu</span>}
                                <span className={styles.categoryBadge}>{s.category}</span>
                              </div>
                              <button
                                type="button"
                                className={`${styles.bookmarkBtn} ${s.isBookmarked ? styles.bookmarkBtnActive : ''}`}
                                onClick={(e) => handleToggleBookmark(s.schemeId || s.id, e)}
                                title={s.isBookmarked ? 'Remove Bookmark' : 'Add to Travel Tracker'}
                              >
                                ★
                              </button>
                            </div>

                            <h3 className={styles.cardTitle}>{s.title}</h3>
                            <div className={styles.cardProvider}>
                              🏛️ {s.provider} &bull; {s.state} {s.district && `(${s.district})`}
                            </div>
                            <p className={styles.cardDesc}>{s.description}</p>

                            <div className={styles.cardMetaBlock}>
                              <div className={styles.metaRow}>
                                <span className={styles.metaLabel}>Student Travel Cost:</span>
                                <span className={`${styles.metaValue} ${s.isFree ? styles.costFree : styles.costSubsidized}`}>
                                  {s.studentTravelCost}
                                </span>
                              </div>
                              <div className={styles.metaRow}>
                                <span className={styles.metaLabel}>Transit Mode:</span>
                                <span className={styles.metaValue}>{s.transportType}</span>
                              </div>
                              <div className={styles.metaRow}>
                                <span className={styles.metaLabel}>Coverage Area:</span>
                                <span className={styles.metaValue}>
                                  {s.district || s.state}
                                </span>
                              </div>
                              <div className={styles.metaRow}>
                                <span className={styles.metaLabel}>Application Window:</span>
                                <span className={styles.metaValue}>
                                  {s.applicationDeadline || 'Academic Year 2026-27'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className={styles.cardActions}>
                            <button
                              type="button"
                              className={styles.btnDetails}
                              onClick={() => setSelectedSchemeForDetails(s)}
                            >
                              👁 Details
                            </button>
                            <a
                              href={s.officialApplicationUrl || s.officialSourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.btnApply}
                              title="Visit Official Transport Authority"
                            >
                              Apply ↗
                            </a>
                            <button
                              type="button"
                              className={styles.btnRequest}
                              onClick={() => setSelectedSchemeForApp(s)}
                              title="Submit Campus Travel Pass Application"
                            >
                              Apply for Pass 🎫
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Load More Button */}
                  <div className={styles.loadMoreWrapper}>
                    {hasMore ? (
                      <button
                        type="button"
                        className={styles.btnLoadMore}
                        onClick={handleLoadMore}
                        disabled={isLoadingMore}
                      >
                        {isLoadingMore ? (
                          <>
                            <div className={styles.spinner} style={{ width: '16px', height: '16px', borderWidth: '2px' }} />
                            Loading More Schemes...
                          </>
                        ) : (
                          `Load More Transport Schemes (Showing ${schemes.length} of ${totalSchemes.toLocaleString()})`
                        )}
                      </button>
                    ) : (
                      <span className={styles.showingText}>
                        🎉 Showing all available transport schemes ({schemes.length} of {totalSchemes.toLocaleString()})
                      </span>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB 4: RECOMMENDED FOR YOU */}
          {activeTab === 'recommended' && (
            <div>
              <div className={styles.resultsBar}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0F172A', fontWeight: 800 }}>
                    🎯 Personalized Travel Concessions Based on Scholar Profile
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                    Matched for: {studentProfile?.department || 'Engineering'} &bull; Year: {studentProfile?.year || 'Current'} &bull; State: {studentProfile?.state || 'Tamil Nadu'}
                    {studentProfile?.isBplVerified && ' &bull; Verified BPL Beneficiary'}
                  </p>
                </div>
              </div>

              <div className={styles.schemeGrid} style={{ marginTop: '14px' }}>
                {recommendedSchemes.map((s) => (
                  <div key={s.schemeId || s.id} className={`${styles.card} ${s.isFree ? styles.cardFree : ''}`}>
                    <div>
                      <div className={styles.cardTop}>
                        <div className={styles.tagsGroup}>
                          <span className={styles.badgeBenefitFree}>{s.benefitType}</span>
                          <span className={styles.badgeTN}>⭐ Tamil Nadu</span>
                        </div>
                        <button
                          type="button"
                          className={`${styles.bookmarkBtn} ${s.isBookmarked ? styles.bookmarkBtnActive : ''}`}
                          onClick={(e) => handleToggleBookmark(s.schemeId || s.id, e)}
                        >
                          ★
                        </button>
                      </div>

                      <div className={`${styles.matchRibbon} ${styles.matchEligible}`}>
                        <span>{s.matchLabel || '🎯 100% Free Tamil Nadu Student Bus Pass Available'}</span>
                      </div>

                      <h3 className={styles.cardTitle}>{s.title}</h3>
                      <div className={styles.cardProvider}>🏛️ {s.provider}</div>
                      <p className={styles.cardDesc}>{s.description}</p>

                      <div className={styles.cardMetaBlock}>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Cost / Concession:</span>
                          <span className={`${styles.metaValue} ${styles.costFree}`}>{s.studentTravelCost}</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Transit Mode:</span>
                          <span className={styles.metaValue}>{s.transportType}</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Hotline:</span>
                          <span className={styles.metaValue}>{s.emergencyContact || '1800-425-6151'}</span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.btnDetails}
                        onClick={() => setSelectedSchemeForDetails(s)}
                      >
                        👁 Details
                      </button>
                      <a
                        href={s.officialApplicationUrl || s.officialSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.btnApply}
                      >
                        Apply Officially ↗
                      </a>
                      <button
                        type="button"
                        className={styles.btnRequest}
                        onClick={() => setSelectedSchemeForApp(s)}
                      >
                        Apply for Pass 🎫
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: MY TRAVEL PASSES & APPLICATIONS */}
          {activeTab === 'applications' && (
            <div>
              <div className={styles.resultsBar}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0F172A', fontWeight: 800 }}>
                    📋 My Student Travel Pass & Concession Applications
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                    Track government bus pass endorsements, railway concession tokens, and smart card allocations
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={loadStudentApplications}
                >
                  🔄 Refresh Status
                </button>
              </div>

              {isLoadingApps ? (
                <div className={styles.loadingState}>
                  <div className={styles.spinner} />
                  <span>Loading your submitted travel pass applications...</span>
                </div>
              ) : myApplications.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🎫</div>
                  <h4 className={styles.emptyTitle}>No travel pass applications submitted yet</h4>
                  <p className={styles.emptySub}>
                    Browse any transport scheme in the explorer and click <strong>Apply for Pass 🎫</strong> to request student bus passes, railway concessions, or campus mobility aid.
                  </p>
                  <button
                    type="button"
                    className={styles.btnLoadMore}
                    onClick={() => setActiveTab('all')}
                  >
                    Browse Transport Schemes
                  </button>
                </div>
              ) : (
                <div className={styles.trackerWrapper} style={{ marginTop: '16px' }}>
                  <table className={styles.trackerTable}>
                    <thead>
                      <tr>
                        <th>Application ID</th>
                        <th>Transport Scheme</th>
                        <th>Pass Type</th>
                        <th>Commuting Route</th>
                        <th>Submitted On</th>
                        <th>Status</th>
                        <th>Admin Verification Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myApplications.map((app) => {
                        let statusClass = styles.statusSubmitted;
                        if (app.applicationStatus === 'Under Review') statusClass = styles.statusUnderReview;
                        else if (app.applicationStatus === 'Approved') statusClass = styles.statusApproved;
                        else if (app.applicationStatus === 'Rejected') statusClass = styles.statusRejected;
                        else if (app.applicationStatus === 'Completed') statusClass = styles.statusCompleted;

                        return (
                          <tr key={app.applicationId || app.id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#7C18D4' }}>
                              {app.applicationId || app.id}
                            </td>
                            <td>
                              <strong>{app.schemeTitle}</strong>
                              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{app.provider}</div>
                            </td>
                            <td>{app.passType}</td>
                            <td>
                              <div style={{ fontSize: '0.78rem', color: '#0F172A', fontWeight: 600 }}>
                                {app.sourceLocation ? `${app.sourceLocation} → ${app.destinationLocation}` : 'Home → Campus'}
                              </div>
                              {app.routeDetails && (
                                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Route: {app.routeDetails}</div>
                              )}
                            </td>
                            <td>{new Date(app.submittedAt || app.createdAt).toLocaleDateString()}</td>
                            <td>
                              <span className={`${styles.statusPill} ${statusClass}`}>
                                {app.applicationStatus || app.status || 'Submitted'}
                              </span>
                            </td>
                            <td>
                              {app.adminRemarks ? (
                                <span style={{ color: '#0F172A', fontWeight: 600 }}>{app.adminRemarks}</span>
                              ) : (
                                <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>Pending institutional verification</span>
                              )}
                              {app.validityPeriod && (
                                <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 700 }}>
                                  Validity: {app.validityPeriod}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 7. SCHEME DETAILS DIALOG MODAL */}
        {selectedSchemeForDetails && (
          <div className={styles.dialogOverlay} onClick={() => setSelectedSchemeForDetails(null)}>
            <div className={styles.dialogBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.dialogHeader}>
                <div>
                  <h3 className={styles.dialogTitle}>{selectedSchemeForDetails.title}</h3>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    {selectedSchemeForDetails.provider} &bull; {selectedSchemeForDetails.state}
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  style={{ color: '#475569', background: '#F1F5F9' }}
                  onClick={() => setSelectedSchemeForDetails(null)}
                >
                  &times;
                </button>
              </div>

              <div className={styles.dialogBody}>
                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Overview & Concession Scope
                  </h5>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                    {selectedSchemeForDetails.description}
                  </p>
                </div>

                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Travel Concession Benefits & Fares
                  </h5>
                  <p style={{ margin: '0 0 4px 0', fontSize: '0.82rem', color: selectedSchemeForDetails.isFree ? '#15803D' : '#059669', fontWeight: 800 }}>
                    {selectedSchemeForDetails.studentTravelCost} ({selectedSchemeForDetails.benefitType})
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.8rem', color: '#334155' }}>
                    {selectedSchemeForDetails.benefitsList?.map((b: string, i: number) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{b}</li>
                    )) || <li>{selectedSchemeForDetails.benefits}</li>}
                  </ul>
                </div>

                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Student Eligibility Criteria
                  </h5>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.8rem', color: '#334155' }}>
                    {selectedSchemeForDetails.eligibilityCriteria?.map((c: string, i: number) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{c}</li>
                    )) || <li>Enrolled student in recognized college or institution</li>}
                  </ul>
                </div>

                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Mandatory Documentation
                  </h5>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {selectedSchemeForDetails.requiredDocuments?.map((d: string, i: number) => (
                      <span key={i} className={styles.categoryBadge} style={{ background: '#F1F5F9' }}>
                        📄 {d}
                      </span>
                    )) || <span>College ID Card</span>}
                  </div>
                </div>

                <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    <strong>Official Information Portal:</strong> {selectedSchemeForDetails.officialSourceUrl}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                    <strong>Transport Authority Helpline:</strong> {selectedSchemeForDetails.emergencyContact || '1800-425-6151'}
                  </div>
                </div>
              </div>

              <div className={styles.dialogFooter}>
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={() => setSelectedSchemeForDetails(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className={styles.btnRequest}
                  onClick={() => {
                    const sc = selectedSchemeForDetails;
                    setSelectedSchemeForDetails(null);
                    setSelectedSchemeForApp(sc);
                  }}
                >
                  Apply for Pass 🎫
                </button>
                <a
                  href={selectedSchemeForDetails.officialApplicationUrl || selectedSchemeForDetails.officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnApply}
                >
                  Apply Officially ↗
                </a>
              </div>
            </div>
          </div>
        )}

        {/* 8. STUDENT TRAVEL PASS APPLICATION DIALOG */}
        {selectedSchemeForApp && (
          <div className={styles.dialogOverlay} onClick={() => setSelectedSchemeForApp(null)}>
            <div className={styles.dialogBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.dialogHeader}>
                <div>
                  <h3 className={styles.dialogTitle}>Apply for Student Travel Pass</h3>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Scheme: {selectedSchemeForApp.title}
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  style={{ color: '#475569', background: '#F1F5F9' }}
                  onClick={() => setSelectedSchemeForApp(null)}
                >
                  &times;
                </button>
              </div>

              <div className={styles.dialogBody}>
                {appSuccessMsg ? (
                  <div style={{ padding: '20px', background: '#ECFDF5', borderRadius: '10px', color: '#065F46', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '8px' }}>✓</div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 700 }}>Application Submitted!</h4>
                    <p style={{ margin: 0, fontSize: '0.84rem' }}>{appSuccessMsg}</p>
                  </div>
                ) : (
                  <>
                    <div style={{ background: '#EDE9FE', padding: '10px 14px', borderRadius: '8px', color: '#5B21B6', fontSize: '0.78rem' }}>
                      ℹ️ Your application will be endorsed by the ELARIS Student Welfare Office and routed to the respective transport authority ({selectedSchemeForApp.provider}) for official smart card pass issuance.
                    </div>

                    <div>
                      <label className={styles.formLabel}>Pass Type *</label>
                      <select
                        className={styles.formSelect}
                        value={appPassType}
                        onChange={(e) => setAppPassType(e.target.value)}
                      >
                        <option value="Free Student Bus Pass">Free Student Bus Pass (100% Zero Fare)</option>
                        <option value="Subsidized Bus Concession">Subsidized Bus Concession (50% Off)</option>
                        <option value="Railway Monthly Season Ticket (MST)">Railway Monthly Season Ticket (75% Off)</option>
                        <option value="Metro Student Travel Card">Metro Student Travel Card</option>
                        <option value="Rural Feeder Transit Pass">Rural Feeder Transit Pass</option>
                        <option value="Differently-Abled Mobility Pass">Differently-Abled Free Travel Pass</option>
                      </select>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <label className={styles.formLabel}>Origin / Boarding Station *</label>
                        <input
                          type="text"
                          placeholder="e.g. Tambaram / Villupuram Bus Stand"
                          className={styles.formInput}
                          value={appSource}
                          onChange={(e) => setAppSource(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={styles.formLabel}>Destination / Campus *</label>
                        <input
                          type="text"
                          placeholder="e.g. ELARIS Main Campus"
                          className={styles.formInput}
                          value={appDestination}
                          onChange={(e) => setAppDestination(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={styles.formLabel}>Route Details / Bus Service Numbers (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Route 21G, 570 or Southern Railway Main Line"
                        className={styles.formInput}
                        value={appRoute}
                        onChange={(e) => setAppRoute(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className={styles.formLabel}>Contact Phone Number *</label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        className={styles.formInput}
                        value={appPhone}
                        onChange={(e) => setAppPhone(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className={styles.formLabel}>
                        Commuting Requirements & Remarks *
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Provide details about your daily transit schedule (e.g. daily day-scholar commuter, hosteller weekend travel, rural village transit need)..."
                        className={styles.formTextarea}
                        value={appRequirements}
                        onChange={(e) => setAppRequirements(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>

              {!appSuccessMsg && (
                <div className={styles.dialogFooter}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={() => setSelectedSchemeForApp(null)}
                    disabled={isSubmittingApp}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.btnApply}
                    onClick={handleSubmitApplication}
                    disabled={isSubmittingApp}
                  >
                    {isSubmittingApp ? 'Submitting Application...' : 'Submit Travel Pass Application →'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
