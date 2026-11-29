import React, { useState, useEffect, useMemo, useCallback } from 'react';
import styles from './OfflineLearningModal.module.css';
import { studentService } from '../../services/studentService';
import { offlineStorageService, OfflineResourceItem } from '../../services/offlineStorageService';

interface OfflineLearningModalProps {
  isOpen: boolean;
  onClose: () => void;
  bplVerified?: boolean;
}

const CATEGORIES = [
  'All',
  'Study Notes (PDF)',
  'E-Books',
  'Assignments',
  'Audiobooks',
  'Video Lessons',
  'Presentation Slides',
  'Practice Materials',
  'Previous Question Papers',
];

export const OfflineLearningModal: React.FC<OfflineLearningModalProps> = ({
  isOpen,
  onClose,
  bplVerified = true,
}) => {
  // Master lists
  const [serverResources, setServerResources] = useState<OfflineResourceItem[]>([]);
  const [downloadedMap, setDownloadedMap] = useState<Record<string, OfflineResourceItem>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [storageStats, setStorageStats] = useState<{ count: number; totalSizeMB: string }>({ count: 0, totalSizeMB: '0 MB' });

  // Filters & Tabs
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'all' | 'downloaded'>('all');

  // Download simulation progress state
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [downloadingIds, setDownloadingIds] = useState<Record<string, boolean>>({});

  // Sync / Toast notification message
  const [syncNotice, setSyncNotice] = useState<string>('');

  // Reader / Viewer modal state
  const [activeReadingItem, setActiveReadingItem] = useState<OfflineResourceItem | null>(null);
  const [readingProgress, setReadingProgress] = useState<number>(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(1);

  // 1. Load resources and IndexedDB state
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // A. Fetch from backend API
      const apiItems = await studentService.getOfflineResources();

      // B. Fetch from IndexedDB
      const localDownloaded = await offlineStorageService.getAllDownloaded();

      // Deduplicate downloaded items by unique ID
      const localMap: Record<string, OfflineResourceItem> = {};
      localDownloaded.forEach((item) => {
        if (item && item.id) {
          localMap[item.id] = item;
        }
      });
      setDownloadedMap(localMap);

      // Deduplicate server items by unique ID
      const uniqueServerMap = new Map<string, OfflineResourceItem>();
      (apiItems || []).forEach((item: any) => {
        if (item && item.id && !uniqueServerMap.has(item.id)) {
          uniqueServerMap.set(item.id, {
            id: item.id,
            title: item.title,
            subject: item.subject,
            category: item.category || 'Study Notes (PDF)',
            format: item.format || item.resourceType || 'PDF',
            fileSize: item.fileSize || '8 MB',
            faculty: item.faculty || 'ELARIS Academic Faculty',
            durationOrPages: item.durationOrPages || '45 Pages',
            description: item.description || '',
            downloadUrl: item.downloadUrl || '',
            contentPayload: item.contentPayload || '',
            bplEligibleOnly: item.bplEligibleOnly ?? true,
          });
        }
      });

      // Ensure any items in IndexedDB that might not be in API response are also available
      localDownloaded.forEach((item) => {
        if (item && item.id && !uniqueServerMap.has(item.id)) {
          uniqueServerMap.set(item.id, item);
        }
      });

      setServerResources(Array.from(uniqueServerMap.values()));

      // Refresh storage stats
      const stats = await offlineStorageService.getStorageStats();
      setStorageStats(stats);
    } catch (err) {
      console.error('Failed to load offline learning resources:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, loadData]);

  // 2. Real Download handler with progress animation and IndexedDB persistence
  const handleDownload = async (resource: OfflineResourceItem) => {
    if (downloadingIds[resource.id] || downloadedMap[resource.id]) return;

    setDownloadingIds((prev) => ({ ...prev, [resource.id]: true }));
    setDownloadProgress((prev) => ({ ...prev, [resource.id]: 10 }));

    // Animated realistic progress stages (0% -> 40% -> 75% -> 100%)
    setTimeout(() => {
      setDownloadProgress((prev) => ({ ...prev, [resource.id]: 45 }));
    }, 250);

    setTimeout(() => {
      setDownloadProgress((prev) => ({ ...prev, [resource.id]: 80 }));
    }, 550);

    setTimeout(async () => {
      setDownloadProgress((prev) => ({ ...prev, [resource.id]: 100 }));

      // Save to IndexedDB
      const success = await offlineStorageService.saveResource({
        ...resource,
        downloadedAt: new Date().toISOString(),
        readProgressPercent: 0,
        syncStatus: 'synced',
      });

      if (success) {
        setDownloadedMap((prev) => ({
          ...prev,
          [resource.id]: {
            ...resource,
            downloadedAt: new Date().toISOString(),
            readProgressPercent: 0,
            syncStatus: 'synced',
          },
        }));

        const updatedStats = await offlineStorageService.getStorageStats();
        setStorageStats(updatedStats);

        setSyncNotice(`✓ "${resource.title}" successfully downloaded and stored in IndexedDB for offline study.`);
        setTimeout(() => setSyncNotice(''), 4500);
      }

      setDownloadingIds((prev) => {
        const next = { ...prev };
        delete next[resource.id];
        return next;
      });
    }, 850);
  };

  // 3. Delete downloaded item from device
  const handleDeleteDownload = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = window.confirm('Remove this resource from offline device storage? You can re-download anytime.');
    if (!confirmed) return;

    await offlineStorageService.deleteResource(id);
    setDownloadedMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    const updatedStats = await offlineStorageService.getStorageStats();
    setStorageStats(updatedStats);
    setSyncNotice('Resource removed from local offline storage.');
    setTimeout(() => setSyncNotice(''), 3000);
  };

  // 4. Open offline reader
  const handleOpenOfflineReader = (item: OfflineResourceItem) => {
    const downloaded = downloadedMap[item.id] || item;
    setActiveReadingItem(downloaded);
    setReadingProgress(downloaded.readProgressPercent || 0);
    setIsPlayingAudio(false);
    setActiveSlideIndex(1);
  };

  // 5. Update and Sync reading progress
  const handleProgressChange = async (newPercent: number) => {
    setReadingProgress(newPercent);
    if (activeReadingItem) {
      await offlineStorageService.updateProgress(activeReadingItem.id, newPercent);
      setDownloadedMap((prev) => ({
        ...prev,
        [activeReadingItem.id]: {
          ...prev[activeReadingItem.id],
          readProgressPercent: newPercent,
          syncStatus: 'pending',
        },
      }));
    }
  };

  const handleSyncWithCloud = async () => {
    if (!activeReadingItem) return;
    try {
      await studentService.syncOfflineProgress(activeReadingItem.id, readingProgress);
      await offlineStorageService.markSynced(activeReadingItem.id);
      setDownloadedMap((prev) => ({
        ...prev,
        [activeReadingItem.id]: {
          ...prev[activeReadingItem.id],
          readProgressPercent: readingProgress,
          syncStatus: 'synced',
        },
      }));
      setSyncNotice('✓ Learning progress successfully synchronized with ELARIS cloud server!');
      setTimeout(() => setSyncNotice(''), 4000);
    } catch {
      setSyncNotice('Could not connect to server. Progress saved locally and will sync when online.');
      setTimeout(() => setSyncNotice(''), 4000);
    }
  };

  // 6. Deduplicated & Filtered Resource List (Strict deduplication)
  const filteredResources = useMemo(() => {
    // Determine source list
    const sourceList = viewMode === 'downloaded' 
      ? Object.values(downloadedMap) 
      : serverResources;

    // Guaranteed deduplication by unique ID
    const uniqueMap = new Map<string, OfflineResourceItem>();
    sourceList.forEach((item) => {
      if (item && item.id && !uniqueMap.has(item.id)) {
        uniqueMap.set(item.id, item);
      }
    });

    let list = Array.from(uniqueMap.values());

    // Category Filter
    if (activeCategory !== 'All') {
      list = list.filter((r) => r.category === activeCategory);
    }

    // Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.subject.toLowerCase().includes(q) ||
          r.faculty.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }

    return list;
  }, [serverResources, downloadedMap, viewMode, activeCategory, searchQuery]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: serverResources.length };
    serverResources.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return counts;
  }, [serverResources]);

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        
        {/* ─────────────────────────────────────────────────────────────
            STICKY HEADER (FIXED AT TOP OF MODAL)
            ───────────────────────────────────────────────────────────── */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>📲</div>
            <div>
              <h3 className={styles.headerTitle}>
                Offline Learning Mode
                <span className={styles.bplBadgeHeader}>BPL-Free Access ✓</span>
              </h3>
              <p className={styles.headerSubtitle}>
                Download syllabi, notes, audiobooks, slides & question papers for 100% offline study without mobile data
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close Offline Learning Modal"
          >
            &times;
          </button>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            STICKY CONTROLS & FILTER BAR
            ───────────────────────────────────────────────────────────── */}
        <div className={styles.controlsBar}>
          <div className={styles.controlsTopRow}>
            {/* Search Box */}
            <div className={styles.searchBox}>
              <span className={styles.searchIcon}>🔍</span>
              <input
                type="text"
                placeholder="Search study notes, e-books, audiobooks, subjects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
            </div>

            {/* Mode Toggle: All vs Downloaded */}
            <div className={styles.viewModeToggle}>
              <button
                type="button"
                className={`${styles.modeTab} ${viewMode === 'all' ? styles.modeTabActive : ''}`}
                onClick={() => setViewMode('all')}
              >
                📚 All Materials ({serverResources.length})
              </button>
              <button
                type="button"
                className={`${styles.modeTab} ${viewMode === 'downloaded' ? styles.modeTabActive : ''}`}
                onClick={() => setViewMode('downloaded')}
              >
                💾 My Downloads ({storageStats.count})
              </button>
            </div>

            {/* Storage Indicator */}
            <div className={styles.storageIndicator}>
              <span>📱 Local Cache:</span>
              <span>{storageStats.totalSizeMB} in IndexedDB</span>
            </div>
          </div>

          {/* Category Filter Pills (8 Genuine Categories) */}
          <div className={styles.categoryPillsRow}>
            {CATEGORIES.map((cat) => {
              const count = cat === 'All' ? serverResources.length : (categoryCounts[cat] || 0);
              return (
                <button
                  key={cat}
                  type="button"
                  className={`${styles.categoryPill} ${activeCategory === cat ? styles.categoryPillActive : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  <span>{cat}</span>
                  <span style={{ opacity: 0.85, fontSize: '0.72rem' }}>({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            SCROLLABLE CONTENT BODY (MANDATORY VERTICAL SCROLLING)
            ───────────────────────────────────────────────────────────── */}
        <div className={styles.contentBody}>
          {/* Sync / Notification Toast Banner */}
          {syncNotice && (
            <div className={styles.syncBanner}>
              <span>{syncNotice}</span>
              <button
                type="button"
                onClick={() => setSyncNotice('')}
                style={{ background: 'none', border: 'none', color: '#065F46', cursor: 'pointer', fontWeight: 'bold' }}
              >
                &times;
              </button>
            </div>
          )}

          {loading ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIcon}>⏳</div>
              <div className={styles.emptyStateTitle}>Loading Offline Learning Materials...</div>
              <p className={styles.emptyStateSub}>Synchronizing with local IndexedDB cache and academic library</p>
            </div>
          ) : filteredResources.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIcon}>📂</div>
              <div className={styles.emptyStateTitle}>No Learning Resources Found</div>
              <p className={styles.emptyStateSub}>
                {viewMode === 'downloaded'
                  ? 'You have not downloaded any resources in this category yet. Switch to "All Materials" to download for offline study.'
                  : 'No materials match your current search or category filter. Try clearing filters.'}
              </p>
            </div>
          ) : (
            <div className={styles.resourceGrid}>
              {filteredResources.map((res) => {
                const isDownloaded = !!downloadedMap[res.id];
                const isDownloading = !!downloadingIds[res.id];
                const currentProgress = downloadProgress[res.id] || 0;
                const downloadedData = downloadedMap[res.id];

                return (
                  <div key={res.id} className={styles.card}>
                    <div>
                      {/* Card Header & Badges */}
                      <div className={styles.cardHeader}>
                        <div className={styles.cardBadgeGroup}>
                          <span className={styles.categoryTag}>{res.category}</span>
                          <span className={styles.formatTag}>{res.format}</span>
                        </div>
                        {isDownloaded && (
                          <span className={styles.downloadedPill}>
                            ✓ Offline Ready
                          </span>
                        )}
                      </div>

                      {/* Title & Faculty */}
                      <h4 className={styles.cardTitle}>{res.title}</h4>
                      <p className={styles.cardFaculty}>
                        <span>👨‍🏫</span> {res.faculty} • <strong style={{ color: '#7C18D4' }}>{res.subject}</strong>
                      </p>

                      {/* Description */}
                      <p className={styles.cardDescription}>{res.description}</p>
                    </div>

                    <div>
                      {/* Meta Information */}
                      <div className={styles.cardMetaRow}>
                        <span>📄 {res.durationOrPages}</span>
                        <span>📦 {res.fileSize}</span>
                        {isDownloaded && (
                          <span style={{ color: '#059669' }}>
                            Progress: {downloadedData?.readProgressPercent || 0}%
                          </span>
                        )}
                      </div>

                      {/* Download Progress Bar (if active) */}
                      {isDownloading && (
                        <div className={styles.progressContainer}>
                          <div className={styles.progressLabelRow}>
                            <span>Downloading to Device...</span>
                            <span>{currentProgress}%</span>
                          </div>
                          <div className={styles.progressBarBg}>
                            <div
                              className={styles.progressBarFill}
                              style={{ width: `${currentProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className={styles.cardActions}>
                        {isDownloaded ? (
                          <>
                            <button
                              type="button"
                              className={styles.openOfflineButton}
                              onClick={() => handleOpenOfflineReader(res)}
                            >
                              <span>📖 Open Offline (Zero Data)</span>
                            </button>
                            <button
                              type="button"
                              className={styles.deleteButton}
                              title="Delete from local device"
                              onClick={(e) => handleDeleteDownload(res.id, e)}
                            >
                              🗑️
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={styles.downloadButton}
                            disabled={isDownloading}
                            onClick={() => handleDownload(res)}
                          >
                            <span>{isDownloading ? `Downloading (${currentProgress}%)` : 'Download for Offline ↓'}</span>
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

        {/* ─────────────────────────────────────────────────────────────
            OFFLINE VIEWER / READER OVERLAY
            ───────────────────────────────────────────────────────────── */}
        {activeReadingItem && (
          <div className={styles.readerContainer}>
            {/* Reader Top Bar */}
            <div className={styles.readerHeader}>
              <button
                type="button"
                className={styles.readerBackBtn}
                onClick={() => setActiveReadingItem(null)}
              >
                ← Back to Library
              </button>
              <div className={styles.readerHeaderInfo}>
                <h4 className={styles.readerTitle}>{activeReadingItem.title}</h4>
                <p className={styles.readerSub}>
                  {activeReadingItem.subject} • {activeReadingItem.faculty} • {activeReadingItem.category}
                </p>
              </div>
              <div className={styles.offlineNoticePill}>
                <span>🟢</span> Reading Offline (Zero Mobile Data)
              </div>
            </div>

            {/* Reader Learning Progress & Sync Bar */}
            <div className={styles.readerProgressBarRow}>
              <div className={styles.readerProgressLeft}>
                <span className={styles.readerProgressText}>
                  Progress: {readingProgress}%
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={readingProgress}
                  onChange={(e) => handleProgressChange(parseInt(e.target.value, 10))}
                  className={styles.readerProgressSlider}
                />
                <button
                  type="button"
                  style={{
                    background: '#EDE9FE',
                    border: '1px solid #DDD6FE',
                    borderRadius: '6px',
                    padding: '3px 8px',
                    fontSize: '0.75rem',
                    color: '#6B21A8',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                  onClick={() => handleProgressChange(Math.min(100, readingProgress + 25))}
                >
                  +25%
                </button>
                <button
                  type="button"
                  style={{
                    background: '#EDE9FE',
                    border: '1px solid #DDD6FE',
                    borderRadius: '6px',
                    padding: '3px 8px',
                    fontSize: '0.75rem',
                    color: '#6B21A8',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                  onClick={() => handleProgressChange(100)}
                >
                  Mark 100% Complete
                </button>
              </div>

              <button
                type="button"
                className={styles.syncCloudBtn}
                onClick={handleSyncWithCloud}
                title="Synchronize reading progress with ELARIS MongoDB server"
              >
                <span>🔄 Sync with Server</span>
              </button>
            </div>

            {/* Scrollable Reader Content */}
            <div className={styles.readerScrollContent}>
              {/* Audio Player if Audiobook */}
              {activeReadingItem.category === 'Audiobooks' && (
                <div className={styles.audioPlayerBox}>
                  <div className={styles.audioTrackTitle}>🎧 Offline Audio Companion</div>
                  <div className={styles.audioTrackSub}>
                    {activeReadingItem.title} • Narrator: {activeReadingItem.faculty}
                  </div>
                  <div className={styles.audioControlsRow}>
                    <button
                      type="button"
                      className={styles.playPauseBtn}
                      onClick={() => {
                        setIsPlayingAudio(!isPlayingAudio);
                        if (!isPlayingAudio && readingProgress === 0) {
                          handleProgressChange(25);
                        }
                      }}
                    >
                      {isPlayingAudio ? '⏸️' : '▶️'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={readingProgress}
                    onChange={(e) => handleProgressChange(parseInt(e.target.value, 10))}
                    className={styles.timelineScrubber}
                  />
                  <div className={styles.audioTimeRow}>
                    <span>{isPlayingAudio ? '14:20' : '00:00'}</span>
                    <span>{activeReadingItem.durationOrPages}</span>
                  </div>
                </div>
              )}

              {/* Presentation Slide Viewer if Slides */}
              {activeReadingItem.category === 'Presentation Slides' && (
                <div className={styles.slideViewerBox}>
                  <div className={styles.slideNavRow}>
                    <button
                      type="button"
                      className={styles.slideNavBtn}
                      disabled={activeSlideIndex <= 1}
                      onClick={() => setActiveSlideIndex((prev) => Math.max(1, prev - 1))}
                    >
                      ← Previous Slide
                    </button>
                    <span className={styles.slideIndicator}>
                      Slide {activeSlideIndex} of 48 (Visual Deck)
                    </span>
                    <button
                      type="button"
                      className={styles.slideNavBtn}
                      disabled={activeSlideIndex >= 48}
                      onClick={() => {
                        setActiveSlideIndex((prev) => prev + 1);
                        handleProgressChange(Math.min(100, Math.round((activeSlideIndex / 48) * 100)));
                      }}
                    >
                      Next Slide →
                    </button>
                  </div>
                </div>
              )}

              {/* Main Reader Content Paper */}
              <div className={styles.readerPaper}>
                <pre className={styles.readerContentPre}>
                  {activeReadingItem.contentPayload || 'No preview text cached for this resource.'}
                </pre>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
