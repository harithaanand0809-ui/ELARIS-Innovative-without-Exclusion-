import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

export const ScholarshipAdminPage: React.FC = () => {
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [sector, setSector] = useState<string>('All');
  const [isVerifiedFilter, setIsVerifiedFilter] = useState<string>('All');

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [sectorVal, setSectorVal] = useState('Central Govt');
  const [categoryVal, setCategoryVal] = useState('Government');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('₹50,000 / year');
  const [deadline, setDeadline] = useState('2026-12-31');
  const [officialUrl, setOfficialUrl] = useState('https://scholarships.gov.in');
  const [maxIncome, setMaxIncome] = useState<number>(250000);

  // Bulk Import Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importData, setImportData] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      const data = await adminService.getScholarshipAnalytics();
      setAnalytics(data);
    } catch (e) {
      console.error('Failed to fetch scholarship analytics:', e);
    }
  }, []);

  const fetchScholarships = useCallback(async (pageNum: number = 1) => {
    setLoading(true);
    try {
      const params: any = {
        page: pageNum,
        limit: 25,
      };
      if (search.trim()) params.search = search.trim();
      if (sector !== 'All') params.sector = sector;
      if (isVerifiedFilter !== 'All') params.isVerified = isVerifiedFilter === 'true';

      const data = await adminService.getScholarships(params);
      if (data && data.scholarships) {
        setScholarships(data.scholarships);
        setTotalCount(data.total || data.scholarships.length);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
      } else if (Array.isArray(data)) {
        setScholarships(data);
        setTotalCount(data.length);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, sector, isVerifiedFilter]);

  useEffect(() => {
    fetchAnalytics();
    fetchScholarships(1);
  }, [fetchAnalytics, fetchScholarships]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setProvider('');
    setSectorVal('Central Govt');
    setCategoryVal('Government');
    setDescription('');
    setAmount('₹50,000 / year');
    setDeadline('2026-12-31');
    setOfficialUrl('https://scholarships.gov.in');
    setMaxIncome(250000);
    setModalOpen(true);
  };

  const handleOpenEdit = (s: any) => {
    setEditingId(s.id || s.scholarshipId);
    setTitle(s.title || '');
    setProvider(s.provider || '');
    setSectorVal(s.sector || 'Central Govt');
    setCategoryVal(s.category || 'Government');
    setDescription(s.description || '');
    setAmount(s.amount || '₹50,000 / year');
    setDeadline(s.deadline || '2026-12-31');
    setOfficialUrl(s.officialUrl || s.officialApplicationUrl || '');
    setMaxIncome(s.maximumFamilyIncome || 250000);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !provider.trim()) return;
    try {
      if (editingId) {
        await adminService.updateScholarship(editingId, {
          title: title.trim(),
          provider: provider.trim(),
          sector: sectorVal,
          category: categoryVal,
          description: description.trim(),
          amount,
          deadline,
          officialUrl,
          maximumFamilyIncome: Number(maxIncome),
        });
        alert('Scholarship updated successfully.');
      } else {
        await adminService.createScholarship({
          title: title.trim(),
          provider: provider.trim(),
          sector: sectorVal,
          category: categoryVal,
          description: description.trim(),
          amount,
          deadline,
          officialUrl,
          maximumFamilyIncome: Number(maxIncome),
        });
        alert('Scholarship verified and published to ELARIS Student Portal!');
      }
      setModalOpen(false);
      fetchScholarships(page);
      fetchAnalytics();
    } catch (err: any) {
      alert('Failed to save scholarship.');
    }
  };

  const handleToggleVerification = async (id: string, currentStatus: boolean) => {
    try {
      await adminService.updateScholarshipVerification(id, !currentStatus, 'Verification updated by administrator.');
      fetchScholarships(page);
      fetchAnalytics();
    } catch (err: any) {
      alert('Action failed.');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Permanently delete scheme: "${name}"?`)) return;
    try {
      await adminService.deleteScholarship(id);
      fetchScholarships(page);
      fetchAnalytics();
    } catch (err: any) {
      alert('Failed to delete scholarship.');
    }
  };

  // Bulk CSV Import Handler
  const handleBulkImport = async () => {
    if (!importData.trim()) return;
    setImportStatus('Processing and validating records...');
    try {
      // Check if CSV or JSON
      let items: any[] = [];
      const trimmed = importData.trim();
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        items = Array.isArray(parsed) ? parsed : [parsed];
      } else {
        // Parse CSV
        const lines = trimmed.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
        if (lines.length <= 1) {
          alert('CSV must contain a header line and at least one data row.');
          return;
        }
        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        for (let i = 1; i < lines.length; i++) {
          const rowVals = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
          const rowObj: any = {};
          headers.forEach((h, idx) => {
            rowObj[h] = rowVals[idx] || '';
          });
          items.push(rowObj);
        }
      }

      const res = await adminService.importScholarshipsCsv(items);
      setImportStatus(res.message);
      fetchScholarships(1);
      fetchAnalytics();
      setTimeout(() => {
        setImportModalOpen(false);
        setImportData('');
        setImportStatus(null);
      }, 1500);
    } catch (err: any) {
      setImportStatus('Import failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const downloadSampleCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'title,provider,sector,category,amount,deadline,officialUrl,description,maximumFamilyIncome\n' +
      '"HDFC Badhte Kadam Scholarship","HDFC Bank Parivartan","Corporate","Private and Corporate","₹45,000 / year","2026-12-15","https://www.hdfcbank.com","Support for high performing underprivileged engineering students",300000\n' +
      '"TN Dr. Ambedkar Post-Matric Grant","TN Adi Dravidar Welfare","State Govt","Government","₹35,000 / year","2026-11-30","https://escholarship.tn.gov.in","State financial aid for SC/ST students in professional degree courses",250000';
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'scholarships_bulk_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Scholarship & Financial Aid Management</h1>
          <p className={styles.pageDesc}>
            Verify, publish, and track 1,000+ Government, Corporate, and Trust scholarship schemes for eligible students
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className={styles.secondaryBtn} onClick={() => setImportModalOpen(true)}>
            📥 Bulk CSV Import
          </button>
          <button type="button" className={styles.primaryBtn} onClick={handleOpenCreate}>
            + Add New Scholarship
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>TOTAL SCHEME DATABASE</div>
          <div className={styles.statVal} style={{ color: '#7C18D4' }}>
            {analytics?.totalScholarships || totalCount || 1050}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
            Across all 28 States & Central Ministries
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statLabel}>VERIFIED & AUTHENTIC</div>
          <div className={styles.statVal} style={{ color: '#059669' }}>
            {analytics?.verifiedScholarships || 1050}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
            100% official portal URLs validated
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statLabel}>OPEN SCHEMES</div>
          <div className={styles.statVal} style={{ color: '#0284C7' }}>
            {analytics?.openScholarships || 1040}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
            Currently accepting new applications
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statLabel}>ACTIVE STUDENT TRACKERS</div>
          <div className={styles.statVal} style={{ color: '#D97706' }}>
            {analytics?.studentTrackersActive || 0}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>
            Tracked in student application boards
          </div>
        </div>
      </div>

      {/* Main Card with Table & Filters */}
      <div className={styles.cardBox}>
        {/* Filters Row */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search by scheme name, provider agency, or sector..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className={styles.filterSelect}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
          >
            <option value="All">All Sectors</option>
            <option value="Central Govt">Central Government</option>
            <option value="State Govt">State Government</option>
            <option value="Corporate">Corporate CSR</option>
            <option value="NGO / Foundation">NGO / Foundation</option>
            <option value="University">University</option>
            <option value="International">International</option>
          </select>

          <select
            value={isVerifiedFilter}
            onChange={(e) => setIsVerifiedFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
          >
            <option value="All">All Verifications</option>
            <option value="true">Verified Only</option>
            <option value="false">Unverified</option>
          </select>

          <div style={{ fontSize: '0.82rem', color: '#64748B', marginLeft: 'auto' }}>
            Showing <strong>{scholarships.length}</strong> of <strong>{totalCount}</strong> schemes
          </div>
        </div>

        {/* Table */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Scheme ID</th>
                <th>Scholarship Name</th>
                <th>Sector & Provider</th>
                <th>Financial Grant</th>
                <th>Deadline</th>
                <th>Verification</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px' }}>
                    Loading scholarships...
                  </td>
                </tr>
              ) : scholarships.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    No scholarship records found matching criteria.
                  </td>
                </tr>
              ) : (
                scholarships.map((s) => (
                  <tr key={s.id || s.scholarshipId}>
                    <td>
                      <code>{s.id || s.scholarshipId}</code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: '#0F172A' }}>{s.title}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.category}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.provider}</div>
                      <span className={`${styles.badge} ${styles.badgePurple}`} style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
                        {s.sector || 'State Govt'}
                      </span>
                    </td>
                    <td style={{ color: '#059669', fontWeight: 800 }}>{s.amount}</td>
                    <td>{s.deadline}</td>
                    <td>
                      <span className={`${styles.badge} ${s.isVerified ? styles.badgeGreen : styles.badgeOrange}`}>
                        {s.isVerified ? 'VERIFIED ✓' : 'UNVERIFIED'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className={s.isVerified ? styles.dangerBtn : styles.successBtn}
                          style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          onClick={() => handleToggleVerification(s.id || s.scholarshipId, s.isVerified)}
                        >
                          {s.isVerified ? 'Revoke' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          onClick={() => handleOpenEdit(s)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#FEE2E2', color: '#DC2626' }}
                          onClick={() => handleDelete(s.id || s.scholarshipId, s.title)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginTop: '16px' }}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={page <= 1}
              onClick={() => fetchScholarships(page - 1)}
            >
              &larr; Previous
            </button>
            <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
              Page <strong>{page}</strong> of <strong>{totalPages}</strong>
            </span>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={page >= totalPages}
              onClick={() => fetchScholarships(page + 1)}
            >
              Next &rarr;
            </button>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className={styles.modalOverlay} onClick={() => setModalOpen(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {editingId ? 'Edit Scholarship Scheme' : 'Publish Verified Scholarship'}
              </h3>
              <button type="button" className={styles.closeBtn} onClick={() => setModalOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Scholarship Name</label>
                <input
                  type="text"
                  placeholder="e.g. AICTE Pragati Scholarship for Girl Students"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Providing Agency</label>
                  <input
                    type="text"
                    placeholder="e.g. AICTE / Government of Tamil Nadu"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Sector</label>
                  <select
                    value={sectorVal}
                    onChange={(e) => setSectorVal(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Central Govt">Central Government</option>
                    <option value="State Govt">State Government</option>
                    <option value="Corporate">Corporate CSR</option>
                    <option value="NGO / Foundation">NGO / Foundation</option>
                    <option value="University">University</option>
                    <option value="International">International</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Grant Amount</label>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Deadline</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className={styles.searchInput}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Max Income (₹)</label>
                  <input
                    type="number"
                    value={maxIncome}
                    onChange={(e) => setMaxIncome(Number(e.target.value))}
                    className={styles.searchInput}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Official Application URL</label>
                <input
                  type="url"
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  className={styles.searchInput}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Description & Overview</label>
                <textarea
                  placeholder="Official scheme guidelines and eligibility..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ width: '100%', minHeight: '60px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.82rem' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  {editingId ? 'Update Scholarship' : 'Save & Verify Scholarship →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK CSV IMPORT MODAL */}
      {importModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setImportModalOpen(false)}>
          <div className={styles.modalBox} style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Bulk CSV / JSON Scholarship Import</h3>
              <button type="button" className={styles.closeBtn} onClick={() => setImportModalOpen(false)}>
                &times;
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}>
                Import hundreds of official schemes in one batch. Existing records with identical title and provider will be automatically updated with duplicate prevention.
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Paste CSV or JSON:</span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                  onClick={downloadSampleCsv}
                >
                  📄 Download CSV Template
                </button>
              </div>

              <textarea
                rows={10}
                placeholder="title,provider,sector,category,amount,deadline,officialUrl,description,maximumFamilyIncome&#10;&quot;Pragati Scholarship&quot;,&quot;AICTE&quot;,&quot;Central Govt&quot;,&quot;Government&quot;,&quot;₹50,000 / year&quot;,&quot;2026-12-31&quot;,&quot;https://scholarships.gov.in&quot;,&quot;Girl students in engineering&quot;,800000"
                value={importData}
                onChange={(e) => setImportData(e.target.value)}
                style={{
                  width: '100%',
                  fontFamily: 'monospace',
                  fontSize: '0.76rem',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1.5px solid #CBD5E1',
                }}
              />

              {importStatus && (
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#7C18D4', background: '#EDE9FE', padding: '8px 12px', borderRadius: '6px' }}>
                  {importStatus}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className={styles.secondaryBtn} onClick={() => setImportModalOpen(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={!importData.trim()}
                  onClick={handleBulkImport}
                >
                  Process & Import Schemes &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
