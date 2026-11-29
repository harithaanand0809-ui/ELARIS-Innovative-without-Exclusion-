import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const AssessmentAdminPage: React.FC = () => {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getAssessments()
      .then((data) => {
        setAssessments(data.assessments || []);
        setSubmissions(data.submissions || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Assessment & Examination Management</h1>
          <p className={styles.pageDesc}>Review question banks, continuous assessment schedules, and student score distributions</p>
        </div>
      </div>

      <div className={styles.cardBox}>
        <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800 }}>Continuous Assessments</h3>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Assessment ID</th>
                <th>Title</th>
                <th>Subject</th>
                <th>Questions</th>
                <th>Total Marks</th>
                <th>Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>Loading assessments...</td></tr>
              ) : (
                assessments.map((a) => (
                  <tr key={a.id}>
                    <td><code>{a.id}</code></td>
                    <td style={{ fontWeight: 800 }}>{a.title}</td>
                    <td>{a.subject}</td>
                    <td>{a.questions?.length || 5} Questions</td>
                    <td>{a.totalMarks} Marks</td>
                    <td>{a.durationMinutes} Mins</td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgeGreen}`}>{a.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h3 style={{ margin: '24px 0 12px', fontSize: '1rem', fontWeight: 800 }}>Recent Student Submissions & Marks</h3>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Submission ID</th>
                <th>Assessment</th>
                <th>Student</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Instructor Feedback</th>
                <th>Submitted Date</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr key={s.id}>
                  <td><code>{s.id}</code></td>
                  <td>{s.assessmentTitle}</td>
                  <td style={{ fontWeight: 800 }}>{s.studentId}</td>
                  <td style={{ fontWeight: 800, color: '#059669' }}>{s.score} / {s.totalMarks}</td>
                  <td>
                    <span className={`${styles.badge} ${s.percentage >= 80 ? styles.badgeGreen : styles.badgeOrange}`}>
                      {s.percentage}%
                    </span>
                  </td>
                  <td style={{ fontSize: '0.74rem', color: '#475569' }}>{s.teacherFeedback}</td>
                  <td>{new Date(s.submittedAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
