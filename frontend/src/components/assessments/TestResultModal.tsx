import React, { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import styles from './TestResultModal.module.css';

interface TestResultModalProps {
  testId: string;
  onClose: () => void;
}

export const TestResultModal: React.FC<TestResultModalProps> = ({ testId, onClose }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResult = async () => {
      setLoading(true);
      try {
        const res = await studentService.getAssessmentResult(testId);
        setData(res);
      } catch (err) {
        console.error('Failed to load result:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [testId]);

  if (loading) {
    return (
      <div className={styles.overlay}>
        <div style={{ background: '#FFFFFF', padding: '32px', borderRadius: '16px', color: '#1E293B' }}>
          Loading certified assessment performance...
        </div>
      </div>
    );
  }

  const test = data?.assessment;
  const sub = data?.submission;

  if (!sub) {
    return (
      <div className={styles.overlay} onClick={onClose}>
        <div className={styles.modalBox} onClick={(e) => e.stopPropagation()} style={{ padding: '32px', textAlign: 'center' }}>
          <h3>No Submission Record Found</h3>
          <p style={{ color: '#64748B' }}>This test has not yet been submitted or evaluated.</p>
          <button type="button" onClick={onClose} style={{ marginTop: '16px', padding: '8px 16px', borderRadius: '8px', background: '#7C18D4', color: '#FFF', border: 'none', cursor: 'pointer' }}>
            Close
          </button>
        </div>
      </div>
    );
  }

  const isGraded = sub.status === 'GRADED';
  const isPending = sub.status === 'PENDING_EVALUATION';

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B' }}>
              📊 Assessment Evaluation & Answer Review
            </h3>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.82rem', color: '#6B21A8' }}>
              {test?.title || sub.assessmentTitle} • 📚 {test?.subject || sub.subject}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', fontSize: '1.6rem', color: '#64748B', cursor: 'pointer' }}
          >
            &times;
          </button>
        </div>

        {/* Score Banner */}
        <div className={styles.scoreBanner}>
          <div>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#7C18D4', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isGraded ? 'Official Academic Result' : 'Preliminary Evaluation'}
            </span>
            <div className={styles.bigScore}>
              {sub.score} <span style={{ fontSize: '1.3rem', color: '#64748B', fontWeight: 600 }}>/ {sub.totalMarks}</span>
              <span style={{ fontSize: '1.15rem', marginLeft: '12px', color: '#7C18D4' }}>
                ({sub.percentage}%)
              </span>
            </div>
          </div>

          <div>
            <span
              style={{
                fontSize: '0.82rem',
                fontWeight: 800,
                padding: '6px 14px',
                borderRadius: '9999px',
                background: isGraded ? '#ECFDF5' : '#FEF3C7',
                color: isGraded ? '#047857' : '#B45309',
                border: isGraded ? '1px solid #A7F3D0' : '1px solid #FDE68A',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isGraded ? '✓ Graded & Verified' : '⏳ Descriptive Evaluation Pending'}
            </span>
          </div>
        </div>

        {/* KPI Row */}
        <div className={styles.kpiRow}>
          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Correct Answers</span>
            <span className={styles.kpiVal} style={{ color: '#059669' }}>
              {sub.correctAnswers || 0}
            </span>
          </div>

          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Incorrect Answers</span>
            <span className={styles.kpiVal} style={{ color: '#DC2626' }}>
              {sub.incorrectAnswers || 0}
            </span>
          </div>

          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Unanswered</span>
            <span className={styles.kpiVal} style={{ color: '#64748B' }}>
              {sub.unanswered || 0}
            </span>
          </div>

          <div className={styles.kpiCard}>
            <span className={styles.kpiLabel}>Time Spent</span>
            <span className={styles.kpiVal} style={{ color: '#7C18D4' }}>
              {sub.timeTakenMinutes || 15} mins
            </span>
          </div>
        </div>

        {/* Teacher Feedback Banner */}
        {sub.teacherFeedback && (
          <div style={{ padding: '14px 28px', background: '#FAF5FF', borderBottom: '1px solid #E9D5FF', fontSize: '0.85rem' }}>
            <strong style={{ color: '#6D28D9' }}>👩‍🏫 Instructor Feedback:</strong>
            <p style={{ margin: '4px 0 0 0', color: '#4C1D95', fontStyle: 'italic' }}>
              &ldquo;{sub.teacherFeedback}&rdquo;
            </p>
          </div>
        )}

        {/* Detailed Question Review List */}
        <div className={styles.scrollArea}>
          <h4 style={{ margin: '0 0 4px 0', fontSize: '0.92rem', fontWeight: 800, color: '#334155' }}>
            Question-by-Question Breakdown
          </h4>

          {(sub.questionBreakdown || []).map((qb: any, i: number) => {
            let cardClass = styles.qReviewCard;
            if (qb.isDescriptive && qb.needsManualEvaluation) {
              cardClass += ` ${styles.qReviewPending}`;
            } else if (qb.isCorrect) {
              cardClass += ` ${styles.qReviewCorrect}`;
            } else {
              cardClass += ` ${styles.qReviewIncorrect}`;
            }

            return (
              <div key={qb.questionId || i} className={cardClass}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    Question {i + 1} ({qb.questionType || 'MCQ'})
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: qb.isCorrect ? '#059669' : (qb.needsManualEvaluation ? '#D97706' : '#DC2626') }}>
                    {qb.needsManualEvaluation
                      ? `⏳ Pending Review (Max ${qb.maxMarks} Marks)`
                      : `${qb.marksAwarded} / ${qb.maxMarks} Marks`}
                  </span>
                </div>

                <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.4 }}>
                  {qb.questionText}
                </div>

                {/* Student Answer */}
                <div style={{ fontSize: '0.86rem', background: '#F8FAFC', padding: '10px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <span style={{ color: '#64748B', fontWeight: 600 }}>Your Answer: </span>
                  <strong style={{ color: qb.isCorrect ? '#059669' : (qb.needsManualEvaluation ? '#B45309' : '#DC2626') }}>
                    {qb.studentAnswer !== null && qb.studentAnswer !== undefined
                      ? (Array.isArray(qb.studentAnswer) ? qb.studentAnswer.join(', ') : String(qb.studentAnswer))
                      : 'None (Unanswered)'}
                  </strong>
                </div>

                {/* Correct Answer for objective questions */}
                {!qb.isDescriptive && (
                  <div style={{ fontSize: '0.86rem', color: '#059669', fontWeight: 600 }}>
                    ✓ Authorized Key: {Array.isArray(qb.correctAnswer) ? qb.correctAnswer.join(', ') : String(qb.correctAnswer)}
                  </div>
                )}

                {/* Teacher Comment for descriptive */}
                {qb.teacherComment && (
                  <div style={{ fontSize: '0.84rem', color: '#6D28D9', background: '#FAF5FF', padding: '8px 12px', borderRadius: '6px' }}>
                    💬 Evaluator Comment: {qb.teacherComment}
                  </div>
                )}

                {/* Explanation */}
                {qb.explanation && (
                  <div style={{ fontSize: '0.82rem', color: '#475569', background: '#F1F5F9', padding: '8px 12px', borderRadius: '6px' }}>
                    💡 Explanation: {qb.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className={styles.modalFooter}>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#7C18D4',
              color: '#FFFFFF',
              border: 'none',
              padding: '9px 24px',
              borderRadius: '8px',
              fontWeight: 800,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
