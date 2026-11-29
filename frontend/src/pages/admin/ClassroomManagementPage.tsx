import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const ClassroomManagementPage: React.FC = () => {
  const [publicClasses, setPublicClasses] = useState<any[]>([]);
  const [privateClasses, setPrivateClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClasses = () => {
    setLoading(true);
    adminService.getClassrooms()
      .then((data) => {
        setPublicClasses(data.publicClasses || []);
        setPrivateClasses(data.privateClasses || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleArchive = async (id: string, type: 'public' | 'private') => {
    if (!window.confirm('Are you sure you want to archive this classroom?')) return;
    try {
      await adminService.updateClassroomStatus(id, 'archived', type, 'Classroom archived by administrator.');
      fetchClasses();
      alert('Classroom archived.');
    } catch (err: any) {
      alert('Action failed.');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Classroom Administration</h1>
          <p className={styles.pageDesc}>Monitor public classrooms, private cohorts, enrolled student capacities, and Google Meet integrations</p>
        </div>
      </div>

      <div className={styles.cardBox}>
        <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800 }}>Public Classrooms</h3>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Class ID</th>
                <th>Subject & Department</th>
                <th>Instructor</th>
                <th>Schedule</th>
                <th>Capacity / Enrolled</th>
                <th>Meet Integration</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>Loading classrooms...</td></tr>
              ) : (
                publicClasses.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.id}</code></td>
                    <td>
                      <div style={{ fontWeight: 800 }}>{c.subject}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{c.department}</div>
                    </td>
                    <td>{c.teacher}</td>
                    <td>{c.day} &bull; {c.startTime}</td>
                    <td>{c.enrolled} / {c.capacity}</td>
                    <td>
                      {c.meetUrl ? (
                        <a href={c.meetUrl} target="_blank" rel="noreferrer" style={{ color: '#7C18D4', fontWeight: 700, fontSize: '0.74rem' }}>
                          📹 Active Link
                        </a>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: '0.74rem' }}>Pending Link</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                        onClick={() => handleArchive(c.id, 'public')}
                      >
                        Archive
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h3 style={{ margin: '24px 0 12px', fontSize: '1rem', fontWeight: 800 }}>Private Lab Classrooms & Cohorts</h3>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Class ID</th>
                <th>Classroom Name & Subject</th>
                <th>Instructor</th>
                <th>Invite Code</th>
                <th>Capacity / Enrolled</th>
                <th>Status</th>
                <th>Meet Link</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {privateClasses.map((p) => {
                const isSuspended = p.status === 'SUSPENDED' || p.status === 'INACTIVE';
                return (
                  <tr key={p.classId}>
                    <td><code>{p.classId}</code></td>
                    <td>
                      <div style={{ fontWeight: 800 }}>{p.className}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{p.subject} &bull; {p.department}</div>
                    </td>
                    <td>{p.teacherName}</td>
                    <td><code style={{ background: '#EDE9FE', color: '#6B21A8', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>{p.code}</code></td>
                    <td>
                      <span style={{ fontWeight: 700, color: (p.members?.length || 0) >= (p.capacity || 40) ? '#DC2626' : '#059669' }}>
                        {p.members?.length || 0} / {p.capacity || 40}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: p.status === 'ACTIVE' ? '#D1FAE5' : '#FEE2E2',
                        color: p.status === 'ACTIVE' ? '#065F46' : '#991B1B'
                      }}>
                        {p.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td>
                      {p.meetUrl ? (
                        <a href={p.meetUrl} target="_blank" rel="noreferrer" style={{ color: '#7C18D4', fontWeight: 700, fontSize: '0.74rem' }}>
                          📹 Meet URL
                        </a>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: '0.72rem' }}>None</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          style={{
                            padding: '4px 8px',
                            fontSize: '0.72rem',
                            borderRadius: '4px',
                            border: '1px solid #CBD5E1',
                            background: isSuspended ? '#D1FAE5' : '#FEF3C7',
                            color: isSuspended ? '#065F46' : '#92400E',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          onClick={async () => {
                            const newStatus = isSuspended ? 'ACTIVE' : 'SUSPENDED';
                            await adminService.updateClassroomStatus(p.classId, newStatus, 'private', `Classroom set to ${newStatus}`);
                            fetchClasses();
                          }}
                        >
                          {isSuspended ? 'Activate' : 'Suspend'}
                        </button>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          onClick={() => handleArchive(p.classId, 'private')}
                        >
                          Archive
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
