import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  skillDevelopmentService,
  SkillCourseItem,
  SkillEnrollmentItem,
} from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

export const SkillMyLearningPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<Array<{ enrollment: SkillEnrollmentItem; course: SkillCourseItem }>>([]);
  const [loading, setLoading] = useState(true);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadLearning = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getMyLearning();
      setItems(res.items || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load your enrolled courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLearning();
  }, []);

  const handleToggleLesson = async (courseId: string, lessonId: string) => {
    const key = `${courseId}:${lessonId}`;
    if (togglingKey) return;
    setTogglingKey(key);
    try {
      const res = await skillDevelopmentService.toggleLessonProgress(courseId, lessonId);
      setItems((prev) =>
        prev.map((item) =>
          item.enrollment.courseId === courseId ? { ...item, enrollment: res.enrollment } : item
        )
      );
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to update lesson progress.');
    } finally {
      setTogglingKey(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>📚 My Learning</h2>
            <p className={styles.sectionSub}>
              Continue only courses in which you are actually enrolled. Progress reflects real completed lessons.
            </p>
          </div>
          <button type="button" className={styles.secondaryBtn} onClick={() => navigate('/skill-development/skill-courses')}>
            Explore Skill Courses &rarr;
          </button>
        </div>
      </section>

      {error && <div className={styles.alertError}>{error}</div>}

      {loading ? (
        <div className={styles.card}>Loading your enrolled courses...</div>
      ) : items.length === 0 ? (
        <div className={styles.card}>
          <strong style={{ color: '#35106F' }}>You are not enrolled in any skill courses yet.</strong>
          <p style={{ margin: '6px 0 12px', fontSize: '0.84rem', color: '#64748B' }}>
            Visit Skill Courses to browse Technical, Digital &amp; AI, Vocational, or Soft Skills and enrol in a course.
          </p>
          <button type="button" className={styles.primaryBtn} onClick={() => navigate('/skill-development/skill-courses')}>
            Browse Skill Courses &rarr;
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {items.map(({ enrollment, course }) => (
            <article key={enrollment.enrollmentId} className={styles.card}>
              <div className={styles.sectionHeader}>
                <div>
                  <span className={styles.badgePurple}>{course.category} &bull; {course.subCategory}</span>
                  <h3 className={styles.sectionTitle} style={{ marginTop: '6px' }}>{course.title}</h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className={enrollment.status === 'COMPLETED' ? styles.badgeGreen : styles.badgeOrange}>
                    {enrollment.status} &bull; {enrollment.progressPercent}%
                  </span>
                </div>
              </div>

              <div style={{ height: '8px', background: '#EDE9FE', borderRadius: '9999px', overflow: 'hidden', marginBottom: '12px' }}>
                <div
                  style={{
                    width: `${enrollment.progressPercent}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #5B16A8 0%, #EA580C 100%)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gap: '8px' }}>
                {(course.lessons || []).map((lesson, idx) => {
                  const done = (enrollment.completedLessonIds || []).includes(lesson.lessonId);
                  return (
                    <div
                      key={lesson.lessonId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid #EDE9FE',
                        background: done ? '#ECFDF5' : '#FAF8FF',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#35106F' }}>
                          Lesson {idx + 1}: {lesson.title} ({lesson.durationMinutes} min)
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#475569' }}>{lesson.summary}</div>
                      </div>
                      <button
                        type="button"
                        className={done ? styles.secondaryBtn : styles.primaryBtn}
                        disabled={togglingKey === `${course.courseId}:${lesson.lessonId}`}
                        onClick={() => handleToggleLesson(course.courseId, lesson.lessonId)}
                      >
                        {done ? '✓ Completed (Undo)' : 'Mark Lesson Complete'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {course.relatedAssessmentId && (
                <div style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    className={styles.orangeBtn}
                    onClick={() => navigate(`/skill-development/practice?assessmentId=${encodeURIComponent(course.relatedAssessmentId || '')}`)}
                  >
                    Practise Related Quiz &rarr;
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
