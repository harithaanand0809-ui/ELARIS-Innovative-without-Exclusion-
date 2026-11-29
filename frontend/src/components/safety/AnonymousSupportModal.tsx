import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import styles from './AnonymousSupportModal.module.css';
import { anonymousReportService, AnonymousReport } from '../../services/anonymousReportService';
import { classService } from '../../services/classService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const AnonymousSupportModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'report' | 'tracker'>('report');
  const [classrooms, setClassrooms] = useState<any[]>([]);

  // Form State
  const [category, setCategory] = useState<string>('Academic Doubt');
  const [classroom, setClassroom] = useState<string>('General / Campus Wide (No specific class)');
  const [location, setLocation] = useState<string>('');
  const [priority, setPriority] = useState<'Normal' | 'Medium' | 'High' | 'Critical'>('Normal');
  const [urgentAssistance, setUrgentAssistance] = useState<boolean>(false);
  const [requestMentorFollowUp, setRequestMentorFollowUp] = useState<boolean>(true);
  const [content, setContent] = useState<string>('');
  const [documentUrl, setDocumentUrl] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string; refId?: string } | null>(null);

  // Tracker State
  const [myReports, setMyReports] = useState<AnonymousReport[]>([]);
  const [loadingReports, setLoadingReports] = useState<boolean>(false);
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [followUpText, setFollowUpText] = useState<{ [id: string]: string }>({});
  const [sendingFollowUp, setSendingFollowUp] = useState<boolean>(false);

  // Auto-priority assignment based on selected category
  useEffect(() => {
    const criticalCats = ['Abuse or Threats', 'Emergency – Immediate Assistance Required'];
    const highCats = [
      'Bullying or Ragging',
      'Harassment or Discrimination',
      'Mental or Emotional Support Request',
      'Safety Concern',
    ];
    const mediumCats = ['Other Concerns'];

    if (criticalCats.includes(category)) {
      setPriority('Critical');
    } else if (highCats.includes(category) || urgentAssistance) {
      setPriority('High');
    } else if (mediumCats.includes(category)) {
      setPriority('Medium');
    } else {
      setPriority('Normal');
    }
  }, [category, urgentAssistance]);

  // Load classrooms and reports on open
  useEffect(() => {
    if (isOpen) {
      loadClassrooms();
      loadReports();
    }
  }, [isOpen]);

  const loadClassrooms = async () => {
    try {
      const cls = await classService.getPublicClasses();
      setClassrooms(cls || []);
    } catch (err) {
      console.error('Failed to load classrooms:', err);
    }
  };

  const loadReports = async () => {
    try {
      setLoadingReports(true);
      const reports = await anonymousReportService.getStudentReports();
      setMyReports(reports);
    } catch (err) {
      console.error('Failed to load student reports:', err);
    } finally {
      setLoadingReports(false);
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent, forceEmergency = false) => {
    e.preventDefault();
    if (!content.trim()) {
      alert('Please describe your concern or situation in the text area.');
      return;
    }

    try {
      setSubmitting(true);
      setNotification(null);

      const targetCategory = forceEmergency ? 'Emergency – Immediate Assistance Required' : category;
      const targetPriority = forceEmergency ? 'Critical' : priority;

      const res = await anonymousReportService.submitReport({
        category: targetCategory,
        content: content.trim(),
        classroom,
        location: location.trim() || undefined,
        priority: targetPriority,
        isEmergency: forceEmergency || targetPriority === 'Critical',
        urgentAssistanceRequested: urgentAssistance || forceEmergency,
        requestMentorFollowUp,
        evidenceFiles: documentUrl.trim() ? [{ name: 'Evidence Reference', url: documentUrl.trim() }] : [],
      });

      setNotification({
        type: 'success',
        message: res.message || 'Report submitted successfully.',
        refId: res.referenceId,
      });

      // Clear form
      setContent('');
      setLocation('');
      setDocumentUrl('');
      setUrgentAssistance(false);

      // Reload reports and switch to tracker
      await loadReports();
    } catch (err: any) {
      console.error('Submission error:', err);
      setNotification({
        type: 'error',
        message: err?.response?.data?.error || 'Failed to submit report. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Direct Emergency Click Handler
  const handleImmediateEmergency = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      const quickReason = prompt('Please provide a brief description of the urgent emergency:');
      if (!quickReason || !quickReason.trim()) return;
      setContent(quickReason.trim());
      // submit with prompt reason
      anonymousReportService
        .submitReport({
          category: 'Emergency – Immediate Assistance Required',
          content: quickReason.trim(),
          classroom,
          priority: 'Critical',
          isEmergency: true,
          urgentAssistanceRequested: true,
          requestMentorFollowUp: true,
        })
        .then((res) => {
          setNotification({
            type: 'success',
            message: '🚨 CRITICAL EMERGENCY ALERT TRANSMITTED to authorized child protection mentors & safety officers!',
            refId: res.referenceId,
          });
          loadReports();
          setActiveTab('tracker');
        })
        .catch((err) => {
          alert('Failed to transmit emergency alert: ' + (err?.response?.data?.error || err.message));
        });
      return;
    }
    handleSubmit(e as any, true);
  };

  // Send Anonymous Follow-up in thread
  const handleSendFollowUp = async (reportId: string) => {
    const text = followUpText[reportId];
    if (!text || !text.trim()) return;

    try {
      setSendingFollowUp(true);
      await anonymousReportService.sendFollowUpMessage(reportId, text.trim());
      setFollowUpText({ ...followUpText, [reportId]: '' });
      await loadReports();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to send message.');
    } finally {
      setSendingFollowUp(false);
    }
  };

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div
      className={styles.modalOverlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleBox}>
            <div className={styles.headerIcon}>💬</div>
            <div>
              <h3 className={styles.headerTitle}>
                Anonymous Student Support, Emergency Reporting &amp; Doubt Channel
              </h3>
              <p className={styles.headerSubtitle}>
                Confidential child protection, academic triage, and safeguarding channel supervised by designated mentors
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close">
            &times;
          </button>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabNav}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'report' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('report')}
          >
            ✍️ Submit Confidential Report
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'tracker' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('tracker')}
          >
            📋 Track My Reports &amp; Mentor Responses ({myReports.length})
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className={styles.modalBody}>
          {notification && (
            <div
              style={{
                padding: '14px 18px',
                borderRadius: '10px',
                background: notification.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                border: `1px solid ${notification.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
                color: notification.type === 'success' ? '#065F46' : '#991B1B',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <span>{notification.message}</span>
                {notification.refId && (
                  <div style={{ marginTop: '4px', fontSize: '0.78rem' }}>
                    Confidential Reference ID: <strong>{notification.refId}</strong> (Keep this to track updates)
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNotification(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 900, fontSize: '1.1rem' }}
              >
                &times;
              </button>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 1: SUBMIT REPORT
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'report' && (
            <form onSubmit={(e) => handleSubmit(e, false)} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Privacy Assurance Banner */}
              <div className={styles.privacyBanner}>
                <span style={{ fontSize: '1.2rem' }}>🛡️</span>
                <div>
                  <strong>Strict Privacy &amp; Anonymity Protection:</strong> Your name and student ID are never visible
                  to classmates or ordinary instructors. Reports are securely delivered directly to authorized child
                  protection mentors and safeguarding administrators.
                </div>
              </div>

              {/* Form Grid */}
              <div className={styles.formGrid}>
                {/* A. Message Category */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Message Category *
                    <span style={{ fontSize: '0.7rem', color: '#64748B' }}>10 Support Types</span>
                  </label>
                  <select
                    className={styles.formSelect}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  >
                    <option value="Academic Doubt">1. Academic Doubt</option>
                    <option value="General Feedback">2. General Feedback</option>
                    <option value="Suggestions">3. Suggestions</option>
                    <option value="Bullying or Ragging">4. Bullying or Ragging</option>
                    <option value="Harassment or Discrimination">5. Harassment or Discrimination</option>
                    <option value="Mental or Emotional Support Request">6. Mental or Emotional Support Request</option>
                    <option value="Safety Concern">7. Safety Concern</option>
                    <option value="Abuse or Threats">8. Abuse or Threats</option>
                    <option value="Emergency – Immediate Assistance Required">9. Emergency – Immediate Assistance Required</option>
                    <option value="Other Concerns">10. Other Concerns</option>
                  </select>
                </div>

                {/* B. Target Classroom */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Target Classroom (Optional)
                    <span style={{ fontSize: '0.7rem', color: '#64748B' }}>Optional for safety</span>
                  </label>
                  <select
                    className={styles.formSelect}
                    value={classroom}
                    onChange={(e) => setClassroom(e.target.value)}
                  >
                    <option value="General / Campus Wide (No specific class)">General / Campus Wide (No specific class)</option>
                    {classrooms.map((c) => (
                      <option key={c.id} value={`${c.className || c.subject} (${c.teacher || 'Faculty'})`}>
                        {c.className || c.subject} - {c.teacher || 'Faculty'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* C. Priority Level */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Assigned Priority Level
                    <span
                      className={`${styles.priorityBadge} ${
                        priority === 'Critical'
                          ? styles.priorityCritical
                          : priority === 'High'
                          ? styles.priorityHigh
                          : priority === 'Medium'
                          ? styles.priorityMedium
                          : styles.priorityNormal
                      }`}
                    >
                      {priority}
                    </span>
                  </label>
                  <select
                    className={styles.formSelect}
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                  >
                    <option value="Normal">Normal – Academic doubts and suggestions</option>
                    <option value="Medium">Medium – General complaints and concerns</option>
                    <option value="High">High – Bullying, harassment, discrimination, safety</option>
                    <option value="Critical">Critical – Immediate danger, threats, abuse, emergency</option>
                  </select>
                </div>

                {/* Optional Incident Location */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Incident Location / Classroom (Optional)</label>
                  <input
                    type="text"
                    className={styles.formInput}
                    placeholder="e.g. Science Block 3rd floor, Bus No. 7, Online Classroom..."
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              {/* D. Anonymous Message Text Area */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  Anonymous Message / Incident Details *
                  <span style={{ fontSize: '0.7rem', color: '#64748B' }}>Confidential</span>
                </label>
                <textarea
                  className={styles.formTextarea}
                  placeholder="Describe your concern here. You can share anything you feel uncomfortable discussing publicly. Your identity will remain confidential."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              {/* Supporting Document / Evidence */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Supporting Document / Image URL (Optional)</label>
                <input
                  type="text"
                  className={styles.formInput}
                  placeholder="Paste URL or reference link to screenshot, photo, or document..."
                  value={documentUrl}
                  onChange={(e) => setDocumentUrl(e.target.value)}
                />
              </div>

              {/* Checkbox Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label className={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={urgentAssistance}
                    onChange={(e) => setUrgentAssistance(e.target.checked)}
                  />
                  <span>
                    <strong>Request Urgent Assistance:</strong> Escalate this report for immediate triage by the safeguarding desk.
                  </span>
                </label>

                <label className={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={requestMentorFollowUp}
                    onChange={(e) => setRequestMentorFollowUp(e.target.checked)}
                  />
                  <span>
                    <strong>Request Private Follow-up:</strong> Allow a designated child protection mentor to send confidential guidance to my tracker thread.
                  </span>
                </label>
              </div>

              {/* E. Submission Buttons */}
              <div className={styles.actionsFooter}>
                <button
                  type="button"
                  className={styles.emergencyHelpBtn}
                  onClick={handleImmediateEmergency}
                  disabled={submitting}
                  title="Direct single-click emergency alert to child protection administrators"
                >
                  🚨 GET IMMEDIATE HELP
                </button>

                <button
                  type="submit"
                  className={styles.submitReportBtn}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting Report...' : 'Submit Confidential Report →'}
                </button>
              </div>
            </form>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 2: STUDENT REPORT TRACKER & ANONYMOUS CHAT
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'tracker' && (
            <div className={styles.trackerContainer}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E293B' }}>
                    📋 My Confidential Reports &amp; Mentor Responses
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#64748B' }}>
                    Follow up securely and read responses without exposing your personal identity.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadReports}
                  disabled={loadingReports}
                  style={{
                    background: '#FAF5FF',
                    border: '1px solid #DDD6FE',
                    color: '#7C18D4',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🔄 {loadingReports ? 'Refreshing...' : 'Refresh Reports'}
                </button>
              </div>

              {loadingReports ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                  Loading your confidential reports...
                </div>
              ) : myReports.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '40px',
                    background: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px dashed #CBD5E1',
                    color: '#64748B',
                  }}
                >
                  <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>💬</div>
                  <h5 style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 800 }}>No Reports Submitted Yet</h5>
                  <p style={{ margin: 0, fontSize: '0.8rem' }}>
                    Any academic doubts, feedback, safety concerns, or emergency reports you submit will appear here with live mentor responses.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('report')}
                    style={{
                      marginTop: '14px',
                      background: '#7C18D4',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '8px 18px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Submit a Confidential Report
                  </button>
                </div>
              ) : (
                myReports.map((r) => {
                  const isExpanded = expandedReportId === r.id;
                  const priorityClass =
                    r.priority === 'Critical'
                      ? styles.priorityCritical
                      : r.priority === 'High'
                      ? styles.priorityHigh
                      : r.priority === 'Medium'
                      ? styles.priorityMedium
                      : styles.priorityNormal;

                  const statusColor =
                    r.status === 'Resolved' || r.status === 'Closed'
                      ? '#059669'
                      : r.status === 'Under Review' || r.status === 'Action in Progress'
                      ? '#D97706'
                      : r.status === 'Assigned to Mentor'
                      ? '#7C18D4'
                      : '#2563EB';

                  return (
                    <div key={r.id} className={styles.reportCard}>
                      <div className={styles.reportTop}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={styles.refId}>Ref: {r.referenceId || r.id}</span>
                            <span className={`${styles.priorityBadge} ${priorityClass}`}>{r.priority}</span>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '3px 8px',
                                borderRadius: '6px',
                                background: '#F8FAFC',
                                color: statusColor,
                                border: `1px solid ${statusColor}`,
                              }}
                            >
                              {r.status}
                            </span>
                          </div>
                          <div className={styles.reportDate}>
                            Category: <strong>{r.category}</strong> &bull; Classroom: {r.classroom || 'Campus Wide'} &bull; Submitted:{' '}
                            {new Date(r.createdAt).toLocaleString()}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedReportId(isExpanded ? null : r.id)}
                          style={{
                            background: '#FAF5FF',
                            border: '1px solid #DDD6FE',
                            color: '#7C18D4',
                            borderRadius: '6px',
                            padding: '6px 12px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {isExpanded ? '▲ Hide Conversation' : `▼ View Conversation (${r.messages?.length || 1})`}
                        </button>
                      </div>

                      {/* Narrative */}
                      <div className={styles.reportNarrative}>
                        <strong>My Initial Concern:</strong>
                        <div style={{ marginTop: '4px', whiteSpace: 'pre-wrap' }}>{r.content}</div>
                      </div>

                      {/* Mentor/Team Assignment Info */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#64748B' }}>
                        <span>
                          <strong>Assigned Support:</strong> {r.assignedMentor || r.assignedTo || 'Safeguarding Taskforce'}
                        </span>
                        {r.resolutionSummary && (
                          <span style={{ color: '#059669', fontWeight: 700 }}>
                            ✓ Resolution: {r.resolutionSummary}
                          </span>
                        )}
                      </div>

                      {/* Latest Mentor Response if not expanded */}
                      {!isExpanded && r.mentorResponse && (
                        <div className={styles.mentorReplyBox}>
                          <div className={styles.mentorReplyHeader}>
                            <span>💬 Latest Mentor Response:</span>
                            <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                              By {r.assignedMentor || 'Safeguarding Counselor'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#334155' }}>{r.mentorResponse}</div>
                        </div>
                      )}

                      {/* Expanded Secure Two-Way Conversation */}
                      {isExpanded && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                          <h5 style={{ margin: 0, fontSize: '0.8rem', fontWeight: 800, color: '#4C1D95' }}>
                            🔒 Confidential Anonymous Two-Way Conversation
                          </h5>

                          <div className={styles.conversationThread}>
                            {r.messages && r.messages.length > 0 ? (
                              r.messages.map((m, idx) => (
                                <div
                                  key={m.id || idx}
                                  className={`${styles.msgBubble} ${
                                    m.senderRole === 'student' ? styles.msgStudent : styles.msgMentor
                                  }`}
                                >
                                  <div style={{ fontSize: '0.68rem', opacity: 0.85, marginBottom: '2px', fontWeight: 700 }}>
                                    {m.senderRole === 'student' ? 'You (Anonymous)' : m.senderName || 'Mentor / Officer'}{' '}
                                    &bull; {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                  <div>{m.text}</div>
                                </div>
                              ))
                            ) : (
                              <div style={{ textAlign: 'center', padding: '12px', color: '#94A3B8', fontSize: '0.75rem' }}>
                                Initial report filed. Awaiting counselor response.
                              </div>
                            )}
                          </div>

                          {/* Student Follow-up Input */}
                          <div className={styles.followUpRow}>
                            <input
                              type="text"
                              className={styles.followUpInput}
                              placeholder="Type a confidential follow-up message to your assigned mentor..."
                              value={followUpText[r.id] || ''}
                              onChange={(e) => setFollowUpText({ ...followUpText, [r.id]: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSendFollowUp(r.id);
                                }
                              }}
                            />
                            <button
                              type="button"
                              className={styles.followUpBtn}
                              onClick={() => handleSendFollowUp(r.id)}
                              disabled={sendingFollowUp || !followUpText[r.id]?.trim()}
                            >
                              {sendingFollowUp ? 'Sending...' : 'Send Message'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
