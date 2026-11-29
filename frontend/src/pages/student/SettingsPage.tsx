import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import styles from './SettingsPage.module.css';

export const SettingsPage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { lang, setLanguage, languages, speakText } = useI18n();

  // Settings Tabs
  const [activeTab, setActiveTab] = useState<'profile' | 'academic' | 'livelingo' | 'accessibility'>('profile');

  // Form State
  const [name, setName] = useState(user?.name || 'Janu Shree L.S');
  const [email, setEmail] = useState(user?.email || 'janushree.cs@elaris.edu');
  const [phone, setPhone] = useState(user?.phone || '+91 98765 43210');
  const [department, setDepartment] = useState(user?.department || 'B.E. Computer Science and Engineering');
  const [academicYear, setAcademicYear] = useState(user?.academicYear || '1st Year');
  const [rollNumber, setRollNumber] = useState('23CSE104');
  const [institution, setInstitution] = useState('Anna University College of Engineering');

  // LiveLingo Settings
  const [motherTongue, setMotherTongue] = useState(lang || 'ta');
  const [liveLingoEnabled, setLiveLingoEnabled] = useState(true);
  const [teacherLanguage, setTeacherLanguage] = useState('en');
  const [receiveAudio, setReceiveAudio] = useState(true);
  const [receiveSubtitles, setReceiveSubtitles] = useState(true);

  // LiveLingo Studio Voice Test
  const [isListening, setIsListening] = useState(false);
  const [sampleVoiceText, setSampleVoiceText] = useState('Stacks follow the Last-In First-Out principle in memory.');
  const [translatedSubtitles, setTranslatedSubtitles] = useState('அடுக்குகள் நினைவகத்தில் கடைசியாக நுழைந்தது முதலில் வெளியேறும் கொள்கையைப் பின்பற்றுகின்றன.');
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleSave = () => {
    updateUser({
      name,
      email,
      phone,
      department,
      academicYear,
      motherTongue,
      teachingLanguage: teacherLanguage,
    });
    setLanguage(motherTongue);
    showToast('Settings & LiveLingo Preferences saved successfully!');
  };

  const handleTestSpeech = () => {
    speakText(translatedSubtitles);
    showToast('Playing synthesized audio in regional accent...');
  };

  const toggleMicListening = () => {
    setIsListening(!isListening);
    if (!isListening) {
      showToast('Voice Recognition active. Speak into microphone...');
      setTimeout(() => {
        setIsListening(false);
        setSampleVoiceText('Queue elements are processed in First-In First-Out sequence.');
        setTranslatedSubtitles('வரிசை கூறுகள் முதலில் நுழைந்தது முதலில் வெளியேறும் வரிசையில் செயலாக்கப்படுகின்றன.');
        showToast('Real-time translation stream received!');
      }, 3000);
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* HEADER BANNER */}
      <div className={styles.banner}>
        <div className={styles.bannerLeft}>
          <div className={styles.avatarMini}>S</div>
          <div>
            <h2 className={styles.bannerTitle}>Welcome, {name} 👋</h2>
            <span className={styles.bannerSubtitle}>Student &bull; {department} ({academicYear})</span>
          </div>
        </div>
        <div className={styles.headerRightBadge}>
          <span>ELARIS LiveLingo Engine: <strong>Active</strong></span>
        </div>
      </div>

      <div className={styles.contentSplit}>
        {/* LEFT NAV PANEL */}
        <div className={styles.leftNavPanel}>
          <button
            type="button"
            className={`${styles.navCardBtn} ${activeTab === 'profile' ? styles.navCardBtnActive : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            👤 <span>My Profile Details</span>
          </button>
          <button
            type="button"
            className={`${styles.navCardBtn} ${activeTab === 'livelingo' ? styles.navCardBtnActive : ''}`}
            onClick={() => setActiveTab('livelingo')}
          >
            🌐 <span>ELARIS LiveLingo</span>
          </button>
          <button
            type="button"
            className={`${styles.navCardBtn} ${activeTab === 'academic' ? styles.navCardBtnActive : ''}`}
            onClick={() => setActiveTab('academic')}
          >
            🎓 <span>Academic Details</span>
          </button>
          <button
            type="button"
            className={`${styles.navCardBtn} ${activeTab === 'accessibility' ? styles.navCardBtnActive : ''}`}
            onClick={() => setActiveTab('accessibility')}
          >
            ♿ <span>Accessibility & Audio</span>
          </button>
        </div>

        {/* RIGHT MAIN SETTINGS CARD */}
        <div className={styles.mainSettingsCard}>
          {activeTab === 'profile' && (
            <div className={styles.tabSection}>
              <h3 className={styles.sectionTitle}>Edit Profile – Student Details</h3>
              <div className={styles.profilePhotoRow}>
                <div className={styles.portraitWrap}>
                  <img src="/assets/student -icons.png.jpeg" alt="Janu Shree" className={styles.portraitImg} />
                  <span className={styles.camBadge}>📷</span>
                </div>
                <div>
                  <h4 style={{ color: '#1E0A3C', marginBottom: '4px' }}>{name}</h4>
                  <p style={{ fontSize: '0.8rem', color: '#64748B' }}>Roll: {rollNumber} &bull; CSE Department</p>
                  <button type="button" className={styles.uploadPhotoBtn}>↑ Change Photo</button>
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Full Name</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Institutional Email</label>
                  <input
                    type="email"
                    className={styles.input}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Phone Number</label>
                  <input
                    type="tel"
                    className={styles.input}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Institution Name</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'livelingo' && (
            <div className={styles.tabSection}>
              <div className={styles.livelingoHeader}>
                <div>
                  <h3 className={styles.sectionTitle}>ELARIS LiveLingo – Multilingual Class Translation</h3>
                  <p className={styles.subtext}>
                    Real-time speech-to-text translation across 23 Indian Scheduled Languages.
                  </p>
                </div>
                <div className={styles.toggleWrap}>
                  <label className={styles.switch}>
                    <input
                      type="checkbox"
                      checked={liveLingoEnabled}
                      onChange={(e) => setLiveLingoEnabled(e.target.checked)}
                    />
                    <span className={styles.slider} />
                  </label>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#5B16A8' }}>
                    {liveLingoEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Your Mother Tongue (Learning Language)</label>
                  <select
                    className={styles.select}
                    value={motherTongue}
                    onChange={(e) => setMotherTongue(e.target.value)}
                  >
                    {languages.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nativeName} ({l.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Teacher's Instruction Language</label>
                  <select
                    className={styles.select}
                    value={teacherLanguage}
                    onChange={(e) => setTeacherLanguage(e.target.value)}
                  >
                    <option value="en">English (Default)</option>
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                    <option value="te">Telugu</option>
                  </select>
                </div>
              </div>

              <div className={styles.formatPreferences}>
                <span className={styles.label}>Deliver Real-Time Class As:</span>
                <div className={styles.checkboxGroup}>
                  <label className={styles.checkboxItem}>
                    <input
                      type="checkbox"
                      checked={receiveAudio}
                      onChange={(e) => setReceiveAudio(e.target.checked)}
                    />
                    <span>🔊 Translated Audio (Listen with regional accents)</span>
                  </label>
                  <label className={styles.checkboxItem}>
                    <input
                      type="checkbox"
                      checked={receiveSubtitles}
                      onChange={(e) => setReceiveSubtitles(e.target.checked)}
                    />
                    <span>💬 Live Streaming Subtitles (Read on screen)</span>
                  </label>
                </div>
              </div>

              {/* INTERACTIVE TRANSLATION STUDIO */}
              <div className={styles.studioCard}>
                <div className={styles.studioHeader}>
                  <span style={{ fontWeight: 800, color: '#5B16A8' }}>🎙️ Interactive Translation Studio</span>
                  <button
                    type="button"
                    className={`${styles.micBtn} ${isListening ? styles.micBtnActive : ''}`}
                    onClick={toggleMicListening}
                  >
                    {isListening ? '⏹ Listening...' : '🎤 Test Voice Input'}
                  </button>
                </div>

                <div className={styles.studioBox}>
                  <div className={styles.studioColumn}>
                    <span className={styles.studioTag}>Teacher Voice (English)</span>
                    <p className={styles.studioText}>"{sampleVoiceText}"</p>
                  </div>
                  <div className={styles.studioColumn}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={styles.studioTag}>Student Subtitles ({languages.find(l=>l.code===motherTongue)?.name})</span>
                      <button type="button" className={styles.playAudioBtn} onClick={handleTestSpeech}>
                        🔊 Play Audio
                      </button>
                    </div>
                    <p className={styles.studioTranslated}>"{translatedSubtitles}"</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'academic' && (
            <div className={styles.tabSection}>
              <h3 className={styles.sectionTitle}>Academic & Enrollment Details</h3>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Department / Degree</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Academic Year</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Student Roll Number</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'accessibility' && (
            <div className={styles.tabSection}>
              <h3 className={styles.sectionTitle}>Accessibility Preferences</h3>
              <p className={styles.subtext}>
                ELARIS inclusive learning controls: font size, screen contrast, and audio assistance.
              </p>
              <div className={styles.formGrid} style={{ marginTop: '16px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Text Sizing</label>
                  <select className={styles.select}>
                    <option>Standard (100%)</option>
                    <option>Large (115%)</option>
                    <option>Extra Large (130%)</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>High Contrast Mode</label>
                  <select className={styles.select}>
                    <option>Default (Purple Light)</option>
                    <option>High Contrast White on Black</option>
                    <option>Yellow on Black (Low Vision)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* SAVE BUTTON */}
          <div className={styles.bottomBar}>
            <button type="button" className={styles.cancelBtn} onClick={() => showToast('Restored previous settings.')}>
              Cancel
            </button>
            <button type="button" className={styles.saveBtn} onClick={handleSave}>
              ✔ Save Changes
            </button>
          </div>
        </div>
      </div>

      {toastMsg && <div className={styles.toast}>{toastMsg}</div>}
    </div>
  );
};
