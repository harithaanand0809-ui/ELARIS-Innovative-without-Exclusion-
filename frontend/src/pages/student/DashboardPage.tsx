import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bplService } from '../../services/bplService';
import { resolveBackendUrl } from '../../services/api';
import { studentService, DashboardSummary } from '../../services/studentService';
import { ebookService } from '../../services/ebookService';
import { BplStatusRecord } from '../../types';
import { BplVerificationModal } from '../../components/bpl/BplVerificationModal';
import { TeenSafetyModal } from '../../components/safety/TeenSafetyModal';
import { ScholarshipExplorerModal } from '../../components/scholarships/ScholarshipExplorerModal';
import { HealthWellnessExplorerModal } from '../../components/health/HealthWellnessExplorerModal';
import { FoodNutritionExplorerModal } from '../../components/food/FoodNutritionExplorerModal';
import { TransportExplorerModal } from '../../components/transport/TransportExplorerModal';
import { LearningJourneyModal } from '../../components/learning/LearningJourneyModal';
import { CareerGuidanceModal } from '../../components/career/CareerGuidanceModal';
import { InternshipJobExplorerModal } from '../../components/internships/InternshipJobExplorerModal';
import { CertificateWalletModal } from '../../components/certificates/CertificateWalletModal';
import { AssessmentDashboardModal } from '../../components/assessments/AssessmentDashboardModal';
import { TestTakingModal } from '../../components/assessments/TestTakingModal';
import { TestResultModal } from '../../components/assessments/TestResultModal';
import { TestDetailsModal } from '../../components/assessments/TestDetailsModal';
import { StudentAttendanceTrackerModal } from '../../components/attendance/StudentAttendanceTrackerModal';
import { AnonymousSupportModal } from '../../components/safety/AnonymousSupportModal';
import { TutorAssignmentModal } from '../../components/tutors/TutorAssignmentModal';
import { OfflineLearningModal } from '../../components/offline/OfflineLearningModal';
import { PrivateClassroomModal } from '../../components/classrooms/PrivateClassroomModal';
import styles from './DashboardPage.module.css';

