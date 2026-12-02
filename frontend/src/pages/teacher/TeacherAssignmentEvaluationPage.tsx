import React, { useState, useEffect, useMemo } from 'react';
import teacherAssignmentEvaluationService, {
  AssignmentSubmissionItem,
  EvaluationSummary,
} from '../../services/teacherAssignmentEvaluationService';
import { resolveBackendUrl } from '../../services/api';
import styles from './TeacherAssignmentEvaluationPage.module.css';

export const TeacherAssignmentEvaluationPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionItem[]>([]);
  const [summary, setSummary] = useState<EvaluationSummary>({
    totalSubmissions: 0,
    pendingEvaluations: 0,
    evaluated: 0,
    returnedForCorrection: 0,
  });

  // Filters & search
  const [search, setSearch] = useState('');
  const [classroomFilter, setClassroomFilter] = useState('ALL');
  const [evalFilter, setEvalFilter] = useState('ALL');
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState('ALL');

  // Modal evaluation state
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmissionItem | null>(null);
  const [marksInput, setMarksInput] = useState<number | string>('');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  // Status alerts
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      const res = await teacherAssignmentEvaluationService.getSubmissions();
      if (res && res.success) {
        setSubmissions(res.submissions || []);
        if (res.summary) {
          setSummary({
            totalSubmissions: res.summary.totalSubmissions || 0,
            pendingEvaluations: res.summary.pendingEvaluations || 0,
            evaluated: res.summary.evaluatedSubmissions ?? res.summary.evaluated ?? 0,
            returnedForCorrection: res.summary.returnedForCorrection || 0,
          });
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load assignment submissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  // Distinct classrooms for filtering
  const distinctClassrooms = useMemo(() => {
    const map = new Map<string, string>();
    submissions.forEach((s) => {
      if (s.classroomId && !map.has(s.classroomId)) {
        map.set(s.classroomId, s.classroomName || 'Classroom');
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [submissions]);

  // Open Evaluation Modal
  const handleOpenEvaluationModal = (item: AssignmentSubmissionItem) => {
    setSelectedSubmission(item);
    setMarksInput(item.marksObtained !== null && item.marksObtained !== undefined ? item.marksObtained : '');
    setFeedbackInput(item.feedback || '');
    setErrorMessage(null);
  };

  const handleCloseModal = () => {
    setSelectedSubmission(null);
    setMarksInput('');
    setFeedbackInput('');
  };

  // Perform Evaluation Action
  const handlePerformEvaluation = async (action: 'EVALUATE' | 'RETURN_FOR_CORRECTION') => {
    if (!selectedSubmission) return;

    const parsedMarks = Number(marksInput);
    if (action === 'EVALUATE') {
      if (isNaN(parsedMarks) || marksInput === '') {
        setErrorMessage('Please enter valid marks obtained.');
        return;
      }
      if (parsedMarks < 0 || parsedMarks > selectedSubmission.maxMarks) {
        setErrorMessage(
          `Marks must be between 0 and maximum marks (${selectedSubmission.maxMarks}).`
        );
        return;
      }
    }

    try {
      setSubmittingAction(true);
      setErrorMessage(null);

      await teacherAssignmentEvaluationService.evaluateSubmission({
        assignmentId: selectedSubmission.assignmentId,
        submissionId: selectedSubmission.submissionId,
        studentId: selectedSubmission.studentId,
        marksObtained: isNaN(parsedMarks) ? 0 : parsedMarks,
        maxMarks: selectedSubmission.maxMarks,
        feedback: feedbackInput.trim(),
        action,
      });

      const actionText =
        action === 'EVALUATE'
          ? `Result published successfully for ${selectedSubmission.studentName} (${parsedMarks}/${selectedSubmission.maxMarks}).`
          : `Assignment returned for correction to ${selectedSubmission.studentName}.`;

      setSuccessMessage(actionText);
      handleCloseModal();
      await loadSubmissions();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit evaluation.');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Filtered list
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const q = search.toLowerCase();
      const matchesSearch =
        search === '' ||
        s.studentName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.assignmentTitle.toLowerCase().includes(q) ||
        (s.assignmentSubject || s.subject || '').toLowerCase().includes(q);

      const matchesClass = classroomFilter === 'ALL' || s.classroomId === classroomFilter;
      const matchesEval = evalFilter === 'ALL' || s.evaluationStatus === evalFilter;
      const matchesStatus =
        submissionStatusFilter === 'ALL' || s.submissionStatus === submissionStatusFilter;

      return matchesSearch && matchesClass && matchesEval && matchesStatus;
    });
  }, [submissions, search, classroomFilter, evalFilter, submissionStatusFilter]);

  const getInitials = (name: string) => {
    return (name || 'S')
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className={styles.pageContainer}>
      {/* 1. HEADER */}
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Assignment Evaluation</h1>
        <p className={styles.pageDesc}>
          Review submitted student assignments, evaluate performance, assign marks, and provide constructive feedback.
          Results and notifications are synchronized directly to enrolled students.
        </p>
      </div>

      {/* 2. 4 KPI SUMMARY CARDS */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconPurple}`}>📝</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiValue}>{summary.totalSubmissions}</div>
            <div className={styles.kpiLabel}>Total Submissions</div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconYellow}`}>⏳</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiValue} style={{ color: '#D97706' }}>
              {summary.pendingEvaluations}
            </div>
            <div className={styles.kpiLabel}>Pending Evaluations</div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>✓</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiValue} style={{ color: '#059669' }}>
              {summary.evaluated}
            </div>
            <div className={styles.kpiLabel}>Evaluated &amp; Published</div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>↩️</div>
          <div className={styles.kpiContent}>
            <div className={styles.kpiValue} style={{ color: '#EA580C' }}>
              {summary.returnedForCorrection}
            </div>
            <div className={styles.kpiLabel}>Returned for Correction</div>
          </div>
        </div>
      </div>

      {/* ALERTS */}
      {successMessage && (
        <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', color: '#065F46', padding: '12px 18px', borderRadius: '10px', marginBottom: '20px', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>✓ {successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {errorMessage && !selectedSubmission && (
        <div style={{ background: '#FEF2F2', border: '1.5px solid #FECACA', color: '#991B1B', padding: '12px 18px', borderRadius: '10px', marginBottom: '20px', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>⚠ {errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. SUBMISSIONS TABLE CARD */}
      <div className={styles.tableCard}>
        <div className={styles.tableToolbar}>
          <h2 className={styles.toolbarTitle}>
            <span>📋</span>
            <span>Student Submissions ({filteredSubmissions.length})</span>
          </h2>

          <div className={styles.toolbarFilters}>
            {/* Search */}
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search student or assignment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {/* Classroom Filter */}
            <select
              className={styles.filterSelect}
              value={classroomFilter}
              onChange={(e) => setClassroomFilter(e.target.value)}
            >
              <option value="ALL">All Classrooms</option>
              {distinctClassrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Evaluation Status Filter */}
            <select
              className={styles.filterSelect}
              value={evalFilter}
              onChange={(e) => setEvalFilter(e.target.value)}
            >
              <option value="ALL">All Evaluation Statuses</option>
              <option value="Pending Evaluation">Pending Evaluation</option>
              <option value="Evaluated">Evaluated</option>
              <option value="Returned for Correction">Returned for Correction</option>
            </select>

            {/* Submission Status Filter */}
            <select
              className={styles.filterSelect}
              value={submissionStatusFilter}
              onChange={(e) => setSubmissionStatusFilter(e.target.value)}
            >
              <option value="ALL">All Submission States</option>
              <option value="Submitted">Submitted</option>
              <option value="Late Submitted">Late Submitted</option>
            </select>
          </div>
        </div>

        {filteredSubmissions.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📭</div>
            <h3 className={styles.emptyTitle}>
              {submissions.length === 0 ? 'No Assignment Submissions Yet' : 'No Submissions Match Filters'}
            </h3>
            <p className={styles.emptyDesc}>
              {submissions.length === 0
                ? 'Student assignment responses will appear here as soon as they submit their work.'
                : 'Try adjusting your search keywords or filter criteria to see student records.'}
            </p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.submissionsTable}>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Student ID</th>
                  <th>Assignment Title</th>
                  <th>Classroom</th>
                  <th>Subject</th>
                  <th>Submission Date</th>
                  <th>Submission Status</th>
                  <th>Marks</th>
                  <th>Evaluation Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((item) => (
                  <tr key={item.submissionId}>
                    <td>
                      <div className={styles.studentCell}>
                        <div className={styles.studentAvatar}>
                          {getInitials(item.studentName)}
                        </div>
                        <div className={styles.studentMeta}>
                          <span className={styles.studentName}>{item.studentName}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={styles.studentId}>{item.studentId}</span>
                    </td>
                    <td>
                      <strong>{item.assignmentTitle}</strong>
                    </td>
                    <td>
                      <div>
                        <span>{item.classroomName || 'Classroom'}</span>
                        <div>
                          <span
                            className={`${styles.classroomBadge} ${
                              item.classroomType === 'PRIVATE' ? styles.badgePrivate : styles.badgePublic
                            }`}
                          >
                            {item.classroomType === 'PRIVATE' ? '🔒 Private' : '🏛️ Public'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{item.assignmentSubject}</td>
                    <td>
                      <div>
                        <span>
                          {item.submissionDate
                            ? new Date(item.submissionDate).toLocaleDateString()
                            : 'N/A'}
                        </span>
                        {item.isLate && (
                          <div style={{ color: '#B45309', fontSize: '0.72rem', fontWeight: 700 }}>
                            (Late)
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`${styles.submissionStatusBadge} ${
                          item.submissionStatus === 'Late Submitted'
                            ? styles.statusLate
                            : styles.statusSubmitted
                        }`}
                      >
                        {item.submissionStatus}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`${styles.marksDisplay} ${
                          item.evaluationStatus === 'Evaluated'
                            ? styles.marksEvaluated
                            : styles.marksPending
                        }`}
                      >
                        {item.marksObtained !== null && item.marksObtained !== undefined
                          ? `${item.marksObtained} / ${item.maxMarks}`
                          : `-- / ${item.maxMarks}`}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`${styles.evalStatusBadge} ${
                          item.evaluationStatus === 'Evaluated'
                            ? styles.evalEvaluated
                            : item.evaluationStatus === 'Returned for Correction'
                            ? styles.evalReturned
                            : styles.evalPending
                        }`}
                      >
                        {item.evaluationStatus === 'Evaluated' && '✓ '}
                        {item.evaluationStatus === 'Pending Evaluation' && '⏳ '}
                        {item.evaluationStatus === 'Returned for Correction' && '↩ '}
                        {item.evaluationStatus}
                      </span>
                    </td>
                    <td>
                      {item.evaluationStatus === 'Pending Evaluation' ? (
                        <button
                          type="button"
                          className={styles.btnEvaluate}
                          onClick={() => handleOpenEvaluationModal(item)}
                        >
                          <span>Evaluate</span>
                          <span>&rarr;</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.btnReview}
                          onClick={() => handleOpenEvaluationModal(item)}
                        >
                          <span>Review</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. EVALUATION MODAL */}
      {selectedSubmission && (
        <div className={styles.modalOverlay} onClick={handleCloseModal}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleWrap}>
                <span style={{ fontSize: '1.4rem' }}>📝</span>
                <div>
                  <h2 className={styles.modalTitle}>Evaluate Assignment Submission</h2>
                  <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                    {selectedSubmission.assignmentTitle} &bull; {selectedSubmission.assignmentSubject}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={handleCloseModal}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className={styles.modalBody}>
              {/* Error in modal */}
              {errorMessage && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                  ⚠ {errorMessage}
                </div>
              )}

              {/* Student & Class Info Box */}
              <div className={styles.infoBox}>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Student Name</span>
                  <span className={styles.infoValue}>{selectedSubmission.studentName}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Student ID</span>
                  <span className={styles.infoValue}>{selectedSubmission.studentId}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Classroom</span>
                  <span className={styles.infoValue}>
                    {selectedSubmission.classroomName} ({selectedSubmission.classroomType})
                  </span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Submission Status</span>
                  <span className={styles.infoValue}>
                    {selectedSubmission.submissionStatus} (
                    {new Date(selectedSubmission.submissionDate).toLocaleDateString()})
                  </span>
                </div>
              </div>

              {/* Instructions if present */}
              {selectedSubmission.assignmentInstructions && (
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '12px 14px', fontSize: '0.85rem' }}>
                  <strong style={{ color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Assignment Instructions:
                  </strong>
                  <p style={{ margin: 0, color: '#334155', lineHeight: 1.4 }}>
                    {selectedSubmission.assignmentInstructions}
                  </p>
                </div>
              )}

              {/* Student Submitted Answer / Files */}
              <div className={styles.submissionPreviewBox}>
                <h4 className={styles.previewHeading}>
                  <span>📄</span>
                  <span>Submitted Work &amp; Attachments</span>
                </h4>

                {selectedSubmission.content ? (
                  <div className={styles.submissionText}>
                    {selectedSubmission.content}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748B', fontStyle: 'italic' }}>
                    No written text provided. Please inspect attached file below.
                  </p>
                )}

                {selectedSubmission.fileUrl && (
                  <div className={styles.attachedFileWrap}>
                    <div className={styles.attachedFileMeta}>
                      <span>📎</span>
                      <span>{selectedSubmission.fileName || 'Assignment Submission File'}</span>
                    </div>
                    <a
                      href={resolveBackendUrl(selectedSubmission.fileUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnDownloadAttachment}
                    >
                      <span>Preview / Download</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Grading & Feedback inputs */}
              <div className={styles.evaluationForm}>
                <div className={styles.marksInputGrid}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      Marks Obtained (Max: {selectedSubmission.maxMarks})
                    </label>
                    <input
                      type="number"
                      className={styles.formInput}
                      placeholder={`0 - ${selectedSubmission.maxMarks}`}
                      min={0}
                      max={selectedSubmission.maxMarks}
                      value={marksInput}
                      onChange={(e) => setMarksInput(e.target.value)}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Current Evaluation Status</label>
                    <div style={{ paddingTop: '8px' }}>
                      <span
                        className={`${styles.evalStatusBadge} ${
                          selectedSubmission.evaluationStatus === 'Evaluated'
                            ? styles.evalEvaluated
                            : selectedSubmission.evaluationStatus === 'Returned for Correction'
                            ? styles.evalReturned
                            : styles.evalPending
                        }`}
                      >
                        {selectedSubmission.evaluationStatus}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Teacher Feedback &amp; Suggestions</label>
                  <textarea
                    className={styles.formTextarea}
                    placeholder="Enter constructive remarks, suggestions for improvement, or corrections needed..."
                    value={feedbackInput}
                    onChange={(e) => setFeedbackInput(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.btnCancel}
                onClick={handleCloseModal}
                disabled={submittingAction}
              >
                Cancel
              </button>

              <div className={styles.modalActionGroup}>
                <button
                  type="button"
                  className={styles.btnReturn}
                  onClick={() => handlePerformEvaluation('RETURN_FOR_CORRECTION')}
                  disabled={submittingAction}
                  title="Return assignment to student with feedback for revision"
                >
                  <span>↩ Return for Correction</span>
                </button>

                <button
                  type="button"
                  className={styles.btnPublish}
                  onClick={() => handlePerformEvaluation('EVALUATE')}
                  disabled={submittingAction || marksInput === ''}
                >
                  <span>{submittingAction ? 'Publishing...' : 'Evaluate & Publish Result'}</span>
                  <span>&rarr;</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAssignmentEvaluationPage;
