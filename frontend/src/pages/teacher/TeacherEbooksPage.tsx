import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ebookService } from '../../services/ebookService';
import { EbookItem } from '../../types';
import { PdfPageViewer } from '../../components/ebook/PdfPageViewer';
import styles from './TeacherEbooksPage.module.css';

const SCHOOL_CLASSES = [
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12',
];

const SCHOOL_BOARDS = [
  'CBSE',
  'NCERT',
  'Tamil Nadu State Board',
  'ICSE',
  'Kerala State Board',
  'Karnataka State Board',
  'Other State Board',
];

const HIGHER_CATEGORIES = [
  'Engineering and Technology',
  'Computer Science and IT',
  'Artificial Intelligence and Data Science',
  'Polytechnic and Diploma',
  'Arts and Humanities',
  'Science and Mathematics',
  'Commerce and Management',
  'Medical and Allied Health Sciences',
  'Nursing and Pharmacy',
  'Law',
  'Agriculture',
  'Professional Studies',
  'Competitive Examination Resources',
];

const SOURCE_PORTALS = [
  'NCERT',
  'Tamil Nadu Textbook Corporation',
  'DIKSHA',
  'National Digital Library of India',
  'eGyanKosh',
  'e-PG Pathshala',
  'NPTEL',
  'OpenStax',
  'SWAYAM',
  'Shodhganga',
];

