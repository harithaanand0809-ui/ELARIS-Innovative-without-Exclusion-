import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { resolveApiUrl } from '../../services/api';
import { CertificateViewModal } from '../../components/certificates/CertificateViewModal';
import styles from './ReturningLearnerCertificatesPage.module.css';

interface CertificateItem {
  _id?: string;
  id?: string;
  certificateId?: string;
  certificateNumber?: string;
  studentId: string;
  studentName: string;
  teacherId?: string;
  teacherName?: string;
  issuingAuthority?: string;
  courseName?: string;
  courseTitle?: string;
  classroomName?: string;
  classroomId?: string;
  achievementTitle?: string;
  certificateType?: string;
  certificateCategory?: string;
  category?: string;
  templateId?: string;
  verificationStatus?: 'Valid' | 'Revoked' | 'Expired';
  verificationToken?: string;
  qrCodeData?: string;
  pdfStorageUrl?: string;
  issueDate?: string;
  issuedAt?: string | Date;
  createdAt?: string;
  rank?: number;
  score?: number;
}

export const ReturningLearnerCertificatesPage: React.FC = () => {
  const navigate = useNavigate();

  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [stats, setStats] = useState({
    totalCertificates: 0,
    validCertificates: 0,
    revokedCount: 0,
    goldCount: 0,
    silverCount: 0,
    bronzeCount: 0,
    meritCount: 0,
    verifiedSkillsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [selectedCert, setSelectedCert] = useState<CertificateItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentService.getCertificates({
        category: activeTab !== 'ALL' ? activeTab : undefined,
        search: searchQuery.trim() || undefined,
        sort: sortBy,
      });

      const certList = data.certificates || [];
      setCertificates(certList);

      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err: any) {
      console.error('Failed to load returning learner certificates:', err);
      showToast('Failed to load certificates. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, sortBy]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCertificates();
  };

  const handleDownloadPdf = (cert: CertificateItem) => {
    if (cert.verificationStatus === 'Revoked') {
      showToast('Revoked certificates cannot be downloaded.', 'error');
      return;
    }
    const id = cert.certificateNumber || cert.certificateId || cert._id || cert.id;
    if (!id) {
      showToast('Certificate reference missing for download.', 'error');
      return;
    }
    const downloadUrl = resolveApiUrl(`/api/student/certificates/${id}/download`);
    window.open(downloadUrl, '_blank');
    showToast(`Downloading official PDF for ${cert.achievementTitle || cert.certificateNumber}...`, 'success');
  };

  const tabs = [
    { id: 'ALL', label: 'All Certificates', icon: '📜' },
    { id: 'PUBLIC_CLASSROOM', label: 'Public Classroom', icon: '🏛️' },
    { id: 'PRIVATE_CLASSROOM', label: 'Private Classroom', icon: '🔒' },
    { id: 'COURSE_COMPLETION', label: 'Course Completion', icon: '📘' },
    { id: 'ACADEMIC_EXCELLENCE', label: 'Academic Achievement', icon: '🥇' },
    { id: 'WORKSHOP_TRAINING', label: 'Workshop & Training', icon: '⚙️' },
    { id: 'SPECIAL_ACHIEVEMENT', label: 'Special Recognition', icon: '🏆' },
  ];

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getCategoryBadge = (category?: string, certType?: string) => {
    if (category === 'PUBLIC_CLASSROOM') return '🏛️ Public Classroom';
    if (category === 'PRIVATE_CLASSROOM') return '🔒 Private Classroom';
    if (category === 'COURSE_COMPLETION') return '📘 Course Completion';
    if (category === 'WORKSHOP_TRAINING') return '⚙️ Workshop Training';
    if (category === 'ASSESSMENT_ACHIEVEMENT') return '📝 Assessment Merit';
    if (category === 'SPECIAL_ACHIEVEMENT') return '🏆 Special Recognition';
    if (certType && certType.includes('Excellence')) return '🥇 Academic Excellence';
    if (certType && certType.includes('Participation')) return '🤝 Participation';
    return '📜 Academic Certificate';
  };

  // Filter and sort list client-side
  const filteredCerts = certificates
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (c.achievementTitle && c.achievementTitle.toLowerCase().includes(q)) ||
        (c.courseTitle && c.courseTitle.toLowerCase().includes(q)) ||
        (c.courseName && c.courseName.toLowerCase().includes(q)) ||
        (c.teacherName && c.teacherName.toLowerCase().includes(q)) ||
        (c.certificateNumber && c.certificateNumber.toLowerCase().includes(q)) ||
        (c.certificateId && c.certificateId.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        const timeA = new Date(a.issueDate || a.issuedAt || a.createdAt || 0).getTime();
        const timeB = new Date(b.issueDate || b.issuedAt || b.createdAt || 0).getTime();
        return timeA - timeB;
      }
      if (sortBy === 'title') {
        return (a.achievementTitle || '').localeCompare(b.achievementTitle || '');
      }
      // default: newest first
      const timeA = new Date(a.issueDate || a.issuedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.issueDate || b.issuedAt || b.createdAt || 0).getTime();
      return timeB - timeA;
    });

  const totalHonors =
    (stats.goldCount || 0) +
    (stats.silverCount || 0) +
    (stats.bronzeCount || 0) +
    (stats.meritCount || 0);

  return (
    <div className={styles.container}>
      {/* 1. TOP HEADER BANNER & STATS STRIP */}
      <div className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.bannerLeft}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => navigate('/returning-learner/dashboard')}
              aria-label="Back to Dashboard"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>
            <div className={styles.titleArea}>
              <div className={styles.breadcrumb}>
                <span>Returning Learner</span>
                <span>/</span>
                <span>My Certificates</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>🎓</span> My Certificates &amp; Credentials
              </h1>
            </div>
          </div>

          <div className={styles.policyBadge}>
            <span>🛡️ Verifiable Official Credentials • Issued by Teachers</span>
          </div>
        </div>

        <p className={styles.bannerSubtitle}>
          View and download tamper-evident digital certificates awarded to you by ELARIS verified teachers for your Public &amp; Private Classrooms, Course Completions, and Academic Milestones.
        </p>

        {/* Real-time KPI Stats Strip */}
        <div className={styles.statsStrip}>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>📜</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{stats.totalCertificates}</span>
              <span className={styles.statLabel}>Total Certificates</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>✅</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{stats.validCertificates}</span>
              <span className={styles.statLabel}>Valid &amp; Verified</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🏆</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>{totalHonors}</span>
              <span className={styles.statLabel}>Honors &amp; Merits</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>👨‍🏫</span>
            <div className={styles.statInfo}>
              <span className={styles.statVal}>Teacher-Issued</span>
              <span className={styles.statLabel}>Official Faculty Seal</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CATEGORY TABS */}
      <div className={styles.tabsRow} role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`${styles.tabBtn} ${activeTab === tab.id ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 3. SECTION CONTAINER WITH SEARCH, FILTER & CERTIFICATES */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>🏅</span>
            <div>
              <h2 className={styles.sectionTitle}>
                {tabs.find((t) => t.id === activeTab)?.label || 'All Certificates'}
              </h2>
              <p className={styles.sectionSubtitle}>
                Issued directly to your returning learner account by verified teachers
              </p>
            </div>
            <span className={styles.sectionCount}>
              {filteredCerts.length} {filteredCerts.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>

          <div className={styles.filtersRow}>
            <form onSubmit={handleSearchSubmit} className={styles.searchBox}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder="Search certificate title, teacher, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>

            <select
              className={styles.filterSelect}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort certificates"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="title">Sort: Title (A-Z)</option>
            </select>

            <button
              type="button"
              className={styles.refreshBtn}
              onClick={fetchCertificates}
              title="Refresh Certificates"
            >
              <span>🔄</span> Refresh
            </button>
          </div>
        </div>

        {/* LOADING STATE */}
        {loading && (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>⏳</span>
            <h3 className={styles.emptyTitle}>Loading Certificates...</h3>
            <p className={styles.emptyDesc}>
              Connecting to ELARIS verified credentials registry.
            </p>
          </div>
        )}

        {/* EMPTY STATE - STRICT REAL DATA REQUIREMENT */}
        {!loading && filteredCerts.length === 0 && (
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji}>📜</span>
            <h3 className={styles.emptyTitle}>No Certificates Yet</h3>
            <p className={styles.emptyDesc}>
              Your certificates will appear here automatically when your teacher issues them through the Teacher Portal.
            </p>
          </div>
        )}

        {/* CERTIFICATES CARDS GRID */}
        {!loading && filteredCerts.length > 0 && (
          <div className={styles.cardsGrid}>
            {filteredCerts.map((cert) => {
              const isRevoked = cert.verificationStatus === 'Revoked';
              const isExpired = cert.verificationStatus === 'Expired';
              const certId = cert.certificateNumber || cert.certificateId || 'CERT-RECORD';

              return (
                <div key={cert._id || cert.id || certId} className={styles.certCard}>
                  {/* Card Top: Category and Status Badge */}
                  <div className={styles.certCardTop}>
                    <span className={styles.categoryTag}>
                      {getCategoryBadge(cert.certificateCategory || cert.category, cert.certificateType)}
                    </span>

                    {isRevoked ? (
                      <span className={styles.statusRevoked}>
                        <span>⚠️</span> Revoked
                      </span>
                    ) : isExpired ? (
                      <span className={styles.statusRevoked} style={{ background: '#FEF3C7', color: '#92400E', borderColor: '#FCD34D' }}>
                        <span>⌛</span> Expired
                      </span>
                    ) : (
                      <span className={styles.statusValid}>
                        <span>✓</span> Valid
                      </span>
                    )}
                  </div>

                  {/* Header: Title and Course */}
                  <div className={styles.certHead}>
                    <h3 className={styles.certTitle}>
                      {cert.achievementTitle || 'Certificate of Completion'}
                    </h3>
                    <p className={styles.courseName}>
                      <span>📖</span> {cert.courseTitle || cert.courseName || (cert.certificateCategory === 'PRIVATE_CLASSROOM' ? 'Private Mentorship Cohort' : 'Public Learning Cohort')}
                    </p>
                  </div>

                  {/* Details List */}
                  <div className={styles.detailsList}>
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Certificate Type:</span>
                      <span className={styles.detailValue}>{cert.certificateType || 'Academic Certificate'}</span>
                    </div>
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Learner Name:</span>
                      <span className={styles.detailValue}>{cert.studentName}</span>
                    </div>
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Issuing Teacher:</span>
                      <span className={styles.detailValue}>
                        {cert.teacherName || cert.issuingAuthority || 'ELARIS Teacher'}
                      </span>
                    </div>
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Subject / Course:</span>
                      <span className={styles.detailValue}>{cert.courseTitle || cert.courseName || 'General Curriculum'}</span>
                    </div>
                    {cert.classroomName && (
                      <div className={styles.detailRow}>
                        <span className={styles.detailLabel}>Classroom:</span>
                        <span className={styles.detailValue}>{cert.classroomName}</span>
                      </div>
                    )}
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Issue Date:</span>
                      <span className={styles.detailValue}>{formatDate(cert.issueDate || cert.createdAt)}</span>
                    </div>
                    {cert.score !== undefined && cert.score > 0 && (
                      <div className={styles.detailRow}>
                        <span className={styles.detailLabel}>Score / Rank:</span>
                        <span className={styles.detailValue}>
                          {cert.score}% {cert.rank ? `(Rank #${cert.rank})` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Certificate ID */}
                  <div className={styles.certIdBox}>
                    <span style={{ color: '#64748B' }}>Certificate ID:</span>
                    <span className={styles.certIdCode}>{certId}</span>
                  </div>

                  {/* Card Actions: View & Download */}
                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={styles.btnView}
                      onClick={() => setSelectedCert(cert)}
                    >
                      <span>👁️</span> View Certificate
                    </button>
                    <button
                      type="button"
                      className={`${styles.btnDownload} ${isRevoked ? styles.btnDisabled : ''}`}
                      disabled={isRevoked}
                      onClick={() => handleDownloadPdf(cert)}
                      title={isRevoked ? 'Cannot download revoked certificate' : 'Download official PDF'}
                    >
                      <span>📥</span> Download PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AUTHENTIC CERTIFICATE VIEW MODAL */}
      {selectedCert && (
        <CertificateViewModal
          certificate={selectedCert}
          onClose={() => setSelectedCert(null)}
        />
      )}

      {/* TOAST MESSAGE */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === 'success' ? styles.toastSuccess : styles.toastError
          }`}
        >
          <span>{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};

export default ReturningLearnerCertificatesPage;
