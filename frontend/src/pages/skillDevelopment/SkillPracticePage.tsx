import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  marks: number;
  topic?: string;
}

interface AssessmentItem {
  id: string;
  title: string;
  subject: string;
  description: string;
  totalQuestions: number;
  totalMarks: number;
  durationMinutes: number;
  questions: AssessmentQuestion[];
}

interface GradedAnswer {
  questionId: string;
  selectedOptionIndex: number;
  correctOptionIndex: number;
  isCorrect: boolean;
  marksAwarded: number;
  explanation: string;
}

export const SkillPracticePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [activeAssessment, setActiveAssessment] = useState<AssessmentItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [gradedResult, setGradedResult] = useState<{ submission: any; gradedAnswers: GradedAnswer[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getPracticeAndAssessments();
      setAssessments(res.assessments || []);
      setSubmissions(res.submissions || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load assessments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const targetId = searchParams.get('assessmentId');
    if (targetId && assessments.length > 0 && !activeAssessment) {
      const matched = assessments.find((a) => String(a.id) === targetId);
      if (matched) {
        setActiveAssessment(matched);
        setAnswers({});
        setGradedResult(null);
        setError('');
      }
    }
  }, [searchParams, assessments]);

  const handleStartQuiz = (asmt: AssessmentItem) => {
    setActiveAssessment(asmt);
    setAnswers({});
    setGradedResult(null);
    setError('');
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssessment || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await skillDevelopmentService.submitAssessment(activeAssessment.id, answers);
      setGradedResult({ submission: res.submission, gradedAnswers: res.gradedAnswers || [] });
      loadData();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not grade assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>📝 Practice &amp; Assessment</h2>
            <p className={styles.sectionSub}>
              Complete topic-wise quizzes, review answer explanations, and track genuine attempt history. Certificates require authorized verification separately.
            </p>
          </div>
          <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/certifications')}>
            View Certification Eligibility &rarr;
          </button>
        </div>
      </section>

      {error && <div className={styles.alertError}>{error}</div>}

      {activeAssessment && (
        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.badgePurple}>{activeAssessment.subject}</span>
              <h3 className={styles.sectionTitle} style={{ marginTop: '4px' }}>{activeAssessment.title}</h3>
            </div>
            <button type="button" className={styles.secondaryBtn} onClick={() => setActiveAssessment(null)}>
              Back to List
            </button>
          </div>

          <form onSubmit={handleSubmitQuiz} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {activeAssessment.questions.map((q, qIdx) => {
              const graded = gradedResult?.gradedAnswers.find((g) => g.questionId === q.id);
              return (
                <div key={q.id} style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#35106F', marginBottom: '8px' }}>
                    Q{qIdx + 1}. {q.question} ({q.marks} marks)
                  </div>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    {q.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          background: answers[q.id] === optIdx ? '#F3EEFF' : '#FFFFFF',
                          border: '1px solid #DDD6FE',
                          fontSize: '0.82rem',
                          cursor: gradedResult ? 'default' : 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          disabled={Boolean(gradedResult)}
                          checked={answers[q.id] === optIdx}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  {graded && (
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '8px',
                        borderRadius: '8px',
                        background: graded.isCorrect ? '#ECFDF5' : '#FEF2F2',
                        fontSize: '0.78rem',
                        color: graded.isCorrect ? '#065F46' : '#B91C1C',
                      }}
                    >
                      <strong>{graded.isCorrect ? '✓ Correct' : `✕ Incorrect (Correct option: ${q.options[graded.correctOptionIndex]})`}</strong>
                      {graded.explanation && <div style={{ color: '#334155', marginTop: '2px' }}>{graded.explanation}</div>}
                    </div>
                  )}
                </div>
              );
            })}

            {!gradedResult ? (
              <button type="submit" className={styles.primaryBtn} disabled={submitting}>
                {submitting ? 'Grading...' : 'Submit Practice Assessment'}
              </button>
            ) : (
              <div className={(gradedResult.submission.percentage ?? 0) >= 60 ? styles.alertSuccess : styles.alertError}>
                Score: {gradedResult.submission.score}/{gradedResult.submission.totalMarks} ({gradedResult.submission.percentage}%) &mdash;{' '}
                {(gradedResult.submission.percentage ?? 0) >= 60 ? 'Passed benchmark!' : 'Below 60% passing benchmark — review explanations and retry.'}
              </div>
            )}
          </form>
        </section>
      )}

      <div className={styles.grid2}>
        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Available Skill Assessments ({assessments.length})</h3>
          {loading ? (
            <div>Loading quizzes...</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {assessments.map((a) => (
                <div key={a.id} style={{ border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px', background: '#FAF8FF' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ color: '#35106F', fontSize: '0.88rem' }}>{a.title}</strong>
                    <span className={styles.badgePurple}>{a.subject}</span>
                  </div>
                  <p style={{ margin: '4px 0 8px', fontSize: '0.78rem', color: '#475569' }}>{a.description}</p>
                  <button type="button" className={styles.primaryBtn} onClick={() => handleStartQuiz(a)}>
                    Start Practice Quiz ({a.totalMarks} marks)
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Attempt History ({submissions.length})</h3>
          {submissions.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: '#64748B' }}>No completed assessment attempts recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {submissions.map((sub) => {
                const passed = (sub.percentage ?? 0) >= 60;
                return (
                  <div key={sub.id} style={{ border: '1px solid #EDE9FE', borderRadius: '10px', padding: '10px', fontSize: '0.8rem' }}>
                    <div style={{ fontWeight: 700, color: '#35106F' }}>{sub.assessmentTitle || `Assessment ID: ${sub.assessmentId}`}</div>
                    <div style={{ color: '#475569' }}>
                      Score: <strong>{sub.score}/{sub.totalMarks}</strong> ({sub.percentage}%) &bull; Attempt #{sub.attemptNumber || 1} &bull;{' '}
                      <span className={passed ? styles.badgeGreen : styles.badgeOrange}>
                        {passed ? 'Passed' : 'Needs Review'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
