import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import styles from './TeenSafetyPage.module.css';

type SafetyTab = 'awareness' | 'report' | 'aiScanner' | 'tracker' | 'trusted' | 'emergency' | 'wellbeing';

export const TeenSafetyPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SafetyTab>('awareness');

  // Reporting Form State
  const [category, setCategory] = useState('cyberbullying');
  const [platform, setPlatform] = useState('Instagram');
  const [incidentDate, setIncidentDate] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [evidenceName, setEvidenceName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // AI Content Scanner State
  const [scannerInput, setScannerInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);

  // Case Tracker State
  const [myReports, setMyReports] = useState<any[]>([]);
  const [trackRefInput, setTrackRefInput] = useState('');
  const [trackedReport, setTrackedReport] = useState<any | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Trusted Contacts State
  const [contacts, setContacts] = useState<any[]>([]);
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactRel, setContactRel] = useState('Parent');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isEmergency, setIsEmergency] = useState(true);
  const [verifyId, setVerifyId] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [demoCodeNotice, setDemoCodeNotice] = useState<string | null>(null);

  // Initial Data Fetch
  const loadReportsAndContacts = () => {
    studentService.getSafetyReports().then((res: any) => {
      const backendList = Array.isArray(res) ? res : (res?.reports || []);
      let localList: any[] = [];
      try {
        localList = JSON.parse(localStorage.getItem('elaris_my_safety_reports') || '[]');
      } catch (e) {}
      // Merge unique by id
      const map = new Map();
      backendList.forEach((item: any) => map.set(item.id, item));
      localList.forEach((item: any) => {
        if (!map.has(item.id)) map.set(item.id, item);
      });
      setMyReports(Array.from(map.values()));
    }).catch(console.error);

    studentService.getTrustedContacts().then((res: any) => {
      const list = Array.isArray(res) ? res : (res?.contacts || []);
      setContacts(list);
    }).catch(console.error);
  };

  useEffect(() => {
    loadReportsAndContacts();
  }, []);

  // 1. Submit Safety Report
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      alert('Please describe what occurred in the confidential narrative.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await studentService.submitSafetyReport({
        category,
        platform: platform.trim() || 'ELARIS Platform',
        incidentDate: incidentDate || new Date().toISOString().split('T')[0],
        description: description.trim(),
        isAnonymous,
        evidenceFiles: evidenceName ? [{ name: evidenceName, fileSize: '1.2 MB' }] : [],
      });
      const newRef = res?.referenceId || 'SAFE-2026-SUBMITTED';
      setSubmittedRef(newRef);

      // Save report in local list so anonymous reporting student can immediately track it
      try {
        const localList = JSON.parse(localStorage.getItem('elaris_my_safety_reports') || '[]');
        localList.unshift({
          id: newRef,
          category,
          platform: platform.trim() || 'ELARIS Platform',
          description: description.trim(),
          status: 'Submitted',
          createdAt: new Date().toISOString(),
          assignedTo: 'Child Protection & Counseling Desk'
        });
        localStorage.setItem('elaris_my_safety_reports', JSON.stringify(localList));
      } catch (e) {}

      loadReportsAndContacts();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to submit safety report.');
    } finally {
      setSubmitting(false);
    }
  };

  // 2. AI Scanner
  const handleScanContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannerInput.trim()) return;
    setScanning(true);
    setScanResult(null);
    try {
      const res = await studentService.scanHarmfulContent(scannerInput.trim());
      setScanResult(res?.analysis || null);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to scan message text.');
    } finally {
      setScanning(false);
    }
  };

  const handleExportToReport = () => {
    if (!scannerInput) return;
    setDescription((prev) => (prev ? `${prev}\n\n[Analyzed Hostile Content]:\n"${scannerInput}"` : `[Analyzed Hostile Content]:\n"${scannerInput}"`));
    if (scanResult?.suggestedCategory) {
      setCategory(scanResult.suggestedCategory);
    }
    setActiveTab('report');
  };

  // 3. Track Specific Report
  const handleTrackByRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackRefInput.trim()) return;
    setTrackingLoading(true);
    setTrackedReport(null);
    try {
      const res = await studentService.trackSafetyReport(trackRefInput.trim());
      setTrackedReport(res?.report || null);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'No safety report found for that reference ID.');
    } finally {
      setTrackingLoading(false);
    }
  };

  // 4. Trusted Contacts
  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) {
      alert('Please provide contact name and phone number.');
      return;
    }
    try {
      const res = await studentService.addTrustedContact({
        name: contactName.trim(),
        relationship: contactRel,
        phone: contactPhone.trim(),
        email: contactEmail.trim(),
        isEmergencyContact: isEmergency,
      });
      if (res?.contact) {
        setContacts((prev) => [res.contact, ...prev]);
      }
      setShowAddContact(false);
      setContactName('');
      setContactPhone('');
      setContactEmail('');
      loadReportsAndContacts();
      if (res?.demoCode) {
        setDemoCodeNotice(`Verification code sent to contact: ${res.demoCode} (Demo: 123456)`);
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to add contact.');
    }
  };

  const handleVerifyContact = async (id: string) => {
    if (!verifyCode.trim()) return;
    try {
      await studentService.verifyTrustedContact(id, verifyCode.trim());
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, isVerified: true } : c)));
      setVerifyId(null);
      setVerifyCode('');
      setDemoCodeNotice(null);
      loadReportsAndContacts();
      alert('Trusted contact successfully verified!');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Invalid code.');
    }
  };

  const handleDeleteContact = async (id: string) => {
    if (!window.confirm('Remove this trusted contact?')) return;
    try {
      await studentService.deleteTrustedContact(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      loadReportsAndContacts();
    } catch (err: any) {
      alert('Failed to remove contact.');
    }
  };

  const getStatusBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'RESOLVED') return <span className={`${styles.statusPill} ${styles.statusResolved}`}>Resolved ✓</span>;
    if (s === 'UNDER REVIEW' || s === 'UNDER_INVESTIGATION') return <span className={`${styles.statusPill} ${styles.statusReview}`}>Under Review</span>;
    if (s === 'ACTION REQUIRED') return <span className={`${styles.statusPill} ${styles.statusAction}`}>Action Required</span>;
    return <span className={`${styles.statusPill} ${styles.statusSubmitted}`}>Submitted</span>;
  };

  return (
    <div className={styles.pageContainer}>
      {/* HERO BANNER */}
      <div className={styles.heroBanner}>
        <div className={styles.heroContent}>
          <div className={styles.heroTag}>
            <span>🛡️</span> ELARIS Child Safeguarding &amp; Welfare Desk
          </div>
          <h1 className={styles.heroTitle}>Teen Safety &amp; Anti-Bullying Centre</h1>
          <p className={styles.heroSub}>
            Your confidential sanctuary for cyber safety, anti-bullying reporting, harmful content detection, and trusted adult emergency support.
          </p>
          <div className={styles.heroBadges}>
            <div className={styles.heroBadgeItem}><span>🔒</span> 100% Confidential</div>
            <div className={styles.heroBadgeItem}><span>👁️‍🗨️</span> Anonymous Mode Supported</div>
            <div className={styles.heroBadgeItem}><span>🤖</span> AI Harm Protection</div>
            <div className={styles.heroBadgeItem}><span>📞</span> 24/7 Helplines (112, 1098, 1930)</div>
          </div>
        </div>

        <div className={styles.heroActions}>
          <button
            type="button"
            className={styles.aiChatBtn}
            onClick={() => navigate('/student/ai-assistant')}
          >
            <span>💬</span> Ask ELARIS AI Safety Assistant
          </button>
        </div>
      </div>

      {/* SOS EMERGENCY QUICK BAR */}
      <div className={styles.sosBanner}>
        <div className={styles.sosLeft}>
          <span className={styles.sosPill}>Immediate Help</span>
          <p className={styles.sosText}>If you feel in danger or threatened online, confidential emergency support is always available:</p>
        </div>
        <div className={styles.sosButtons}>
          <a href="tel:112" className={styles.sosNumBtn}><span>🚨</span> 112 (National Emergency)</a>
          <a href="tel:1098" className={styles.sosNumBtn}><span>🤝</span> 1098 (Childline India)</a>
          <a href="tel:1930" className={styles.sosNumBtn}><span>💳</span> 1930 (Cyber Fraud)</a>
        </div>
      </div>

      {/* TABS NAVIGATION */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'awareness' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('awareness')}
        >
          <span>📖</span> Safety Guides
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'report' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('report')}
        >
          <span>📝</span> Report Cyberbullying
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'aiScanner' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('aiScanner')}
        >
          <span>🤖</span> AI Harm Scanner
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'tracker' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('tracker')}
        >
          <span>🔍</span> Track My Reports ({myReports.length})
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'trusted' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('trusted')}
        >
          <span>👥</span> Trusted Contacts ({contacts.length})
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'emergency' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('emergency')}
        >
          <span>🚨</span> Emergency Helplines
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'wellbeing' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('wellbeing')}
        >
          <span>🌿</span> Digital Wellbeing
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: SAFETY AWARENESS GUIDES
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'awareness' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Online Safety Awareness Guides</h2>
              <p className={styles.cardSubtitle}>
                Practical knowledge to protect your privacy, avoid online dangers, and handle digital interactions safely.
              </p>
            </div>
          </div>

          <div className={styles.guidesGrid}>
            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>🛡️</div>
                <h3 className={styles.guideTitle}>Cyberbullying &amp; Harassment</h3>
              </div>
              <p className={styles.guideDesc}>
                Recognize persistent insults, exclusion, aggressive DMs, and public humiliation across social media platforms.
              </p>
              <div className={styles.guideTips}>
                <div className={styles.guideTipItem}><span>✓</span> Never retaliate; retaliation can escalate the abuse.</div>
                <div className={styles.guideTipItem}><span>✓</span> Take timestamped screenshots as legal evidence.</div>
                <div className={styles.guideTipItem}><span>✓</span> Block the harasser and report via our confidential desk.</div>
              </div>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>🎭</div>
                <h3 className={styles.guideTitle}>Fake Profiles &amp; Impersonation</h3>
              </div>
              <p className={styles.guideDesc}>
                Understand how bad actors create duplicate student profiles to damage reputations or extract sensitive secrets.
              </p>
              <div className={styles.guideTips}>
                <div className={styles.guideTipItem}><span>✓</span> Verify accounts via mutual voice or video contact.</div>
                <div className={styles.guideTipItem}><span>✓</span> Report fake profile URLs to platform safety teams.</div>
                <div className={styles.guideTipItem}><span>✓</span> Inform classmates so they do not fall for fake messages.</div>
              </div>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>🎣</div>
                <h3 className={styles.guideTitle}>Phishing Links &amp; Fake Scholarships</h3>
              </div>
              <p className={styles.guideDesc}>
                Malicious links offering free cash, exam leaks, or game skins often steal student passwords and OTPs.
              </p>
              <div className={styles.guideTips}>
                <div className={styles.guideTipItem}><span>✓</span> Inspect URLs before clicking; look for suspicious TLDs.</div>
                <div className={styles.guideTipItem}><span>✓</span> Official government scholarships never demand processing fees.</div>
                <div className={styles.guideTipItem}><span>✓</span> Use the &ldquo;AI Harm Scanner&rdquo; tab to check suspicious messages.</div>
              </div>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>🔐</div>
                <h3 className={styles.guideTitle}>Password Security &amp; 2FA</h3>
              </div>
              <p className={styles.guideDesc}>
                Strengthen personal device and educational credentials to prevent unauthorized account hijacking.
              </p>
              <div className={styles.guideTips}>
                <div className={styles.guideTipItem}><span>✓</span> Use passphrases with 12+ characters, symbols, and numbers.</div>
                <div className={styles.guideTipItem}><span>✓</span> Always enable Two-Factor Authentication (2FA).</div>
                <div className={styles.guideTipItem}><span>✓</span> Never share your password or OTP even with close friends.</div>
              </div>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>⚠️</div>
                <h3 className={styles.guideTitle}>Online Grooming &amp; Boundaries</h3>
              </div>
              <p className={styles.guideDesc}>
                Predators often disguise themselves as friendly mentors or peers, asking you to keep secrets from adults.
              </p>
              <div className={styles.guideTips}>
                <div className={styles.guideTipItem}><span>✓</span> &ldquo;Don&rsquo;t tell your parents&rdquo; is an immediate red flag.</div>
                <div className={styles.guideTipItem}><span>✓</span> Never send personal photos or agree to meet someone alone.</div>
                <div className={styles.guideTipItem}><span>✓</span> Immediately confide in a trusted adult or call 1098.</div>
              </div>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>✨</div>
                <h3 className={styles.guideTitle}>Safe &amp; Responsible AI Use</h3>
              </div>
              <p className={styles.guideDesc}>
                Artificial Intelligence is a powerful study aid, but sensitive personal information must never be exposed.
              </p>
              <div className={styles.guideTips}>
                <div className={styles.guideTipItem}><span>✓</span> Never input Aadhaar, phone numbers, or passwords into public AI.</div>
                <div className={styles.guideTipItem}><span>✓</span> Cross-check AI-generated facts with official curriculum e-books.</div>
                <div className={styles.guideTipItem}><span>✓</span> Treat AI as a thinking partner, not a tool for academic dishonesty.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: REPORT CYBERBULLYING & SAFETY CONCERNS
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'report' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Report a Cyberbullying or Safety Incident</h2>
              <p className={styles.cardSubtitle}>
                Submissions are encrypted and reviewed strictly by certified student welfare counselors.
              </p>
            </div>
          </div>

          {submittedRef ? (
            <div className={styles.successCard}>
              <div className={styles.successIcon}>✓</div>
              <h3 style={{ margin: '0 0 6px', color: '#065F46', fontSize: '1.3rem', fontWeight: 800 }}>
                Safety Report Confidentially Received
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: '#047857' }}>
                Your safety report has been encrypted and assigned to the Designated Child Protection Desk.
              </p>
              <div>
                <span className={styles.refPill}>{submittedRef}</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#059669', marginBottom: '18px' }}>
                Save this Reference ID. You can check case updates and counselor notes in the <strong>&ldquo;Track My Reports&rdquo;</strong> tab.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className={styles.submitBtn}
                  onClick={() => {
                    setSubmittedRef(null);
                    setDescription('');
                    setEvidenceName('');
                    setActiveTab('tracker');
                  }}
                >
                  View in Case Tracker &rarr;
                </button>
                <button
                  type="button"
                  style={{ background: '#FFFFFF', color: '#065F46', border: '1.5px solid #059669', borderRadius: '12px', padding: '10px 18px', fontWeight: 700, cursor: 'pointer' }}
                  onClick={() => {
                    setSubmittedRef(null);
                    setDescription('');
                  }}
                >
                  Submit Another Report
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitReport}>
              {/* Anonymous Banner */}
              <div className={styles.anonBox}>
                <input
                  type="checkbox"
                  id="anonCheck"
                  className={styles.anonCheckbox}
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                <label htmlFor="anonCheck" className={styles.anonText}>
                  <strong>Submit Anonymously (Hide my identity):</strong> Your name, email, and student roll number will be permanently masked from educators and support records. Only your confidential report narrative will be reviewed.
                </label>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Concern Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={styles.formSelect}
                  >
                    <option value="cyberbullying">Cyberbullying &amp; Harassment</option>
                    <option value="fake_accounts">Fake Profile &amp; Impersonation</option>
                    <option value="threatening_messages">Threatening / Abusive Direct Messages</option>
                    <option value="online_scams">Online Scam, Fraud or Extortion</option>
                    <option value="inappropriate_content">Inappropriate Content or Grooming</option>
                    <option value="suspicious_interactions">Suspicious Adult Contact</option>
                    <option value="other">Other Safety Concern</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Platform / Where it Occurred *</label>
                  <input
                    type="text"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    placeholder="e.g. Instagram, WhatsApp, Discord, ELARIS Classroom"
                    className={styles.formInput}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Date of Incident (Optional)</label>
                  <input
                    type="date"
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Evidence Attachment (Screenshots/Chat Log)</label>
                  <input
                    type="text"
                    value={evidenceName}
                    onChange={(e) => setEvidenceName(e.target.value)}
                    placeholder="e.g. screenshot_harassment_chat.png or describe evidence"
                    className={styles.formInput}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Confidential Incident Narrative *</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened in detail. What did the person say or do? What account handles were involved? Our counselors treat every report with highest confidentiality."
                  className={styles.formTextarea}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="submit"
                  className={styles.submitBtn}
                  disabled={submitting}
                >
                  {submitting ? 'Encrypting & Transmitting...' : 'Submit Confidential Safety Report 🔒'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: AI HARMFUL CONTENT & BULLYING SCANNER
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'aiScanner' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>AI Harmful Content &amp; Threat Detector</h2>
              <p className={styles.cardSubtitle}>
                Paste an abusive message, threat, or suspicious link received online to evaluate toxicity, harassment, and grooming risks.
              </p>
            </div>
          </div>

          <div className={styles.scannerContainer}>
            <form onSubmit={handleScanContent}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Paste Message, DM or Post Text to Analyze</label>
                <textarea
                  value={scannerInput}
                  onChange={(e) => setScannerInput(e.target.value)}
                  placeholder="e.g. Paste hostile comments, threats ('i will leak your photos', 'nobody likes you'), or suspicious private requests..."
                  className={styles.formTextarea}
                  style={{ minHeight: '90px' }}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="submit"
                  className={styles.submitBtn}
                  disabled={scanning}
                >
                  {scanning ? 'Analyzing with AI Model...' : 'Scan Safety with AI ⚡'}
                </button>
              </div>
            </form>

            {scanResult && (
              <div className={styles.scannerResultBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      Threat Assessment Verdict
                    </span>
                    <h3 style={{ margin: '2px 0 0', fontSize: '1.25rem', fontWeight: 900, color: scanResult.severity === 'CRITICAL' || scanResult.severity === 'HIGH' ? '#DC2626' : scanResult.severity === 'MODERATE' ? '#D97706' : '#059669' }}>
                      {scanResult.severity} RISK ({scanResult.score} / 100)
                    </h3>
                  </div>
                  <div>
                    <button
                      type="button"
                      className={styles.submitBtn}
                      style={{ padding: '8px 16px', fontSize: '0.8rem', background: '#DC2626' }}
                      onClick={handleExportToReport}
                    >
                      Export to Safety Report &rarr;
                    </button>
                  </div>
                </div>

                {/* Score Bar */}
                <div className={styles.scoreMeter}>
                  <div
                    className={styles.scoreFill}
                    style={{
                      width: `${Math.max(5, scanResult.score)}%`,
                      background: scanResult.score >= 70 ? '#EF4444' : scanResult.score >= 40 ? '#F59E0B' : '#10B981',
                    }}
                  />
                </div>

                {/* Detected Categories */}
                {scanResult.detectedCategories?.length > 0 && (
                  <div style={{ marginBottom: '14px' }}>
                    <strong style={{ fontSize: '0.78rem', color: '#1E293B' }}>Detected Harm Categories:</strong>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                      {scanResult.detectedCategories.map((cat: string, i: number) => (
                        <span key={i} style={{ background: '#FEE2E2', color: '#991B1B', padding: '3px 10px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>
                          ⚠️ {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Flagged Keywords */}
                {scanResult.flaggedPhrases?.length > 0 && (
                  <div style={{ marginBottom: '14px' }}>
                    <strong style={{ fontSize: '0.78rem', color: '#1E293B' }}>Flagged Hostile Phrases:</strong>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                      {scanResult.flaggedPhrases.map((phrase: string, i: number) => (
                        <code key={i} style={{ background: '#F1F5F9', color: '#B91C1C', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700 }}>
                          &ldquo;{phrase}&rdquo;
                        </code>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommended Safety Actions */}
                <div>
                  <strong style={{ fontSize: '0.78rem', color: '#1E293B' }}>Recommended Action Steps:</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '0.8rem', color: '#475569', lineHeight: 1.5 }}>
                    {scanResult.recommendedActions?.map((act: string, i: number) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 4: TRACK MY REPORTS & RESOLUTION STATUS
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'tracker' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>My Safety Reports &amp; Resolution Tracker</h2>
              <p className={styles.cardSubtitle}>
                Follow live investigation updates, counselor action notes, and case resolutions.
              </p>
            </div>
          </div>

          {/* Reference Search Bar */}
          <form onSubmit={handleTrackByRef} style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Track specific Reference ID (e.g. SAFE-2026-681)..."
              value={trackRefInput}
              onChange={(e) => setTrackRefInput(e.target.value)}
              className={styles.formInput}
              style={{ flex: 1, minWidth: '220px' }}
            />
            <button
              type="submit"
              className={styles.submitBtn}
              style={{ padding: '8px 20px', fontSize: '0.82rem' }}
              disabled={trackingLoading}
            >
              {trackingLoading ? 'Searching...' : 'Track Case 🔍'}
            </button>
          </form>

          {/* Tracked Report Card (if searched) */}
          {trackedReport && (
            <div style={{ background: '#F3EEFF', border: '1.5px solid #DDD6FE', borderRadius: '14px', padding: '18px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '0.9rem', color: '#4C1D95' }}>Searched Report: {trackedReport.id}</strong>
                {getStatusBadge(trackedReport.status)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#6B21A8', marginBottom: '10px' }}>
                Category: <strong>{trackedReport.category}</strong> | Platform: <strong>{trackedReport.platform}</strong> | Assigned: <strong>{trackedReport.assignedTo || 'Counselor Desk'}</strong>
              </div>
              {trackedReport.resolutionSummary && (
                <div style={{ background: '#FFFFFF', padding: '12px', borderRadius: '10px', border: '1px solid #C4B5FD', marginTop: '10px' }}>
                  <strong style={{ fontSize: '0.78rem', color: '#065F46' }}>Official Resolution Summary:</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#047857' }}>{trackedReport.resolutionSummary}</p>
                </div>
              )}
            </div>
          )}

          {/* Report List */}
          <div className={styles.reportList}>
            {myReports.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px', color: '#94A3B8' }}>
                <span style={{ fontSize: '2rem' }}>📋</span>
                <p style={{ marginTop: '8px', fontSize: '0.85rem' }}>You have not submitted any safety reports yet.</p>
              </div>
            ) : (
              myReports.map((r) => (
                <div key={r.id} className={styles.reportItem}>
                  <div className={styles.reportTop}>
                    <div>
                      <code style={{ background: '#F1F5F9', padding: '3px 8px', borderRadius: '6px', fontWeight: 800, color: '#334155' }}>
                        {r.id}
                      </code>
                      <span style={{ marginLeft: '10px', fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>
                        {r.category?.toUpperCase()} ({r.platform || 'General'})
                      </span>
                    </div>
                    <div>
                      {getStatusBadge(r.status)}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.82rem', color: '#334155', margin: '8px 0', lineHeight: 1.45 }}>
                    &ldquo;{r.description}&rdquo;
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderTop: '1px solid #F1F5F9', paddingTop: '8px', fontSize: '0.74rem', color: '#64748B' }}>
                    <div>
                      Assigned To: <strong>{r.assignedTo || 'Counselor Desk'}</strong>
                    </div>
                    <div>
                      Submitted: {new Date(r.createdAt || Date.now()).toLocaleDateString()}
                    </div>
                  </div>

                  {r.resolutionSummary && (
                    <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '10px', borderRadius: '8px', marginTop: '10px' }}>
                      <strong style={{ fontSize: '0.76rem', color: '#065F46' }}>Resolution Summary:</strong>
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#047857' }}>{r.resolutionSummary}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 5: TRUSTED ADULT NETWORK
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'trusted' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Trusted Adult Support Network</h2>
              <p className={styles.cardSubtitle}>
                Add trusted parents, guardians, teachers, or counselors who can be notified in real emergencies.
              </p>
            </div>
            <button
              type="button"
              className={styles.submitBtn}
              style={{ padding: '8px 16px', fontSize: '0.8rem' }}
              onClick={() => setShowAddContact(!showAddContact)}
            >
              {showAddContact ? 'Cancel' : '+ Add Trusted Adult'}
            </button>
          </div>

          {demoCodeNotice && (
            <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '10px 14px', borderRadius: '10px', color: '#1E40AF', fontSize: '0.8rem', marginBottom: '16px' }}>
              ℹ️ {demoCodeNotice}
            </div>
          )}

          {/* Add Contact Modal / Form */}
          {showAddContact && (
            <form onSubmit={handleAddContact} style={{ background: '#FAF8FF', padding: '20px', borderRadius: '14px', border: '1.5px solid #EDE9FE', marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 14px', fontSize: '0.95rem', fontWeight: 800, color: '#5B16A8' }}>New Trusted Adult Contact</h4>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Full Name *</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Sunita Sharma"
                    className={styles.formInput}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Relationship *</label>
                  <select
                    value={contactRel}
                    onChange={(e) => setContactRel(e.target.value)}
                    className={styles.formSelect}
                  >
                    <option value="Parent">Parent / Mother / Father</option>
                    <option value="Guardian">Guardian</option>
                    <option value="Teacher">Class Teacher / Mentor</option>
                    <option value="School Counselor">School Counselor</option>
                    <option value="Elder Sibling">Elder Sibling</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Mobile Number *</label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className={styles.formInput}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Email Address</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="e.g. sunita@example.com"
                    className={styles.formInput}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <input
                  type="checkbox"
                  id="emgCheck"
                  checked={isEmergency}
                  onChange={(e) => setIsEmergency(e.target.checked)}
                />
                <label htmlFor="emgCheck" style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 600 }}>
                  Designate as Priority SOS Emergency Contact
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: '10px', fontSize: '0.8rem', cursor: 'pointer' }}
                  onClick={() => setShowAddContact(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.submitBtn} style={{ padding: '8px 18px', fontSize: '0.82rem' }}>
                  Save &amp; Generate Verification Code &rarr;
                </button>
              </div>
            </form>
          )}

          {/* Contact Cards Grid */}
          <div className={styles.contactGrid}>
            {contacts.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '36px', color: '#94A3B8' }}>
                <span style={{ fontSize: '2rem' }}>👥</span>
                <p style={{ marginTop: '8px', fontSize: '0.85rem' }}>No trusted adult contacts configured yet. Add a parent or mentor for emergency support.</p>
              </div>
            ) : (
              contacts.map((c) => (
                <div key={c.id} className={styles.contactCard}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#1E293B' }}>{c.name}</h4>
                      {c.isVerified ? (
                        <span style={{ background: '#ECFDF5', color: '#059669', padding: '2px 8px', borderRadius: '12px', fontSize: '0.68rem', fontWeight: 800 }}>
                          ✓ Verified
                        </span>
                      ) : (
                        <span style={{ background: '#FFF7ED', color: '#EA580C', padding: '2px 8px', borderRadius: '12px', fontSize: '0.68rem', fontWeight: 800 }}>
                          Pending Verification
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: '6px' }}>
                      Role: <strong>{c.relationship}</strong> {c.isEmergencyContact && '• Priority SOS'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                      📞 {c.phone} {c.email && `| ✉️ ${c.email}`}
                    </div>
                  </div>

                  <div style={{ marginTop: '14px', borderTop: '1px solid #EDE9FE', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {!c.isVerified ? (
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        {verifyId === c.id ? (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                              type="text"
                              placeholder="Code"
                              value={verifyCode}
                              onChange={(e) => setVerifyCode(e.target.value)}
                              style={{ width: '80px', padding: '4px 6px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.76rem' }}
                            />
                            <button
                              type="button"
                              onClick={() => handleVerifyContact(c.id)}
                              style={{ background: '#059669', color: '#FFFFFF', border: 'none', padding: '4px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Confirm
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => { setVerifyId(c.id); setVerifyCode(''); }}
                            style={{ background: '#F3EEFF', color: '#7C18D4', border: '1px solid #DDD6FE', padding: '4px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Enter Code
                          </button>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 600 }}>Active Safeguard</span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteContact(c.id)}
                      style={{ background: 'transparent', border: 'none', color: '#DC2626', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 6: EMERGENCY HELPLINES & SOS
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'emergency' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Emergency Helplines &amp; National Support</h2>
              <p className={styles.cardSubtitle}>
                Free, confidential, 24/7 government and child protection resources across India.
              </p>
            </div>
          </div>

          <div className={styles.helplineGrid}>
            <div className={styles.helplineCard}>
              <div>
                <h3 className={styles.helplineNum}>112</h3>
                <h4 className={styles.helplineName}>All-India Unified Emergency Helpline</h4>
                <p className={styles.helplineDesc}>
                  Single emergency number for police, medical assistance, and fire safety in situations of imminent physical danger or threat.
                </p>
              </div>
              <a href="tel:112" className={styles.callBtn}><span>📞</span> Call 112 (Toll-Free)</a>
            </div>

            <div className={styles.helplineCard}>
              <div>
                <h3 className={styles.helplineNum}>1098</h3>
                <h4 className={styles.helplineName}>Childline India Foundation</h4>
                <p className={styles.helplineDesc}>
                  India&rsquo;s 24-hour, toll-free, emergency phone service for children and teens in need of care, mental wellbeing, and protection.
                </p>
              </div>
              <a href="tel:1098" className={styles.callBtn}><span>🤝</span> Call 1098 (24/7 Care)</a>
            </div>

            <div className={styles.helplineCard}>
              <div>
                <h3 className={styles.helplineNum}>1930</h3>
                <h4 className={styles.helplineName}>Cyber Financial Fraud &amp; Crimes</h4>
                <p className={styles.helplineDesc}>
                  Citizen financial cyber fraud reporting helpline operated by the Ministry of Home Affairs to freeze stolen funds and record cyber crimes.
                </p>
              </div>
              <a href="tel:1930" className={styles.callBtn}><span>💳</span> Call 1930 (Cyber Desk)</a>
            </div>

            <div className={styles.helplineCard} style={{ borderLeft: '4px solid #7C18D4' }}>
              <div>
                <div style={{ fontSize: '1.8rem', marginBottom: '4px' }}>🌐</div>
                <h4 className={styles.helplineName}>National Cyber Crime Portal</h4>
                <p className={styles.helplineDesc}>
                  Official portal to report cyber harassment, non-consensual image sharing, child abuse material, and extortion directly to police cyber units.
                </p>
              </div>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.callBtn}
                style={{ background: '#5B16A8' }}
              >
                <span>🔗</span> Visit cybercrime.gov.in &rarr;
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 7: DIGITAL WELLBEING
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'wellbeing' && (
        <div className={styles.contentCard}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Digital Wellbeing &amp; Mindful Screen Habits</h2>
              <p className={styles.cardSubtitle}>
                Build a healthy, empowering relationship with technology and protect your emotional mental balance.
              </p>
            </div>
          </div>

          <div className={styles.guidesGrid}>
            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>👁️</div>
                <h3 className={styles.guideTitle}>The 20-20-20 Eye Rule</h3>
              </div>
              <p className={styles.guideDesc}>
                Every 20 minutes spent on a screen, look at an object 20 feet away for at least 20 seconds. This relaxes eye focusing muscles and prevents digital fatigue.
              </p>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>🌙</div>
                <h3 className={styles.guideTitle}>Bedtime Screen Detoxing</h3>
              </div>
              <p className={styles.guideDesc}>
                Blue light emitted by mobile phones delays melatonin release. Power down devices 45 minutes before sleep for deeper restorative rest and memory consolidation.
              </p>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>❤️</div>
                <h3 className={styles.guideTitle}>Social Media &amp; Self-Worth</h3>
              </div>
              <p className={styles.guideDesc}>
                Remember that feeds only showcase highlight reels, not reality. Unfollow accounts that make you feel inadequate, anxious, or pressured.
              </p>
            </div>

            <div className={styles.guideCard}>
              <div className={styles.guideTop}>
                <div className={styles.guideIcon}>🌳</div>
                <h3 className={styles.guideTitle}>Real-World Connection</h3>
              </div>
              <p className={styles.guideDesc}>
                Balance screen studies with outdoor movement, face-to-face peer conversations, physical sports, and hobbies outside digital devices.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
