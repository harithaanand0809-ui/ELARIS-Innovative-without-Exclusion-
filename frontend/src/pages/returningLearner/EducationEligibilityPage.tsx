import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  educationEligibilityService,
  VerifiedProgrammeItem,
  LearnerAcademicProfile,
  AssessmentRecord
} from '../../services/educationEligibilityService';
import styles from './EducationEligibilityPage.module.css';

const EDUCATION_LEVELS = [
  { id: 'SCHOOL_EDUCATION', label: 'School Education (Class 10 / Secondary)' },
  { id: 'HIGHER_SECONDARY', label: 'Higher Secondary Education (+2 / Class 12)' },
  { id: 'DIPLOMA', label: 'Diploma / Polytechnic Education' },
  { id: 'UNDERGRADUATE', label: 'Undergraduate Degree (UG / Bachelor\'s)' },
  { id: 'POSTGRADUATE', label: 'Postgraduate Degree (PG / Master\'s)' },
  { id: 'OPEN_DISTANCE', label: 'Open and Distance Learning (ODL / Flexible Mode)' }
];

const AVAILABLE_SUBJECTS = [
  'English',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Computer Science',
  'Biology',
  'Commerce',
  'Accountancy',
  'Economics',
  'Business Mathematics',
  'Social Science'
];

