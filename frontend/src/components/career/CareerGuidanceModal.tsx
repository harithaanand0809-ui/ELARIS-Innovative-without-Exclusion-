import React, { useState, useEffect, useCallback, useMemo } from 'react';
import styles from './CareerGuidanceModal.module.css';
import {
  studentService,
  CareerPathwayItem,
  CareerRoadmapStep,
  StudentCareerPlanData,
} from '../../services/studentService';

interface CareerGuidanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenInternships?: () => void;
}

type TabType = 'explore' | 'personalized' | 'roadmaps' | 'government' | 'higher-ed' | 'my-plan';

export const CareerGuidanceModal: React.FC<CareerGuidanceModalProps> = ({
  isOpen,
  onClose,
  onOpenInternships,
}) => {
  // Active Tab
  const [activeTab, setActiveTab] = useState<TabType>('explore');

  // Explore Tab State
  const [careers, setCareers] = useState<CareerPathwayItem[]>([]);
  const [totalCareers, setTotalCareers] = useState<number>(1540);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedCareerType, setSelectedCareerType] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('title_asc');
  const [categoriesList, setCategoriesList] = useState<Array<{ category: string; count: number }>>([]);
  const [distinctDepts, setDistinctDepts] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Personalized Tab State
  const [personalizedData, setPersonalizedData] = useState<{
    studentProfile: any;
    recommendedCareers: CareerPathwayItem[];
    departmentCareers: CareerPathwayItem[];
    otherPossibilities: CareerPathwayItem[];
  } | null>(null);

  // Learning Roadmaps Tab State
  const [activeRoadmapCareerId, setActiveRoadmapCareerId] = useState<string>('');
  const [activeRoadmapData, setActiveRoadmapData] = useState<{
    careerId: string;
    title: string;
    category: string;
    totalSteps: number;
    completedCount: number;
    progressPercentage: number;
    roadmapSteps: CareerRoadmapStep[];
  } | null>(null);
  const [roadmapLoading, setRoadmapLoading] = useState<boolean>(false);

  // Government Exams Tab State
  const [govExams, setGovExams] = useState<CareerPathwayItem[]>([]);
  const [govTotal, setGovTotal] = useState<number>(0);
  const [govTnCount, setGovTnCount] = useState<number>(0);
  const [govSearch, setGovSearch] = useState<string>('');

  // My Career Plan Tab State
  const [careerPlan, setCareerPlan] = useState<StudentCareerPlanData | null>(null);
  const [bookmarkedCareers, setBookmarkedCareers] = useState<CareerPathwayItem[]>([]);
  const [newNoteText, setNewNoteText] = useState<string>('');

  // Detail Modal State
  const [selectedCareerDetail, setSelectedCareerDetail] = useState<CareerPathwayItem | null>(null);

  // AI Career Advisor State
  const [showAiDrawer, setShowAiDrawer] = useState<boolean>(false);
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiChatMessages, setAiChatMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; source?: string }>>([
    {
      sender: 'ai',
      text: 'Hello! I am your ELARIS Career Advisor. Ask me anything about career roadmaps, skill requirements, TNPSC/UPSC exams, or higher education options!',
    },
  ]);
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  // Success toast message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Load initial Categories and Plan
  useEffect(() => {
    if (!isOpen) return;

    const fetchInitialData = async () => {
      try {
        const [catRes, planRes] = await Promise.all([
          studentService.getCareerCategories(),
          studentService.getStudentCareerPlan(),
        ]);

        if (catRes && catRes.success) {
          setCategoriesList(catRes.categories || []);
          setDistinctDepts(catRes.distinctDepartments || []);
          setTotalCareers(catRes.totalPublished || 1540);
        }

        if (planRes && planRes.success) {
          const loadedPlan = (planRes as any).plan || (planRes as any).careerPlan || null;
          setCareerPlan(loadedPlan);
          const savedList = (planRes as any).bookmarkedCareers || loadedPlan?.savedCareersList || [];
          setBookmarkedCareers(savedList);
          if (loadedPlan?.primaryCareerGoal?.careerId && !activeRoadmapCareerId) {
            setActiveRoadmapCareerId(loadedPlan.primaryCareerGoal.careerId);
          }
        }
      } catch (err) {
        console.error('Failed to load initial career metadata:', err);
      }
    };

    fetchInitialData();
  }, [isOpen]);

  // Fetch Careers on filter/search change
  const fetchCareers = useCallback(async () => {
    if (!isOpen) return;
    setIsLoading(true);
    try {
      const res = await studentService.getCareers({
        search: searchTerm,
        category: selectedCategory,
        department: selectedDepartment,
        careerType: selectedCareerType,
        difficulty: selectedDifficulty,
        sort: sortBy,
        page: currentPage,
        limit: 12,
      });

      if (res && res.success) {
        setCareers(res.careers);
        setTotalCareers(res.total);
        setTotalPages(res.totalPages);
      }
    } catch (err) {
      console.error('Failed to fetch careers:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isOpen, searchTerm, selectedCategory, selectedDepartment, selectedCareerType, selectedDifficulty, sortBy, currentPage]);

  useEffect(() => {
    if (isOpen && activeTab === 'explore') {
      fetchCareers();
    }
  }, [isOpen, activeTab, fetchCareers]);

  // Fetch Personalized Careers when tab is active
  useEffect(() => {
    if (isOpen && activeTab === 'personalized' && !personalizedData) {
      setIsLoading(true);
      studentService
        .getRecommendedCareers()
        .then((res) => {
          if (res && res.success) {
            setPersonalizedData(res);
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, activeTab, personalizedData]);

  // Fetch Government Exams when tab is active
  useEffect(() => {
    if (isOpen && activeTab === 'government') {
      setIsLoading(true);
      studentService
        .getGovernmentExams(govSearch)
        .then((res) => {
          if (res && res.success) {
            setGovExams(res.examinations);
            setGovTotal(res.total);
            setGovTnCount(res.tamilNaduCount);
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, activeTab, govSearch]);

  // Fetch Active Roadmap
  const loadRoadmap = useCallback(async (careerId: string) => {
    if (!careerId) return;
    setRoadmapLoading(true);
    try {
      const res = (await studentService.getCareerRoadmap(careerId)) as any;
      if (res && res.success) {
        const rawSteps = res.steps || res.roadmapSteps || [];
        const normalizedSteps: CareerRoadmapStep[] = rawSteps.map((s: any, idx: number) => ({
          stepNumber: s.step || s.stepNumber || idx + 1,
          level: s.level || (s.title ? s.title.split('–')[0]?.trim() : `Level ${idx + 1}`),
          title: s.title || `Step ${idx + 1}`,
          duration: s.duration || '4-6 weeks',
          description: s.description || '',
          topicsToCover: s.topicsToCover || s.skills || [],
          practicalMilestone: s.practicalMilestone || s.projectSuggestion || s.practicalExercises?.[0] || '',
          recommendedFreeCourses: (s.recommendedResources || s.recommendedFreeCourses || []).map((r: any) =>
            typeof r === 'string'
              ? { name: r, platform: 'Online Track', url: 'https://nptel.ac.in/', isFree: true }
              : r
          ),
          isCompleted: Boolean(s.isCompleted),
        }));

        setActiveRoadmapData({
          careerId: res.careerId || careerId,
          title: res.careerTitle || res.title || 'Career Roadmap',
          category: res.category || '',
          totalSteps: res.totalCount || res.totalSteps || normalizedSteps.length,
          completedCount: res.completedCount || normalizedSteps.filter((s) => s.isCompleted).length,
          progressPercentage: res.progressPercent || res.progressPercentage || 0,
          roadmapSteps: normalizedSteps,
        });
      }
    } catch (e) {
      console.error('Failed to load roadmap:', e);
    } finally {
      setRoadmapLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && activeTab === 'roadmaps') {
      if (activeRoadmapCareerId) {
        loadRoadmap(activeRoadmapCareerId);
      } else if (careers.length > 0) {
        setActiveRoadmapCareerId(careers[0].careerId);
        loadRoadmap(careers[0].careerId);
      }
    }
  }, [isOpen, activeTab, activeRoadmapCareerId, careers, loadRoadmap]);

  // Toggle Roadmap Step Completion
  const handleToggleStep = async (stepNumber: number, stepTitle: string, currentlyCompleted: boolean) => {
    if (!activeRoadmapData) return;
    const targetCareerId = activeRoadmapData.careerId;
    const newCompleted = !currentlyCompleted;

    // Optimistically update local active roadmap data
    setActiveRoadmapData((prev) => {
      if (!prev) return prev;
      const updatedSteps = prev.roadmapSteps.map((step) =>
        step.stepNumber === stepNumber ? { ...step, isCompleted: newCompleted } : step
      );
      const newCompletedCount = updatedSteps.filter((s) => s.isCompleted).length;
      const newPercentage = Math.round((newCompletedCount / prev.totalSteps) * 100);
      return {
        ...prev,
        completedCount: newCompletedCount,
        progressPercentage: newPercentage,
        roadmapSteps: updatedSteps,
      };
    });

    try {
      const res = await studentService.toggleRoadmapStep(
        targetCareerId,
        stepNumber,
        stepTitle,
        newCompleted
      );

      if (res && res.success) {
        showToast(
          newCompleted
            ? `✓ Completed: Step ${stepNumber} (${stepTitle})`
            : `Marked step ${stepNumber} as in-progress`
        );
        // Refresh plan
        studentService.getStudentCareerPlan().then((planRes: any) => {
          if (planRes && planRes.success) {
            const actualPlan = planRes.plan || planRes.careerPlan;
            if (actualPlan) setCareerPlan(actualPlan);
          }
        });
      }
    } catch (e) {
      console.error('Failed to toggle roadmap step:', e);
    }
  };

  // Toggle Bookmark
  const handleToggleBookmark = async (careerId: string, title: string) => {
    try {
      const res = (await studentService.toggleCareerBookmark(careerId)) as any;
      if (res && res.success) {
        const isNowSaved = res.isSaved !== undefined ? res.isSaved : res.saved;

        // Update explore list
        setCareers((prev) =>
          (prev || []).map((c) => (c.careerId === careerId ? { ...c, isSaved: isNowSaved } : c))
        );

        // Update detail modal if open
        if (selectedCareerDetail && selectedCareerDetail.careerId === careerId) {
          setSelectedCareerDetail((prev) => (prev ? { ...prev, isSaved: isNowSaved } : prev));
        }

        // Refresh bookmarks list
        studentService.getStudentCareerPlan().then((planRes: any) => {
          if (planRes && planRes.success) {
            const actualPlan = planRes.plan || planRes.careerPlan;
            setCareerPlan(actualPlan);
            setBookmarkedCareers(planRes.bookmarkedCareers || actualPlan?.savedCareersList || []);
          }
        });

        showToast(isNowSaved ? `★ Saved ${title} to your career bookmarks!` : `Removed ${title} from bookmarks.`);
      }
    } catch (e) {
      console.error('Failed to toggle bookmark:', e);
    }
  };

  // Set as Primary Career Goal
  const handleSetPrimaryGoal = async (career: CareerPathwayItem) => {
    try {
      const res = await studentService.updateStudentCareerPlan({
        primaryCareerGoal: {
          careerId: career.careerId,
          title: career.title,
          category: career.category,
          targetYear: 'Target 2027',
          selectedAt: new Date().toISOString(),
        },
      });

      if (res && res.success) {
        setCareerPlan(res.plan);
        setActiveRoadmapCareerId(career.careerId);
        showToast(`🎯 Set "${career.title}" as your Primary Career Goal!`);
      }
    } catch (e) {
      console.error('Failed to set primary goal:', e);
    }
  };

  // Add Personal Note
  const handleAddNote = async () => {
    if (!newNoteText.trim()) return;
    const noteText = newNoteText.trim();
    const newNote = {
      id: 'note-' + Date.now(),
      note: noteText,
      content: noteText,
      title: 'Career Planning Note',
      createdAt: new Date().toISOString(),
    };
    const currentNotes = (careerPlan && careerPlan.personalNotes) || [];
    const updatedNotes = [...currentNotes, newNote];

    // Optimistically update UI
    setCareerPlan((prev) =>
      prev
        ? { ...prev, personalNotes: updatedNotes }
        : {
            studentId: '',
            selectedCareerIds: [],
            progressPercentage: 0,
            personalNotes: updatedNotes,
          }
    );
    setNewNoteText('');

    try {
      const res = (await studentService.updateStudentCareerPlan({ personalNotes: updatedNotes })) as any;
      if (res && res.success) {
        const actualPlan = res.plan || res.careerPlan;
        if (actualPlan) setCareerPlan(actualPlan);
        showToast('Added note to your Career Plan');
      }
    } catch (e) {
      console.error('Failed to add note:', e);
    }
  };

  // Delete Personal Note
  const handleDeleteNote = async (noteId: string) => {
    if (!careerPlan) return;
    const updatedNotes = (careerPlan.personalNotes || []).filter((n) => n.id !== noteId);
    try {
      const res = await studentService.updateStudentCareerPlan({ personalNotes: updatedNotes });
      if (res && res.success) {
        setCareerPlan(res.plan);
        showToast('Removed note');
      }
    } catch (e) {
      console.error('Failed to remove note:', e);
    }
  };

  // Send AI Query
  const handleSendAi = async () => {
    if (!aiPrompt.trim()) return;
    const userMsg = aiPrompt.trim();
    setAiChatMessages((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setAiPrompt('');
    setAiLoading(true);

    try {
      const res = await studentService.askCareerAi(
        userMsg,
        selectedCareerDetail?.careerId || activeRoadmapCareerId,
        selectedCareerDetail?.title || activeRoadmapData?.title,
        selectedCareerDetail?.category || activeRoadmapData?.category
      );

      if (res && res.success) {
        setAiChatMessages((prev) => [
          ...prev,
          { sender: 'ai', text: res.answer, source: res.source },
        ]);
      }
    } catch (e) {
      setAiChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'I could not retrieve an answer at this moment. Please check the step-by-step roadmaps or verify your internet connection.',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // Helper: Open Roadmap from a card
  const handleOpenRoadmapFromCard = (career: CareerPathwayItem) => {
    setActiveRoadmapCareerId(career.careerId);
    setActiveTab('roadmaps');
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.modalBox}>
        {/* Toast notification */}
        {toastMessage && (
          <div
            style={{
              position: 'absolute',
              top: '18px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#1E293B',
              color: '#FFFFFF',
              padding: '8px 18px',
              borderRadius: '20px',
              fontSize: '0.82rem',
              fontWeight: 600,
              zIndex: 100005,
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🧭</div>
            <div className={styles.headerText}>
              <div className={styles.headerTitleRow}>
                <h3 className={styles.headerTitle}>Career Guidance & Inclusive Pathways</h3>
                <span className={styles.pathwaysBadge}>1,540+ Pathways Across 13 Disciplines</span>
              </div>
              <p className={styles.headerSubtitle}>
                Comprehensive Career Exploration, Step-by-Step Learning Roadmaps, Public Service Guidance & Student Plan
              </p>
            </div>
          </div>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.internshipsLinkBtn}
              onClick={() => {
                onClose();
                if (onOpenInternships) onOpenInternships();
              }}
              title="ELARIS maintains a separate dedicated portal for Internships and Job Postings"
            >
              <span>Explore Internships & Jobs</span>
              <span>↗</span>
            </button>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close Career Guidance Modal"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className={styles.tabsContainer}>
          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'explore' ? styles.tabButtonActive : ''}`}
            onClick={() => setActiveTab('explore')}
          >
            <span>🧭</span>
            <span>Explore Careers</span>
            <span className={styles.tabBadge}>{totalCareers}</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'personalized' ? styles.tabButtonActive : ''}`}
            onClick={() => setActiveTab('personalized')}
          >
            <span>🎯</span>
            <span>Personalized For You</span>
            <span className={styles.tabBadge}>Match</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'roadmaps' ? styles.tabButtonActive : ''}`}
            onClick={() => setActiveTab('roadmaps')}
          >
            <span>🗺️</span>
            <span>Learning Roadmaps</span>
            <span className={styles.tabBadge}>5-Levels</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'government' ? styles.tabButtonActive : ''}`}
            onClick={() => setActiveTab('government')}
          >
            <span>🏛️</span>
            <span>Government Examinations</span>
            <span className={styles.tabBadge}>TN & UPSC</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'higher-ed' ? styles.tabButtonActive : ''}`}
            onClick={() => setActiveTab('higher-ed')}
          >
            <span>🎓</span>
            <span>Higher Studies & Research</span>
          </button>

          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'my-plan' ? styles.tabButtonActive : ''}`}
            onClick={() => setActiveTab('my-plan')}
          >
            <span>📋</span>
            <span>My Career Plan</span>
            <span className={styles.tabBadge}>
              {careerPlan?.progressPercentage || 0}%
            </span>
          </button>

          <div style={{ marginLeft: 'auto' }}>
            <button
              type="button"
              onClick={() => setShowAiDrawer(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(135deg, #7C18D4, #4F46E5)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '7px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>✨</span>
              <span>Ask Career AI</span>
            </button>
          </div>
        </div>

        {/* Modal Body Container with Independent Smooth Scroll */}
        <div className={styles.modalBody}>
          {/* ─────────────────────────────────────────────────────────────
              TAB 1: EXPLORE CAREERS (1,500+)
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'explore' && (
            <>
              {/* Filter & Search Bar */}
              <div className={styles.filterBar}>
                <div className={styles.searchAndControlsRow}>
                  <div className={styles.searchWrapper}>
                    <span className={styles.searchIcon}>🔍</span>
                    <input
                      type="text"
                      className={styles.searchInput}
                      placeholder="Search 1,500+ careers by title, skill, technology, or department..."
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        className={styles.clearSearchBtn}
                        onClick={() => {
                          setSearchTerm('');
                          setCurrentPage(1);
                        }}
                      >
                        &times;
                      </button>
                    )}
                  </div>

                  <select
                    className={styles.filterSelect}
                    value={selectedDepartment}
                    onChange={(e) => {
                      setSelectedDepartment(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="ALL">All Departments</option>
                    {(distinctDepts || []).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    className={styles.filterSelect}
                    value={selectedCareerType}
                    onChange={(e) => {
                      setSelectedCareerType(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="ALL">All Career Types</option>
                    <option value="Technical">Technical</option>
                    <option value="Administrative">Administrative</option>
                    <option value="Research">Research & Academia</option>
                    <option value="Design">Design & Creative</option>
                    <option value="Field Work">Field & Operational</option>
                  </select>

                  <select
                    className={styles.filterSelect}
                    value={selectedDifficulty}
                    onChange={(e) => {
                      setSelectedDifficulty(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="ALL">All Experience Levels</option>
                    <option value="Entry">Entry Level</option>
                    <option value="Intermediate">Intermediate Level</option>
                    <option value="Advanced">Advanced Level</option>
                  </select>

                  <select
                    className={styles.filterSelect}
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="title_asc">Title: A to Z</option>
                    <option value="title_desc">Title: Z to A</option>
                    <option value="popularity">Most Bookmarked</option>
                    <option value="newest">Newly Added</option>
                  </select>

                  {(searchTerm ||
                    selectedCategory !== 'ALL' ||
                    selectedDepartment !== 'ALL' ||
                    selectedCareerType !== 'ALL' ||
                    selectedDifficulty !== 'ALL') && (
                    <button
                      type="button"
                      className={styles.resetFilterBtn}
                      onClick={() => {
                        setSearchTerm('');
                        setSelectedCategory('ALL');
                        setSelectedDepartment('ALL');
                        setSelectedCareerType('ALL');
                        setSelectedDifficulty('ALL');
                        setCurrentPage(1);
                      }}
                    >
                      Reset All
                    </button>
                  )}
                </div>

                {/* 13 Category Filter Chips */}
                <div className={styles.categoryScrollWrapper}>
                  <button
                    type="button"
                    className={`${styles.categoryChip} ${selectedCategory === 'ALL' ? styles.categoryChipActive : ''}`}
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setCurrentPage(1);
                    }}
                  >
                    <span>All Disciplines</span>
                    <span className={styles.chipCount}>{totalCareers}</span>
                  </button>

                  {(categoriesList || []).map((cat: any) => {
                    const catName = cat.name || cat.category;
                    return (
                      <button
                        key={catName}
                        type="button"
                        className={`${styles.categoryChip} ${selectedCategory === catName ? styles.categoryChipActive : ''}`}
                        onClick={() => {
                          setSelectedCategory(catName);
                          setCurrentPage(1);
                        }}
                      >
                        <span>{catName}</span>
                        <span className={styles.chipCount}>{cat.count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stats Bar */}
              <div className={styles.resultsStatsBar}>
                <div>
                  Showing <span className={styles.resultsCount}>{careers.length}</span> of{' '}
                  <span className={styles.resultsCount}>{totalCareers}</span> genuine career pathways
                </div>
                <div>
                  Page <strong>{currentPage}</strong> of <strong>{totalPages || 1}</strong>
                </div>
              </div>

              {/* Grid of Career Cards */}
              {isLoading ? (
                <div className={styles.spinner} />
              ) : careers.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>🔍</div>
                  <h4 className={styles.emptyTitle}>No Career Pathways Match Your Filters</h4>
                  <p className={styles.emptyText}>Try resetting your search query or department filter.</p>
                  <button
                    type="button"
                    className={styles.exploreBtn}
                    style={{ maxWidth: '160px', marginTop: '12px' }}
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedCategory('ALL');
                      setSelectedDepartment('ALL');
                      setSelectedCareerType('ALL');
                      setSelectedDifficulty('ALL');
                    }}
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className={styles.careerGrid}>
                  {(careers || []).map((career, idx) => (
                    <div key={(career._id || career.careerId || 'career') + '-' + idx} className={styles.careerCard}>
                      <div className={styles.cardTop}>
                        <div className={styles.cardBadgeRow}>
                          <span className={styles.categoryTag}>{career.category}</span>
                          <span className={styles.typeTag}>{career.careerType}</span>
                          {career.isTamilNaduPriority && (
                            <span className={styles.tnBadge}>
                              <span>TN Priority</span>
                            </span>
                          )}
                          {career.difficultyLevel && (
                            <span
                              style={{
                                fontSize: '0.68rem',
                                color: '#64748B',
                                background: '#F1F5F9',
                                padding: '2px 6px',
                                borderRadius: '4px',
                              }}
                            >
                              {career.difficultyLevel}
                            </span>
                          )}
                        </div>

                        <h4 className={styles.cardTitle}>{career.title}</h4>
                        <p className={styles.cardDesc}>{career.shortDescription}</p>

                        {/* Relevant Departments */}
                        {Array.isArray(career.relevantDepartments) && career.relevantDepartments.length > 0 && (
                          <div className={styles.deptRow}>
                            <span className={styles.deptLabel}>Depts:</span>
                            {career.relevantDepartments.slice(0, 3).map((dept) => (
                              <span
                                key={dept}
                                style={{
                                  background: '#F1F5F9',
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                }}
                              >
                                {dept}
                              </span>
                            ))}
                            {career.relevantDepartments.length > 3 && (
                              <span>+{career.relevantDepartments.length - 3}</span>
                            )}
                          </div>
                        )}

                        {/* Top Skills */}
                        <div className={styles.skillsSection}>
                          <span className={styles.skillsLabel}>Key Technical Skills:</span>
                          <div className={styles.skillsChips}>
                            {(Array.isArray(career.technicalSkills) && career.technicalSkills.length > 0
                              ? career.technicalSkills
                              : Array.isArray(career.coreSkills)
                              ? career.coreSkills
                              : []
                            )
                              .slice(0, 4)
                              .map((skill) => (
                                <span key={skill} className={styles.skillChip}>
                                  {skill}
                                </span>
                              ))}
                          </div>
                        </div>

                        {/* 5-Level Roadmap Indicator */}
                        <div className={styles.roadmapSummaryPill}>
                          <span>🗺️</span>
                          <span>5-Level Structured Roadmap Available</span>
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.exploreBtn}
                          onClick={() => setSelectedCareerDetail(career)}
                        >
                          <span>Explore Career</span>
                        </button>

                        <button
                          type="button"
                          className={styles.roadmapBtn}
                          onClick={() => handleOpenRoadmapFromCard(career)}
                          title="View 5-Level Step-by-Step Learning Roadmap"
                        >
                          <span>View Roadmap</span>
                        </button>

                        <button
                          type="button"
                          className={`${styles.bookmarkBtn} ${career.isSaved ? styles.bookmarkBtnSaved : ''}`}
                          onClick={() => handleToggleBookmark(career.careerId, career.title)}
                          title={career.isSaved ? 'Bookmarked' : 'Save to bookmarks'}
                        >
                          {career.isSaved ? '★' : '☆'}
                        </button>

                        <button
                          type="button"
                          className={styles.addPlanBtn}
                          onClick={() => handleSetPrimaryGoal(career)}
                          title="Add to My Career Plan"
                        >
                          + Plan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className={styles.paginationContainer}>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    &larr; Previous
                  </button>

                  <span className={styles.pageIndicator}>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next &rarr;
                  </button>
                </div>
              )}
            </>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 2: PERSONALIZED FOR YOU
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'personalized' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Profile banner */}
              <div className={styles.personalizedBanner}>
                <div className={styles.bannerProfile}>
                  <div className={styles.bannerAvatar}>
                    {personalizedData?.studentProfile?.name
                      ? personalizedData.studentProfile.name.charAt(0)
                      : 'S'}
                  </div>
                  <div className={styles.bannerText}>
                    <h4>
                      Recommended for {personalizedData?.studentProfile?.name || 'Student'}
                    </h4>
                    <p>
                      Department:{' '}
                      <strong>
                        {personalizedData?.studentProfile?.department || 'Engineering'}
                      </strong>{' '}
                      &bull; Academic Year:{' '}
                      <strong>{personalizedData?.studentProfile?.academicYear || '2nd Year'}</strong>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.preferencesBtn}
                  onClick={() => setShowAiDrawer(true)}
                >
                  ✨ AI Career Match Consultation
                </button>
              </div>

              {/* Section 1: Strong Profile Matches */}
              <div className={styles.matchSection}>
                <div className={styles.matchSectionHeader}>
                  <h4 className={styles.matchSectionTitle}>
                    <span>🌟</span>
                    <span>Top Recommended Career Pathways</span>
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#6D28D9', fontWeight: 600 }}>
                    Strong Profile Match
                  </span>
                </div>

                <div className={styles.careerGrid}>
                  {(personalizedData?.recommendedCareers || (careers || []).slice(0, 3)).map((career, idx) => (
                    <div key={'rec-' + (career.careerId || 'rec') + '-' + idx} className={styles.careerCard}>
                      <div className={styles.cardTop}>
                        <div className={styles.cardBadgeRow}>
                          <span className={styles.matchTag}>Strong Profile Match</span>
                          <span className={styles.categoryTag}>{career.category}</span>
                        </div>
                        <h4 className={styles.cardTitle}>{career.title}</h4>
                        <p className={styles.cardDesc}>{career.shortDescription}</p>

                        <div className={styles.skillsSection}>
                          <span className={styles.skillsLabel}>Key Technical Skills:</span>
                          <div className={styles.skillsChips}>
                            {(Array.isArray(career.technicalSkills) && career.technicalSkills.length > 0
                              ? career.technicalSkills
                              : Array.isArray(career.coreSkills)
                              ? career.coreSkills
                              : []
                            )
                              .slice(0, 3)
                              .map((s) => (
                                <span key={s} className={styles.skillChip}>
                                  {s}
                                </span>
                              ))}
                          </div>
                        </div>
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.exploreBtn}
                          onClick={() => setSelectedCareerDetail(career)}
                        >
                          Explore Career
                        </button>
                        <button
                          type="button"
                          className={styles.roadmapBtn}
                          onClick={() => handleOpenRoadmapFromCard(career)}
                        >
                          Roadmap
                        </button>
                        <button
                          type="button"
                          className={styles.addPlanBtn}
                          onClick={() => handleSetPrimaryGoal(career)}
                        >
                          + Plan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2: Department-Related Careers */}
              <div className={styles.matchSection}>
                <div className={styles.matchSectionHeader}>
                  <h4 className={styles.matchSectionTitle}>
                    <span>🎓</span>
                    <span>Careers in Your Department Domain</span>
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#0369A1', fontWeight: 600 }}>
                    Direct Curriculum Alignment
                  </span>
                </div>

                <div className={styles.careerGrid}>
                  {(personalizedData?.departmentCareers || (careers || []).slice(3, 6)).map((career, idx) => (
                    <div key={'dept-' + (career.careerId || 'dept') + '-' + idx} className={styles.careerCard}>
                      <div className={styles.cardTop}>
                        <div className={styles.cardBadgeRow}>
                          <span className={styles.typeTag}>Relevant to Your Department</span>
                          <span className={styles.categoryTag}>{career.category}</span>
                        </div>
                        <h4 className={styles.cardTitle}>{career.title}</h4>
                        <p className={styles.cardDesc}>{career.shortDescription}</p>
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.exploreBtn}
                          onClick={() => setSelectedCareerDetail(career)}
                        >
                          Explore Career
                        </button>
                        <button
                          type="button"
                          className={styles.roadmapBtn}
                          onClick={() => handleOpenRoadmapFromCard(career)}
                        >
                          Roadmap
                        </button>
                        <button
                          type="button"
                          className={styles.addPlanBtn}
                          onClick={() => handleSetPrimaryGoal(career)}
                        >
                          + Plan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3: Cross-Disciplinary & Exploratory Careers */}
              <div className={styles.matchSection}>
                <div className={styles.matchSectionHeader}>
                  <h4 className={styles.matchSectionTitle}>
                    <span>🚀</span>
                    <span>Cross-Disciplinary Possibilities</span>
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
                    Additional Skills Required
                  </span>
                </div>

                <div className={styles.careerGrid}>
                  {(personalizedData?.otherPossibilities || (careers || []).slice(6, 9)).map((career, idx) => (
                    <div key={'cross-' + (career.careerId || 'cross') + '-' + idx} className={styles.careerCard}>
                      <div className={styles.cardTop}>
                        <div className={styles.cardBadgeRow}>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              color: '#475569',
                              background: '#F1F5F9',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: 600,
                            }}
                          >
                            Cross-Discipline
                          </span>
                          <span className={styles.categoryTag}>{career.category}</span>
                        </div>
                        <h4 className={styles.cardTitle}>{career.title}</h4>
                        <p className={styles.cardDesc}>{career.shortDescription}</p>
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.exploreBtn}
                          onClick={() => setSelectedCareerDetail(career)}
                        >
                          Explore Career
                        </button>
                        <button
                          type="button"
                          className={styles.roadmapBtn}
                          onClick={() => handleOpenRoadmapFromCard(career)}
                        >
                          Roadmap
                        </button>
                        <button
                          type="button"
                          className={styles.addPlanBtn}
                          onClick={() => handleSetPrimaryGoal(career)}
                        >
                          + Plan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 3: LEARNING ROADMAPS (5-LEVEL STEP-BY-STEP PROGRESSION)
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'roadmaps' && (
            <div className={styles.roadmapContainer}>
              {/* Roadmap Career Selector & Progress Overview */}
              <div className={styles.roadmapHeaderCard}>
                <div className={styles.roadmapSelectorRow}>
                  <div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#7C18D4', textTransform: 'uppercase' }}>
                      Active Guided Career Roadmap
                    </span>
                    <h3 style={{ margin: '4px 0 0 0', fontSize: '1.25rem', color: '#1E293B', fontWeight: 700 }}>
                      {activeRoadmapData?.title || 'Select a Career Pathway'}
                    </h3>
                  </div>

                  <select
                    className={styles.roadmapSelect}
                    value={activeRoadmapCareerId}
                    onChange={(e) => {
                      setActiveRoadmapCareerId(e.target.value);
                      loadRoadmap(e.target.value);
                    }}
                  >
                    {(careers || []).map((c) => (
                      <option key={c.careerId} value={c.careerId}>
                        {c.title} ({c.category})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Progress bar */}
                <div className={styles.progressWrap}>
                  <div className={styles.progressLabelRow}>
                    <span>
                      Roadmap Completion Progress:{' '}
                      <strong>
                        {activeRoadmapData?.completedCount || 0} of {activeRoadmapData?.totalSteps || 5} steps completed
                      </strong>
                    </span>
                    <span style={{ color: '#10B981', fontWeight: 700 }}>
                      {activeRoadmapData?.progressPercentage || 0}%
                    </span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressBarFill}
                      style={{ width: `${activeRoadmapData?.progressPercentage || 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 5-Level Steps */}
              {roadmapLoading ? (
                <div className={styles.spinner} />
              ) : activeRoadmapData?.roadmapSteps && activeRoadmapData.roadmapSteps.length > 0 ? (
                <div className={styles.stepsList}>
                  {activeRoadmapData.roadmapSteps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className={`${styles.stepCard} ${step.isCompleted ? styles.stepCardCompleted : ''}`}
                    >
                      {/* Checkbox for Completion Tracking */}
                      <div className={styles.stepCheckboxWrapper}>
                        <button
                          type="button"
                          className={`${styles.stepCheckBtn} ${step.isCompleted ? styles.stepCheckBtnCompleted : ''}`}
                          onClick={() =>
                            handleToggleStep(step.stepNumber, step.title, !!step.isCompleted)
                          }
                          title={
                            step.isCompleted
                              ? 'Step Completed (Click to mark in-progress)'
                              : 'Click to mark step as Completed'
                          }
                        >
                          {step.isCompleted ? '✓' : ''}
                        </button>
                      </div>

                      {/* Step Main Content */}
                      <div className={styles.stepMainContent}>
                        <div className={styles.stepTitleRow}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={styles.stepLevelBadge}>
                              Level {step.stepNumber}: {step.level}
                            </span>
                            <h4 className={styles.stepTitle}>{step.title}</h4>
                          </div>
                          <span className={styles.stepDuration}>⏱ {step.duration}</span>
                        </div>

                        <p className={styles.stepDesc}>{step.description}</p>

                        {/* Topics to Cover */}
                        {step.topicsToCover && step.topicsToCover.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {step.topicsToCover.map((topic) => (
                              <span
                                key={topic}
                                style={{
                                  fontSize: '0.72rem',
                                  background: '#F1F5F9',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  color: '#334155',
                                }}
                              >
                                &bull; {topic}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Practical Milestone */}
                        {step.practicalMilestone && (
                          <div className={styles.stepMilestone}>
                            <strong>Practical Milestone:</strong> {step.practicalMilestone}
                          </div>
                        )}

                        {/* Recommended Free Courses */}
                        {step.recommendedFreeCourses && step.recommendedFreeCourses.length > 0 && (
                          <div className={styles.stepCourses}>
                            <span
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                color: '#475569',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              Recommended Free Learning:
                            </span>
                            {step.recommendedFreeCourses.map((c, idx) => (
                              <a
                                key={idx}
                                href={c.url}
                                target="_blank"
                                rel="noreferrer"
                                className={styles.courseLink}
                              >
                                <span>{c.platform}: {c.name}</span>
                                <span>↗</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <p>No roadmap data loaded for this career yet.</p>
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 4: GOVERNMENT EXAMINATIONS (TAMIL NADU & NATIONAL)
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'government' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className={styles.govBanner}>
                <div className={styles.govBannerText}>
                  <h4>🏛️ Public Service & Government Recruitment Examinations</h4>
                  <p>
                    Comprehensive guidance for Tamil Nadu Public Service Commission (TNPSC Group I, II, IV, AE),
                    UPSC Civil & Engineering Services, SSC, Banking, Railways & Defence.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <span
                    style={{
                      background: '#10B981',
                      color: '#FFFFFF',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '12px',
                    }}
                  >
                    Tamil Nadu Priority First
                  </span>
                </div>
              </div>

              {/* Search in Government Exams */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div className={styles.searchWrapper}>
                  <span className={styles.searchIcon}>🔍</span>
                  <input
                    type="text"
                    className={styles.searchInput}
                    placeholder="Search government exams (e.g. TNPSC, UPSC, GATE, Banking, Railways)..."
                    value={govSearch}
                    onChange={(e) => setGovSearch(e.target.value)}
                  />
                </div>
                <span style={{ fontSize: '0.82rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                  {govExams.length} examinations available
                </span>
              </div>

              {isLoading ? (
                <div className={styles.spinner} />
              ) : (
                <div className={styles.govExamGrid}>
                  {(govExams || []).map((exam) => (
                    <div
                      key={exam.careerId}
                      className={`${styles.govExamCard} ${exam.isTamilNaduPriority ? styles.govExamCardTN : ''}`}
                    >
                      <div className={styles.cardTop}>
                        <div className={styles.cardBadgeRow}>
                          {exam.isTamilNaduPriority && (
                            <span className={styles.tnPriorityTag}>
                              <span>🏛️ TN Priority</span>
                            </span>
                          )}
                          <span className={styles.categoryTag}>{exam.category}</span>
                          <span className={styles.typeTag}>{exam.careerType}</span>
                        </div>

                        <h4 className={styles.cardTitle}>{exam.title}</h4>
                        <p className={styles.cardDesc}>{exam.shortDescription}</p>

                        <div style={{ fontSize: '0.76rem', color: '#334155', background: '#F8FAFC', padding: '8px', borderRadius: '8px' }}>
                          <div>
                            <strong>Qualification:</strong> {exam.requiredEducationalQualification || 'Any Bachelor Degree'}
                          </div>
                          {exam.suitableAcademicYears && (
                            <div style={{ marginTop: '3px' }}>
                              <strong>Suitable Years:</strong> {exam.suitableAcademicYears.join(', ')}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={styles.exploreBtn}
                          onClick={() => setSelectedCareerDetail(exam)}
                        >
                          Exam Details
                        </button>
                        <button
                          type="button"
                          className={styles.roadmapBtn}
                          onClick={() => handleOpenRoadmapFromCard(exam)}
                        >
                          Prep Roadmap
                        </button>
                        {exam.officialSources && exam.officialSources.length > 0 && (
                          <a
                            href={exam.officialSources[0].url}
                            target="_blank"
                            rel="noreferrer"
                            className={styles.officialExamLink}
                          >
                            <span>Official Portal ↗</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 5: HIGHER STUDIES & RESEARCH
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'higher-ed' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, #FAF5FF, #EDE9FE)',
                  border: '1px solid #C4B5FD',
                  borderRadius: '16px',
                  padding: '20px 24px',
                }}
              >
                <h4 style={{ margin: 0, fontSize: '1.15rem', color: '#3B0764', fontWeight: 700 }}>
                  🎓 Postgraduate & Advanced Research Pathways
                </h4>
                <p style={{ margin: '6px 0 0 0', fontSize: '0.84rem', color: '#5B16A8' }}>
                  Explore Masters, Doctoral and Research Fellowship opportunities across premier Indian (IITs, IISc, NITs, Central Universities) and International institutions.
                </p>
              </div>

              <div className={styles.higherEdGrid}>
                {/* M.E. / M.Tech Card */}
                <div className={styles.higherEdCard}>
                  <h4>M.E. / M.Tech in Engineering & Deep Tech</h4>
                  <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                    Specialized engineering research with monthly stipend (₹12,400/month) for GATE qualified candidates.
                  </p>
                  <div className={styles.higherEdExamsRow}>
                    <span className={styles.examBadge}>GATE</span>
                    <span className={styles.examBadge}>TANCET (Tamil Nadu)</span>
                    <span className={styles.examBadge}>COAP / CCMT</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#1E293B', background: '#F8FAFC', padding: '10px', borderRadius: '8px' }}>
                    <strong>Premier Institutes:</strong> IISc Bangalore, IIT Madras, IIT Bombay, Anna University CEG Campus, NIT Trichy.
                  </div>
                  <button
                    type="button"
                    className={styles.exploreBtn}
                    onClick={() => {
                      setSelectedCategory('RESEARCH & HIGHER EDUCATION');
                      setActiveTab('explore');
                    }}
                  >
                    View Engineering Research Careers
                  </button>
                </div>

                {/* MS Abroad Card */}
                <div className={styles.higherEdCard}>
                  <h4>M.S. / Postgraduate Abroad</h4>
                  <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                    Global master's programs in Computer Science, Data Engineering, Robotics, and Mechanical Systems.
                  </p>
                  <div className={styles.higherEdExamsRow}>
                    <span className={styles.examBadge}>GRE</span>
                    <span className={styles.examBadge}>TOEFL</span>
                    <span className={styles.examBadge}>IELTS</span>
                    <span className={styles.examBadge}>DAAD (Germany)</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#1E293B', background: '#F8FAFC', padding: '10px', borderRadius: '8px' }}>
                    <strong>Key Destinations:</strong> Germany (Free tuition in public universities), USA, Singapore (NUS/NTU), Canada, Ireland.
                  </div>
                  <button
                    type="button"
                    className={styles.roadmapBtn}
                    onClick={() => setShowAiDrawer(true)}
                  >
                    Ask AI About Foreign Universities
                  </button>
                </div>

                {/* MBA & Management Card */}
                <div className={styles.higherEdCard}>
                  <h4>MBA & Techno-Management Leadership</h4>
                  <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                    Postgraduate diplomas and masters in Business Administration, Technology Management & Strategy.
                  </p>
                  <div className={styles.higherEdExamsRow}>
                    <span className={styles.examBadge}>CAT</span>
                    <span className={styles.examBadge}>XAT</span>
                    <span className={styles.examBadge}>TANCET MBA</span>
                    <span className={styles.examBadge}>GMAT</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#1E293B', background: '#F8FAFC', padding: '10px', borderRadius: '8px' }}>
                    <strong>Premier Institutes:</strong> IIM Ahmedabad, IIM Bangalore, DoMS IIT Madras, NITIE / IIM Mumbai.
                  </div>
                  <button
                    type="button"
                    className={styles.exploreBtn}
                    onClick={() => {
                      setSelectedCategory('BUSINESS & MANAGEMENT');
                      setActiveTab('explore');
                    }}
                  >
                    View Management Careers
                  </button>
                </div>

                {/* Ph.D. Fellowships Card */}
                <div className={styles.higherEdCard}>
                  <h4>Ph.D. & Direct Research Fellowships (PMRF)</h4>
                  <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                    Prime Minister's Research Fellowship (up to ₹80,000/month) and CSIR-UGC JRF for direct doctoral research.
                  </p>
                  <div className={styles.higherEdExamsRow}>
                    <span className={styles.examBadge}>CSIR-UGC NET</span>
                    <span className={styles.examBadge}>PMRF</span>
                    <span className={styles.examBadge}>DST INSPIRE</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#1E293B', background: '#F8FAFC', padding: '10px', borderRadius: '8px' }}>
                    <strong>Funding:</strong> Full tuition waiver + ₹37,000 - ₹80,000 monthly fellowship + contingency grants.
                  </div>
                  <button
                    type="button"
                    className={styles.exploreBtn}
                    onClick={() => {
                      setSelectedCategory('RESEARCH & HIGHER EDUCATION');
                      setActiveTab('explore');
                    }}
                  >
                    View Research Scientist Paths
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 6: MY CAREER PLAN
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'my-plan' && (
            <div className={styles.myPlanContainer}>
              {/* Primary Goal Card */}
              <div className={styles.goalCard}>
                <div className={styles.goalTitleRow}>
                  <div>
                    <span style={{ fontSize: '0.78rem', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Primary Career Goal
                    </span>
                    <h2 className={styles.goalHeading}>
                      {careerPlan?.primaryCareerGoal?.title || 'No Primary Career Set Yet'}
                    </h2>
                  </div>
                  {careerPlan?.primaryCareerGoal?.category && (
                    <span className={styles.goalCategoryBadge}>
                      {careerPlan.primaryCareerGoal.category}
                    </span>
                  )}
                </div>

                <div className={styles.goalProgressRow}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                    <span>Career Preparation Readiness</span>
                    <strong>{careerPlan?.progressPercentage || 0}% Completed</strong>
                  </div>
                  <div style={{ height: '8px', background: 'rgba(255,255,255,0.25)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        background: '#34D399',
                        width: `${careerPlan?.progressPercentage || 0}%`,
                        borderRadius: '4px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Stats Row */}
              <div className={styles.planStatsRow}>
                <div className={styles.planStatCard}>
                  <div className={styles.planStatIcon}>★</div>
                  <div>
                    <div className={styles.planStatNumber}>{bookmarkedCareers.length}</div>
                    <div className={styles.planStatLabel}>Saved Careers</div>
                  </div>
                </div>

                <div className={styles.planStatCard}>
                  <div className={styles.planStatIcon}>✓</div>
                  <div>
                    <div className={styles.planStatNumber}>
                      {careerPlan?.completedRoadmapSteps?.length || 0}
                    </div>
                    <div className={styles.planStatLabel}>Completed Roadmap Steps</div>
                  </div>
                </div>

                <div className={styles.planStatCard}>
                  <div className={styles.planStatIcon}>🗺️</div>
                  <div>
                    <div className={styles.planStatNumber}>
                      {careerPlan?.savedRoadmaps?.length || (activeRoadmapData ? 1 : 0)}
                    </div>
                    <div className={styles.planStatLabel}>Active Roadmaps</div>
                  </div>
                </div>

                <div className={styles.planStatCard}>
                  <div className={styles.planStatIcon}>📝</div>
                  <div>
                    <div className={styles.planStatNumber}>
                      {careerPlan?.personalNotes?.length || 0}
                    </div>
                    <div className={styles.planStatLabel}>Personal Notes</div>
                  </div>
                </div>
              </div>

              {/* Saved Careers List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h4 style={{ margin: 0, fontSize: '1.05rem', color: '#1E293B', fontWeight: 700 }}>
                  ★ Saved Career Bookmarks ({bookmarkedCareers.length})
                </h4>

                {bookmarkedCareers.length === 0 ? (
                  <div
                    style={{
                      background: '#FFFFFF',
                      borderRadius: '12px',
                      padding: '24px',
                      textAlign: 'center',
                      border: '1px solid #E2E8F0',
                      color: '#64748B',
                    }}
                  >
                    You have not bookmarked any careers yet. Click the ☆ icon on any career card to save it here!
                  </div>
                ) : (
                  <div className={styles.careerGrid}>
                    {bookmarkedCareers.map((c) => (
                      <div key={'saved-' + c.careerId} className={styles.careerCard}>
                        <div className={styles.cardTop}>
                          <span className={styles.categoryTag}>{c.category}</span>
                          <h4 className={styles.cardTitle}>{c.title}</h4>
                          <p className={styles.cardDesc}>{c.shortDescription}</p>
                        </div>
                        <div className={styles.cardActions}>
                          <button
                            type="button"
                            className={styles.exploreBtn}
                            onClick={() => setSelectedCareerDetail(c)}
                          >
                            Explore
                          </button>
                          <button
                            type="button"
                            className={styles.roadmapBtn}
                            onClick={() => handleOpenRoadmapFromCard(c)}
                          >
                            Roadmap
                          </button>
                          <button
                            type="button"
                            className={`${styles.bookmarkBtn} ${styles.bookmarkBtnSaved}`}
                            onClick={() => handleToggleBookmark(c.careerId, c.title)}
                            title="Remove bookmark"
                          >
                            ★
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Notes Section */}
              <div className={styles.notesContainer}>
                <h4 style={{ margin: 0, fontSize: '1rem', color: '#1E293B', fontWeight: 700 }}>
                  📝 Career Planning Notes & Goals
                </h4>

                <div className={styles.noteInputRow}>
                  <input
                    type="text"
                    className={styles.noteInput}
                    placeholder="Add a goal or note (e.g. Complete NPTEL Python in Sem 4, apply for GATE in Aug)..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddNote();
                    }}
                  />
                  <button type="button" className={styles.addNoteBtn} onClick={handleAddNote}>
                    Add Note
                  </button>
                </div>

                <div className={styles.notesList}>
                  {(careerPlan?.personalNotes || []).map((n: any, idx: number) => (
                    <div key={(n.id || 'note') + '-' + idx} className={styles.noteItem}>
                      <span className={styles.noteText}>{n.note || n.content || ''}</span>
                      <button
                        type="button"
                        className={styles.deleteNoteBtn}
                        onClick={() => handleDeleteNote(n.id)}
                        title="Delete note"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          CAREER DETAIL MODAL (EXPLORE FULL DETAILS)
          ───────────────────────────────────────────────────────────── */}
      {selectedCareerDetail && (
        <div
          className={styles.detailOverlay}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCareerDetail(null);
          }}
        >
          <div className={styles.detailBox}>
            <div className={styles.detailHeader}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                    }}
                  >
                    {selectedCareerDetail.category}
                  </span>
                  <span
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                    }}
                  >
                    {selectedCareerDetail.careerType}
                  </span>
                  {selectedCareerDetail.isTamilNaduPriority && (
                    <span
                      style={{
                        background: '#10B981',
                        color: '#FFFFFF',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                      }}
                    >
                      TN Priority
                    </span>
                  )}
                </div>
                <h3 style={{ margin: '6px 0 0 0', fontSize: '1.3rem', fontWeight: 700 }}>
                  {selectedCareerDetail.title}
                </h3>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setSelectedCareerDetail(null)}
              >
                &times;
              </button>
            </div>

            <div className={styles.detailBody}>
              {/* 1. Overview */}
              <div className={styles.detailSection}>
                <h5><span>📄</span> Career Overview</h5>
                <p style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.5, margin: 0 }}>
                  {selectedCareerDetail.detailedOverview || selectedCareerDetail.shortDescription}
                </p>
              </div>

              {/* 2. What Does This Professional Do */}
              {selectedCareerDetail.whatDoesProfessionalDo && (
                <div className={styles.detailSection}>
                  <h5><span>💼</span> What Does a {selectedCareerDetail.title} Do?</h5>
                  <p style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.5, margin: 0 }}>
                    {selectedCareerDetail.whatDoesProfessionalDo}
                  </p>
                </div>
              )}

              {/* 3. Daily Responsibilities */}
              {selectedCareerDetail.dailyResponsibilities &&
                selectedCareerDetail.dailyResponsibilities.length > 0 && (
                  <div className={styles.detailSection}>
                    <h5><span>📋</span> Daily Responsibilities</h5>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.82rem', color: '#475569' }}>
                      {selectedCareerDetail.dailyResponsibilities.map((resp, i) => (
                        <li key={i} style={{ marginBottom: '4px' }}>
                          {resp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {/* 4. Education & Academic Eligibility */}
              <div className={styles.detailSection}>
                <h5><span>🎓</span> Educational Qualification & Eligibility</h5>
                <div style={{ fontSize: '0.84rem', color: '#334155' }}>
                  <strong>Required Qualification:</strong>{' '}
                  {selectedCareerDetail.requiredEducationalQualification || 'Bachelor Degree in Engineering or Sciences'}
                </div>
                {selectedCareerDetail.relevantDepartments && (
                  <div style={{ marginTop: '8px', fontSize: '0.82rem', color: '#64748B' }}>
                    <strong>Relevant Departments:</strong>{' '}
                    {selectedCareerDetail.relevantDepartments.join(', ')}
                  </div>
                )}
                {selectedCareerDetail.suitableAcademicYears && (
                  <div style={{ marginTop: '4px', fontSize: '0.82rem', color: '#64748B' }}>
                    <strong>Ideal Preparation Stage:</strong>{' '}
                    {selectedCareerDetail.suitableAcademicYears.join(', ')}
                  </div>
                )}
              </div>

              {/* 5. Core & Technical Skills */}
              <div className={styles.detailSection}>
                <h5><span>🛠️</span> Required Skills & Tools</h5>
                <div className={styles.detailGrid2}>
                  <div>
                    <strong style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase' }}>
                      Technical & Core Skills:
                    </strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                      {(selectedCareerDetail.technicalSkills || selectedCareerDetail.coreSkills || []).map(
                        (skill) => (
                          <span key={skill} className={styles.skillChip}>
                            {skill}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <strong style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase' }}>
                      Tools & Technologies:
                    </strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                      {(selectedCareerDetail.toolsAndTechnologies || []).map((tool) => (
                        <span
                          key={tool}
                          style={{
                            fontSize: '0.74rem',
                            background: '#EFF6FF',
                            color: '#1D4ED8',
                            border: '1px solid #BFDBFE',
                            padding: '2px 8px',
                            borderRadius: '6px',
                          }}
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 6. Practical Projects */}
              <div className={styles.detailSection}>
                <h5><span>💡</span> Suggested Hands-on Projects</h5>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {((Array.isArray(selectedCareerDetail.suggestedProjects) && selectedCareerDetail.suggestedProjects.length > 0)
                    ? selectedCareerDetail.suggestedProjects
                    : [
                        {
                          title: `${selectedCareerDetail.title} Applied Capstone`,
                          description: `Design and implement end-to-end practical solution utilizing ${(selectedCareerDetail.technicalSkills || selectedCareerDetail.coreSkills || ['Core Industry Tools']).slice(0, 3).join(', ')}.`,
                        },
                        {
                          title: `Open-Source Industry Prototype`,
                          description: `Build a production-grade portfolio project demonstrating domain problem-solving in ${selectedCareerDetail.category}.`,
                        },
                      ]
                  ).map((proj, i) => (
                    <div
                      key={i}
                      style={{
                        background: '#F8FAFC',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#1E293B' }}>
                        {proj.title}
                      </div>
                      <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '4px 0 0 0' }}>
                        {proj.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7. Industry Certifications */}
              {selectedCareerDetail.certifications &&
                selectedCareerDetail.certifications.length > 0 && (
                  <div className={styles.detailSection}>
                    <h5><span>📜</span> Industry Recognised Certifications</h5>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {selectedCareerDetail.certifications.map((cert, i) => (
                        <div
                          key={i}
                          style={{
                            background: '#FAF5FF',
                            border: '1px solid #DDD6FE',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            fontSize: '0.8rem',
                          }}
                        >
                          <strong style={{ color: '#6D28D9' }}>{cert.name}</strong>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                            Issued by {cert.issuer}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* 8. Career Growth Path */}
              {selectedCareerDetail.careerGrowthPath &&
                selectedCareerDetail.careerGrowthPath.length > 0 && (
                  <div className={styles.detailSection}>
                    <h5><span>📈</span> Career Progression & Growth</h5>
                    <table className={styles.growthTable}>
                      <thead>
                        <tr>
                          <th>Level</th>
                          <th>Role</th>
                          <th>Experience</th>
                          <th>Responsibilities</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedCareerDetail.careerGrowthPath || []).map((step: any, i) => (
                          <tr key={i}>
                            <td><strong>{step.level}</strong></td>
                            <td>{step.title || step.typicalRole || 'Professional'}</td>
                            <td>{step.experienceYears || step.experienceRange || '0-2 Years'}</td>
                            <td>{step.focus || step.responsibilities || 'Execute assigned engineering modules'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              {/* 9. Curated Learning Resources */}
              {selectedCareerDetail.learningResources &&
                selectedCareerDetail.learningResources.length > 0 && (
                  <div className={styles.detailSection}>
                    <h5><span>📚</span> Curated Free & Open Learning Resources</h5>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {(selectedCareerDetail.learningResources || []).map((res: any, i) => (
                        <a
                          key={i}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.courseLink}
                        >
                          <span>{res.provider || 'NPTEL'}: {res.name || res.title || 'Course Track'}</span>
                          <span>↗</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

              {/* 10. Official Sources */}
              {selectedCareerDetail.officialSources &&
                selectedCareerDetail.officialSources.length > 0 && (
                  <div className={styles.detailSection}>
                    <h5><span>🔗</span> Official Government & Industry Sources</h5>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {(selectedCareerDetail.officialSources || []).map((src: any, i) => {
                        const url = typeof src === 'string' ? src : src.url;
                        let title = typeof src === 'string' ? '' : src.title;
                        if (!title && url) {
                          try {
                            title = new URL(url).hostname.replace('www.', '').toUpperCase() + ' Official Portal';
                          } catch {
                            title = 'Official Educational Resource';
                          }
                        }
                        return (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              fontSize: '0.78rem',
                              color: '#0369A1',
                              background: '#E0F2FE',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              textDecoration: 'none',
                              fontWeight: 600,
                            }}
                          >
                            {title || 'Official Portal'} ↗
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>

            {/* Detail Modal Footer Actions */}
            <div className={styles.detailFooter}>
              <button
                type="button"
                className={styles.bookmarkBtn}
                onClick={() =>
                  handleToggleBookmark(selectedCareerDetail.careerId, selectedCareerDetail.title)
                }
              >
                {selectedCareerDetail.isSaved ? '★ Saved to Bookmarks' : '☆ Save Career'}
              </button>

              <button
                type="button"
                className={styles.roadmapBtn}
                onClick={() => {
                  const target = selectedCareerDetail;
                  setSelectedCareerDetail(null);
                  handleOpenRoadmapFromCard(target);
                }}
              >
                View 5-Level Roadmap
              </button>

              <button
                type="button"
                className={styles.exploreBtn}
                onClick={() => {
                  handleSetPrimaryGoal(selectedCareerDetail);
                  setSelectedCareerDetail(null);
                }}
              >
                + Set as Primary Career Goal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          AI CAREER ADVISOR DRAWER
          ───────────────────────────────────────────────────────────── */}
      {showAiDrawer && (
        <div
          className={styles.aiDrawerOverlay}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAiDrawer(false);
          }}
        >
          <div className={styles.aiDrawer}>
            <div className={styles.aiHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>✨</span>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                    ELARIS AI Career Advisor
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.72rem', opacity: 0.85 }}>
                    Powered by Gemini AI with Educational Guidance Engine
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowAiDrawer(false)}
              >
                &times;
              </button>
            </div>

            <div className={styles.aiMessages}>
              {aiChatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`${styles.aiMessageBubble} ${
                    msg.sender === 'user'
                      ? styles.aiMessageBubbleUser
                      : styles.aiMessageBubbleBot
                  }`}
                >
                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                  {msg.source && (
                    <div
                      style={{
                        fontSize: '0.68rem',
                        color: '#6D28D9',
                        marginTop: '6px',
                        fontWeight: 600,
                      }}
                    >
                      Source: {msg.source}
                    </div>
                  )}
                </div>
              ))}
              {aiLoading && (
                <div
                  className={`${styles.aiMessageBubble} ${styles.aiMessageBubbleBot}`}
                  style={{ fontStyle: 'italic', color: '#64748B' }}
                >
                  Analyzing career requirements and learning pathways...
                </div>
              )}
            </div>

            <div className={styles.aiInputRow}>
              <input
                type="text"
                className={styles.aiInput}
                placeholder="Ask about roadmaps, certifications, TNPSC exams..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendAi();
                }}
              />
              <button
                type="button"
                className={styles.aiSendBtn}
                disabled={aiLoading}
                onClick={handleSendAi}
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
