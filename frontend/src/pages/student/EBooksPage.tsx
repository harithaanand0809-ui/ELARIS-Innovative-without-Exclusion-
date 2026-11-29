import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ebookService } from '../../services/ebookService';
import { useAuth } from '../../context/AuthContext';
import { EbookItem, LibrarySummaryStats, BookmarkRecord, ReadingNoteRecord } from '../../types';
import { PdfPageViewer } from '../../components/ebook/PdfPageViewer';
import styles from './EBooksPage.module.css';

export const EBooksPage: React.FC = () => {
  const { user } = useAuth();

  // Primary Division: 'school' | 'higher' | 'bookshelf'
  const [activeDivision, setActiveDivision] = useState<'school' | 'higher' | 'bookshelf'>('school');

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // School Division Filters
  const [schoolBoard, setSchoolBoard] = useState<string>('all');
  const [schoolClass, setSchoolClass] = useState<string>('all');
  const [schoolMedium, setSchoolMedium] = useState<string>('all');
  const [schoolSubject, setSchoolSubject] = useState<string>('all');

  // Higher Ed Division Filters
  const [higherCategory, setHigherCategory] = useState<string>('Engineering');
  const [higherDepartment, setHigherDepartment] = useState<string>('all');
  const [higherSemester, setHigherSemester] = useState<string>('all');
  const [higherPortal, setHigherPortal] = useState<string>('all');

  // Bookshelf Internal Filter
  const [bookshelfFilter, setBookshelfFilter] = useState<'all' | 'school' | 'higher' | 'progress' | 'completed'>('all');

  // Availability Type Filter (Type A Hosted vs Type B Official Portal Reading)
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'HOSTED_PDF' | 'EXTERNAL_READING'>('all');

  // Catalog State
  const [books, setBooks] = useState<EbookItem[]>([]);
  const [lastOpenedBook, setLastOpenedBook] = useState<EbookItem | null>(null);
  const [stats, setStats] = useState<LibrarySummaryStats>({
    inProgressCount: 0,
    completedCount: 0,
    notStartedCount: 0,
    bookmarkedCount: 0,
    savedCount: 0,
    offlineDownloadedCount: 2,
    totalAccessible: 0,
  });
  const [studentInfo, setStudentInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Book Details Modal State
  const [detailsBook, setDetailsBook] = useState<EbookItem | null>(null);

  // In-Browser Reader Modal State
  const [readerOpen, setReaderOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<EbookItem | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [highestPage, setHighestPage] = useState(1);
  const [currentChapter, setCurrentChapter] = useState('');
  const [readerViewMode, setReaderViewMode] = useState<'pdf' | 'text'>('pdf');
  const [showChaptersSidebar, setShowChaptersSidebar] = useState(true);
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);

  // Bookmarks & Notes
  const [currentBookmarks, setCurrentBookmarks] = useState<BookmarkRecord[]>([]);
  const [currentNotes, setCurrentNotes] = useState<ReadingNoteRecord[]>([]);
  const [newNoteText, setNewNoteText] = useState('');

  // Gemini AI Tutor
  const [showAiTutor, setShowAiTutor] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiConversation, setAiConversation] = useState<{ role: 'user' | 'gemini'; text: string }[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Debounce ref for progress updates
  const progressDebounceTimer = useRef<any>(null);

  // School Classes List (All 12 Classes)
  const schoolClassesList = [
    'Class 1',
    'Class 2',
    'Class 3',
    'Class 4',
    'Class 5',
    'Class 6',
    'Class 7',
    'Class 8',
    'Class 9',
    'Class 10',
    'Class 11',
    'Class 12',
  ];

  // Fetch Library from Backend
  const fetchLibrary = useCallback(() => {
    setLoading(true);

    const params: any = {
      q: searchQuery.trim() || undefined,
      browseAll: true,
    };

    if (activeDivision === 'school') {
      params.division = 'school';
      if (schoolBoard !== 'all') params.board = schoolBoard;
      if (schoolClass !== 'all') params.schoolClass = schoolClass;
      if (schoolMedium !== 'all') params.medium = schoolMedium;
      if (schoolSubject !== 'all') params.subject = schoolSubject;
    } else if (activeDivision === 'higher') {
      params.division = 'higher';
      if (higherCategory !== 'all') params.higherCategory = higherCategory;
      if (higherDepartment !== 'all') params.department = higherDepartment;
      if (higherSemester !== 'all') params.semester = higherSemester;
      if (higherPortal !== 'all') params.sourcePortal = higherPortal;
    } else if (activeDivision === 'bookshelf') {
      params.division = 'bookshelf';
    }

    ebookService
      .getMyLibrary(params)
      .then((data) => {
        setBooks(data.books || []);
        if (data.lastOpenedBook) {
          setLastOpenedBook(data.lastOpenedBook);
        }
        if (data.stats) {
          setStats(data.stats);
        }
        if (data.studentInfo) {
          setStudentInfo(data.studentInfo);
        }
      })
      .catch((err) => {
        console.error('Error fetching ELARIS e-library:', err);
      })
      .finally(() => setLoading(false));
  }, [
    activeDivision,
    searchQuery,
    schoolBoard,
    schoolClass,
    schoolMedium,
    schoolSubject,
    higherCategory,
    higherDepartment,
    higherSemester,
    higherPortal,
  ]);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  // URL query parameter support: ?openBook=<bookId>&page=<page>
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const openBookId = searchParams.get('openBook');
    const pageParam = searchParams.get('page');

    if (openBookId) {
      ebookService
        .getBookDetails(openBookId)
        .then((res) => {
          if (res && res.book) {
            openReader(res.book, undefined, pageParam ? parseInt(pageParam, 10) : undefined);
          }
        })
        .catch(console.error);
    }
  }, []);

  // Filter books for My Bookshelf tab if sub-filter active
  const displayedBooks = useMemo(() => {
    let list = books;
    if (activeDivision === 'bookshelf') {
      if (bookshelfFilter === 'school') list = list.filter((b) => b.educationLevel === 'school');
      else if (bookshelfFilter === 'higher') list = list.filter((b) => b.educationLevel !== 'school');
      else if (bookshelfFilter === 'progress') list = list.filter((b) => b.readingStatus === 'in_progress');
      else if (bookshelfFilter === 'completed') list = list.filter((b) => b.readingStatus === 'completed');
    }
    if (availabilityFilter !== 'all') {
      if (availabilityFilter === 'HOSTED_PDF') {
        list = list.filter((b) => b.availabilityType === 'HOSTED_PDF' || (!b.isExternalResource && b.availabilityType !== 'EXTERNAL_READING'));
      } else if (availabilityFilter === 'EXTERNAL_READING') {
        list = list.filter((b) => b.availabilityType === 'EXTERNAL_READING' || b.isExternalResource);
      }
    }
    return list;
  }, [activeDivision, bookshelfFilter, availabilityFilter, books]);

  // Save / Remove from Bookshelf Toggle
  const handleToggleBookshelf = async (e: React.MouseEvent, book: EbookItem) => {
    e.stopPropagation();
    try {
      const res = await ebookService.toggleBookshelf(book.bookId);
      if (res.success) {
        setBooks((prev) =>
          prev.map((b) => (b.bookId === book.bookId ? { ...b, isSaved: res.isSaved } : b))
        );
        setStats((prev) => ({
          ...prev,
          savedCount: Math.max(0, (prev.savedCount || 0) + (res.isSaved ? 1 : -1)),
        }));
        if (lastOpenedBook && lastOpenedBook.bookId === book.bookId) {
          setLastOpenedBook((prev) => (prev ? { ...prev, isSaved: res.isSaved } : null));
        }
      }
    } catch (err) {
      console.error('Failed to toggle bookshelf:', err);
    }
  };

  // Explicit Remove from Bookshelf
  const handleRemoveFromBookshelf = async (e: React.MouseEvent, book: EbookItem) => {
    e.stopPropagation();
    try {
      const res = await ebookService.removeFromBookshelf(book.bookId);
      if (res.success) {
        setBooks((prev) => prev.filter((b) => b.bookId !== book.bookId));
        setStats((prev) => ({
          ...prev,
          savedCount: Math.max(0, (prev.savedCount || 1) - 1),
        }));
        if (lastOpenedBook && lastOpenedBook.bookId === book.bookId) {
          setLastOpenedBook(null);
        }
      }
    } catch (err) {
      console.error('Failed to remove from bookshelf:', err);
    }
  };

  // Open In-Browser Reader
  const openReader = async (book: EbookItem, jumpToChapter?: string, targetPage?: number) => {
    setActiveBook(book);
    const initialPage = targetPage || book.currentPage || 1;
    setCurrentPage(initialPage);
    setHighestPage(Math.max(book.highestPageReached || 1, initialPage));

    if (jumpToChapter) {
      const ch = (book.chapters || []).find((c) => c.title === jumpToChapter || c.id === jumpToChapter);
      if (ch) {
        setCurrentPage(ch.startPage);
        setCurrentChapter(ch.title);
      } else {
        setCurrentChapter(jumpToChapter);
      }
    } else if (book.lastReadChapter) {
      setCurrentChapter(book.lastReadChapter);
    } else if (book.chapters && book.chapters.length > 0) {
      const found = book.chapters.find(
        (c) => initialPage >= c.startPage && initialPage <= (c.endPage || c.startPage + 20)
      );
      setCurrentChapter(found ? found.title : book.chapters[0].title);
    } else {
      setCurrentChapter('Curriculum Reader');
    }

    setReaderOpen(true);

    try {
      const details = await ebookService.getBookDetails(book.bookId);
      setCurrentBookmarks(details.bookmarks || []);
      setCurrentNotes(details.notes || []);
    } catch (e) {
      // non-fatal
    }
  };

  // Close Reader and sync library
  const closeReader = () => {
    setReaderOpen(false);
    fetchLibrary();
  };

  // Auto-save reading progress with debounce
  const recordProgress = (bookId: string, page: number, total: number, chapter: string) => {
    if (progressDebounceTimer.current) {
      clearTimeout(progressDebounceTimer.current);
    }

    progressDebounceTimer.current = setTimeout(() => {
      ebookService
        .updateProgress(bookId, {
          currentPage: page,
          highestPageReached: Math.max(highestPage, page),
          totalPages: total,
          lastReadChapter: chapter,
          durationSeconds: 15,
        })
        .then((res) => {
          if (res.progress) {
            setHighestPage(res.progress.highestPageReached);
          }
        })
        .catch(console.error);
    }, 400);
  };

  // Page change in reader
  const handlePageChange = (newPage: number) => {
    if (!activeBook) return;
    const clamped = Math.max(1, Math.min(newPage, activeBook.totalPages));
    setCurrentPage(clamped);

    const newHighest = Math.max(highestPage, clamped);
    setHighestPage(newHighest);

    let matchedChapter = currentChapter;
    if (activeBook.chapters && activeBook.chapters.length > 0) {
      const ch = activeBook.chapters.find(
        (c) => clamped >= c.startPage && clamped <= (c.endPage || c.startPage + 40)
      );
      if (ch) matchedChapter = ch.title;
    }
    setCurrentChapter(matchedChapter);

    recordProgress(activeBook.bookId, clamped, activeBook.totalPages, matchedChapter);
  };

  // Chapter Jump
  const handleChapterSelect = (chapter: any) => {
    if (!activeBook) return;
    setCurrentChapter(chapter.title);
    setCurrentPage(chapter.startPage);
    setHighestPage((prev) => Math.max(prev, chapter.startPage));
    recordProgress(activeBook.bookId, chapter.startPage, activeBook.totalPages, chapter.title);
  };

  // Toggle Bookmark inside Reader
  const handleToggleBookmark = async () => {
    if (!activeBook) return;
    const existing = currentBookmarks.find((b) => b.pageNumber === currentPage);
    try {
      if (existing) {
        await ebookService.removeBookmark(activeBook.bookId, currentPage);
        setCurrentBookmarks((prev) => prev.filter((b) => b.pageNumber !== currentPage));
      } else {
        const res = await ebookService.addBookmark(activeBook.bookId, {
          pageNumber: currentPage,
          chapterTitle: currentChapter,
        });
        if (res.bookmark) {
          setCurrentBookmarks((prev) => [...prev, res.bookmark]);
        }
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update bookmark.');
    }
  };

  // Add Reading Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook || !newNoteText.trim()) return;
    try {
      const res = await ebookService.addNote(activeBook.bookId, {
        pageNumber: currentPage,
        chapterTitle: currentChapter,
        content: newNoteText.trim(),
      });
      if (res.note) {
        setCurrentNotes((prev) => [res.note, ...prev]);
        setNewNoteText('');
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to save note.');
    }
  };

  // Ask Gemini AI Tutor
  const handleAskGemini = async (customPrompt?: string, isSummary: boolean = false) => {
    if (!activeBook) return;
    const promptToSend = customPrompt || aiQuestion.trim();
    if (!promptToSend && !isSummary) return;

    setAiLoading(true);
    if (!isSummary && promptToSend) {
      setAiConversation((prev) => [...prev, { role: 'user', text: promptToSend }]);
      setAiQuestion('');
    }

    try {
      const res = await ebookService.askAiTutor(activeBook.bookId, {
        type: isSummary ? 'summarize' : 'ask',
        question: promptToSend,
        chapterTitle: currentChapter,
        pageNumber: currentPage,
      });

      if (res.success && res.response) {
        setAiConversation((prev) => [...prev, { role: 'gemini', text: res.response }]);
      }
    } catch (err: any) {
      setAiConversation((prev) => [
        ...prev,
        {
          role: 'gemini',
          text: 'Error connecting to Gemini AI: ' + (err.response?.data?.error || err.message),
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // Helper to resolve PDF URL
  const resolvePdfUrl = (book: EbookItem) => {
    const key = book.pdfStorageKey || (book.availabilityType === 'HOSTED_PDF' ? `/uploads/ebooks/pdfs/book-${book.bookId}.pdf` : '');
    if (!key) return '';
    if (key.startsWith('http')) return key;
    const cleanKey = key.startsWith('/') ? key : `/${key}`;
    return cleanKey;
  };

  const isCurrentPageBookmarked = currentBookmarks.some((b) => b.pageNumber === currentPage);

  return (
    <div className={styles.wrapper}>
      {/* 1. HEADER BANNER */}
      <div className={styles.banner}>
        <div className={styles.bannerLeft}>
          <div className={styles.bannerTitleRow}>
            <span className={styles.bannerIcon}>📚</span>
            <h1 className={styles.bannerTitle}>ELARIS Digital E-Library</h1>
          </div>
          <p className={styles.bannerSubtitle}>
            Explore textbooks, academic resources, reference materials, and professional learning resources from
            school education to higher studies.
          </p>
        </div>
        <div className={styles.studentMetaBadge}>
          <span>🎓</span>
          <span>
            {studentInfo?.department || user?.department || 'Student Library'} &bull;{' '}
            {studentInfo?.academicYear || user?.yearOfStudy || 'Curriculum'}
          </span>
        </div>
      </div>

      {/* 2. GLOBAL SEARCH BAR */}
      <div className={styles.globalSearchCard}>
        <span className={styles.searchIcon}>🔍</span>
        <input
          type="text"
          className={styles.globalSearchInput}
          placeholder="Search books, subjects, authors, courses, or academic topics..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className={styles.searchClearBtn}
            onClick={() => setSearchQuery('')}
            title="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* 3. MAIN DIVISION TABS */}
      <div className={styles.divisionTabsContainer}>
        <button
          type="button"
          className={`${styles.divisionTab} ${activeDivision === 'school' ? styles.divisionTabActive : ''}`}
          onClick={() => setActiveDivision('school')}
        >
          <span>🏫 School Education Library (Classes 1–12)</span>
          <span className={styles.divisionBadge}>
            {activeDivision === 'school' ? displayedBooks.length : 'Classes 1–12'}
          </span>
        </button>

        <button
          type="button"
          className={`${styles.divisionTab} ${activeDivision === 'higher' ? styles.divisionTabActive : ''}`}
          onClick={() => setActiveDivision('higher')}
        >
          <span>🎓 Higher Education Library (College & University)</span>
          <span className={styles.divisionBadge}>
            {activeDivision === 'higher' ? displayedBooks.length : 'Degrees & Diplomas'}
          </span>
        </button>

        <button
          type="button"
          className={`${styles.divisionTab} ${activeDivision === 'bookshelf' ? styles.divisionTabActive : ''}`}
          onClick={() => setActiveDivision('bookshelf')}
        >
          <span>🔖 My Bookshelf</span>
          <span className={styles.divisionBadge}>
            {stats.savedCount ?? (stats.inProgressCount + stats.bookmarkedCount)}
          </span>
        </button>
      </div>

      {/* 4. DIVISION CONTENT */}

      {/* 4A. SCHOOL EDUCATION LIBRARY */}
      {activeDivision === 'school' && (
        <>
          {/* OFFICIAL SCHOOL PORTALS BANNER */}
          <div className={styles.officialPortalsSection}>
            <div className={styles.officialPortalsHeader}>
              <span className={styles.officialPortalsTitle}>
                <span>🏛️</span>
                <span>Official Government Education Repositories & Textbooks</span>
              </span>
              <span style={{ fontSize: '0.74rem', color: '#6D28D9', fontWeight: 600 }}>
                Direct access to authentic NCERT & State Board publications
              </span>
            </div>
            <div className={styles.portalsGrid}>
              <a
                href="https://ncert.nic.in/textbook.php"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>NCERT Textbooks Portal</span>
                  <span className={styles.portalDesc}>Official CBSE Textbooks (Classes 1–12)</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://epathshala.nic.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>ePathshala (MoE & NCERT)</span>
                  <span className={styles.portalDesc}>Digital textbooks & audio-video OER</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://diksha.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>DIKSHA National Portal</span>
                  <span className={styles.portalDesc}>Digital infrastructure for school education</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://textbookcorp.tn.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>TN Textbook Corporation</span>
                  <span className={styles.portalDesc}>Tamil Nadu State Board Samacheer Kalvi</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>
            </div>
          </div>

          {/* SCHOOL FILTERS CARD */}
          <div className={styles.filtersCard}>
            {/* Board Selector */}
            <div className={styles.filterRow}>
              <span className={styles.filterLabel}>Board:</span>
              <div className={styles.segmentedControl}>
                {[
                  { id: 'all', label: 'All Boards' },
                  { id: 'CBSE', label: 'CBSE (NCERT)' },
                  { id: 'Tamil Nadu State Board', label: 'State Board — Tamil Nadu' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`${styles.segmentBtn} ${schoolBoard === b.id ? styles.segmentBtnActive : ''}`}
                    onClick={() => setSchoolBoard(b.id)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 12 Classes Pills Bar */}
            <div className={styles.filterRow}>
              <span className={styles.filterLabel}>Class:</span>
              <div className={styles.classesScrollContainer}>
                <button
                  type="button"
                  className={`${styles.classPill} ${schoolClass === 'all' ? styles.classPillActive : ''}`}
                  onClick={() => setSchoolClass('all')}
                >
                  All Classes
                </button>
                {schoolClassesList.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    className={`${styles.classPill} ${schoolClass === cls ? styles.classPillActive : ''}`}
                    onClick={() => setSchoolClass(cls)}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            {/* Medium & Subject Dropdowns */}
            <div className={styles.filterRow}>
              <span className={styles.filterLabel}>Medium & Subject:</span>
              <select
                className={styles.filterSelect}
                value={schoolMedium}
                onChange={(e) => setSchoolMedium(e.target.value)}
              >
                <option value="all">All Mediums</option>
                <option value="English">English Medium</option>
                <option value="Tamil">Tamil Medium</option>
                <option value="Hindi">Hindi Medium</option>
              </select>

              <select
                className={styles.filterSelect}
                value={schoolSubject}
                onChange={(e) => setSchoolSubject(e.target.value)}
              >
                <option value="all">All Subjects</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science / EVS</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Biology">Biology</option>
                <option value="English">English</option>
                <option value="Tamil">Tamil</option>
                <option value="Hindi">Hindi</option>
                <option value="Social Science">Social Science</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Accountancy">Accountancy</option>
                <option value="Commerce">Commerce</option>
              </select>
            </div>
          </div>
        </>
      )}

      {/* 4B. HIGHER EDUCATION LIBRARY */}
      {activeDivision === 'higher' && (
        <>
          {/* OFFICIAL HIGHER ED DIGITAL REPOSITORIES BANNER */}
          <div className={styles.officialPortalsSection}>
            <div className={styles.officialPortalsHeader}>
              <span className={styles.officialPortalsTitle}>
                <span>🏛️</span>
                <span>Official Higher Education Digital Portals & Open Repositories</span>
              </span>
              <span style={{ fontSize: '0.74rem', color: '#6D28D9', fontWeight: 600 }}>
                Authorized academic repositories & government open courseware
              </span>
            </div>
            <div className={styles.portalsGrid}>
              <a
                href="https://ndl.iitkgp.ac.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>NDLI (IIT Kharagpur)</span>
                  <span className={styles.portalDesc}>National Digital Library of India</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://epgp.inflibnet.ac.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>e-PG Pathshala</span>
                  <span className={styles.portalDesc}>INFLIBNET Post-Graduate Curriculum</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://nptel.ac.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>NPTEL</span>
                  <span className={styles.portalDesc}>IITs & IISc Online Engineering Courses</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://swayam.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>SWAYAM Portal</span>
                  <span className={styles.portalDesc}>Ministry of Education MOOCs</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://egyankosh.ac.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>eGyanKosh (IGNOU)</span>
                  <span className={styles.portalDesc}>National Digital Repository</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>

              <a
                href="https://shodhganga.inflibnet.ac.in/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.portalLinkCard}
              >
                <div>
                  <span className={styles.portalName}>Shodhganga</span>
                  <span className={styles.portalDesc}>Indian Electronic Theses & Dissertations</span>
                </div>
                <span className={styles.portalExternalIcon}>↗</span>
              </a>
            </div>
          </div>

          {/* HIGHER ED FILTERS CARD */}
          <div className={styles.filtersCard}>
            {/* Discipline Category Tabs */}
            <div className={styles.filterRow}>
              <span className={styles.filterLabel}>Discipline:</span>
              <div className={styles.segmentedControl}>
                {[
                  { id: 'Engineering', label: '⚙️ Engineering' },
                  { id: 'Polytechnic / Diploma', label: '🔧 Polytechnic / Diploma' },
                  { id: 'Arts and Science', label: '🎨 Arts and Science' },
                  { id: 'Commerce and Management', label: '📊 Commerce & Management' },
                  { id: 'Other Higher Education', label: '⚖️ Law, Education & Agriculture' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`${styles.segmentBtn} ${higherCategory === c.id ? styles.segmentBtnActive : ''}`}
                    onClick={() => setHigherCategory(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Department, Semester, and Source Portal Dropdowns */}
            <div className={styles.filterRow}>
              <span className={styles.filterLabel}>Branch & Sem:</span>
              <select
                className={styles.filterSelect}
                value={higherDepartment}
                onChange={(e) => setHigherDepartment(e.target.value)}
              >
                <option value="all">All Departments / Branches</option>
                <option value="Computer Science">Computer Science & Engineering (CSE)</option>
                <option value="Information Technology">Information Technology (IT)</option>
                <option value="Mechanical">Mechanical Engineering</option>
                <option value="Electrical">Electrical & Electronics (EEE)</option>
                <option value="Electronics">Electronics & Communication (ECE)</option>
                <option value="Civil">Civil Engineering</option>
                <option value="Mechatronics">Mechatronics & Robotics</option>
                <option value="Artificial Intelligence">AI & Data Science</option>
                <option value="Mathematics">Mathematics & Pure Sciences</option>
                <option value="Physics">Physics</option>
                <option value="English">English & Humanities</option>
                <option value="Commerce">Commerce & Accounting</option>
                <option value="Management">Management (BBA/MBA)</option>
                <option value="Law">Law & Legal Studies</option>
                <option value="Education">Education & Pedagogy</option>
                <option value="Agriculture">Agricultural Sciences</option>
              </select>

              <select
                className={styles.filterSelect}
                value={higherSemester}
                onChange={(e) => setHigherSemester(e.target.value)}
              >
                <option value="all">All Semesters</option>
                <option value="1">Semester 1</option>
                <option value="2">Semester 2</option>
                <option value="3">Semester 3</option>
                <option value="4">Semester 4</option>
                <option value="5">Semester 5</option>
                <option value="6">Semester 6</option>
                <option value="7">Semester 7</option>
                <option value="8">Semester 8</option>
              </select>

              <select
                className={styles.filterSelect}
                value={higherPortal}
                onChange={(e) => setHigherPortal(e.target.value)}
              >
                <option value="all">All Official Sources</option>
                <option value="NPTEL">NPTEL</option>
                <option value="SWAYAM">SWAYAM</option>
                <option value="e-PG Pathshala">e-PG Pathshala</option>
                <option value="NDLI">National Digital Library of India</option>
                <option value="eGyanKosh">eGyanKosh (IGNOU)</option>
                <option value="DOTE">DOTE Tamil Nadu</option>
                <option value="Anna University">Anna University</option>
              </select>
            </div>
          </div>
        </>
      )}

      {/* 4C. MY BOOKSHELF SECTION */}
      {activeDivision === 'bookshelf' && (
        <>
          {/* STATS OVERVIEW CARDS */}
          <div className={styles.bookshelfStatsRow}>
            <div className={styles.statCard} onClick={() => setBookshelfFilter('all')}>
              <div className={styles.statIconWrap}>📚</div>
              <div>
                <div className={styles.statNumber}>{stats.savedCount || stats.totalAccessible}</div>
                <div className={styles.statLabel}>Total Books Saved</div>
              </div>
            </div>

            <div className={styles.statCard} onClick={() => setBookshelfFilter('progress')}>
              <div className={styles.statIconWrap}>📖</div>
              <div>
                <div className={styles.statNumber}>{stats.inProgressCount}</div>
                <div className={styles.statLabel}>In Progress</div>
              </div>
            </div>

            <div className={styles.statCard} onClick={() => setBookshelfFilter('completed')}>
              <div className={styles.statIconWrap}>✅</div>
              <div>
                <div className={styles.statNumber}>{stats.completedCount}</div>
                <div className={styles.statLabel}>Completed Books</div>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statIconWrap}>🔖</div>
              <div>
                <div className={styles.statNumber}>{stats.bookmarkedCount}</div>
                <div className={styles.statLabel}>Bookmarked Pages</div>
              </div>
            </div>
          </div>

          {/* CONTINUE READING HERO BANNER (FOR MOST RECENTLY ACCESSED BOOK) */}
          {lastOpenedBook && (
            <div className={styles.continueReadingHero}>
              <div className={styles.heroCoverWrap}>
                <img
                  src={lastOpenedBook.coverImage || '/assets/book-cover-dsa-large.png'}
                  alt={lastOpenedBook.title}
                  className={styles.heroCoverImg}
                  onError={(e) => {
                    (e.target as any).src = '/assets/book-cover-dsa-large.png';
                  }}
                />
              </div>

              <div className={styles.heroInfo}>
                <span className={styles.heroBadge}>
                  {lastOpenedBook.readingStatus === 'in_progress'
                    ? '▶ Continue Reading'
                    : lastOpenedBook.readingStatus === 'completed'
                    ? '✅ Finished E-Book'
                    : '📖 Saved on Your Bookshelf'}
                </span>

                <h2 className={styles.heroTitle}>{lastOpenedBook.title}</h2>
                <p className={styles.heroAuthor}>
                  {lastOpenedBook.author} &bull;{' '}
                  {lastOpenedBook.educationLevel === 'school'
                    ? `${lastOpenedBook.board} — ${lastOpenedBook.schoolClass}`
                    : lastOpenedBook.degree || lastOpenedBook.departments?.join(', ')}
                </p>

                <div className={styles.heroProgressBarWrap}>
                  <div className={styles.heroProgressBar}>
                    <div
                      className={styles.heroProgressFill}
                      style={{ width: `${lastOpenedBook.progressPercentage || 0}%` }}
                    />
                  </div>
                  <span className={styles.heroPercent}>
                    {lastOpenedBook.progressPercentage || 0}%
                  </span>
                </div>

                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  🔖 Last read:{' '}
                  <strong>
                    {lastOpenedBook.lastReadChapter ||
                      (lastOpenedBook.currentPage && lastOpenedBook.currentPage > 1
                        ? `Page ${lastOpenedBook.currentPage}`
                        : 'Page 1 (Starting Chapter)')}
                  </strong>{' '}
                  &bull; Total Pages: {lastOpenedBook.totalPages}
                </div>

                <div className={styles.heroActions}>
                  <button
                    type="button"
                    className={styles.heroResumeBtn}
                    onClick={() => openReader(lastOpenedBook)}
                  >
                    ▶ Resume Reading (Page {lastOpenedBook.currentPage || 1})
                  </button>

                  <button
                    type="button"
                    className={styles.heroDetailsBtn}
                    onClick={() => setDetailsBook(lastOpenedBook)}
                  >
                    ℹ️ View Details
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BOOKSHELF SUB-FILTER BAR */}
          <div className={styles.filtersCard}>
            <div className={styles.filterRow}>
              <span className={styles.filterLabel}>Organize:</span>
              <div className={styles.segmentedControl}>
                {[
                  { id: 'all', label: 'All Saved Books' },
                  { id: 'school', label: 'School Textbooks' },
                  { id: 'higher', label: 'College & University' },
                  { id: 'progress', label: 'Currently Reading' },
                  { id: 'completed', label: 'Completed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`${styles.segmentBtn} ${bookshelfFilter === f.id ? styles.segmentBtnActive : ''}`}
                    onClick={() => setBookshelfFilter(f.id as any)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* 5. BOOKS CATALOG GRID */}
      <div>
        <div className={styles.catalogHeaderRow} style={{ marginBottom: '10px' }}>
          <div className={styles.catalogCount}>
            <span>
              Showing {displayedBooks.length} educational {displayedBooks.length === 1 ? 'book' : 'books'}
            </span>
            {searchQuery && (
              <span style={{ color: '#6817B8', marginLeft: '6px' }}>matching "{searchQuery}"</span>
            )}
          </div>
        </div>

        {/* AVAILABILITY TYPE SELECTOR ROW */}
        <div className={styles.availabilityFilterRow}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
            Book Availability:
          </span>
          {[
            { id: 'all', label: `All Books (${books.length})` },
            { id: 'HOSTED_PDF', label: `📦 ELARIS Hosted (Type A)` },
            { id: 'EXTERNAL_READING', label: `🌐 Official Portal Reading (Type B)` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`${styles.availFilterBtn} ${availabilityFilter === opt.id ? styles.availFilterBtnActive : ''}`}
              onClick={() => setAvailabilityFilter(opt.id as any)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>⏳</div>
            <p style={{ fontWeight: 600 }}>Loading educational curriculum resources...</p>
          </div>
        ) : displayedBooks.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              background: '#FFFFFF',
              borderRadius: '16px',
              border: '1.5px dashed #CBD5E1',
            }}
          >
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📖</div>
            <h3 style={{ margin: '0 0 6px 0', color: '#1E293B', fontSize: '1.15rem' }}>
              No books found matching your current filter.
            </h3>
            <p style={{ color: '#64748B', fontSize: '0.86rem', margin: 0 }}>
              Try selecting "All Classes" / "All Boards", or clear your search keyword.
            </p>
          </div>
        ) : (
          <div className={styles.booksGrid}>
            {displayedBooks.map((book) => {
              const isSaved = book.isSaved || book.isBookmarked;
              const isCompleted = book.readingStatus === 'completed';
              const isInProgress = book.readingStatus === 'in_progress';
              const isHosted = book.availabilityType === 'HOSTED_PDF' || (!book.isExternalResource && book.availabilityType !== 'EXTERNAL_READING');

              return (
                <div key={book.bookId} className={styles.bookCard}>
                  {/* COVER & BADGES */}
                  <div className={styles.cardCoverArea}>
                    <img
                      src={book.coverImage || '/assets/book-cover-dsa-small.png'}
                      alt={book.title}
                      className={styles.cardCoverImg}
                      onError={(e) => {
                        (e.target as any).src = '/assets/book-cover-dsa-small.png';
                      }}
                    />

                    {/* SOURCE & AVAILABILITY BADGES */}
                    <div className={styles.badgesWrapper}>
                      <div className={styles.sourceBadge}>
                        {book.sourceName || (book.educationLevel === 'school' ? 'Official' : 'NDLI')}
                      </div>
                      <div className={isHosted ? styles.availBadgeHosted : styles.availBadgeExternal}>
                        {isHosted ? '📦 ELARIS Hosted (Type A)' : '🌐 Official Reading (Type B)'}
                      </div>
                    </div>

                    {/* BOOKSHELF TOGGLE BUTTON */}
                    <button
                      type="button"
                      className={`${styles.bookshelfToggleBtn} ${isSaved ? styles.bookshelfToggleBtnActive : ''}`}
                      onClick={(e) => handleToggleBookshelf(e, book)}
                      title={isSaved ? 'Saved to Bookshelf (Click to remove)' : 'Save to My Bookshelf'}
                    >
                      {isSaved ? '★' : '☆'}
                    </button>
                  </div>

                  {/* BODY */}
                  <div className={styles.cardBody}>
                    {/* META TAGS ROW */}
                    <div className={styles.metaTagsRow}>
                      {book.educationLevel === 'school' ? (
                        <>
                          <span className={`${styles.metaTag} ${styles.metaTagSchool}`}>
                            {book.board || 'CBSE'}
                          </span>
                          <span className={`${styles.metaTag} ${styles.metaTagSchool}`}>
                            {book.schoolClass || 'Class 10'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className={`${styles.metaTag} ${styles.metaTagHigher}`}>
                            {book.degree || 'Degree'}
                          </span>
                          {book.semesters && book.semesters.length > 0 && (
                            <span className={`${styles.metaTag} ${styles.metaTagHigher}`}>
                              Sem {book.semesters[0]}
                            </span>
                          )}
                        </>
                      )}

                      {book.medium && (
                        <span className={`${styles.metaTag} ${styles.metaTagMedium}`}>
                          {book.medium}
                        </span>
                      )}
                    </div>

                    <h3 className={styles.cardTitle} title={book.title}>
                      {book.title}
                    </h3>

                    <p className={styles.cardAuthor} title={book.author}>
                      ✍️ {book.author}
                    </p>

                    {book.subjects && book.subjects.length > 0 && (
                      <div className={styles.cardSubjects}>
                        📚 {book.subjects.join(' • ')}
                      </div>
                    )}

                    {/* READING PROGRESS BAR */}
                    <div className={styles.cardProgressRow}>
                      <div className={styles.cardProgressTextRow}>
                        <span
                          style={{
                            fontWeight: 700,
                            color: isCompleted ? '#059669' : isInProgress ? '#6817B8' : '#64748B',
                          }}
                        >
                          {isCompleted
                            ? '✅ Completed'
                            : isInProgress
                            ? `📖 ${book.progressPercentage || 0}% Read`
                            : '⏳ Not Started'}
                        </span>
                        <span style={{ color: '#94A3B8' }}>
                          p.{book.currentPage || 1}/{book.totalPages}
                        </span>
                      </div>
                      <div className={styles.cardProgressBar}>
                        <div
                          className={styles.cardProgressFill}
                          style={{
                            width: `${book.progressPercentage || 0}%`,
                            background: isCompleted ? '#059669' : '#6817B8',
                          }}
                        />
                      </div>
                    </div>

                    {/* ACTIONS ROW */}
                    <div className={styles.cardActions}>
                      {isHosted ? (
                        <>
                          <button
                            type="button"
                            className={styles.btnReadOnline}
                            onClick={() => openReader(book)}
                            title="Read inside integrated ELARIS reader"
                          >
                            <span>📖 Read Online</span>
                          </button>
                          <a
                            href={resolvePdfUrl(book)}
                            download={`${book.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.btnDownloadPdf}
                            title="Download PDF to device"
                          >
                            <span>📥 Download</span>
                          </a>
                        </>
                      ) : (
                        <a
                          href={book.externalReadingUrl || book.sourceUrl || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.btnOpenOfficial}
                          title="Open original textbook on official government / university portal"
                        >
                          <span>🌐 Open Original Book</span>
                        </a>
                      )}

                      <button
                        type="button"
                        className={styles.btnSecondaryAction}
                        onClick={() => setDetailsBook(book)}
                        title="View details & curriculum information"
                      >
                        <span>ℹ️</span>
                      </button>

                      {book.sourceUrl && (
                        <a
                          href={book.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.btnSecondaryAction}
                          title="Open official government/university source portal"
                        >
                          <span>↗</span>
                        </a>
                      )}

                      {activeDivision === 'bookshelf' && (
                        <button
                          type="button"
                          className={styles.btnSecondaryAction}
                          onClick={(e) => handleRemoveFromBookshelf(e, book)}
                          title="Remove from your bookshelf"
                          style={{ color: '#EF4444' }}
                        >
                          <span>🗑️</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. BOOK DETAILS MODAL */}
      {detailsBook && (
        <div className={styles.modalOverlay} onClick={() => setDetailsBook(null)}>
          <div className={styles.detailsModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.detailsHeader}>
              <div>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#6817B8',
                    textTransform: 'uppercase',
                  }}
                >
                  {detailsBook.educationLevel === 'school'
                    ? `${detailsBook.board} • ${detailsBook.schoolClass}`
                    : `${detailsBook.degree || 'Higher Education'} • ${detailsBook.departments?.join(', ')}`}
                </span>
                <h2 className={styles.detailsModalTitle}>{detailsBook.title}</h2>
              </div>
              <button
                type="button"
                className={styles.detailsModalCloseBtn}
                onClick={() => setDetailsBook(null)}
              >
                &times;
              </button>
            </div>

            <div className={styles.detailsBody}>
              <div className={styles.detailsDescription}>
                <div style={{ fontWeight: 800, marginBottom: '4px', color: '#1E293B' }}>
                  Overview & Curriculum Scope:
                </div>
                {detailsBook.description ||
                  'Official curriculum publication designed to support academic instruction and comprehensive subject mastery.'}
              </div>

              <div className={styles.detailsGrid}>
                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Author / Editorial Board</span>
                  <span className={styles.detailsItemValue}>{detailsBook.author}</span>
                </div>

                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Publisher / Institution</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.publicationName || detailsBook.sourceName || 'Official Academic Board'}
                  </span>
                </div>

                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Edition / Publication Year</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.publicationYear ? `${detailsBook.publicationYear} Edition` : 'Latest Curriculum Edition'}
                  </span>
                </div>

                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Medium / Language</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.medium || detailsBook.language || 'English'}
                  </span>
                </div>

                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Total Pages & Size</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.totalPages} Pages &bull; {detailsBook.fileSize || '15 MB'}
                  </span>
                </div>

                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Licensing / Access Rights</span>
                  <span className={styles.detailsItemValue} style={{ color: '#059669' }}>
                    {detailsBook.licenseInfo || 'Authorized Educational Access / OER'}
                  </span>
                </div>

                <div className={styles.detailsItem}>
                  <span className={styles.detailsItemLabel}>Availability & Format</span>
                  <span
                    className={styles.detailsItemValue}
                    style={{
                      fontWeight: 700,
                      color:
                        detailsBook.availabilityType === 'HOSTED_PDF' ||
                        (!detailsBook.isExternalResource && detailsBook.availabilityType !== 'EXTERNAL_READING')
                          ? '#059669'
                          : '#2563EB',
                    }}
                  >
                    {detailsBook.availabilityType === 'HOSTED_PDF' ||
                    (!detailsBook.isExternalResource && detailsBook.availabilityType !== 'EXTERNAL_READING')
                      ? '📦 Type A – Imported and Hosted in ELARIS Storage'
                      : '🌐 Type B – Official Portal Reading Resource'}
                  </span>
                </div>
              </div>

              {detailsBook.chapters && detailsBook.chapters.length > 0 && (
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#1E293B', marginBottom: '8px' }}>
                    📖 Chapters & Table of Contents:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {detailsBook.chapters.map((ch, idx) => (
                      <div
                        key={ch.id || idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '6px 10px',
                          background: '#F8FAFC',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#334155' }}>
                          {idx + 1}. {ch.title}
                        </span>
                        <span style={{ color: '#64748B' }}>
                          Page {ch.startPage} {ch.endPage ? `– ${ch.endPage}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={styles.detailsFooter}>
              {detailsBook.sourceUrl && (
                <a
                  href={detailsBook.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSecondaryAction}
                  style={{ textDecoration: 'none' }}
                >
                  <span>↗ Official Source Portal</span>
                </a>
              )}

              {detailsBook.availabilityType === 'HOSTED_PDF' ||
              (!detailsBook.isExternalResource && detailsBook.availabilityType !== 'EXTERNAL_READING') ? (
                <>
                  <a
                    href={resolvePdfUrl(detailsBook)}
                    download={`${detailsBook.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondaryAction}
                    style={{ textDecoration: 'none' }}
                  >
                    <span>⬇️ Download PDF</span>
                  </a>
                  <button
                    type="button"
                    className={styles.btnReadOnline}
                    onClick={() => {
                      const b = detailsBook;
                      setDetailsBook(null);
                      openReader(b);
                    }}
                  >
                    <span>📖 Read Online</span>
                  </button>
                </>
              ) : (
                <a
                  href={detailsBook.externalReadingUrl || detailsBook.sourceUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnOpenOfficial}
                >
                  <span>🌐 Open Original Book</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. IN-BROWSER READER MODAL */}
      {readerOpen && activeBook && (
        <div className={styles.readerOverlay} onClick={closeReader}>
          <div className={styles.readerModal} onClick={(e) => e.stopPropagation()}>
            {/* READER HEADER */}
            <div className={styles.readerHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <button
                  type="button"
                  className={styles.readerToolbarBtn}
                  onClick={() => setShowChaptersSidebar(!showChaptersSidebar)}
                  title="Toggle Table of Contents"
                >
                  ☰ {showChaptersSidebar ? 'Hide Outline' : 'Chapters'}
                </button>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#FFFFFF' }}>
                    {activeBook.title}
                  </h3>
                  <span style={{ fontSize: '0.74rem', color: '#DDD6FE' }}>
                    {currentChapter || `Page ${currentPage} of ${activeBook.totalPages}`}
                  </span>
                </div>
              </div>

              {/* TOOLBAR CONTROLS */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className={styles.readerToolbarBtn}
                  onClick={() => setReaderViewMode(readerViewMode === 'pdf' ? 'text' : 'pdf')}
                >
                  {readerViewMode === 'pdf' ? '📄 Text Mode' : '📑 PDF View'}
                </button>

                <button
                  type="button"
                  className={`${styles.readerToolbarBtn} ${isCurrentPageBookmarked ? styles.readerToolbarBtnActive : ''}`}
                  onClick={handleToggleBookmark}
                >
                  {isCurrentPageBookmarked ? '★ Bookmarked' : '🔖 Bookmark Page'}
                </button>

                <button
                  type="button"
                  className={styles.readerToolbarBtn}
                  onClick={() => {
                    setShowNotesDrawer(!showNotesDrawer);
                    if (showAiTutor) setShowAiTutor(false);
                  }}
                >
                  📝 Notes ({currentNotes.length})
                </button>

                <button
                  type="button"
                  className={styles.readerToolbarBtn}
                  onClick={() => {
                    setShowAiTutor(!showAiTutor);
                    if (showNotesDrawer) setShowNotesDrawer(false);
                  }}
                  style={{
                    background: showAiTutor
                      ? 'linear-gradient(135deg, #7C18D4, #2563EB)'
                      : undefined,
                    border: '1.5px solid #DDD6FE',
                  }}
                >
                  ✨ Gemini AI Tutor
                </button>

                <button type="button" className={styles.readerCloseBtn} onClick={closeReader}>
                  &times; Close
                </button>
              </div>
            </div>

            {/* SPLIT LAYOUT: CHAPTERS + VIEWER + DRAWERS */}
            <div className={styles.readerLayoutSplit}>
              {/* CHAPTERS SIDEBAR */}
              {showChaptersSidebar && (
                <aside className={styles.readerSidebar}>
                  <div className={styles.sidebarHeader}>
                    <span>Table of Contents</span>
                    <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      {activeBook.chapters?.length || 0} Chapters
                    </span>
                  </div>

                  <div className={styles.chapterList}>
                    {activeBook.chapters && activeBook.chapters.length > 0 ? (
                      activeBook.chapters.map((ch) => {
                        const isActive =
                          currentPage >= ch.startPage &&
                          currentPage <= (ch.endPage || ch.startPage + 30);

                        return (
                          <div
                            key={ch.id}
                            className={`${styles.chapterItem} ${isActive ? styles.chapterItemActive : ''}`}
                            onClick={() => handleChapterSelect(ch)}
                          >
                            <div className={styles.chapterItemTitle}>{ch.title}</div>
                            <div className={styles.chapterItemPage}>
                              Pages {ch.startPage} – {ch.endPage || ch.startPage + 25}
                            </div>
                            {ch.summary && (
                              <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '3px' }}>
                                {ch.summary}
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p
                        style={{
                          padding: '16px',
                          color: '#64748B',
                          fontStyle: 'italic',
                          fontSize: '0.76rem',
                        }}
                      >
                        Single curriculum module (Page 1 to {activeBook.totalPages})
                      </p>
                    )}
                  </div>
                </aside>
              )}

              {/* MAIN CONTENT AREA */}
              <div className={styles.readerMainContent}>
                {readerViewMode === 'pdf' ? (
                  <PdfPageViewer
                    pdfUrl={resolvePdfUrl(activeBook)}
                    pageNumber={currentPage}
                    onPageChange={handlePageChange}
                    onTotalPagesLoaded={(total) => {
                      if (activeBook && total !== activeBook.totalPages) {
                        setActiveBook({ ...activeBook, totalPages: total });
                      }
                    }}
                  />
                ) : (
                  <div
                    style={{
                      flex: 1,
                      padding: '40px',
                      background: '#FFFFFF',
                      overflowY: 'auto',
                      color: '#1E293B',
                      lineHeight: 1.7,
                      fontSize: '1.05rem',
                    }}
                  >
                    <h2>{currentChapter}</h2>
                    <p style={{ color: '#64748B', fontSize: '0.85rem' }}>
                      Showing text transcript for Page {currentPage} of {activeBook.totalPages}
                    </p>
                    <hr style={{ margin: '20px 0', borderColor: '#E2E8F0' }} />
                    <p>
                      {activeBook.description ||
                        'This curriculum book contains comprehensive educational content and exercises approved by educational authorities.'}
                    </p>
                    <div
                      style={{
                        padding: '18px',
                        background: '#FAF5FF',
                        borderRadius: '10px',
                        border: '1.5px solid #E9D5FF',
                        marginTop: '20px',
                      }}
                    >
                      <h4 style={{ margin: '0 0 6px 0', color: '#6817B8' }}>
                        Curriculum Reference & Exercises
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#334155' }}>
                        Refer to official board guidelines and syllabus topics covering{' '}
                        {activeBook.subjects?.join(', ') || 'prescribed subjects'}.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* NOTES DRAWER */}
              {showNotesDrawer && (
                <div className={styles.notesDrawer}>
                  <div
                    style={{
                      padding: '14px 18px',
                      borderBottom: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#1E293B' }}>
                      📝 Reading Notes (Page {currentPage})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotesDrawer(false)}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.1rem' }}
                    >
                      &times;
                    </button>
                  </div>

                  <form onSubmit={handleAddNote} style={{ padding: '14px 18px' }}>
                    <textarea
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Add an academic note or key concept for this page..."
                      rows={3}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.82rem',
                        resize: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                    <button
                      type="submit"
                      style={{
                        marginTop: '8px',
                        width: '100%',
                        background: '#6817B8',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '8px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      Save Note
                    </button>
                  </form>

                  <div style={{ flex: 1, overflowY: 'auto', padding: '0 18px 18px' }}>
                    {currentNotes.length === 0 ? (
                      <p style={{ color: '#94A3B8', fontSize: '0.78rem', fontStyle: 'italic' }}>
                        No notes saved for this e-book yet.
                      </p>
                    ) : (
                      currentNotes.map((note) => (
                        <div
                          key={note._id}
                          style={{
                            padding: '10px',
                            background: '#F8FAFC',
                            borderRadius: '8px',
                            border: '1px solid #E2E8F0',
                            marginBottom: '10px',
                            fontSize: '0.8rem',
                          }}
                        >
                          <div style={{ fontSize: '0.68rem', color: '#6817B8', fontWeight: 700, marginBottom: '4px' }}>
                            Page {note.pageNumber} {note.chapterTitle ? `• ${note.chapterTitle}` : ''}
                          </div>
                          <div>{note.content}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* GEMINI AI TUTOR DRAWER */}
              {showAiTutor && (
                <div className={styles.aiTutorDrawer}>
                  <div
                    style={{
                      padding: '14px 18px',
                      borderBottom: '1px solid #E9D5FF',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: '#F3E8FF',
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#581C87' }}>
                      ✨ Gemini AI Study Tutor
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAiTutor(false)}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.1rem' }}
                    >
                      &times;
                    </button>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ background: '#EDE9FE', padding: '12px', borderRadius: '10px', fontSize: '0.8rem', color: '#4C1D95' }}>
                      Hello! I'm your AI academic tutor for <strong>{activeBook.title}</strong>. Ask me to explain concepts, summarize Chapter "{currentChapter}", or solve sample doubts.
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleAskGemini(undefined, true)}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #C084FC',
                          color: '#6817B8',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        📌 Summarize Current Chapter
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAskGemini(`Explain key concepts of ${activeBook.title} on Page ${currentPage}`)}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #C084FC',
                          color: '#6817B8',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        💡 Explain Page {currentPage}
                      </button>
                    </div>

                    {aiConversation.map((msg, idx) => (
                      <div
                        key={idx}
                        style={{
                          alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                          background: msg.role === 'user' ? '#6817B8' : '#FFFFFF',
                          color: msg.role === 'user' ? '#FFFFFF' : '#1E293B',
                          padding: '10px 14px',
                          borderRadius: '12px',
                          fontSize: '0.8rem',
                          maxWidth: '85%',
                          border: msg.role === 'user' ? 'none' : '1px solid #E2E8F0',
                          lineHeight: 1.45,
                        }}
                      >
                        {msg.text}
                      </div>
                    ))}

                    {aiLoading && (
                      <div style={{ fontSize: '0.78rem', color: '#6817B8', fontStyle: 'italic' }}>
                        ✨ Gemini is thinking...
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '12px 16px', borderTop: '1px solid #E9D5FF', background: '#FFFFFF' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={aiQuestion}
                        onChange={(e) => setAiQuestion(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAskGemini();
                        }}
                        placeholder="Ask a question about this page..."
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1.5px solid #CBD5E1',
                          fontSize: '0.8rem',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAskGemini()}
                        style={{
                          background: '#6817B8',
                          color: '#FFFFFF',
                          border: 'none',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* BOTTOM NAV BAR */}
            <div className={styles.readerBottomBar}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className={styles.pageNavBtn}
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                >
                  ◀ Previous
                </button>
                <span style={{ fontSize: '0.82rem' }}>
                  Page <strong>{currentPage}</strong> of <strong>{activeBook.totalPages}</strong>
                </span>
                <button
                  type="button"
                  className={styles.pageNavBtn}
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= activeBook.totalPages}
                >
                  Next ▶
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>Jump to page:</span>
                <input
                  type="number"
                  min={1}
                  max={activeBook.totalPages}
                  value={currentPage}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) handlePageChange(val);
                  }}
                  style={{
                    width: '60px',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #475569',
                    background: '#1E293B',
                    color: '#FFFFFF',
                    fontSize: '0.8rem',
                    textAlign: 'center',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default EBooksPage;
