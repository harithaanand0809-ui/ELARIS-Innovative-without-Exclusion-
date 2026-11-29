import React, { useState, useEffect, useMemo, useRef } from 'react';
import styles from './FoodNutritionExplorerModal.module.css';
import { studentService } from '../../services/studentService';

interface FoodNutritionExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FoodNutritionExplorerModal: React.FC<FoodNutritionExplorerModalProps> = ({
  isOpen,
  onClose,
}) => {
  // Navigation & View state
  const [activeTab, setActiveTab] = useState<'all' | 'recommended' | 'opportunities' | 'requests'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Categories & Filters metadata
  const [categories, setCategories] = useState<{ name: string; icon: string; description: string; count: number }[]>([]);
  const [providerTypes, setProviderTypes] = useState<{ name: string; count: number }[]>([]);
  const [coverageTypes, setCoverageTypes] = useState<{ name: string; count: number }[]>([]);
  const [totalSchemes, setTotalSchemes] = useState<number>(0);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProviderType, setSelectedProviderType] = useState<string>('All');
  const [selectedCoverageType, setSelectedCoverageType] = useState<string>('All');
  const [selectedEligibility, setSelectedEligibility] = useState<string>('All');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('recommended');
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(false);

  // Schemes listing state
  const [schemes, setSchemes] = useState<any[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Recommended & Opportunities state
  const [recommendedSchemes, setRecommendedSchemes] = useState<any[]>([]);
  const [studentProfile, setStudentProfile] = useState<any>(null);

  // Details dialog state
  const [selectedSchemeForDetails, setSelectedSchemeForDetails] = useState<any | null>(null);

  // Aid Request dialog state
  const [selectedSchemeForAid, setSelectedSchemeForAid] = useState<any | null>(null);
  const [aidDescription, setAidDescription] = useState<string>('');
  const [aidSupportType, setAidSupportType] = useState<string>('Free Meal Support');
  const [aidUrgency, setAidUrgency] = useState<string>('Normal');
  const [aidPhone, setAidPhone] = useState<string>('');
  const [isSubmittingAid, setIsSubmittingAid] = useState<boolean>(false);
  const [aidSuccessMsg, setAidSuccessMsg] = useState<string>('');

  // Student Welfare Requests state
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState<boolean>(false);

  // Ref to maintain scroll container reference
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Lock background body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      loadCategories();
      loadRecommended();
      loadStudentRequests();
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Load Categories & Filter counts
  const loadCategories = async () => {
    try {
      const data = await studentService.getFoodNutritionCategories();
      if (data && data.categories) {
        setCategories(data.categories);
        setProviderTypes(data.providerTypes || []);
        setCoverageTypes(data.coverageTypes || []);
        setTotalSchemes(data.totalSchemes || 1050);
      }
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  // Load Recommended schemes
  const loadRecommended = async () => {
    try {
      const data = await studentService.getRecommendedFoodSchemes();
      if (data && data.recommended) {
        setRecommendedSchemes(data.recommended);
        setStudentProfile(data.studentProfile);
      }
    } catch (err) {
      console.error('Failed to load recommended schemes', err);
    }
  };

  // Load Student Submitted Support Requests
  const loadStudentRequests = async () => {
    setIsLoadingRequests(true);
    try {
      const list = await studentService.getStudentFoodSupportRequests();
      setMyRequests(list || []);
    } catch (err) {
      console.error('Failed to load food support requests', err);
    } finally {
      setIsLoadingRequests(false);
    }
  };

  // Fetch schemes from backend (with debouncing on search)
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      fetchSchemes(1, false);
    }, 250);

    return () => clearTimeout(timer);
  }, [
    isOpen,
    searchQuery,
    selectedCategory,
    selectedProviderType,
    selectedCoverageType,
    selectedEligibility,
    selectedState,
    selectedStatus,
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
        providerType: selectedProviderType !== 'All' ? selectedProviderType : undefined,
        coverageType: selectedCoverageType !== 'All' ? selectedCoverageType : undefined,
        eligibility: selectedEligibility !== 'All' ? selectedEligibility : undefined,
        state: selectedState !== 'All' ? selectedState : undefined,
        status: selectedStatus !== 'All' ? selectedStatus : undefined,
        sortBy,
        bookmarkedOnly: bookmarkedOnly || undefined,
      };

      const res = await studentService.getFoodNutritionSchemes(params);

      if (res && res.schemes) {
        if (isAppend) {
          setSchemes((prev) => [...prev, ...res.schemes]);
        } else {
          setSchemes(res.schemes);
        }
        setPage(pageNum);
        setHasMore(res.hasMore || false);
        if (res.total) setTotalSchemes(res.total);
      }
    } catch (err) {
      console.error('Failed to fetch food schemes', err);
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

  // Toggle Bookmark
  const handleToggleBookmark = async (schemeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await studentService.bookmarkFoodScheme(schemeId);
      if (res && res.success) {
        setSchemes((prev) =>
          prev.map((s) =>
            s.schemeId === schemeId || s.id === schemeId
              ? { ...s, isBookmarked: res.bookmarked, bookmarkCount: res.bookmarkCount !== undefined ? res.bookmarkCount : (s.bookmarkCount || 0) }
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

  // Submit Official Support Request
  const handleSubmitAidRequest = async () => {
    if (!selectedSchemeForAid) return;
    if (!aidDescription.trim()) {
      alert('Please enter your specific nutritional or mess support requirements.');
      return;
    }

    setIsSubmittingAid(true);
    try {
      const res = await studentService.submitFoodSupportRequest({
        schemeId: selectedSchemeForAid.schemeId || selectedSchemeForAid.id,
        schemeTitle: selectedSchemeForAid.title,
        provider: selectedSchemeForAid.provider,
        category: selectedSchemeForAid.category,
        requestDescription: aidDescription,
        supportType: aidSupportType,
        urgencyLevel: aidUrgency,
        contactPhone: aidPhone,
      });

      if (res && res.success) {
        setAidSuccessMsg('Your official Food & Nutrition Support Request has been successfully submitted to Campus Student Welfare.');
        setAidDescription('');
        setAidPhone('');
        loadStudentRequests();
        setTimeout(() => {
          setSelectedSchemeForAid(null);
          setAidSuccessMsg('');
          setActiveTab('requests');
        }, 1500);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit food support request');
    } finally {
      setIsSubmittingAid(false);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedProviderType('All');
    setSelectedCoverageType('All');
    setSelectedEligibility('All');
    setSelectedState('All');
    setSelectedStatus('All');
    setSortBy('recommended');
    setBookmarkedOnly(false);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* 1. FIXED MODAL HEADER */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🍴</div>
            <div>
              <h2 className={styles.headerTitle}>
                Campus Food & Nutrition Support
                <span className={styles.badgeTotal}>{totalSchemes.toLocaleString()}+ Genuine Schemes</span>
              </h2>
              <p className={styles.headerSub}>
                Comprehensive National, State & Campus Dining Welfare Explorer for Inclusive Scholar Nutrition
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

        {/* 2. EMERGENCY HELPLINE BANNER */}
        <div className={styles.emergencyBanner}>
          <div className={styles.emergencyLeft}>
            <span>🚨 24x7 Student Nutrition & Food Relief Hotlines:</span>
          </div>
          <div className={styles.emergencyRight}>
            <a href="tel:1967" className={styles.hotlineItem} title="NFSA Food Security Helpline">
              🏛️ NFSA Helpline: 1967
            </a>
            <a href="tel:18001802087" className={styles.hotlineItem} title="Central Food Distribution">
              🌾 DFPD Toll-Free: 1800-180-2087
            </a>
            <a href="tel:1800111955" className={styles.hotlineItem} title="PM POSHAN Student Nutrition">
              🍛 PM POSHAN: 1800-111-955
            </a>
            <a href="tel:108" className={styles.hotlineItem} title="National Emergency">
              🚑 Emergency SOS: 108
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
            🍱 All Schemes ({totalSchemes.toLocaleString()}+)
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
            className={`${styles.tabBtn} ${activeTab === 'opportunities' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('opportunities')}
          >
            ⏳ Important Opportunities
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'requests' ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setActiveTab('requests');
              loadStudentRequests();
            }}
          >
            📋 My Support Requests
            {myRequests.length > 0 && (
              <span className={styles.tabBadge}>{myRequests.length}</span>
            )}
          </button>
        </div>

        {/* 4. 16 CATEGORIES PILLS CAROUSEL (Visible on All Schemes tab) */}
        {activeTab === 'all' && (
          <div className={styles.categoryPills}>
            <button
              type="button"
              className={`${styles.catPill} ${selectedCategory === 'All' ? styles.catPillActive : ''}`}
              onClick={() => setSelectedCategory('All')}
            >
              <span>🌐 All Categories</span>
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

        {/* 5. SEARCH & MULTI-FILTER TOOLBAR (Visible on All Schemes & Opportunities tabs) */}
        {(activeTab === 'all' || activeTab === 'opportunities') && (
          <div className={styles.toolbar}>
            <div className={styles.searchRow}>
              <div className={styles.searchBox}>
                <span className={styles.searchIcon}>🔍</span>
                <input
                  type="text"
                  placeholder="Search by scheme name, provider, food benefit, district, or keywords..."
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
              {/* Provider Type */}
              <select
                className={styles.filterSelect}
                value={selectedProviderType}
                onChange={(e) => setSelectedProviderType(e.target.value)}
              >
                <option value="All">All Providers</option>
                <option value="Central Government">Central Government</option>
                <option value="State Government">State Government</option>
                <option value="Institutional">Campus / Institutional</option>
                <option value="NGO">NGOs</option>
                <option value="Private Foundation">Private Foundations</option>
              </select>

              {/* Coverage Type */}
              <select
                className={styles.filterSelect}
                value={selectedCoverageType}
                onChange={(e) => setSelectedCoverageType(e.target.value)}
              >
                <option value="All">All Meal Types</option>
                <option value="Free Meals">Free Meals</option>
                <option value="Subsidized Breakfast">Subsidized Breakfast</option>
                <option value="Lunch / Midday Meal">Lunch / Midday Meal</option>
                <option value="Hostel Mess Subsidy">Hostel Mess Subsidy</option>
                <option value="Food Coupons">Food Coupons & Vouchers</option>
                <option value="Nutrition Grant">Nutrition & Millet Grant</option>
                <option value="Emergency Food Relief">Emergency Food Relief</option>
              </select>

              {/* Eligibility */}
              <select
                className={styles.filterSelect}
                value={selectedEligibility}
                onChange={(e) => setSelectedEligibility(e.target.value)}
              >
                <option value="All">All Beneficiaries</option>
                <option value="BPL Students">BPL / Ration Card Scholars</option>
                <option value="Rural Scholars">Rural Scholars</option>
                <option value="Hostel Boarders">Hostel Boarders</option>
                <option value="All Enrolled Students">All Enrolled Students</option>
              </select>

              {/* State Filter */}
              <select
                className={styles.filterSelect}
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                <option value="All">All States (Pan-India)</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Kerala">Kerala</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Telangana">Telangana</option>
                <option value="Delhi">Delhi</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="West Bengal">West Bengal</option>
              </select>

              {/* Status Filter */}
              <select
                className={styles.filterSelect}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="available">Available Now</option>
                <option value="upcoming">Upcoming</option>
                <option value="verified">Verified Schemes Only</option>
              </select>

              {/* Sort By */}
              <select
                className={styles.filterSelect}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="recommended">Sort: Recommended for Me</option>
                <option value="recent">Sort: Recently Added</option>
                <option value="verified">Sort: Recently Verified</option>
                <option value="alphabetical">Sort: Alphabetical (A-Z)</option>
                <option value="deadline">Sort: Nearest Deadline</option>
                <option value="financial">Sort: Highest Financial Assistance</option>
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
                selectedProviderType !== 'All' ||
                selectedCoverageType !== 'All' ||
                selectedEligibility !== 'All' ||
                selectedState !== 'All' ||
                selectedStatus !== 'All' ||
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
          {/* TAB 1: ALL SCHEMES */}
          {activeTab === 'all' && (
            <>
              <div className={styles.resultsBar}>
                <span className={styles.resultsCount}>
                  Showing <strong>{schemes.length}</strong> of <strong>{totalSchemes.toLocaleString()}</strong> verified food & nutrition opportunities
                  {selectedCategory !== 'All' && ` in ${selectedCategory}`}
                </span>
              </div>

              {isLoading ? (
                <div className={styles.loadingState}>
                  <div className={styles.spinner} />
                  <span>Loading genuine Food & Nutrition opportunities...</span>
                </div>
              ) : schemes.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🔍</div>
                  <h4 className={styles.emptyTitle}>No matching schemes found</h4>
                  <p className={styles.emptySub}>
                    Try adjusting your search keywords, clearing specific category filters, or exploring all-India initiatives.
                  </p>
                  <button type="button" className={styles.btnLoadMore} onClick={handleResetFilters}>
                    Reset Search & Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className={styles.schemeGrid}>
                    {schemes.map((s) => (
                      <div key={s.schemeId || s.id} className={styles.card}>
                        <div>
                          <div className={styles.cardTop}>
                            <div className={styles.tagsGroup}>
                              <span className={styles.sectorBadge}>{s.providerType || 'Government'}</span>
                              <span className={styles.categoryBadge}>{s.category}</span>
                              <span className={styles.coverageBadge}>{s.coverageType}</span>
                            </div>
                            <button
                              type="button"
                              className={`${styles.bookmarkBtn} ${s.isBookmarked ? styles.bookmarkBtnActive : ''}`}
                              onClick={(e) => handleToggleBookmark(s.schemeId || s.id, e)}
                              title={s.isBookmarked ? 'Remove Bookmark' : 'Add to My Welfare Tracker'}
                            >
                              ★
                            </button>
                          </div>

                          <h3 className={styles.cardTitle}>{s.title}</h3>
                          <div className={styles.cardProvider}>🏛️ {s.provider}</div>
                          <p className={styles.cardDesc}>{s.description}</p>

                          <div className={styles.cardMetaBlock}>
                            <div className={styles.metaRow}>
                              <span className={styles.metaLabel}>Food / Meal Benefit:</span>
                              <span className={styles.metaValue}>{s.benefits?.slice(0, 48)}...</span>
                            </div>
                            <div className={styles.metaRow}>
                              <span className={styles.metaLabel}>Financial Value:</span>
                              <span className={`${styles.metaValue} ${styles.financialAssistance}`}>
                                {s.financialAssistance}
                              </span>
                            </div>
                            <div className={styles.metaRow}>
                              <span className={styles.metaLabel}>Coverage Area:</span>
                              <span className={styles.metaValue}>
                                {s.states?.includes('All India') ? 'Pan-India' : s.states?.slice(0, 2).join(', ')}
                              </span>
                            </div>
                            <div className={styles.metaRow}>
                              <span className={styles.metaLabel}>Application Deadline:</span>
                              <span className={styles.metaValue}>
                                {s.applicationDeadline || 'Rolling All Year'}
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
                            title="Visit Official Application Portal"
                          >
                            Apply ↗
                          </a>
                          <button
                            type="button"
                            className={styles.btnRequest}
                            onClick={() => setSelectedSchemeForAid(s)}
                            title="Submit Campus Welfare Request"
                          >
                            Request Aid 🤝
                          </button>
                        </div>
                      </div>
                    ))}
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
                          `Load More Schemes (Showing ${schemes.length} of ${totalSchemes.toLocaleString()})`
                        )}
                      </button>
                    ) : (
                      <span className={styles.showingText}>
                        🎉 Showing all available schemes ({schemes.length} of {totalSchemes.toLocaleString()})
                      </span>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB 2: RECOMMENDED FOR YOU */}
          {activeTab === 'recommended' && (
            <div>
              <div className={styles.resultsBar}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0F172A', fontWeight: 800 }}>
                    🎯 Personalized Recommendations Based on Scholar Profile
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                    Matched for: {studentProfile?.department || 'Engineering'} &bull; Year: {studentProfile?.year || 'Current'} &bull; State: {studentProfile?.state || 'Tamil Nadu'}
                    {studentProfile?.isBplVerified && ' &bull; Verified BPL Beneficiary'}
                  </p>
                </div>
              </div>

              <div className={styles.schemeGrid} style={{ marginTop: '14px' }}>
                {recommendedSchemes.map((s) => (
                  <div key={s.schemeId || s.id} className={styles.card}>
                    <div>
                      <div className={styles.cardTop}>
                        <div className={styles.tagsGroup}>
                          <span className={styles.sectorBadge}>{s.providerType || 'Government'}</span>
                          <span className={styles.categoryBadge}>{s.category}</span>
                        </div>
                        <button
                          type="button"
                          className={`${styles.bookmarkBtn} ${s.isBookmarked ? styles.bookmarkBtnActive : ''}`}
                          onClick={(e) => handleToggleBookmark(s.schemeId || s.id, e)}
                        >
                          ★
                        </button>
                      </div>

                      <div className={`${styles.matchRibbon} ${s.matchLabel?.includes('Priority') || s.matchLabel?.includes('Eligible') ? styles.matchEligible : styles.matchPotential}`}>
                        <span>{s.matchLabel || '🎯 Eligible Based on Available Information'}</span>
                      </div>

                      <h3 className={styles.cardTitle}>{s.title}</h3>
                      <div className={styles.cardProvider}>🏛️ {s.provider}</div>
                      <p className={styles.cardDesc}>{s.description}</p>

                      <div className={styles.cardMetaBlock}>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Food Benefit:</span>
                          <span className={styles.metaValue}>{s.benefits?.slice(0, 48)}...</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Assistance:</span>
                          <span className={`${styles.metaValue} ${styles.financialAssistance}`}>{s.financialAssistance}</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Hotline:</span>
                          <span className={styles.metaValue}>{s.emergencyContact || '1967'}</span>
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
                        onClick={() => setSelectedSchemeForAid(s)}
                      >
                        Request Aid 🤝
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: IMPORTANT OPPORTUNITIES (APPROACHING DEADLINES) */}
          {activeTab === 'opportunities' && (
            <div>
              <div className={styles.resultsBar}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0F172A', fontWeight: 800 }}>
                    ⏳ Active Schemes & Time-Sensitive Nutrition Grants
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                    Currently open schemes with scheduled registration deadlines and monthly food assistance disbursements
                  </p>
                </div>
              </div>

              <div className={styles.schemeGrid} style={{ marginTop: '14px' }}>
                {schemes.slice(0, 12).map((s) => (
                  <div key={s.schemeId || s.id} className={styles.card}>
                    <div>
                      <div className={styles.cardTop}>
                        <div className={styles.tagsGroup}>
                          <span className={styles.sectorBadge}>{s.providerType || 'Government'}</span>
                          <span className={styles.categoryBadge}>{s.category}</span>
                        </div>
                        <span className={`${styles.matchRibbon} ${styles.matchEligible}`} style={{ margin: 0 }}>
                          🟢 Active Window
                        </span>
                      </div>

                      <h3 className={styles.cardTitle}>{s.title}</h3>
                      <div className={styles.cardProvider}>🏛️ {s.provider}</div>
                      <p className={styles.cardDesc}>{s.description}</p>

                      <div className={styles.cardMetaBlock}>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Required Docs:</span>
                          <span className={styles.metaValue}>{s.requiredDocuments?.slice(0, 2).join(', ')}</span>
                        </div>
                        <div className={styles.metaRow}>
                          <span className={styles.metaLabel}>Deadline:</span>
                          <span className={styles.metaValue} style={{ color: '#DC2626', fontWeight: 700 }}>
                            {s.applicationDeadline || 'Rolling / 2026-12-31'}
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
                      >
                        Apply Officially ↗
                      </a>
                      <button
                        type="button"
                        className={styles.btnRequest}
                        onClick={() => setSelectedSchemeForAid(s)}
                      >
                        Request Aid 🤝
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: MY FOOD SUPPORT REQUESTS */}
          {activeTab === 'requests' && (
            <div>
              <div className={styles.resultsBar}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0F172A', fontWeight: 800 }}>
                    📋 My Campus Food & Nutrition Assistance Requests
                  </h4>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                    Track institutional meal waivers, food coupon allocations, and emergency ration relief
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={loadStudentRequests}
                >
                  🔄 Refresh Status
                </button>
              </div>

              {isLoadingRequests ? (
                <div className={styles.loadingState}>
                  <div className={styles.spinner} />
                  <span>Loading your submitted food support requests...</span>
                </div>
              ) : myRequests.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🍽️</div>
                  <h4 className={styles.emptyTitle}>No food support requests submitted yet</h4>
                  <p className={styles.emptySub}>
                    Browse any scheme in the explorer and click <strong>Request Aid 🤝</strong> to apply for campus dining passes, hostel mess fee subsidies, or emergency nutrition relief.
                  </p>
                  <button
                    type="button"
                    className={styles.btnLoadMore}
                    onClick={() => setActiveTab('all')}
                  >
                    Browse Food Schemes
                  </button>
                </div>
              ) : (
                <div className={styles.trackerWrapper} style={{ marginTop: '16px' }}>
                  <table className={styles.trackerTable}>
                    <thead>
                      <tr>
                        <th>Request ID</th>
                        <th>Scheme / Initiative</th>
                        <th>Support Type</th>
                        <th>Urgency</th>
                        <th>Submitted On</th>
                        <th>Status</th>
                        <th>Admin Welfare Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myRequests.map((r) => {
                        let statusClass = styles.statusSubmitted;
                        if (r.requestStatus === 'Under Review') statusClass = styles.statusUnderReview;
                        else if (r.requestStatus === 'Approved') statusClass = styles.statusApproved;
                        else if (r.requestStatus === 'Rejected') statusClass = styles.statusRejected;
                        else if (r.requestStatus === 'Completed') statusClass = styles.statusCompleted;

                        return (
                          <tr key={r.requestId || r.id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#7C18D4' }}>
                              {r.requestId || r.id}
                            </td>
                            <td>
                              <strong>{r.schemeTitle}</strong>
                              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{r.category}</div>
                            </td>
                            <td>{r.supportType}</td>
                            <td>
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: r.urgencyLevel === 'Emergency' ? '#DC2626' : r.urgencyLevel === 'Urgent' ? '#D97706' : '#2563EB',
                                }}
                              >
                                {r.urgencyLevel}
                              </span>
                            </td>
                            <td>{new Date(r.submittedAt || r.createdAt).toLocaleDateString()}</td>
                            <td>
                              <span className={`${styles.statusPill} ${statusClass}`}>
                                {r.requestStatus || r.status || 'Submitted'}
                              </span>
                            </td>
                            <td>
                              {r.adminRemarks ? (
                                <span style={{ color: '#0F172A', fontWeight: 600 }}>{r.adminRemarks}</span>
                              ) : (
                                <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>Pending review by Campus Welfare Officer</span>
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
                    {selectedSchemeForDetails.provider} &bull; {selectedSchemeForDetails.category}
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
                    Overview & Objectives
                  </h5>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                    {selectedSchemeForDetails.description}
                  </p>
                </div>

                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Dietary & Financial Benefits
                  </h5>
                  <p style={{ margin: '0 0 4px 0', fontSize: '0.82rem', color: '#059669', fontWeight: 700 }}>
                    {selectedSchemeForDetails.financialAssistance}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.8rem', color: '#334155' }}>
                    {selectedSchemeForDetails.benefitsList?.map((b: string, i: number) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{b}</li>
                    )) || <li>{selectedSchemeForDetails.benefits}</li>}
                  </ul>
                </div>

                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Eligibility Criteria
                  </h5>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.8rem', color: '#334155' }}>
                    {selectedSchemeForDetails.eligibilityCriteria?.map((c: string, i: number) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{c}</li>
                    )) || <li>Enrolled student with valid identification</li>}
                  </ul>
                </div>

                <div>
                  <h5 style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#1E293B', fontWeight: 700 }}>
                    Required Documentation
                  </h5>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {selectedSchemeForDetails.requiredDocuments?.map((d: string, i: number) => (
                      <span key={i} className={styles.categoryBadge} style={{ background: '#F1F5F9' }}>
                        📄 {d}
                      </span>
                    )) || <span>Student ID Card</span>}
                  </div>
                </div>

                <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    <strong>Official Information Source:</strong> {selectedSchemeForDetails.officialSourceUrl}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                    <strong>Emergency Hotline:</strong> {selectedSchemeForDetails.emergencyContact || '1967'}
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
                    setSelectedSchemeForAid(sc);
                  }}
                >
                  Request Aid 🤝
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

        {/* 8. STUDENT WELFARE SUPPORT REQUEST DIALOG */}
        {selectedSchemeForAid && (
          <div className={styles.dialogOverlay} onClick={() => setSelectedSchemeForAid(null)}>
            <div className={styles.dialogBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.dialogHeader}>
                <div>
                  <h3 className={styles.dialogTitle}>Submit Official Food Support Request</h3>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Scheme: {selectedSchemeForAid.title}
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  style={{ color: '#475569', background: '#F1F5F9' }}
                  onClick={() => setSelectedSchemeForAid(null)}
                >
                  &times;
                </button>
              </div>

              <div className={styles.dialogBody}>
                {aidSuccessMsg ? (
                  <div style={{ padding: '20px', background: '#ECFDF5', borderRadius: '10px', color: '#065F46', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '8px' }}>✓</div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 700 }}>Request Submitted!</h4>
                    <p style={{ margin: 0, fontSize: '0.84rem' }}>{aidSuccessMsg}</p>
                  </div>
                ) : (
                  <>
                    <div style={{ background: '#EDE9FE', padding: '10px 14px', borderRadius: '8px', color: '#5B21B6', fontSize: '0.78rem' }}>
                      ℹ️ Your request will be securely delivered to the Campus Student Welfare Office and the Dean of Student Affairs for institutional dining support or subsidy clearance.
                    </div>

                    <div>
                      <label className={styles.formLabel}>Type of Food Support Needed *</label>
                      <select
                        className={styles.formSelect}
                        value={aidSupportType}
                        onChange={(e) => setAidSupportType(e.target.value)}
                      >
                        <option value="Free Meal Support">Free Meal Support / Canteen Access</option>
                        <option value="Subsidized Breakfast">Subsidized Breakfast Voucher</option>
                        <option value="Hostel Mess Subsidy">Hostel Mess Subsidy / Dining Fee Waiver</option>
                        <option value="Food Coupon Aid">Monthly Food Coupon Allowance</option>
                        <option value="Emergency Food Relief">Emergency Food Hamper / Grocery Kit</option>
                        <option value="Nutrition Grant">Nutritional Dietary Supplement</option>
                        <option value="Other Food Support">Other Food Support</option>
                      </select>
                    </div>

                    <div>
                      <label className={styles.formLabel}>Urgency Level *</label>
                      <select
                        className={styles.formSelect}
                        value={aidUrgency}
                        onChange={(e) => setAidUrgency(e.target.value)}
                      >
                        <option value="Normal">Normal (Routine semester dining support)</option>
                        <option value="Urgent">Urgent (Facing food shortage or financial delay)</option>
                        <option value="Emergency">Emergency (Immediate same-day hunger relief required)</option>
                      </select>
                    </div>

                    <div>
                      <label className={styles.formLabel}>Contact Phone Number *</label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        className={styles.formInput}
                        value={aidPhone}
                        onChange={(e) => setAidPhone(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className={styles.formLabel}>
                        Describe Your Specific Dietary / Dining Requirements *
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Please explain your situation (e.g. hosteller needing mess fee concession, day-scholar requiring subsidized lunch coupons, BPL student seeking campus meal support)..."
                        className={styles.formTextarea}
                        value={aidDescription}
                        onChange={(e) => setAidDescription(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>

              {!aidSuccessMsg && (
                <div className={styles.dialogFooter}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={() => setSelectedSchemeForAid(null)}
                    disabled={isSubmittingAid}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.btnApply}
                    onClick={handleSubmitAidRequest}
                    disabled={isSubmittingAid}
                  >
                    {isSubmittingAid ? 'Submitting Request...' : 'Submit Official Support Request →'}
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