export const EducationEligibilityPage: React.FC = () => {
  const navigate = useNavigate();

  // Programmes & Learner Academic Profile
  const [programmes, setProgrammes] = useState<VerifiedProgrammeItem[]>([]);
  const [profile, setProfile] = useState<LearnerAcademicProfile | null>(null);

  // 4 Cascading Selection Fields - ALL INITIALLY UNSELECTED
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const [selectedInstitution, setSelectedInstitution] = useState<string>('');
  const [selectedProgrammeId, setSelectedProgrammeId] = useState<string>('');
  const [selectedStream, setSelectedStream] = useState<string>('');

  // Assessment Output & History
  const [assessmentResult, setAssessmentResult] = useState<AssessmentRecord | null>(null);
  const [historyList, setHistoryList] = useState<AssessmentRecord[]>([]);

  // Modals
  const [showEditProfileModal, setShowEditProfileModal] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [reportModalData, setReportModalData] = useState<AssessmentRecord | null>(null);

  // Edit Profile Form State
  const [editHighestCompleted, setEditHighestCompleted] = useState<string>('');
  const [editLastClassOrCourse, setEditLastClassOrCourse] = useState<string>('');
  const [editCompletionYear, setEditCompletionYear] = useState<number>(2023);
  const [editStream, setEditStream] = useState<string>('');
  const [editMarksPercentage, setEditMarksPercentage] = useState<number>(74);
  const [editBoardOrUniversity, setEditBoardOrUniversity] = useState<string>('');
  const [editStudiedSubjects, setEditStudiedSubjects] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState<boolean>(false);

  // Loading States & Toasts
  const [loading, setLoading] = useState<boolean>(true);
  const [assessing, setAssessing] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Load initial data
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [progData, profData, histData] = await Promise.all([
        educationEligibilityService.getProgrammes(),
        educationEligibilityService.getLearnerProfile(),
        educationEligibilityService.getAssessmentHistory()
      ]);

      setProgrammes(progData.programmes || []);
      setProfile(profData);
      setHistoryList(histData || []);

      if (profData) {
        setEditHighestCompleted(profData.highestCompleted || '11th Standard Completed (Class 11 Science)');
        setEditLastClassOrCourse(profData.lastClassOrCourse || 'Class 11 Science Stream');
        setEditCompletionYear(profData.completionYear || 2023);
        setEditStream(profData.stream || 'Science (Mathematics, Physics, Chemistry)');
        setEditMarksPercentage(profData.marksPercentage !== undefined ? profData.marksPercentage : 74);
        setEditBoardOrUniversity(profData.boardOrUniversity || 'Tamil Nadu State Board of School Examinations');
        setEditStudiedSubjects(profData.studiedSubjects || ['English', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science']);
      }
    } catch (err) {
      console.error('Failed to load education eligibility data:', err);
      showToast('Failed to load verified education programmes.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Cascading Dropdown 1: Institutions filtered by selected Education Level
  const availableInstitutions = useMemo(() => {
    if (!selectedLevel) return [];
    const instSet = new Set<string>();
    programmes.forEach((p) => {
      if (p.category === selectedLevel) {
        instSet.add(p.institution);
      }
    });
    return Array.from(instSet);
  }, [programmes, selectedLevel]);

  // Cascading Dropdown 2: Programmes filtered by selected Level and Institution
  const availableProgrammes = useMemo(() => {
    if (!selectedLevel || !selectedInstitution) return [];
    return programmes.filter(
      (p) => p.category === selectedLevel && p.institution === selectedInstitution
    );
  }, [programmes, selectedLevel, selectedInstitution]);

  // Selected Programme Object
  const selectedProgramme = useMemo(() => {
    if (!selectedProgrammeId) return null;
    return programmes.find((p) => p.programmeId === selectedProgrammeId) || null;
  }, [programmes, selectedProgrammeId]);

  // Cascading Dropdown 3: Available Streams for selected Programme
  const availableStreams = useMemo(() => {
    if (!selectedProgramme) return [];
    if (selectedProgramme.allowedStreams && selectedProgramme.allowedStreams.length > 0) {
      return selectedProgramme.allowedStreams;
    }
    return [selectedProgramme.stream || 'General Stream'];
  }, [selectedProgramme]);

  // Handlers for selection changes
  const handleLevelChange = (lvl: string) => {
    setSelectedLevel(lvl);
    setSelectedInstitution('');
    setSelectedProgrammeId('');
    setSelectedStream('');
    setAssessmentResult(null);
  };

  const handleInstitutionChange = (inst: string) => {
    setSelectedInstitution(inst);
    setSelectedProgrammeId('');
    setSelectedStream('');
    setAssessmentResult(null);
  };

  const handleProgrammeChange = (progId: string) => {
    setSelectedProgrammeId(progId);
    setAssessmentResult(null);
    const prog = programmes.find((p) => p.programmeId === progId);
    if (prog) {
      if (prog.allowedStreams && prog.allowedStreams.length === 1) {
        setSelectedStream(prog.allowedStreams[0]);
      } else if (prog.stream) {
        setSelectedStream(prog.stream);
      } else {
        setSelectedStream('');
      }
    } else {
      setSelectedStream('');
    }
  };

  // Reset all selections to unselected placeholder state ("Check Again")
  const handleResetSelections = () => {
    setSelectedLevel('');
    setSelectedInstitution('');
    setSelectedProgrammeId('');
    setSelectedStream('');
    setAssessmentResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Check Eligibility Action
  const handleCheckEligibility = async () => {
    if (!selectedProgramme) {
      showToast('Please select an education programme.', 'error');
      return;
    }

    setAssessing(true);
    try {
      const payload = {
        programmeId: selectedProgramme.programmeId,
        highestCompleted: profile?.highestCompleted || '11th Standard Completed (Class 11 Science)',
        lastClassOrCourse: profile?.lastClassOrCourse || 'Class 11 Science Stream',
        completionYear: profile?.completionYear || 2023,
        stream: selectedStream || profile?.stream || 'Science',
        marksPercentage: profile?.marksPercentage !== undefined ? profile.marksPercentage : 74,
        studiedSubjects: profile?.studiedSubjects || ['English', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
        boardOrUniversity: profile?.boardOrUniversity || 'Tamil Nadu State Board'
      };

      const result = await educationEligibilityService.assessEligibility(payload);
      setAssessmentResult(result);
      showToast('Eligibility assessment evaluated successfully!', 'success');

      // Refresh history in background
      educationEligibilityService.getAssessmentHistory().then(setHistoryList).catch(() => {});

      // Scroll smoothly to results
      setTimeout(() => {
        const el = document.getElementById('eligibility-results-card');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (err: any) {
      console.error('Eligibility assessment failed:', err);
      showToast(err.response?.data?.error || 'Failed to evaluate eligibility.', 'error');
    } finally {
      setAssessing(false);
    }
  };

  // Open Edit Profile Modal
  const handleOpenEditProfile = () => {
    if (profile) {
      setEditHighestCompleted(profile.highestCompleted || '');
      setEditLastClassOrCourse(profile.lastClassOrCourse || '');
      setEditCompletionYear(profile.completionYear || 2023);
      setEditStream(profile.stream || '');
      setEditMarksPercentage(profile.marksPercentage !== undefined ? profile.marksPercentage : 74);
      setEditBoardOrUniversity(profile.boardOrUniversity || '');
      setEditStudiedSubjects(profile.studiedSubjects || []);
    }
    setShowEditProfileModal(true);
  };

  // Toggle studied subject in edit modal
  const handleToggleEditSubject = (sub: string) => {
    setEditStudiedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
  };

  // Save Academic Profile to MongoDB
  const handleSaveAcademicProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updatedData: Partial<LearnerAcademicProfile> = {
        highestCompleted: editHighestCompleted,
        lastClassOrCourse: editLastClassOrCourse,
        completionYear: Number(editCompletionYear),
        stream: editStream,
        marksPercentage: Number(editMarksPercentage),
        boardOrUniversity: editBoardOrUniversity,
        studiedSubjects: editStudiedSubjects
      };

      await educationEligibilityService.updateLearnerProfile(updatedData);

      // Refresh profile from server
      const refreshedProfile = await educationEligibilityService.getLearnerProfile();
      setProfile(refreshedProfile);

      setShowEditProfileModal(false);
      showToast('Academic qualifications updated in learner profile!', 'success');

      // If an assessment was already displayed, re-run with updated credentials
      if (selectedProgramme) {
        showToast('Academic details updated. Re-running eligibility check...', 'success');
        handleCheckEligibility();
      }
    } catch (err: any) {
      console.error('Failed to update academic profile:', err);
      showToast(err.response?.data?.error || 'Failed to save academic details.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Delete previous assessment record
  const handleDeleteHistory = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this previous assessment record?')) return;
    try {
      await educationEligibilityService.deleteAssessment(id);
      setHistoryList((prev) => prev.filter((item) => item.assessmentId !== id && item._id !== id));
      if (assessmentResult?.assessmentId === id) {
        setAssessmentResult(null);
      }
      showToast('Assessment record deleted.', 'success');
    } catch (err) {
      console.error('Delete error:', err);
      showToast('Failed to delete report.', 'error');
    }
  };

  const isCheckDisabled = !selectedLevel || !selectedInstitution || !selectedProgrammeId || assessing;

  return (
    <div className={styles.container}>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === 'success' ? styles.toastSuccess : styles.toastError
          }`}
          role="alert"
        >
          <span>{toast.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. TOP HEADER BANNER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.bannerLeft}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => navigate('/returning-learner/dashboard')}
              aria-label="Back to Dashboard"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>

            <div className={styles.titleArea}>
              <div className={styles.breadcrumb}>
                <span>Returning Learner</span>
                <span>/</span>
                <span>My Education Eligibility</span>
              </div>
              <h1 className={styles.bannerHeading}>
                <span>🛡️</span> Check Your Education Eligibility
              </h1>
            </div>
          </div>

          <div className={styles.bannerRightActions}>
            <button
              type="button"
              className={styles.bannerHistoryBtn}
              onClick={() => setShowHistoryModal(true)}
            >
              <span>📜</span>
              <span>View Previous Assessments ({historyList.length})</span>
            </button>
          </div>
        </div>

        <p className={styles.bannerSubtitle}>
          Understand your academic qualifications and discover whether you meet the requirements for your chosen programme.
        </p>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. PROGRAMME SELECTION – LEARNER CHOOSES EVERYTHING */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>🎯</span>
            <div>
              <h2 className={styles.sectionTitle}>Select Your Target Programme</h2>
              <p className={styles.sectionSubtitle}>
                Choose your education level, institution, and programme. All fields remain unselected initially so you can explore your preferred academic pathway.
              </p>
            </div>
          </div>

          {(selectedLevel || selectedInstitution || selectedProgrammeId) && (
            <button
              type="button"
              className={styles.resetBtn}
              onClick={handleResetSelections}
              title="Reset all selections to unselected state"
            >
              <span>🔄</span> Reset Selections
            </button>
          )}
        </div>

        {/* 4 Cascading Dropdowns */}
        <div className={styles.selectionGrid}>
          {/* Dropdown 1: Education Level */}
          <div className={styles.dropdownGroup}>
            <label className={styles.dropdownLabel} htmlFor="select-level">
              <span className={styles.dropdownStepNum}>1</span>
              <span>Education Level <span className={styles.requiredStar}>*</span></span>
            </label>
            <select
              id="select-level"
              className={`${styles.selectInput} ${!selectedLevel ? styles.selectPlaceholder : ''}`}
              value={selectedLevel}
              onChange={(e) => handleLevelChange(e.target.value)}
            >
              <option value="">Select Education Level</option>
              {EDUCATION_LEVELS.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.label}
                </option>
              ))}
            </select>
            <span className={styles.dropdownHint}>Select the tier of education you wish to pursue</span>
          </div>

          {/* Dropdown 2: Institution */}
          <div className={styles.dropdownGroup}>
            <label className={styles.dropdownLabel} htmlFor="select-institution">
              <span className={styles.dropdownStepNum}>2</span>
              <span>Institution <span className={styles.requiredStar}>*</span></span>
            </label>
            <select
              id="select-institution"
              className={`${styles.selectInput} ${!selectedInstitution ? styles.selectPlaceholder : ''}`}
              value={selectedInstitution}
              onChange={(e) => handleInstitutionChange(e.target.value)}
              disabled={!selectedLevel}
            >
              <option value="">Select Institution</option>
              {availableInstitutions.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
            <span className={styles.dropdownHint}>
              {selectedLevel ? 'Institutions offering this education level' : 'First select an Education Level'}
            </span>
          </div>

          {/* Dropdown 3: Programme / Course */}
          <div className={styles.dropdownGroup}>
            <label className={styles.dropdownLabel} htmlFor="select-programme">
              <span className={styles.dropdownStepNum}>3</span>
              <span>Programme / Course <span className={styles.requiredStar}>*</span></span>
            </label>
            <select
              id="select-programme"
              className={`${styles.selectInput} ${!selectedProgrammeId ? styles.selectPlaceholder : ''}`}
              value={selectedProgrammeId}
              onChange={(e) => handleProgrammeChange(e.target.value)}
              disabled={!selectedInstitution}
            >
              <option value="">Select Programme</option>
              {availableProgrammes.map((p) => (
                <option key={p.programmeId} value={p.programmeId}>
                  {p.name}
                </option>
              ))}
            </select>
            <span className={styles.dropdownHint}>
              {selectedInstitution ? 'Programmes registered under this institution' : 'First select an Institution'}
            </span>
          </div>

          {/* Dropdown 4: Subject / Stream */}
          <div className={styles.dropdownGroup}>
            <label className={styles.dropdownLabel} htmlFor="select-stream">
              <span className={styles.dropdownStepNum}>4</span>
              <span>Subject / Stream</span>
            </label>
            <select
              id="select-stream"
              className={`${styles.selectInput} ${!selectedStream ? styles.selectPlaceholder : ''}`}
              value={selectedStream}
              onChange={(e) => setSelectedStream(e.target.value)}
              disabled={!selectedProgrammeId}
            >
              <option value="">Select Subject / Stream</option>
              {availableStreams.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <span className={styles.dropdownHint}>
              {selectedProgrammeId ? 'Specialization or track for this course' : 'First select a Programme'}
            </span>
          </div>
        </div>

        {/* Selected Programme Summary Card */}
        {selectedProgramme && (
          <div className={styles.selectedProgSummaryCard}>
            <div className={styles.selectedProgHeader}>
              <div className={styles.selectedProgHeaderLeft}>
                <span className={styles.selectedProgBadge}>Verified Regulatory Standards</span>
                <h3 className={styles.selectedProgTitle}>{selectedProgramme.name}</h3>
                <p className={styles.selectedProgInst}>
                  🏛️ {selectedProgramme.institution} • ⏱️ Duration: {selectedProgramme.duration} • 📅 Academic Year: {selectedProgramme.academicYear}
                </p>
              </div>
            </div>

            <div className={styles.criteriaHighlightsGrid}>
              <div className={styles.highlightItem}>
                <span className={styles.highlightLabel}>Minimum Qualification</span>
                <span className={styles.highlightVal}>{selectedProgramme.minimumQualification}</span>
              </div>
              <div className={styles.highlightItem}>
                <span className={styles.highlightLabel}>Minimum Marks Required</span>
                <span className={styles.highlightVal}>{selectedProgramme.minimumMarks}% aggregate in qualifying exam</span>
              </div>
              <div className={styles.highlightItem}>
                <span className={styles.highlightLabel}>Mandatory Core Subjects</span>
                <span className={styles.highlightVal}>
                  {selectedProgramme.mandatorySubjects && selectedProgramme.mandatorySubjects.length > 0
                    ? selectedProgramme.mandatorySubjects.join(', ')
                    : 'Any stream / general'}
                </span>
              </div>
              <div className={styles.highlightItem}>
                <span className={styles.highlightLabel}>Official Verification Source</span>
                <div className={styles.sourceWithLink}>
                  <span className={styles.highlightVal}>{selectedProgramme.officialSource}</span>
                  {selectedProgramme.sourceUrl && (
                    <a
                      href={selectedProgramme.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.officialSourceLink}
                      title="Visit official authority portal"
                    >
                      <span>Official Portal</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Button: Check My Eligibility */}
        <div className={styles.checkActionRow}>
          <div className={styles.checkActionNote}>
            {isCheckDisabled ? (
              <span className={styles.disabledPrompt}>
                ℹ️ Select an Education Level, Institution, and Programme to activate the eligibility assessment.
              </span>
            ) : (
              <span className={styles.readyPrompt}>
                ✓ Target programme selected. Click below to evaluate your academic qualifications.
              </span>
            )}
          </div>

          <button
            type="button"
            className={styles.btnCheckEligibility}
            disabled={isCheckDisabled}
            onClick={handleCheckEligibility}
          >
            {assessing ? (
              <>
                <span className={styles.spinnerIcon}>⏳</span>
                <span>Evaluating Criteria...</span>
              </>
            ) : (
              <>
                <span>🔍</span>
                <span>Check My Eligibility</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. MY ACADEMIC PROFILE */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <span className={styles.sectionIcon}>👤</span>
            <div>
              <h2 className={styles.sectionTitle}>My Academic Profile</h2>
              <p className={styles.sectionSubtitle}>
                Your academic credentials retrieved from your verified learner profile in the ELARIS database.
              </p>
            </div>
          </div>

          <button
            type="button"
            className={styles.btnEditProfile}
            onClick={handleOpenEditProfile}
          >
            <span>✏️</span> Edit Academic Details
          </button>
        </div>

        {/* Mandatory Requirement Notice */}
        <div className={styles.profileNoticeBanner}>
          <div className={styles.profileNoticeIcon}>ℹ️</div>
          <p className={styles.profileNoticeText}>
            Your academic details are retrieved from your learner profile. Update missing or incorrect information before checking your eligibility.
          </p>
        </div>

        {/* Profile Details Card Grid */}
        <div className={styles.profileDetailsGrid}>
          <div className={styles.profileFieldCard}>
            <span className={styles.fieldLabel}>Highest Completed Qualification</span>
            <span className={styles.fieldValue}>{profile?.highestCompleted || 'Not Specified'}</span>
          </div>

          <div className={styles.profileFieldCard}>
            <span className={styles.fieldLabel}>Last Completed Class / Course</span>
            <span className={styles.fieldValue}>{profile?.lastClassOrCourse || 'Not Specified'}</span>
          </div>

          <div className={styles.profileFieldCard}>
            <span className={styles.fieldLabel}>Year of Completion / Discontinuation</span>
            <span className={styles.fieldValue}>{profile?.completionYear || 'Not Specified'}</span>
          </div>

          <div className={styles.profileFieldCard}>
            <span className={styles.fieldLabel}>Subject / Academic Stream</span>
            <span className={styles.fieldValue}>{profile?.stream || 'General Stream'}</span>
          </div>

          <div className={styles.profileFieldCard}>
            <span className={styles.fieldLabel}>Marks / Aggregate Percentage</span>
            <span className={styles.fieldValueHighlight}>
              {profile?.marksPercentage !== undefined ? `${profile.marksPercentage}%` : 'Not Specified'}
            </span>
          </div>

          <div className={styles.profileFieldCard}>
            <span className={styles.fieldLabel}>Board / Examining Body</span>
            <span className={styles.fieldValue}>{profile?.boardOrUniversity || 'State Board of Examinations'}</span>
          </div>
        </div>

        {/* Studied Subjects Tags */}
        <div className={styles.studiedSubjectsSection}>
          <span className={styles.fieldLabel}>Verified Studied Subjects:</span>
          <div className={styles.subjectTagsWrap}>
            {profile?.studiedSubjects && profile.studiedSubjects.length > 0 ? (
              profile.studiedSubjects.map((sub) => (
                <span key={sub} className={styles.subjectTagPill}>
                  ✓ {sub}
                </span>
              ))
            ) : (
              <span className={styles.noSubjectsNote}>No specific subjects recorded yet.</span>
            )}
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 4. ELIGIBILITY ASSESSMENT RESULTS */}
      {/* ───────────────────────────────────────────────────────────── */}
      {assessmentResult && (
        <div id="eligibility-results-card" className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleGroup}>
              <span className={styles.sectionIcon}>📊</span>
              <div>
                <h2 className={styles.sectionTitle}>Eligibility Assessment Results</h2>
                <p className={styles.sectionSubtitle}>
                  Comprehensive evaluation comparing your verified credentials against official regulatory requirements.
                </p>
              </div>
            </div>

            <div className={styles.resultsHeaderActions}>
              <button
                type="button"
                className={styles.btnSecondaryAction}
                onClick={handleResetSelections}
              >
                <span>🔄</span> Check Again
              </button>

              <button
                type="button"
                className={styles.btnDownloadReport}
                onClick={() => setReportModalData(assessmentResult)}
              >
                <span>📥</span> Download Report
              </button>
            </div>
          </div>

          {/* Outcome Verdict Banner */}
          <div
            className={`${styles.verdictBanner} ${
              assessmentResult.overallStatus === 'ELIGIBLE'
                ? styles.verdictEligible
                : assessmentResult.overallStatus === 'CONDITIONALLY_ELIGIBLE'
                ? styles.verdictConditional
                : assessmentResult.overallStatus === 'UNABLE_TO_ASSESS'
                ? styles.verdictUnable
                : styles.verdictNotEligible
            }`}
          >
            <div className={styles.verdictTopRow}>
              <div className={styles.verdictLeft}>
                <div className={styles.verdictIconCircle}>
                  {assessmentResult.overallStatus === 'ELIGIBLE' && '✓'}
                  {assessmentResult.overallStatus === 'CONDITIONALLY_ELIGIBLE' && '⚠️'}
                  {assessmentResult.overallStatus === 'NOT_ELIGIBLE' && '✕'}
                  {assessmentResult.overallStatus === 'UNABLE_TO_ASSESS' && 'ℹ️'}
                </div>
                <div>
                  <div className={styles.verdictPill}>
                    {assessmentResult.overallStatus === 'ELIGIBLE' && 'Eligible'}
                    {assessmentResult.overallStatus === 'CONDITIONALLY_ELIGIBLE' && 'Conditionally Eligible'}
                    {assessmentResult.overallStatus === 'NOT_ELIGIBLE' && 'Not Currently Eligible'}
                    {assessmentResult.overallStatus === 'UNABLE_TO_ASSESS' && 'Unable to Assess'}
                  </div>
                  <h3 className={styles.verdictMainTitle}>{assessmentResult.statusTitle}</h3>
                  <p className={styles.verdictTarget}>
                    Target: <strong>{assessmentResult.programmeName}</strong> • {assessmentResult.institution} ({assessmentResult.academicYear})
                  </p>
                </div>
              </div>

              <div className={styles.verdictScoreBadge}>
                <span className={styles.scoreNumber}>
                  {assessmentResult.requirementsSatisfiedCount} / {assessmentResult.requirementsTotalCount}
                </span>
                <span className={styles.scoreLabel}>Requirements Satisfied</span>
              </div>
            </div>
          </div>

          {/* Requirement Comparison Table */}
          <div className={styles.tableWrapper}>
            <table className={styles.comparisonTable}>
              <thead>
                <tr>
                  <th style={{ width: '22%' }}>Requirement</th>
                  <th style={{ width: '28%' }}>Programme Requirement</th>
                  <th style={{ width: '28%' }}>Learner's Qualification</th>
                  <th style={{ width: '22%' }}>Status &amp; Evaluation</th>
                </tr>
              </thead>
              <tbody>
                {assessmentResult.comparisonRows.map((row, idx) => (
                  <tr key={idx} className={styles.tableRow}>
                    <td className={styles.tdReqName}>
                      <strong>{row.requirementName}</strong>
                    </td>
                    <td className={styles.tdReqProg}>{row.programmeRequirement}</td>
                    <td className={styles.tdReqLearner}>
                      <span className={styles.learnerValText}>{row.learnerQualification}</span>
                    </td>
                    <td className={styles.tdReqStatus}>
                      <span
                        className={`${styles.statusBadge} ${
                          row.status === 'SATISFIED'
                            ? styles.badgeSatisfied
                            : row.status === 'NOT_SATISFIED'
                            ? styles.badgeNotMet
                            : row.status === 'MISSING_INFO'
                            ? styles.badgeMissing
                            : styles.badgeNeedsConfirmation
                        }`}
                      >
                        {row.status === 'SATISFIED' && '✓ Requirement Satisfied'}
                        {row.status === 'NOT_SATISFIED' && '✕ Requirement Not Met'}
                        {row.status === 'MISSING_INFO' && '⚠️ Information Missing'}
                        {row.status === 'NEEDS_CONFIRMATION' && 'ℹ️ Needs Institutional Confirmation'}
                      </span>
                      <p className={styles.explanationText}>{row.explanation}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Statutory Notice Disclaimer */}
          <div className={styles.statutoryDisclaimerBox}>
            <div className={styles.disclaimerIcon}>⚖️</div>
            <div>
              <h4 className={styles.disclaimerTitle}>Preliminary Statutory Disclaimer</h4>
              <p className={styles.disclaimerText}>
                {assessmentResult.statutoryNotice}
              </p>
            </div>
          </div>

          {/* Official Source Reference Box */}
          <div className={styles.officialSourceBox}>
            <div className={styles.sourceBoxLeft}>
              <span className={styles.sourceBoxIcon}>📜</span>
              <div>
                <span className={styles.sourceBoxLabel}>Official Source Document &amp; Norms</span>
                <p className={styles.sourceBoxVal}>{assessmentResult.officialSource}</p>
              </div>
            </div>

            {selectedProgramme?.sourceUrl && (
              <a
                href={selectedProgramme.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnVisitSource}
              >
                <span>Visit Official Source Portal</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
              </a>
            )}
          </div>

          {/* Recommended Next Steps */}
          {assessmentResult.recommendedActions && assessmentResult.recommendedActions.length > 0 && (
            <div className={styles.recommendedSection}>
              <h4 className={styles.recHeading}>Recommended Next Steps:</h4>
              <ul className={styles.recList}>
                {assessmentResult.recommendedActions.map((action, i) => (
                  <li key={i} className={styles.recItem}>
                    <span className={styles.recBullet}>→</span>
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bottom Action Buttons */}
          <div className={styles.resultsBottomActions}>
            <button
              type="button"
              className={styles.btnSecondaryBottom}
              onClick={handleResetSelections}
            >
              <span>🔄</span> Check Another Programme
            </button>

            <button
              type="button"
              className={styles.btnSecondaryBottom}
              onClick={handleOpenEditProfile}
            >
              <span>✏️</span> Edit Academic Details
            </button>

            <button
              type="button"
              className={styles.btnPrimaryBottom}
              onClick={() => setReportModalData(assessmentResult)}
            >
              <span>📥</span> Download Assessment Report
            </button>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 5. EDIT ACADEMIC PROFILE MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showEditProfileModal && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitleGroup}>
                <span className={styles.modalIcon}>✏️</span>
                <div>
                  <h3 className={styles.modalTitle}>Edit Academic Details</h3>
                  <p className={styles.modalSubtitle}>
                    Updates will be saved directly to your learner profile in the ELARIS database.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setShowEditProfileModal(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAcademicProfile} className={styles.modalBody}>
              <div className={styles.modalFormGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Highest Completed Qualification</label>
                  <select
                    className={styles.modalSelect}
                    value={editHighestCompleted}
                    onChange={(e) => setEditHighestCompleted(e.target.value)}
                  >
                    <option value="10th Standard / SSLC Passed">10th Standard / SSLC Passed</option>
                    <option value="11th Standard Completed (Class 11 Science)">11th Standard Completed (Class 11)</option>
                    <option value="12th Standard / Higher Secondary (HSC) Passed">12th Standard / Higher Secondary (+2) Passed</option>
                    <option value="Polytechnic 3-Year Diploma Completed">Polytechnic 3-Year Diploma Completed</option>
                    <option value="Bachelor's Degree Completed">Bachelor's Degree Completed</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Last Completed Class / Course</label>
                  <input
                    type="text"
                    className={styles.modalInput}
                    value={editLastClassOrCourse}
                    onChange={(e) => setEditLastClassOrCourse(e.target.value)}
                    placeholder="e.g. Class 11 Science Stream"
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Year of Completion / Discontinuation</label>
                  <input
                    type="number"
                    className={styles.modalInput}
                    value={editCompletionYear}
                    onChange={(e) => setEditCompletionYear(Number(e.target.value))}
                    min="1990"
                    max="2026"
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Subject / Academic Stream</label>
                  <select
                    className={styles.modalSelect}
                    value={editStream}
                    onChange={(e) => setEditStream(e.target.value)}
                  >
                    <option value="Science (Mathematics, Physics, Chemistry)">Science (Math, Physics, Chemistry)</option>
                    <option value="Science without Mathematics (Biology track)">Science without Math (Biology track)</option>
                    <option value="Commerce with Mathematics / Business Math">Commerce with Math / Business Math</option>
                    <option value="Commerce without Mathematics">Commerce without Mathematics</option>
                    <option value="Arts / Humanities">Arts / Humanities</option>
                    <option value="Vocational / Technical Stream">Vocational / Technical Stream</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Aggregate Marks / Percentage (%)</label>
                  <input
                    type="number"
                    className={styles.modalInput}
                    value={editMarksPercentage}
                    onChange={(e) => setEditMarksPercentage(Number(e.target.value))}
                    min="0"
                    max="100"
                    step="0.1"
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Board / Examining Body</label>
                  <input
                    type="text"
                    className={styles.modalInput}
                    value={editBoardOrUniversity}
                    onChange={(e) => setEditBoardOrUniversity(e.target.value)}
                    placeholder="e.g. Tamil Nadu State Board of School Examinations"
                    required
                  />
                </div>
              </div>

              {/* Studied Subjects Multi-toggle */}
              <div style={{ marginTop: '16px' }}>
                <label className={styles.formLabel} style={{ marginBottom: '8px' }}>
                  Studied Subjects (Select all subjects you have completed)
                </label>
                <div className={styles.editSubjectGrid}>
                  {AVAILABLE_SUBJECTS.map((sub) => {
                    const isSelected = editStudiedSubjects.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        className={`${styles.subjectToggleBtn} ${
                          isSelected ? styles.subjectToggleSelected : ''
                        }`}
                        onClick={() => handleToggleEditSubject(sub)}
                      >
                        <span>{isSelected ? '✓' : '+'}</span>
                        <span>{sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.modalCancelBtn}
                  onClick={() => setShowEditProfileModal(false)}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.modalSubmitBtn}
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving Details...' : 'Save Academic Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 6. ASSESSMENT HISTORY MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showHistoryModal && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCardWide}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitleGroup}>
                <span className={styles.modalIcon}>📜</span>
                <div>
                  <h3 className={styles.modalTitle}>Previous Assessment History</h3>
                  <p className={styles.modalSubtitle}>
                    All your previously saved eligibility assessment reports in the ELARIS database.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setShowHistoryModal(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              {historyList.length === 0 ? (
                <div className={styles.emptyHistoryBox}>
                  <span>📜</span>
                  <h4>No Previous Assessments Yet</h4>
                  <p>When you evaluate programmes, your assessment results are saved here automatically.</p>
                </div>
              ) : (
                <div className={styles.historyTableWrap}>
                  <table className={styles.historyTable}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Programme</th>
                        <th>Institution</th>
                        <th>Outcome Verdict</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyList.map((item) => (
                        <tr key={item.assessmentId || item._id}>
                          <td>{new Date(item.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                          <td>
                            <strong>{item.programmeName}</strong>
                          </td>
                          <td>{item.institution}</td>
                          <td>
                            <span
                              className={`${styles.statusBadge} ${
                                item.overallStatus === 'ELIGIBLE'
                                  ? styles.badgeSatisfied
                                  : item.overallStatus === 'CONDITIONALLY_ELIGIBLE'
                                  ? styles.badgeNeedsConfirmation
                                  : styles.badgeNotMet
                              }`}
                            >
                              {item.overallStatus === 'ELIGIBLE' && '✓ Eligible'}
                              {item.overallStatus === 'CONDITIONALLY_ELIGIBLE' && '⚠️ Conditionally Eligible'}
                              {item.overallStatus === 'NOT_ELIGIBLE' && '✕ Not Currently Eligible'}
                              {item.overallStatus === 'UNABLE_TO_ASSESS' && 'ℹ️ Unable to Assess'}
                            </span>
                          </td>
                          <td>
                            <div className={styles.historyBtnGroup}>
                              <button
                                type="button"
                                className={styles.btnSmallView}
                                onClick={() => {
                                  setShowHistoryModal(false);
                                  setReportModalData(item);
                                }}
                              >
                                View Report
                              </button>
                              <button
                                type="button"
                                className={styles.btnSmallDelete}
                                onClick={() => handleDeleteHistory(item.assessmentId)}
                                title="Delete this assessment"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={() => setShowHistoryModal(false)}
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 7. PRINTABLE ASSESSMENT REPORT MODAL ("Download Report") */}
      {/* ───────────────────────────────────────────────────────────── */}
      {reportModalData && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCardPrintable}>
            <div className={styles.reportModalHeader}>
              <div className={styles.reportBrandHeader}>
                <div className={styles.reportLogoBadge}>ELARIS</div>
                <div>
                  <h3 className={styles.reportTitle}>Official Education Eligibility Assessment Report</h3>
                  <span className={styles.reportRef}>Report ID: {reportModalData.assessmentId} • Evaluated: {new Date(reportModalData.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setReportModalData(null)}
                aria-label="Close report"
              >
                ✕
              </button>
            </div>

            <div className={styles.reportContent} id="printable-eligibility-report">
              {/* Student and Target Grid */}
              <div className={styles.reportMetaGrid}>
                <div className={styles.reportMetaCol}>
                  <h4 className={styles.reportSectionHeader}>Learner Information</h4>
                  <p><strong>Name:</strong> {reportModalData.studentName}</p>
                  <p><strong>Learner ID:</strong> {reportModalData.studentId}</p>
                  <p><strong>Highest Credential:</strong> {reportModalData.learnerQualifications?.highestCompleted}</p>
                  <p><strong>Reported Aggregate:</strong> {reportModalData.learnerQualifications?.marksPercentage}%</p>
                </div>

                <div className={styles.reportMetaCol}>
                  <h4 className={styles.reportSectionHeader}>Target Programme Details</h4>
                  <p><strong>Programme:</strong> {reportModalData.programmeName}</p>
                  <p><strong>Institution:</strong> {reportModalData.institution}</p>
                  <p><strong>Category:</strong> {reportModalData.programmeCategory}</p>
                  <p><strong>Academic Year:</strong> {reportModalData.academicYear}</p>
                </div>
              </div>

              {/* Verdict Summary Box */}
              <div
                className={`${styles.reportVerdictBox} ${
                  reportModalData.overallStatus === 'ELIGIBLE'
                    ? styles.verdictEligible
                    : reportModalData.overallStatus === 'CONDITIONALLY_ELIGIBLE'
                    ? styles.verdictConditional
                    : styles.verdictNotEligible
                }`}
              >
                <div className={styles.reportVerdictLabel}>Assessed Outcome Verdict:</div>
                <div className={styles.reportVerdictTitle}>{reportModalData.statusTitle}</div>
                <div className={styles.reportVerdictSatisfied}>
                  {reportModalData.requirementsSatisfiedCount} of {reportModalData.requirementsTotalCount} Requirements Satisfied
                </div>
              </div>

              {/* Requirement Matrix */}
              <h4 className={styles.reportSectionHeader} style={{ marginTop: '16px' }}>
                Detailed Regulatory Criteria Comparison
              </h4>
              <table className={styles.comparisonTable}>
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Institutional Mandate</th>
                    <th>Learner Record</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportModalData.comparisonRows.map((row, idx) => (
                    <tr key={idx}>
                      <td><strong>{row.requirementName}</strong></td>
                      <td>{row.programmeRequirement}</td>
                      <td>{row.learnerQualification}</td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            row.status === 'SATISFIED'
                              ? styles.badgeSatisfied
                              : row.status === 'NOT_SATISFIED'
                              ? styles.badgeNotMet
                              : styles.badgeNeedsConfirmation
                          }`}
                        >
                          {row.status === 'SATISFIED' ? '✓ Satisfied' : row.status === 'NOT_SATISFIED' ? '✕ Not Met' : 'ℹ️ Review Required'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Source & Notice */}
              <div className={styles.reportFooterNotice}>
                <p><strong>Official Reference:</strong> {reportModalData.officialSource}</p>
                <p><strong>Mandatory Statutory Notice:</strong> {reportModalData.statutoryNotice}</p>
              </div>
            </div>

            <div className={styles.reportModalActions}>
              <button
                type="button"
                className={styles.modalCancelBtn}
                onClick={() => setReportModalData(null)}
              >
                Close Report
              </button>

              <button
                type="button"
                className={styles.btnPrintReport}
                onClick={() => window.print()}
              >
                <span>🖨️</span> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
