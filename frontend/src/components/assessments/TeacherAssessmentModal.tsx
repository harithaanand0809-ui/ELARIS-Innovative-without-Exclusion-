import React, { useState, useEffect } from 'react';
import { classService } from '../../services/classService';
import styles from './TeacherAssessmentModal.module.css';

interface TeacherAssessmentModalProps {
  onClose: () => void;
}

export const TeacherAssessmentModal: React.FC<TeacherAssessmentModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'LIST' | 'CREATE' | 'SUBMISSIONS'>('LIST');
  const [tests, setTests] = useState<any[]>([]);
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Form State
  const [formData, setFormData] = useState({
    title: '',
    subject: 'Data Structures and Algorithms',
    department: 'B.E. Computer Science and Engineering',
    academicYear: '1st Year',
    semester: 1,
    classroomId: '',
    durationMinutes: 30,
    totalMarks: 20,
    startDate: new Date().toISOString().split('T')[0],
    startTime: '10:00 AM',
    endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    endTime: '05:00 PM',
    deadline: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    instructions: 'Read each question carefully. Select the best answer.',
    description: 'Continuous assessment on core concepts, algorithms, and complexity analysis.',
  });

  // Question Builder State
  const [questions, setQuestions] = useState<any[]>([
    {
      id: 'q1',
      question: 'What is the worst-case time complexity of accessing an element in an array by index?',
      type: 'MCQ',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
      correctOptionIndex: 0,
      marks: 4,
      topic: 'Arrays',
      explanation: 'Array index access is direct memory offset computation O(1).',
    },
    {
      id: 'q2',
      question: 'Which of the following data structures operates on a Last In First Out (LIFO) order?',
      type: 'MCQ',
      options: ['Queue', 'Stack', 'Tree', 'Graph'],
      correctOptionIndex: 1,
      marks: 4,
      topic: 'Stacks',
      explanation: 'Stack operates on LIFO.',
    },
    {
      id: 'q3',
      question: 'A circular linked list has no NULL at the end of the list.',
      type: 'TRUE_FALSE',
      options: ['True', 'False'],
      correctOptionIndex: 0,
      marks: 4,
      topic: 'Linked Lists',
      explanation: 'In a circular linked list, the last node points back to the head.',
    },
    {
      id: 'q4',
      question: 'Which data structure is fundamentally used for Breadth First Search (BFS) graph traversal?',
      type: 'SHORT_ANSWER',
      correctAnswerText: 'Queue',
      marks: 4,
      topic: 'Graph Algorithms',
      explanation: 'BFS uses a FIFO Queue to visit neighbors level by level.',
    },
    {
      id: 'q5',
      question: 'Explain the difference between Dijkstra algorithm and Bellman-Ford algorithm in finding shortest paths.',
      type: 'DESCRIPTIVE',
      rubric: 'Dijkstra cannot handle negative weights (greedy). Bellman-Ford handles negative edge weights and detects negative cycles (dynamic programming).',
      marks: 4,
      topic: 'Shortest Path Algorithms',
      explanation: 'Dijkstra requires non-negative edges; Bellman-Ford can handle negative edges and detect cycles.',
    },
  ]);

  const [newQ, setNewQ] = useState({
    question: '',
    type: 'MCQ',
    optionsText: 'Option A\nOption B\nOption C\nOption D',
    correctOptionIndex: 0,
    correctAnswerText: '',
    rubric: '',
    marks: 4,
    topic: 'General',
    explanation: '',
  });

  // Edit Schedule State
  const [editingTest, setEditingTest] = useState<any | null>(null);
  const [rescheduleData, setRescheduleData] = useState({
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    durationMinutes: 30,
    deadline: '',
  });

  // Submissions & Evaluation State
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [evaluatingSub, setEvaluatingSub] = useState<any | null>(null);
  const [evalScores, setEvalScores] = useState<Record<string, { marks: number; comment: string }>>({});
  const [evalFeedback, setEvalFeedback] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [fetchedTests, fetchedClasses] = await Promise.all([
        classService.getTeacherAssessments(),
        classService.getTeacherClasses(),
      ]);
      setTests(fetchedTests);
      setClassrooms(fetchedClasses);
      if (fetchedClasses.length > 0 && !formData.classroomId) {
        setFormData((prev) => ({
          ...prev,
          classroomId: fetchedClasses[0].id,
          subject: fetchedClasses[0].subject || prev.subject,
          department: fetchedClasses[0].department || prev.department,
        }));
      }
      if (fetchedTests.length > 0 && !selectedTestId) {
        setSelectedTestId(fetchedTests[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedTestId) {
      classService.getAssessmentSubmissions(selectedTestId).then(setSubmissions);
    }
  }, [selectedTestId]);

  // Handle Create Test
  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert('Please enter a test title.');
      return;
    }
    if (questions.length === 0) {
      alert('Please add at least one question.');
      return;
    }

    try {
      const selectedCls = classrooms.find((c) => c.id === formData.classroomId);
      await classService.createAssessment({
        ...formData,
        classroomName: selectedCls?.className || '',
        questions,
      });

      alert('Test created and schedule synchronized to students successfully!');
      setActiveTab('LIST');
      loadData();
    } catch (err: any) {
      alert('Failed to create test: ' + (err.response?.data?.error || err.message));
    }
  };

  // Add Question to List
  const handleAddQuestion = () => {
    if (!newQ.question.trim()) {
      alert('Please enter the question prompt.');
      return;
    }

    let options: string[] = [];
    if (newQ.type === 'MCQ' || newQ.type === 'MULTI_SELECT') {
      options = newQ.optionsText.split('\n').map((s) => s.trim()).filter(Boolean);
      if (options.length < 2) {
        alert('Please provide at least 2 options for multiple choice questions.');
        return;
      }
    } else if (newQ.type === 'TRUE_FALSE') {
      options = ['True', 'False'];
    }

    const created = {
      id: `q-${questions.length + 1}-${Date.now()}`,
      question: newQ.question.trim(),
      type: newQ.type,
      options,
      correctOptionIndex: Number(newQ.correctOptionIndex) || 0,
      correctAnswerText: newQ.correctAnswerText.trim(),
      rubric: newQ.rubric.trim(),
      marks: Number(newQ.marks) || 4,
      topic: newQ.topic.trim(),
      explanation: newQ.explanation.trim(),
    };

    setQuestions([...questions, created]);
    setNewQ({
      question: '',
      type: 'MCQ',
      optionsText: 'Option A\nOption B\nOption C\nOption D',
      correctOptionIndex: 0,
      correctAnswerText: '',
      rubric: '',
      marks: 4,
      topic: 'General',
      explanation: '',
    });
  };

  // Handle Reschedule
  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTest) return;

    try {
      await classService.updateAssessment(editingTest.id, rescheduleData);
      alert('Test schedule updated successfully! Synchronized to student portal.');
      setEditingTest(null);
      loadData();
    } catch (err: any) {
      alert('Failed to update schedule: ' + err.message);
    }
  };

  // Handle Cancel / Toggle Status
  const handleToggleStatus = async (testId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'CANCELLED' ? 'ACTIVE' : 'CANCELLED';
    const confirm = window.confirm(`Are you sure you want to set this test status to ${nextStatus}?`);
    if (!confirm) return;

    try {
      await classService.toggleTestStatus(testId, nextStatus);
      alert(`Test status updated to ${nextStatus}.`);
      loadData();
    } catch (err: any) {
      alert('Failed to update status: ' + err.message);
    }
  };

  // Handle Evaluate Submission
  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingSub) return;

    try {
      await classService.evaluateSubmission(evaluatingSub.assessmentId, {
        submissionId: evaluatingSub.id,
        evaluations: evalScores,
        teacherFeedback: evalFeedback,
      });

      alert('Descriptive responses evaluated and marks awarded successfully!');
      setEvaluatingSub(null);
      // Reload submissions
      if (selectedTestId) {
        classService.getAssessmentSubmissions(selectedTestId).then(setSubmissions);
      }
    } catch (err: any) {
      alert('Failed to save evaluation: ' + err.message);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.titleArea}>
            <div className={styles.iconBox}>📝</div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B' }}>
                Continuous Tests & Assessment Management
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#6B21A8' }}>
                Teacher Portal &bull; Single Source of Truth for Tests, Schedules & Evaluations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', fontSize: '1.8rem', color: '#64748B', cursor: 'pointer' }}
          >
            &times;
          </button>
        </div>

        {/* Tab Navigation */}
        <div className={styles.navTabs}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'LIST' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('LIST')}
          >
            📋 Assigned Tests & Schedules ({tests.length})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'CREATE' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('CREATE')}
          >
            ➕ Create & Publish Test
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'SUBMISSIONS' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('SUBMISSIONS')}
          >
            ✍️ Student Submissions & Grading
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* TAB 1: ASSIGNED TESTS LIST */}
          {activeTab === 'LIST' && (
            <>
              {/* Summary Cards */}
              <div className={styles.statsRow}>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Total Created Tests</span>
                  <span className={styles.statVal}>{tests.length}</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Active / Available</span>
                  <span className={styles.statVal} style={{ color: '#059669' }}>
                    {tests.filter((t) => t.status === 'ACTIVE').length}
                  </span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Upcoming Tests</span>
                  <span className={styles.statVal} style={{ color: '#2563EB' }}>
                    {tests.filter((t) => t.status === 'UPCOMING').length}
                  </span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statLabel}>Total Student Submissions</span>
                  <span className={styles.statVal} style={{ color: '#7C18D4' }}>
                    {tests.reduce((acc, t) => acc + (t.totalSubmissions || 0), 0)}
                  </span>
                </div>
              </div>

              {/* Table */}
              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Test ID & Title</th>
                      <th>Subject & Target</th>
                      <th>Scheduled Window</th>
                      <th>Duration & Marks</th>
                      <th>Submissions</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tests.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                          No tests created yet. Click <strong>&ldquo;+ Create & Publish Test&rdquo;</strong> to assign your first assessment.
                        </td>
                      </tr>
                    ) : (
                      tests.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <strong style={{ color: '#0F172A', display: 'block' }}>{t.title}</strong>
                            <span style={{ fontSize: '0.74rem', color: '#64748B' }}>ID: {t.id}</span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{t.subject}</div>
                            <div style={{ fontSize: '0.74rem', color: '#7C18D4' }}>
                              🏛️ {t.classroomName || 'Enrolled Students'}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>
                              {t.startDate} {t.startTime}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                              to {t.endDate || t.startDate} {t.endTime}
                            </div>
                          </td>
                          <td>
                            <div>⏱️ {t.durationMinutes} mins</div>
                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                              🎯 {t.totalMarks} Marks ({(t.questions || []).length} Qs)
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 700, color: '#1E293B' }}>
                              {t.totalSubmissions || 0} Submissions
                            </span>
                            {t.pendingSubmissions > 0 && (
                              <div style={{ fontSize: '0.72rem', color: '#D97706', fontWeight: 700 }}>
                                ⏳ {t.pendingSubmissions} Pending Review
                              </div>
                            )}
                          </td>
                          <td>
                            <span
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                padding: '3px 8px',
                                borderRadius: '9999px',
                                background:
                                  t.status === 'ACTIVE'
                                    ? '#ECFDF5'
                                    : t.status === 'UPCOMING'
                                    ? '#EFF6FF'
                                    : t.status === 'CANCELLED'
                                    ? '#FEF2F2'
                                    : '#F1F5F9',
                                color:
                                  t.status === 'ACTIVE'
                                    ? '#047857'
                                    : t.status === 'UPCOMING'
                                    ? '#1D4ED8'
                                    : t.status === 'CANCELLED'
                                    ? '#DC2626'
                                    : '#64748B',
                              }}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                className={styles.btnSecondary}
                                onClick={() => {
                                  setEditingTest(t);
                                  setRescheduleData({
                                    startDate: t.startDate,
                                    startTime: t.startTime,
                                    endDate: t.endDate || t.startDate,
                                    endTime: t.endTime,
                                    durationMinutes: t.durationMinutes,
                                    deadline: t.deadline || t.endDate || t.startDate,
                                  });
                                }}
                              >
                                ✏️ Reschedule
                              </button>
                              <button
                                type="button"
                                className={styles.btnSecondary}
                                style={{ color: t.status === 'CANCELLED' ? '#059669' : '#DC2626' }}
                                onClick={() => handleToggleStatus(t.id, t.status)}
                              >
                                {t.status === 'CANCELLED' ? 'Activate' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                className={styles.btnSecondary}
                                onClick={() => {
                                  setSelectedTestId(t.id);
                                  setActiveTab('SUBMISSIONS');
                                }}
                              >
                                📋 Submissions
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Reschedule Modal */}
              {editingTest && (
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 11000,
                    padding: '16px',
                  }}
                  onClick={() => setEditingTest(null)}
                >
                  <div
                    style={{ background: '#FFFFFF', padding: '24px', borderRadius: '16px', maxWidth: '500px', width: '100%' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h4 style={{ margin: '0 0 14px 0', color: '#1E293B', fontSize: '1.1rem', fontWeight: 800 }}>
                      ✏️ Reschedule Test: {editingTest.title}
                    </h4>
                    <form onSubmit={handleSaveReschedule} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div className={styles.formGrid2}>
                        <div className={styles.formGroup}>
                          <label className={styles.label}>Start Date</label>
                          <input
                            type="date"
                            className={styles.input}
                            value={rescheduleData.startDate}
                            onChange={(e) => setRescheduleData({ ...rescheduleData, startDate: e.target.value })}
                            required
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <label className={styles.label}>Start Time</label>
                          <input
                            type="text"
                            className={styles.input}
                            value={rescheduleData.startTime}
                            onChange={(e) => setRescheduleData({ ...rescheduleData, startTime: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div className={styles.formGrid2}>
                        <div className={styles.formGroup}>
                          <label className={styles.label}>End Date</label>
                          <input
                            type="date"
                            className={styles.input}
                            value={rescheduleData.endDate}
                            onChange={(e) => setRescheduleData({ ...rescheduleData, endDate: e.target.value })}
                            required
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <label className={styles.label}>End Time</label>
                          <input
                            type="text"
                            className={styles.input}
                            value={rescheduleData.endTime}
                            onChange={(e) => setRescheduleData({ ...rescheduleData, endTime: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div className={styles.formGrid2}>
                        <div className={styles.formGroup}>
                          <label className={styles.label}>Duration (mins)</label>
                          <input
                            type="number"
                            className={styles.input}
                            value={rescheduleData.durationMinutes}
                            onChange={(e) => setRescheduleData({ ...rescheduleData, durationMinutes: Number(e.target.value) })}
                            required
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <label className={styles.label}>Deadline</label>
                          <input
                            type="date"
                            className={styles.input}
                            value={rescheduleData.deadline}
                            onChange={(e) => setRescheduleData({ ...rescheduleData, deadline: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                        <button type="button" className={styles.btnSecondary} onClick={() => setEditingTest(null)}>
                          Cancel
                        </button>
                        <button type="submit" className={styles.btnPrimary}>
                          Save Schedule
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: CREATE TEST */}
          {activeTab === 'CREATE' && (
            <form onSubmit={handleCreateTest} className={styles.formCard}>
              <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#1E293B' }}>
                Create New Assessment & Assign Schedule
              </h4>

              <div className={styles.formGrid2}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Test Title *</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Unit 3 Test: Dynamic Programming & Graphs"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Subject *</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGrid3}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Target Classroom</label>
                  <select
                    className={styles.select}
                    value={formData.classroomId}
                    onChange={(e) => setFormData({ ...formData, classroomId: e.target.value })}
                  >
                    {classrooms.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.className} ({cls.subject})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Department</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Academic Year & Semester</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={`${formData.academicYear} • Sem ${formData.semester}`}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  />
                </div>
              </div>

              {/* Schedule Inputs */}
              <div style={{ background: '#FAF8FF', padding: '16px', borderRadius: '12px', border: '1px solid #E9D5FF' }}>
                <h5 style={{ margin: '0 0 12px 0', fontSize: '0.85rem', fontWeight: 800, color: '#6D28D9' }}>
                  📅 Schedule Availability Window
                </h5>
                <div className={styles.formGrid3}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Start Date</label>
                    <input
                      type="date"
                      className={styles.input}
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Start Time</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={formData.startTime}
                      onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Test Duration (Minutes)</label>
                    <input
                      type="number"
                      className={styles.input}
                      value={formData.durationMinutes}
                      onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div className={styles.formGrid3} style={{ marginTop: '12px' }}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>End Date</label>
                    <input
                      type="date"
                      className={styles.input}
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>End Time</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={formData.endTime}
                      onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Submission Deadline</label>
                    <input
                      type="date"
                      className={styles.input}
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Instructions & Description */}
              <div className={styles.formGrid2}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Student Instructions</label>
                  <textarea
                    className={styles.textarea}
                    value={formData.instructions}
                    onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Syllabus / Description</label>
                  <textarea
                    className={styles.textarea}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              {/* Question Builder */}
              <div className={styles.questionBuilderBox}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h5 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#6D28D9' }}>
                    ❓ Question Builder ({questions.length} Questions • {questions.reduce((a, b) => a + (b.marks || 4), 0)} Total Marks)
                  </h5>
                </div>

                {/* List of Added Questions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {questions.map((q, qIdx) => (
                    <div key={q.id || qIdx} className={styles.addedQuestionCard}>
                      <div>
                        <strong>{qIdx + 1}. {q.question}</strong>
                        <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                          Type: <strong>{q.type}</strong> • Award: <strong>{q.marks || 4} Marks</strong> • Topic: {q.topic}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        style={{ color: '#DC2626' }}
                        onClick={() => setQuestions(questions.filter((_, idx) => idx !== qIdx))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add New Question Inputs */}
                <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '10px', border: '1px solid #E9D5FF', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className={styles.formGrid2}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Question Type</label>
                      <select
                        className={styles.select}
                        value={newQ.type}
                        onChange={(e) => setNewQ({ ...newQ, type: e.target.value })}
                      >
                        <option value="MCQ">Multiple Choice (MCQ)</option>
                        <option value="MULTI_SELECT">Multiple Select Checkbox</option>
                        <option value="TRUE_FALSE">True or False</option>
                        <option value="SHORT_ANSWER">Short Answer (Keyword)</option>
                        <option value="DESCRIPTIVE">Descriptive (Teacher Evaluated)</option>
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Marks</label>
                      <input
                        type="number"
                        className={styles.input}
                        value={newQ.marks}
                        onChange={(e) => setNewQ({ ...newQ, marks: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Question Prompt *</label>
                    <textarea
                      className={styles.textarea}
                      placeholder="Enter question statement..."
                      value={newQ.question}
                      onChange={(e) => setNewQ({ ...newQ, question: e.target.value })}
                    />
                  </div>

                  {(newQ.type === 'MCQ' || newQ.type === 'MULTI_SELECT') && (
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Options (one per line)</label>
                      <textarea
                        className={styles.textarea}
                        value={newQ.optionsText}
                        onChange={(e) => setNewQ({ ...newQ, optionsText: e.target.value })}
                      />
                    </div>
                  )}

                  {newQ.type === 'MCQ' && (
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Correct Option Index (0 for Option A, 1 for Option B, etc.)</label>
                      <input
                        type="number"
                        className={styles.input}
                        value={newQ.correctOptionIndex}
                        onChange={(e) => setNewQ({ ...newQ, correctOptionIndex: Number(e.target.value) })}
                      />
                    </div>
                  )}

                  {newQ.type === 'SHORT_ANSWER' && (
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Authorized Exact Answer Key</label>
                      <input
                        type="text"
                        className={styles.input}
                        placeholder="e.g. Queue"
                        value={newQ.correctAnswerText}
                        onChange={(e) => setNewQ({ ...newQ, correctAnswerText: e.target.value })}
                      />
                    </div>
                  )}

                  {newQ.type === 'DESCRIPTIVE' && (
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Grading Rubric / Criteria</label>
                      <textarea
                        className={styles.textarea}
                        placeholder="Key points required for full marks..."
                        value={newQ.rubric}
                        onChange={(e) => setNewQ({ ...newQ, rubric: e.target.value })}
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="button" className={styles.btnSecondary} onClick={handleAddQuestion}>
                      + Add Question to Test
                    </button>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" className={styles.btnSecondary} onClick={() => setActiveTab('LIST')}>
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary}>
                  Publish & Synchronize Test to Students &rarr;
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: SUBMISSIONS & GRADING */}
          {activeTab === 'SUBMISSIONS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FFFFFF', padding: '16px 20px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#334155' }}>Select Test:</label>
                  <select
                    className={styles.select}
                    value={selectedTestId}
                    onChange={(e) => setSelectedTestId(e.target.value)}
                  >
                    {tests.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>
                  Total Submissions: {submissions.length}
                </div>
              </div>

              {/* Submissions Table */}
              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Student Scholar</th>
                      <th>Submitted At</th>
                      <th>Score</th>
                      <th>Percentage</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                          No student submissions recorded yet for this test.
                        </td>
                      </tr>
                    ) : (
                      submissions.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <strong>{s.studentName || 'Student'}</strong>
                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>ID: {s.studentId}</div>
                          </td>
                          <td>
                            {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : 'In Progress'}
                          </td>
                          <td>
                            <strong>{s.score}</strong> / {s.totalMarks}
                          </td>
                          <td>
                            <strong style={{ color: '#7C18D4' }}>{s.percentage}%</strong>
                          </td>
                          <td>
                            <span
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                padding: '3px 8px',
                                borderRadius: '9999px',
                                background: s.status === 'GRADED' ? '#ECFDF5' : '#FEF3C7',
                                color: s.status === 'GRADED' ? '#047857' : '#B45309',
                              }}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={styles.btnSecondary}
                              onClick={() => {
                                setEvaluatingSub(s);
                                const initialScores: Record<string, { marks: number; comment: string }> = {};
                                (s.questionBreakdown || []).forEach((qb: any) => {
                                  initialScores[qb.questionId] = {
                                    marks: qb.marksAwarded || 0,
                                    comment: qb.teacherComment || '',
                                  };
                                });
                                setEvalScores(initialScores);
                                setEvalFeedback(s.teacherFeedback || '');
                              }}
                            >
                              ✏️ Grade / Review
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Evaluate Drawer / Modal */}
              {evaluatingSub && (
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 11000,
                    padding: '16px',
                  }}
                  onClick={() => setEvaluatingSub(null)}
                >
                  <div
                    style={{
                      background: '#FFFFFF',
                      padding: '28px',
                      borderRadius: '16px',
                      maxWidth: '740px',
                      width: '100%',
                      maxHeight: '90vh',
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                      <h4 style={{ margin: 0, color: '#1E293B', fontSize: '1.15rem', fontWeight: 800 }}>
                        Evaluate Submission: {evaluatingSub.studentName} ({evaluatingSub.studentId})
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEvaluatingSub(null)}
                        style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}
                      >
                        &times;
                      </button>
                    </div>

                    <form onSubmit={handleSaveEvaluation} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {(evaluatingSub.questionBreakdown || []).map((qb: any, qIdx: number) => (
                        <div
                          key={qb.questionId || qIdx}
                          style={{
                            background: qb.isDescriptive ? '#FAF5FF' : '#F8FAFC',
                            border: `1px solid ${qb.isDescriptive ? '#D8B4FE' : '#E2E8F0'}`,
                            borderRadius: '10px',
                            padding: '14px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B' }}>
                              Question {qIdx + 1} ({qb.questionType})
                            </span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#7C18D4' }}>
                              Max: {qb.maxMarks} Marks
                            </span>
                          </div>

                          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{qb.questionText}</div>

                          <div style={{ background: '#FFFFFF', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}>
                            <span style={{ color: '#64748B' }}>Student Answer: </span>
                            <strong>
                              {qb.studentAnswer !== null && qb.studentAnswer !== undefined
                                ? (Array.isArray(qb.studentAnswer) ? qb.studentAnswer.join(', ') : String(qb.studentAnswer))
                                : 'None'}
                            </strong>
                          </div>

                          {/* Grade inputs */}
                          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '10px' }}>
                            <div>
                              <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Award Marks</label>
                              <input
                                type="number"
                                className={styles.input}
                                max={qb.maxMarks}
                                min={0}
                                value={evalScores[qb.questionId]?.marks ?? qb.marksAwarded ?? 0}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setEvalScores({
                                    ...evalScores,
                                    [qb.questionId]: {
                                      marks: val,
                                      comment: evalScores[qb.questionId]?.comment || '',
                                    },
                                  });
                                }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Teacher Comment</label>
                              <input
                                type="text"
                                className={styles.input}
                                placeholder="Feedback for student..."
                                value={evalScores[qb.questionId]?.comment ?? qb.teacherComment ?? ''}
                                onChange={(e) => {
                                  setEvalScores({
                                    ...evalScores,
                                    [qb.questionId]: {
                                      marks: evalScores[qb.questionId]?.marks || 0,
                                      comment: e.target.value,
                                    },
                                  });
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className={styles.formGroup}>
                        <label className={styles.label}>Overall Teacher Feedback</label>
                        <textarea
                          className={styles.textarea}
                          placeholder="General performance feedback..."
                          value={evalFeedback}
                          onChange={(e) => setEvalFeedback(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                        <button type="button" className={styles.btnSecondary} onClick={() => setEvaluatingSub(null)}>
                          Cancel
                        </button>
                        <button type="submit" className={styles.btnPrimary}>
                          Save Evaluation & Post Grade &rarr;
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
