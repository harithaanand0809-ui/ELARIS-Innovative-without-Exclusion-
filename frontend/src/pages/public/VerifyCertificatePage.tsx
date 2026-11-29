import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { CertificateViewModal } from '../../components/certificates/CertificateViewModal';
import styles from './VerifyCertificatePage.module.css';

export const VerifyCertificatePage: React.FC = () => {
  const { certificateId } = useParams<{ certificateId: string }>();
  const [searchId, setSearchId] = useState(certificateId || '');
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFullModal, setShowFullModal] = useState(false);

  const fetchVerification = async (idToVerify: string) => {
    if (!idToVerify) return;
    setLoading(true);
    try {
      const res = await studentService.verifyCertificatePublic(idToVerify);
      setData(res);
    } catch (err) {
      console.error('Verification query failed:', err);
      setData({
        success: false,
        status: 'NOT_FOUND',
        message: 'Could not connect to the verification ledger.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (certificateId) {
      fetchVerification(certificateId);
    }
  }, [certificateId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchId.trim()) {
      fetchVerification(searchId.trim());
    }
  };

  const cert = data?.certificate;

  return (
    <div className={styles.pageWrap}>
      {/* Top Navigation Bar */}
      <header className={styles.navbar}>
        <div className={styles.navContainer}>
          <Link to="/" className={styles.brandLogo}>
            <span className={styles.logoBadge}>E</span>
            <div className={styles.logoText}>
              <span className={styles.appName}>ELARIS</span>
              <span className={styles.appSub}>National Credential Registry</span>
            </div>
          </Link>

          <div className={styles.navRight}>
            <span className={styles.securityPill}>🔒 256-Bit Cryptographic Ledger</span>
            <Link to="/login" className={styles.loginBtn}>Portal Login</Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className={styles.mainContainer}>
        {/* Verification Search Bar */}
        <div className={styles.searchBox}>
          <h1 className={styles.registryTitle}>Public Credential Authenticity Registry</h1>
          <p className={styles.registrySubtitle}>
            Verify official academic certificates, public classroom honors, and training credentials issued by ELARIS
          </p>

          <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
            <input
              type="text"
              placeholder="Enter Credential ID (e.g. ELARIS-PUB-2026-1001) or Token..."
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className={styles.idInput}
            />
            <button type="submit" className={styles.verifyBtn}>
              Verify Credential
            </button>
          </form>
        </div>

        {/* Verification Result Card */}
        {loading ? (
          <div className={styles.loadingBox}>
            <div className={styles.spinner}></div>
            <p>Querying national academic verification registry...</p>
          </div>
        ) : !data || data.status === 'NOT_FOUND' ? (
          <div className={styles.notFoundCard}>
            <div className={styles.notFoundIcon}>⚠️</div>
            <h2 className={styles.statusTitle}>Credential Not Found</h2>
            <p className={styles.statusDesc}>
              No verified educational credential matching identifier <code>{searchId}</code> was found in our records.
            </p>
            <p className={styles.statusHint}>
              Please verify the certificate number printed at the bottom of the document and try again.
            </p>
          </div>
        ) : data.status === 'REVOKED' ? (
          <div className={styles.revokedCard}>
            <div className={styles.revokedHeader}>
              <span className={styles.revokedBadge}>⚠️ CREDENTIAL REVOKED</span>
              <span className={styles.certIdPill}>{cert?.certificateNumber}</span>
            </div>
            <h2 className={styles.revokedTitle}>This Credential Has Been Officially Revoked</h2>
            <p className={styles.revokedReason}>
              <strong>Revocation Reason:</strong> {cert?.revocationReason || 'Administrative disciplinary action or superseded record.'}
            </p>
            {cert?.revokedAt && (
              <p className={styles.revokedDate}>
                Revoked On: {new Date(cert.revokedAt).toLocaleDateString()}
              </p>
            )}

            {/* Recipient Details */}
            <div className={styles.detailGrid}>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Recipient Name:</span>
                <span className={styles.detailVal}>{cert?.recipientName}</span>
              </div>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Course / Subject:</span>
                <span className={styles.detailVal}>{cert?.title}</span>
              </div>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Original Issue Date:</span>
                <span className={styles.detailVal}>{cert?.issueDate}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.resultCard}>
            {/* Valid Status Banner */}
            <div className={styles.validBanner}>
              <div className={styles.validBadge}>
                <span className={styles.checkIcon}>✓</span>
                <div>
                  <h2 className={styles.validTitle}>AUTHENTIC & VERIFIED CREDENTIAL</h2>
                  <p className={styles.validSub}>Registered on ELARIS Immutable Academic Verification Ledger</p>
                </div>
              </div>
              <div className={styles.certNumberBlock}>
                <span className={styles.certNoLabel}>Credential ID</span>
                <span className={styles.certNo}>{cert?.certificateNumber}</span>
              </div>
            </div>

            {/* Credential Overview Grid */}
            <div className={styles.contentGrid}>
              {/* Left Column: Recipient & Award */}
              <div className={styles.leftCol}>
                <div className={styles.sectionHeader}>
                  <h3>Recipient Scholar Information</h3>
                </div>
                <div className={styles.infoTable}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Scholar Name:</span>
                    <span className={styles.infoValue} style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                      {cert?.recipientName}
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Department:</span>
                    <span className={styles.infoValue}>{cert?.recipientDepartment || 'Computer Science and Engineering'}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Issuing Council:</span>
                    <span className={styles.infoValue}>{cert?.issuingOrganization}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Date of Conformance:</span>
                    <span className={styles.infoValue}>{cert?.issueDate}</span>
                  </div>
                </div>

                <div className={styles.sectionHeader} style={{ marginTop: '20px' }}>
                  <h3>Achievement & Curriculum Details</h3>
                </div>
                <div className={styles.infoTable}>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Title / Award:</span>
                    <span className={styles.infoValue} style={{ color: '#7C18D4', fontWeight: 800 }}>
                      {cert?.title}
                    </span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Category:</span>
                    <span className={styles.infoValue}>{cert?.category?.replace(/_/g, ' ')}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <span className={styles.infoLabel}>Credential Type:</span>
                    <span className={styles.infoValue}>{cert?.certificateType}</span>
                  </div>
                  {cert?.rank && (
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Cohort Standing:</span>
                      <span className={styles.rankPill}>
                        Rank #{cert.rank} (Top Performer Honors)
                      </span>
                    </div>
                  )}
                  {cert?.percentage !== null && cert?.percentage !== undefined && (
                    <div className={styles.infoRow}>
                      <span className={styles.infoLabel}>Final Assessment:</span>
                      <span className={styles.infoValue}>
                        <strong>{cert.percentage}%</strong> {cert.grade ? `(${cert.grade})` : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Security, Signatures & Skills */}
              <div className={styles.rightCol}>
                <div className={styles.securityBox}>
                  <h4>Cryptographic Verification Proof</h4>
                  <div className={styles.tokenLine}>
                    <span>Verification Hash:</span>
                    <code>{cert?.verificationToken}</code>
                  </div>
                  <div className={styles.authorityLine}>
                    <span>Authorized Signatory:</span>
                    <strong>{cert?.issuingAuthority}</strong>
                    <span className={styles.authorityTitle}>{cert?.issuerSignatureTitle || 'Dean of Academic Affairs'}</span>
                  </div>
                </div>

                {cert?.skillsAcquired && cert.skillsAcquired.length > 0 && (
                  <div className={styles.skillsCard}>
                    <h4>Verified Competencies & Skills</h4>
                    <div className={styles.skillTags}>
                      {cert.skillsAcquired.map((skill: string, index: number) => (
                        <span key={index} className={styles.skillTag}>
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className={styles.actionBlock}>
                  <button
                    type="button"
                    className={styles.viewDocBtn}
                    onClick={() => setShowFullModal(true)}
                  >
                    👁️ View Full Parchment Certificate
                  </button>
                  <button
                    type="button"
                    className={styles.printRecBtn}
                    onClick={() => window.print()}
                  >
                    🖨️ Print Verification Receipt
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Full Certificate Parchment Modal */}
      {showFullModal && cert && (
        <CertificateViewModal
          certificate={cert}
          onClose={() => setShowFullModal(false)}
        />
      )}
    </div>
  );
};
