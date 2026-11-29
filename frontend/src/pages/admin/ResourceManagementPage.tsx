import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const ResourceManagementPage: React.FC = () => {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Resource Modal
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [resourceType, setResourceType] = useState('PDF');
  const [fileSize, setFileSize] = useState('8.5 MB');

  const fetchResources = () => {
    setLoading(true);
    adminService.getResources()
      .then((data) => setResources(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;
    try {
      await adminService.createResource({
        title: title.trim(),
        subject: subject.trim(),
        resourceType,
        fileSize,
        downloadUrl: '/assets/sample-notes-dsa.pdf',
      });
      setTitle('');
      setSubject('');
      setNewModalOpen(false);
      fetchResources();
      alert('Learning resource published to digital library and offline cache.');
    } catch (err: any) {
      alert('Failed to publish resource.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this learning resource?')) return;
    try {
      await adminService.deleteResource(id);
      fetchResources();
    } catch (err: any) {
      alert('Delete failed.');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Learning Resources & E-Library Management</h1>
          <p className={styles.pageDesc}>Upload, catalog, and manage authorized study materials, audiobooks, and offline packages</p>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={() => setNewModalOpen(true)}>
          + Upload Study Resource
        </button>
      </div>

      <div className={styles.cardBox}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Resource ID</th>
                <th>Title</th>
                <th>Subject</th>
                <th>Format</th>
                <th>Size</th>
                <th>Access Policy</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px' }}>Loading resources...</td></tr>
              ) : (
                resources.map((r) => (
                  <tr key={r.id}>
                    <td><code>{r.id}</code></td>
                    <td style={{ fontWeight: 800 }}>{r.title}</td>
                    <td>{r.subject}</td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgePurple}`}>{r.resourceType}</span>
                    </td>
                    <td>{r.fileSize}</td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgeGreen}`}>BPL Eligible ✓</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                        onClick={() => handleDelete(r.id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {newModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setNewModalOpen(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Upload New Educational Resource</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setNewModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Resource Title</label>
                <input
                  type="text"
                  placeholder="e.g. Discrete Mathematics Formula Handbook"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Subject / Department</label>
                <input
                  type="text"
                  placeholder="e.g. Mathematics"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Format</label>
                  <select value={resourceType} onChange={(e) => setResourceType(e.target.value)} className={styles.selectInput} style={{ width: '100%' }}>
                    <option value="PDF">PDF Document</option>
                    <option value="Audiobook">Audiobook / MP3</option>
                    <option value="Slides">Presentation Slides</option>
                    <option value="Notes">Typed Notes</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>File Size</label>
                  <input
                    type="text"
                    value={fileSize}
                    onChange={(e) => setFileSize(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setNewModalOpen(false)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn}>Publish Resource &rarr;</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
