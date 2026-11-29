import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const NotificationsAdminPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Compose Announcement
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  const fetchAnnouncements = () => {
    setLoading(true);
    adminService.getAnnouncements()
      .then((data) => setAnnouncements(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    try {
      const res = await adminService.broadcastAnnouncement({
        title: title.trim(),
        message: message.trim(),
        targetRole,
      });
      setBroadcastMsg(res.message);
      setTitle('');
      setMessage('');
      fetchAnnouncements();
    } catch (err: any) {
      alert('Broadcast failed.');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Platform Announcements & Notifications</h1>
          <p className={styles.pageDesc}>Broadcast official platform alerts, scheduled updates, and role-targeted announcements</p>
        </div>
      </div>

      {broadcastMsg && (
        <div style={{ background: '#ECFDF5', border: '1px solid #10B981', color: '#065F46', padding: '10px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.82rem', fontWeight: 700 }}>
          {broadcastMsg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px' }}>
        {/* COMPOSE ANNOUNCEMENT FORM */}
        <div className={styles.cardBox}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 800 }}>Broadcast Platform Announcement</h3>
          <form onSubmit={handleBroadcast} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Target Audience</label>
              <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className={styles.selectInput} style={{ width: '100%' }}>
                <option value="all">Broadcast to All Users (Entire Platform)</option>
                <option value="student">Students Only</option>
                <option value="teacher">Teachers Only</option>
                <option value="tutor">Tutors Only</option>
                <option value="mentor">Mentors Only</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Announcement Title</label>
              <input
                type="text"
                placeholder="e.g. Scheduled Infrastructure Maintenance & LiveLingo Upgrades"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={styles.searchInput}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Announcement Content</label>
              <textarea
                placeholder="Type the announcement message to broadcast to all verified users..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{ width: '100%', minHeight: '90px', padding: '10px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                required
              />
            </div>
            <button type="submit" className={styles.primaryBtn} style={{ alignSelf: 'flex-start' }}>
              Broadcast Announcement &rarr;
            </button>
          </form>
        </div>

        {/* BROADCAST STREAM */}
        <div className={styles.cardBox}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 800 }}>Recent Platform Broadcasts</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {loading ? (
              <p style={{ fontSize: '0.8rem', color: '#64748B' }}>Loading broadcasts...</p>
            ) : announcements.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>No announcements broadcast yet.</p>
            ) : (
              announcements.slice(0, 6).map((a) => (
                <div key={a.id || Math.random()} style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.82rem' }}>{a.title}</strong>
                    <span style={{ fontSize: '0.68rem', color: '#94A3B8' }}>{new Date(a.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p style={{ fontSize: '0.74rem', color: '#475569', margin: '4px 0 0' }}>{a.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