type ActiveModalType =
  | 'bpl'
  | 'privateClass'
  | 'tutors'
  | 'offline'
  | 'myLearning'
  | 'scholarships'
  | 'tracker'
  | 'health'
  | 'food'
  | 'transport'
  | 'chatbot'
  | 'progress'
  | 'career'
  | 'internships'
  | 'certificates'
  | 'assessments'
  | 'attendance'
  | 'teenSafety'
  | 'anonymous'
  | 'restart'
  | 'assignments'
  | null;

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();

  // Resume Learning (E-Book Progress)
  const [continueReading, setContinueReading] = useState<{
    book: any | null;
    progress: any | null;
  } | null>(null);

  // Active Interactive Modal
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  // BPL State
  const [bplRecord, setBplRecord] = useState<BplStatusRecord | null>(null);
  const [bplStep, setBplStep] = useState<1 | 2 | 3>(1);
  const [rationFile, setRationFile] = useState<File | null>(null);
  const [incomeFile, setIncomeFile] = useState<File | null>(null);
  const [annualIncome, setAnnualIncome] = useState<number>(120000);
  const [uploadingBpl, setUploadingBpl] = useState(false);

  // Private Classroom State
  const [privateClasses, setPrivateClasses] = useState<any[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [privateMsg, setPrivateMsg] = useState('');

  // Tutors State
  const [tutors, setTutors] = useState<any[]>([]);
  const [tutorRequests, setTutorRequests] = useState<any[]>([]);
  const [selectedTutor, setSelectedTutor] = useState<any | null>(null);
  const [tutorMsg, setTutorMsg] = useState('');
  const [tutorTime, setTutorTime] = useState('Evenings (6:00 PM – 8:00 PM)');

  // Offline Learning State
  const [offlineResources, setOfflineResources] = useState<any[]>([]);
  const [downloadedItems, setDownloadedItems] = useState<Record<string, boolean>>({});
  const [offlineSyncMsg, setOfflineSyncMsg] = useState('');

  // Scholarships & Tracker State
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [trackerItems, setTrackerItems] = useState<any[]>([]);
  const [trackerNotes, setTrackerNotes] = useState('');
  const [trackerStatus, setTrackerStatus] = useState('SAVED');

  // Support Programmes State (Health, Food, Transport)
  const [supportProgrammes, setSupportProgrammes] = useState<any[]>([]);
  const [supportRequests, setSupportRequests] = useState<any[]>([]);
  const [supportNotes, setSupportNotes] = useState('');
  const [supportSubmitMsg, setSupportSubmitMsg] = useState('');

  // Chatbot State
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Attendance & Progress State
  const [attendanceData, setAttendanceData] = useState<{ records: any[]; summary: any } | null>(null);
  const [progressData, setProgressData] = useState<any | null>(null);

  // Career & Opportunities State
  const [careerPathways, setCareerPathways] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);

  // Certificates State
  const [certificates, setCertificates] = useState<any[]>([]);

  // Assessments State
  const [assessments, setAssessments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<any | null>(null);
  const [takingTestId, setTakingTestId] = useState<string | null>(null);
  const [reviewTestId, setReviewTestId] = useState<string | null>(null);
  const [detailsTest, setDetailsTest] = useState<any | null>(null);

  // Safety & Anonymous Messages State
  const [safetyCategory, setSafetyCategory] = useState('bullying');
  const [safetyDesc, setSafetyDesc] = useState('');
  const [safetyReports, setSafetyReports] = useState<any[]>([]);
  const [safetySuccessMsg, setSafetySuccessMsg] = useState('');

  const [anonCategory, setAnonCategory] = useState('Academic Doubt');
  const [anonClassroom, setAnonClassroom] = useState('Data Structures and Algorithms');
  const [anonContent, setAnonContent] = useState('');
  const [anonMessages, setAnonMessages] = useState<any[]>([]);
  const [anonSuccessMsg, setAnonSuccessMsg] = useState('');

  // Returning Learner State
  const [prevEducation, setPrevEducation] = useState('Higher Secondary (12th Standard)');
  const [interruptReason, setInterruptReason] = useState('Financial constraints & family support');
  const [studyHours, setStudyHours] = useState(12);
  const [restartRecord, setRestartRecord] = useState<any | null>(null);
  const [restartSuccessMsg, setRestartSuccessMsg] = useState('');

  // Assignments & Doubts State
  const [assignments, setAssignments] = useState<any[]>([]);
  const [assignmentAnswer, setAssignmentAnswer] = useState('');
  const [assignmentFile, setAssignmentFile] = useState('LinkedList_Solution.pdf');
  const [assignmentSelectedFile, setAssignmentSelectedFile] = useState<File | null>(null);
  const [doubtQuestion, setDoubtQuestion] = useState('');
  const [assignmentSuccessMsg, setAssignmentSuccessMsg] = useState('');

  // Initial Data Fetching from MongoDB
  const loadSummary = () => {
    studentService.getDashboardSummary().then((s) => {
      if (!s) return;
      setSummary(s);
      if (s.bpl) {
        setBplRecord(s.bpl as any);
        if (s.bpl.isVerified) setBplStep(3);
        else if (s.bpl.status === 'pending') setBplStep(2);
      }
    }).catch(console.error);

    bplService.getMyApplication().then((res) => {
      if (res?.record) {
        setBplRecord(res.record);
        if (res.record.isVerified || res.record.status === 'verified' || res.record.status === 'approved') {
          setBplStep(3);
        } else if (res.record.status !== 'not_submitted') {
          setBplStep(2);
        } else {
          setBplStep(1);
        }
      }
    }).catch(console.error);

    ebookService.getContinueReading().then((res) => {
      if (res && res.book) {
        setContinueReading({ book: res.book, progress: res.progress });
      } else {
        setContinueReading(null);
      }
    }).catch(console.error);
  };

  useEffect(() => {
    loadSummary();
  }, []);

  // Modal Opener Helpers that pre-fetch domain data
  const openModal = async (type: ActiveModalType) => {
    setActiveModal(type);
    try {
      if (type === 'privateClass') {
        const classes = await studentService.getPrivateClassrooms();
        setPrivateClasses(classes);
      } else if (type === 'tutors') {
        const [tList, rList] = await Promise.all([studentService.getTutors(), studentService.getTutorRequests()]);
        setTutors(tList);
        setTutorRequests(rList);
      } else if (type === 'offline') {
        const res = await studentService.getOfflineResources();
        setOfflineResources(res);
      } else if (type === 'scholarships') {
        const sch = await studentService.getScholarships();
        setScholarships(sch?.scholarships || []);
      } else if (type === 'tracker') {
        const trk = await studentService.getScholarshipTracker();
        setTrackerItems(trk);
      } else if (type === 'health' || type === 'food' || type === 'transport') {
        const [progs, reqs] = await Promise.all([studentService.getSupportProgrammes(type), studentService.getSupportRequests()]);
        setSupportProgrammes(progs);
        setSupportRequests(reqs);
      } else if (type === 'chatbot') {
        const msgs = await studentService.getChatMessages();
        setChatMessages(msgs);
      } else if (type === 'attendance') {
        const att = await studentService.getAttendance();
        setAttendanceData(att);
      } else if (type === 'progress' || type === 'myLearning') {
        const prog = await studentService.getProgress();
        setProgressData(prog);
      } else if (type === 'career') {
        const pth = await studentService.getCareerPathways();
        setCareerPathways(pth);
      } else if (type === 'internships') {
        const res = await studentService.getOpportunities();
        setOpportunities(res?.opportunities || []);
      } else if (type === 'certificates') {
        const res = await studentService.getCertificates();
        setCertificates(res?.certificates || []);
      } else if (type === 'assessments') {
        const data = await studentService.getAssessments();
        setAssessments(data.assessments);
        setSubmissions(data.submissions);
      } else if (type === 'teenSafety') {
        const rpts = await studentService.getSafetyReports();
        setSafetyReports(rpts);
      } else if (type === 'anonymous') {
        const msgs = await studentService.getAnonymousMessages();
        setAnonMessages(msgs);
      } else if (type === 'restart') {
        const rst = await studentService.getReturningLearner();
        setRestartRecord(rst);
      } else if (type === 'assignments') {
        const asg = await studentService.getAssignments();
        setAssignments(asg);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 1. BPL Upload Handler
  const handleBplUpload = async () => {
    if (!rationFile && !bplRecord?.files?.rationCard) {
      alert('Please select a photo or scan of your BPL Ration Card.');
      return;
    }
    setUploadingBpl(true);
    try {
      const res = await bplService.uploadDocuments({
        rationCard: { name: rationFile?.name || 'Ration_Card_BPL.jpg', size: '2.4 MB', type: 'image/jpeg' },
        incomeCert: { name: incomeFile?.name || 'Income_Certificate.pdf', size: '1.2 MB', type: 'application/pdf' },
        annualIncome,
        studentId: 'usr-student-001',
        studentName: summary?.profile?.name || 'Student',
      });
      setBplRecord(res.record);
      setBplStep(2);
      const verifyRes = await bplService.verifyEligibility();
      if (verifyRes.verified) {
        setBplRecord(verifyRes.record);
        setBplStep(3);
        loadSummary();
      }
    } catch (err: any) {
      alert(err.message || 'Upload failed');
    } finally {
      setUploadingBpl(false);
    }
  };

  // 2. Join Private Classroom
  const handleJoinPrivateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setPrivateMsg('Validating invitation code...');
    try {
      const res = await studentService.joinPrivateClassroom(inviteCode.trim());
      setPrivateMsg(res.message);
      setInviteCode('');
      const updated = await studentService.getPrivateClassrooms();
      setPrivateClasses(updated);
      loadSummary();
    } catch (err: any) {
      setPrivateMsg(err.response?.data?.error || 'Failed to join private classroom.');
    }
  };

  // 3. Tutor Request Handler
  const handleSendTutorRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTutor || !tutorMsg.trim()) return;
    try {
      await studentService.createTutorRequest({
        tutorId: selectedTutor.id,
        tutorName: selectedTutor.name,
        subject: selectedTutor.subject,
        message: tutorMsg.trim(),
        preferredTime: tutorTime,
      });
      setTutorMsg('');
      setSelectedTutor(null);
      const reqs = await studentService.getTutorRequests();
      setTutorRequests(reqs);
      alert('Tutoring mentorship request submitted successfully!');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to submit request.');
    }
  };

  // 4. Offline Download & Sync
  const handleDownloadResource = (resId: string) => {
    setDownloadedItems((prev) => ({ ...prev, [resId]: true }));
    setOfflineSyncMsg('Resource saved to local offline storage cache.');
  };

  const handleSyncOffline = async (resId: string) => {
    try {
      await studentService.syncOfflineProgress(resId, 100);
      setOfflineSyncMsg('Learning progress safely synced!');
      const updated = await studentService.getOfflineResources();
      setOfflineResources(updated);
    } catch (err) {
      setOfflineSyncMsg('Offline sync failed.');
    }
  };

  // 5. Scholarship Bookmark & Tracker
  const handleBookmarkScholarship = async (id: string) => {
    try {
      await studentService.bookmarkScholarship(id);
      const updated = await studentService.getScholarships();
      setScholarships(updated?.scholarships || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddToTracker = async (s: any) => {
    try {
      await studentService.addToScholarshipTracker({
        scholarshipId: s.id,
        scholarshipTitle: s.title,
        provider: s.provider,
        deadline: s.deadline,
        status: 'SAVED',
        notes: 'Tracked from ELARIS Support & Schemes',
      });
      alert(`"${s.title}" added to your personal Scholarship Tracker!`);
    } catch (err) {
      alert('Failed to add to tracker.');
    }
  };

  const handleUpdateTrackerStatus = async (id: string, newStatus: string) => {
    try {
      await studentService.updateScholarshipTrackerStatus(id, { status: newStatus });
      const updated = await studentService.getScholarshipTracker();
      setTrackerItems(updated);
    } catch (err) {
      alert('Failed to update tracker.');
    }
  };

  // 6. Support Requests
  const handleSubmitSupport = async (prog: any) => {
    try {
      await studentService.createSupportRequest({
        programmeId: prog.id,
        programmeTitle: prog.title,
        type: prog.type,
        notes: supportNotes.trim() || 'Applied via student dashboard assistance form.',
      });
      setSupportNotes('');
      setSupportSubmitMsg('Assistance request recorded! Verification desk notified.');
      const reqs = await studentService.getSupportRequests();
      setSupportRequests(reqs);
    } catch (err) {
      setSupportSubmitMsg('Failed to submit request.');
    }
  };

  // 7. Chatbot Interaction
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const text = chatInput.trim();
    setChatInput('');
    setChatLoading(true);

    // Optimistic user bubble
    setChatMessages((prev) => [...prev, { id: `usr-${Date.now()}`, sender: 'user', text, timestamp: new Date() }]);

    try {
      const res = await studentService.sendChatMessage(text);
      setChatMessages(res.messages);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, sender: 'bot', text: 'Service temporarily unable to process request. Please try again.', timestamp: new Date() },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // 8. Assessments Submission
  const handleSubmitAssessment = async (asmtId: string) => {
    try {
      const res = await studentService.submitAssessment(asmtId, quizAnswers);
      setQuizResult(res.submission);
      const data = await studentService.getAssessments();
      setSubmissions(data.submissions);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Submission failed.');
    }
  };

  // 9. Safety Report Submission
  const handleSubmitSafety = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safetyDesc.trim()) return;
    try {
      await studentService.submitSafetyReport({
        category: safetyCategory,
        description: safetyDesc.trim(),
      });
      setSafetyDesc('');
      setSafetySuccessMsg('Incident report safely recorded. Child protection desk notified.');
      const rpts = await studentService.getSafetyReports();
      setSafetyReports(rpts);
    } catch (err) {
      setSafetySuccessMsg('Failed to submit report.');
    }
  };

  // 10. Anonymous Message Submission
  const handleSubmitAnon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anonContent.trim()) return;
    try {
      await studentService.sendAnonymousMessage({
        category: anonCategory,
        classroom: anonClassroom,
        content: anonContent.trim(),
      });
      setAnonContent('');
      setAnonSuccessMsg('Anonymous feedback dispatched securely to instructor portal.');
      const msgs = await studentService.getAnonymousMessages();
      setAnonMessages(msgs);
    } catch (err) {
      setAnonSuccessMsg('Failed to send anonymous message.');
    }
  };

  // 11. Returning Learner Submission
  const handleSaveRestart = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await studentService.saveReturningLearner({
        previousEducation: prevEducation,
        interruptionReason: interruptReason,
        learningGoals: ['Degree Completion', 'Software Skills'],
        availableHoursPerWeek: studyHours,
      });
      setRestartRecord(res.record);
      setRestartSuccessMsg('Returning learner pathway activated successfully!');
      loadSummary();
    } catch (err) {
      setRestartSuccessMsg('Failed to save profile.');
    }
  };

  // 12. Assignment Submission (Unified Homework)
  const handleSubmitAssignment = async (asgId: string) => {
    if (!assignmentAnswer.trim() && !assignmentSelectedFile) {
      alert('Please provide your written solution or select a file to upload.');
      return;
    }
    try {
      const formData = new FormData();
      if (assignmentAnswer.trim()) {
        formData.append('answerText', assignmentAnswer.trim());
      }
      if (assignmentSelectedFile) {
        formData.append('file', assignmentSelectedFile);
      } else if (assignmentFile) {
        formData.append('fileName', assignmentFile);
      }
      await studentService.submitAssignment(asgId, formData);
      setAssignmentAnswer('');
      setAssignmentSelectedFile(null);
      setAssignmentSuccessMsg('Coursework solution recorded and submitted to instructor successfully!');
      const updated = await studentService.getAssignments();
      setAssignments(updated);
    } catch (err: any) {
      setAssignmentSuccessMsg(err.response?.data?.error || 'Failed to submit coursework.');
    }
  };

  const handleAskDoubt = async (asgId: string) => {
    if (!doubtQuestion.trim()) return;
    try {
      await studentService.askAssignmentDoubt(asgId, doubtQuestion.trim());
      setDoubtQuestion('');
      alert('Academic doubt submitted to classroom instructor desk!');
      const updated = await studentService.getAssignments();
      setAssignments(updated);
    } catch (err) {
      alert('Failed to post doubt.');
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* TWO COLUMN SPLIT BODY */}
      <div className={styles.splitBody}>
        {/* CENTER MAIN STREAM */}
        <div className={styles.centerStream}>
          {/* HERO BANNER */}
          <section className={styles.heroBanner}>
            <div className={styles.heroContent}>
              <h2 className={styles.heroTitle}>Empowering<br/><span>Every Learner</span></h2>
              <p className={styles.heroDesc}>
                Quality education and equal opportunities for all, including rural and BPL students.
              </p>
            </div>
            <div className={styles.heroArtworkWrap}>
              <img
                src="/assets/3rd dashboard elaris.png.jpeg"
                alt="Empowering Learners"
                className={styles.heroArtworkImg}
              />
            </div>
          </section>

          {/* 4 FEATURE CATEGORIES */}
          <div className={styles.categoriesWrap}>
            {/* Category 1: Learning & Classrooms */}
            <div className={styles.categorySection}>
              <div className={styles.categoryHeader}>
                <span className={styles.categoryIcon}>📖</span>
                <h3 className={styles.categoryTitle}>Learning & Classrooms</h3>
                <button
                  type="button"
                  className={styles.viewAllBtn}
                  onClick={() => navigate('/student/explore-classes')}
                >
                  View All &rarr;
                </button>
              </div>
              <div className={styles.cardsRow}>
                <div className={styles.actionCard} onClick={() => navigate('/student/ebooks')}>
                  <span className={styles.cardEmoji}>📖</span>
                  <span className={styles.cardName}>E-Library</span>
                </div>
                <div className={styles.actionCard} onClick={() => navigate('/student/public-classroom')}>
                  <span className={styles.cardEmoji}>👥</span>
                  <span className={styles.cardName}>Public Classroom</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('privateClass')}>
                  <span className={styles.cardEmoji}>👤</span>
                  <span className={styles.cardName}>Private Classroom</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('tutors')}>
                  <span className={styles.cardEmoji}>🎓</span>
                  <span className={styles.cardName}>Tutor Assignment</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('offline')}>
                  <span className={styles.cardBadgeSmall}>BPL-Free</span>
                  <span className={styles.cardEmoji}>📲</span>
                  <span className={styles.cardName}>Offline Learning</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('myLearning')}>
                  <span className={styles.cardEmoji}>📚</span>
                  <span className={styles.cardName}>My Learning Journey</span>
                </div>
              </div>
            </div>

            {/* Category 2: Support & Schemes */}
            <div className={styles.categorySection}>
              <div className={styles.categoryHeader}>
                <span className={styles.categoryIcon}>🤝</span>
                <h3 className={styles.categoryTitle}>Support & Schemes</h3>
                <button
                  type="button"
                  className={styles.viewAllBtn}
                  onClick={() => openModal('scholarships')}
                >
                  View All &rarr;
                </button>
              </div>
              <div className={styles.cardsRow}>
                <div className={styles.actionCard} onClick={() => openModal('scholarships')}>
                  <span className={styles.cardEmoji}>🏅</span>
                  <span className={styles.cardName}>Scholarships</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('tracker')}>
                  <span className={styles.cardEmoji}>📋</span>
                  <span className={styles.cardName}>Scholarship Tracker</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('health')}>
                  <span className={styles.cardEmoji}>🧡</span>
                  <span className={styles.cardName}>Health Schemes</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('food')}>
                  <span className={styles.cardEmoji}>🍴</span>
                  <span className={styles.cardName}>Food Support</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('transport')}>
                  <span className={styles.cardEmoji}>🚌</span>
                  <span className={styles.cardName}>Transport Support</span>
                </div>
              </div>
            </div>

            {/* Category 3: Growth & Opportunities */}
            <div className={styles.categorySection}>
              <div className={styles.categoryHeader}>
                <span className={styles.categoryIcon}>💼</span>
                <h3 className={styles.categoryTitle}>Growth & Opportunities</h3>
              </div>
              <div className={styles.cardsRow}>
                <div className={styles.actionCard} onClick={() => openModal('chatbot')}>
                  <span className={styles.cardEmoji}>🤖</span>
                  <span className={styles.cardName}>Chatbot (Ask ELARIS)</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('progress')}>
                  <span className={styles.cardEmoji}>📊</span>
                  <span className={styles.cardName}>Learning Journey &amp; Performance</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('career')}>
                  <span className={styles.cardEmoji}>🧭</span>
                  <span className={styles.cardName}>Career Guidance</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('internships')}>
                  <span className={styles.cardEmoji}>💼</span>
                  <span className={styles.cardName}>Internships / Jobs</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('certificates')}>
                  <span className={styles.cardEmoji}>🏆</span>
                  <span className={styles.cardName}>Certificates</span>
                </div>
              </div>
            </div>

            {/* Category 4: Assessment & Safety */}
            <div className={styles.categorySection}>
              <div className={styles.categoryHeader}>
                <span className={styles.categoryIcon}>🛡️</span>
                <h3 className={styles.categoryTitle}>Assessment & Safety</h3>
              </div>
              <div className={styles.cardsRow}>
                <div className={styles.actionCard} onClick={() => openModal('assessments')}>
                  <span className={styles.cardEmoji}>📝</span>
                  <span className={styles.cardName}>Tests & Assessments</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('attendance')}>
                  <span className={styles.cardEmoji}>📅</span>
                  <span className={styles.cardName}>Attendance Tracker</span>
                </div>
                <div className={styles.actionCard} onClick={() => navigate('/student/safety')}>
                  <span className={styles.cardEmoji}>🛡️</span>
                  <span className={styles.cardName}>Teen Safety</span>
                </div>
                <div className={styles.actionCard} onClick={() => openModal('anonymous')}>
                  <span className={styles.cardEmoji}>💬</span>
                  <span className={styles.cardName}>Anonymous Messages</span>
                </div>
                <div className={styles.actionCard} onClick={() => navigate('/student/settings')}>
                  <span className={styles.cardEmoji}>👤</span>
                  <span className={styles.cardName}>Student Profile</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT RAIL WIDGETS */}
        <div className={styles.rightRail}>
          {/* WIDGET 1: BPL FREE ACCESS */}
          <div
            className={styles.bplCard}
            onClick={() => setActiveModal('bpl')}
            style={{ cursor: 'pointer' }}
          >
            <div className={styles.bplHeader}>
              <span className={styles.bplCheckCircle}>
                {bplRecord?.isVerified || bplRecord?.status === 'verified' || bplRecord?.status === 'approved'
                  ? '✓'
                  : '🪪'}
              </span>
              <h4 className={styles.bplTitle}>
                {bplRecord?.isVerified || bplRecord?.status === 'verified' || bplRecord?.status === 'approved'
                  ? 'BPL Free Access Active'
                  : bplRecord?.status === 'pending' || bplRecord?.status === 'under_review'
                  ? 'BPL Application Submitted'
                  : bplRecord?.status === 'rejected'
                  ? 'BPL Application Rejected'
                  : bplRecord?.status === 'more_information_required'
                  ? 'BPL Documents Requested'
                  : 'BPL Free Access'}
              </h4>
            </div>

            {/* Dynamic Status Pill */}
            {bplRecord && bplRecord.status !== 'not_submitted' && (
              <div style={{ margin: '6px 0 10px' }}>
                {bplRecord.isVerified || bplRecord.status === 'verified' || bplRecord.status === 'approved' ? (
                  <span className={`${styles.badgePill} ${styles.badgeGreen}`}>Status: Verified ✓</span>
                ) : bplRecord.status === 'pending' || bplRecord.status === 'under_review' ? (
                  <span className={`${styles.badgePill} ${styles.badgeOrange}`}>Status: Pending Verification ⏳</span>
                ) : bplRecord.status === 'more_information_required' ? (
                  <span className={`${styles.badgePill} ${styles.badgeOrange}`}>Status: Action Required ⚠️</span>
                ) : bplRecord.status === 'rejected' ? (
                  <span className={`${styles.badgePill} ${styles.badgeRed}`}>Status: Rejected ❌</span>
                ) : null}
              </div>
            )}

            <p className={styles.bplSubtitle}>
              {bplRecord?.isVerified || bplRecord?.status === 'verified' || bplRecord?.status === 'approved'
                ? 'Your BPL eligibility application has been approved. 100% zero-cost educational benefits activated.'
                : bplRecord?.status === 'pending' || bplRecord?.status === 'under_review'
                ? 'Your application is currently under institutional review. Click below to view progress.'
                : bplRecord?.status === 'rejected'
                ? 'Your application was not approved. Click below to view details and resubmit corrected documents.'
                : bplRecord?.status === 'more_information_required'
                ? 'Administration has requested additional document uploads for eligibility verification.'
                : 'Special benefits for students and families below the poverty line (BPL).'}
            </p>

            <ul className={styles.bplBenefitsList}>
              <li><span>✓</span> Free access to selected learning materials</li>
              <li><span>✓</span> Offline learning (full curriculum sync)</li>
              <li><span>✓</span> Free public classrooms</li>
              <li><span>✓</span> Assistance for scholarships and schemes</li>
            </ul>

            <div style={{ marginTop: '12px' }}>
              <button
                type="button"
                className={styles.verifyBplBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveModal('bpl');
                }}
              >
                {bplRecord?.isVerified || bplRecord?.status === 'verified' || bplRecord?.status === 'approved'
                  ? 'Track Application & Benefits →'
                  : bplRecord?.status === 'pending' || bplRecord?.status === 'under_review'
                  ? 'Track Application Status →'
                  : bplRecord?.status === 'rejected'
                  ? 'Correct & Resubmit Application →'
                  : bplRecord?.status === 'more_information_required'
                  ? 'Upload Requested Documents →'
                  : 'Start BPL Verification Application →'}
              </button>
            </div>
          </div>

          {/* WIDGET 2: RESUME LEARNING / CONTINUE WHERE YOU LEFT OFF */}
          <div className={styles.restartCard} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className={styles.restartHeader}>
              <span className={styles.restartIcon}>📖</span>
              <div>
                <h4 className={styles.restartTitle}>Resume Learning</h4>
                <p className={styles.restartSubtitle}>Continue where you left off</p>
              </div>
            </div>

            {continueReading?.book ? (
              <div style={{ background: '#FAF8FF', padding: '10px 12px', borderRadius: '10px', border: '1px solid #DDD6FE' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <img
                    src={continueReading.book.coverImage || '/assets/book-cover-dsa-small.png'}
                    alt={continueReading.book.title}
                    style={{ width: '38px', height: '52px', borderRadius: '4px', objectFit: 'cover' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/assets/book-cover-dsa-small.png';
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1E1B4B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {continueReading.book.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {continueReading.book.author}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#7C18D4', fontWeight: 700, marginTop: '2px' }}>
                      Page {continueReading.progress?.currentPage || 1} of {continueReading.progress?.totalPages || continueReading.book.totalPages}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', marginBottom: '3px', fontWeight: 700, color: '#475569' }}>
                    <span style={{ maxWidth: '140px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {continueReading.progress?.lastReadChapter || 'In Progress'}
                    </span>
                    <span>{continueReading.progress?.progressPercentage || 0}%</span>
                  </div>
                  <div style={{ height: '6px', background: '#EDE9FE', borderRadius: '3px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${continueReading.progress?.progressPercentage || 0}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #7C18D4, #10B981)',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.resumeLearningBtn}
                  style={{ marginTop: '10px', width: '100%', cursor: 'pointer' }}
                  onClick={() =>
                    navigate(
                      `/student/ebooks?openBook=${continueReading.book.bookId}&page=${continueReading.progress?.currentPage || 1}`
                    )
                  }
                >
                  Continue Reading (p. {continueReading.progress?.currentPage || 1}) &rarr;
                </button>
              </div>
            ) : (
              <div style={{ background: '#FAF8FF', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', textAlign: 'center' }}>
                <p style={{ margin: '0 0 8px', fontSize: '0.76rem', color: '#64748B' }}>
                  No reading activity yet. Start exploring the ELARIS E-Library and your reading progress will appear here.
                </p>
                <button
                  type="button"
                  className={styles.resumeLearningBtn}
                  style={{ width: '100%', cursor: 'pointer' }}
                  onClick={() => navigate('/student/ebooks')}
                >
                  Explore E-Library &rarr;
                </button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2px' }}>
              <button
                type="button"
                onClick={() => openModal('restart')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: '0.70rem',
                  color: '#7C18D4',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  fontWeight: 600,
                }}
              >
                🎓 Returning learner? Access Education Restart
              </button>
            </div>
          </div>

          {/* WIDGET 3: DOUBT CLEARING & ASSIGNMENTS */}
          <div className={styles.doubtCard}>
            <div className={styles.doubtHeader}>
              <span className={styles.doubtIcon}>❓</span>
              <div>
                <h4 className={styles.doubtTitle}>Doubt Clearing & Assignments</h4>
                <p className={styles.doubtSubtitle}>Ask your doubts and submit your assignments</p>
              </div>
            </div>
            <button
              type="button"
              className={styles.goClassroomBtn}
              onClick={() => openModal('assignments')}
            >
              Go to Classroom &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          1. BPL FREE ACCESS MODAL (Centered Portal Modal with 3 Steps)
          ───────────────────────────────────────────────────────────── */}
      <BplVerificationModal
        isOpen={activeModal === 'bpl'}
        onClose={() => {
          setActiveModal(null);
          loadSummary();
        }}
        currentRecord={bplRecord}
        onApplicationUpdated={(updated) => {
          setBplRecord(updated);
          loadSummary();
        }}
      />

      {/* ─────────────────────────────────────────────────────────────
          2. PRIVATE CLASSROOM MODAL
          ───────────────────────────────────────────────────────────── */}
      <PrivateClassroomModal
        isOpen={activeModal === 'privateClass'}
        onClose={() => setActiveModal(null)}
        onEnrolled={loadSummary}
      />

      {/* ─────────────────────────────────────────────────────────────
          3. TUTOR ASSIGNMENT MODAL
          ───────────────────────────────────────────────────────────── */}
      <TutorAssignmentModal
        isOpen={activeModal === 'tutors'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          4. OFFLINE LEARNING (BPL FREE ACCESS) MODAL
          ───────────────────────────────────────────────────────────── */}
      <OfflineLearningModal
        isOpen={activeModal === 'offline'}
        onClose={() => setActiveModal(null)}
        bplVerified={bplRecord?.isVerified || bplRecord?.status === 'verified' || bplRecord?.status === 'approved'}
      />

      {/* ─────────────────────────────────────────────────────────────
          5 & 6. 1000+ SCHOLARSHIP EXPLORER & APPLICATION TRACKER MODAL
          ───────────────────────────────────────────────────────────── */}
      <ScholarshipExplorerModal
        isOpen={activeModal === 'scholarships' || activeModal === 'tracker'}
        initialTab={activeModal === 'tracker' ? 'tracker' : 'all'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          7. HEALTH & WELLNESS SCHEMES EXPLORER MODAL (1,000+ SCHEMES)
          ───────────────────────────────────────────────────────────── */}
      <HealthWellnessExplorerModal
        isOpen={activeModal === 'health'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          7.1. CAMPUS FOOD & NUTRITION SUPPORT MODAL (1,000+ SCHEMES)
          ───────────────────────────────────────────────────────────── */}
      <FoodNutritionExplorerModal
        isOpen={activeModal === 'food'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          7.2. TRANSPORT CONCESSION & TRAVEL PASS EXPLORER (1,000+ SCHEMES)
          ───────────────────────────────────────────────────────────── */}
      <TransportExplorerModal
        isOpen={activeModal === 'transport'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          8. CHATBOT – ASK ELARIS MODAL
          ───────────────────────────────────────────────────────────── */}
      {activeModal === 'chatbot' && (
        <div className={styles.modalOverlay}>
          <div className={styles.moduleModalBox} style={{ height: '80vh' }}>
            <div className={styles.moduleHeader}>
              <div className={styles.moduleHeaderLeft}>
                <span className={styles.moduleHeaderIcon}>🤖</span>
                <div>
                  <h3 className={styles.moduleHeaderTitle}>Ask ELARIS – Academic & Scheme AI Assistant</h3>
                  <p className={styles.moduleHeaderSub}>Ask questions about classes, BPL verification, Pragati scholarships, or bus passes</p>
                </div>
              </div>
              <button type="button" className={styles.moduleCloseBtn} onClick={() => setActiveModal(null)}>&times;</button>
            </div>
            <div className={styles.moduleBody} style={{ flex: 1, padding: 0 }}>
              <div className={styles.chatMessageList}>
                {chatMessages.map((m) => (
                  <div
                    key={m.id || Math.random()}
                    className={`${styles.chatBubble} ${m.sender === 'user' ? styles.chatBubbleUser : styles.chatBubbleBot}`}
                  >
                    {m.text}
                  </div>
                ))}
                {chatLoading && (
                  <div className={`${styles.chatBubble} ${styles.chatBubbleBot}`}>
                    Ask ELARIS is thinking...
                  </div>
                )}
              </div>
              <form onSubmit={handleSendChat} className={styles.chatInputRow}>
                <input
                  type="text"
                  placeholder="Ask about BPL eligibility, scholarships, or Data Structures..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className={styles.chatInput}
                />
                <button type="submit" className={styles.chatSendBtn} disabled={chatLoading}>
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          9. MY LEARNING JOURNEY & ACADEMIC PERFORMANCE TRACKER MODAL
          ───────────────────────────────────────────────────────────── */}
      <LearningJourneyModal
        isOpen={activeModal === 'progress' || activeModal === 'myLearning'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          9B. SEPARATE CLASSROOM ATTENDANCE TRACKER MODAL
          ───────────────────────────────────────────────────────────── */}
      <StudentAttendanceTrackerModal
        isOpen={activeModal === 'attendance'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          10. CAREER GUIDANCE & INCLUSIVE PATHWAYS MODAL
          ───────────────────────────────────────────────────────────── */}
      {activeModal === 'career' && (
        <CareerGuidanceModal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          onOpenInternships={() => openModal('internships')}
        />
      )}

      {/* ─────────────────────────────────────────────────────────────
          10.1 VERIFIED INTERNSHIPS & OPPORTUNITIES MODAL
          ───────────────────────────────────────────────────────────── */}
      <InternshipJobExplorerModal
        isOpen={activeModal === 'internships'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          11. CERTIFICATES WALLET MODAL
          ───────────────────────────────────────────────────────────── */}
      <CertificateWalletModal
        isOpen={activeModal === 'certificates'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          12. TESTS & ASSESSMENTS MODAL (TEACHER SYNCHRONIZED)
          ───────────────────────────────────────────────────────────── */}
      {activeModal === 'assessments' && (
        <AssessmentDashboardModal
          onClose={() => setActiveModal(null)}
          onStartTest={(test) => setTakingTestId(test.id)}
          onViewResult={(test) => setReviewTestId(test.id)}
          onViewDetails={(test) => setDetailsTest(test)}
        />
      )}

      {/* Dedicated Interactive Test Taking Interface */}
      {takingTestId && (
        <TestTakingModal
          testId={takingTestId}
          onClose={() => setTakingTestId(null)}
          onSubmitted={(sub) => {
            setTakingTestId(null);
            setReviewTestId(sub.assessmentId);
          }}
        />
      )}

      {/* Comprehensive Test Result & Review Interface */}
      {reviewTestId && (
        <TestResultModal
          testId={reviewTestId}
          onClose={() => setReviewTestId(null)}
        />
      )}

      {/* Test Specifications & Instructions Modal */}
      {detailsTest && (
        <TestDetailsModal
          test={detailsTest}
          onClose={() => setDetailsTest(null)}
          onStartTest={(t) => {
            setDetailsTest(null);
            setTakingTestId(t.id);
          }}
        />
      )}

      {/* ─────────────────────────────────────────────────────────────
          13. TEEN SAFETY MODAL
          ───────────────────────────────────────────────────────────── */}
      <TeenSafetyModal
        isOpen={activeModal === 'teenSafety'}
        onClose={() => setActiveModal(null)}
        onOpenAiAssistant={() => navigate('/student/ai-assistant')}
      />

      {/* ─────────────────────────────────────────────────────────────
          13b. ANONYMOUS STUDENT SUPPORT & EMERGENCY REPORTING MODAL
          ───────────────────────────────────────────────────────────── */}
      <AnonymousSupportModal
        isOpen={activeModal === 'anonymous'}
        onClose={() => setActiveModal(null)}
      />

      {/* ─────────────────────────────────────────────────────────────
          14. EDUCATION RESTART MODAL
          ───────────────────────────────────────────────────────────── */}
      {activeModal === 'restart' && (
        <div className={styles.modalOverlay}>
          <div className={styles.moduleModalBox}>
            <div className={styles.moduleHeader}>
              <div className={styles.moduleHeaderLeft}>
                <span className={styles.moduleHeaderIcon}>🎓</span>
                <div>
                  <h3 className={styles.moduleHeaderTitle}>Education Restart – Returning Learner Portal</h3>
                  <p className={styles.moduleHeaderSub}>Empowering students who discontinued formal education to resume their academic journey</p>
                </div>
              </div>
              <button type="button" className={styles.moduleCloseBtn} onClick={() => setActiveModal(null)}>&times;</button>
            </div>
            <div className={styles.moduleBody}>
              {restartSuccessMsg && <p style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700 }}>{restartSuccessMsg}</p>}

              <form onSubmit={handleSaveRestart} className={styles.moduleForm} style={{ background: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Previous Education Level Completed</label>
                  <input
                    type="text"
                    value={prevEducation}
                    onChange={(e) => setPrevEducation(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Reason for Learning Interruption (Optional)</label>
                  <input
                    type="text"
                    value={interruptReason}
                    onChange={(e) => setInterruptReason(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Available Study Hours per Week: {studyHours} Hours</label>
                  <input
                    type="range"
                    min="4"
                    max="30"
                    value={studyHours}
                    onChange={(e) => setStudyHours(Number(e.target.value))}
                  />
                </div>
                <button type="submit" className={styles.actionButton}>Save Restart Profile & Unlock Pathways &rarr;</button>
              </form>

              {restartRecord && (
                <div className={styles.moduleCard} style={{ background: '#FAF5FF', borderColor: '#D8B4FE' }}>
                  <h4 style={{ margin: 0, color: '#6B21A8', fontWeight: 800 }}>Unlocked Bridge Learning Pathways</h4>
                  <ul style={{ margin: '8px 0 0', paddingLeft: '20px', fontSize: '0.8rem', color: '#4C1D95', lineHeight: 1.6 }}>
                    {restartRecord.recommendedPathways?.map((path: string, idx: number) => (
                      <li key={idx}>{path}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={styles.actionButton}
                    style={{ marginTop: '10px' }}
                    onClick={() => {
                      setActiveModal(null);
                      navigate('/student/ebooks');
                    }}
                  >
                    Resume Learning in E-Library &rarr;
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          15. DOUBT CLEARING & ASSIGNMENTS MODAL
          ───────────────────────────────────────────────────────────── */}
      {activeModal === 'assignments' && (
        <div className={styles.modalOverlay}>
          <div className={styles.moduleModalBox}>
            <div className={styles.moduleHeader}>
              <div className={styles.moduleHeaderLeft}>
                <span className={styles.moduleHeaderIcon}>❓</span>
                <div>
                  <h3 className={styles.moduleHeaderTitle}>Doubt Clearing & Classroom Assignments</h3>
                  <p className={styles.moduleHeaderSub}>Submit coursework solutions, review teacher feedback, and clarify academic doubts</p>
                </div>
              </div>
              <button type="button" className={styles.moduleCloseBtn} onClick={() => setActiveModal(null)}>&times;</button>
            </div>
            <div className={styles.moduleBody}>
              {assignmentSuccessMsg && (
                <div style={{ background: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.85rem', fontWeight: 700 }}>
                  {assignmentSuccessMsg}
                </div>
              )}

              {assignments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 16px', color: '#64748B' }}>
                  <p style={{ margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 700 }}>No Homework Assigned</p>
                  <p style={{ margin: 0, fontSize: '0.82rem' }}>You have no active homework assignments for your enrolled classrooms at this time.</p>
                </div>
              ) : (
                assignments.map((asg) => {
                  const mySub = asg.mySubmission || (asg.submissions && asg.submissions[0]);
                  const isReviewed = mySub && (mySub.reviewStatus === 'Reviewed' || mySub.evaluationStatus === 'Evaluated');
                  const isReturned = mySub && (mySub.reviewStatus === 'Returned for Correction' || mySub.status === 'RETURNED_FOR_CORRECTION');
                  const isResubmitted = mySub && (mySub.reviewStatus === 'Resubmitted' || mySub.status === 'RESUBMITTED');
                  const isPending = mySub && !isReviewed && !isReturned && !isResubmitted;
                  const canSubmit = !mySub || isReturned || asg.canResubmit !== false;

                  return (
                    <div key={asg.id} className={styles.moduleCard} style={{ marginBottom: '18px' }}>
                      <div className={styles.moduleCardHeader}>
                        <div>
                          <h5 className={styles.moduleCardTitle}>{asg.title}</h5>
                          <div className={styles.moduleCardSub}>
                            {asg.subject} &bull; {asg.classroomName || 'Classroom'} &bull; Due: <strong>{asg.dueDate}</strong>
                          </div>
                        </div>

                        {isReviewed && (
                          <span className={`${styles.badgePill}`} style={{ background: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC' }}>
                            ✓ Reviewed
                          </span>
                        )}
                        {isReturned && (
                          <span className={`${styles.badgePill}`} style={{ background: '#FFEDD5', color: '#C2410C', border: '1px solid #FDBA74' }}>
                            ↩ Correction Required
                          </span>
                        )}
                        {isResubmitted && (
                          <span className={`${styles.badgePill}`} style={{ background: '#E0E7FF', color: '#4338CA', border: '1px solid #A5B4FC' }}>
                            ↻ Resubmitted
                          </span>
                        )}
                        {isPending && (
                          <span className={`${styles.badgePill}`} style={{ background: '#FEF3C7', color: '#B45309', border: '1px solid #FCD34D' }}>
                            ⏳ Under Review
                          </span>
                        )}
                        {!mySub && (
                          <span className={`${styles.badgePill} ${styles.badgeOrange}`}>
                            Assigned &bull; Pending
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize: '0.84rem', color: '#475569', margin: '6px 0', lineHeight: 1.5 }}>
                        {asg.description}
                      </p>

                      {/* Instructions & Tasks */}
                      {(asg.instructions || asg.tasks) && (
                        <div style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', borderRadius: '6px', padding: '10px 12px', margin: '8px 0', fontSize: '0.82rem' }}>
                          {asg.instructions && (
                            <div style={{ marginBottom: asg.tasks ? '6px' : 0 }}>
                              <strong style={{ color: '#581C87' }}>Instructions: </strong>
                              <span style={{ color: '#334155' }}>{asg.instructions}</span>
                            </div>
                          )}
                          {asg.tasks && (
                            <div>
                              <strong style={{ color: '#581C87' }}>Tasks / Questions: </strong>
                              <div style={{ whiteSpace: 'pre-wrap', color: '#334155', marginTop: '3px' }}>{asg.tasks}</div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Attachments */}
                      {asg.attachments && asg.attachments.length > 0 && (
                        <div style={{ margin: '8px 0', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {asg.attachments.map((att: any, idx: number) => (
                            <a
                              key={idx}
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: '#EDE9FE',
                                color: '#6B21A8',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                textDecoration: 'none',
                                border: '1px solid #DDD6FE',
                              }}
                            >
                              📎 {att.name} (Download)
                            </a>
                          ))}
                        </div>
                      )}

                      {/* My Existing Submission & Teacher Feedback */}
                      {mySub && (
                        <div style={{ marginTop: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '10px' }}>
                          <div style={{ background: isReturned ? '#FFF7ED' : isReviewed ? '#F0FDF4' : '#F8FAFC', padding: '12px', borderRadius: '8px', border: `1px solid ${isReturned ? '#FDBA74' : isReviewed ? '#86EFAC' : '#E2E8F0'}` }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <strong style={{ fontSize: '0.82rem', color: isReturned ? '#C2410C' : isReviewed ? '#15803D' : '#475569' }}>
                                {isReturned ? '↩ Homework Returned for Correction' : isReviewed ? '✓ Reviewed by Instructor' : isResubmitted ? '↻ Resubmission Received' : '⏳ Submission Received'}
                              </strong>
                              <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                {mySub.submittedAt ? new Date(mySub.submittedAt).toLocaleDateString() : 'Submitted'}
                              </span>
                            </div>

                            {mySub.answerText && (
                              <div style={{ fontSize: '0.82rem', color: '#334155', background: '#FFFFFF', padding: '8px 10px', borderRadius: '6px', border: '1px solid #E2E8F0', marginTop: '6px' }}>
                                <strong style={{ color: '#475569', fontSize: '0.78rem' }}>Your Written Answer:</strong>
                                <div style={{ whiteSpace: 'pre-wrap', marginTop: '3px' }}>{mySub.answerText}</div>
                              </div>
                            )}

                            {(mySub.fileName || mySub.fileUrl) && (
                              <div style={{ marginTop: '6px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>📄 {mySub.fileName || 'Submitted_File.pdf'}</span>
                                {mySub.fileUrl && (
                                  <a
                                    href={resolveBackendUrl(mySub.fileUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: '#7C18D4', fontWeight: 700, textDecoration: 'none' }}
                                  >
                                    View File &rarr;
                                  </a>
                                )}
                              </div>
                            )}

                            {/* Constructive Teacher Feedback (STRICTLY NO MARKS) */}
                            {(mySub.teacherFeedback || mySub.feedback) && (
                              <div style={{ background: '#FAF5FF', border: '1.5px solid #DDD6FE', padding: '10px 12px', borderRadius: '6px', marginTop: '8px' }}>
                                <strong style={{ color: '#581C87', fontSize: '0.82rem' }}>💬 Instructor Constructive Feedback:</strong>
                                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#334155', fontStyle: 'italic', lineHeight: 1.4 }}>
                                  &ldquo;{mySub.teacherFeedback || mySub.feedback}&rdquo;
                                </p>
                              </div>
                            )}

                            {/* Teacher Correction Instructions */}
                            {isReturned && (mySub.correctionNotes || mySub.teacherFeedback) && (
                              <div style={{ background: '#FFF7ED', border: '1.5px solid #FDBA74', padding: '10px 12px', borderRadius: '6px', marginTop: '8px' }}>
                                <strong style={{ color: '#C2410C', fontSize: '0.82rem' }}>⚠️ Correction Instructions:</strong>
                                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#9A3412', fontWeight: 600 }}>
                                  {mySub.correctionNotes || mySub.teacherFeedback}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Submission / Resubmission Form */}
                      {canSubmit && (
                        <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', marginTop: '10px', border: '1px solid #E2E8F0' }}>
                          <strong style={{ fontSize: '0.84rem', color: '#1E293B' }}>
                            {isReturned ? '🔄 Resubmit Corrected Solution' : mySub ? 'Update Your Solution' : 'Submit Your Solution'}
                          </strong>
                          <div className={styles.formGroup} style={{ marginTop: '8px' }}>
                            <textarea
                              placeholder="Type solution summary, implementation code, or explanation..."
                              value={assignmentAnswer}
                              onChange={(e) => setAssignmentAnswer(e.target.value)}
                              className={styles.formTextarea}
                              style={{ minHeight: '65px' }}
                            />
                          </div>

                          <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <label
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: '#EDE9FE',
                                color: '#6B21A8',
                                padding: '6px 12px',
                                borderRadius: '6px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                border: '1px solid #DDD6FE',
                              }}
                            >
                              📎 Choose File to Upload
                              <input
                                type="file"
                                style={{ display: 'none' }}
                                accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    setAssignmentSelectedFile(e.target.files[0]);
                                  }
                                }}
                              />
                            </label>
                            {assignmentSelectedFile && (
                              <span style={{ fontSize: '0.8rem', color: '#15803D', fontWeight: 600 }}>
                                ✓ {assignmentSelectedFile.name} ({(assignmentSelectedFile.size / 1024).toFixed(1)} KB)
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            className={styles.actionButton}
                            style={{ marginTop: '10px' }}
                            onClick={() => handleSubmitAssignment(asg.id)}
                          >
                            {isReturned ? 'Resubmit Corrected Homework →' : 'Submit Homework Solution →'}
                          </button>
                        </div>
                      )}

                      {/* Ask Doubt Form */}
                      <div style={{ marginTop: '12px' }}>
                        <strong style={{ fontSize: '0.8rem', color: '#1E293B' }}>Ask Academic Doubt to Instructor</strong>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                          <input
                            type="text"
                            placeholder="e.g. Can we implement stack using two queues?"
                            value={doubtQuestion}
                            onChange={(e) => setDoubtQuestion(e.target.value)}
                            className={styles.formInput}
                          />
                          <button
                            type="button"
                            className={styles.actionButtonSecondary}
                            onClick={() => handleAskDoubt(asg.id)}
                          >
                            Ask Doubt
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
