import React, { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import { resolveApiUrl } from '../../services/api';
import { CertificateViewModal } from '../../components/certificates/CertificateViewModal';
import styles from './StudentCertificatesPage.module.css';

export const StudentCertificatesPage: React.FC = () => {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({
    totalCertificates: 0,
    validCertificates: 0,
    goldCount: 0,
    silverCount: 0,
    bronzeCount: 0,
    meritCount: 0,
    verifiedSkillsCount: 0,
    averageScore: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [selectedCert, setSelectedCert] = useState<any | null>(null);

  const fetchCertificates = async () => {
    setLoading(true);
    try {
      const data = await studentService.getCertificates({
        category: activeTab !== 'ALL' ? activeTab : undefined,
        search: searchQuery || undefined,
        sort: sortBy,
      });
      setCertificates(data.certificates || []);
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to load certificates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [activeTab, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCertificates();
  };

  const handleDownloadPdf = (cert: any) => {
    const id = cert.certificateNumber || cert.certificateId || cert.id;
    window.open(resolveApiUrl(`/api/student/certificates/${id}/download`), '_blank');
  };

  const tabs = [
    { id: 'ALL', label: 'All Certificates', icon: '📜' },
    { id: 'ACADEMIC_EXCELLENCE', label: 'Academic Excellence', icon: '🥇' },
    { id: 'MERIT', label: 'Merit Certificates', icon: '🎖️' },
    { id: 'COURSE_COMPLETION', label: 'Course Completion', icon: '📘' },
    { id: 'PARTICIPATION', label: 'Participation', icon: '🤝' },
    { id: 'SPECIAL_ACHIEVEMENT', label: 'Special Achievements', icon: '🏆' },
    { id: 'PUBLIC_CLASSROOM', label: 'Public Classrooms', icon: '🏛️' },
    { id: 'PRIVATE_CLASSROOM', label: 'Private Classrooms', icon: '🔒' },
  ];

  return (
    <div className={styles.pageContainer}>
      {/* Header Banner */}
      <div className={styles.pageHeader}>
        <div className={styles.titleArea}>
          <div className={styles.headerIcon}>🎓</div>
          <div>
            <h1 className={styles.pageTitle}>E-Certificates &amp; Academic Honors Wallet</h1>
            <p className={styles.pageSubtitle}>
              Authentic, tamper-evident verifiable credentials awarded across Public Classrooms, Courses, Assessments &amp; Workshops
            </p>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className={styles.kpiContainer}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiIcon}>📜</span>
          <div>
            <span className={styles.kpiValue}>{stats.totalCertificates}</span>
            <span className={styles.kpiLabel}>Total Credentials</span>
          </div>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiIcon}>🥇</span>
          <div>
            <span className={styles.kpiValue}>
              {stats.goldCount} Gold / {stats.silverCount + stats.bronzeCount + stats.meritCount} Honors
            </span>
            <span className={styles.kpiLabel}>Cohort Top Distinctions</span>
          </div>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiIcon}>⚡</span>
          <div>
            <span className={styles.kpiValue}>{stats.verifiedSkillsCount}</span>
            <span className={styles.kpiLabel}>Competencies Verified</span>
          </div>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiIcon}>📈</span>
          <div>
            <span className={styles.kpiValue}>{stats.averageScore}%</span>
            <span className={styles.kpiLabel}>Average Achievement</span>
          </div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className={styles.filterControls}>
        <div className={styles.tabsRow}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`${styles.tabBtn} ${activeTab === tab.id ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className={styles.searchBarRow}>
          <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
            <input
              type="text"
              placeholder="Search by title, subject, skill or certificate ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
            <button type="submit" className={styles.searchBtn}>Search</button>
          </form>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={styles.sortSelect}
          >
            <option value="newest">Recently Awarded</option>
            <option value="rank">Highest Rank First</option>
            <option value="oldest">Earliest Awarded</option>
          </select>
        </div>
      </div>

      {/* Certificates Grid */}
      {loading ? (
        <div className={styles.loadingBox}>
          <p>Querying verified credential ledger...</p>
        </div>
      ) : certificates.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>🎓</span>
          <h4>No Certificates Yet</h4>
          <p>Your certificates will appear here when your teacher officially issues them.</p>
        </div>
      ) : (
        <div className={styles.certificatesGrid}>
          {certificates.map((cert) => {
            const isGold = cert.rank === 1 || cert.templateId === 'gold_honors';
            const isSilver = cert.rank === 2 || cert.templateId === 'silver_honors';
            const isBronze = cert.rank === 3 || cert.templateId === 'bronze_honors';
            const isMerit = cert.rank === 4 || cert.rank === 5 || cert.templateId === 'merit_distinction';

            return (
              <div
                key={cert.id || cert.certificateId || cert.certificateNumber}
                className={`${styles.certCard} ${isGold ? styles.goldBorder : isSilver ? styles.silverBorder : isBronze ? styles.bronzeBorder : ''}`}
              >
                <div className={styles.cardTop}>
                  <span className={styles.categoryBadge}>
                    {(cert.category || cert.certificateCategory || 'ACADEMIC').replace(/_/g, ' ')}
                  </span>
                  {cert.verificationStatus === 'Revoked' || cert.status === 'REVOKED' ? (
                    <span style={{ background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FECACA', padding: '3px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 700 }}>
                      ⚠️ REVOKED
                    </span>
                  ) : cert.rank ? (
                    <span className={`${styles.rankBadge} ${isGold ? styles.rankGold : isSilver ? styles.rankSilver : isBronze ? styles.rankBronze : styles.rankMerit}`}>
                      {cert.rank === 1 ? '🥇 TOP 1 GOLD' : cert.rank === 2 ? '🥈 TOP 2 SILVER' : cert.rank === 3 ? '🥉 TOP 3 BRONZE' : `🎖️ TOP ${cert.rank} MERIT`}
                    </span>
                  ) : (
                    <span className={styles.verifiedPill}>✓ {cert.verificationStatus || 'VERIFIED'}</span>
                  )}
                </div>

                <h3 className={styles.cardTitle}>{cert.title || cert.achievementTitle}</h3>
                <p className={styles.cardOrg}>
                  🏛️ {cert.issuingOrganization || cert.issuingAuthority} &bull; <strong>{cert.issueDate || (cert.issuedAt ? new Date(cert.issuedAt).toISOString().split('T')[0] : '')}</strong>
                </p>

                <div className={styles.cardMetaRow}>
                  <span>ID: <code className={styles.certIdCode}>{cert.certificateNumber || cert.certificateId}</code></span>
                  {cert.percentage !== null && cert.percentage !== undefined && (
                    <span className={styles.cardScore}>
                      Score: {cert.percentage}% {cert.grade ? `(${cert.grade})` : ''}
                    </span>
                  )}
                </div>

                {(cert.skillsAcquired || cert.skillsVerified) && (
                  <div className={styles.skillsRow}>
                    {(cert.skillsAcquired || cert.skillsVerified).slice(0, 4).map((skill: string, idx: number) => (
                      <span key={idx} className={styles.skillPill}>{skill}</span>
                    ))}
                  </div>
                )}

                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className={styles.viewBtn}
                    onClick={() => setSelectedCert(cert)}
                  >
                    👁️ View
                  </button>
                  <button
                    type="button"
                    className={styles.downloadBtn}
                    onClick={() => handleDownloadPdf(cert)}
                  >
                    📥 PDF
                  </button>
                  <a
                    href={`/verify-certificate/${cert.certificateNumber || cert.certificateId}`}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.verifyLink}
                  >
                    🛡️ Verify
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Certificate Modal View */}
      {selectedCert && (
        <CertificateViewModal
          onClose={() => setSelectedCert(null)}
          certificate={selectedCert}
        />
      )}
    </div>
  );
};

export default StudentCertificatesPage;
