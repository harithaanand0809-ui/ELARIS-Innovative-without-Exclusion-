import React, { useState, useEffect, useRef } from 'react';
import { studentService } from '../../services/studentService';
import styles from './TestTakingModal.module.css';

interface TestTakingModalProps {
  testId: string;
  onClose: () => void;
  onSubmitted: (submission: any) => void;
}

export const TestTakingModal: React.FC<TestTakingModalProps> = ({
  testId,
  onClose,
  onSubmitted,
}) => {
  const [test, setTest] = useState<any>(null);
  const [attempt, setAttempt] = useState<any>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [markedForReview, setMarkedForReview] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(1800);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const timerRef = useRef<any>(null);

  // Initialize test session
  useEffect(() => {
    const initSession = async () => {
      setLoading(true);
      try {
        const data = await studentService.startAssessment(testId);
        setTest(data.assessment);
        setAttempt(data.attempt);
        setRemainingSeconds(data.remainingSeconds || (data.assessment.durationMinutes || 30) * 60);
        if (data.attempt?.answers) {
          setAnswers(data.attempt.answers);
        }
        if (data.attempt?.markedForReview) {
          setMarkedForReview(data.attempt.markedForReview);
        }
      } catch (err: any) {
        setError(err.response?.data?.error || err.message || 'Failed to start assessment.');
      } finally {
        setLoading(false);
      }
    };

    initSession();
  }, [testId]);

  // Countdown Timer
  useEffect(() => {
    if (loading || submitting || remainingSeconds <= 0) return;

    timerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [loading, submitting, remainingSeconds]);

  // Periodic Auto-Save to Backend every 20 seconds
  useEffect(() => {
    if (loading || submitting || !test) return;

    const saveInterval = setInterval(() => {
      studentService.updateAssessmentAttempt(testId, answers, markedForReview).catch(() => {});
    }, 20000);

    return () => clearInterval(saveInterval);
  }, [testId, answers, markedForReview, loading, submitting, test]);

  const handleAutoSubmit = async () => {
    alert('Time has expired! Your answers are being submitted automatically.');
    await executeSubmission();
  };

  const handleAnswerChange = (qId: string, val: any) => {
    const updated = { ...answers, [qId]: val };
    setAnswers(updated);
    // Background sync
    studentService.updateAssessmentAttempt(testId, updated, markedForReview).catch(() => {});
  };

  const toggleReview = (qId: string) => {
    const isMarked = markedForReview.includes(qId);
    const updated = isMarked
      ? markedForReview.filter((id) => id !== qId)
      : [...markedForReview, qId];
    setMarkedForReview(updated);
    studentService.updateAssessmentAttempt(testId, answers, updated).catch(() => {});
  };

  const clearAnswer = (qId: string) => {
    const updated = { ...answers };
    delete updated[qId];
    setAnswers(updated);
    studentService.updateAssessmentAttempt(testId, updated, markedForReview).catch(() => {});
  };

  const executeSubmission = async () => {
    setSubmitting(true);
    try {
      const res = await studentService.submitAssessment(testId, answers);
      onSubmitted(res.submission);
    } catch (err: any) {
      alert('Failed to submit assessment: ' + (err.response?.data?.error || err.message));
      setSubmitting(false);
    }
  };

  const handleConfirmSubmit = () => {
    const questions = test?.questions || [];
    const answeredCount = Object.keys(answers).filter((k) => answers[k] !== undefined && answers[k] !== '').length;
    const unansweredCount = questions.length - answeredCount;

    let confirmMsg = `Are you sure you want to submit your assessment?`;
    if (unansweredCount > 0) {
      confirmMsg += `\n\nYou have ${unansweredCount} unanswered question(s).`;
    }
    if (markedForReview.length > 0) {
      confirmMsg += `\nYou have ${markedForReview.length} question(s) marked for review.`;
    }

    if (window.confirm(confirmMsg)) {
      executeSubmission();
    }
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className={styles.testOverlay}>
        <div style={{ margin: 'auto', textAlign: 'center', color: '#FFFFFF' }}>
          <h3>Preparing synchronized assessment environment...</h3>
          <p style={{ color: '#94A3B8' }}>Restoring timing and answer persistence from server</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.testOverlay}>
        <div style={{ margin: 'auto', maxWidth: '480px', background: '#FFFFFF', padding: '32px', borderRadius: '16px', textAlign: 'center' }}>
          <h3 style={{ color: '#DC2626', margin: '0 0 12px 0' }}>Unable to Access Test</h3>
          <p style={{ color: '#475569', fontSize: '0.95rem' }}>{error}</p>
          <button
            type="button"
            className={styles.submitBtn}
            style={{ marginTop: '16px' }}
            onClick={onClose}
          >
            Return to Assessment Hub
          </button>
        </div>
      </div>
    );
  }

  const questions = test?.questions || [];
  const currentQ = questions[currentIdx];
  const isLastQ = currentIdx === questions.length - 1;
  const isFirstQ = currentIdx === 0;

  return (
    <div className={styles.testOverlay}>
      {/* Top Sticky Header */}
      <div className={styles.topBar}>
        <div className={styles.topBarLeft}>
          <span style={{ fontSize: '1.6rem' }}>📝</span>
          <div>
            <h3 className={styles.testHeaderTitle}>{test.title}</h3>
            <p className={styles.testHeaderMeta}>
              📚 {test.subject} • 👩‍🏫 {test.teacherName} • 🎯 {test.totalMarks} Marks
            </p>
          </div>
        </div>

        {/* Center Countdown Timer */}
        <div className={`${styles.timerBox} ${remainingSeconds < 300 ? styles.timerUrgent : ''}`}>
          <span>⏱️</span>
          <span>{formatTimer(remainingSeconds)}</span>
        </div>

        <div className={styles.topBarRight}>
          <button
            type="button"
            className={styles.submitBtn}
            onClick={handleConfirmSubmit}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Test →'}
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className={styles.mainLayout}>
        {/* Left Question Navigator */}
        <div className={styles.sidebar}>
          <h4 className={styles.paletteTitle}>Question Navigator</h4>

          <div className={styles.legendGrid}>
            <div className={styles.legendItem}>
              <div className={styles.legendDot} style={{ background: '#7C18D4' }}></div>
              <span>Answered</span>
            </div>
            <div className={styles.legendItem}>
              <div className={styles.legendDot} style={{ background: '#F59E0B' }}></div>
              <span>Review (🚩)</span>
            </div>
            <div className={styles.legendItem}>
              <div className={styles.legendDot} style={{ background: '#CBD5E1' }}></div>
              <span>Unanswered</span>
            </div>
            <div className={styles.legendItem}>
              <div className={styles.legendDot} style={{ border: '2px solid #7C18D4', background: '#FFFFFF' }}></div>
              <span>Current</span>
            </div>
          </div>

          <div className={styles.paletteGrid}>
            {questions.map((q: any, i: number) => {
              const isAnswered = answers[q.id] !== undefined && answers[q.id] !== '';
              const isReview = markedForReview.includes(q.id);
              const isActive = currentIdx === i;

              let btnClass = styles.paletteBtn;
              if (isActive) btnClass += ` ${styles.paletteActive}`;
              if (isReview) {
                btnClass += ` ${styles.paletteReview}`;
              } else if (isAnswered) {
                btnClass += ` ${styles.paletteAnswered}`;
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  className={btnClass}
                  onClick={() => setCurrentIdx(i)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 'auto', background: '#F8FAFC', padding: '12px', borderRadius: '10px', fontSize: '0.78rem', color: '#64748B' }}>
            💡 Your responses are automatically saved on the server. You can safely refresh or navigate.
          </div>
        </div>

        {/* Center Question View */}
        <div className={styles.contentArea}>
          {currentQ && (
            <div className={styles.questionCard}>
              {/* Question Metadata */}
              <div className={styles.qMetaRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className={styles.qBadge}>Question {currentIdx + 1} of {questions.length}</span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748B' }}>
                    Type: {currentQ.type}
                  </span>
                </div>
                <div className={styles.qMarks}>
                  Award: <strong>{currentQ.marks || 4} Marks</strong>
                </div>
              </div>

              {/* Question Text */}
              <div className={styles.qPrompt}>
                {currentQ.question}
              </div>

              {/* Options / Inputs by Type */}
              <div className={styles.optionsList}>
                {/* 1. MCQ & TRUE/FALSE */}
                {(currentQ.type === 'MCQ' || currentQ.type === 'TRUE_FALSE') && (
                  (currentQ.options || (currentQ.type === 'TRUE_FALSE' ? ['True', 'False'] : [])).map((opt: string, optIdx: number) => {
                    const isSelected = Number(answers[currentQ.id]) === optIdx;
                    return (
                      <div
                        key={optIdx}
                        className={`${styles.optionCard} ${isSelected ? styles.optionSelected : ''}`}
                        onClick={() => handleAnswerChange(currentQ.id, optIdx)}
                      >
                        <div className={`${styles.optionCircle} ${isSelected ? styles.circleSelected : ''}`}>
                          {String.fromCharCode(65 + optIdx)}
                        </div>
                        <div className={styles.optionText}>{opt}</div>
                      </div>
                    );
                  })
                )}

                {/* 2. MULTI SELECT */}
                {currentQ.type === 'MULTI_SELECT' && (
                  (currentQ.options || []).map((opt: string, optIdx: number) => {
                    const selectedArr = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
                    const isSelected = selectedArr.includes(optIdx);

                    const toggleMulti = () => {
                      const next = isSelected
                        ? selectedArr.filter((x: number) => x !== optIdx)
                        : [...selectedArr, optIdx];
                      handleAnswerChange(currentQ.id, next);
                    };

                    return (
                      <div
                        key={optIdx}
                        className={`${styles.optionCard} ${isSelected ? styles.optionSelected : ''}`}
                        onClick={toggleMulti}
                      >
                        <div className={`${styles.optionCircle} ${isSelected ? styles.circleSelected : ''}`} style={{ borderRadius: '6px' }}>
                          {isSelected ? '✓' : ''}
                        </div>
                        <div className={styles.optionText}>{opt}</div>
                      </div>
                    );
                  })
                )}

                {/* 3. SHORT ANSWER */}
                {currentQ.type === 'SHORT_ANSWER' && (
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>
                      Type your concise answer below:
                    </label>
                    <input
                      type="text"
                      className={styles.shortAnswerInput}
                      placeholder="Enter exact keyword or phrase..."
                      value={answers[currentQ.id] || ''}
                      onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                    />
                  </div>
                )}

                {/* 4. DESCRIPTIVE */}
                {currentQ.type === 'DESCRIPTIVE' && (
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>
                      Provide your comprehensive technical explanation (reviewed by faculty):
                    </label>
                    <textarea
                      className={styles.descriptiveTextarea}
                      placeholder="Write your structured response, proofs, or algorithm steps here..."
                      value={answers[currentQ.id] || ''}
                      onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Navigation Bar */}
      <div className={styles.bottomBar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className={styles.navBtn}
            onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            disabled={isFirstQ}
          >
            &larr; Previous Question
          </button>

          <button
            type="button"
            className={styles.btnClear}
            onClick={() => currentQ && clearAnswer(currentQ.id)}
          >
            Clear Answer
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {currentQ && (
            <button
              type="button"
              className={styles.btnReview}
              onClick={() => toggleReview(currentQ.id)}
            >
              {markedForReview.includes(currentQ.id) ? 'Unmark Review' : '🚩 Mark for Review'}
            </button>
          )}

          {!isLastQ ? (
            <button
              type="button"
              className={styles.navBtn}
              style={{ background: '#7C18D4', color: '#FFFFFF', borderColor: '#7C18D4' }}
              onClick={() => setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1))}
            >
              Next Question &rarr;
            </button>
          ) : (
            <button
              type="button"
              className={styles.submitBtn}
              onClick={handleConfirmSubmit}
            >
              Finish & Submit Test &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
