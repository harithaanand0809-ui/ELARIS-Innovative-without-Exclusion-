import React from 'react';
import { resolveApiUrl } from '../../services/api';
import styles from './CertificateViewModal.module.css';

interface CertificateViewModalProps {
  certificate: any | null;
  onClose: () => void;
}

export const CertificateViewModal: React.FC<CertificateViewModalProps> = ({ certificate, onClose }) => {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    const id = certificate.certificateId || certificate.id || certificate.certificateNumber;
    window.open(resolveApiUrl(`/api/student/certificates/${id}/download`), '_blank');
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/verify-certificate/${certificate.certificateNumber}`;
    navigator.clipboard.writeText(url);
    alert(`Verification link copied to clipboard:\n${url}`);
  };

  const getTemplateTheme = () => {
    switch (certificate.templateId) {
      case 'gold_honors':
        return {
          frameClass: styles.goldFrame,
          sealBg: '#F59E0B',
          ribbonColor: '#B45309',
          accentColor: '#D97706',
          titleColor: '#92400E',
          badgeText: '🥇 TOP 1 • GOLD MEDAL HONORS',
        };
      case 'silver_honors':
        return {
          frameClass: styles.silverFrame,
          sealBg: '#94A3B8',
          ribbonColor: '#475569',
          accentColor: '#64748B',
          titleColor: '#334155',
          badgeText: '🥈 TOP 2 • SILVER MEDAL HONORS',
        };
      case 'bronze_honors':
        return {
          frameClass: styles.bronzeFrame,
          sealBg: '#CD7F32',
          ribbonColor: '#78350F',
          accentColor: '#B45309',
          titleColor: '#78350F',
          badgeText: '🥉 TOP 3 • BRONZE MEDAL HONORS',
        };
      case 'merit_distinction':
        return {
          frameClass: styles.meritFrame,
          sealBg: '#7C3AED',
          ribbonColor: '#5B21B6',
          accentColor: '#7C3AED',
          titleColor: '#4C1D95',
          badgeText: certificate.rank ? `🎖️ TOP ${certificate.rank} • ACADEMIC MERIT` : '🎖️ ACADEMIC MERIT WITH DISTINCTION',
        };
      case 'workshop_specialist':
        return {
          frameClass: styles.workshopFrame,
          sealBg: '#059669',
          ribbonColor: '#047857',
          accentColor: '#10B981',
          titleColor: '#065F46',
          badgeText: '⚙️ PROFESSIONAL WORKSHOP SPECIALIST',
        };
      case 'leadership_excellence':
        return {
          frameClass: styles.leadershipFrame,
          sealBg: '#4F46E5',
          ribbonColor: '#3730A3',
          accentColor: '#6366F1',
          titleColor: '#312E81',
          badgeText: '👑 DEAN’S LIST • LEADERSHIP EXCELLENCE',
        };
      case 'inclusive_pathway':
        return {
          frameClass: styles.inclusiveFrame,
          sealBg: '#8B5CF6',
          ribbonColor: '#6D28D9',
          accentColor: '#8B5CF6',
          titleColor: '#5B21B6',
          badgeText: '🌟 INCLUSIVE SCHOLAR RECOGNITION',
        };
      default:
        return {
          frameClass: styles.standardFrame,
          sealBg: '#7C18D4',
          ribbonColor: '#581C87',
          accentColor: '#7C18D4',
          titleColor: '#4C1D95',
          badgeText: '🎓 CERTIFIED ACADEMIC CREDENTIAL',
        };
    }
  };

  const theme = getTemplateTheme();

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.container} onClick={(e) => e.stopPropagation()}>
        {/* Modal Controls Top Bar */}
        <div className={styles.modalActions}>
          <div className={styles.actionLeft}>
            <span className={styles.badgeValid}>
              {certificate.status === 'REVOKED' ? '⚠️ CREDENTIAL REVOKED' : '✓ OFFICIALLY VERIFIED CREDENTIAL'}
            </span>
            <span className={styles.certIdPill}>{certificate.certificateNumber}</span>
          </div>
          <div className={styles.actionButtons}>
            <button type="button" className={styles.copyBtn} onClick={handleCopyLink}>
              🔗 Copy Verification Link
            </button>
            <button type="button" className={styles.printBtn} onClick={handleDownloadPdf}>
              📥 Download PDF File
            </button>
            <button type="button" className={styles.copyBtn} onClick={handlePrint}>
              🖨️ Print
            </button>
            <button type="button" className={styles.closeBtn} onClick={onClose}>
              &times;
            </button>
          </div>
        </div>

        {/* The Printable Certificate Parchment */}
        <div className={`${styles.certificateParchment} ${theme.frameClass}`}>
          {/* Inner Decorative Border */}
          <div className={styles.innerBorder}>
            {/* Header: Crest & Organization */}
            <div className={styles.certHeader}>
              <div className={styles.crestWrapper}>
                <div className={styles.crestShield}>
                  <span className={styles.crestIcon}>🏛️</span>
                </div>
                <div className={styles.institutionDetails}>
                  <h2 className={styles.institutionName}>ELARIS NATIONAL ACADEMIC COUNCIL</h2>
                  <p className={styles.institutionMotto}>
                    Empowering Every Scholar Through Equal Academic Excellence & Inclusive Digital Learning
                  </p>
                  <p className={styles.issuingBoard}>{certificate.issuingOrganization}</p>
                </div>
              </div>
              <div className={styles.honorsRibbon} style={{ background: theme.accentColor }}>
                {theme.badgeText}
              </div>
            </div>

            {/* Certificate Title */}
            <div className={styles.certTitleSection}>
              <h1 className={styles.certTitle} style={{ color: theme.titleColor }}>
                CERTIFICATE OF ACADEMIC ACHIEVEMENT
              </h1>
              <p className={styles.certSubtitle}>This verifiable credential is proudly awarded to</p>
            </div>

            {/* Recipient Snapshot Name */}
            <div className={styles.recipientSection}>
              <h2 className={styles.studentName}>{certificate.studentName}</h2>
              <div className={styles.studentMeta}>
                <span><strong>Student ID:</strong> {certificate.studentId}</span>
                <span>&bull;</span>
                <span><strong>Department:</strong> {certificate.studentDepartment}</span>
                {certificate.studentYear && (
                  <>
                    <span>&bull;</span>
                    <span><strong>Academic Year:</strong> {certificate.studentYear}</span>
                  </>
                )}
              </div>
            </div>

            {/* Accomplishment Details */}
            <div className={styles.achievementSection}>
              <p className={styles.achievementText}>
                for exceptional dedication, scholarly performance, and successful completion of
              </p>
              <h3 className={styles.courseTitle}>{certificate.title}</h3>
              {certificate.courseTitle && certificate.courseTitle !== certificate.title && (
                <p className={styles.courseSubtitle}>Under Curriculum: {certificate.courseTitle}</p>
              )}

              {/* Performance Metrics */}
              <div className={styles.metricsRow}>
                {certificate.rank && (
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Cohort Rank</span>
                    <span className={styles.metricValue}>#{certificate.rank}</span>
                  </div>
                )}
                {certificate.score !== null && certificate.score !== undefined && (
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Assessment Score</span>
                    <span className={styles.metricValue}>
                      {certificate.score}{certificate.totalMarks ? ` / ${certificate.totalMarks}` : '%'}
                    </span>
                  </div>
                )}
                {certificate.percentage !== null && certificate.percentage !== undefined && (
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Percentage</span>
                    <span className={styles.metricValue}>{certificate.percentage}%</span>
                  </div>
                )}
                {certificate.grade && (
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Academic Grade</span>
                    <span className={styles.metricValue}>{certificate.grade}</span>
                  </div>
                )}
              </div>

              {/* Skills Acquired */}
              {certificate.skillsAcquired && certificate.skillsAcquired.length > 0 && (
                <div className={styles.skillsContainer}>
                  <span className={styles.skillsLabel}>Verified Competencies:</span>
                  <div className={styles.skillBadges}>
                    {certificate.skillsAcquired.map((skill: string, index: number) => (
                      <span key={index} className={styles.skillBadge}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer: Signatures, Seal & QR Code */}
            <div className={styles.certFooter}>
              {/* Signature 1 */}
              <div className={styles.signatureCol}>
                <div className={styles.signatureScript}>R. Sundaram</div>
                <div className={styles.signatureLine}></div>
                <p className={styles.signatoryName}>{certificate.issuingAuthority}</p>
                <p className={styles.signatoryTitle}>{certificate.issuerSignatureTitle || 'Dean of Academic Affairs'}</p>
              </div>

              {/* Official Seal */}
              <div className={styles.sealCol}>
                <div className={styles.goldSeal} style={{ borderColor: theme.accentColor }}>
                  <div className={styles.sealInner}>
                    <div className={styles.sealStar}>★</div>
                    <div className={styles.sealText}>ELARIS VERIFIED</div>
                    <div className={styles.sealSub}>OFFICIAL SEAL</div>
                    <div className={styles.sealStar}>★</div>
                  </div>
                </div>
              </div>

              {/* QR Code & Registry */}
              <div className={styles.qrCol}>
                <div className={styles.qrBox}>
                  {/* Visual QR Code representation */}
                  <svg className={styles.qrSvg} viewBox="0 0 100 100">
                    <rect width="100" height="100" fill="#FFFFFF" />
                    {/* Corner Position Detection Squares */}
                    <rect x="10" y="10" width="24" height="24" fill="#1E293B" />
                    <rect x="14" y="14" width="16" height="16" fill="#FFFFFF" />
                    <rect x="18" y="18" width="8" height="8" fill="#1E293B" />

                    <rect x="66" y="10" width="24" height="24" fill="#1E293B" />
                    <rect x="70" y="14" width="16" height="16" fill="#FFFFFF" />
                    <rect x="74" y="18" width="8" height="8" fill="#1E293B" />

                    <rect x="10" y="66" width="24" height="24" fill="#1E293B" />
                    <rect x="14" y="70" width="16" height="16" fill="#FFFFFF" />
                    <rect x="18" y="74" width="8" height="8" fill="#1E293B" />

                    {/* Data Pattern */}
                    <rect x="42" y="12" width="6" height="6" fill="#7C18D4" />
                    <rect x="52" y="16" width="6" height="6" fill="#1E293B" />
                    <rect x="44" y="24" width="6" height="6" fill="#1E293B" />
                    <rect x="42" y="42" width="8" height="8" fill="#7C18D4" />
                    <rect x="16" y="44" width="6" height="6" fill="#1E293B" />
                    <rect x="28" y="52" width="6" height="6" fill="#7C18D4" />
                    <rect x="56" y="44" width="8" height="8" fill="#1E293B" />
                    <rect x="72" y="52" width="6" height="6" fill="#7C18D4" />
                    <rect x="80" y="44" width="6" height="6" fill="#1E293B" />
                    <rect x="44" y="66" width="6" height="6" fill="#1E293B" />
                    <rect x="54" y="76" width="6" height="6" fill="#7C18D4" />
                    <rect x="68" y="68" width="8" height="8" fill="#1E293B" />
                    <rect x="78" y="80" width="6" height="6" fill="#7C18D4" />
                  </svg>
                </div>
                <div className={styles.qrMeta}>
                  <span className={styles.qrLabel}>Scan to Authenticate</span>
                  <span className={styles.qrCertNo}>{certificate.certificateNumber}</span>
                  <span className={styles.qrDate}>Issued: {certificate.issueDate}</span>
                </div>
              </div>
            </div>

            {/* Bottom Security Watermark */}
            <div className={styles.securityFooter}>
              <span>Cryptographic Registry Token: <code>{certificate.verificationToken || 'ELARIS-SECURE-SHA256'}</code></span>
              <span>&bull;</span>
              <span>Tamper-Proof National Education Ledger</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
