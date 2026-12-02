import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import { resolveBackendUrl } from '../../services/api';
import styles from './SkillPortal.module.css';

export const SkillResourcesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'elibrary' | 'resources' | 'tools'>(
    (searchParams.get('tab') as any) || 'elibrary'
  );

  // E-Library State
  const [libraryView, setLibraryView] = useState<'all' | 'saved' | 'recent'>('all');
  const [category, setCategory] = useState('ALL');
  const [language, setLanguage] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState<any[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; count: number }>>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [recentlyRead, setRecentlyRead] = useState<any[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [totalBooks, setTotalBooks] = useState(0);
  const [totalMatching, setTotalMatching] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedBook, setSelectedBook] = useState<any | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Learning Resources State
  const [materials, setMaterials] = useState<any[]>([]);
  const [officialGuides, setOfficialGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Working Interactive Learning Tools State
  const [codeInput, setCodeInput] = useState(
    `function sumEven(nums) {\n  return nums.filter((n) => n % 2 === 0).reduce((a, b) => a + b, 0);\n}\nreturn sumEven([2, 5, 8, 11, 14]);`
  );
  const [codeOutput, setCodeOutput] = useState<string>('Click "Run Snippet" to execute.');
  const [jsonInput, setJsonInput] = useState('{"skill":"Web Development","level":"Intermediate","modules":4}');
  const [jsonResult, setJsonResult] = useState<string>('');
  const [cidrInput, setCidrInput] = useState('192.168.1.0/24');
  const [subnetResult, setSubnetResult] = useState<string>('');

  const loadELibrary = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getELibrary({
        category,
        language,
        search: search || undefined,
        view: libraryView,
        page,
        limit: 18,
      });
      setBooks(res.books || []);
      setCategories(res.categories || []);
      setLanguages(res.languages || []);
      setRecentlyRead(res.recentlyRead || []);
      setSavedCount((res.savedBookIds || []).length);
      setTotalBooks(res.totalCatalogBooks || 0);
      setTotalMatching(res.totalMatching || 0);
      setTotalPages(res.totalPages || 1);
    } finally {
      setLoading(false);
    }
  };

  const loadResourcesAndTools = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getResources();
      setMaterials(res.materials || []);
      setOfficialGuides(res.officialSkillGuides || []);
      if (!totalBooks && res.totalBooksCount) setTotalBooks(res.totalBooksCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'elibrary') {
      loadELibrary();
    } else if (activeTab === 'resources') {
      loadResourcesAndTools();
    } else {
      setLoading(false);
    }
  }, [activeTab, category, language, search, libraryView, page]);

  const handleToggleSave = async (bookId: string) => {
    const res = await skillDevelopmentService.toggleELibraryBookmark(bookId);
    setFeedback(res.saved ? 'Book saved to My Books.' : 'Book removed from My Books.');
    loadELibrary();
  };

  const handleReadOnline = async (book: any) => {
    const url = book.externalReadingUrl || book.sourceUrl || book.pdfUrl;
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
    await skillDevelopmentService.recordELibraryRead(book.bookId).catch(() => {});
    loadELibrary();
  };

  const handleSyncCatalog = async () => {
    if (syncing) return;
    setSyncing(true);
    setFeedback('');
    try {
      const res = await skillDevelopmentService.syncELibraryCatalog();
      setFeedback(
        `Verified OER catalog synced: ${res.totalCatalogCount?.toLocaleString()} total books (${res.insertedCount} newly added, ${res.skippedDuplicates} duplicates skipped).`
      );
      loadELibrary();
    } finally {
      setSyncing(false);
    }
  };

  const handleRunJsSnippet = () => {
    try {
      const fn = new Function(codeInput);
      const result = fn();
      setCodeOutput(typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result));
    } catch (err: any) {
      setCodeOutput(`Error: ${err.message}`);
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonResult(JSON.stringify(parsed, null, 2));
    } catch (err: any) {
      setJsonResult(`Invalid JSON: ${err.message}`);
    }
  };

  const handleCalculateSubnet = () => {
    const match = /^(\d{1,3}\.){3}\d{1,3}\/(\d{1,2})$/.exec(cidrInput.trim());
    if (!match) {
      setSubnetResult('Enter valid IPv4 CIDR notation like 192.168.1.0/24');
      return;
    }
    const prefix = Number(match[2]);
    if (prefix < 0 || prefix > 32) {
      setSubnetResult('Prefix length must be between 0 and 32.');
      return;
    }
    const hostBits = 32 - prefix;
    const totalAddresses = Math.pow(2, hostBits);
    const usableHosts = prefix >= 31 ? totalAddresses : Math.max(0, totalAddresses - 2);
    const maskInt = prefix === 0 ? 0 : (0xffffffff << hostBits) >>> 0;
    const mask = [24, 16, 8, 0].map((s) => (maskInt >>> s) & 255).join('.');
    setSubnetResult(`Subnet Mask: ${mask} | Total IPs: ${totalAddresses.toLocaleString()} | Usable Hosts: ${usableHosts.toLocaleString()}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>🧰 Resources &amp; Tools</h2>
        <p className={styles.sectionSub}>
          Access ELARIS E-Library ({totalBooks.toLocaleString()} genuine open-access books), official study guides, and interactive practical tools.
        </p>
        <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
          {[
            { id: 'elibrary', label: `E-Library (${totalBooks.toLocaleString()})` },
            { id: 'resources', label: 'Learning Resources' },
            { id: 'tools', label: 'Learning Tools' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`${styles.filterPill} ${activeTab === t.id ? styles.filterPillActive : ''}`}
              onClick={() => setActiveTab(t.id as any)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}

      {activeTab === 'elibrary' ? (
        <>
          <section className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionTitle}>
                  Open-Access Educational &amp; Skill E-Library ({totalBooks.toLocaleString()} Verified Books)
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  {totalBooks >= 1000
                    ? '1,000+ genuine open-access/repository books verified & deduplicated across 17 skill categories.'
                    : `Catalogue currently holds ${totalBooks.toLocaleString()} verified books (progressively expanding toward 1,000+ target from Open Library/repository sources).`}
                </p>
              </div>
              <button type="button" className={styles.secondaryBtn} disabled={syncing} onClick={handleSyncCatalog}>
                {syncing ? 'Syncing OER...' : '↻ Sync Open-Access Catalogue'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { id: 'all', label: `All Books (${totalBooks})` },
                { id: 'saved', label: `Saved to My Books (${savedCount})` },
                { id: 'recent', label: `Recently Read (${recentlyRead.length})` },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`${styles.filterPill} ${libraryView === v.id ? styles.filterPillActive : ''}`}
                  onClick={() => {
                    setLibraryView(v.id as any);
                    setPage(1);
                  }}
                >
                  {v.label}
                </button>
              ))}
              <input
                type="text"
                className={styles.input}
                style={{ maxWidth: '220px' }}
                placeholder="Search title, author, subject..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <select
                aria-label="Filter E-Library Language"
                className={styles.select}
                style={{ maxWidth: '140px' }}
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">All Languages</option>
                {languages.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`${styles.filterPill} ${category === 'ALL' ? styles.filterPillActive : ''}`}
                onClick={() => {
                  setCategory('ALL');
                  setPage(1);
                }}
              >
                All Categories
              </button>
              {categories.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`${styles.filterPill} ${category === c.name ? styles.filterPillActive : ''}`}
                  onClick={() => {
                    setCategory(c.name);
                    setPage(1);
                  }}
                >
                  {c.name} ({c.count})
                </button>
              ))}
            </div>
          </section>

          {loading ? (
            <div className={styles.card}>Loading verified E-Library catalogue...</div>
          ) : books.length === 0 ? (
            <div className={styles.card}>No books match the selected filter.</div>
          ) : (
            <>
              <div className={styles.grid3}>
                {books.map((b) => {
                  const readUrl = b.externalReadingUrl || b.sourceUrl;
                  return (
                    <article key={b.bookId || b._id} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: '#FAF8FF' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                        <img
                          src={b.coverImage || '/assets/book-cover-dsa-large.png'}
                          alt={b.title}
                          style={{ width: '56px', height: '78px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #DDD6FE', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <span className={styles.badgePurple}>{b.skillCategory || b.category}</span>
                          <h4 style={{ margin: '4px 0 2px', fontSize: '0.86rem', color: '#35106F', lineHeight: 1.3 }}>{b.title}</h4>
                          <div style={{ fontSize: '0.75rem', color: '#475569' }}>{b.author}</div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '2px' }}>
                            {b.language} &bull; {b.sourcePortal || b.publisher}
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.76rem', color: '#475569', lineHeight: 1.35 }}>
                        {String(b.description || '').slice(0, 120)}
                      </p>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: 'auto' }}>
                        {readUrl && (
                          <button type="button" className={styles.primaryBtn} style={{ padding: '6px 10px', fontSize: '0.74rem' }} onClick={() => handleReadOnline(b)}>
                            Read Online ↗
                          </button>
                        )}
                        <button type="button" className={styles.secondaryBtn} style={{ padding: '6px 10px', fontSize: '0.74rem' }} onClick={() => setSelectedBook(b)}>
                          Details
                        </button>
                        <button type="button" className={styles.secondaryBtn} style={{ padding: '6px 10px', fontSize: '0.74rem' }} onClick={() => handleToggleSave(b.bookId)}>
                          {b.isSaved ? '✓ Saved' : '+ Save'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className={styles.card} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button type="button" className={styles.secondaryBtn} disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                    &larr; Previous
                  </button>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#35106F' }}>
                    Page {page} / {totalPages} ({totalMatching.toLocaleString()} matching)
                  </span>
                  <button type="button" className={styles.secondaryBtn} disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                    Next &rarr;
                  </button>
                </div>
              )}
            </>
          )}
        </>
      ) : activeTab === 'resources' ? (
        <section className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h3 className={styles.sectionTitle}>Official Technical References &amp; Study Guides ({officialGuides.length + materials.length})</h3>
          <div className={styles.grid2}>
            {officialGuides.map((g) => (
              <div key={g.id} style={{ border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px', background: '#FAF8FF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                  <span className={styles.badgePurple}>{g.category}</span>
                  <span className={styles.badgeOrange}>{g.resourceType}</span>
                </div>
                <strong style={{ display: 'block', color: '#35106F', marginTop: '6px' }}>{g.title}</strong>
                <p style={{ margin: '4px 0 8px', fontSize: '0.78rem', color: '#475569' }}>{g.description}</p>
                <a href={g.url} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                  Open Official Resource ↗
                </a>
              </div>
            ))}
            {materials.map((m) => (
              <div key={m._id || m.id} style={{ border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px' }}>
                <strong style={{ color: '#35106F' }}>{m.title}</strong>
                <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{m.subject} &bull; {m.materialType}</div>
                {m.fileUrl && (
                  <a href={resolveBackendUrl(m.fileUrl)} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn} style={{ marginTop: '8px' }}>
                    Open Document ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className={styles.grid2}>
          {/* Tool 1: Live JavaScript Practice Sandbox */}
          <div className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <strong style={{ color: '#35106F' }}>Interactive JavaScript Code Playground</strong>
            <textarea className={styles.textarea} rows={5} value={codeInput} onChange={(e) => setCodeInput(e.target.value)} style={{ fontFamily: 'monospace', fontSize: '0.78rem' }} />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className={styles.primaryBtn} onClick={handleRunJsSnippet}>▶ Run Snippet</button>
              <button type="button" className={styles.secondaryBtn} onClick={() => setCodeOutput('')}>Clear Output</button>
            </div>
            <pre style={{ margin: 0, background: '#FAF8FF', border: '1px solid #DDD6FE', borderRadius: '8px', padding: '8px', fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
              Output: {codeOutput}
            </pre>
          </div>

          {/* Tool 2: JSON Validator & Networking CIDR Calculator */}
          <div className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <strong style={{ color: '#35106F' }}>JSON Formatter / Validator &amp; IPv4 Subnet Calculator</strong>
            <textarea className={styles.textarea} rows={3} value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} style={{ fontFamily: 'monospace', fontSize: '0.76rem' }} />
            <button type="button" className={styles.secondaryBtn} onClick={handleFormatJson}>Validate &amp; Format JSON</button>
            {jsonResult && (
              <pre style={{ margin: 0, background: '#FAF8FF', border: '1px solid #DDD6FE', borderRadius: '8px', padding: '8px', fontSize: '0.74rem', whiteSpace: 'pre-wrap' }}>
                {jsonResult}
              </pre>
            )}
            <div style={{ borderTop: '1px solid #EDE9FE', paddingTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input type="text" className={styles.input} style={{ maxWidth: '180px' }} value={cidrInput} onChange={(e) => setCidrInput(e.target.value)} placeholder="192.168.1.0/24" />
              <button type="button" className={styles.primaryBtn} onClick={handleCalculateSubnet}>Calculate Subnet</button>
            </div>
            {subnetResult && <div style={{ fontSize: '0.78rem', color: '#35106F', fontWeight: 700 }}>{subnetResult}</div>}
          </div>

          <div className={styles.card}>
            <strong style={{ color: '#35106F' }}>Skill Assessments &amp; Quizzes</strong>
            <p style={{ fontSize: '0.8rem', color: '#475569' }}>Practise technical, AI/ML, cybersecurity &amp; vocational benchmark assessments.</p>
            <button type="button" className={styles.primaryBtn} onClick={() => navigate('/skill-development/practice')}>
              Open Practice &amp; Assessment
            </button>
          </div>

          <div className={styles.card}>
            <strong style={{ color: '#35106F' }}>Upgrade Skills &amp; Career Planner</strong>
            <p style={{ fontSize: '0.8rem', color: '#475569' }}>Identify skill gaps, save target upgrade tracks, and plan job applications.</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className={styles.primaryBtn} onClick={() => navigate('/skill-development/upgrade-skills')}>
                Open Upgrade Skills
              </button>
              <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/career-guidance')}>
                Open Career Guidance
              </button>
            </div>
          </div>
        </section>
      )}

      {selectedBook && (
        <div className={styles.modalBackdrop} onClick={() => setSelectedBook(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>{selectedBook.title}</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setSelectedBook(null)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: '6px', fontSize: '0.84rem', color: '#334155' }}>
              <div><strong>Author:</strong> {selectedBook.author}</div>
              <div><strong>Category:</strong> {selectedBook.skillCategory || selectedBook.category}</div>
              <div><strong>Language:</strong> {selectedBook.language}</div>
              <div><strong>Publisher / Source:</strong> {selectedBook.publisher} ({selectedBook.sourcePortal})</div>
              <div><strong>Publication Info:</strong> {selectedBook.publicationYear} &bull; {selectedBook.edition}</div>
              <div><strong>Format &amp; Access:</strong> {selectedBook.readingFormat} &bull; {selectedBook.licenseInfo}</div>
              <p style={{ margin: '6px 0' }}>{selectedBook.description}</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {(selectedBook.externalReadingUrl || selectedBook.sourceUrl) && (
                  <button type="button" className={styles.primaryBtn} onClick={() => handleReadOnline(selectedBook)}>
                    Read Online ↗
                  </button>
                )}
                {selectedBook.downloadUrl && (
                  <a href={selectedBook.downloadUrl} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                    Open Permitted Download ↗
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