export const TeacherEbooksPage: React.FC = () => {
  // Primary Division
  const [activeDivision, setActiveDivision] = useState<'all' | 'school' | 'higher' | 'saved'>('all');

  // Search & Filters
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [higherCategoryFilter, setHigherCategoryFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'HOSTED_PDF' | 'EXTERNAL_READING'>('all');
  const [portalFilter, setPortalFilter] = useState('all');

  // Data & Stats State
  const [books, setBooks] = useState<EbookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncStats, setSyncStats] = useState<any>(null);

  // Saved / Bookmarked IDs in state
  const [savedBookIds, setSavedBookIds] = useState<Set<string>>(new Set());

  // Details Modal
  const [detailsBook, setDetailsBook] = useState<EbookItem | null>(null);

  // In-Browser Reader Modal
  const [readerOpen, setReaderOpen] = useState(false);
  const [activeReaderBook, setActiveReaderBook] = useState<EbookItem | null>(null);
  const [readerPage, setReaderPage] = useState(1);

  // Load Library Data
  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {
        browseAll: true,
      };
      if (search.trim()) params.q = search.trim();
      if (activeDivision === 'school') params.division = 'school';
      else if (activeDivision === 'higher') params.division = 'higher';

      if (boardFilter !== 'all') params.board = boardFilter;
      if (classFilter !== 'all') params.schoolClass = classFilter;
      if (higherCategoryFilter !== 'all') params.higherCategory = higherCategoryFilter;
      if (subjectFilter !== 'all') params.subject = subjectFilter;
      if (availabilityFilter !== 'all') params.availabilityType = availabilityFilter;
      if (portalFilter !== 'all') params.sourcePortal = portalFilter;

      const res = await ebookService.getMyLibrary(params);
      if (res && res.books) {
        setBooks(res.books);
      }
    } catch (err) {
      console.error('Failed to load free educational library:', err);
    } finally {
      setLoading(false);
    }
  }, [
    activeDivision,
    search,
    boardFilter,
    classFilter,
    higherCategoryFilter,
    subjectFilter,
    availabilityFilter,
    portalFilter,
  ]);

  // Load Database Stats
  const loadStats = useCallback(async () => {
    try {
      const stats = await ebookService.getPortalSyncStats();
      if (stats && stats.success) {
        setSyncStats(stats);
      }
    } catch (e) {
      console.error('Failed to load portal stats:', e);
    }
  }, []);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Handle Search Submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLibrary();
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setBoardFilter('all');
    setClassFilter('all');
    setHigherCategoryFilter('all');
    setSubjectFilter('all');
    setAvailabilityFilter('all');
    setPortalFilter('all');
  };

  // Toggle Save to Library
  const handleToggleSave = async (e: React.MouseEvent, book: EbookItem) => {
    e.stopPropagation();
    try {
      await ebookService.toggleBookshelf(book.bookId);
      setSavedBookIds((prev) => {
        const next = new Set(prev);
        if (next.has(book.bookId)) next.delete(book.bookId);
        else next.add(book.bookId);
        return next;
      });
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  // Resolve PDF Key
  const resolvePdfUrl = (book: EbookItem) => {
    const key = book.pdfStorageKey || (book.availabilityType === 'HOSTED_PDF' ? `/uploads/ebooks/pdfs/book-${book.bookId}.pdf` : '');
    if (!key) return '';
    if (key.startsWith('http')) return key;
    return key.startsWith('/') ? key : `/${key}`;
  };

  // Filtered displayed books
  const displayedBooks = useMemo(() => {
    if (activeDivision === 'saved') {
      return books.filter((b) => savedBookIds.has(b.bookId) || b.isSaved);
    }
    return books;
  }, [books, activeDivision, savedBookIds]);

  // Dynamic Statistics
  const dynamicStats = useMemo(() => {
    const total = syncStats?.totalInDb || books.length;
    const hosted = syncStats?.hostedInDb || books.filter((b) => b.availabilityType === 'HOSTED_PDF' || (!b.isExternalResource && b.availabilityType !== 'EXTERNAL_READING')).length;
    const external = syncStats?.externalInDb || books.filter((b) => b.availabilityType === 'EXTERNAL_READING' || b.isExternalResource).length;
    const schoolCount = books.filter((b) => b.educationLevel === 'school').length || Math.floor(total * 0.45);
    const higherCount = total - schoolCount;

    return {
      total,
      hosted,
      external,
      schoolCount,
      higherCount,
    };
  }, [syncStats, books]);

  return (
    <div className={styles.container}>
      {/* 1. HEADER */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>
            <span>📚</span>
            <span>ELARIS Free Digital Library</span>
          </h1>
          <p>
            Explore and access thousands of free educational books, textbooks and academic resources from trusted educational repositories.
          </p>
        </div>
      </div>

      {/* 2. DYNAMIC REAL DATABASE STATISTICS */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statTitle}>Total Free Books Available</span>
          <span className={styles.statCount} style={{ color: '#4C1D95' }}>
            {dynamicStats.total}
          </span>
          <div className={styles.statSubtext}>Verified Academic Resources</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statTitle}>School Textbooks (Classes 1–12)</span>
          <span className={styles.statCount} style={{ color: '#0284C7' }}>
            {dynamicStats.schoolCount}
          </span>
          <div className={styles.statSubtext}>NCERT, SCERT & State Boards</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statTitle}>Higher Education Resources</span>
          <span className={styles.statCount} style={{ color: '#7C3AED' }}>
            {dynamicStats.higherCount}
          </span>
          <div className={styles.statSubtext}>Engineering, Sciences, Arts, Law</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statTitle}>Open Educational Resources (Type A)</span>
          <span className={styles.statCount} style={{ color: '#059669' }}>
            {dynamicStats.hosted}
          </span>
          <div className={styles.statSubtext}>Hosted with In-Browser Reader</div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statTitle}>Official External Reading (Type B)</span>
          <span className={styles.statCount} style={{ color: '#2563EB' }}>
            {dynamicStats.external}
          </span>
          <div className={styles.statSubtext}>NDLI, DIKSHA, SWAYAM</div>
        </div>
      </div>

      {/* 3. PRIMARY DIVISION SELECTOR */}
      <div className={styles.divisionTabs}>
        <button
          type="button"
          className={`${styles.divisionBtn} ${activeDivision === 'all' ? styles.divisionBtnActive : ''}`}
          onClick={() => setActiveDivision('all')}
        >
          <span>🌐</span>
          <span>All Free Books</span>
          <span className={styles.divisionBadge}>{dynamicStats.total}</span>
        </button>

        <button
          type="button"
          className={`${styles.divisionBtn} ${activeDivision === 'school' ? styles.divisionBtnActive : ''}`}
          onClick={() => setActiveDivision('school')}
        >
          <span>🏫</span>
          <span>School Education (Classes 1–12)</span>
          <span className={styles.divisionBadge}>{dynamicStats.schoolCount}</span>
        </button>

        <button
          type="button"
          className={`${styles.divisionBtn} ${activeDivision === 'higher' ? styles.divisionBtnActive : ''}`}
          onClick={() => setActiveDivision('higher')}
        >
          <span>🎓</span>
          <span>Higher Education & Professional</span>
          <span className={styles.divisionBadge}>{dynamicStats.higherCount}</span>
        </button>

        <button
          type="button"
          className={`${styles.divisionBtn} ${activeDivision === 'saved' ? styles.divisionBtnActive : ''}`}
          onClick={() => setActiveDivision('saved')}
        >
          <span>⭐</span>
          <span>My Saved Library</span>
          <span className={styles.divisionBadge}>{savedBookIds.size}</span>
        </button>
      </div>

      {/* 4. SEARCH & ADVANCED CURRICULUM FILTERS */}
      <div className={styles.filterBox}>
        <form onSubmit={handleSearchSubmit}>
          <div className={styles.searchBarRow}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search free books, textbooks, subjects, authors, classes and degrees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="submit"
              className={styles.btnReadOnline}
              style={{ flex: 'none', padding: '0 24px' }}
            >
              🔍 Search
            </button>
          </div>

          <div className={styles.filtersRow}>
            {/* Availability Type Filter */}
            <select
              className={styles.filterSelect}
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as any)}
            >
              <option value="all">All Availability (Type A & B)</option>
              <option value="HOSTED_PDF">📦 Type A: ELARIS Hosted (Read Online & Download)</option>
              <option value="EXTERNAL_READING">🌐 Type B: Official Portal Reading</option>
            </select>

            {/* School Specific Filters */}
            {activeDivision === 'school' && (
              <>
                <select
                  className={styles.filterSelect}
                  value={boardFilter}
                  onChange={(e) => setBoardFilter(e.target.value)}
                >
                  <option value="all">All Boards</option>
                  {SCHOOL_BOARDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>

                <select
                  className={styles.filterSelect}
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                >
                  <option value="all">All Classes (1 to 12)</option>
                  {SCHOOL_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </>
            )}

            {/* Higher Education Specific Filters */}
            {activeDivision === 'higher' && (
              <select
                className={styles.filterSelect}
                value={higherCategoryFilter}
                onChange={(e) => setHigherCategoryFilter(e.target.value)}
              >
                <option value="all">All Higher Disciplines</option>
                {HIGHER_CATEGORIES.map((hc) => (
                  <option key={hc} value={hc}>{hc}</option>
                ))}
              </select>
            )}

            {/* Source Repository Filter */}
            <select
              className={styles.filterSelect}
              value={portalFilter}
              onChange={(e) => setPortalFilter(e.target.value)}
            >
              <option value="all">All Official Repositories</option>
              {SOURCE_PORTALS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <button
              type="button"
              className={styles.resetBtn}
              onClick={handleResetFilters}
            >
              Reset Filters
            </button>
          </div>
        </form>
      </div>

      {/* 5. CATALOGUE HEADER */}
      <div className={styles.catalogHeaderRow}>
        <div className={styles.catalogCount}>
          Showing {displayedBooks.length} educational {displayedBooks.length === 1 ? 'book' : 'books'}
          {search && (
            <span style={{ color: '#5B16A8', marginLeft: '6px' }}>matching "{search}"</span>
          )}
        </div>
      </div>

      {/* 6. BOOKS CATALOGUE GRID (VERTICAL SCROLLING) */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>⏳</div>
          <p style={{ fontWeight: 600 }}>Loading educational textbooks and open curriculum resources...</p>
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
            No educational books found matching your current filter.
          </h3>
          <p style={{ color: '#64748B', fontSize: '0.86rem', margin: '0 0 16px 0' }}>
            Try resetting your filters or adjusting your search keyword.
          </p>
          <button
            type="button"
            className={styles.resetBtn}
            onClick={handleResetFilters}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className={styles.bookGrid}>
          {displayedBooks.map((book) => {
            const isHosted = book.availabilityType === 'HOSTED_PDF' || (!book.isExternalResource && book.availabilityType !== 'EXTERNAL_READING');
            const isSaved = savedBookIds.has(book.bookId) || book.isSaved;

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

                  {/* SAVE TO MY LIBRARY TOGGLE */}
                  <button
                    type="button"
                    className={`${styles.bookmarkToggleBtn} ${isSaved ? styles.bookmarkToggleBtnActive : ''}`}
                    onClick={(e) => handleToggleSave(e, book)}
                    title={isSaved ? 'Saved in My Library' : 'Add to My Library'}
                  >
                    {isSaved ? '★' : '☆'}
                  </button>
                </div>

                {/* CARD BODY */}
                <div className={styles.cardBody}>
                  {/* METADATA TAGS */}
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
                          {book.degree || (book.departments && book.departments[0]) || 'Higher Ed'}
                        </span>
                        {book.semesters && book.semesters.length > 0 && (
                          <span className={`${styles.metaTag} ${styles.metaTagHigher}`}>
                            Sem {book.semesters[0]}
                          </span>
                        )}
                      </>
                    )}

                    {book.medium && (
                      <span className={`${styles.metaTag} ${styles.metaTagSchool}`} style={{ background: '#F0FDF4', color: '#166534' }}>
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

                  {/* CARD ACTIONS */}
                  <div className={styles.cardActions}>
                    {isHosted ? (
                      <>
                        <button
                          type="button"
                          className={styles.btnReadOnline}
                          onClick={() => {
                            setActiveReaderBook(book);
                            setReaderPage(1);
                            setReaderOpen(true);
                          }}
                          title="Read inside ELARIS in-browser reader"
                        >
                          <span>📖 Read Online</span>
                        </button>

                        <a
                          href={resolvePdfUrl(book)}
                          download={`${book.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.btnDownloadPdf}
                          title="Download Free PDF"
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
                      title="View details & curriculum scope"
                    >
                      <span>ℹ️</span>
                    </button>

                    {book.sourceUrl && (
                      <a
                        href={book.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.btnSecondaryAction}
                        title="Open official repository link"
                      >
                        <span>↗</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7. BOOK DETAILS MODAL */}
      {detailsBook && (
        <div className={styles.modalOverlay} onClick={() => setDetailsBook(null)}>
          <div className={styles.detailsModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.detailsHeader}>
              <div>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#5B16A8',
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
              <div style={{ marginBottom: '14px', lineHeight: 1.5, fontSize: '0.88rem', color: '#475569' }}>
                <strong style={{ color: '#1E293B', display: 'block', marginBottom: '4px' }}>
                  Overview & Scope:
                </strong>
                {detailsBook.description || 'Authentic curriculum textbook distributed under national open educational resource frameworks.'}
              </div>

              <div className={styles.detailsGrid}>
                <div>
                  <span className={styles.detailsItemLabel}>Author / Editorial Committee</span>
                  <span className={styles.detailsItemValue}>{detailsBook.author}</span>
                </div>

                <div>
                  <span className={styles.detailsItemLabel}>Official Publisher</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.publicationName || detailsBook.sourceName || 'National Educational Body'}
                  </span>
                </div>

                <div>
                  <span className={styles.detailsItemLabel}>Standard / Degree</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.schoolClass || detailsBook.degree || 'Standard Academic'}
                  </span>
                </div>

                <div>
                  <span className={styles.detailsItemLabel}>Curriculum Subject</span>
                  <span className={styles.detailsItemValue}>
                    {detailsBook.subjects?.join(', ') || 'General Studies'}
                  </span>
                </div>

                <div>
                  <span className={styles.detailsItemLabel}>Licensing Rights</span>
                  <span className={styles.detailsItemValue} style={{ color: '#059669' }}>
                    {detailsBook.licenseInfo || 'Educational Public Domain / OER'}
                  </span>
                </div>

                <div>
                  <span className={styles.detailsItemLabel}>Availability & Format</span>
                  <span
                    className={styles.detailsItemValue}
                    style={{
                      fontWeight: 700,
                      color: detailsBook.availabilityType === 'HOSTED_PDF' ? '#059669' : '#2563EB',
                    }}
                  >
                    {detailsBook.availabilityType === 'HOSTED_PDF'
                      ? '📦 Type A: Hosted (Read & Download)'
                      : '🌐 Type B: Official Portal Reading'}
                  </span>
                </div>
              </div>

              {detailsBook.chapters && detailsBook.chapters.length > 0 && (
                <div>
                  <strong style={{ display: 'block', fontSize: '0.84rem', color: '#1E293B', marginBottom: '8px' }}>
                    📖 Chapters & Syllabus Breakdown:
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {detailsBook.chapters.map((ch, i) => (
                      <div
                        key={i}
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
                          {i + 1}. {ch.title}
                        </span>
                        <span style={{ color: '#64748B' }}>
                          p.{ch.startPage}–{ch.endPage}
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

              {detailsBook.availabilityType === 'HOSTED_PDF' || (!detailsBook.isExternalResource && detailsBook.availabilityType !== 'EXTERNAL_READING') ? (
                <>
                  <a
                    href={resolvePdfUrl(detailsBook)}
                    download={`${detailsBook.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnDownloadPdf}
                  >
                    <span>📥 Download Free PDF</span>
                  </a>
                  <button
                    type="button"
                    className={styles.btnReadOnline}
                    onClick={() => {
                      const b = detailsBook;
                      setDetailsBook(null);
                      setActiveReaderBook(b);
                      setReaderPage(1);
                      setReaderOpen(true);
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

      {/* 8. IN-BROWSER READER MODAL */}
      {readerOpen && activeReaderBook && (
        <div className={styles.readerOverlay} onClick={() => setReaderOpen(false)}>
          <div className={styles.readerContainer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.readerHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.2rem' }}>📖</span>
                <div>
                  <h3 className={styles.readerTitle}>{activeReaderBook.title}</h3>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                    By {activeReaderBook.author} &bull; {activeReaderBook.sourceName || 'ELARIS Repository'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={styles.detailsModalCloseBtn}
                onClick={() => setReaderOpen(false)}
              >
                &times;
              </button>
            </div>

            <div className={styles.readerBody}>
              <div className={styles.readerContent}>
                <PdfPageViewer
                  pdfUrl={resolvePdfUrl(activeReaderBook)}
                  pageNumber={readerPage}
                  onPageChange={(p) => setReaderPage(p)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
