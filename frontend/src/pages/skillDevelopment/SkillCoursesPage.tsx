import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  skillDevelopmentService,
  SkillCourseItem,
  SkillTutorItem,
  SkillTutorRequestItem,
} from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

const MAIN_CATEGORIES: Array<'Technical Skills' | 'Digital & AI Skills' | 'Vocational Skills' | 'Soft Skills'> = [
  'Technical Skills',
  'Digital & AI Skills',
  'Vocational Skills',
  'Soft Skills',
];

export const SkillCoursesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCat = (searchParams.get('category') as any) || 'Technical Skills';
  const [activeCategory, setActiveCategory] = useState<'Technical Skills' | 'Digital & AI Skills' | 'Vocational Skills' | 'Soft Skills'>(
    MAIN_CATEGORIES.includes(initialCat) ? initialCat : 'Technical Skills'
  );
  const [technicalBox, setTechnicalBox] = useState<'catalogue' | 'public_tutor' | 'private_tutor'>('catalogue');
  const [techCategories, setTechCategories] = useState<string[]>([]);
  const [selectedTechSubCat, setSelectedTechSubCat] = useState<string>('ALL');
  const [selectedCourseForTutor, setSelectedCourseForTutor] = useState<string>('');
  const [searchText, setSearchText] = useState(searchParams.get('q') || '');

  const [courses, setCourses] = useState<SkillCourseItem[]>([]);
  const [tutors, setTutors] = useState<SkillTutorItem[]>([]);
  const [myRequests, setMyRequests] = useState<SkillTutorRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tutorsLoading, setTutorsLoading] = useState(false);

  const [detailCourse, setDetailCourse] = useState<SkillCourseItem | null>(null);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  // Paid Tutor Request Modal & Payment Reference Modal
  const [requestTutorModal, setRequestTutorModal] = useState<{
    tutor: SkillTutorItem;
    type: 'PUBLIC' | 'PRIVATE';
    course: SkillCourseItem;
  } | null>(null);
  const [reqSchedule, setReqSchedule] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const [payModalReq, setPayModalReq] = useState<SkillTutorRequestItem | null>(null);
  const [payMethod, setPayMethod] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getCourses({
        category: activeCategory,
        subCategory: activeCategory === 'Technical Skills' ? selectedTechSubCat : undefined,
        search: searchText || undefined,
      });
      setTechCategories(res.technicalCategories || []);
      setCourses(res.courses || []);
      if (!selectedCourseForTutor && res.courses?.length) {
        setSelectedCourseForTutor(res.courses[0].courseId);
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load courses.');
    } finally {
      setLoading(false);
    }
  };

  const loadTutorsAndRequests = async () => {
    if (activeCategory !== 'Technical Skills') return;
    const type = technicalBox === 'private_tutor' ? 'PRIVATE' : 'PUBLIC';
    setTutorsLoading(true);
    try {
      const [tRes, rRes] = await Promise.all([
        skillDevelopmentService.getTechnicalTutors({
          courseId: selectedCourseForTutor || undefined,
          subCategory: selectedTechSubCat !== 'ALL' ? selectedTechSubCat : undefined,
          teachingType: type,
        }),
        skillDevelopmentService.getMyTutorRequests(),
      ]);
      setTutors(tRes.tutors || []);
      setMyRequests(rRes.requests || []);
    } catch {
      // ignore quietly
    } finally {
      setTutorsLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [activeCategory, selectedTechSubCat, searchText]);

  useEffect(() => {
    loadTutorsAndRequests();
  }, [activeCategory, technicalBox, selectedCourseForTutor, selectedTechSubCat]);

  const handleCategorySwitch = (cat: typeof activeCategory) => {
    setActiveCategory(cat);
    setSelectedTechSubCat('ALL');
    setSearchParams({ category: cat });
  };

  const handleEnroll = async (course: SkillCourseItem) => {
    if (enrollingId) return;
    setEnrollingId(course.courseId);
    setError('');
    setFeedback('');
    try {
      const res = await skillDevelopmentService.enrollInCourse(course.courseId);
      setFeedback(
        res.alreadyEnrolled
          ? `Already enrolled in "${course.title}". Open My Learning to continue.`
          : `Successfully enrolled in "${course.title}". Open My Learning to start lessons.`
      );
      loadCourses();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Enrolment failed.');
    } finally {
      setEnrollingId(null);
    }
  };

  const handleSubmitTutorRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTutorModal || submittingReq) return;
    setSubmittingReq(true);
    setError('');
    try {
      await skillDevelopmentService.createTutorRequest({
        tutorId: requestTutorModal.tutor.id,
        courseId: requestTutorModal.course.courseId,
        classroomType: requestTutorModal.type,
        preferredSchedule: reqSchedule,
        learningMessage: reqMessage,
      });
      setFeedback(
        `${requestTutorModal.type === 'PUBLIC' ? 'Public' : 'Private'} paid tutor request sent to ${requestTutorModal.tutor.name}.`
      );
      setRequestTutorModal(null);
      setReqSchedule('');
      setReqMessage('');
      loadTutorsAndRequests();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not submit tutor request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleSubmitPaymentRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalReq || submittingPay) return;
    setSubmittingPay(true);
    setError('');
    try {
      const res = await skillDevelopmentService.submitPaymentReference(payModalReq.requestId, {
        paymentMethod: payMethod,
        paymentReference: payRef,
      });
      setFeedback(res.message || 'Payment reference recorded for teacher verification.');
      setPayModalReq(null);
      setPayRef('');
      loadTutorsAndRequests();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Payment reference validation failed.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const techCourseList = courses.filter((c) => c.category === 'Technical Skills');
  const activeTutorCourse =
    techCourseList.find((c) => c.courseId === selectedCourseForTutor) || techCourseList[0] || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* HEADER + 4 CATEGORY TABS */}
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>🛠️ Skill Courses Catalogue</h2>
            <p className={styles.sectionSub}>Explore Technical Skills, Digital &amp; AI Skills, Vocational Skills, and Soft Skills.</p>
          </div>
          <input
            type="text"
            className={styles.input}
            style={{ maxWidth: '280px' }}
            placeholder="Filter courses by keyword..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        <div className={styles.grid4}>
          {MAIN_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${styles.goalCard} ${activeCategory === cat ? styles.goalCardActive : ''}`}
              onClick={() => handleCategorySwitch(cat)}
            >
              <strong style={{ color: '#35106F', fontSize: '0.9rem' }}>{cat}</strong>
              <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                {cat === 'Technical Skills'
                  ? '12 tracks + Paid Public & Private Tutors'
                  : cat === 'Digital & AI Skills'
                  ? 'GenAI, Prompting & Digital Fluency'
                  : cat === 'Vocational Skills'
                  ? '12 Practical Trade & Occupation Tracks'
                  : 'Workplace & Interview Communication'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}
      {error && <div className={styles.alertError}>{error}</div>}

      {/* SECTION 8.1 TECHNICAL SKILLS — EXACTLY THREE MAIN BOXES */}
      {activeCategory === 'Technical Skills' && (
        <section className={styles.card}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>
            Technical Skills Learning Options
          </h3>
          <div className={styles.grid3}>
            <button
              type="button"
              className={`${styles.goalCard} ${technicalBox === 'catalogue' ? styles.goalCardActive : ''}`}
              onClick={() => setTechnicalBox('catalogue')}
            >
              <strong style={{ color: '#35106F' }}>1. Course Catalogue</strong>
              <span style={{ fontSize: '0.76rem', color: '#475569' }}>
                Browse all 12 technical categories, full syllabi &amp; self-paced enrolment.
              </span>
            </button>

            <button
              type="button"
              className={`${styles.goalCard} ${technicalBox === 'public_tutor' ? styles.goalCardActive : ''}`}
              onClick={() => setTechnicalBox('public_tutor')}
            >
              <strong style={{ color: '#35106F' }}>2. Public Tutor – Paid Teaching</strong>
              <span style={{ fontSize: '0.76rem', color: '#475569' }}>
                Find authorised teachers offering paid public cohort teaching for your selected technical course.
              </span>
            </button>

            <button
              type="button"
              className={`${styles.goalCard} ${technicalBox === 'private_tutor' ? styles.goalCardActive : ''}`}
              onClick={() => setTechnicalBox('private_tutor')}
            >
              <strong style={{ color: '#35106F' }}>3. Private Tutor – Paid Teaching</strong>
              <span style={{ fontSize: '0.76rem', color: '#475569' }}>
                Request paid individual 1-on-1 instruction with verified technical educators.
              </span>
            </button>
          </div>
        </section>
      )}

      {/* BOX 1: COURSE CATALOGUE (OR DIGITAL/VOCATIONAL/SOFT COURSES) */}
      {(activeCategory !== 'Technical Skills' || technicalBox === 'catalogue') && (
        <section className={styles.card}>
          {activeCategory === 'Technical Skills' && techCategories.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
              <button
                type="button"
                className={`${styles.filterPill} ${selectedTechSubCat === 'ALL' ? styles.filterPillActive : ''}`}
                onClick={() => setSelectedTechSubCat('ALL')}
              >
                All 12 Technical Categories
              </button>
              {techCategories.map((tc) => (
                <button
                  key={tc}
                  type="button"
                  className={`${styles.filterPill} ${selectedTechSubCat === tc ? styles.filterPillActive : ''}`}
                  onClick={() => setSelectedTechSubCat(tc)}
                >
                  {tc}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div>Loading {activeCategory} courses...</div>
          ) : courses.length === 0 ? (
            <div style={{ color: '#64748B' }}>No matching courses found.</div>
          ) : (
            <div className={styles.grid2}>
              {courses.map((c) => (
                <article key={c.courseId} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <span className={styles.badgePurple}>{c.subCategory}</span>
                    <span className={styles.badgeOrange}>{c.difficultyLevel} &bull; {c.duration}</span>
                  </div>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#35106F' }}>{c.title}</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: 1.45 }}>{c.description}</p>
                  <div style={{ fontSize: '0.76rem', color: '#334155' }}>
                    <strong>Provider:</strong> {c.provider} &bull; <strong>Mode:</strong> {c.learningMode}
                  </div>
                  {c.eligibility && (
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      <strong>Eligibility:</strong> {c.eligibility} &bull; <strong>Practical:</strong> {c.practicalRequirements}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                    <button type="button" className={styles.secondaryBtn} onClick={() => setDetailCourse(c)}>
                      View Course Details
                    </button>
                    {c.isEnrolled ? (
                      <button type="button" className={styles.primaryBtn} onClick={() => navigate('/skill-development/my-learning')}>
                        Continue in My Learning &rarr;
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        disabled={enrollingId === c.courseId}
                        onClick={() => handleEnroll(c)}
                      >
                        {enrollingId === c.courseId ? 'Enrolling...' : 'Enrol in Course'}
                      </button>
                    )}
                    {c.category === 'Technical Skills' && (
                      <>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => {
                            setSelectedCourseForTutor(c.courseId);
                            setTechnicalBox('public_tutor');
                          }}
                        >
                          Public Tutor (Paid)
                        </button>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => {
                            setSelectedCourseForTutor(c.courseId);
                            setTechnicalBox('private_tutor');
                          }}
                        >
                          Private Tutor (Paid)
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* BOX 2 OR BOX 3: PAID TECHNICAL TUTORS + LEARNER REQUEST TRACKER */}
      {activeCategory === 'Technical Skills' && (technicalBox === 'public_tutor' || technicalBox === 'private_tutor') && (
        <>
          <section className={styles.card}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionTitle}>
                  {technicalBox === 'public_tutor'
                    ? 'Paid Public Classroom Teaching'
                    : 'Paid Private Individual Teaching'}
                </h3>
                <p className={styles.sectionSub}>
                  Displaying only verified teachers who configured {technicalBox === 'public_tutor' ? 'Public Tutor' : 'Private Tutor'} preferences and an explicit teaching fee for the selected course.
                </p>
              </div>
              <select
                className={styles.select}
                style={{ maxWidth: '340px' }}
                value={selectedCourseForTutor}
                onChange={(e) => setSelectedCourseForTutor(e.target.value)}
              >
                {techCourseList.map((tc) => (
                  <option key={tc.courseId} value={tc.courseId}>
                    {tc.subCategory}: {tc.title}
                  </option>
                ))}
              </select>
            </div>

            {tutorsLoading ? (
              <div>Loading authorised teachers...</div>
            ) : tutors.length === 0 ? (
              <div style={{ padding: '14px', background: '#FAF8FF', borderRadius: '12px', fontSize: '0.84rem', color: '#475569' }}>
                No verified teachers have enabled paid {technicalBox === 'public_tutor' ? 'Public Tutor' : 'Private Tutor'} teaching for this technical course yet. Teachers can enable courses and configure fees in the Teacher Portal (&rarr; Profile &amp; Skill Preferences).
              </div>
            ) : (
              <div className={styles.grid2}>
                {tutors.map((t) => {
                  const fee = technicalBox === 'public_tutor' ? t.publicTeachingFee : t.privateTeachingFee;
                  const typeUpper = technicalBox === 'public_tutor' ? 'PUBLIC' : 'PRIVATE';
                  return (
                    <article key={t.id} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <img
                          src={t.avatar || '/assets/student -icons.png.jpeg'}
                          alt={t.name}
                          style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: 0, color: '#35106F', fontWeight: 800 }}>{t.name}</h4>
                          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{t.qualification} &bull; {t.experience}</div>
                        </div>
                        <span className={styles.badgeOrange}>₹{fee} Paid {typeUpper === 'PUBLIC' ? 'Public' : 'Private'}</span>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: '#334155', display: 'grid', gap: '4px' }}>
                        <div><strong>Technical Categories:</strong> {(t.technicalSkillCategories || []).join(', ')}</div>
                        <div><strong>Languages:</strong> {(t.languages || ['English']).join(', ')}</div>
                        <div>
                          <strong>{typeUpper === 'PUBLIC' ? 'Public Availability' : 'Private Availability'}:</strong>{' '}
                          {typeUpper === 'PUBLIC' ? t.publicAvailability : `${t.privateAvailability} (${t.privateSessionDuration || '60 mins'})`}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {activeTutorCourse && (
                          <button
                            type="button"
                            className={styles.primaryBtn}
                            onClick={() => {
                              setRequestTutorModal({ tutor: t, type: typeUpper, course: activeTutorCourse });
                              setReqSchedule(typeUpper === 'PUBLIC' ? (t.publicAvailability || '') : (t.privateAvailability || ''));
                            }}
                          >
                            {typeUpper === 'PUBLIC' ? 'Request Public Tutor' : 'Request Private Tutor'} (₹{fee})
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* LEARNER PAID TUTOR REQUESTS & PAYMENT CONFIRMATION TRACKER */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>
              My Technical Paid Tutor Requests ({myRequests.length})
            </h3>
            {myRequests.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748B' }}>No technical tutor requests submitted yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {myRequests.map((reqItem) => (
                  <div
                    key={reqItem.requestId}
                    style={{
                      border: '1px solid #EDE9FE',
                      background: '#FAF8FF',
                      borderRadius: '12px',
                      padding: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: '#35106F', fontSize: '0.88rem' }}>
                        {reqItem.courseTitle} &bull; {reqItem.teacherName}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '2px' }}>
                        Type: <strong>{reqItem.classroomType}</strong> &bull; Confirmed Fee: <strong>₹{reqItem.confirmedFee}</strong> &bull; Request: <strong>{reqItem.status}</strong> &bull; Payment: <strong>{reqItem.paymentStatus}</strong>
                      </div>
                      {reqItem.scheduledClassroomId && (
                        <div style={{ fontSize: '0.75rem', color: '#065F46', fontWeight: 700, marginTop: '3px' }}>
                          Scheduled in {reqItem.classroomType === 'PUBLIC' ? 'Public Classroom' : 'Private Classroom'}: {reqItem.scheduledClassName} ({reqItem.classSchedule})
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {reqItem.status === 'Accepted' && reqItem.paymentStatus === 'Awaiting Payment' && (
                        <button
                          type="button"
                          className={styles.orangeBtn}
                          onClick={() => setPayModalReq(reqItem)}
                        >
                          Submit Payment Proof (₹{reqItem.confirmedFee})
                        </button>
                      )}
                      {reqItem.status === 'Scheduled' && (
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          onClick={() =>
                            navigate(
                              reqItem.classroomType === 'PUBLIC'
                                ? '/skill-development/public-classroom'
                                : '/skill-development/private-classroom'
                            )
                          }
                        >
                          Open Classroom &rarr;
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* COURSE DETAILS MODAL */}
      {detailCourse && (
        <div className={styles.modalBackdrop} onClick={() => setDetailCourse(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.badgePurple}>{detailCourse.category} &bull; {detailCourse.subCategory}</span>
                <h3 className={styles.sectionTitle} style={{ marginTop: '6px' }}>{detailCourse.title}</h3>
              </div>
              <button type="button" className={styles.secondaryBtn} onClick={() => setDetailCourse(null)}>Close</button>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>{detailCourse.description}</p>
            <div style={{ display: 'grid', gap: '8px', fontSize: '0.82rem', color: '#1E1B4B' }}>
              <div><strong>Difficulty &amp; Duration:</strong> {detailCourse.difficultyLevel} &bull; {detailCourse.duration}</div>
              <div><strong>Prerequisites:</strong> {detailCourse.prerequisites}</div>
              <div><strong>Provider &amp; Mode:</strong> {detailCourse.provider} &bull; {detailCourse.learningMode}</div>
              <div><strong>Topics Covered:</strong> {detailCourse.topicsCovered.join(', ')}</div>
              <div><strong>Syllabus:</strong> {detailCourse.syllabus.join(' | ')}</div>
              <div><strong>Learning Outcomes:</strong> {detailCourse.learningOutcomes.join(' • ')}</div>
              <div><strong>Practical Projects:</strong> {detailCourse.practicalProjects.join(', ')}</div>
              <div><strong>Skills Gained:</strong> {detailCourse.skillsGained.join(', ')}</div>
            </div>
            <div style={{ marginTop: '14px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {detailCourse.isEnrolled ? (
                <button type="button" className={styles.primaryBtn} onClick={() => navigate('/skill-development/my-learning')}>
                  Go to My Learning &rarr;
                </button>
              ) : (
                <button type="button" className={styles.primaryBtn} onClick={() => handleEnroll(detailCourse)}>
                  Enrol in Course
                </button>
              )}
              {detailCourse.officialUrl && (
                <a href={detailCourse.officialUrl} target="_blank" rel="noopener noreferrer" className={styles.secondaryBtn}>
                  Official Provider Reference ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REQUEST PAID TUTOR MODAL */}
      {requestTutorModal && (
        <div className={styles.modalBackdrop} onClick={() => setRequestTutorModal(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>
                Request {requestTutorModal.type === 'PUBLIC' ? 'Public Cohort' : '1-on-1 Private'} Paid Tutor
              </h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setRequestTutorModal(null)}>Close</button>
            </div>
            <form onSubmit={handleSubmitTutorRequest} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ background: '#FAF8FF', padding: '10px 12px', borderRadius: '10px', fontSize: '0.82rem' }}>
                <strong>Course:</strong> {requestTutorModal.course.title}<br />
                <strong>Teacher:</strong> {requestTutorModal.tutor.name}<br />
                <strong>Configured Teaching Fee:</strong> ₹
                {requestTutorModal.type === 'PUBLIC'
                  ? requestTutorModal.tutor.publicTeachingFee
                  : requestTutorModal.tutor.privateTeachingFee} (Payable directly upon teacher acceptance)
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Preferred Schedule</label>
                <input
                  type="text"
                  className={styles.input}
                  value={reqSchedule}
                  onChange={(e) => setReqSchedule(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Learning Goals / Notes for Teacher</label>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  placeholder="Share topics you want emphasized..."
                  value={reqMessage}
                  onChange={(e) => setReqMessage(e.target.value)}
                />
              </div>
              <button type="submit" className={styles.primaryBtn} disabled={submittingReq}>
                {submittingReq ? 'Sending Request...' : 'Send Paid Tutor Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SUBMIT PAYMENT REFERENCE MODAL (Honest non-simulated fee verification) */}
      {payModalReq && (
        <div className={styles.modalBackdrop} onClick={() => setPayModalReq(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Teaching Fee Payment Confirmation</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setPayModalReq(null)}>Close</button>
            </div>
            <div className={styles.badgeOrange} style={{ marginBottom: '10px' }}>
              Note: External payment gateway keys are not connected in this local environment; submit your verified UPI / Bank transfer reference so the teacher can confirm receipt before scheduling.
            </div>
            <form onSubmit={handleSubmitPaymentRef} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '0.84rem' }}>
                <strong>Confirmed Fee:</strong> ₹{payModalReq.confirmedFee} &bull; <strong>Order ID:</strong> {payModalReq.orderId || 'Pending'}
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Payment Method</label>
                <select className={styles.select} value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                  <option value="UPI">UPI</option>
                  <option value="NET_BANKING">Bank Transfer (NEFT/IMPS)</option>
                  <option value="DEBIT_CARD">Debit Card Receipt</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Transaction / UTR Reference</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter UPI / bank UTR reference number..."
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className={styles.orangeBtn} disabled={submittingPay}>
                {submittingPay ? 'Submitting...' : 'Submit Payment Reference for Verification'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
