import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  myLearningService,
  LearningReflectionItem,
  KeyTakeawayItem,
  PersonalNoteItem
} from '../../services/myLearningService';
import styles from './MyLearningPage.module.css';

export const MyLearningPage: React.FC = () => {
  const navigate = useNavigate();

  // Data State
  const [reflections, setReflections] = useState<LearningReflectionItem[]>([]);
  const [takeaways, setTakeaways] = useState<KeyTakeawayItem[]>([]);
  const [notes, setNotes] = useState<PersonalNoteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Toast State
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // ─────────────────────────────────────────────────────────────
  // MODAL STATES
  // ─────────────────────────────────────────────────────────────
  // A. Reflection Modals
  const [reflectionModalMode, setReflectionModalMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [selectedReflection, setSelectedReflection] = useState<LearningReflectionItem | null>(null);
  const [refTitle, setRefTitle] = useState<string>('');
  const [refWhatILearned, setRefWhatILearned] = useState<string>('');
  const [refWhatIUnderstood, setRefWhatIUnderstood] = useState<string>('');
  const [refWhatIFoundInteresting, setRefWhatIFoundInteresting] = useState<string>('');
  const [refWhatIWantToImprove, setRefWhatIWantToImprove] = useState<string>('');
  const [savingReflection, setSavingReflection] = useState<boolean>(false);

  // B. Takeaway Modals
  const [takeawayModalMode, setTakeawayModalMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [selectedTakeaway, setSelectedTakeaway] = useState<KeyTakeawayItem | null>(null);
  const [takTitle, setTakTitle] = useState<string>('');
  const [takKeyIdea, setTakKeyIdea] = useState<string>('');
  const [takSubjectOrTopic, setTakSubjectOrTopic] = useState<string>('');
  const [savingTakeaway, setSavingTakeaway] = useState<boolean>(false);

  // C. Note Modals
  const [noteModalMode, setNoteModalMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [selectedNote, setSelectedNote] = useState<PersonalNoteItem | null>(null);
  const [noteTitle, setNoteTitle] = useState<string>('');
  const [noteContent, setNoteContent] = useState<string>('');
  const [savingNote, setSavingNote] = useState<boolean>(false);

  // Load all user records from backend
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [refs, taks, nts] = await Promise.all([
        myLearningService.getReflections(),
        myLearningService.getTakeaways(),
        myLearningService.getNotes()
      ]);
      setReflections(refs);
      setTakeaways(taks);
      setNotes(nts);
    } catch (err) {
      console.error('Failed to load My Learning records:', err);
      showToast('Failed to load your personal learning records.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ─────────────────────────────────────────────────────────────
  // A. REFLECTION HANDLERS
  // ─────────────────────────────────────────────────────────────
  const handleOpenAddReflection = () => {
    setSelectedReflection(null);
    setRefTitle('');
    setRefWhatILearned('');
    setRefWhatIUnderstood('');
    setRefWhatIFoundInteresting('');
    setRefWhatIWantToImprove('');
    setReflectionModalMode('create');
  };

  const handleOpenEditReflection = (item: LearningReflectionItem) => {
    setSelectedReflection(item);
    setRefTitle(item.title);
    setRefWhatILearned(item.whatILearned);
    setRefWhatIUnderstood(item.whatIUnderstood);
    setRefWhatIFoundInteresting(item.whatIFoundInteresting);
    setRefWhatIWantToImprove(item.whatIWantToImprove || '');
    setReflectionModalMode('edit');
  };

  const handleOpenViewReflection = (item: LearningReflectionItem) => {
    setSelectedReflection(item);
    setReflectionModalMode('view');
  };

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleTrimmed = refTitle.trim();
    const learnedTrimmed = refWhatILearned.trim();
    const understoodTrimmed = refWhatIUnderstood.trim();
    const interestingTrimmed = refWhatIFoundInteresting.trim();
    const improveTrimmed = refWhatIWantToImprove.trim();

    if (!titleTrimmed || !learnedTrimmed || !understoodTrimmed || !interestingTrimmed) {
      showToast('Please fill in all required reflection fields.', 'error');
      return;
    }

    // Client-side Duplicate Pre-check
    const duplicate = reflections.find(
      (r) =>
        r.reflectionId !== selectedReflection?.reflectionId &&
        r.title.toLowerCase().trim() === titleTrimmed.toLowerCase() &&
        r.whatILearned.trim() === learnedTrimmed
    );
    if (duplicate) {
      showToast('A reflection with this title and content already exists in your personal space.', 'error');
      return;
    }

    setSavingReflection(true);
    try {
      if (reflectionModalMode === 'create') {
        const created = await myLearningService.createReflection({
          title: titleTrimmed,
          whatILearned: learnedTrimmed,
          whatIUnderstood: understoodTrimmed,
          whatIFoundInteresting: interestingTrimmed,
          whatIWantToImprove: improveTrimmed
        });
        setReflections((prev) => [created, ...prev]);
        showToast('Personal learning reflection saved successfully!', 'success');
      } else if (reflectionModalMode === 'edit' && selectedReflection) {
        const updated = await myLearningService.updateReflection(selectedReflection.reflectionId, {
          title: titleTrimmed,
          whatILearned: learnedTrimmed,
          whatIUnderstood: understoodTrimmed,
          whatIFoundInteresting: interestingTrimmed,
          whatIWantToImprove: improveTrimmed
        });
        setReflections((prev) =>
          prev.map((r) => (r.reflectionId === updated.reflectionId ? updated : r))
        );
        showToast('Learning reflection updated successfully!', 'success');
      }
      setReflectionModalMode(null);
    } catch (err: any) {
      console.error('Save reflection error:', err);
      showToast(err.response?.data?.error || 'Failed to save reflection.', 'error');
    } finally {
      setSavingReflection(false);
    }
  };

  const handleDeleteReflection = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete the reflection "${title}"?`)) {
      return;
    }
    try {
      await myLearningService.deleteReflection(id);
      setReflections((prev) => prev.filter((r) => r.reflectionId !== id && r._id !== id));
      showToast('Learning reflection deleted successfully.', 'success');
    } catch (err: any) {
      console.error('Delete reflection error:', err);
      showToast(err.response?.data?.error || 'Failed to delete reflection.', 'error');
    }
  };

  // ─────────────────────────────────────────────────────────────
  // B. TAKEAWAYS HANDLERS
  // ─────────────────────────────────────────────────────────────
  const handleOpenAddTakeaway = () => {
    setSelectedTakeaway(null);
    setTakTitle('');
    setTakKeyIdea('');
    setTakSubjectOrTopic('');
    setTakeawayModalMode('create');
  };

  const handleOpenEditTakeaway = (item: KeyTakeawayItem) => {
    setSelectedTakeaway(item);
    setTakTitle(item.title);
    setTakKeyIdea(item.keyIdea);
    setTakSubjectOrTopic(item.subjectOrTopic || '');
    setTakeawayModalMode('edit');
  };

  const handleOpenViewTakeaway = (item: KeyTakeawayItem) => {
    setSelectedTakeaway(item);
    setTakeawayModalMode('view');
  };

  const handleSaveTakeaway = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleTrimmed = takTitle.trim();
    const ideaTrimmed = takKeyIdea.trim();
    const topicTrimmed = takSubjectOrTopic.trim();

    if (!titleTrimmed || !ideaTrimmed) {
      showToast('Please enter both title and key idea.', 'error');
      return;
    }

    // Client-side Duplicate Pre-check
    const duplicate = takeaways.find(
      (t) =>
        t.takeawayId !== selectedTakeaway?.takeawayId &&
        t.title.toLowerCase().trim() === titleTrimmed.toLowerCase() &&
        t.keyIdea.trim() === ideaTrimmed
    );
    if (duplicate) {
      showToast('A takeaway with this title and key idea already exists in your collection.', 'error');
      return;
    }

    setSavingTakeaway(true);
    try {
      if (takeawayModalMode === 'create') {
        const created = await myLearningService.createTakeaway({
          title: titleTrimmed,
          keyIdea: ideaTrimmed,
          subjectOrTopic: topicTrimmed
        });
        setTakeaways((prev) => [created, ...prev]);
        showToast('Key takeaway saved successfully!', 'success');
      } else if (takeawayModalMode === 'edit' && selectedTakeaway) {
        const updated = await myLearningService.updateTakeaway(selectedTakeaway.takeawayId, {
          title: titleTrimmed,
          keyIdea: ideaTrimmed,
          subjectOrTopic: topicTrimmed
        });
        setTakeaways((prev) =>
          prev.map((t) => (t.takeawayId === updated.takeawayId ? updated : t))
        );
        showToast('Key takeaway updated successfully!', 'success');
      }
      setTakeawayModalMode(null);
    } catch (err: any) {
      console.error('Save takeaway error:', err);
      showToast(err.response?.data?.error || 'Failed to save takeaway.', 'error');
    } finally {
      setSavingTakeaway(false);
    }
  };

  const handleDeleteTakeaway = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete the key takeaway "${title}"?`)) {
      return;
    }
    try {
      await myLearningService.deleteTakeaway(id);
      setTakeaways((prev) => prev.filter((t) => t.takeawayId !== id && t._id !== id));
      showToast('Key takeaway deleted successfully.', 'success');
    } catch (err: any) {
      console.error('Delete takeaway error:', err);
      showToast(err.response?.data?.error || 'Failed to delete takeaway.', 'error');
    }
  };

  // ─────────────────────────────────────────────────────────────
  // C. PERSONAL NOTES HANDLERS
  // ─────────────────────────────────────────────────────────────
  const handleOpenAddNote = () => {
    setSelectedNote(null);
    setNoteTitle('');
    setNoteContent('');
    setNoteModalMode('create');
  };

  const handleOpenEditNote = (item: PersonalNoteItem) => {
    setSelectedNote(item);
    setNoteTitle(item.title);
    setNoteContent(item.content);
    setNoteModalMode('edit');
  };

  const handleOpenViewNote = (item: PersonalNoteItem) => {
    setSelectedNote(item);
    setNoteModalMode('view');
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleTrimmed = noteTitle.trim();
    const contentTrimmed = noteContent.trim();

    if (!titleTrimmed || !contentTrimmed) {
      showToast('Please enter both note title and content.', 'error');
      return;
    }

    // Client-side Duplicate Pre-check
    const duplicate = notes.find(
      (n) =>
        n.noteId !== selectedNote?.noteId &&
        n.title.toLowerCase().trim() === titleTrimmed.toLowerCase() &&
        n.content.trim() === contentTrimmed
    );
    if (duplicate) {
      showToast('A personal note with this title and content already exists in your notes.', 'error');
      return;
    }

    setSavingNote(true);
    try {
      if (noteModalMode === 'create') {
        const created = await myLearningService.createNote({
          title: titleTrimmed,
          content: contentTrimmed
        });
        setNotes((prev) => [created, ...prev]);
        showToast('Personal note saved successfully!', 'success');
      } else if (noteModalMode === 'edit' && selectedNote) {
        const updated = await myLearningService.updateNote(selectedNote.noteId, {
          title: titleTrimmed,
          content: contentTrimmed
        });
        setNotes((prev) =>
          prev.map((n) => (n.noteId === updated.noteId ? updated : n))
        );
        showToast('Personal note updated successfully!', 'success');
      }
      setNoteModalMode(null);
    } catch (err: any) {
      console.error('Save note error:', err);
      showToast(err.response?.data?.error || 'Failed to save personal note.', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete the note "${title}"?`)) {
      return;
    }
    try {
      await myLearningService.deleteNote(id);
      setNotes((prev) => prev.filter((n) => n.noteId !== id && n._id !== id));
      showToast('Personal note deleted successfully.', 'success');
    } catch (err: any) {
      console.error('Delete note error:', err);
      showToast(err.response?.data?.error || 'Failed to delete note.', 'error');
    }
  };

  return (
    <div className={styles.container}>
      {/* Toast Notification */}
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
                <span>Personal Learning Reflection</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>💡</span> My Learning
              </h1>
            </div>
          </div>
        </div>

        <p className={styles.bannerSubtitle}>
          Your personal space to reflect, remember and record what you learn.
        </p>
      </div>

      {loading && (
        <div className={styles.loadingState}>
          <span className={styles.spinnerIcon}>⏳</span>
          <p>Loading your personal learning records...</p>
        </div>
      )}

      {!loading && (
        <>
          {/* ───────────────────────────────────────────────────────────── */}
          {/* SECTION A: MY LEARNING REFLECTIONS */}
          {/* ───────────────────────────────────────────────────────────── */}
          <section className={styles.sectionCard} id="section-reflections">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleGroup}>
                <span className={styles.sectionIcon}>🌱</span>
                <div>
                  <h2 className={styles.sectionTitle}>My Learning Reflections</h2>
                  <p className={styles.sectionSubtitle}>
                    Personal reflections on your learning experiences, concepts understood, and future improvements.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnAddPrimary}
                onClick={handleOpenAddReflection}
              >
                <span>➕</span> Add Reflection
              </button>
            </div>

            {reflections.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>📝</span>
                <p className={styles.emptyMessage}>
                  Your personal reflections will appear here when you create them.
                </p>
                <button
                  type="button"
                  className={styles.btnEmptyAdd}
                  onClick={handleOpenAddReflection}
                >
                  <span>➕</span> Add Reflection
                </button>
              </div>
            ) : (
              <div className={styles.cardGrid}>
                {reflections.map((ref) => (
                  <div key={ref.reflectionId || ref._id} className={styles.recordCard}>
                    <div className={styles.cardHeader}>
                      <h3 className={styles.cardTitle}>{ref.title}</h3>
                      <span className={styles.cardDate}>
                        {new Date(ref.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    </div>

                    <div className={styles.reflectionContentBlocks}>
                      <div className={styles.contentRow}>
                        <span className={styles.rowLabel}>What I Learned:</span>
                        <p className={styles.rowText}>{ref.whatILearned}</p>
                      </div>
                      <div className={styles.contentRow}>
                        <span className={styles.rowLabel}>What I Understood:</span>
                        <p className={styles.rowText}>{ref.whatIUnderstood}</p>
                      </div>
                      <div className={styles.contentRow}>
                        <span className={styles.rowLabel}>What I Found Interesting:</span>
                        <p className={styles.rowText}>{ref.whatIFoundInteresting}</p>
                      </div>
                      {ref.whatIWantToImprove && (
                        <div className={styles.contentRow}>
                          <span className={styles.rowLabelOptional}>What I Want to Improve:</span>
                          <p className={styles.rowText}>{ref.whatIWantToImprove}</p>
                        </div>
                      )}
                    </div>

                    <div className={styles.cardFooterActions}>
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenViewReflection(ref)}
                      >
                        <span>👁️</span> View
                      </button>
                      <button
                        type="button"
                        className={styles.btnActionEdit}
                        onClick={() => handleOpenEditReflection(ref)}
                      >
                        <span>✏️</span> Edit
                      </button>
                      <button
                        type="button"
                        className={styles.btnActionDelete}
                        onClick={() => handleDeleteReflection(ref.reflectionId, ref.title)}
                      >
                        <span>🗑️</span> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ───────────────────────────────────────────────────────────── */}
          {/* SECTION B: MY KEY TAKEAWAYS */}
          {/* ───────────────────────────────────────────────────────────── */}
          <section className={styles.sectionCard} id="section-takeaways">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleGroup}>
                <span className={styles.sectionIcon}>⭐</span>
                <div>
                  <h2 className={styles.sectionTitle}>My Key Takeaways</h2>
                  <p className={styles.sectionSubtitle}>
                    Important ideas, knowledge and concepts you want to remember permanently.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnAddPrimary}
                onClick={handleOpenAddTakeaway}
              >
                <span>➕</span> Add Takeaway
              </button>
            </div>

            {takeaways.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>💡</span>
                <p className={styles.emptyMessage}>
                  Save important ideas and knowledge you want to remember.
                </p>
                <button
                  type="button"
                  className={styles.btnEmptyAdd}
                  onClick={handleOpenAddTakeaway}
                >
                  <span>➕</span> Add Takeaway
                </button>
              </div>
            ) : (
              <div className={styles.cardGridTakeaways}>
                {takeaways.map((tak) => (
                  <div key={tak.takeawayId || tak._id} className={styles.recordCardTakeaway}>
                    <div className={styles.cardHeader}>
                      <div>
                        {tak.subjectOrTopic && (
                          <span className={styles.topicPill}>{tak.subjectOrTopic}</span>
                        )}
                        <h3 className={styles.cardTitle}>{tak.title}</h3>
                      </div>
                      <span className={styles.cardDate}>
                        {new Date(tak.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    </div>

                    <div className={styles.takeawayBody}>
                      <p className={styles.takeawayIdeaText}>{tak.keyIdea}</p>
                    </div>

                    <div className={styles.cardFooterActions}>
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenViewTakeaway(tak)}
                      >
                        <span>👁️</span> View
                      </button>
                      <button
                        type="button"
                        className={styles.btnActionEdit}
                        onClick={() => handleOpenEditTakeaway(tak)}
                      >
                        <span>✏️</span> Edit
                      </button>
                      <button
                        type="button"
                        className={styles.btnActionDelete}
                        onClick={() => handleDeleteTakeaway(tak.takeawayId, tak.title)}
                      >
                        <span>🗑️</span> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ───────────────────────────────────────────────────────────── */}
          {/* SECTION C: MY PERSONAL NOTES */}
          {/* ───────────────────────────────────────────────────────────── */}
          <section className={styles.sectionCard} id="section-notes">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleGroup}>
                <span className={styles.sectionIcon}>📓</span>
                <div>
                  <h2 className={styles.sectionTitle}>My Personal Notes</h2>
                  <p className={styles.sectionSubtitle}>
                    A simple personal note-taking space for thoughts, study memos, and learning records.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnAddPrimary}
                onClick={handleOpenAddNote}
              >
                <span>➕</span> Create Note
              </button>
            </div>

            {notes.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>📝</span>
                <p className={styles.emptyMessage}>
                  Start writing and organizing your own notes.
                </p>
                <button
                  type="button"
                  className={styles.btnEmptyAdd}
                  onClick={handleOpenAddNote}
                >
                  <span>➕</span> Create Note
                </button>
              </div>
            ) : (
              <div className={styles.cardGridNotes}>
                {notes.map((nt) => (
                  <div key={nt.noteId || nt._id} className={styles.recordCardNote}>
                    <div className={styles.cardHeader}>
                      <h3 className={styles.cardTitle}>{nt.title}</h3>
                      <div className={styles.noteDateGroup}>
                        <span className={styles.cardDate}>
                          Created Date: {new Date(nt.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                        <span className={styles.cardDateUpdated}>
                          Last Updated Date: {new Date(nt.updatedAt || nt.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    </div>

                    <div className={styles.noteContentPreview}>
                      <p className={styles.noteText}>{nt.content}</p>
                    </div>

                    <div className={styles.cardFooterActions}>
                      <button
                        type="button"
                        className={styles.btnActionView}
                        onClick={() => handleOpenViewNote(nt)}
                      >
                        <span>👁️</span> View
                      </button>
                      <button
                        type="button"
                        className={styles.btnActionEdit}
                        onClick={() => handleOpenEditNote(nt)}
                      >
                        <span>✏️</span> Edit
                      </button>
                      <button
                        type="button"
                        className={styles.btnActionDelete}
                        onClick={() => handleDeleteNote(nt.noteId, nt.title)}
                      >
                        <span>🗑️</span> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 1: REFLECTION (CREATE / EDIT / VIEW) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {reflectionModalMode && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitleGroup}>
                <span className={styles.modalIcon}>🌱</span>
                <div>
                  <h3 className={styles.modalTitle}>
                    {reflectionModalMode === 'create'
                      ? 'Add Learning Reflection'
                      : reflectionModalMode === 'edit'
                      ? 'Edit Learning Reflection'
                      : 'View Learning Reflection'}
                  </h3>
                  <p className={styles.modalSubtitle}>
                    {reflectionModalMode === 'view'
                      ? 'Review your personal learning reflection details'
                      : 'Record what you learned, understood, and wish to improve'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setReflectionModalMode(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {reflectionModalMode === 'view' && selectedReflection ? (
              <div className={styles.modalBodyView}>
                <div className={styles.viewMetaRow}>
                  <h4 className={styles.viewTitle}>{selectedReflection.title}</h4>
                  <span className={styles.viewDate}>
                    Saved: {new Date(selectedReflection.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                <div className={styles.viewContentBlock}>
                  <span className={styles.viewLabel}>What I Learned:</span>
                  <p className={styles.viewParagraph}>{selectedReflection.whatILearned}</p>
                </div>

                <div className={styles.viewContentBlock}>
                  <span className={styles.viewLabel}>What I Understood:</span>
                  <p className={styles.viewParagraph}>{selectedReflection.whatIUnderstood}</p>
                </div>

                <div className={styles.viewContentBlock}>
                  <span className={styles.viewLabel}>What I Found Interesting:</span>
                  <p className={styles.viewParagraph}>{selectedReflection.whatIFoundInteresting}</p>
                </div>

                {selectedReflection.whatIWantToImprove && (
                  <div className={styles.viewContentBlock}>
                    <span className={styles.viewLabel}>What I Want to Improve:</span>
                    <p className={styles.viewParagraph}>{selectedReflection.whatIWantToImprove}</p>
                  </div>
                )}

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelBtn}
                    onClick={() => setReflectionModalMode(null)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className={styles.btnActionEditModal}
                    onClick={() => handleOpenEditReflection(selectedReflection)}
                  >
                    <span>✏️</span> Edit Reflection
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveReflection} className={styles.modalForm}>
                <div className={styles.modalBody}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="ref-title">
                      Reflection Title <span className={styles.requiredStar}>*</span>
                    </label>
                    <input
                      id="ref-title"
                      type="text"
                      className={styles.formInput}
                      value={refTitle}
                      onChange={(e) => setRefTitle(e.target.value)}
                      placeholder="e.g. Mathematics Linear Algebra Fundamentals"
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="ref-learned">
                      What I Learned <span className={styles.requiredStar}>*</span>
                    </label>
                    <textarea
                      id="ref-learned"
                      className={styles.formTextarea}
                      rows={3}
                      value={refWhatILearned}
                      onChange={(e) => setRefWhatILearned(e.target.value)}
                      placeholder="Summarize the core topics and new concepts covered today..."
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="ref-understood">
                      What I Understood <span className={styles.requiredStar}>*</span>
                    </label>
                    <textarea
                      id="ref-understood"
                      className={styles.formTextarea}
                      rows={3}
                      value={refWhatIUnderstood}
                      onChange={(e) => setRefWhatIUnderstood(e.target.value)}
                      placeholder="Describe how the concept makes sense to you and its meaning..."
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="ref-interesting">
                      What I Found Interesting <span className={styles.requiredStar}>*</span>
                    </label>
                    <textarea
                      id="ref-interesting"
                      className={styles.formTextarea}
                      rows={2}
                      value={refWhatIFoundInteresting}
                      onChange={(e) => setRefWhatIFoundInteresting(e.target.value)}
                      placeholder="Note down what caught your curiosity or surprised you..."
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="ref-improve">
                      What I Want to Improve <span className={styles.optionalNote}>(optional)</span>
                    </label>
                    <textarea
                      id="ref-improve"
                      className={styles.formTextarea}
                      rows={2}
                      value={refWhatIWantToImprove}
                      onChange={(e) => setRefWhatIWantToImprove(e.target.value)}
                      placeholder="Any specific questions, formulas, or practice areas for next time..."
                    />
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelBtn}
                    onClick={() => setReflectionModalMode(null)}
                    disabled={savingReflection}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={styles.modalSubmitBtn}
                    disabled={savingReflection}
                  >
                    {savingReflection ? (
                      <>
                        <span className={styles.spinnerSmall}>⏳</span>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <span>💾</span>
                        <span>Save Reflection</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 2: KEY TAKEAWAY (CREATE / EDIT / VIEW) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {takeawayModalMode && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitleGroup}>
                <span className={styles.modalIcon}>⭐</span>
                <div>
                  <h3 className={styles.modalTitle}>
                    {takeawayModalMode === 'create'
                      ? 'Add Key Takeaway'
                      : takeawayModalMode === 'edit'
                      ? 'Edit Key Takeaway'
                      : 'View Key Takeaway'}
                  </h3>
                  <p className={styles.modalSubtitle}>
                    {takeawayModalMode === 'view'
                      ? 'Review your saved key learning takeaway'
                      : 'Record an essential concept or insight you want to remember'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setTakeawayModalMode(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {takeawayModalMode === 'view' && selectedTakeaway ? (
              <div className={styles.modalBodyView}>
                <div className={styles.viewMetaRow}>
                  <div>
                    {selectedTakeaway.subjectOrTopic && (
                      <span className={styles.topicPill}>{selectedTakeaway.subjectOrTopic}</span>
                    )}
                    <h4 className={styles.viewTitle}>{selectedTakeaway.title}</h4>
                  </div>
                  <span className={styles.viewDate}>
                    Created: {new Date(selectedTakeaway.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                <div className={styles.viewContentBlock}>
                  <span className={styles.viewLabel}>Key Idea / Explanation:</span>
                  <p className={styles.viewParagraph}>{selectedTakeaway.keyIdea}</p>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelBtn}
                    onClick={() => setTakeawayModalMode(null)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className={styles.btnActionEditModal}
                    onClick={() => handleOpenEditTakeaway(selectedTakeaway)}
                  >
                    <span>✏️</span> Edit Takeaway
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveTakeaway} className={styles.modalForm}>
                <div className={styles.modalBody}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="tak-title">
                      Takeaway Title <span className={styles.requiredStar}>*</span>
                    </label>
                    <input
                      id="tak-title"
                      type="text"
                      className={styles.formInput}
                      value={takTitle}
                      onChange={(e) => setTakTitle(e.target.value)}
                      placeholder="e.g. Fundamental Theorem of Calculus"
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="tak-topic">
                      Subject or Topic <span className={styles.optionalNote}>(optional)</span>
                    </label>
                    <input
                      id="tak-topic"
                      type="text"
                      className={styles.formInput}
                      value={takSubjectOrTopic}
                      onChange={(e) => setTakSubjectOrTopic(e.target.value)}
                      placeholder="e.g. Mathematics / Physics / English"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="tak-idea">
                      Key Idea / Explanation <span className={styles.requiredStar}>*</span>
                    </label>
                    <textarea
                      id="tak-idea"
                      className={styles.formTextarea}
                      rows={4}
                      value={takKeyIdea}
                      onChange={(e) => setTakKeyIdea(e.target.value)}
                      placeholder="Write down the core idea in your own words so it is easy to recall..."
                      required
                    />
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelBtn}
                    onClick={() => setTakeawayModalMode(null)}
                    disabled={savingTakeaway}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={styles.modalSubmitBtn}
                    disabled={savingTakeaway}
                  >
                    {savingTakeaway ? (
                      <>
                        <span className={styles.spinnerSmall}>⏳</span>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <span>💾</span>
                        <span>Save Takeaway</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 3: PERSONAL NOTE (CREATE / EDIT / VIEW) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {noteModalMode && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitleGroup}>
                <span className={styles.modalIcon}>📓</span>
                <div>
                  <h3 className={styles.modalTitle}>
                    {noteModalMode === 'create'
                      ? 'Create Personal Note'
                      : noteModalMode === 'edit'
                      ? 'Edit Personal Note'
                      : 'View Personal Note'}
                  </h3>
                  <p className={styles.modalSubtitle}>
                    {noteModalMode === 'view'
                      ? 'Review your personal study note'
                      : 'Keep quick memos, reference summaries, and study thoughts'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setNoteModalMode(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {noteModalMode === 'view' && selectedNote ? (
              <div className={styles.modalBodyView}>
                <div className={styles.viewMetaRow}>
                  <h4 className={styles.viewTitle}>{selectedNote.title}</h4>
                  <div className={styles.viewDateColumn}>
                    <span className={styles.viewDate}>
                      Created Date: {new Date(selectedNote.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </span>
                    <span className={styles.viewDateUpdated}>
                      Last Updated Date: {new Date(selectedNote.updatedAt || selectedNote.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                <div className={styles.viewContentBlock}>
                  <p className={styles.viewParagraphFormatted}>{selectedNote.content}</p>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelBtn}
                    onClick={() => setNoteModalMode(null)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className={styles.btnActionEditModal}
                    onClick={() => handleOpenEditNote(selectedNote)}
                  >
                    <span>✏️</span> Edit Note
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveNote} className={styles.modalForm}>
                <div className={styles.modalBody}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="note-title">
                      Note Title <span className={styles.requiredStar}>*</span>
                    </label>
                    <input
                      id="note-title"
                      type="text"
                      className={styles.formInput}
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="e.g. Physics Thermodynamics Laws Summary"
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel} htmlFor="note-content">
                      Note Content <span className={styles.requiredStar}>*</span>
                    </label>
                    <textarea
                      id="note-content"
                      className={styles.formTextareaTall}
                      rows={6}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Write your personal study notes, definitions, or steps here..."
                      required
                    />
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.modalCancelBtn}
                    onClick={() => setNoteModalMode(null)}
                    disabled={savingNote}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={styles.modalSubmitBtn}
                    disabled={savingNote}
                  >
                    {savingNote ? (
                      <>
                        <span className={styles.spinnerSmall}>⏳</span>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <span>💾</span>
                        <span>Save Note</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
