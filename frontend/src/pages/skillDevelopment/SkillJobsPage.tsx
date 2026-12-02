import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { skillDevelopmentService } from '../../services/skillDevelopmentService';
import styles from './SkillPortal.module.css';

const JOB_TYPES = [
  'ALL',
  'Regular Jobs',
  'Full-Time Job',
  'Part-Time Job',
  'Remote / WFH',
  'Government / PSU',
  'Internship',
  'Apprenticeship',
];

const WORK_MODES = ['ALL', 'On-Site', 'Hybrid', 'Remote'];

const APP_STATUSES = [
  'Saved',
  'Application Started',
  'Applied',
  'Under Review',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Closed',
];

export const SkillJobsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [jobType, setJobType] = useState(searchParams.get('type') || 'ALL');
  const [workMode, setWorkMode] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(1);

  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [totalMatching, setTotalMatching] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [detailOpp, setDetailOpp] = useState<any | null>(null);
  const [confirmApplyOpp, setConfirmApplyOpp] = useState<any | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    try {
      const res = await skillDevelopmentService.getJobs({
        type: jobType,
        workMode,
        location: locationFilter || undefined,
        search: search || undefined,
        page,
        limit: 18,
      });
      setOpportunities(res.opportunities || []);
      setTotalMatching(res.totalMatching || 0);
      setTotalPages(res.totalPages || 1);
      setApplications(res.applications || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load opportunities.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [jobType, workMode, locationFilter, search, page]);

  const handleTrackStatus = async (
    opportunityId: string,
    status: string,
    confirmSubmitted = false
  ) => {
    if (savingId) return;
    setSavingId(opportunityId);
    setFeedback('');
    setError('');
    try {
      const res = await skillDevelopmentService.trackJobApplication({
        opportunityId,
        status,
        confirmSubmitted,
      });
      if (res?.application) {
        const syncedApp = {
          ...res.application,
          displayStatus: res.application.displayStatus || res.application.statusLabel || status,
        };
        setApplications((prev) => {
          const exists = prev.some((a) => a.opportunityId === opportunityId);
          return exists
            ? prev.map((a) => (a.opportunityId === opportunityId ? syncedApp : a))
            : [syncedApp, ...prev];
        });
      }
      setFeedback(`Application tracker updated to "${status}".`);
      setConfirmApplyOpp(null);
      await loadJobs();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not save application tracker.');
    } finally {
      setSavingId(null);
    }
  };

  const handleStartOfficialApply = async (opp: any) => {
    if (!opp.officialApplicationUrl) return;
    window.open(opp.officialApplicationUrl, '_blank', 'noopener,noreferrer');
    await handleTrackStatus(opp.opportunityId, 'Application Started', false);
  };

  const appByOppId = new Map(applications.map((a) => [a.opportunityId, a]));

  const isInternshipOrApprentice = (opp: any) =>
    opp.opportunityType === 'Internship' || opp.opportunityType === 'Apprenticeship';

  const hasVerifiedPay = (opp: any) => {
    const val = String(opp.stipend || opp.salaryRange || opp.stipendOrSalary || '').trim();
    return Boolean(val && opp.compensationType !== 'Unpaid');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className={styles.card}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>💼 Jobs, Internships &amp; Apprenticeships</h2>
            <p className={styles.sectionSub}>
              Verified opportunities across regular employment, internships, and apprenticeships ({totalMatching.toLocaleString()} matching).
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className={styles.input}
              style={{ maxWidth: '220px' }}
              placeholder="Search role, employer, skill..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <input
              type="text"
              className={styles.input}
              style={{ maxWidth: '160px' }}
              placeholder="Location / State..."
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
            />
            <select
              aria-label="Filter by Work Mode"
              className={styles.select}
              style={{ maxWidth: '140px' }}
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value);
                setPage(1);
              }}
            >
              {WORK_MODES.map((wm) => (
                <option key={wm} value={wm}>
                  {wm === 'ALL' ? 'All Modes' : wm}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {JOB_TYPES.map((jt) => (
            <button
              key={jt}
              type="button"
              className={`${styles.filterPill} ${jobType === jt ? styles.filterPillActive : ''}`}
              onClick={() => {
                setJobType(jt);
                setPage(1);
              }}
            >
              {jt === 'ALL' ? 'All Opportunities' : jt}
            </button>
          ))}
        </div>
      </section>

      {feedback && <div className={styles.alertSuccess}>{feedback}</div>}
      {error && <div className={styles.alertError}>{error}</div>}

      {/* MY APPLICATIONS TRACKER */}
      <section className={styles.card}>
        <h3 className={styles.sectionTitle} style={{ marginBottom: '10px' }}>
          Track My Applications ({applications.length})
        </h3>
        {applications.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: '#64748B' }}>
            No tracked applications yet. Save a job/internship or open an official application link below to start tracking.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {applications.map((app) => (
              <div
                key={app.applicationId}
                style={{
                  border: '1px solid #EDE9FE',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  background: '#FAF8FF',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <strong style={{ color: '#35106F', fontSize: '0.86rem' }}>{app.opportunityTitle}</strong> &mdash; {app.companyName}
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {app.opportunityType} &bull; {app.location} ({app.workMode})
                  </div>
                </div>
                <select
                  aria-label={`Application status for ${app.opportunityTitle}`}
                  className={styles.select}
                  style={{ maxWidth: '210px' }}
                  value={app.displayStatus}
                  disabled={savingId === app.opportunityId}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    if (nextVal === 'Applied') {
                      setConfirmApplyOpp({ opportunityId: app.opportunityId, title: app.opportunityTitle, companyName: app.companyName });
                    } else {
                      handleTrackStatus(app.opportunityId, nextVal, false);
                    }
                  }}
                >
                  {APP_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* OPPORTUNITIES LISTING */}
      {loading ? (
        <div className={styles.card}>Loading verified opportunities...</div>
      ) : opportunities.length === 0 ? (
        <div className={styles.card}>No opportunities match the active filters.</div>
      ) : (
        <>
          <div className={styles.grid2}>
            {opportunities.map((opp) => {
              const tracked = appByOppId.get(opp.opportunityId);
              const isIntern = isInternshipOrApprentice(opp);
              const payValue = opp.stipend || opp.salaryRange || opp.stipendOrSalary;
              return (
                <article key={opp.opportunityId} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <span className={styles.badgePurple}>{opp.opportunityType}</span>
                    <span className={styles.badgeOrange}>{opp.workMode} &bull; Deadline: {opp.applicationDeadline}</span>
                  </div>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#35106F' }}>{opp.title}</h4>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#EA580C' }}>
                    {opp.companyName} &bull; {opp.location}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569' }}>{opp.shortDescription}</p>
                  <div style={{ fontSize: '0.76rem', color: '#334155', display: 'grid', gap: '3px' }}>
                    <div><strong>{isIntern ? 'Eligibility:' : 'Qualification:'}</strong> {opp.qualification}</div>
                    {isIntern ? (
                      <div><strong>Duration:</strong> {opp.internshipDuration || 'Per program schedule'}</div>
                    ) : (
                      <div><strong>Experience:</strong> {opp.experienceLevel}</div>
                    )}
                    {hasVerifiedPay(opp) && (
                      <div><strong>{isIntern ? 'Verified Stipend:' : 'Verified Compensation:'}</strong> {payValue}</div>
                    )}
                    <div><strong>Required Skills:</strong> {(opp.requiredSkills || opp.skills || []).join(', ')}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                    <button type="button" className={styles.secondaryBtn} onClick={() => setDetailOpp(opp)}>
                      View Details
                    </button>
                    {opp.officialApplicationUrl && (
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => handleStartOfficialApply(opp)}
                      >
                        Apply (Official Link) ↗
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      disabled={savingId === opp.opportunityId}
                      onClick={() => handleTrackStatus(opp.opportunityId, 'Saved', false)}
                    >
                      {tracked ? `Tracked: ${tracked.displayStatus}` : 'Save Opportunity'}
                    </button>
                    {tracked && tracked.displayStatus !== 'Applied' && (
                      <button
                        type="button"
                        className={styles.orangeBtn}
                        onClick={() => setConfirmApplyOpp(opp)}
                      >
                        Confirm Submitted (Applied)
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className={styles.card} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                &larr; Previous
              </button>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#35106F' }}>
                Page {page} of {totalPages} ({totalMatching.toLocaleString()} total)
              </span>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next &rarr;
              </button>
            </div>
          )}
        </>
      )}

      {/* DETAILS MODAL */}
      {detailOpp && (
        <div className={styles.modalBackdrop} onClick={() => setDetailOpp(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>{detailOpp.title}</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setDetailOpp(null)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: '8px', fontSize: '0.84rem', color: '#334155' }}>
              <div><strong>Employer / Organisation:</strong> {detailOpp.companyName} ({detailOpp.opportunityType})</div>
              <div><strong>Location &amp; Mode:</strong> {detailOpp.location} &bull; {detailOpp.workMode}</div>
              <div><strong>Qualification / Eligibility:</strong> {detailOpp.qualification}</div>
              <div><strong>Experience / Duration:</strong> {isInternshipOrApprentice(detailOpp) ? detailOpp.internshipDuration : detailOpp.experienceLevel}</div>
              {hasVerifiedPay(detailOpp) && (
                <div><strong>Verified Compensation:</strong> {detailOpp.stipend || detailOpp.salaryRange || detailOpp.stipendOrSalary}</div>
              )}
              <div><strong>Deadline:</strong> {detailOpp.applicationDeadline}</div>
              <div><strong>Required Skills:</strong> {(detailOpp.requiredSkills || detailOpp.skills || []).join(', ')}</div>
              <p style={{ margin: '4px 0', lineHeight: 1.5 }}>{detailOpp.detailedDescription || detailOpp.shortDescription}</p>
              {Array.isArray(detailOpp.responsibilities) && detailOpp.responsibilities.length > 0 && (
                <div>
                  <strong>Key Responsibilities:</strong>
                  <ul style={{ margin: '4px 0', paddingLeft: '18px' }}>
                    {detailOpp.responsibilities.map((r: string, idx: number) => <li key={idx}>{r}</li>)}
                  </ul>
                </div>
              )}
              <div><strong>Selection Process:</strong> {detailOpp.selectionProcess}</div>
              <div><strong>Source Portal:</strong> {detailOpp.sourceWebsite}</div>
            </div>
          </div>
        </div>
      )}

      {/* EXPLICIT SUBMISSION CONFIRMATION MODAL */}
      {confirmApplyOpp && (
        <div className={styles.modalBackdrop} onClick={() => setConfirmApplyOpp(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Confirm Official Submission</h3>
              <button type="button" className={styles.secondaryBtn} onClick={() => setConfirmApplyOpp(null)}>Cancel</button>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#334155' }}>
              Confirm that you have completed and submitted your application for <strong>{confirmApplyOpp.title}</strong> ({confirmApplyOpp.companyName}) on the official employer portal.
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setConfirmApplyOpp(null)}>
                Not Yet
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={savingId === confirmApplyOpp.opportunityId}
                onClick={() => handleTrackStatus(confirmApplyOpp.opportunityId, 'Applied', true)}
              >
                Yes, Mark as Applied
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
