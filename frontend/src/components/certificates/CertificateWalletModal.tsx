import React, { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import { resolveApiUrl } from '../../services/api';
import { CertificateViewModal } from './CertificateViewModal';
import styles from './CertificateWalletModal.module.css';

interface CertificateWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CertificateWalletModal: React.FC<CertificateWalletModalProps> = ({ isOpen, onClose }) => {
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
      setCertificates(data.certificates);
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
    if (isOpen) {
      fetchCertificates();
    }
  }, [isOpen, activeTab, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCertificates();
  };

  const handleShare = (cert: any) => {
    const url = `${window.location.origin}/verify-certificate/${cert.certificateNumber || cert.certificateId}`;
    navigator.clipboard.writeText(url);
    alert(`Verifiable credential link copied to clipboard:\n${url}`);
  };

  const handleDownloadPdf = (cert: any) => {
    const id = cert.certificateId || cert.id || cert.certificateNumber;
    const downloadUrl = resolveApiUrl(`/api/student/certificates/${id}/download`);
    window.open(downloadUrl, '_blank');
  };

  if (!isOpen) return null;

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
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleWrap}>
            <span className={styles.headerIcon}>🎓</span>
            <div>
              <h2 className={styles.headerTitle}>Digital Certificates & Credentials Wallet</h2>
              <p className={styles.headerSubtitle}>
                Authentic, tamper-evident verifiable credentials awarded across Public Classrooms, Courses, Assessments & Workshops
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Top KPI Metrics Bar */}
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
              <span className={styles.kpiValue}>{stats.goldCount} Gold / {stats.silverCount + stats.bronzeCount + stats.meritCount} Honors</span>
              <span className={styles.kpiLabel}>Cohort Top Honors</span>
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

        {/* Tab Navigation */}
        <div className={styles.tabsRow}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`${styles.tabBtn} ${activeTab === tab.id ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className={styles.tabIcon}>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Search & Sort Filter Bar */}
        <div className={styles.filterBar}>
          <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
            <input
              type="text"
              placeholder="Search by certificate title, skill, or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
            <button type="submit" className={styles.searchBtn}>Search</button>
          </form>

          <div className={styles.sortWrapper}>
            <label className={styles.sortLabel}>Sort By:</label>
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

        {/* Certificates Grid Container */}
        <div className={styles.certificatesList}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading your verified credentials...</p>
            </div>
          ) : certificates.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>🎓</span>
              <h4>No Certificates Yet</h4>
              <p>Your earned certificates will appear here once they are officially issued.</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {certificates.map((cert) => {
                const isGold = cert.rank === 1 || cert.templateId === 'gold_honors';
                const isSilver = cert.rank === 2 || cert.templateId === 'silver_honors';
                const isBronze = cert.rank === 3 || cert.templateId === 'bronze_honors';
                const isMerit = cert.rank === 4 || cert.rank === 5 || cert.templateId === 'merit_distinction';

                return (
                  <div
                    key={cert.id}
                    className={`${styles.certCard} ${isGold ? styles.goldCardBorder : isSilver ? styles.silverCardBorder : isBronze ? styles.bronzeCardBorder : ''}`}
                  >
                    {/* Top Row: Category Pill & Rank Badge */}
                    <div className={styles.cardHeader}>
                      <span className={styles.categoryPill}>
                        {cert.category?.replace(/_/g, ' ')}
                      </span>
                      {cert.rank ? (
                        <span className={isGold ? styles.rankGold : isSilver ? styles.rankSilver : isBronze ? styles.rankBronze : styles.rankMerit}>
                          {cert.rank === 1 ? '🥇 TOP 1 GOLD' : cert.rank === 2 ? '🥈 TOP 2 SILVER' : cert.rank === 3 ? '🥉 TOP 3 BRONZE' : `🎖️ TOP ${cert.rank} MERIT`}
                        </span>
                      ) : (
                        <span className={styles.badgeVerified}>✓ VERIFIED</span>
                      )}
                    </div>

                    {/* Certificate Title & Subject */}
                    <h4 className={styles.cardTitle}>{cert.title}</h4>
                    <p className={styles.cardIssuer}>
                      🏛️ {cert.issuingOrganization} &bull; <strong>{cert.issueDate}</strong>
                    </p>

                    {/* Credential Number & Score */}
                    <div className={styles.cardMetaRow}>
                      <span className={styles.credId}>
                        ID: <code>{cert.certificateNumber}</code>
                      </span>
                      {cert.percentage !== null && cert.percentage !== undefined && (
                        <span className={styles.scorePill}>
                          Score: {cert.percentage}% {cert.grade ? `(${cert.grade})` : ''}
                        </span>
                      )}
                    </div>

                    {/* Skills Tags */}
                    {cert.skillsAcquired && cert.skillsAcquired.length > 0 && (
                      <div className={styles.cardSkills}>
                        {cert.skillsAcquired.slice(0, 4).map((skill: string, idx: number) => (
                          <span key={idx} className={styles.cardSkillTag}>
                            {skill}
                          </span>
                        ))}
                        {cert.skillsAcquired.length > 4 && (
                          <span className={styles.cardSkillTagMore}>
                            +{cert.skillsAcquired.length - 4} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.viewBtn}
                        onClick={() => setSelectedCert(cert)}
                      >
                        👁️ View Certificate
                      </button>
                      <button
                        type="button"
                        className={styles.downloadBtn}
                        onClick={() => handleDownloadPdf(cert)}
                      >
                        📥 Download PDF
                      </button>
                      <a
                        href={`/verify-certificate/${cert.certificateNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.verifyLink}
                      >
                        🛡️ Verify
                      </a>
                      <button
                        type="button"
                        className={styles.shareBtn}
                        onClick={() => handleShare(cert)}
                        title="Copy Public Link"
                      >
                        🔗
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Certificate View & Print Modal */}
        {selectedCert && (
          <CertificateViewModal
            certificate={selectedCert}
            onClose={() => setSelectedCert(null)}
          />
        )}
      </div>
    </div>
  );
};
