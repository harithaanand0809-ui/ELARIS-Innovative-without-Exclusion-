import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import styles from './TeacherHomeworkPage.module.css';
import homeworkService, {
  HomeworkItem,
  HomeworkSubmissionItem,
  EnrolledClassroom,
  HomeworkSummary,
} from '../../services/homeworkService';
import { resolveBackendUrl } from '../../services/api';

export const TeacherHomeworkPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'myHomework';

  // Active Tab: 'create' | 'myHomework' | 'submissions' | 'pending' | 'reviewed' | 'returned'
  const [activeTab, setActiveTab] = useState<string>(initialTab);

  // Data States
  const [classrooms, setClassrooms] = useState<EnrolledClassroom[]>([]);
  const [homeworkList, setHomeworkList] = useState<HomeworkItem[]>([]);
  const [submissions, setSubmissions] = useState<HomeworkSubmissionItem[]>([]);
  const [summary, setSummary] = useState<HomeworkSummary>({
    totalSubmissions: 0,
    pendingReview: 0,
    reviewed: 0,
    returnedForCorrection: 0,
  });
  const [loading, setLoading] = useState(true);
  const [notificationMsg, setNotificationMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form State (Create Homework)
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [selectedClassroomId, setSelectedClassroomId] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [tasks, setTasks] = useState('');
  const [assignedDate, setAssignedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [submissionType, setSubmissionType] = useState<'text' | 'file' | 'both'>('both');
  const [visibility, setVisibility] = useState<'classroom' | 'selected_students'>('classroom');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [submittingForm, setSubmittingForm] = useState(false);

  // Preview Modal State
  const [previewHomework, setPreviewHomework] = useState<Partial<HomeworkItem> | null>(null);

  // Review Modal State
  const [reviewModalSubmission, setReviewModalSubmission] = useState<HomeworkSubmissionItem | null>(null);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [correctionNotesInput, setCorrectionNotesInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showHistoryAccordion, setShowHistoryAccordion] = useState(false);

  // Submissions Tab Filters
  const [filterClassroom, setFilterClassroom] = useState('ALL');
  const [filterSubject, setFilterSubject] = useState('ALL');
  const [filterHomework, setFilterHomework] = useState('ALL');
  const [filterSubStatus, setFilterSubStatus] = useState('ALL');
  const [filterRevStatus, setFilterRevStatus] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Synchronize Tab with URL query
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  const handleTabChange = (tabKey: string) => {
    setActiveTab(tabKey);
    setSearchParams({ tab: tabKey });
  };

  // Load classrooms, homework, and submissions
  const loadData = async () => {
    setLoading(true);
    try {
      const [hwRes, subRes] = await Promise.all([
        homeworkService.getTeacherHomework(),
        homeworkService.getSubmissions(),
      ]);

      if (hwRes && hwRes.classrooms) {
        setClassrooms(hwRes.classrooms);
        if (hwRes.classrooms.length > 0 && !selectedClassroomId) {
          setSelectedClassroomId(hwRes.classrooms[0].classroomId);
          setSubject(hwRes.classrooms[0].subject);
        }
      }

      if (hwRes && hwRes.homework) {
        setHomeworkList(hwRes.homework);
      }

      if (subRes) {
        setSubmissions(subRes.submissions || []);
        if (subRes.summary) {
          setSummary(subRes.summary);
        }
      }
    } catch (err) {
      console.error('Failed to load homework data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update subject automatically when classroom changes in form
  const handleClassroomChange = (cid: string) => {
    setSelectedClassroomId(cid);
    const cls = classrooms.find((c) => c.classroomId === cid);
    if (cls) {
      setSubject(cls.subject);
      setSelectedStudentIds([]);
    }
  };

  // Currently selected classroom object
  const activeClassroom = useMemo(() => {
    return classrooms.find((c) => c.classroomId === selectedClassroomId);
  }, [classrooms, selectedClassroomId]);

  // Handle file drop / file select
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setAttachedFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeAttachedFile = (idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // Handle Form Submit (Draft or Publish)
  const handleSaveHomework = async (status: 'DRAFT' | 'PUBLISHED') => {
    if (!title.trim()) {
      setNotificationMsg({ text: 'Please enter a Homework Title.', type: 'error' });
      return;
    }
    if (!selectedClassroomId) {
      setNotificationMsg({ text: 'Please select a Classroom.', type: 'error' });
      return;
    }
    if (!description.trim()) {
      setNotificationMsg({ text: 'Please enter an Assignment Description.', type: 'error' });
      return;
    }
    if (!dueDate) {
      setNotificationMsg({ text: 'Please set a Submission Deadline.', type: 'error' });
      return;
    }

    setSubmittingForm(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('subject', subject.trim() || activeClassroom?.subject || 'General');
      formData.append('classroomId', selectedClassroomId);
      formData.append('classroomName', activeClassroom?.classroomName || 'Classroom');
      formData.append('classroomType', activeClassroom?.classroomType || 'PUBLIC');
      formData.append('description', description.trim());
      formData.append('instructions', instructions.trim());
      formData.append('tasks', tasks.trim());
      formData.append('assignedDate', assignedDate);
      formData.append('dueDate', dueDate);
      formData.append('submissionType', submissionType);
      formData.append('visibility', visibility);
      formData.append('status', status);

      if (visibility === 'selected_students' && activeClassroom) {
        const assignedObjs = activeClassroom.enrolledStudents
          .filter((s) => selectedStudentIds.includes(s.studentId))
          .map((s) => ({ studentId: s.studentId, studentName: s.name, studentEmail: s.email }));
        formData.append('assignedStudents', JSON.stringify(assignedObjs));
      }

      attachedFiles.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await homeworkService.createHomework(formData);
      if (res && res.success) {
        setNotificationMsg({
          text: status === 'DRAFT' ? 'Homework saved as draft successfully!' : 'Homework published and assigned to classroom!',
          type: 'success',
        });
        // Reset form
        setTitle('');
        setDescription('');
        setInstructions('');
        setTasks('');
        setAttachedFiles([]);
        setSelectedStudentIds([]);
        // Refresh data and switch to My Homework tab
        await loadData();
        handleTabChange('myHomework');
      } else {
        setNotificationMsg({ text: 'Failed to create homework.', type: 'error' });
      }
    } catch (err: any) {
      setNotificationMsg({ text: err.response?.data?.error || err.message || 'Error creating homework', type: 'error' });
    } finally {
      setSubmittingForm(false);
    }
  };

  // Publish Draft Action
  const handlePublishDraft = async (hwkId: string) => {
    try {
      await homeworkService.updateHomework(hwkId, { status: 'PUBLISHED' });
      setNotificationMsg({ text: 'Draft published successfully!', type: 'success' });
      loadData();
    } catch (err: any) {
      setNotificationMsg({ text: err.message || 'Failed to publish draft', type: 'error' });
    }
  };

  // Close Submissions Action
  const handleCloseSubmissions = async (hwkId: string) => {
    try {
      await homeworkService.updateHomework(hwkId, { status: 'CLOSED' });
      setNotificationMsg({ text: 'Homework closed for submissions.', type: 'success' });
      loadData();
    } catch (err: any) {
      setNotificationMsg({ text: err.message || 'Failed to close submissions', type: 'error' });
    }
  };

  // Delete Draft Action
  const handleDeleteDraft = async (hwkId: string) => {
    if (!window.confirm('Are you sure you want to delete this homework draft?')) return;
    try {
      const res = await homeworkService.deleteHomework(hwkId);
      if (res.success) {
        setNotificationMsg({ text: 'Draft deleted successfully.', type: 'success' });
        loadData();
      }
    } catch (err: any) {
      setNotificationMsg({ text: err.response?.data?.error || err.message || 'Failed to delete draft', type: 'error' });
    }
  };

  // Open Review Modal
  const openReviewModal = (submission: HomeworkSubmissionItem) => {
    setReviewModalSubmission(submission);
    setFeedbackInput(submission.teacherFeedback || '');
    setCorrectionNotesInput(submission.correctionNotes || '');
    setShowHistoryAccordion(false);
  };

  // Submit Review or Return for Correction (STRICTLY NO MARKS)
  const handleReviewAction = async (action: 'REVIEW' | 'RETURN_FOR_CORRECTION') => {
    if (!reviewModalSubmission) return;

    if (action === 'RETURN_FOR_CORRECTION' && !feedbackInput.trim() && !correctionNotesInput.trim()) {
      alert('Please provide constructive explanation or feedback when returning homework for correction.');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await homeworkService.reviewSubmission({
        homeworkId: reviewModalSubmission.homeworkId,
        submissionId: reviewModalSubmission.submissionId,
        studentId: reviewModalSubmission.studentId,
        action,
        feedback: feedbackInput.trim() || 'Reviewed by instructor. Good work!',
        correctionNotes: correctionNotesInput.trim() || feedbackInput.trim(),
      });

      if (res && res.success) {
        setNotificationMsg({
          text: action === 'RETURN_FOR_CORRECTION'
            ? `Homework returned for correction to ${reviewModalSubmission.studentName}.`
            : `Homework reviewed for ${reviewModalSubmission.studentName}. Constructive feedback recorded.`,
          type: 'success',
        });
        setReviewModalSubmission(null);
        await loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Filtered Submissions for Tab 3 (All Submissions)
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      if (filterClassroom !== 'ALL' && s.classroomId !== filterClassroom) return false;
      if (filterSubject !== 'ALL' && s.subject.toLowerCase() !== filterSubject.toLowerCase()) return false;
      if (filterHomework !== 'ALL' && s.homeworkId !== filterHomework) return false;
      if (filterSubStatus !== 'ALL' && s.submissionStatus !== filterSubStatus) return false;
      if (filterRevStatus !== 'ALL' && s.reviewStatus !== filterRevStatus) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = s.studentName.toLowerCase().includes(q);
        const matchesId = s.studentId.toLowerCase().includes(q);
        const matchesHwk = s.homeworkTitle.toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesHwk) return false;
      }
      return true;
    });
  }, [submissions, filterClassroom, filterSubject, filterHomework, filterSubStatus, filterRevStatus, searchTerm]);

  // Tab 4 (Pending Review) items
  const pendingReviewSubmissions = useMemo(() => {
    return submissions.filter(
      (s) => s.reviewStatus === 'Pending Review' || s.reviewStatus === 'Resubmitted'
    );
  }, [submissions]);

  // Tab 5 (Reviewed) items
  const reviewedSubmissions = useMemo(() => {
    return submissions.filter((s) => s.reviewStatus === 'Reviewed');
  }, [submissions]);

  // Tab 6 (Returned for Correction) items
  const returnedForCorrectionSubmissions = useMemo(() => {
    return submissions.filter((s) => s.reviewStatus === 'Returned for Correction');
  }, [submissions]);

  // Helper for Status Pills
  const renderReviewBadge = (status: string) => {
    switch (status) {
      case 'Reviewed':
        return <span className={`${styles.statusBadge} ${styles.statusReviewed}`}>✓ Reviewed</span>;
      case 'Returned for Correction':
        return <span className={`${styles.statusBadge} ${styles.statusCorrection}`}>↩ Correction Required</span>;
      case 'Resubmitted':
        return <span className={`${styles.statusBadge} ${styles.statusResubmitted}`}>↻ Resubmitted</span>;
      default:
        return <span className={`${styles.statusBadge} ${styles.statusPendingReview}`}>⏳ Pending Review</span>;
    }
  };

  return (
    <div className={styles.pageContainer}>
      {/* ───────────────────────────────────────────────────────────── */}
      {/* PAGE HEADER & BANNER                                         */}
      {/* ───────────────────────────────────────────────────────────── */}
      <header className={styles.pageHeader}>
        <div className={styles.titleRow}>
          <h1 className={styles.pageTitle}>
            <span>📋</span> Assign Homework &amp; Coursework Management
          </h1>
          <span className={styles.headerBadge}>Unified Homework Engine &bull; Feedback-Only Evaluation</span>
        </div>
        <p className={styles.pageDesc}>
          Create and assign coursework to classrooms or individual students, inspect submitted tasks, provide constructive feedback, and guide student improvement without examination pressure.
        </p>
      </header>

      {/* NOTIFICATION TOAST */}
      {notificationMsg && (
        <div
          style={{
            padding: '12px 18px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontWeight: 700,
            fontSize: '0.9rem',
            background: notificationMsg.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: notificationMsg.type === 'success' ? '#166534' : '#991B1B',
            border: `1.5px solid ${notificationMsg.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{notificationMsg.text}</span>
          <button
            onClick={() => setNotificationMsg(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800 }}
          >
            &times;
          </button>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 5 KPI SUMMARY COUNTERS                                       */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconPurple}`}>📚</div>
          <div className={styles.kpiInfo}>
            <span className={styles.kpiValue}>{homeworkList.length}</span>
            <span className={styles.kpiLabel}>Total Homework Created</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconBlue}`}>📥</div>
          <div className={styles.kpiInfo}>
            <span className={styles.kpiValue}>{summary.totalSubmissions}</span>
            <span className={styles.kpiLabel}>Student Submissions</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>⏳</div>
          <div className={styles.kpiInfo}>
            <span className={styles.kpiValue}>{summary.pendingReview}</span>
            <span className={styles.kpiLabel}>Pending Review</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>✓</div>
          <div className={styles.kpiInfo}>
            <span className={styles.kpiValue}>{summary.reviewed}</span>
            <span className={styles.kpiLabel}>Reviewed with Feedback</span>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconOrange}`}>↩</div>
          <div className={styles.kpiInfo}>
            <span className={styles.kpiValue}>{summary.returnedForCorrection}</span>
            <span className={styles.kpiLabel}>Returned for Correction</span>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 6-TAB NAVIGATION BAR                                         */}
      {/* ───────────────────────────────────────────────────────────── */}
      <nav className={styles.tabNav}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'create' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabChange('create')}
        >
          <span>✍️</span> Create Homework
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'myHomework' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabChange('myHomework')}
        >
          <span>📋</span> My Homework
          <span className={styles.tabCountBadge}>{homeworkList.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'submissions' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabChange('submissions')}
        >
          <span>👥</span> Student Submissions
          <span className={styles.tabCountBadge}>{submissions.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'pending' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabChange('pending')}
        >
          <span>⏳</span> Pending Review
          <span className={`${styles.tabCountBadge} ${pendingReviewSubmissions.length > 0 ? styles.tabCountAlert : ''}`}>
            {pendingReviewSubmissions.length}
          </span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'reviewed' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabChange('reviewed')}
        >
          <span>✅</span> Reviewed Homework
          <span className={styles.tabCountBadge}>{reviewedSubmissions.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'returned' ? styles.tabBtnActive : ''}`}
          onClick={() => handleTabChange('returned')}
        >
          <span>↩️</span> Returned for Correction
          <span className={styles.tabCountBadge}>{returnedForCorrectionSubmissions.length}</span>
        </button>
      </nav>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 1: CREATE HOMEWORK                                        */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'create' && (
        <div className={styles.contentCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>✍️ Create New Homework Assignment</h2>
              <p className={styles.sectionSub}>
                Assign coursework tasks, exercises, and study prompts. Homework is evaluated solely through constructive feedback without marks.
              </p>
            </div>
          </div>

          <div className={styles.noticeBanner}>
            <span>💡</span>
            <span>
              <strong>Non-Examination Principle:</strong> In accordance with ELARIS educational standards, homework assignments focus on skill building, continuous guidance, and personalized instructor comments. Formal examinations with marks remain in <em>Create Tests</em>.
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveHomework('PUBLISHED');
            }}
          >
            <div className={styles.formGrid}>
              {/* Homework Title */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Homework Title <span className={styles.reqStar}>*</span>
                </label>
                <input
                  type="text"
                  className={styles.formInput}
                  placeholder="e.g. Exercise 4: Binary Search Tree Balancing & Traversal"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              {/* Classroom */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Target Classroom <span className={styles.reqStar}>*</span>
                </label>
                <select
                  className={styles.formSelect}
                  value={selectedClassroomId}
                  onChange={(e) => handleClassroomChange(e.target.value)}
                  required
                >
                  {classrooms.map((c) => (
                    <option key={c.classroomId} value={c.classroomId}>
                      {c.classroomName} ({c.classroomType} &bull; {c.enrolledStudents?.length || 0} enrolled)
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Subject / Discipline <span className={styles.reqStar}>*</span>
                </label>
                <input
                  type="text"
                  className={styles.formInput}
                  placeholder="e.g. Data Structures & Algorithms"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              {/* Submission Deadline */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Submission Deadline (Due Date) <span className={styles.reqStar}>*</span>
                </label>
                <input
                  type="date"
                  className={styles.formInput}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>

              {/* Submission Type */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Submission Type Permitted</label>
                <div className={styles.radioGroup}>
                  <label className={styles.radioOption}>
                    <input
                      type="radio"
                      name="submissionType"
                      value="both"
                      checked={submissionType === 'both'}
                      onChange={() => setSubmissionType('both')}
                    />
                    <span>Text Answer &amp; File Upload</span>
                  </label>
                  <label className={styles.radioOption}>
                    <input
                      type="radio"
                      name="submissionType"
                      value="text"
                      checked={submissionType === 'text'}
                      onChange={() => setSubmissionType('text')}
                    />
                    <span>Text Answer Only</span>
                  </label>
                  <label className={styles.radioOption}>
                    <input
                      type="radio"
                      name="submissionType"
                      value="file"
                      checked={submissionType === 'file'}
                      onChange={() => setSubmissionType('file')}
                    />
                    <span>File Upload Only</span>
                  </label>
                </div>
              </div>

              {/* Assignment Visibility */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Assignment Visibility</label>
                <div className={styles.radioGroup}>
                  <label className={styles.radioOption}>
                    <input
                      type="radio"
                      name="visibility"
                      value="classroom"
                      checked={visibility === 'classroom'}
                      onChange={() => setVisibility('classroom')}
                    />
                    <span>Entire Classroom ({activeClassroom?.enrolledStudents?.length || 0} students)</span>
                  </label>
                  <label className={styles.radioOption}>
                    <input
                      type="radio"
                      name="visibility"
                      value="selected_students"
                      checked={visibility === 'selected_students'}
                      onChange={() => setVisibility('selected_students')}
                    />
                    <span>Selected Students</span>
                  </label>
                </div>

                {visibility === 'selected_students' && activeClassroom && (
                  <div className={styles.studentSelectorBox}>
                    {activeClassroom.enrolledStudents.map((st) => (
                      <label key={st.studentId} className={styles.studentCheckboxItem}>
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(st.studentId)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedStudentIds((prev) => [...prev, st.studentId]);
                            } else {
                              setSelectedStudentIds((prev) => prev.filter((id) => id !== st.studentId));
                            }
                          }}
                        />
                        <span>
                          <strong>{st.name}</strong> ({st.studentId})
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Assignment Description */}
              <div className={`${styles.formGroup} ${styles.formColFull}`}>
                <label className={styles.formLabel}>
                  Assignment Description <span className={styles.reqStar}>*</span>
                </label>
                <textarea
                  className={styles.formTextarea}
                  placeholder="Provide an overview of this homework topic, learning goals, and key concepts..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              {/* Instructions for Students */}
              <div className={`${styles.formGroup} ${styles.formColFull}`}>
                <label className={styles.formLabel}>Instructions for Students</label>
                <textarea
                  className={styles.formTextarea}
                  placeholder="e.g. Include comments in your source code. Explain time and space complexity in your written summary."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>

              {/* Homework Questions or Tasks */}
              <div className={`${styles.formGroup} ${styles.formColFull}`}>
                <label className={styles.formLabel}>Homework Questions or Tasks</label>
                <textarea
                  className={styles.formTextarea}
                  style={{ minHeight: '120px' }}
                  placeholder="Task 1: Implement an AVL tree insertion method&#10;Task 2: Demonstrate tree rotation on unbalanced input&#10;Task 3: Compare lookup benchmarks vs standard BST"
                  value={tasks}
                  onChange={(e) => setTasks(e.target.value)}
                />
              </div>

              {/* Reference Materials / Attachments */}
              <div className={`${styles.formGroup} ${styles.formColFull}`}>
                <label className={styles.formLabel}>Reference Materials / Attachments</label>
                <div
                  className={styles.dropZone}
                  onClick={() => document.getElementById('homeworkAttachmentInput')?.click()}
                >
                  <div className={styles.dropZoneIcon}>📎</div>
                  <p className={styles.dropZoneText}>Click or drag files here to attach reference materials</p>
                  <p className={styles.dropZoneHint}>Supported formats: PDF, DOC, DOCX, PPT, PPTX, JPG, JPEG, PNG (Max 50MB per file)</p>
                  <input
                    id="homeworkAttachmentInput"
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                    style={{ display: 'none' }}
                    onChange={handleFileSelect}
                  />
                </div>

                {attachedFiles.length > 0 && (
                  <div className={styles.fileList}>
                    {attachedFiles.map((f, i) => (
                      <div key={i} className={styles.fileChip}>
                        <span>
                          📄 {f.name} ({(f.size / 1024).toFixed(1)} KB)
                        </span>
                        <button
                          type="button"
                          className={styles.removeFileBtn}
                          onClick={() => removeAttachedFile(i)}
                          title="Remove file"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div className={styles.formActionsRow}>
              <button
                type="button"
                className={styles.btnDraft}
                disabled={submittingForm}
                onClick={() => handleSaveHomework('DRAFT')}
              >
                💾 Save as Draft
              </button>

              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => {
                  setPreviewHomework({
                    title,
                    subject,
                    classroomName: activeClassroom?.classroomName || 'Classroom',
                    description,
                    instructions,
                    tasks,
                    dueDate,
                    submissionType,
                    attachments: attachedFiles.map((f) => ({
                      name: f.name,
                      url: '',
                      fileType: f.name.split('.').pop()?.toUpperCase() || '',
                      fileSize: f.size,
                    })),
                  });
                }}
              >
                👁️ Preview Homework
              </button>

              <button type="submit" className={styles.btnPrimary} disabled={submittingForm}>
                <span>🚀</span> {submittingForm ? 'Publishing...' : 'Publish & Assign to Class'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 2: MY HOMEWORK                                            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'myHomework' && (
        <div className={styles.contentCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>📋 Teacher Created Homework</h2>
              <p className={styles.sectionSub}>Manage your coursework assignments, check submission metrics, and publish drafts.</p>
            </div>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() => handleTabChange('create')}
            >
              <span>+</span> Create New Homework
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>Loading homework records...</div>
          ) : homeworkList.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📝</div>
              <h3 className={styles.emptyTitle}>No Homework Assigned Yet</h3>
              <p className={styles.emptyDesc}>Get started by creating your first homework assignment for your classroom.</p>
              <button
                type="button"
                className={styles.btnPrimary}
                style={{ marginTop: '16px', display: 'inline-flex' }}
                onClick={() => handleTabChange('create')}
              >
                Create Homework
              </button>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Homework Title &amp; Subject</th>
                    <th>Classroom</th>
                    <th>Assigned Date</th>
                    <th>Due Date</th>
                    <th>Assigned</th>
                    <th>Submitted</th>
                    <th>Pending</th>
                    <th>Reviewed</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {homeworkList.map((hwk) => (
                    <tr key={hwk.id}>
                      <td>
                        <div className={styles.titleCell}>{hwk.title}</div>
                        <div className={styles.subText}>{hwk.subject}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{hwk.classroomName}</div>
                        <span style={{ fontSize: '0.74rem', color: '#7C18D4', fontWeight: 700 }}>{hwk.classroomType}</span>
                      </td>
                      <td>{hwk.assignedDate}</td>
                      <td>
                        <strong style={{ color: '#9333EA' }}>{hwk.dueDate}</strong>
                      </td>
                      <td>{hwk.assignedStudentCount}</td>
                      <td>
                        <strong style={{ color: '#16A34A' }}>{hwk.submittedCount}</strong>
                      </td>
                      <td>{hwk.pendingSubmissionCount}</td>
                      <td>
                        <strong style={{ color: '#2563EB' }}>{hwk.reviewedCount}</strong>
                      </td>
                      <td>
                        {hwk.status === 'PUBLISHED' && (
                          <span className={`${styles.statusBadge} ${styles.statusPublished}`}>● Published</span>
                        )}
                        {hwk.status === 'DRAFT' && (
                          <span className={`${styles.statusBadge} ${styles.statusDraft}`}>● Draft</span>
                        )}
                        {hwk.status === 'CLOSED' && (
                          <span className={`${styles.statusBadge} ${styles.statusClosed}`}>● Closed</span>
                        )}
                      </td>
                      <td>
                        <div className={styles.actionBtnGroup}>
                          <button
                            type="button"
                            className={`${styles.tableActionBtn} ${styles.btnView}`}
                            onClick={() => setPreviewHomework(hwk)}
                            title="View Homework Details"
                          >
                            View
                          </button>

                          {hwk.status === 'DRAFT' && (
                            <>
                              <button
                                type="button"
                                className={`${styles.tableActionBtn} ${styles.btnReview}`}
                                onClick={() => handlePublishDraft(hwk.id)}
                                title="Publish Draft"
                              >
                                Publish
                              </button>
                              <button
                                type="button"
                                className={`${styles.tableActionBtn} ${styles.btnDeleteDraft}`}
                                onClick={() => handleDeleteDraft(hwk.id)}
                                title="Delete Draft"
                              >
                                Delete
                              </button>
                            </>
                          )}

                          {hwk.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              className={`${styles.tableActionBtn} ${styles.btnCloseSub}`}
                              onClick={() => handleCloseSubmissions(hwk.id)}
                              title="Close Submissions"
                            >
                              Close
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 3: STUDENT SUBMISSIONS (ALL WITH FILTERS)                 */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'submissions' && (
        <div className={styles.contentCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>👥 Student Homework Submissions</h2>
              <p className={styles.sectionSub}>All incoming student coursework solutions across all assigned homework.</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className={styles.filtersBar}>
            <select
              className={styles.filterSelect}
              value={filterClassroom}
              onChange={(e) => setFilterClassroom(e.target.value)}
            >
              <option value="ALL">All Classrooms</option>
              {classrooms.map((c) => (
                <option key={c.classroomId} value={c.classroomId}>
                  {c.classroomName}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={filterHomework}
              onChange={(e) => setFilterHomework(e.target.value)}
            >
              <option value="ALL">All Homework</option>
              {homeworkList.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={filterRevStatus}
              onChange={(e) => setFilterRevStatus(e.target.value)}
            >
              <option value="ALL">All Review Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Reviewed">Reviewed</option>
              <option value="Returned for Correction">Returned for Correction</option>
              <option value="Resubmitted">Resubmitted</option>
            </select>

            <input
              type="text"
              className={styles.filterSearch}
              placeholder="Search by student name, student ID, or homework title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📥</div>
              <h3 className={styles.emptyTitle}>No Submissions Found</h3>
              <p className={styles.emptyDesc}>No student submissions match the selected filter criteria.</p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Student Name &amp; ID</th>
                    <th>Homework Title</th>
                    <th>Classroom &amp; Subject</th>
                    <th>Submitted At</th>
                    <th>Submission Type</th>
                    <th>Submission Status</th>
                    <th>Review Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubmissions.map((s) => (
                    <tr key={s.submissionId}>
                      <td>
                        <div className={styles.titleCell}>{s.studentName}</div>
                        <div className={styles.subText}>{s.studentId}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.homeworkTitle}</div>
                      </td>
                      <td>
                        <div>{s.classroomName}</div>
                        <div className={styles.subText}>{s.subject}</div>
                      </td>
                      <td>
                        <div>{new Date(s.submissionDate).toLocaleDateString()}</div>
                        <div className={styles.subText}>{new Date(s.submissionDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td>
                        <span style={{ textTransform: 'capitalize', fontWeight: 600, color: '#6B21A8' }}>
                          {s.submissionType === 'both' ? 'Text & File' : s.submissionType}
                        </span>
                      </td>
                      <td>
                        {s.isLate ? (
                          <span style={{ color: '#DC2626', fontWeight: 700, fontSize: '0.8rem' }}>⚠️ Late Submitted</span>
                        ) : (
                          <span style={{ color: '#16A34A', fontWeight: 700, fontSize: '0.8rem' }}>On Time</span>
                        )}
                      </td>
                      <td>{renderReviewBadge(s.reviewStatus)}</td>
                      <td>
                        <button
                          type="button"
                          className={`${styles.tableActionBtn} ${styles.btnReview}`}
                          onClick={() => openReviewModal(s)}
                        >
                          {s.reviewStatus === 'Reviewed' ? 'View / Re-Review' : 'Review Submission'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 4: PENDING REVIEW                                         */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'pending' && (
        <div className={styles.contentCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>⏳ Submissions Awaiting Review</h2>
              <p className={styles.sectionSub}>Student homework waiting for your evaluation and constructive feedback.</p>
            </div>
          </div>

          {pendingReviewSubmissions.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🎉</div>
              <h3 className={styles.emptyTitle}>All Caught Up!</h3>
              <p className={styles.emptyDesc}>There are currently no student submissions waiting for review.</p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Student Name &amp; ID</th>
                    <th>Homework Title</th>
                    <th>Classroom</th>
                    <th>Submitted At</th>
                    <th>Submission Type</th>
                    <th>Review Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingReviewSubmissions.map((s) => (
                    <tr key={s.submissionId}>
                      <td>
                        <div className={styles.titleCell}>{s.studentName}</div>
                        <div className={styles.subText}>{s.studentId}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.homeworkTitle}</div>
                        <div className={styles.subText}>{s.subject}</div>
                      </td>
                      <td>{s.classroomName}</td>
                      <td>
                        <div>{new Date(s.submissionDate).toLocaleDateString()}</div>
                        <div className={styles.subText}>{new Date(s.submissionDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td>
                        <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                          {s.submissionType === 'both' ? 'Text & File' : s.submissionType}
                        </span>
                      </td>
                      <td>{renderReviewBadge(s.reviewStatus)}</td>
                      <td>
                        <button
                          type="button"
                          className={`${styles.tableActionBtn} ${styles.btnReview}`}
                          onClick={() => openReviewModal(s)}
                        >
                          Review Now &rarr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 5: REVIEWED HOMEWORK                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'reviewed' && (
        <div className={styles.contentCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>✅ Reviewed Coursework</h2>
              <p className={styles.sectionSub}>Homework submissions already reviewed with constructive feedback provided to the student.</p>
            </div>
          </div>

          {reviewedSubmissions.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📝</div>
              <h3 className={styles.emptyTitle}>No Reviewed Homework Yet</h3>
              <p className={styles.emptyDesc}>When you review student submissions, they will appear here with your feedback.</p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Homework Title</th>
                    <th>Submission Date</th>
                    <th>Reviewed Date</th>
                    <th>Constructive Feedback Preview</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewedSubmissions.map((s) => (
                    <tr key={s.submissionId}>
                      <td>
                        <div className={styles.titleCell}>{s.studentName}</div>
                        <div className={styles.subText}>{s.studentId}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.homeworkTitle}</div>
                        <div className={styles.subText}>{s.classroomName}</div>
                      </td>
                      <td>{new Date(s.submissionDate).toLocaleDateString()}</td>
                      <td>{s.reviewedAt ? new Date(s.reviewedAt).toLocaleDateString() : 'Recently'}</td>
                      <td style={{ maxWidth: '300px' }}>
                        <div
                          style={{
                            fontSize: '0.84rem',
                            color: '#475569',
                            fontStyle: 'italic',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          &ldquo;{s.teacherFeedback || 'Good effort!'}&rdquo;
                        </div>
                      </td>
                      <td>{renderReviewBadge(s.reviewStatus)}</td>
                      <td>
                        <button
                          type="button"
                          className={`${styles.tableActionBtn} ${styles.btnView}`}
                          onClick={() => openReviewModal(s)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 6: RETURNED FOR CORRECTION                                */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'returned' && (
        <div className={styles.contentCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>↩️ Returned for Correction</h2>
              <p className={styles.sectionSub}>Coursework sent back to students with detailed improvement notes for guided revision.</p>
            </div>
          </div>

          {returnedForCorrectionSubmissions.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>👍</div>
              <h3 className={styles.emptyTitle}>No Submissions Returned for Correction</h3>
              <p className={styles.emptyDesc}>Submissions requiring revision will appear here.</p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Student Name &amp; ID</th>
                    <th>Homework Title</th>
                    <th>Classroom</th>
                    <th>Correction Instructions</th>
                    <th>Returned Date</th>
                    <th>Resubmission Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {returnedForCorrectionSubmissions.map((s) => (
                    <tr key={s.submissionId}>
                      <td>
                        <div className={styles.titleCell}>{s.studentName}</div>
                        <div className={styles.subText}>{s.studentId}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.homeworkTitle}</div>
                      </td>
                      <td>{s.classroomName}</td>
                      <td style={{ maxWidth: '280px' }}>
                        <div
                          style={{
                            fontSize: '0.84rem',
                            color: '#C2410C',
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {s.correctionNotes || s.teacherFeedback}
                        </div>
                      </td>
                      <td>{s.reviewedAt ? new Date(s.reviewedAt).toLocaleDateString() : 'Recently'}</td>
                      <td>
                        <span className={`${styles.statusBadge} ${styles.statusCorrection}`}>
                          Awaiting Student Resubmission
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`${styles.tableActionBtn} ${styles.btnView}`}
                          onClick={() => openReviewModal(s)}
                        >
                          Inspect History
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: PREVIEW HOMEWORK (TEACHER VIEW)                        */}
      {/* ───────────────────────────────────────────────────────────── */}
      {previewHomework && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalHeaderTitle}>👁️ Homework Preview</h3>
                <p className={styles.modalHeaderSub}>This is how students will view this homework in their Student Portal</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setPreviewHomework(null)}
              >
                &times;
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.reviewCard}>
                <div className={styles.infoGrid}>
                  <div>
                    <span className={styles.infoLabel}>Homework Title: </span>
                    <span className={styles.infoVal}>{previewHomework.title}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Subject: </span>
                    <span className={styles.infoVal}>{previewHomework.subject}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Classroom: </span>
                    <span className={styles.infoVal}>{previewHomework.classroomName}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Due Date: </span>
                    <span className={styles.infoVal}>{previewHomework.dueDate}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Submission Type: </span>
                    <span className={styles.infoVal}>
                      {previewHomework.submissionType === 'both' ? 'Text & File' : previewHomework.submissionType}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.92rem', color: '#581C87', fontWeight: 800 }}>Description</h4>
                <div className={styles.textAnswerBox}>{previewHomework.description}</div>
              </div>

              {previewHomework.instructions && (
                <div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.92rem', color: '#581C87', fontWeight: 800 }}>Instructions</h4>
                  <div className={styles.textAnswerBox}>{previewHomework.instructions}</div>
                </div>
              )}

              {previewHomework.tasks && (
                <div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.92rem', color: '#581C87', fontWeight: 800 }}>Questions or Tasks</h4>
                  <div className={styles.textAnswerBox}>{previewHomework.tasks}</div>
                </div>
              )}

              {previewHomework.attachments && previewHomework.attachments.length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.92rem', color: '#581C87', fontWeight: 800 }}>Reference Attachments</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {previewHomework.attachments.map((att, i) => (
                      <div key={i} className={styles.fileAttachmentCard}>
                        <div className={styles.fileMeta}>
                          <div className={styles.fileIconBadge}>📄</div>
                          <div>
                            <div className={styles.fileNameText}>{att.name}</div>
                            <div className={styles.fileSizeText}>
                              {att.fileType} &bull; {(att.fileSize / 1024).toFixed(1)} KB
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setPreviewHomework(null)}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: REVIEW STUDENT SUBMISSION (STRICTLY NO MARKS)          */}
      {/* ───────────────────────────────────────────────────────────── */}
      {reviewModalSubmission && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalHeaderTitle}>🔍 Review Student Coursework</h3>
                <p className={styles.modalHeaderSub}>Inspect submitted answers, evaluate student work, and provide constructive feedback.</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setReviewModalSubmission(null)}
              >
                &times;
              </button>
            </div>

            <div className={styles.modalBody}>
              {/* Student Metadata Card */}
              <div className={styles.reviewCard}>
                <h4 className={styles.reviewCardTitle}>👤 Student Information</h4>
                <div className={styles.infoGrid}>
                  <div>
                    <span className={styles.infoLabel}>Student Name: </span>
                    <span className={styles.infoVal}>{reviewModalSubmission.studentName}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Student ID: </span>
                    <span className={styles.infoVal}>{reviewModalSubmission.studentId}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Classroom: </span>
                    <span className={styles.infoVal}>{reviewModalSubmission.classroomName}</span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Submitted At: </span>
                    <span className={styles.infoVal}>
                      {new Date(reviewModalSubmission.submissionDate).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Submission Status: </span>
                    <span className={styles.infoVal}>
                      {reviewModalSubmission.isLate ? '⚠️ Late Submitted' : '✓ On Time'}
                    </span>
                  </div>
                  <div>
                    <span className={styles.infoLabel}>Current Review Status: </span>
                    <span>{renderReviewBadge(reviewModalSubmission.reviewStatus)}</span>
                  </div>
                </div>
              </div>

              {/* Homework Questions / Instructions Reference */}
              <div className={styles.reviewCard}>
                <h4 className={styles.reviewCardTitle}>📋 Homework Reference &bull; {reviewModalSubmission.homeworkTitle}</h4>
                {reviewModalSubmission.instructions && (
                  <p style={{ margin: '0 0 6px 0', fontSize: '0.84rem', color: '#475569' }}>
                    <strong>Instructions:</strong> {reviewModalSubmission.instructions}
                  </p>
                )}
                {reviewModalSubmission.tasks && (
                  <div style={{ background: '#FAF5FF', padding: '10px 12px', borderRadius: '6px', fontSize: '0.86rem', color: '#581C87' }}>
                    <strong>Tasks / Questions:</strong>
                    <div style={{ whiteSpace: 'pre-wrap', marginTop: '4px' }}>{reviewModalSubmission.tasks}</div>
                  </div>
                )}
              </div>

              {/* Student's Submitted Content */}
              <div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.92rem', color: '#581C87', fontWeight: 800 }}>
                  📝 Student Solution Content
                </h4>

                {/* Text Answer */}
                {reviewModalSubmission.answerText && (
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Written Answer:</div>
                    <div className={styles.textAnswerBox}>{reviewModalSubmission.answerText}</div>
                  </div>
                )}

                {/* Uploaded File */}
                {(reviewModalSubmission.submittedFile || reviewModalSubmission.fileUrl) && (
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Uploaded Submission File:</div>
                    <div className={styles.fileAttachmentCard}>
                      <div className={styles.fileMeta}>
                        <div className={styles.fileIconBadge}>📄</div>
                        <div>
                          <div className={styles.fileNameText}>
                            {reviewModalSubmission.submittedFile || 'Submitted_Document.pdf'}
                          </div>
                          <div className={styles.fileSizeText}>
                            {reviewModalSubmission.fileType || 'PDF'} Document
                          </div>
                        </div>
                      </div>

                      <div className={styles.fileActions}>
                        {reviewModalSubmission.fileUrl && (
                          <>
                            <a
                              href={resolveBackendUrl(reviewModalSubmission.fileUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`${styles.tableActionBtn} ${styles.btnView}`}
                            >
                              👁️ Preview File
                            </a>
                            <a
                              href={resolveBackendUrl(reviewModalSubmission.fileUrl)}
                              download
                              className={`${styles.tableActionBtn} ${styles.btnPrimary}`}
                            >
                              ⬇️ Download File
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {!reviewModalSubmission.answerText && !reviewModalSubmission.submittedFile && !reviewModalSubmission.fileUrl && (
                  <p style={{ fontStyle: 'italic', color: '#94A3B8', fontSize: '0.88rem' }}>No written solution or file attached with this submission.</p>
                )}
              </div>

              {/* Submission History (if resubmitted) */}
              {reviewModalSubmission.history && reviewModalSubmission.history.length > 0 && (
                <div className={styles.historyAccordion}>
                  <div
                    className={styles.historyHeader}
                    onClick={() => setShowHistoryAccordion(!showHistoryAccordion)}
                  >
                    <span>📜 Previous Submission Versions &amp; History ({reviewModalSubmission.history.length})</span>
                    <span>{showHistoryAccordion ? '▲ Hide' : '▼ View History'}</span>
                  </div>
                  {showHistoryAccordion && (
                    <div className={styles.historyBody}>
                      {reviewModalSubmission.history.map((h, idx) => (
                        <div key={idx} style={{ padding: '8px 10px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#581C87' }}>
                            <span>Version {h.version || idx + 1}</span>
                            <span>{new Date(h.submittedAt).toLocaleDateString()}</span>
                          </div>
                          {h.answerText && <div style={{ marginTop: '4px', fontSize: '0.82rem' }}>{h.answerText}</div>}
                          {h.teacherFeedback && (
                            <div style={{ marginTop: '4px', fontStyle: 'italic', color: '#475569' }}>
                              Teacher Feedback: &ldquo;{h.teacherFeedback}&rdquo;
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Constructive Teacher Feedback (STRICTLY NO MARKS) */}
              <div className={styles.reviewCard} style={{ background: '#FAF5FF', borderColor: '#DDD6FE' }}>
                <h4 className={styles.reviewCardTitle} style={{ color: '#581C87' }}>
                  💬 Constructive Teacher Feedback (No Marks or Grading)
                </h4>
                <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '0 0 8px 0' }}>
                  Provide actionable feedback to celebrate understanding, clarify mistakes, and guide student development.
                </p>

                <textarea
                  className={styles.formTextarea}
                  style={{ minHeight: '100px', borderColor: '#C084FC' }}
                  placeholder="e.g. Excellent implementation of the reversal logic. Your edge case handling for single-node lists is correct. Try analyzing whether an in-place traversal would reduce overhead further."
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                />

                <div style={{ marginTop: '12px' }}>
                  <label className={styles.formLabel} style={{ color: '#C2410C' }}>
                    Optional / Correction Instructions (Required if returning for correction)
                  </label>
                  <input
                    type="text"
                    className={styles.formInput}
                    placeholder="e.g. Please handle the null pointer exception when head is null and re-upload your solution."
                    value={correctionNotesInput}
                    onChange={(e) => setCorrectionNotesInput(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setReviewModalSubmission(null)}
                disabled={submittingReview}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.btnReturnCorrection}
                onClick={() => handleReviewAction('RETURN_FOR_CORRECTION')}
                disabled={submittingReview}
              >
                ↩️ Return for Correction
              </button>

              <button
                type="button"
                className={styles.btnMarkReviewed}
                onClick={() => handleReviewAction('REVIEW')}
                disabled={submittingReview}
              >
                {submittingReview ? 'Saving...' : '✓ Mark as Reviewed & Send Feedback'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherHomeworkPage;
