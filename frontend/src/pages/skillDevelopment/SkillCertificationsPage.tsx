import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

export const SkillCertificationsPage: React.FC = () => {
  const [earned, setEarned] = useState<any[]>([]);
  const [eligible, setEligible] = useState<any[]>([]);
  const [completedCoursesCount, setCompletedCoursesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [viewingCert, setViewingCert] = useState<any | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    skillDevelopmentService
      .getCertifications()
      .then((res) => {
        setEarned(res.earnedCertificates || []);
        setEligible(res.eligibleAssessments || []);
        setCompletedCoursesCount(res.completedCoursesCount || 0);
      })
      .catch((err) => {
        setError(err?.response?.data?.error || 'Could not load certificates.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadOriginalPdf = async (cert: any) => {
    const certId = cert.certificateId || cert.certificateNumber;
    if (!certId || cert.verificationStatus === 'Revoked') return;
    setDownloadingId(certId);
    setError('');
    try {
      const blob = await skillDevelopmentService.downloadCertificatePdf(certId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${certId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 5000);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Unable to download the official certificate PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>🏅 Certifications</h2>
        <p className={styles.sectionSub}>
          Connected directly to the Teacher Portal Certificate Registry. Only official certificates issued by authorised teachers appear below.
        </p>
        <div style={{ marginTop: '8px' }} className={styles.badgePurple}>
          Completed Skill Courses: {completedCoursesCount}
        </div>
      </section>

      {error && <div className={styles.alertError}>{error}</div>}

      <section className={styles.card}>
        <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>My Issued Certificates ({earned.length})</h3>
        {loading ? (
          <div>Loading certificates...</div>
        ) : earned.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: '#64748B' }}>
            No official certificates have been issued to your account yet. Complete enrolled classes/assessments so an authorised teacher can issue your verified certificate.
          </div>
        ) : (
          <div className={styles.grid2}>
            {earned.map((cert) => {
              const statusLabel = cert.verificationStatus || (cert.status === 'REVOKED' ? 'Revoked' : 'Valid');
              const isRevoked = statusLabel.toLowerCase() === 'revoked';
              return (
                <article key={cert.certificateId} className={styles.card} style={{ background: '#FAF8FF' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <strong style={{ color: '#35106F', fontSize: '0.94rem' }}>
                      {cert.certificateName || cert.achievementTitle || cert.title}
                    </strong>
                    <span className={isRevoked ? styles.badgeOrange : styles.badgeGreen}>
                      {statusLabel}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '8px', display: 'grid', gap: '4px' }}>
                    <div><strong>Course / Skill:</strong> {cert.courseTitle}</div>
                    <div><strong>Issuing Teacher:</strong> {cert.issuingTeacher || cert.issuedBy}</div>
                    <div><strong>Organisation:</strong> {cert.issuingOrganization}</div>
                    <div><strong>Issue Date:</strong> {cert.issueDate || (cert.issuedAt ? String(cert.issuedAt).slice(0, 10) : 'N/A')}</div>
                    <div><strong>Certificate ID:</strong> <code>{cert.certificateId}</code></div>
                  </div>
                  {isRevoked && cert.revocationReason && (
                    <div style={{ marginTop: '6px', fontSize: '0.74rem', color: '#B91C1C', fontWeight: 700 }}>
                      Revoked: {cert.revocationReason}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => setViewingCert(cert)}
                    >
                      View Certificate
                    </button>
                    {!isRevoked && (
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        disabled={downloadingId === cert.certificateId}
                        onClick={() => handleDownloadOriginalPdf(cert)}
                      >
                        {downloadingId === cert.certificateId ? 'Downloading...' : 'Download Certificate PDF'}
                      </button>
                    )}
                    <Link to={`/verify-certificate/${cert.certificateId}`} className={styles.secondaryBtn}>
                      Verify QR &rarr;
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className={styles.card}>
        <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>Eligible Certification Assessments</h3>
        <div className={styles.grid2}>
          {eligible.map((item) => (
            <div key={item.assessmentId} style={{ border: '1px solid #EDE9FE', borderRadius: '12px', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                <strong style={{ color: '#35106F', fontSize: '0.86rem' }}>{item.title}</strong>
                <span className={item.passedByLearner ? styles.badgeGreen : styles.badgePurple}>
                  {item.passedByLearner ? 'Quiz Passed' : 'Pending Assessment'}
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px' }}>{item.requirementNote}</div>
              <div style={{ marginTop: '8px' }}>
                <Link to="/skill-development/practice" className={styles.secondaryBtn}>
                  Open in Practice &amp; Assessment &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {viewingCert && (
        <div className={styles.modalBackdrop} onClick={() => setViewingCert(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Official Issued Certificate Preview</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setViewingCert(null)}>Close</button>
            </div>
            <div style={{ border: '2px solid #C4B5FD', borderRadius: '14px', padding: '16px', background: '#FAF8FF', display: 'grid', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span className={styles.badgePurple}>{viewingCert.issuingOrganization}</span>
                <span className={viewingCert.verificationStatus === 'Revoked' ? styles.badgeOrange : styles.badgeGreen}>
                  Status: {viewingCert.verificationStatus || 'Valid'}
                </span>
              </div>
              <h4 style={{ margin: '4px 0', color: '#35106F', fontSize: '1.08rem' }}>
                {viewingCert.certificateName || viewingCert.achievementTitle || viewingCert.title}
              </h4>
              <div style={{ fontSize: '0.82rem', color: '#334155', display: 'grid', gap: '4px' }}>
                <div><strong>Awarded To:</strong> {viewingCert.studentName || viewingCert.studentNameSnapshot}</div>
                <div><strong>Course / Skill:</strong> {viewingCert.courseTitle}</div>
                <div><strong>Issuing Teacher / Authority:</strong> {viewingCert.issuingTeacher || viewingCert.issuingAuthority}</div>
                <div><strong>Signature Designation:</strong> {viewingCert.issuerSignatureTitle || 'Authorized Academic Signatory'}</div>
                <div><strong>Issue Date:</strong> {viewingCert.issueDate || (viewingCert.issuedAt ? String(viewingCert.issuedAt).slice(0, 10) : 'N/A')}</div>
                <div><strong>Certificate ID:</strong> <code>{viewingCert.certificateId}</code></div>
                <div><strong>Verification Code:</strong> <code>{viewingCert.verificationToken}</code></div>
              </div>
              {viewingCert.achievementDescription && (
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#475569' }}>{viewingCert.achievementDescription}</p>
              )}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                {viewingCert.verificationStatus !== 'Revoked' && (
                  <button type="button" className={styles.primaryBtn} onClick={() => handleDownloadOriginalPdf(viewingCert)}>
                    Download Original Signed PDF
                  </button>
                )}
                <Link to={`/verify-certificate/${viewingCert.certificateId}`} className={styles.secondaryBtn}>
                  Open QR Verification Page &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
