import React, { useState, useEffect, useRef } from 'react';
import { anonymousReportService, AnonymousReport } from '../../services/anonymousReportService';
import { adminService } from '../../services/adminService';
import styles from './AdminCommon.module.css';

type ReportStatusFilter =
  | 'ALL'
  | 'New Report'
  | 'Under Review'
  | 'Assigned to Mentor'
  | 'Action in Progress'
  | 'Awaiting Student Follow-up'
  | 'Resolved'
  | 'Closed';

export const SafetyModerationPage: React.FC = () => {
  const [reports, setReports] = useState<AnonymousReport[]>([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState<AnonymousReport[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Audio Alert Toggle
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioContextRef = useRef<any>(null);

  // Active Report Modal / Action Drawer
  const [selectedReport, setSelectedReport] = useState<AnonymousReport | null>(null);
  const [actionTab, setActionTab] = useState<'details' | 'conversation' | 'assign' | 'notes' | 'resolve'>('details');

  // Form States inside Action Drawer
  const [mentorToAssign, setMentorToAssign] = useState('Dr. A. Ramanathan (Child Protection Mentor)');
  const [assignNotes, setAssignNotes] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [replyStatusUpdate, setReplyStatusUpdate] = useState('Awaiting Student Follow-up');
  const [newInternalNote, setNewInternalNote] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [resolutionStatus, setResolutionStatus] = useState('Resolved');
  const [isActing, setIsActing] = useState(false);

  // Sound synthesis
  const triggerAudioBeep = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = audioContextRef.current || new AudioCtx();
      audioContextRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  };

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [reportsData, emergenciesData] = await Promise.all([
        anonymousReportService.getAdminReports({
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          priority: priorityFilter !== 'ALL' ? priorityFilter : undefined,
          category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
          search: searchQuery.trim() || undefined,
        }),
        anonymousReportService.getLiveEmergencyAlerts(),
      ]);

      setReports(reportsData || []);
      setEmergencyAlerts(emergenciesData.alerts || []);

      if (emergenciesData.unacknowledgedCount > 0) {
        triggerAudioBeep();
      }
    } catch (err) {
      console.error('Failed to load safety reports:', err);
    } finally {
      setLoading(false);
    }
  };

  // Polling every 12 seconds for live emergency updates
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 12000);
    return () => clearInterval(interval);
  }, [statusFilter, priorityFilter, categoryFilter, searchQuery]);

  // Acknowledge Emergency Alert
  const handleAcknowledge = async (reportId: string) => {
    try {
      await anonymousReportService.acknowledgeAlert(reportId);
      await fetchData();
      if (selectedReport && (selectedReport.id === reportId || selectedReport.referenceId === reportId)) {
        const updated = await anonymousReportService.getReportDetails(reportId);
        setSelectedReport(updated);
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to acknowledge alert.');
    }
  };

  // Assign Mentor
  const handleAssignMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    try {
      setIsActing(true);
      await anonymousReportService.assignReport(selectedReport.id, {
        mentorName: mentorToAssign,
        notes: assignNotes.trim() || undefined,
      });
      alert(`Report assigned to ${mentorToAssign}.`);
      setAssignNotes('');
      await fetchData();
      const updated = await anonymousReportService.getAdminReportDetails(selectedReport.id);
      setSelectedReport(updated);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Assignment failed.');
    } finally {
      setIsActing(false);
    }
  };

  // Reply to Student (Confidential Two-Way Communication)
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !replyMessage.trim()) return;
    try {
      setIsActing(true);
      await anonymousReportService.replyToReport(selectedReport.id, {
        replyText: replyMessage.trim(),
        markStatus: replyStatusUpdate,
      });
      setReplyMessage('');
      await fetchData();
      const updated = await anonymousReportService.getAdminReportDetails(selectedReport.id);
      setSelectedReport(updated);
      alert('Confidential response dispatched to student channel.');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to send reply.');
    } finally {
      setIsActing(false);
    }
  };

  // Add Internal Action Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !newInternalNote.trim()) return;
    try {
      setIsActing(true);
      await anonymousReportService.addInternalNote(selectedReport.id, newInternalNote.trim());
      setNewInternalNote('');
      await fetchData();
      const updated = await anonymousReportService.getAdminReportDetails(selectedReport.id);
      setSelectedReport(updated);
      alert('Internal note logged to case audit history.');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to add note.');
    } finally {
      setIsActing(false);
    }
  };

  // Escalate Report
  const handleEscalate = async () => {
    if (!selectedReport) return;
    const reason = prompt('Enter reason for escalating to Senior Safeguarding Director:') || '';
    if (!reason.trim()) return;
    try {
      setIsActing(true);
      await anonymousReportService.escalateReport(selectedReport.id, {
        escalateTo: 'Senior Safeguarding Director & Dean of Students',
        reason: reason.trim(),
      });
      alert('Report escalated to Senior Safeguarding Director. Priority raised to Critical.');
      await fetchData();
      const updated = await anonymousReportService.getAdminReportDetails(selectedReport.id);
      setSelectedReport(updated);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Escalation failed.');
    } finally {
      setIsActing(false);
    }
  };

  // Resolve Report
  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !resolutionSummary.trim()) {
      alert('Mandatory resolution summary is required to close a case.');
      return;
    }
    try {
      setIsActing(true);
      await anonymousReportService.resolveReport(selectedReport.id, {
        resolutionSummary: resolutionSummary.trim(),
        finalStatus: resolutionStatus,
      });
      alert(`Report marked as ${resolutionStatus}.`);
      setResolutionSummary('');
      await fetchData();
      const updated = await anonymousReportService.getAdminReportDetails(selectedReport.id);
      setSelectedReport(updated);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Resolution failed.');
    } finally {
      setIsActing(false);
    }
  };

  // KPI calculations
  const totalCount = reports.length;
  const criticalCount = reports.filter((r) => r.priority === 'Critical' || r.isEmergency).length;
  const pendingCount = reports.filter((r) => r.status === 'New Report' || r.status === 'Under Review').length;
  const inProgressCount = reports.filter((r) => r.status === 'Action in Progress' || r.status === 'Assigned to Mentor').length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved' || r.status === 'Closed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '40px' }}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>🛡️ Student Safety &amp; Anonymous Reports</h1>
          <p className={styles.pageDesc}>
            Confidential student protection desk, live emergency triage queue, and anonymous doubt moderation
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              if (!soundEnabled) triggerAudioBeep();
            }}
            style={{
              background: soundEnabled ? '#ECFDF5' : '#F1F5F9',
              border: `1px solid ${soundEnabled ? '#10B981' : '#CBD5E1'}`,
              color: soundEnabled ? '#065F46' : '#64748B',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {soundEnabled ? '🔔 Audible Alarm: ON' : '🔕 Audible Alarm: OFF'}
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={fetchData}
            style={{ padding: '7px 16px', fontSize: '0.8rem' }}
          >
            🔄 Refresh Desk
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: LIVE EMERGENCY ALERTS (Prominent Section at Top)
          ───────────────────────────────────────────────────────────── */}
      {emergencyAlerts.length > 0 ? (
        <div
          style={{
            background: 'linear-gradient(135deg, #FEF2F2 0%, #FFF1F2 100%)',
            border: '2px solid #FCA5A5',
            borderRadius: '16px',
            padding: '18px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            boxShadow: '0 8px 25px rgba(220, 38, 38, 0.15)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '1.6rem', animation: 'spin 2s linear infinite' }}>🚨</span>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#991B1B' }}>
                  LIVE EMERGENCY ALERTS ({emergencyAlerts.length} Active Incidents)
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#B91C1C' }}>
                  Critical priority safeguarding reports require immediate administrative acknowledgement and action.
                </p>
              </div>
            </div>
            <span
              style={{
                background: '#DC2626',
                color: '#FFFFFF',
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '0.5px',
              }}
            >
              EMERGENCY PRIORITY QUEUE
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '12px' }}>
            {emergencyAlerts.map((em) => {
              const minutes = em.elapsedMinutes !== undefined ? em.elapsedMinutes : 0;
              const isOverdue = minutes >= 5;

              return (
                <div
                  key={em.id}
                  style={{
                    background: '#FFFFFF',
                    border: em.isAcknowledged ? '1.5px solid #F87171' : '2px solid #DC2626',
                    borderRadius: '12px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <strong style={{ fontSize: '0.86rem', color: '#991B1B' }}>
                        Ref: {em.referenceId || em.id}
                      </strong>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                        {em.category} &bull; {new Date(em.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <span
                      style={{
                        background: em.isAcknowledged ? '#ECFDF5' : '#FEF2F2',
                        color: em.isAcknowledged ? '#059669' : '#DC2626',
                        border: `1px solid ${em.isAcknowledged ? '#A7F3D0' : '#FECACA'}`,
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '6px',
                      }}
                    >
                      {em.isAcknowledged ? '✓ Acknowledged' : '● PENDING ACK'}
                    </span>
                  </div>

                  {/* Narrative snippet */}
                  <div
                    style={{
                      background: '#FFF5F5',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      color: '#450A0A',
                      maxHeight: '60px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    &ldquo;{em.content}&rdquo;
                  </div>

                  {/* Timer & Location */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
                    <span style={{ color: isOverdue ? '#DC2626' : '#B45309', fontWeight: 800 }}>
                      ⏱ Elapsed: {minutes}m {em.elapsedSeconds ? em.elapsedSeconds % 60 : 0}s
                    </span>
                    <span style={{ color: '#64748B' }}>
                      📍 {em.location || em.classroom || 'Campus Wide'}
                    </span>
                  </div>

                  {/* Buttons */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                    {!em.isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => handleAcknowledge(em.id)}
                        style={{
                          flex: 1,
                          background: '#DC2626',
                          color: '#FFFFFF',
                          border: 'none',
                          padding: '7px 10px',
                          borderRadius: '6px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ⚡ Acknowledge Alert
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedReport(em);
                        setActionTab('details');
                      }}
                      style={{
                        flex: 1,
                        background: '#FAF5FF',
                        border: '1px solid #DDD6FE',
                        color: '#7C18D4',
                        padding: '7px 10px',
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Open Case File &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          style={{
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '12px',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.82rem',
            color: '#166534',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.2rem' }}>🛡️</span>
            <span>
              <strong>All Safeguarding Channels Clear:</strong> Zero unacknowledged critical emergencies in queue. All systems operating normally.
            </span>
          </div>
          <span style={{ fontSize: '0.72rem', color: '#15803D', fontWeight: 700 }}>
            Automated Escalation Threshold: 5 Mins
          </span>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Reports</span>
          <span className={styles.statVal}>{totalCount}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #DC2626' }}>
          <span className={styles.statLabel}>Critical / Emergencies</span>
          <span className={styles.statVal} style={{ color: '#DC2626' }}>{criticalCount}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #3B82F6' }}>
          <span className={styles.statLabel}>Pending Triage</span>
          <span className={styles.statVal} style={{ color: '#2563EB' }}>{pendingCount}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #F59E0B' }}>
          <span className={styles.statLabel}>Action in Progress</span>
          <span className={styles.statVal} style={{ color: '#D97706' }}>{inProgressCount}</span>
        </div>
        <div className={styles.statCard} style={{ borderLeft: '4px solid #10B981' }}>
          <span className={styles.statLabel}>Resolved Cases</span>
          <span className={styles.statVal} style={{ color: '#059669' }}>{resolvedCount}</span>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: MAIN REPORTS REPOSITORY & FILTERS
          ───────────────────────────────────────────────────────────── */}
      <div className={styles.cardBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Student Safety &amp; Anonymous Reports Ledger</h3>
            <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
              Showing {reports.length} verified submissions from the student portal
            </span>
          </div>

          {/* Status Filter Buttons */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                'ALL',
                'New Report',
                'Under Review',
                'Assigned to Mentor',
                'Action in Progress',
                'Awaiting Student Follow-up',
                'Resolved',
              ] as ReportStatusFilter[]
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '20px',
                  border: statusFilter === st ? '1.5px solid #7C18D4' : '1px solid #E2E8F0',
                  background: statusFilter === st ? '#F3EEFF' : '#FFFFFF',
                  color: statusFilter === st ? '#5B16A8' : '#64748B',
                  fontWeight: statusFilter === st ? 800 : 600,
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '10px', marginBottom: '16px' }}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by Reference ID (REF-...), category, keyword, classroom, or mentor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <select
            className={styles.filterSelect}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">All Priority Levels</option>
            <option value="Critical">Critical Priority</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Normal">Normal Priority</option>
          </select>

          <select
            className={styles.filterSelect}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All 10 Categories</option>
            <option value="Academic Doubt">Academic Doubt</option>
            <option value="General Feedback">General Feedback</option>
            <option value="Suggestions">Suggestions</option>
            <option value="Bullying or Ragging">Bullying or Ragging</option>
            <option value="Harassment or Discrimination">Harassment or Discrimination</option>
            <option value="Mental or Emotional Support Request">Mental or Emotional Support Request</option>
            <option value="Safety Concern">Safety Concern</option>
            <option value="Abuse or Threats">Abuse or Threats</option>
            <option value="Emergency – Immediate Assistance Required">Emergency – Immediate Assistance Required</option>
            <option value="Other Concerns">Other Concerns</option>
          </select>

          {(searchQuery || priorityFilter !== 'ALL' || categoryFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPriorityFilter('ALL');
                setCategoryFilter('ALL');
              }}
              style={{
                background: '#F1F5F9',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                cursor: 'pointer',
                color: '#475569',
              }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Reports Table with Vertical Scrolling */}
        <div className={styles.tableContainer} style={{ maxHeight: '600px', overflowY: 'auto' }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Reference ID &amp; Time</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Student Privacy</th>
                <th>Classroom / Venue</th>
                <th>Report Narrative</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Action Panel</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '30px' }}>
                    Loading student safety reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    No reports found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                reports.map((r) => {
                  const priorityColor =
                    r.priority === 'Critical'
                      ? '#DC2626'
                      : r.priority === 'High'
                      ? '#D97706'
                      : r.priority === 'Medium'
                      ? '#B45309'
                      : '#475569';

                  const priorityBg =
                    r.priority === 'Critical'
                      ? '#FEF2F2'
                      : r.priority === 'High'
                      ? '#FFFBEB'
                      : r.priority === 'Medium'
                      ? '#FEF3C7'
                      : '#F1F5F9';

                  const statusColor =
                    r.status === 'Resolved' || r.status === 'Closed'
                      ? '#059669'
                      : r.status === 'Under Review' || r.status === 'Action in Progress'
                      ? '#D97706'
                      : r.status === 'Assigned to Mentor'
                      ? '#7C18D4'
                      : '#2563EB';

                  return (
                    <tr key={r.id}>
                      <td>
                        <code style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', padding: '2px 6px', borderRadius: '4px', fontWeight: 800, color: '#6D28D9' }}>
                          {r.referenceId || r.id}
                        </code>
                        <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '3px' }}>
                          {new Date(r.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1E293B' }}>
                          {r.category}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            background: priorityBg,
                            color: priorityColor,
                            border: `1px solid ${priorityColor}44`,
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            textTransform: 'uppercase',
                          }}
                        >
                          {r.priority}
                        </span>
                      </td>
                      <td>
                        <span style={{ background: '#FFFBEB', color: '#92400E', padding: '2px 6px', borderRadius: '4px', fontSize: '0.68rem', fontWeight: 700 }}>
                          🔒 Confidential
                        </span>
                      </td>
                      <td style={{ fontSize: '0.74rem', color: '#475569' }}>
                        {r.classroom || 'Campus Wide'}
                        {r.location && <div style={{ fontSize: '0.68rem', color: '#7C18D4' }}>📍 {r.location}</div>}
                      </td>
                      <td style={{ fontSize: '0.76rem', color: '#334155', maxWidth: '240px' }}>
                        <div style={{ maxHeight: '42px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.content}
                        </div>
                        {r.evidenceFiles && r.evidenceFiles.length > 0 && (
                          <div style={{ fontSize: '0.68rem', color: '#7C18D4', marginTop: '2px' }}>
                            📎 {r.evidenceFiles.length} Evidence Attachment(s)
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                        {r.assignedMentor || r.assignedTo || <span style={{ color: '#94A3B8' }}>Unassigned</span>}
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: '#F8FAFC',
                            color: statusColor,
                            border: `1px solid ${statusColor}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          style={{ padding: '5px 12px', fontSize: '0.72rem', whiteSpace: 'nowrap' }}
                          onClick={() => {
                            setSelectedReport(r);
                            setActionTab('details');
                          }}
                        >
                          Review &amp; Act &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: ADMIN ACTION PANEL MODAL / DRAWER
          ───────────────────────────────────────────────────────────── */}
      {selectedReport && (
        <div className={styles.modalOverlay} onClick={() => setSelectedReport(null)}>
          <div
            className={styles.modalBox}
            style={{ maxWidth: '820px', maxHeight: '92vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>
                  Case Investigation &amp; Safeguarding Action Desk
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                  Incident Ref: <strong>{selectedReport.referenceId || selectedReport.id}</strong> &bull; Filed: {new Date(selectedReport.createdAt).toLocaleString()}
                </span>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedReport(null)}>
                &times;
              </button>
            </div>

            {/* Sub-tab Navigation */}
            <div style={{ display: 'flex', gap: '6px', borderBottom: '1px solid #E2E8F0', paddingBottom: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setActionTab('details')}
                style={{
                  background: actionTab === 'details' ? '#FAF5FF' : 'transparent',
                  border: actionTab === 'details' ? '1px solid #7C18D4' : '1px solid transparent',
                  color: actionTab === 'details' ? '#7C18D4' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                📄 Incident Details &amp; Narrative
              </button>
              <button
                type="button"
                onClick={() => setActionTab('conversation')}
                style={{
                  background: actionTab === 'conversation' ? '#FAF5FF' : 'transparent',
                  border: actionTab === 'conversation' ? '1px solid #7C18D4' : '1px solid transparent',
                  color: actionTab === 'conversation' ? '#7C18D4' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                💬 Two-Way Anonymous Chat ({selectedReport.messages?.length || 1})
              </button>
              <button
                type="button"
                onClick={() => setActionTab('assign')}
                style={{
                  background: actionTab === 'assign' ? '#FAF5FF' : 'transparent',
                  border: actionTab === 'assign' ? '1px solid #7C18D4' : '1px solid transparent',
                  color: actionTab === 'assign' ? '#7C18D4' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                👤 Delegate to Mentor
              </button>
              <button
                type="button"
                onClick={() => setActionTab('notes')}
                style={{
                  background: actionTab === 'notes' ? '#FAF5FF' : 'transparent',
                  border: actionTab === 'notes' ? '1px solid #7C18D4' : '1px solid transparent',
                  color: actionTab === 'notes' ? '#7C18D4' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                📝 Case Notes ({selectedReport.internalNotes?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActionTab('resolve')}
                style={{
                  background: actionTab === 'resolve' ? '#ECFDF5' : 'transparent',
                  border: actionTab === 'resolve' ? '1px solid #10B981' : '1px solid transparent',
                  color: actionTab === 'resolve' ? '#065F46' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                ✓ Resolve &amp; Close Case
              </button>
            </div>

            {/* TAB CONTENT */}
            {actionTab === 'details' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ background: '#FAF5FF', padding: '12px 16px', borderRadius: '8px', border: '1px solid #E9D5FF' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', fontSize: '0.76rem' }}>
                    <div><strong>Category:</strong> {selectedReport.category}</div>
                    <div><strong>Priority:</strong> {selectedReport.priority}</div>
                    <div><strong>Status:</strong> {selectedReport.status}</div>
                    <div><strong>Venue:</strong> {selectedReport.location || selectedReport.classroom}</div>
                    <div><strong>Assigned Mentor:</strong> {selectedReport.assignedMentor || 'Unassigned'}</div>
                    <div><strong>Emergency Flag:</strong> {selectedReport.isEmergency ? 'YES 🚨' : 'No'}</div>
                  </div>

                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #DDD6FE' }}>
                    <strong style={{ fontSize: '0.78rem', color: '#4C1D95' }}>Student Incident Narrative:</strong>
                    <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#1E293B', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                      {selectedReport.content}
                    </p>
                  </div>

                  {selectedReport.evidenceFiles && selectedReport.evidenceFiles.length > 0 && (
                    <div style={{ marginTop: '10px', fontSize: '0.75rem', color: '#7C18D4' }}>
                      <strong>Evidence References:</strong>
                      {selectedReport.evidenceFiles.map((f, i) => (
                        <div key={i}>📎 {f.name}: {f.url}</div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Audit & Action History Timeline */}
                <div>
                  <h4 style={{ margin: '0 0 8px', fontSize: '0.84rem', fontWeight: 800 }}>Immutable Action Audit Trail</h4>
                  <div style={{ background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', padding: '10px 14px', maxHeight: '160px', overflowY: 'auto' }}>
                    {selectedReport.actionHistory && selectedReport.actionHistory.length > 0 ? (
                      selectedReport.actionHistory.map((act, i) => (
                        <div key={i} style={{ padding: '6px 0', borderBottom: i < selectedReport.actionHistory!.length - 1 ? '1px solid #EDF2F7' : 'none', fontSize: '0.74rem' }}>
                          <span style={{ color: '#64748B' }}>[{new Date(act.timestamp).toLocaleString()}]</span>{' '}
                          <strong>{act.action}</strong> by <em>{act.performedBy}</em>: {act.notes}
                        </div>
                      ))
                    ) : (
                      <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>No recorded action logs yet.</div>
                    )}
                  </div>
                </div>

                {/* Escalation Control */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    Escalation Level: <strong>{selectedReport.escalationLevel || 0}</strong>
                    {selectedReport.escalatedTo && ` (Escalated to: ${selectedReport.escalatedTo})`}
                  </div>
                  <button
                    type="button"
                    onClick={handleEscalate}
                    disabled={isActing}
                    style={{
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      color: '#DC2626',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ⚡ Escalate to Senior Director
                  </button>
                </div>
              </div>
            )}

            {/* TAB: CONVERSATION */}
            {actionTab === 'conversation' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  Communicate securely with the reporting student without revealing their identity or compromising confidentiality.
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto', padding: '10px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  {selectedReport.messages && selectedReport.messages.length > 0 ? (
                    selectedReport.messages.map((m, idx) => (
                      <div
                        key={m.id || idx}
                        style={{
                          alignSelf: m.senderRole === 'student' ? 'flex-start' : 'flex-end',
                          background: m.senderRole === 'student' ? '#FFFFFF' : '#7C18D4',
                          color: m.senderRole === 'student' ? '#1E293B' : '#FFFFFF',
                          border: m.senderRole === 'student' ? '1px solid #E2E8F0' : 'none',
                          padding: '8px 12px',
                          borderRadius: '10px',
                          fontSize: '0.78rem',
                          maxWidth: '80%',
                        }}
                      >
                        <div style={{ fontSize: '0.68rem', opacity: 0.85, marginBottom: '2px', fontWeight: 700 }}>
                          {m.senderRole === 'student' ? 'Anonymous Student' : m.senderName || 'Mentor / Administrator'}{' '}
                          &bull; {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div>{m.text}</div>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: 'center', padding: '16px', color: '#94A3B8', fontSize: '0.76rem' }}>
                      No messages recorded in thread.
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendReply} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <textarea
                    rows={3}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', outline: 'none' }}
                    placeholder="Type confidential mentor response to the student's channel..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    required
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Set Status:</label>
                      <select
                        value={replyStatusUpdate}
                        onChange={(e) => setReplyStatusUpdate(e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.76rem' }}
                      >
                        <option value="Awaiting Student Follow-up">Awaiting Student Follow-up</option>
                        <option value="Action in Progress">Action in Progress</option>
                        <option value="Under Review">Under Review</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={isActing || !replyMessage.trim()}
                      className={styles.primaryBtn}
                      style={{ padding: '8px 18px', fontSize: '0.8rem' }}
                    >
                      {isActing ? 'Sending...' : 'Dispatch Confidential Response'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB: ASSIGN TO MENTOR */}
            {actionTab === 'assign' && (
              <form onSubmit={handleAssignMentor} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Designated Safeguarding Mentor / Counselor *
                  </label>
                  <select
                    value={mentorToAssign}
                    onChange={(e) => setMentorToAssign(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Dr. A. Ramanathan (Child Protection Mentor)">Dr. A. Ramanathan (Child Protection Mentor)</option>
                    <option value="Priya Sundaram (Student Welfare Counselor)">Priya Sundaram (Student Welfare Counselor)</option>
                    <option value="Meena Raman (Safeguarding Administrator)">Meena Raman (Safeguarding Administrator)</option>
                    <option value="Dr. S. Sundaresan (Head of Student Protection)">Dr. S. Sundaresan (Head of Student Protection)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Assignment Instructions / Internal Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                    placeholder="Instructions for the assigned mentor..."
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={isActing} className={styles.primaryBtn} style={{ padding: '8px 18px', fontSize: '0.8rem' }}>
                    {isActing ? 'Assigning...' : 'Confirm Mentor Delegation'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: CASE NOTES */}
            {actionTab === 'notes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ maxHeight: '200px', overflowY: 'auto', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', padding: '10px' }}>
                  {selectedReport.internalNotes && selectedReport.internalNotes.length > 0 ? (
                    selectedReport.internalNotes.map((n, i) => (
                      <div key={i} style={{ padding: '6px 0', borderBottom: i < selectedReport.internalNotes!.length - 1 ? '1px solid #E2E8F0' : 'none', fontSize: '0.74rem' }}>
                        <span style={{ color: '#64748B' }}>[{new Date(n.recordedAt).toLocaleString()}]</span>{' '}
                        <strong>{n.recordedBy}:</strong> {n.note}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>No internal notes recorded yet.</div>
                  )}
                </div>

                <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <textarea
                    rows={2}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                    placeholder="Add an internal investigation note (visible only to administrators and mentors)..."
                    value={newInternalNote}
                    onChange={(e) => setNewInternalNote(e.target.value)}
                    required
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" disabled={isActing || !newInternalNote.trim()} className={styles.secondaryBtn} style={{ padding: '6px 14px', fontSize: '0.76rem' }}>
                      Add Note
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB: RESOLVE */}
            {actionTab === 'resolve' && (
              <form onSubmit={handleResolve} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Final Status
                  </label>
                  <select
                    value={resolutionStatus}
                    onChange={(e) => setResolutionStatus(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Resolved">Resolved (Safeguarding action complete)</option>
                    <option value="Closed">Closed (Inquiry closed)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#DC2626', display: 'block', marginBottom: '4px' }}>
                    Mandatory Resolution Summary * (Required by Institutional Audit)
                  </label>
                  <textarea
                    rows={3}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                    placeholder="Document actions taken, mediation held, disciplinary or academic measures enforced..."
                    value={resolutionSummary}
                    onChange={(e) => setResolutionSummary(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={isActing || !resolutionSummary.trim()}
                    style={{
                      background: '#059669',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '8px 20px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {isActing ? 'Resolving...' : 'Complete & Mark as Resolved'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
