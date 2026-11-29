import React, { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import styles from './TeenSafetyModal.module.css';

interface TeenSafetyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAiAssistant?: () => void;
}

export const TeenSafetyModal: React.FC<TeenSafetyModalProps> = ({
  isOpen,
  onClose,
  onOpenAiAssistant,
}) => {
  const [activeTab, setActiveTab] = useState<
    'awareness' | 'report' | 'contacts' | 'scam' | 'emergency' | 'wellbeing'
  >('awareness');

  // Report Form State
  const [reportCategory, setReportCategory] = useState('cyberbullying');
  const [reportDate, setReportDate] = useState('');
  const [reportPlatform, setReportPlatform] = useState('ELARIS Platform');
  const [reportDesc, setReportDesc] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccessMsg, setReportSuccessMsg] = useState<string | null>(null);
  const [reportErrorMsg, setReportErrorMsg] = useState<string | null>(null);
  const [myReports, setMyReports] = useState<any[]>([]);

  // Trusted Contacts State
  const [contacts, setContacts] = useState<any[]>([]);
  const [contactName, setContactName] = useState('');
  const [contactRel, setContactRel] = useState('Parent');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isEmergencyContact, setIsEmergencyContact] = useState(false);
  const [verifyingContactId, setVerifyingContactId] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [contactSuccessMsg, setContactSuccessMsg] = useState<string | null>(null);

  // Check Before You Click Scanner State
  const [scanInput, setScanInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);

  // Digital Wellbeing Self-Check
  const [wellbeingAnswers, setWellbeingAnswers] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    if (isOpen) {
      loadSafetyReports();
      loadTrustedContacts();
    }
  }, [isOpen]);

  const loadSafetyReports = async () => {
    try {
      const rpts = await studentService.getSafetyReports();
      setMyReports(rpts);
    } catch {
      // ignore
    }
  };

  const loadTrustedContacts = async () => {
    try {
      const cts = await studentService.getTrustedContacts();
      setContacts(cts);
    } catch {
      // ignore
    }
  };

  // Submit Safety Report
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportDesc.trim()) {
      setReportErrorMsg('Please describe what happened so our safeguarding desk can assist.');
      return;
    }

    try {
      setSubmittingReport(true);
      setReportErrorMsg(null);
      const res = await studentService.submitSafetyReport({
        category: reportCategory,
        incidentDate: reportDate,
        platform: reportPlatform,
        description: reportDesc.trim(),
        isAnonymous,
      });

      if (res.success) {
        setReportSuccessMsg(
          `Report successfully received. Your reference code is ${res.referenceId || res.report?.id}. Our Child Protection Counselor will handle this confidentially.`
        );
        setReportDesc('');
        setReportDate('');
        loadSafetyReports();
      }
    } catch (err: any) {
      setReportErrorMsg(err?.response?.data?.error || 'Failed to submit report. Please try again.');
    } finally {
      setSubmittingReport(false);
    }
  };

  // Add Trusted Contact
  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) {
      return;
    }
    try {
      const res = await studentService.addTrustedContact({
        name: contactName.trim(),
        relationship: contactRel,
        phone: contactPhone.trim(),
        email: contactEmail.trim(),
        isEmergencyContact,
      });

      if (res.success) {
        setContactSuccessMsg(
          `Added ${contactName}. Use verification code "${res.demoCode || '123456'}" to activate.`
        );
        setContactName('');
        setContactPhone('');
        setContactEmail('');
        loadTrustedContacts();
      }
    } catch {
      alert('Unable to add contact.');
    }
  };

  // Verify Contact
  const handleVerifyContact = async (id: string) => {
    try {
      const res = await studentService.verifyTrustedContact(id, verifyCode.trim() || '123456');
      if (res.success) {
        setVerifyingContactId(null);
        setVerifyCode('');
        setContactSuccessMsg('Trusted contact verified and activated!');
        loadTrustedContacts();
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Verification failed.');
    }
  };

  // Delete Contact
  const handleDeleteContact = async (id: string) => {
    if (!window.confirm('Remove this trusted contact?')) return;
    try {
      await studentService.deleteTrustedContact(id);
      loadTrustedContacts();
    } catch {
      alert('Could not remove contact.');
    }
  };

  // Run Check Before You Click Scanner
  const handleScanLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;

    try {
      setScanning(true);
      const res = await studentService.checkLinkSafety(scanInput.trim());
      setScanResult(res);
    } catch (err: any) {
      alert('Could not analyze link.');
    } finally {
      setScanning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>🛡️</div>
            <div>
              <h2 className={styles.headerTitle}>ELARIS Teen Safety Centre</h2>
              <p className={styles.headerSub}>
                Confidential Student Protection, Cyber Awareness, Trusted Contacts & Emergency Help
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} title="Close Teen Safety Centre">
            &times;
          </button>
        </div>

        {/* 6 Tabs Bar */}
        <div className={styles.tabsBar}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'awareness' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('awareness')}
          >
            <span>📚</span> Online Safety Awareness
          </button>

          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'report' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('report')}
          >
            <span>🔒</span> Report a Concern
          </button>

          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'contacts' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('contacts')}
          >
            <span>👥</span> Trusted Contacts
          </button>

          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'scam' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('scam')}
          >
            <span>🔍</span> Scam Awareness <span className={styles.tabHighlightBadge}>Check Link</span>
          </button>

          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'emergency' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('emergency')}
          >
            <span>🚨</span> Emergency Help (112 / 1098)
          </button>

          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'wellbeing' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('wellbeing')}
          >
            <span>🌱</span> Digital Wellbeing
          </button>
        </div>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* ─────────────────────────────────────────────────────────────
              TAB 1: ONLINE SAFETY AWARENESS
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'awareness' && (
            <div>
              <div className={styles.privacyNotice}>
                <span>💡</span>
                <div>
                  <strong>Your Safety is Our Top Priority:</strong> Learn essential digital safety rules to protect your personal identity, communicate securely, and recognize online manipulation.
                </div>
              </div>

              <div className={styles.cardsGrid2}>
                {/* 1. Cyberbullying */}
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🚫</span>
                    <h4 className={styles.cardTitle}>Cyberbullying & Harassment</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Harassment, insults, rumors, or exclusion through online chats or social media.
                  </p>
                  <ul className={styles.keyPointsList}>
                    <li><strong>Do not retaliate:</strong> Bullies often look for an emotional reaction.</li>
                    <li><strong>Save screenshots:</strong> Capture timestamps and messages as evidence.</li>
                    <li><strong>Block & report:</strong> Use platform block buttons and our confidential incident desk.</li>
                  </ul>
                </div>

                {/* 2. Fake Profiles & Identity Theft */}
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🎭</span>
                    <h4 className={styles.cardTitle}>Fake Profiles & Impersonation</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Scammers and predators create deceptive accounts pretending to be students or friends.
                  </p>
                  <ul className={styles.keyPointsList}>
                    <li>Verify real-world identity before accepting friend requests.</li>
                    <li>Look out for newly created accounts with few mutual connections.</li>
                    <li>Never send private photos or personal home addresses to online acquaintances.</li>
                  </ul>
                </div>

                {/* 3. Phishing & Suspicious Links */}
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🎣</span>
                    <h4 className={styles.cardTitle}>Phishing Links & False Alerts</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Links disguised as exam results, giveaways, or scholarship approvals designed to steal passwords.
                  </p>
                  <ul className={styles.keyPointsList}>
                    <li>Hover over links to verify the actual domain URL before clicking.</li>
                    <li>Never download APK files or browser extensions from unknown message links.</li>
                    <li>Use our <strong>Check Before You Click</strong> scanner in the Scam Awareness tab.</li>
                  </ul>
                </div>

                {/* 4. Password Protection */}
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🔐</span>
                    <h4 className={styles.cardTitle}>Password Protection & 2FA</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Your account security is your primary line of defense.
                  </p>
                  <ul className={styles.keyPointsList}>
                    <li>Create strong passphrases mixing letters, numbers, and symbols.</li>
                    <li>Never share your OTP with anyone, even someone claiming to be technical support.</li>
                    <li>Always log out when using public lab computers or shared devices.</li>
                  </ul>
                </div>

                {/* 5. Online Grooming Awareness */}
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>⚠️</span>
                    <h4 className={styles.cardTitle}>Online Grooming & Boundary Violations</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    When someone tries to build an inappropriate relationship, asks for secrets, or requests sensitive pictures.
                  </p>
                  <ul className={styles.keyPointsList}>
                    <li><strong>Warning sign:</strong> Asking you to keep interactions secret from parents.</li>
                    <li><strong>Warning sign:</strong> Sending gifts or money in exchange for photos.</li>
                    <li>You are never in trouble for reporting this. Tell a trusted adult immediately.</li>
                  </ul>
                </div>

                {/* 6. Safe AI & Chatbot Usage */}
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🤖</span>
                    <h4 className={styles.cardTitle}>Safe Use of AI Tools</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    AI assistants are educational study aids, not human counselors or legal representatives.
                  </p>
                  <ul className={styles.keyPointsList}>
                    <li>Never share family financial data, Aadhaar, or passwords with AI bots.</li>
                    <li>Verify AI-generated facts with official curriculum textbooks.</li>
                    <li>If feeling distressed or in danger, always seek real human counselors.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 2: REPORT A SAFETY CONCERN
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'report' && (
            <div>
              <div className={styles.privacyNotice}>
                <span>🔒</span>
                <div>
                  <strong>Confidential Incident Desk:</strong> Reports are routed exclusively to designated Child Protection Officers and licensed counselors. You may report completely anonymously if preferred.
                </div>
              </div>

              {reportSuccessMsg && (
                <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', padding: '12px 16px', borderRadius: '10px', color: '#065F46', marginBottom: '16px', fontSize: '0.84rem' }}>
                  ✓ {reportSuccessMsg}
                </div>
              )}
              {reportErrorMsg && (
                <div style={{ background: '#FEF2F2', border: '1.5px solid #FECACA', padding: '12px 16px', borderRadius: '10px', color: '#DC2626', marginBottom: '16px', fontSize: '0.84rem' }}>
                  ⚠️ {reportErrorMsg}
                </div>
              )}

              <form onSubmit={handleSubmitReport}>
                <div className={styles.formRow2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Type of Concern *</label>
                    <select
                      value={reportCategory}
                      onChange={(e) => setReportCategory(e.target.value)}
                      className={styles.formSelect}
                    >
                      <option value="cyberbullying">Cyberbullying & Intimidation</option>
                      <option value="harassment">Online Harassment & Abuse</option>
                      <option value="threatening_messages">Threatening or Extortion Messages</option>
                      <option value="fake_accounts">Fake Profile / Impersonation</option>
                      <option value="online_scams">Online Scam / Fraudulent Request</option>
                      <option value="inappropriate_content">Inappropriate / Harmful Content</option>
                      <option value="suspicious_interactions">Suspicious Adult Interaction / Grooming</option>
                      <option value="other">Other Safety Concern</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Platform / Where it occurred</label>
                    <select
                      value={reportPlatform}
                      onChange={(e) => setReportPlatform(e.target.value)}
                      className={styles.formSelect}
                    >
                      <option value="ELARIS Platform">ELARIS Platform (Classroom, Study Room)</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Telegram">Telegram</option>
                      <option value="Discord">Discord / Gaming Voice Chat</option>
                      <option value="SMS / Direct Phone Call">SMS / Direct Phone Call</option>
                      <option value="Other Online Forum">Other Online Forum</option>
                    </select>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Approximate Date of Incident (Optional)</label>
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Description of the Incident *</label>
                  <textarea
                    rows={4}
                    placeholder="Describe what occurred, any usernames involved, what was said, or what makes you feel unsafe. You do NOT have to upload sensitive photographs."
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                    className={styles.formTextarea}
                  />
                </div>

                {/* Anonymous Toggle */}
                <div className={styles.anonymousBox}>
                  <input
                    type="checkbox"
                    id="anonToggle"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#7C18D4' }}
                  />
                  <label htmlFor="anonToggle" style={{ fontSize: '0.84rem', color: '#1E293B', cursor: 'pointer' }}>
                    <strong>Submit Anonymously:</strong> Your student name, ID, and email address will NOT be saved with this report. Counselors can investigate the concern without knowing who submitted it.
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submittingReport}
                  className={styles.btnPrimary}
                >
                  {submittingReport ? 'Submitting Confidentially...' : 'Submit Confidential Report 🔒'}
                </button>
              </form>

              {/* Submitted Reports History */}
              {myReports.length > 0 && (
                <div style={{ marginTop: '28px', borderTop: '1px solid #E2E8F0', paddingTop: '18px' }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 800, color: '#1E293B' }}>
                    My Submitted Safety Reports
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {myReports.map((r) => (
                      <div
                        key={r.id || r._id}
                        style={{
                          background: '#FAF8FF',
                          border: '1px solid #EDE9FE',
                          borderRadius: '10px',
                          padding: '12px 16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '0.82rem',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontFamily: 'monospace', color: '#7C18D4' }}>{r.id}</span>
                            <span>&bull;</span>
                            <span style={{ textTransform: 'capitalize' }}>{r.category?.replace(/_/g, ' ')}</span>
                            {r.isAnonymous && <span style={{ fontSize: '0.7rem', background: '#EDE9FE', color: '#6B21A8', padding: '1px 6px', borderRadius: '4px' }}>Anonymous</span>}
                          </div>
                          <div style={{ color: '#64748B', fontSize: '0.76rem', marginTop: '3px' }}>
                            {new Date(r.createdAt).toLocaleDateString()} &bull; Assigned to: {r.assignedTo || 'Counseling Desk'}
                          </div>
                        </div>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: '6px',
                            fontWeight: 800,
                            fontSize: '0.74rem',
                            background:
                              r.status === 'Resolved' || r.status === 'RESOLVED'
                                ? '#ECFDF5'
                                : r.status === 'Action Required'
                                ? '#FEF2F2'
                                : '#FAF5FF',
                            color:
                              r.status === 'Resolved' || r.status === 'RESOLVED'
                                ? '#059669'
                                : r.status === 'Action Required'
                                ? '#DC2626'
                                : '#7C18D4',
                            border: `1px solid ${
                              r.status === 'Resolved' || r.status === 'RESOLVED'
                                ? '#A7F3D0'
                                : r.status === 'Action Required'
                                ? '#FECACA'
                                : '#DDD6FE'
                            }`,
                          }}
                        >
                          {r.status?.toUpperCase() || 'SUBMITTED'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 3: TRUSTED CONTACTS
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'contacts' && (
            <div>
              <div className={styles.privacyNotice}>
                <span>🛡️</span>
                <div>
                  <strong>Zero-Surveillance Guarantee:</strong> Adding a trusted contact does NOT give anyone access to monitor your reading, messages, or activities. Trusted contacts are only notified when you deliberately tap an emergency alert or request support.
                </div>
              </div>

              {contactSuccessMsg && (
                <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', padding: '10px 14px', borderRadius: '8px', color: '#065F46', marginBottom: '14px', fontSize: '0.82rem' }}>
                  ✓ {contactSuccessMsg}
                </div>
              )}

              {/* Add Contact Form */}
              <div style={{ background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '14px', padding: '18px 20px', marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', fontWeight: 800, color: '#1E293B' }}>
                  Add a Trusted Adult
                </h4>
                <form onSubmit={handleAddContact}>
                  <div className={styles.formRow2}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Adult Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Meenakshi S. (Mother) / Mr. Kumar (Teacher)"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className={styles.formInput}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Relationship *</label>
                      <select
                        value={contactRel}
                        onChange={(e) => setContactRel(e.target.value)}
                        className={styles.formSelect}
                      >
                        <option value="Parent">Parent</option>
                        <option value="Guardian">Guardian</option>
                        <option value="Teacher">Teacher / Faculty Mentor</option>
                        <option value="Counselor">School / College Counselor</option>
                        <option value="Relative">Elder Sibling / Relative</option>
                        <option value="Other">Other Trusted Adult</option>
                      </select>
                    </div>
                  </div>

                  <div className={styles.formRow2}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Mobile Number *</label>
                      <input
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className={styles.formInput}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Email Address (Optional)</label>
                      <input
                        type="email"
                        placeholder="contact@email.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className={styles.formInput}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                    <input
                      type="checkbox"
                      id="emContact"
                      checked={isEmergencyContact}
                      onChange={(e) => setIsEmergencyContact(e.target.checked)}
                      style={{ accentColor: '#7C18D4' }}
                    />
                    <label htmlFor="emContact" style={{ fontSize: '0.8rem', color: '#475569', cursor: 'pointer' }}>
                      Mark as Emergency Contact Shortcut
                    </label>
                  </div>

                  <button type="submit" className={styles.btnPrimary}>
                    <span>+</span> Add Trusted Contact
                  </button>
                </form>
              </div>

              {/* Active Contacts List */}
              <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', fontWeight: 800, color: '#1E293B' }}>
                Your Configured Contacts ({contacts.length})
              </h4>
              {contacts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', background: '#F8FAFC', borderRadius: '12px', color: '#64748B', fontSize: '0.84rem' }}>
                  No trusted contacts added yet. Adding a parent or teacher ensures you have a direct lifeline if needed.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {contacts.map((c) => (
                    <div
                      key={c.id || c._id}
                      style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #EDE9FE',
                        borderRadius: '12px',
                        padding: '14px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 800, color: '#1E293B', fontSize: '0.92rem' }}>{c.name}</span>
                          <span style={{ background: '#FAF5FF', color: '#7C18D4', border: '1px solid #DDD6FE', padding: '1px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700 }}>
                            {c.relationship}
                          </span>
                          {c.isEmergencyContact && (
                            <span style={{ background: '#FFF7ED', color: '#C2410C', padding: '1px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700 }}>
                              🚨 Emergency Shortcut
                            </span>
                          )}
                        </div>
                        <div style={{ color: '#64748B', fontSize: '0.78rem', marginTop: '3px' }}>
                          📞 {c.phone} {c.email ? `• ✉️ ${c.email}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {c.isVerified ? (
                          <span style={{ color: '#059669', fontSize: '0.76rem', fontWeight: 800 }}>✓ Verified</span>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {verifyingContactId === (c.id || c._id) ? (
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <input
                                  type="text"
                                  placeholder="Code (e.g. 123456)"
                                  value={verifyCode}
                                  onChange={(e) => setVerifyCode(e.target.value)}
                                  style={{ width: '120px', padding: '4px 8px', fontSize: '0.78rem', borderRadius: '6px', border: '1px solid #7C18D4' }}
                                />
                                <button
                                  type="button"
                                  className={styles.btnPrimary}
                                  style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                                  onClick={() => handleVerifyContact(c.id || c._id)}
                                >
                                  OK
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className={styles.btnOutline}
                                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                                onClick={() => setVerifyingContactId(c.id || c._id)}
                              >
                                Verify Contact
                              </button>
                            )}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(c.id || c._id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', fontSize: '1.1rem' }}
                          title="Delete contact"
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 4: SCAM & FRAUD AWARENESS ("Check Before You Click")
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'scam' && (
            <div>
              <div className={styles.orangeAlert}>
                <span>⚠️</span>
                <div>
                  <strong>Common Student Scams in India:</strong> Fraudulent scholarship offers, fake internship guarantee calls, and OTP phishing represent the majority of student financial losses.
                </div>
              </div>

              {/* Interactive Tool: Check Before You Click */}
              <div style={{ background: '#FAF8FF', border: '1.5px solid #DDD6FE', borderRadius: '16px', padding: '20px 22px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '1.4rem' }}>🔍</span>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#5B16A8' }}>
                    Check Before You Click — Link & Message Scanner
                  </h4>
                </div>
                <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '0 0 14px' }}>
                  Received a suspicious scholarship message, WhatsApp link, or internship offer? Paste the URL or text below for real-time safety inspection.
                </p>

                <form onSubmit={handleScanLink}>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      type="text"
                      placeholder="Paste suspicious link (e.g. http://free-scholarship-gov.xyz) or message text..."
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      className={styles.formInput}
                      style={{ flex: 1 }}
                    />
                    <button type="submit" disabled={scanning} className={styles.btnPrimary}>
                      {scanning ? 'Analyzing...' : 'Scan Safety ⚡'}
                    </button>
                  </div>
                </form>

                {/* Scanner Verdict Display */}
                {scanResult && (
                  <div className={styles.scannerResultBox}>
                    <div className={styles.scoreMeter}>
                      <span
                        className={`${styles.verdictBadge} ${
                          scanResult.verdict === 'SAFE'
                            ? styles.verdictSafe
                            : scanResult.verdict === 'DANGEROUS'
                            ? styles.verdictDangerous
                            : styles.verdictSuspicious
                        }`}
                      >
                        {scanResult.verdict === 'SAFE' ? '✓ SAFE (VERIFIED PATTERN)' : scanResult.verdict === 'DANGEROUS' ? '🚨 DANGEROUS / HIGH RISK SCAM' : '⚠️ SUSPICIOUS PATTERN'}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        Safety Index: <strong>{scanResult.safetyScore} / 100</strong>
                      </span>
                    </div>

                    {scanResult.warnings?.length > 0 && (
                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#C2410C', marginBottom: '4px' }}>
                          Detected Risk Indicators:
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.78rem', color: '#9A3412' }}>
                          {scanResult.warnings.map((w: string, i: number) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#166534', marginBottom: '4px' }}>
                        Safeguarding Advice:
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.78rem', color: '#1E293B' }}>
                        {scanResult.safetyPointers?.map((p: string, i: number) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Education Cards */}
              <div className={styles.cardsGrid2}>
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🎓</span>
                    <h4 className={styles.cardTitle}>Fake Scholarship Applications</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    <strong>Rule:</strong> Legitimate state/central government scholarships (National Scholarship Portal, Pragati, Saksham) <em>never</em> require registration deposits or processing fees.
                  </p>
                </div>

                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>💼</span>
                    <h4 className={styles.cardTitle}>Fraudulent Internship Offers</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    <strong>Rule:</strong> Any recruiter asking you to deposit a "security fee" or install remote control apps like AnyDesk is an impersonator. Report them immediately.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 5: EMERGENCY HELP & IMMEDIATE SUPPORT
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'emergency' && (
            <div>
              <div className={styles.orangeAlert}>
                <span>🚨</span>
                <div>
                  <strong>Immediate Danger or Threat:</strong> If you or someone you know is in immediate physical danger, harassment, or distress, connect immediately with authorized government emergency helplines. Calls are toll-free and active 24/7.
                </div>
              </div>

              {/* Helpline 1: 112 */}
              <div className={styles.helplineCard}>
                <div>
                  <h4 className={styles.helplineTitle}>All-India Emergency Number</h4>
                  <p className={styles.helplineDesc}>
                    Emergency Response Support System (Police, Ambulance, Fire) across all states of India.
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={styles.helplineNumber}>112</div>
                  <a href="tel:112" className={styles.btnOrange} style={{ textDecoration: 'none', display: 'inline-block', marginTop: '6px' }}>
                    📞 Call 112
                  </a>
                </div>
              </div>

              {/* Helpline 2: 1098 */}
              <div className={styles.helplineCard}>
                <div>
                  <h4 className={styles.helplineTitle}>Childline India Helpline</h4>
                  <p className={styles.helplineDesc}>
                    National 24-hour emergency helpline for children and teens in need of care and protection.
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={styles.helplineNumber}>1098</div>
                  <a href="tel:1098" className={styles.btnOrange} style={{ textDecoration: 'none', display: 'inline-block', marginTop: '6px' }}>
                    📞 Call 1098
                  </a>
                </div>
              </div>

              {/* Helpline 3: 1930 */}
              <div className={styles.helplineCard}>
                <div>
                  <h4 className={styles.helplineTitle}>National Cyber Crime Financial Helpline</h4>
                  <p className={styles.helplineDesc}>
                    Citizen Financial Cyber Fraud Reporting System to freeze fraudulent financial transactions.
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={styles.helplineNumber}>1930</div>
                  <a href="tel:1930" className={styles.btnOrange} style={{ textDecoration: 'none', display: 'inline-block', marginTop: '6px' }}>
                    📞 Call 1930
                  </a>
                </div>
              </div>

              {/* Helpline 4: cybercrime.gov.in */}
              <div className={styles.helplineCard}>
                <div>
                  <h4 className={styles.helplineTitle}>National Cyber Crime Reporting Portal</h4>
                  <p className={styles.helplineDesc}>
                    Ministry of Home Affairs portal for reporting cyber crimes against women and children.
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#5B16A8' }}>cybercrime.gov.in</div>
                  <a
                    href="https://cybercrime.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnPrimary}
                    style={{ textDecoration: 'none', display: 'inline-block', marginTop: '6px' }}
                  >
                    🌐 Open Portal
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TAB 6: DIGITAL WELLBEING
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'wellbeing' && (
            <div>
              <div className={styles.privacyNotice}>
                <span>🌱</span>
                <div>
                  <strong>Balance & Mental Wellbeing:</strong> The internet is a tool for learning and connection, but excessive social media and unregulated screen time can cause fatigue and anxiety.
                </div>
              </div>

              <div className={styles.cardsGrid2}>
                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>⏳</span>
                    <h4 className={styles.cardTitle}>Healthy Screen Time Balance</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Follow the <strong>20-20-20 Rule:</strong> Every 20 minutes of study, look at an object 20 feet away for 20 seconds to reduce eye strain.
                  </p>
                </div>

                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🧘</span>
                    <h4 className={styles.cardTitle}>Social Media & Self-Worth</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Remember that social media feeds are curated highlights, not reality. Unfollow accounts that leave you feeling insecure or inadequate.
                  </p>
                </div>

                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>📵</span>
                    <h4 className={styles.cardTitle}>Bedtime Screen Detoxing</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Blue light from screens inhibits melatonin production. Put phones away 45 minutes before bedtime for restorative academic performance.
                  </p>
                </div>

                <div className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>🤝</span>
                    <h4 className={styles.cardTitle}>Real-World Connections</h4>
                  </div>
                  <p className={styles.cardBodyText}>
                    Schedule daily in-person conversations with classmates, family, and peers away from digital devices.
                  </p>
                </div>
              </div>

              {/* Interactive Self-Reflection */}
              <div style={{ marginTop: '20px', background: '#FAF8FF', border: '1px solid #EDE9FE', borderRadius: '14px', padding: '16px 20px' }}>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem', fontWeight: 800, color: '#1E293B' }}>
                  Interactive Digital Balance Reflection
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                  {[
                    { id: 'q1', text: 'I take regular 5-minute study breaks away from screens every hour.' },
                    { id: 'q2', text: 'I avoid checking social media notifications while doing assignments.' },
                    { id: 'q3', text: 'I feel comfortable logging off when I feel tired or overwhelmed.' },
                  ].map((q) => (
                    <label key={q.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(wellbeingAnswers[q.id])}
                        onChange={(e) => setWellbeingAnswers((prev) => ({ ...prev, [q.id]: e.target.checked }))}
                        style={{ accentColor: '#7C18D4' }}
                      />
                      <span>{q.text}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.aiPillBtn}
            onClick={() => {
              onClose();
              if (onOpenAiAssistant) onOpenAiAssistant();
            }}
          >
            <span>🤖</span> Ask ELARIS AI Safety Assistant
          </button>

          <button type="button" className={styles.btnOutline} onClick={onClose}>
            Close Desk
          </button>
        </div>
      </div>
    </div>
  );
};

export default TeenSafetyModal;
