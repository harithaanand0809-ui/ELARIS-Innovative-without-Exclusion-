import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  teacherRegistrationService,
  TeacherRegistrationRecord,
  RegistrationDocument,
  TeacherProfile,
  TeachingInfo,
} from '../../services/teacherRegistrationService';
import { resolveBackendUrl } from '../../services/api';
import styles from './TeacherRegistrationPage.module.css';

export interface TeacherRegistrationPageProps {
  defaultTrack?: 'teaching_professional' | 'other_degree_professional' | 'intern_trainee';
}

const normalizeTrackParam = (raw?: string | null): 'teaching_professional' | 'other_degree_professional' | 'intern_trainee' | null => {
  if (!raw) return null;
  const lower = raw.toLowerCase().replace(/_/g, '-');
  if (lower === 'teaching-professional' || lower === 'teaching_professional') return 'teaching_professional';
  if (lower === 'other-degree-professional' || lower === 'other_degree_professional') return 'other_degree_professional';
  if (lower === 'intern-trainee' || lower === 'intern_trainee') return 'intern_trainee';
  return null;
};

// Template 1 Categories
const TEMPLATE_1_CATEGORIES = [
  'B.Ed Qualified Teacher',
  'D.El.Ed / D.T.Ed Qualified Teacher',
  'M.Ed Qualified Teacher',
  'B.P.Ed / Physical Education Teacher',
  'Special Education Teacher',
  'Early Childhood Education Professional',
  'Other Teaching Qualification',
];

// Template 2 Categories
const TEMPLATE_2_CATEGORIES = [
  'Arts and Humanities Graduate',
  'Science Graduate',
  'Engineering Graduate',
  'Computer Science / IT Professional',
  'Commerce and Management Graduate',
  'Medical and Healthcare Professional',
  'Law Graduate',
  'Polytechnic / Diploma Holder',
  'Postgraduate Professional',
  'Industry Expert',
  'Other Degree Professional',
];

const CURRICULUM_OPTIONS = ['State Board (Samacheer)', 'CBSE', 'ICSE', 'Cambridge / IB', 'Higher Education / Polytechnic'];
const GRADE_LEVEL_OPTIONS = ['Primary (Grade 1-5)', 'Middle (Grade 6-8)', 'Secondary (Grade 9-10)', 'Higher Secondary (Grade 11-12)', 'College UG / Vocational'];
const LEARNER_LEVEL_OPTIONS = ['Beginners & School Learners', 'College Undergraduate Students', 'Polytechnic & Vocational Students', 'Early Career Developers', 'Lifelong / Adult Learners'];
const LANGUAGE_OPTIONS = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada'];

export const TeacherRegistrationPage: React.FC<TeacherRegistrationPageProps> = ({ defaultTrack }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { track } = useParams<{ track?: string }>();
  const { user } = useAuth();

  const getRequestedTrack = (): 'teaching_professional' | 'other_degree_professional' | 'intern_trainee' | null => {
    return defaultTrack || normalizeTrackParam(track) || normalizeTrackParam(searchParams.get('template'));
  };

  // Active Template
  const [templateType, setTemplateType] = useState<'teaching_professional' | 'other_degree_professional' | 'intern_trainee'>(
    getRequestedTrack() || 'teaching_professional'
  );

  // Active Step (1 to 4)
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Registration Category
  const [category, setCategory] = useState<string>(
    templateType === 'intern_trainee'
      ? 'Intern / Trainee'
      : templateType === 'teaching_professional'
      ? 'B.Ed Qualified Teacher'
      : 'Engineering Graduate'
  );

  // Application Data Record
  const [registration, setRegistration] = useState<TeacherRegistrationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingDocKey, setUploadingDocKey] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; url: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Step 1: Profile State
  const [profile, setProfile] = useState<TeacherProfile>({
    fullName: user?.name || '',
    email: user?.email || '',
    mobileNumber: user?.phone || '+91 94440 12345',
    profilePhoto: '/assets/student -icons.png.jpeg',
    dateOfBirth: '2003-04-12',
    gender: 'Prefer not to say',
    residentialAddress: '14, Cross Cut Road, Gandhipuram',
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    pincode: '641012',
    // Template 1
    teachingSubject: 'Mathematics and Science',
    teachingExperience: '4 Years',
    currentEmploymentStatus: 'Employed Full-time',
    preferredTeachingMode: 'Both',
    // Template 2
    highestQualification: 'Bachelor of Engineering (B.E.)',
    degreeSpecialization: 'Computer Science and Engineering',
    collegeUniversity: 'Anna University',
    yearOfGraduation: '2018',
    currentProfessionalStatus: 'Working Professional',
    yearsOfWorkExperience: '5 Years',
    // Template 3 (Intern / Trainee)
    currentEducation: 'B.Tech Computer Science and Engineering',
    currentYearSemester: '3rd Year / 6th Semester',
    collegeInstitutionName: 'Government College of Technology, Coimbatore',
    preferredInternshipDuration: '6 Months',
  });

  // Step 1: Teaching / Expertise Info
  const [teachingInfo, setTeachingInfo] = useState<TeachingInfo>({
    subjectsCanTeach: ['Mathematics', 'Science'],
    gradeLevelsCanTeach: ['Secondary (Grade 9-10)', 'Higher Secondary (Grade 11-12)'],
    curriculumPreference: ['State Board (Samacheer)', 'CBSE'],
    preferredTeachingMode: 'Both',
    languagesKnown: ['English', 'Tamil'],
    availableTeachingHours: 'Weekday Evenings (5 PM - 8 PM), Weekends',
    mainAreaOfExpertise: 'Software Engineering, Algorithms, and System Design',
    practicalSkills: ['Python', 'Data Structures', 'Web Development'],
    industryExperience: '5 years developing web platforms and mentoring junior engineers.',
    learnerLevelsCanTeach: ['College Undergraduate Students', 'Early Career Developers'],
  });

  // Step 2: Documents State
  const [documents, setDocuments] = useState<RegistrationDocument[]>([]);

  // Step 3: Declaration State
  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  // Load existing application if present
  const loadExistingApplication = async () => {
    try {
      setLoading(true);
      setErrorMsg('');

      const regIdParam = searchParams.get('id');
      const data = await teacherRegistrationService.getMyRegistration(user?.email, regIdParam || undefined);

      const requestedTrack = getRequestedTrack();

      if (data.exists && data.registration) {
        const reg = data.registration;
        setRegistration(reg);

        if (!requestedTrack) {
          setTemplateType(reg.templateType);
          setCategory(reg.registrationCategory);
        } else {
          setTemplateType(requestedTrack);
          if (reg.templateType === requestedTrack) {
            setCategory(reg.registrationCategory);
          } else {
            let defaultCat = 'B.Ed Qualified Teacher';
            if (requestedTrack === 'other_degree_professional') defaultCat = 'Engineering Graduate';
            if (requestedTrack === 'intern_trainee') defaultCat = 'Intern / Trainee';
            setCategory(defaultCat);
          }
        }

        setCurrentStep(reg.currentStep || 1);
        if (reg.teacherProfile) {
          setProfile((prev) => ({ ...prev, ...reg.teacherProfile }));
        }
        if (reg.teachingInfo) {
          setTeachingInfo((prev) => ({ ...prev, ...reg.teachingInfo }));
        }
        if (reg.documents && reg.documents.length > 0) {
          setDocuments(reg.documents);
        } else {
          // Fetch default schema
          fetchCategoryRequirements(requestedTrack || reg.templateType, requestedTrack ? (requestedTrack === 'intern_trainee' ? 'Intern / Trainee' : requestedTrack === 'other_degree_professional' ? 'Engineering Graduate' : 'B.Ed Qualified Teacher') : reg.registrationCategory);
        }
        if (reg.declaration?.accepted) {
          setDeclarationAccepted(true);
        }
      } else {
        // Fetch fresh schema for current category
        const targetType = requestedTrack || templateType;
        let defaultCat = category;
        if (requestedTrack && requestedTrack !== templateType) {
          setTemplateType(requestedTrack);
          defaultCat = requestedTrack === 'intern_trainee' ? 'Intern / Trainee' : requestedTrack === 'other_degree_professional' ? 'Engineering Graduate' : 'B.Ed Qualified Teacher';
          setCategory(defaultCat);
        }
        fetchCategoryRequirements(targetType, defaultCat);
      }
    } catch (err: any) {
      console.error(err);
      fetchCategoryRequirements(templateType, category);
    } finally {
      setLoading(false);
    }
  };

  // Sync with route or parameter changes
  useEffect(() => {
    const currentExplicit = getRequestedTrack();
    if (currentExplicit && currentExplicit !== templateType) {
      setTemplateType(currentExplicit);
      let defaultCat = 'B.Ed Qualified Teacher';
      if (currentExplicit === 'other_degree_professional') defaultCat = 'Engineering Graduate';
      if (currentExplicit === 'intern_trainee') defaultCat = 'Intern / Trainee';
      setCategory(defaultCat);
      fetchCategoryRequirements(currentExplicit, defaultCat);
    }
  }, [track, defaultTrack, searchParams]);

  // Fetch Category Requirements
  const fetchCategoryRequirements = async (tType: string, cat: string) => {
    try {
      const data = await teacherRegistrationService.getRequirements(tType, cat);
      if (data.documents) {
        // Merge with any existing documents already uploaded
        setDocuments((prevDocs) => {
          return data.documents.map((reqDoc) => {
            const existing = prevDocs.find((d) => d.docKey === reqDoc.docKey);
            return existing ? { ...reqDoc, ...existing } : reqDoc;
          });
        });
      }
    } catch (e) {
      console.error('Failed to load category requirements:', e);
    }
  };

  useEffect(() => {
    loadExistingApplication();
  }, []);

  // Smooth scroll to top on step or template change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const scrollableParent = document.querySelector(`.${styles.pageWrapper}`)?.closest('[class*="pageContainer"]');
    if (scrollableParent && typeof scrollableParent.scrollTo === 'function') {
      scrollableParent.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentStep, templateType]);

  // When template type is switched by user
  const handleTemplateSwitch = (newTemplate: 'teaching_professional' | 'other_degree_professional' | 'intern_trainee') => {
    setTemplateType(newTemplate);
    setCurrentStep(1);
    let defaultCat = 'B.Ed Qualified Teacher';
    if (newTemplate === 'other_degree_professional') defaultCat = 'Engineering Graduate';
    if (newTemplate === 'intern_trainee') defaultCat = 'Intern / Trainee';
    setCategory(defaultCat);
    fetchCategoryRequirements(newTemplate, defaultCat);
    const slugMap = {
      teaching_professional: 'teaching-professional',
      other_degree_professional: 'other-degree-professional',
      intern_trainee: 'intern-trainee',
    };
    navigate(`/teacher/verification/${slugMap[newTemplate]}`);
  };

  // When category changes
  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    fetchCategoryRequirements(templateType, newCat);
  };

  // Multi-select toggle helpers
  const toggleSelection = (list: string[] | undefined, item: string): string[] => {
    const current = list || [];
    return current.includes(item) ? current.filter((x) => x !== item) : [...current, item];
  };

  // Document Upload Handler
  const handleFileUpload = async (docKey: string, file: File) => {
    // Validate format
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext || '')) {
      alert('Accepted formats: PDF, JPG, JPEG, PNG. Please upload a supported file.');
      return;
    }
    // Validate size (max 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File exceeds 5 MB limit. Please upload a smaller file.');
      return;
    }

    try {
      setUploadingDocKey(docKey);
      const res = await teacherRegistrationService.uploadDocument(file);

      setDocuments((prev) =>
        prev.map((doc) => {
          if (doc.docKey === docKey) {
            return {
              ...doc,
              fileUrl: res.fileUrl,
              originalFileName: res.originalFileName,
              fileSize: res.fileSize,
              mimeType: res.mimeType,
              uploadedAt: new Date().toISOString(),
              verificationStatus: 'pending',
              rejectionReason: '',
            };
          }
          return doc;
        })
      );
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to upload document.');
    } finally {
      setUploadingDocKey(null);
    }
  };

  const handleRemoveFile = (docKey: string) => {
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.docKey === docKey) {
          return {
            ...doc,
            fileUrl: '',
            originalFileName: '',
            fileSize: 0,
            mimeType: '',
            verificationStatus: 'pending',
            rejectionReason: '',
          };
        }
        return doc;
      })
    );
  };

  // Save Step 1 (Profile & Information)
  const handleSaveStep1 = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile.fullName.trim() || !profile.email.trim() || !profile.mobileNumber.trim()) {
      setErrorMsg('Please enter your Full Name, Email Address, and Mobile Number.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await teacherRegistrationService.saveStep({
        registrationId: registration?.registrationId,
        templateType,
        registrationCategory: category,
        step: 1,
        teacherProfile: profile,
        teachingInfo,
      });

      setRegistration(res.registration);
      setSuccessMsg('Step 1 Profile saved successfully.');
      setCurrentStep(2);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to save Step 1.');
    } finally {
      setSaving(false);
    }
  };

  // Save Step 2 (Documents)
  const handleSaveStep2 = async () => {
    // Validate required documents
    const missingMandatory = documents.filter((d) => d.isRequired && !d.fileUrl);
    if (missingMandatory.length > 0) {
      setErrorMsg(`Please upload all mandatory documents: ${missingMandatory.map((d) => d.docTitle).join(', ')}`);
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await teacherRegistrationService.saveStep({
        registrationId: registration?.registrationId,
        templateType,
        registrationCategory: category,
        step: 2,
        documents,
      });

      setRegistration(res.registration);
      setSuccessMsg('Step 2 Certificates and documents saved successfully.');
      setCurrentStep(3);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to save Step 2.');
    } finally {
      setSaving(false);
    }
  };

  // Save Step 3 & Submit Application
  const handleSubmitApplication = async () => {
    if (!declarationAccepted) {
      setErrorMsg('You must accept the mandatory verification declaration before submitting.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      // First save declaration
      const declarationText =
        templateType === 'teaching_professional'
          ? 'I confirm that the academic qualifications, teaching certificates, experience details, and documents submitted are genuine and belong to me. I authorize ELARIS to verify the information provided.'
          : 'I confirm that my academic qualifications, professional experience, skills, and submitted documents are genuine and belong to me. I understand that ELARIS will review my credentials before granting professional teaching access.';

      await teacherRegistrationService.saveStep({
        registrationId: registration?.registrationId,
        templateType,
        registrationCategory: category,
        step: 3,
        declaration: {
          accepted: true,
          declarationText,
        },
      });

      // Submit for admin review
      const res = await teacherRegistrationService.submitRegistration(registration!.registrationId);
      setRegistration(res.registration);
      setSuccessMsg('Application submitted successfully for Administrative Review!');
      setCurrentStep(4);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to submit application.');
    } finally {
      setSaving(false);
    }
  };

  // Re-submit additional documents
  const handleResubmitAdditionalDocs = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await teacherRegistrationService.saveStep({
        registrationId: registration?.registrationId,
        templateType,
        registrationCategory: category,
        step: 2,
        documents,
      });

      const res = await teacherRegistrationService.submitRegistration(registration!.registrationId);
      setRegistration(res.registration);
      setSuccessMsg('Updated documents submitted for re-verification.');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to re-submit documents.');
    } finally {
      setSaving(false);
    }
  };

  // Save Draft for Intern Trainee
  const handleSaveDraftInternTrainee = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await teacherRegistrationService.saveStep({
        registrationId: registration?.registrationId,
        templateType: 'intern_trainee',
        registrationCategory: 'Intern / Trainee',
        step: 1,
        teacherProfile: profile,
        documents,
        declaration: {
          accepted: declarationAccepted,
          declarationText:
            'I hereby declare that the information provided and the documents uploaded are true, valid and belong to me. I understand that any false information may lead to rejection or removal from ELARIS.',
        },
      });
      setRegistration(res.registration);
      setSuccessMsg('Intern Trainee application saved as Draft.');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  // Submit Application for Intern Trainee
  const handleSubmitInternTrainee = async () => {
    if (!profile.fullName?.trim() || !profile.email?.trim() || !profile.mobileNumber?.trim()) {
      setErrorMsg('Please enter your Full Name, Email Address, and Mobile Number.');
      return;
    }
    if (!profile.currentEducation?.trim() || !profile.currentYearSemester?.trim() || !profile.collegeInstitutionName?.trim()) {
      setErrorMsg('Please enter your Current Education, Current Year/Semester, and College/Institution Name.');
      return;
    }
    if (!profile.preferredInternshipDuration) {
      setErrorMsg('Please select your Preferred Internship Duration (3 Months or 6 Months).');
      return;
    }

    // Required documents check
    const collegeIdDoc = documents.find((d) => d.docKey === 'college_id_card');
    const bonafideDoc = documents.find((d) => d.docKey === 'bonafide_certificate');
    if (!collegeIdDoc?.fileUrl) {
      setErrorMsg('Please upload your College ID Card (Front side, valid and clear).');
      return;
    }
    if (!bonafideDoc?.fileUrl) {
      setErrorMsg('Please upload your Bonafide / Study Certificate.');
      return;
    }

    if (!declarationAccepted) {
      setErrorMsg('You must accept the mandatory verification declaration before submitting.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const internDeclarationText =
        'I hereby declare that the information provided and the documents uploaded are true, valid and belong to me. I understand that any false information may lead to rejection or removal from ELARIS.';

      const saveRes = await teacherRegistrationService.saveStep({
        registrationId: registration?.registrationId,
        templateType: 'intern_trainee',
        registrationCategory: 'Intern / Trainee',
        step: 1,
        teacherProfile: profile,
        documents,
        declaration: {
          accepted: true,
          declarationText: internDeclarationText,
        },
      });

      const regId = saveRes.registration?.registrationId || registration?.registrationId || '';
      const res = await teacherRegistrationService.submitRegistration(regId);
      setRegistration(res.registration);
      setSuccessMsg('Intern Trainee Application submitted successfully for Review & Selection!');
      setCurrentStep(2);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to submit application.');
    } finally {
      setSaving(false);
    }
  };

  // Format File Size
  const formatSize = (bytes: number) => {
    if (!bytes) return '0 KB';
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / 1024).toFixed(0) + ' KB';
  };

  // Green tick rules:
  // Step 1: Green tick only if stepsCompleted.step1 === true
  // Step 2: Green tick only if stepsCompleted.step2 === true
  // Step 3: Green tick only if stepsCompleted.step3 === true
  // Step 4: Green tick only if status === 'Verified' or 'Certificate Issued'
  const isStep1Done = Boolean(registration?.stepsCompleted?.step1);
  const isStep2Done = Boolean(
    registration?.stepsCompleted?.step2 ||
      (templateType === 'intern_trainee' &&
        ['Approved', 'Internship In Progress', 'Internship Completed', 'Certificate Issued'].includes(
          registration?.status || ''
        ))
  );
  const isStep3Done = Boolean(
    registration?.stepsCompleted?.step3 ||
      (templateType === 'intern_trainee' &&
        ['Internship Completed', 'Certificate Issued'].includes(registration?.status || ''))
  );
  const isStep4Done =
    templateType === 'intern_trainee'
      ? Boolean(registration?.stepsCompleted?.step4 || registration?.status === 'Certificate Issued')
      : registration?.status === 'Verified';

  const declarationTextTemplate =
    templateType === 'intern_trainee'
      ? 'I hereby declare that the information provided and the documents uploaded are true, valid and belong to me. I understand that any false information may lead to rejection or removal from ELARIS.'
      : templateType === 'teaching_professional'
      ? 'I confirm that the academic qualifications, teaching certificates, experience details, and documents submitted are genuine and belong to me. I authorize ELARIS to verify the information provided.'
      : 'I confirm that my academic qualifications, professional experience, skills, and submitted documents are genuine and belong to me. I understand that ELARIS will review my credentials before granting professional teaching access.';

  if (loading) {
    return (
      <div className={styles.pageWrapper}>
        <div style={{ textAlign: 'center', padding: '80px 20px', color: '#64748B' }}>
          <h2>Loading registration portal...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      {/* HERO HEADER */}
      <header className={styles.heroHeader}>
        <div className={styles.heroContainer}>
          <div className={styles.brandRow}>
            <Link to="/" className={styles.brandBadge}>
              <img src="/assets/elaris-logo.png" alt="ELARIS Logo" className={styles.brandLogo} />
              <span className={styles.brandTagline}>Faculty & Professional Registration</span>
            </Link>
            <Link to="/teacher/dashboard" className={styles.backLink}>
              <span>← Teacher Portal</span>
            </Link>
          </div>

          <h1 className={styles.heroTitle}>Teacher & Professional Verification Portal</h1>
          <p className={styles.heroSubtitle}>
            Submit your credentials, verified degree certificates, and experience details for official ELARIS academic accreditation.
          </p>

          {/* TEMPLATE SWITCHER */}
          <div className={styles.templateSwitcher}>
            <button
              type="button"
              className={`${styles.templateTab} ${templateType === 'teaching_professional' ? styles.templateTabActive : ''}`}
              onClick={() => handleTemplateSwitch('teaching_professional')}
            >
              <div className={styles.templateTabTitle}>
                <span>👩‍🏫</span>
                <span>Teaching Professional Verification</span>
              </div>
              <div className={styles.templateTabDesc}>
                For educators with formal teaching qualifications (B.Ed, D.El.Ed, M.Ed, B.P.Ed, Special Education).
              </div>
            </button>

            <button
              type="button"
              className={`${styles.templateTab} ${templateType === 'other_degree_professional' ? styles.templateTabActive : ''}`}
              onClick={() => handleTemplateSwitch('other_degree_professional')}
            >
              <div className={styles.templateTabTitle}>
                <span>💼</span>
                <span>Other Degree Professional</span>
              </div>
              <div className={styles.templateTabDesc}>
                For graduates, researchers &amp; industry experts (Engineering, Science, IT, Arts, Commerce, Medicine, Law).
              </div>
            </button>

            <button
              type="button"
              className={`${styles.templateTab} ${templateType === 'intern_trainee' ? styles.templateTabActive : ''}`}
              onClick={() => handleTemplateSwitch('intern_trainee')}
            >
              <div className={styles.templateTabTitle}>
                <span>🧑‍🎓</span>
                <span>Intern Trainee Verification</span>
              </div>
              <div className={styles.templateTabDesc}>
                For current college students &amp; fresh graduates seeking teaching / research internships (3 to 6 months).
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN BODY CONTAINER */}
      <main className={styles.mainContainer}>
        {/* FOUR-STEP STEPPER */}
        <div className={styles.stepperCard}>
          <div className={styles.stepperSteps}>
            <div className={styles.stepConnector}>
              <div
                className={styles.stepConnectorFill}
                style={{
                  width:
                    currentStep === 1 ? '0%' : currentStep === 2 ? '33%' : currentStep === 3 ? '66%' : '100%',
                }}
              />
            </div>

            {/* Step 1 */}
            <div className={styles.stepItem} onClick={() => setCurrentStep(1)}>
              <div
                className={`${styles.stepCircle} ${
                  isStep1Done ? styles.stepCircleCompleted : currentStep === 1 ? styles.stepCircleActive : ''
                }`}
              >
                {isStep1Done ? '✓' : '1'}
              </div>
              <div
                className={`${styles.stepLabel} ${
                  isStep1Done ? styles.stepLabelCompleted : currentStep === 1 ? styles.stepLabelActive : ''
                }`}
              >
                {templateType === 'intern_trainee'
                  ? 'Submit Profile & Documents'
                  : templateType === 'teaching_professional'
                  ? 'Teacher Profile'
                  : 'Professional Profile'}
              </div>
            </div>

            {/* Step 2 */}
            <div className={styles.stepItem} onClick={() => (isStep1Done ? setCurrentStep(2) : null)}>
              <div
                className={`${styles.stepCircle} ${
                  isStep2Done ? styles.stepCircleCompleted : currentStep === 2 ? styles.stepCircleActive : ''
                }`}
              >
                {isStep2Done ? '✓' : '2'}
              </div>
              <div
                className={`${styles.stepLabel} ${
                  isStep2Done ? styles.stepLabelCompleted : currentStep === 2 ? styles.stepLabelActive : ''
                }`}
              >
                {templateType === 'intern_trainee'
                  ? 'Review & Selection'
                  : templateType === 'teaching_professional'
                  ? 'Certificates & Documents'
                  : 'Academic & Professional'}
              </div>
            </div>

            {/* Step 3 */}
            <div className={styles.stepItem} onClick={() => (isStep2Done ? setCurrentStep(3) : null)}>
              <div
                className={`${styles.stepCircle} ${
                  isStep3Done ? styles.stepCircleCompleted : currentStep === 3 ? styles.stepCircleActive : ''
                }`}
              >
                {isStep3Done ? '✓' : '3'}
              </div>
              <div
                className={`${styles.stepLabel} ${
                  isStep3Done ? styles.stepLabelCompleted : currentStep === 3 ? styles.stepLabelActive : ''
                }`}
              >
                {templateType === 'intern_trainee'
                  ? 'Internship Period (3–6 Months)'
                  : 'Declaration & Review'}
              </div>
            </div>

            {/* Step 4 */}
            <div className={styles.stepItem} onClick={() => (isStep3Done ? setCurrentStep(4) : null)}>
              <div
                className={`${styles.stepCircle} ${
                  isStep4Done ? styles.stepCircleCompleted : currentStep === 4 ? styles.stepCircleActive : ''
                }`}
              >
                {isStep4Done ? '✓' : '4'}
              </div>
              <div
                className={`${styles.stepLabel} ${
                  isStep4Done ? styles.stepLabelCompleted : currentStep === 4 ? styles.stepLabelActive : ''
                }`}
              >
                {templateType === 'intern_trainee'
                  ? 'Certificate Issuance'
                  : 'Admin Verification'}
              </div>
            </div>
          </div>
        </div>

        {/* FEEDBACK ALERTS */}
        {errorMsg && (
          <div className={`${styles.alert} ${styles.alertError}`}>
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className={`${styles.alert} ${styles.alertSuccess}`}>
            <span>✓</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* TEMPLATE 1 & 2 (PRESERVED UNCHANGED) VS TEMPLATE 3 */}
        {templateType !== 'intern_trainee' ? (
          <>
            {/* ─────────────────────────────────────────────────────────────
                STEP 1: PROFILE & TEACHING INFORMATION
               ───────────────────────────────────────────────────────────── */}
            {currentStep === 1 && (
          <div className={styles.contentCard}>
            <div className={styles.cardSectionHeader}>
              <h2 className={styles.cardSectionTitle}>
                <span>Step 1:</span>
                <span>{templateType === 'teaching_professional' ? 'Teaching Field Professional Profile' : 'Degree Professional Profile'}</span>
              </h2>
              <p className={styles.cardSectionSubtitle}>
                Select your specific qualification category and provide your personal, institutional, and contact information.
              </p>
            </div>

            <form onSubmit={handleSaveStep1}>
              {/* Category Selector */}
              <div className={styles.formGroup} style={{ marginBottom: '24px' }}>
                <label className={styles.label}>
                  <span>Select Registration Qualification Category <span className={styles.requiredStar}>*</span></span>
                </label>
                <div className={styles.categoryGrid}>
                  {(templateType === 'teaching_professional' ? TEMPLATE_1_CATEGORIES : TEMPLATE_2_CATEGORIES).map(
                    (cat) => (
                      <div
                        key={cat}
                        className={`${styles.categoryCard} ${category === cat ? styles.categoryCardActive : ''}`}
                        onClick={() => handleCategoryChange(cat)}
                      >
                        <input
                          type="radio"
                          name="registrationCategory"
                          checked={category === cat}
                          onChange={() => handleCategoryChange(cat)}
                          className={styles.categoryRadio}
                        />
                        <span className={styles.categoryTitle}>{cat}</span>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Personal Profile Grid */}
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>Full Legal Name <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    placeholder="e.g. Dr. A. Ramanathan"
                    value={profile.fullName}
                    onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>Email Address <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="email"
                    required
                    className={styles.input}
                    placeholder="faculty@elaris.edu"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>Mobile Number <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="tel"
                    required
                    className={styles.input}
                    placeholder="+91 94440 12345"
                    value={profile.mobileNumber}
                    onChange={(e) => setProfile({ ...profile, mobileNumber: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>Date of Birth <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="date"
                    required
                    className={styles.input}
                    value={profile.dateOfBirth}
                    onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>Gender</span>
                    <span className={styles.optionalTag}>Optional</span>
                  </label>
                  <select
                    className={styles.select}
                    value={profile.gender}
                    onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                  >
                    <option value="Prefer not to say">Prefer not to say</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>Preferred Teaching Mode <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <select
                    className={styles.select}
                    value={profile.preferredTeachingMode || 'Both'}
                    onChange={(e) => setProfile({ ...profile, preferredTeachingMode: e.target.value })}
                  >
                    <option value="Online">Online Sessions Only</option>
                    <option value="Offline">Offline / Classroom Only</option>
                    <option value="Both">Both (Hybrid / Flexible)</option>
                  </select>
                </div>

                {/* Residential Address Details */}
                <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                  <label className={styles.label}>
                    <span>Residential Address <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <textarea
                    required
                    className={styles.textarea}
                    placeholder="Street address, building number, locality..."
                    value={profile.residentialAddress}
                    onChange={(e) => setProfile({ ...profile, residentialAddress: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>State <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    value={profile.state}
                    onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>District <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    placeholder="e.g. Coimbatore, Chennai, Madurai"
                    value={profile.district}
                    onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>
                    <span>PIN Code <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    placeholder="600001"
                    value={profile.pincode}
                    onChange={(e) => setProfile({ ...profile, pincode: e.target.value })}
                  />
                </div>

                {/* TEMPLATE 1 SPECIFIC FIELDS */}
                {templateType === 'teaching_professional' && (
                  <>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Teaching Subject / Specialization <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. Mathematics, Physical Science, English"
                        value={profile.teachingSubject}
                        onChange={(e) => setProfile({ ...profile, teachingSubject: e.target.value })}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Total Teaching Experience <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. 5 Years in High School"
                        value={profile.teachingExperience}
                        onChange={(e) => setProfile({ ...profile, teachingExperience: e.target.value })}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Current Employment Status <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <select
                        className={styles.select}
                        value={profile.currentEmploymentStatus}
                        onChange={(e) => setProfile({ ...profile, currentEmploymentStatus: e.target.value })}
                      >
                        <option value="Employed Full-time">Employed Full-time (School / College)</option>
                        <option value="Employed Part-time">Employed Part-time</option>
                        <option value="Private Tutor / Freelance">Private Tutor / Freelance Educator</option>
                        <option value="Not Currently Employed">Not Currently Employed</option>
                      </select>
                    </div>
                  </>
                )}

                {/* TEMPLATE 2 SPECIFIC FIELDS */}
                {templateType === 'other_degree_professional' && (
                  <>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Highest Educational Qualification <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. B.E. Computer Science, M.Sc Physics, Ph.D, MBBS"
                        value={profile.highestQualification}
                        onChange={(e) => setProfile({ ...profile, highestQualification: e.target.value })}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Degree / Specialization <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. VLSI Design, Data Analytics, Corporate Law"
                        value={profile.degreeSpecialization}
                        onChange={(e) => setProfile({ ...profile, degreeSpecialization: e.target.value })}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>College / University Name <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. College of Engineering Guindy, Anna University"
                        value={profile.collegeUniversity}
                        onChange={(e) => setProfile({ ...profile, collegeUniversity: e.target.value })}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Year of Graduation <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. 2017"
                        value={profile.yearOfGraduation}
                        onChange={(e) => setProfile({ ...profile, yearOfGraduation: e.target.value })}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Current Professional Status <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <select
                        className={styles.select}
                        value={profile.currentProfessionalStatus}
                        onChange={(e) => setProfile({ ...profile, currentProfessionalStatus: e.target.value })}
                      >
                        <option value="Working Professional">Working Professional (Industry / Corporate)</option>
                        <option value="Self-Employed / Consultant">Self-Employed / Independent Consultant</option>
                        <option value="Researcher / Academician">Researcher / Academician</option>
                        <option value="Currently Studying / Student">Currently Pursuing Higher Studies</option>
                        <option value="Between Roles">Between Roles</option>
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Years of Work Experience <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. 6 Years"
                        value={profile.yearsOfWorkExperience}
                        onChange={(e) => setProfile({ ...profile, yearsOfWorkExperience: e.target.value })}
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Teaching Information Section */}
              <div className={styles.cardSectionHeader} style={{ marginTop: '36px' }}>
                <h3 className={styles.cardSectionTitle}>
                  <span>🎯</span>
                  <span>{templateType === 'teaching_professional' ? 'Teaching Information & Preferences' : 'Expertise & Mentoring Interests'}</span>
                </h3>
              </div>

              <div className={styles.formGrid}>
                {templateType === 'teaching_professional' ? (
                  <>
                    <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                      <label className={styles.label}>
                        <span>Curriculum Preference <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <div className={styles.chipsContainer}>
                        {CURRICULUM_OPTIONS.map((curr) => {
                          const active = teachingInfo.curriculumPreference?.includes(curr);
                          return (
                            <button
                              key={curr}
                              type="button"
                              className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                              onClick={() =>
                                setTeachingInfo({
                                  ...teachingInfo,
                                  curriculumPreference: toggleSelection(teachingInfo.curriculumPreference, curr),
                                })
                              }
                            >
                              {active ? '✓ ' : '+ '}
                              {curr}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                      <label className={styles.label}>
                        <span>Classes / Grade Levels You Can Teach <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <div className={styles.chipsContainer}>
                        {GRADE_LEVEL_OPTIONS.map((grade) => {
                          const active = teachingInfo.gradeLevelsCanTeach?.includes(grade);
                          return (
                            <button
                              key={grade}
                              type="button"
                              className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                              onClick={() =>
                                setTeachingInfo({
                                  ...teachingInfo,
                                  gradeLevelsCanTeach: toggleSelection(teachingInfo.gradeLevelsCanTeach, grade),
                                })
                              }
                            >
                              {active ? '✓ ' : '+ '}
                              {grade}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                      <label className={styles.label}>
                        <span>Main Area of Expertise <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        required
                        className={styles.input}
                        placeholder="e.g. Embedded Systems, Machine Learning, Corporate Financial Accounting"
                        value={teachingInfo.mainAreaOfExpertise}
                        onChange={(e) => setTeachingInfo({ ...teachingInfo, mainAreaOfExpertise: e.target.value })}
                      />
                    </div>

                    <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                      <label className={styles.label}>
                        <span>Industry Experience & Practical Skills</span>
                      </label>
                      <textarea
                        className={styles.textarea}
                        placeholder="Highlight your hands-on industry background, projects led, tools mastered..."
                        value={teachingInfo.industryExperience}
                        onChange={(e) => setTeachingInfo({ ...teachingInfo, industryExperience: e.target.value })}
                      />
                    </div>

                    <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                      <label className={styles.label}>
                        <span>Learner Levels You Are Comfortable Mentoring / Teaching <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <div className={styles.chipsContainer}>
                        {LEARNER_LEVEL_OPTIONS.map((lvl) => {
                          const active = teachingInfo.learnerLevelsCanTeach?.includes(lvl);
                          return (
                            <button
                              key={lvl}
                              type="button"
                              className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                              onClick={() =>
                                setTeachingInfo({
                                  ...teachingInfo,
                                  learnerLevelsCanTeach: toggleSelection(teachingInfo.learnerLevelsCanTeach, lvl),
                                })
                              }
                            >
                              {active ? '✓ ' : '+ '}
                              {lvl}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                  <label className={styles.label}>
                    <span>Languages Known <span className={styles.requiredStar}>*</span></span>
                  </label>
                  <div className={styles.chipsContainer}>
                    {LANGUAGE_OPTIONS.map((lang) => {
                      const active = teachingInfo.languagesKnown?.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                          onClick={() =>
                            setTeachingInfo({
                              ...teachingInfo,
                              languagesKnown: toggleSelection(teachingInfo.languagesKnown, lang),
                            })
                          }
                        >
                          {active ? '✓ ' : '+ '}
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`${styles.formGroup} ${styles.formGridFull}`}>
                  <label className={styles.label}>
                    <span>Available Teaching / Mentoring Hours</span>
                  </label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Weekdays 6:00 PM - 9:00 PM, Saturday Mornings"
                    value={teachingInfo.availableTeachingHours}
                    onChange={(e) => setTeachingInfo({ ...teachingInfo, availableTeachingHours: e.target.value })}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className={styles.buttonRow}>
                <div></div>
                <button type="submit" className={styles.primaryBtn} disabled={saving}>
                  {saving ? 'Saving Profile...' : 'Save & Continue to Step 2 (Documents) →'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            STEP 2: QUALIFICATION & DOCUMENT UPLOADS
           ───────────────────────────────────────────────────────────── */}
        {currentStep === 2 && (
          <div className={styles.contentCard}>
            <div className={styles.cardSectionHeader}>
              <h2 className={styles.cardSectionTitle}>
                <span>Step 2:</span>
                <span>{templateType === 'teaching_professional' ? 'Teaching Certificates & Documents' : 'Academic & Professional Documents'}</span>
              </h2>
              <p className={styles.cardSectionSubtitle}>
                Upload verification documents tailored to <strong>{category}</strong>. Accepted formats: PDF, JPG, JPEG, PNG (max 5 MB per file).
              </p>
            </div>

            {/* Mandatory Academic Documents */}
            <div className={styles.docSectionGroup}>
              <h3 className={styles.docGroupTitle}>
                <span>📌</span>
                <span>{templateType === 'teaching_professional' ? 'Required Teaching Qualification Documents' : 'Mandatory Academic Certificates'}</span>
              </h3>
              <div className={styles.docGrid}>
                {documents
                  .filter((d) => d.isRequired)
                  .map((doc) => (
                    <div key={doc.docKey} className={styles.docCard}>
                      <div>
                        <div className={styles.docCardHeader}>
                          <span className={styles.docTitle}>{doc.docTitle}</span>
                          <span className={styles.docBadgeMandatory}>Mandatory</span>
                        </div>

                        {doc.fileUrl ? (
                          <div className={styles.uploadedDocBox}>
                            <div className={styles.docFileInfo}>
                              <span className={styles.fileIcon}>📄</span>
                              <div className={styles.fileMeta}>
                                <div className={styles.fileName} title={doc.originalFileName}>
                                  {doc.originalFileName || 'Document_Uploaded.pdf'}
                                </div>
                                <div className={styles.fileSize}>{formatSize(doc.fileSize || 0)}</div>
                              </div>
                            </div>

                            <div className={styles.docActions}>
                              <label className={styles.replaceBtn}>
                                Replace
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  style={{ display: 'none' }}
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) handleFileUpload(doc.docKey, e.target.files[0]);
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                className={styles.removeBtn}
                                onClick={() => handleRemoveFile(doc.docKey)}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className={styles.uploadZone}>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleFileUpload(doc.docKey, e.target.files[0]);
                              }}
                            />
                            <div className={styles.uploadIcon}>
                              {uploadingDocKey === doc.docKey ? '⏳' : '📤'}
                            </div>
                            <div className={styles.uploadText}>
                              {uploadingDocKey === doc.docKey ? 'Uploading document...' : 'Click to Upload Document'}
                            </div>
                            <div className={styles.uploadLimit}>PDF, JPG, PNG up to 5 MB</div>
                          </label>
                        )}
                      </div>

                      {doc.fileUrl && (
                        <div>
                          <div className={styles.docStatusRow}>
                            <span>Status:</span>
                            {doc.verificationStatus === 'approved' && (
                              <span className={styles.docStatusApproved}>✓ Approved</span>
                            )}
                            {doc.verificationStatus === 'rejected' && (
                              <span className={styles.docStatusRejected}>✕ Rejected</span>
                            )}
                            {(!doc.verificationStatus || doc.verificationStatus === 'pending') && (
                              <span className={styles.docStatusPending}>⏳ Pending Review</span>
                            )}
                          </div>
                          {doc.rejectionReason && (
                            <div className={styles.rejectionNote}>Reason: {doc.rejectionReason}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>

            {/* Additional Professional & Experience Documents */}
            <div className={styles.docSectionGroup}>
              <h3 className={styles.docGroupTitle}>
                <span>📑</span>
                <span>Additional Professional & Experience Documents (Optional / Where Applicable)</span>
              </h3>
              <div className={styles.docGrid}>
                {documents
                  .filter((d) => !d.isRequired)
                  .map((doc) => (
                    <div key={doc.docKey} className={styles.docCard}>
                      <div>
                        <div className={styles.docCardHeader}>
                          <span className={styles.docTitle}>{doc.docTitle}</span>
                          <span className={styles.docBadgeOptional}>Optional</span>
                        </div>

                        {doc.fileUrl ? (
                          <div className={styles.uploadedDocBox}>
                            <div className={styles.docFileInfo}>
                              <span className={styles.fileIcon}>📄</span>
                              <div className={styles.fileMeta}>
                                <div className={styles.fileName} title={doc.originalFileName}>
                                  {doc.originalFileName || 'Document_Uploaded.pdf'}
                                </div>
                                <div className={styles.fileSize}>{formatSize(doc.fileSize || 0)}</div>
                              </div>
                            </div>

                            <div className={styles.docActions}>
                              <label className={styles.replaceBtn}>
                                Replace
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  style={{ display: 'none' }}
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) handleFileUpload(doc.docKey, e.target.files[0]);
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                className={styles.removeBtn}
                                onClick={() => handleRemoveFile(doc.docKey)}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className={styles.uploadZone}>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleFileUpload(doc.docKey, e.target.files[0]);
                              }}
                            />
                            <div className={styles.uploadIcon}>
                              {uploadingDocKey === doc.docKey ? '⏳' : '📤'}
                            </div>
                            <div className={styles.uploadText}>
                              {uploadingDocKey === doc.docKey ? 'Uploading document...' : 'Click to Upload Document'}
                            </div>
                            <div className={styles.uploadLimit}>PDF, JPG, PNG up to 5 MB</div>
                          </label>
                        )}
                      </div>

                      {doc.fileUrl && (
                        <div>
                          <div className={styles.docStatusRow}>
                            <span>Status:</span>
                            {doc.verificationStatus === 'approved' && (
                              <span className={styles.docStatusApproved}>✓ Approved</span>
                            )}
                            {doc.verificationStatus === 'rejected' && (
                              <span className={styles.docStatusRejected}>✕ Rejected</span>
                            )}
                            {(!doc.verificationStatus || doc.verificationStatus === 'pending') && (
                              <span className={styles.docStatusPending}>⏳ Pending Review</span>
                            )}
                          </div>
                          {doc.rejectionReason && (
                            <div className={styles.rejectionNote}>Reason: {doc.rejectionReason}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className={styles.buttonRow}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setCurrentStep(1)}>
                ← Back to Step 1
              </button>
              <button type="button" className={styles.primaryBtn} onClick={handleSaveStep2} disabled={saving}>
                {saving ? 'Saving Documents...' : 'Save & Continue to Step 3 (Review & Declaration) →'}
              </button>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            STEP 3: DECLARATION & FINAL REVIEW
           ───────────────────────────────────────────────────────────── */}
        {currentStep === 3 && (
          <div className={styles.contentCard}>
            <div className={styles.cardSectionHeader}>
              <h2 className={styles.cardSectionTitle}>
                <span>Step 3:</span>
                <span>Declaration and Final Review</span>
              </h2>
              <p className={styles.cardSectionSubtitle}>
                Review your profile details, submitted qualifications, and accept the mandatory verification declaration.
              </p>
            </div>

            {/* Summary Review Card */}
            <div className={styles.reviewBox}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', color: '#1E293B' }}>
                📋 Application Summary &ndash; {category}
              </h3>
              <div className={styles.reviewGrid}>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>Applicant Full Name:</div>
                  <div className={styles.reviewItemValue}>{profile.fullName}</div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>Official Email:</div>
                  <div className={styles.reviewItemValue}>{profile.email}</div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>Mobile Phone:</div>
                  <div className={styles.reviewItemValue}>{profile.mobileNumber}</div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>Registration Template:</div>
                  <div className={styles.reviewItemValue}>
                    {templateType === 'teaching_professional'
                      ? 'Template 1: Teaching Field Professional'
                      : 'Template 2: Other Degree Professional'}
                  </div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>
                    {templateType === 'teaching_professional' ? 'Subject & Specialization:' : 'Area of Expertise:'}
                  </div>
                  <div className={styles.reviewItemValue}>
                    {templateType === 'teaching_professional'
                      ? profile.teachingSubject || 'General'
                      : teachingInfo.mainAreaOfExpertise || 'Technical / Professional'}
                  </div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>
                    {templateType === 'teaching_professional' ? 'Teaching Experience:' : 'Work Experience:'}
                  </div>
                  <div className={styles.reviewItemValue}>
                    {templateType === 'teaching_professional'
                      ? profile.teachingExperience || 'Not specified'
                      : profile.yearsOfWorkExperience || 'Not specified'}
                  </div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>Teaching Mode:</div>
                  <div className={styles.reviewItemValue}>{profile.preferredTeachingMode || 'Both'}</div>
                </div>
                <div className={styles.reviewItem}>
                  <div className={styles.reviewItemLabel}>Languages:</div>
                  <div className={styles.reviewItemValue}>
                    {teachingInfo.languagesKnown?.join(', ') || 'English, Tamil'}
                  </div>
                </div>
              </div>

              {/* Uploaded Documents List */}
              <div style={{ marginTop: '16px', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>
                  Uploaded Documents ({documents.filter((d) => d.fileUrl).length} Attached):
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {documents
                    .filter((d) => d.fileUrl)
                    .map((d) => (
                      <span
                        key={d.docKey}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          borderRadius: '6px',
                          padding: '4px 10px',
                          fontSize: '0.78rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span>✓</span>
                        <span>{d.docTitle}</span>
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {/* MANDATORY DECLARATION */}
            <div className={styles.declarationCard}>
              <div className={styles.declarationText}>"{declarationTextTemplate}"</div>

              <label className={styles.declarationCheckboxRow}>
                <input
                  type="checkbox"
                  className={styles.declarationCheckbox}
                  checked={declarationAccepted}
                  onChange={(e) => setDeclarationAccepted(e.target.checked)}
                />
                <span className={styles.declarationCheckboxLabel}>
                  I confirm that all details and uploaded documents are genuine and authorize ELARIS verification.
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className={styles.buttonRow}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setCurrentStep(2)}>
                ← Back to Step 2
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!declarationAccepted || saving}
                onClick={handleSubmitApplication}
              >
                {saving ? 'Submitting Application...' : 'Submit Application for Admin Review →'}
              </button>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            STEP 4: ADMIN VERIFICATION & APPROVAL STATUS
           ───────────────────────────────────────────────────────────── */}
        {currentStep === 4 && (
          <div className={styles.contentCard}>
            <div className={styles.cardSectionHeader}>
              <h2 className={styles.cardSectionTitle}>
                <span>Step 4:</span>
                <span>Admin Verification and Institutional Approval</span>
              </h2>
              <p className={styles.cardSectionSubtitle}>
                Track the live review status of your credentials by ELARIS central administration.
              </p>
            </div>

            {/* Status Banners */}
            {(!registration?.status || registration.status === 'Draft' || registration.status === 'Pending Submission') && (
              <div className={`${styles.statusBanner} ${styles.statusBannerPending}`}>
                <div className={styles.statusIcon}>📝</div>
                <div>
                  <h3 className={styles.statusTitle}>Application Status: {registration?.status || 'Draft'}</h3>
                  <p className={styles.statusDesc}>
                    Your application is currently being drafted. Complete Step 3 and submit to initiate central administrative review.
                  </p>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    style={{ marginTop: '12px' }}
                    onClick={() => setCurrentStep(3)}
                  >
                    Go to Step 3 and Submit →
                  </button>
                </div>
              </div>
            )}

            {registration?.status === 'Pending Review' && (
              <div className={`${styles.statusBanner} ${styles.statusBannerPending}`}>
                <div className={styles.statusIcon}>⏳</div>
                <div>
                  <h3 className={styles.statusTitle}>Application Status: Pending Review</h3>
                  <p className={styles.statusDesc}>
                    Your application (ID: <code>{registration.registrationId}</code>) has been securely transmitted. The academic verification committee is currently reviewing your uploaded degrees and certificates.
                  </p>
                </div>
              </div>
            )}

            {registration?.status === 'Under Verification' && (
              <div className={`${styles.statusBanner} ${styles.statusBannerUnderVerification}`}>
                <div className={styles.statusIcon}>🔍</div>
                <div>
                  <h3 className={styles.statusTitle}>Application Status: Under Active Verification</h3>
                  <p className={styles.statusDesc}>
                    An administrator is actively verifying your academic transcripts and institutional credentials against university and council records.
                  </p>
                  {registration.adminVerification?.adminNotes && (
                    <div style={{ marginTop: '8px', fontSize: '0.85rem' }}>
                      <strong>Reviewer Note:</strong> {registration.adminVerification.adminNotes}
                    </div>
                  )}
                </div>
              </div>
            )}

            {registration?.status === 'Additional Documents Required' && (
              <div className={`${styles.statusBanner} ${styles.statusBannerAdditionalDocs}`}>
                <div className={styles.statusIcon}>⚠️</div>
                <div>
                  <h3 className={styles.statusTitle}>Application Status: Additional Documents Required</h3>
                  <p className={styles.statusDesc}>
                    The administrative review committee requires additional supporting documentation before approval can be granted.
                  </p>
                  {registration.adminVerification?.additionalDocsRequested &&
                    registration.adminVerification.additionalDocsRequested.length > 0 && (
                      <div style={{ marginTop: '10px' }}>
                        <strong>Requested Documents:</strong>
                        <ul style={{ margin: '6px 0 0 20px', padding: 0 }}>
                          {registration.adminVerification.additionalDocsRequested.map((reqDoc, idx) => (
                            <li key={idx} style={{ fontWeight: 600 }}>
                              {reqDoc}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  {registration.adminVerification?.adminNotes && (
                    <div style={{ marginTop: '8px', fontSize: '0.85rem' }}>
                      <strong>Admin Message:</strong> {registration.adminVerification.adminNotes}
                    </div>
                  )}

                  <div style={{ marginTop: '16px' }}>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => setCurrentStep(2)}
                    >
                      Upload Requested Documents (Step 2) →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {registration?.status === 'Verified' && (
              <div className={`${styles.statusBanner} ${styles.statusBannerVerified}`}>
                <div className={styles.statusIcon}>🎉</div>
                <div>
                  <h3 className={styles.statusTitle}>Application Status: Verified & Approved ✓</h3>
                  <p className={styles.statusDesc}>
                    Congratulations! Your qualifications have been verified and approved by ELARIS central administration. Official teaching and mentorship access has been unlocked on your account.
                  </p>
                  <div style={{ marginTop: '10px' }}>
                    <strong>Authorized Teaching & Mentoring Permissions:</strong>
                    <div className={styles.permissionsList}>
                      {(registration.adminVerification?.authorizedPermissions || [
                        'Classroom Instructor',
                        'Curriculum Creator',
                        'Subject Mentor',
                      ]).map((perm, idx) => (
                        <span key={idx} className={styles.permissionPill}>
                          ✓ {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div style={{ marginTop: '16px' }}>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => navigate('/teacher/dashboard')}
                    >
                      Go to Teacher Portal Dashboard →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {registration?.status === 'Rejected' && (
              <div className={`${styles.statusBanner} ${styles.statusBannerRejected}`}>
                <div className={styles.statusIcon}>✕</div>
                <div>
                  <h3 className={styles.statusTitle}>Application Status: Registration Rejected</h3>
                  <p className={styles.statusDesc}>
                    Your application could not be verified at this time based on the documentation submitted.
                  </p>
                  {registration.adminVerification?.rejectionReason && (
                    <div style={{ marginTop: '10px', fontSize: '0.9rem' }}>
                      <strong>Reason for Rejection:</strong> {registration.adminVerification.rejectionReason}
                    </div>
                  )}
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    style={{ marginTop: '14px' }}
                    onClick={() => setCurrentStep(1)}
                  >
                    Edit and Re-submit Application
                  </button>
                </div>
              </div>
            )}

            {/* Document Verification Audit Log */}
            <div style={{ marginTop: '24px' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#334155', marginBottom: '12px' }}>
                📄 Submitted Document Audit Log
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {documents
                  .filter((d) => d.fileUrl)
                  .map((doc) => (
                    <div
                      key={doc.docKey}
                      style={{
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{doc.docTitle}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {doc.originalFileName} &bull; {formatSize(doc.fileSize || 0)}
                        </div>
                      </div>
                      <div>
                        {doc.verificationStatus === 'approved' && (
                          <span className={styles.docStatusApproved}>✓ Approved by Admin</span>
                        )}
                        {doc.verificationStatus === 'rejected' && (
                          <span className={styles.docStatusRejected}>✕ Document Rejected</span>
                        )}
                        {(!doc.verificationStatus || doc.verificationStatus === 'pending') && (
                          <span className={styles.docStatusPending}>⏳ Verification In Progress</span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </>
    ) : (
      /* TEMPLATE 3: DEDICATED INTERN / TRAINEE VERIFICATION */
      <div className={styles.internContainer}>
        {/* INTERN INFORMATION BANNER */}
        <div className={styles.internBanner}>
          <div className={styles.internBannerTop}>
            <div className={styles.internBannerTitle}>
              <span>🧑‍🎓</span>
              <span>Intern / Trainee Information</span>
            </div>
            <div className={styles.internBadgesRow}>
              <span className={styles.internBadgeStipend}>No Stipend Provided</span>
              <span className={styles.internBadgeCert}>Internship Certificate</span>
            </div>
          </div>
          <p className={styles.internBannerText}>
            As an Intern / Trainee on ELARIS, no stipend will be provided. You will receive an Internship Certificate at the end of 3 to 6 months, based on your performance and student reviews.
          </p>
        </div>

        {/* 2-COLUMN LAYOUT */}
        <div className={styles.internLayout}>
          {/* LEFT MAIN COLUMN */}
          <div className={styles.internMainCol}>
            {/* STEP 1: SUBMIT PROFILE & DOCUMENTS */}
            {currentStep === 1 && (
              <>
                {/* CARD 1: PROFILE FIELDS */}
                <div className={styles.contentCard}>
                  <div className={styles.cardSectionHeader}>
                    <h2 className={styles.cardSectionTitle}>
                      <span>Step 1:</span>
                      <span>Intern / Trainee Profile</span>
                    </h2>
                    <p className={styles.cardSectionSubtitle}>
                      Provide your personal details, current collegiate enrollment, and internship duration preference.
                    </p>
                  </div>

                  {/* Photo row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '22px' }}>
                    <img
                      src={profile.profilePhoto || '/assets/student -icons.png.jpeg'}
                      alt={profile.fullName || 'Intern'}
                      style={{
                        width: '72px',
                        height: '72px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '3px solid #DDD6FE',
                        boxShadow: '0 4px 10px rgba(124, 58, 237, 0.15)',
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B' }}>
                        Profile Photo
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', marginBottom: '6px' }}>
                        Clear front face portrait photo (JPG, PNG)
                      </div>
                      <label
                        style={{
                          display: 'inline-block',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          background: '#EDE9FE',
                          color: '#6D28D9',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            if (e.target.files?.[0]) {
                              try {
                                const res = await teacherRegistrationService.uploadDocument(e.target.files[0]);
                                setProfile((prev) => ({ ...prev, profilePhoto: res.fileUrl }));
                              } catch (err) {
                                alert('Failed to upload profile photo.');
                              }
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Form Grid */}
                  <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Full Name <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={styles.input}
                        value={profile.fullName}
                        onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                        placeholder="Enter your full name"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Email Address <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="email"
                        className={styles.input}
                        value={profile.email}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        placeholder="college.email@institution.edu"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Mobile Number <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="tel"
                        className={styles.input}
                        value={profile.mobileNumber}
                        onChange={(e) => setProfile({ ...profile, mobileNumber: e.target.value })}
                        placeholder="+91 98765 43210"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Date of Birth <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="date"
                        className={styles.input}
                        value={profile.dateOfBirth?.substring(0, 10)}
                        onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                        required
                      />
                    </div>

                    <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                      <label className={styles.label}>
                        <span>Residential Address <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={styles.input}
                        value={profile.residentialAddress}
                        onChange={(e) => setProfile({ ...profile, residentialAddress: e.target.value })}
                        placeholder="Door / Flat No., Street, Locality"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Current Education <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={styles.input}
                        value={profile.currentEducation || ''}
                        onChange={(e) => setProfile({ ...profile, currentEducation: e.target.value })}
                        placeholder="e.g. B.Tech Computer Science / B.Sc Physics / BCA / M.Sc / B.Ed"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        <span>Current Year / Semester <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={styles.input}
                        value={profile.currentYearSemester || ''}
                        onChange={(e) => setProfile({ ...profile, currentYearSemester: e.target.value })}
                        placeholder="e.g. 3rd Year / 6th Semester"
                        required
                      />
                    </div>

                    <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                      <label className={styles.label}>
                        <span>College / Institution Name <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={styles.input}
                        value={profile.collegeInstitutionName || ''}
                        onChange={(e) => setProfile({ ...profile, collegeInstitutionName: e.target.value })}
                        placeholder="e.g. Government College of Technology, Coimbatore"
                        required
                      />
                    </div>

                    <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                      <label className={styles.label}>
                        <span>Preferred Internship Duration <span className={styles.requiredStar}>*</span></span>
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginTop: '6px' }}>
                        <div
                          onClick={() => setProfile({ ...profile, preferredInternshipDuration: '3 Months' })}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            border: profile.preferredInternshipDuration === '3 Months' ? '2px solid #7C3AED' : '1px solid #E2E8F0',
                            background: profile.preferredInternshipDuration === '3 Months' ? '#FAF5FF' : '#FFFFFF',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          <input
                            type="radio"
                            name="duration"
                            checked={profile.preferredInternshipDuration === '3 Months'}
                            onChange={() => setProfile({ ...profile, preferredInternshipDuration: '3 Months' })}
                            style={{ accentColor: '#7C3AED' }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: profile.preferredInternshipDuration === '3 Months' ? '#5B21B6' : '#1E293B' }}>
                              3 Months
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                              Core teaching &amp; mentorship tenure
                            </div>
                          </div>
                        </div>

                        <div
                          onClick={() => setProfile({ ...profile, preferredInternshipDuration: '6 Months' })}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            border: profile.preferredInternshipDuration === '6 Months' ? '2px solid #7C3AED' : '1px solid #E2E8F0',
                            background: profile.preferredInternshipDuration === '6 Months' ? '#FAF5FF' : '#FFFFFF',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          <input
                            type="radio"
                            name="duration"
                            checked={profile.preferredInternshipDuration === '6 Months'}
                            onChange={() => setProfile({ ...profile, preferredInternshipDuration: '6 Months' })}
                            style={{ accentColor: '#7C3AED' }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: profile.preferredInternshipDuration === '6 Months' ? '#5B21B6' : '#1E293B' }}>
                              6 Months
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                              Comprehensive extended tenure &amp; research
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CARD 2: REQUIRED DOCUMENTS (EXACT 3 UPLOAD CARDS) */}
                <div className={styles.contentCard} style={{ marginTop: '24px' }}>
                  <div className={styles.cardSectionHeader}>
                    <h2 className={styles.cardSectionTitle}>
                      <span>Documents:</span>
                      <span>Required Academic Documents (3 Cards)</span>
                    </h2>
                    <p className={styles.cardSectionSubtitle}>
                      Upload clear copies of your valid college identification and bonafide credentials.
                    </p>
                  </div>

                  <div className={styles.docGrid}>
                    {/* 1. College ID Card */}
                    {(() => {
                      const doc = documents.find((d) => d.docKey === 'college_id_card') || {
                        docKey: 'college_id_card',
                        docTitle: 'College ID Card',
                        description: 'Front side, valid and clear',
                        isRequired: true,
                        fileUrl: '',
                        originalFileName: '',
                        fileSize: 0,
                      };
                      return (
                        <div key="college_id_card" className={styles.docCard}>
                          <div className={styles.docCardHeader}>
                            <div>
                              <h3 className={styles.docTitle}>1. College ID Card</h3>
                              <div className={styles.docSubtitle}>Front side, valid and clear</div>
                            </div>
                            <span className={styles.requiredBadge}>Required *</span>
                          </div>

                          {doc.fileUrl ? (
                            <div className={styles.uploadedDocBox}>
                              <div className={styles.docFileInfo}>
                                <span className={styles.fileIcon}>📄</span>
                                <div className={styles.fileMeta}>
                                  <div className={styles.fileName}>{doc.originalFileName || 'college_id_card.pdf'}</div>
                                  <div className={styles.fileSize}>{formatSize(doc.fileSize || 0)} &bull; Uploaded</div>
                                </div>
                              </div>
                              <div className={styles.docActions}>
                                <button
                                  type="button"
                                  className={styles.replaceBtn}
                                  onClick={() => setPreviewDoc({ title: doc.docTitle, url: doc.fileUrl || '' })}
                                >
                                  Preview
                                </button>
                                <label className={styles.replaceBtn} style={{ cursor: 'pointer' }}>
                                  Replace
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    style={{ display: 'none' }}
                                    onChange={(e) => e.target.files?.[0] && handleFileUpload('college_id_card', e.target.files[0])}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className={styles.removeBtn}
                                  onClick={() => handleRemoveFile('college_id_card')}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className={styles.uploadDropzone}>
                              <input
                                type="file"
                                id="file_college_id_card"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className={styles.fileInputHidden}
                                onChange={(e) => e.target.files?.[0] && handleFileUpload('college_id_card', e.target.files[0])}
                              />
                              <label htmlFor="file_college_id_card" className={styles.dropzoneLabel}>
                                <span className={styles.uploadIcon}>📁</span>
                                <span className={styles.uploadPrompt}>
                                  {uploadingDocKey === 'college_id_card' ? 'Uploading document...' : 'Click to Browse or Drag File Here'}
                                </span>
                                <span className={styles.uploadLimit}>PDF, JPG, PNG &bull; Max 5 MB</span>
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* 2. Bonafide / Study Certificate */}
                    {(() => {
                      const doc = documents.find((d) => d.docKey === 'bonafide_certificate') || {
                        docKey: 'bonafide_certificate',
                        docTitle: 'Bonafide / Study Certificate',
                        description: 'Issued by college/institution, current academic year',
                        isRequired: true,
                        fileUrl: '',
                        originalFileName: '',
                        fileSize: 0,
                      };
                      return (
                        <div key="bonafide_certificate" className={styles.docCard}>
                          <div className={styles.docCardHeader}>
                            <div>
                              <h3 className={styles.docTitle}>2. Bonafide / Study Certificate</h3>
                              <div className={styles.docSubtitle}>Issued by college/institution, current academic year</div>
                            </div>
                            <span className={styles.requiredBadge}>Required *</span>
                          </div>

                          {doc.fileUrl ? (
                            <div className={styles.uploadedDocBox}>
                              <div className={styles.docFileInfo}>
                                <span className={styles.fileIcon}>📄</span>
                                <div className={styles.fileMeta}>
                                  <div className={styles.fileName}>{doc.originalFileName || 'bonafide_certificate.pdf'}</div>
                                  <div className={styles.fileSize}>{formatSize(doc.fileSize || 0)} &bull; Uploaded</div>
                                </div>
                              </div>
                              <div className={styles.docActions}>
                                <button
                                  type="button"
                                  className={styles.replaceBtn}
                                  onClick={() => setPreviewDoc({ title: doc.docTitle, url: doc.fileUrl || '' })}
                                >
                                  Preview
                                </button>
                                <label className={styles.replaceBtn} style={{ cursor: 'pointer' }}>
                                  Replace
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    style={{ display: 'none' }}
                                    onChange={(e) => e.target.files?.[0] && handleFileUpload('bonafide_certificate', e.target.files[0])}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className={styles.removeBtn}
                                  onClick={() => handleRemoveFile('bonafide_certificate')}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className={styles.uploadDropzone}>
                              <input
                                type="file"
                                id="file_bonafide_certificate"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className={styles.fileInputHidden}
                                onChange={(e) => e.target.files?.[0] && handleFileUpload('bonafide_certificate', e.target.files[0])}
                              />
                              <label htmlFor="file_bonafide_certificate" className={styles.dropzoneLabel}>
                                <span className={styles.uploadIcon}>📁</span>
                                <span className={styles.uploadPrompt}>
                                  {uploadingDocKey === 'bonafide_certificate' ? 'Uploading document...' : 'Click to Browse or Drag File Here'}
                                </span>
                                <span className={styles.uploadLimit}>PDF, JPG, PNG &bull; Max 5 MB</span>
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* 3. Other Supporting Document */}
                    {(() => {
                      const doc = documents.find((d) => d.docKey === 'supporting_document') || {
                        docKey: 'supporting_document',
                        docTitle: 'Other Supporting Document',
                        description: 'Registration proof, recommendation letter, transcript, or other relevant proof',
                        isRequired: false,
                        fileUrl: '',
                        originalFileName: '',
                        fileSize: 0,
                      };
                      return (
                        <div key="supporting_document" className={styles.docCard}>
                          <div className={styles.docCardHeader}>
                            <div>
                              <h3 className={styles.docTitle}>3. Other Supporting Document</h3>
                              <div className={styles.docSubtitle}>Registration proof, recommendation letter, transcript, etc.</div>
                            </div>
                            <span className={styles.optionalBadge}>Optional</span>
                          </div>

                          {doc.fileUrl ? (
                            <div className={styles.uploadedDocBox}>
                              <div className={styles.docFileInfo}>
                                <span className={styles.fileIcon}>📄</span>
                                <div className={styles.fileMeta}>
                                  <div className={styles.fileName}>{doc.originalFileName || 'supporting_document.pdf'}</div>
                                  <div className={styles.fileSize}>{formatSize(doc.fileSize || 0)} &bull; Uploaded</div>
                                </div>
                              </div>
                              <div className={styles.docActions}>
                                <button
                                  type="button"
                                  className={styles.replaceBtn}
                                  onClick={() => setPreviewDoc({ title: doc.docTitle, url: doc.fileUrl || '' })}
                                >
                                  Preview
                                </button>
                                <label className={styles.replaceBtn} style={{ cursor: 'pointer' }}>
                                  Replace
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    style={{ display: 'none' }}
                                    onChange={(e) => e.target.files?.[0] && handleFileUpload('supporting_document', e.target.files[0])}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className={styles.removeBtn}
                                  onClick={() => handleRemoveFile('supporting_document')}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className={styles.uploadDropzone}>
                              <input
                                type="file"
                                id="file_supporting_document"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className={styles.fileInputHidden}
                                onChange={(e) => e.target.files?.[0] && handleFileUpload('supporting_document', e.target.files[0])}
                              />
                              <label htmlFor="file_supporting_document" className={styles.dropzoneLabel}>
                                <span className={styles.uploadIcon}>📁</span>
                                <span className={styles.uploadPrompt}>
                                  {uploadingDocKey === 'supporting_document' ? 'Uploading document...' : 'Click to Browse or Drag File Here'}
                                </span>
                                <span className={styles.uploadLimit}>PDF, JPG, PNG &bull; Max 5 MB</span>
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* CARD 3: DECLARATION */}
                <div className={styles.contentCard} style={{ marginTop: '24px' }}>
                  <div className={styles.cardSectionHeader}>
                    <h2 className={styles.cardSectionTitle}>
                      <span>Declaration:</span>
                      <span>Applicant Undertaking</span>
                    </h2>
                  </div>

                  <div className={styles.declarationCard} style={{ marginTop: '0' }}>
                    <div className={styles.declarationText}>
                      &ldquo;I hereby declare that the information provided and the documents uploaded are true, valid and belong to me. I understand that any false information may lead to rejection or removal from ELARIS.&rdquo;
                    </div>
                    <label className={styles.declarationCheckboxRow}>
                      <input
                        type="checkbox"
                        className={styles.declarationCheckbox}
                        checked={declarationAccepted}
                        onChange={(e) => setDeclarationAccepted(e.target.checked)}
                      />
                      <span className={styles.declarationCheckboxLabel}>
                        I agree and confirm the above undertaking statement. <span className={styles.requiredStar}>*</span>
                      </span>
                    </label>
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className={styles.buttonRow} style={{ marginTop: '24px' }}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={handleSaveDraftInternTrainee}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : '💾 Save as Draft'}
                    </button>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={handleSubmitInternTrainee}
                      disabled={saving}
                    >
                      {saving ? 'Submitting...' : 'Submit for Verification →'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* STEP 2: REVIEW & SELECTION */}
            {currentStep === 2 && (
              <div className={styles.contentCard}>
                <div className={styles.cardSectionHeader}>
                  <h2 className={styles.cardSectionTitle}>
                    <span>Step 2:</span>
                    <span>Review &amp; Candidate Selection</span>
                  </h2>
                  <p className={styles.cardSectionSubtitle}>
                    Your application is under evaluation by the academic selection committee.
                  </p>
                </div>

                {/* Status notification */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderRadius: '12px',
                    background: registration?.status === 'Approved' ? '#ECFDF5' : '#FFFBEB',
                    border: registration?.status === 'Approved' ? '1px solid #A7F3D0' : '1px solid #FCD34D',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                  }}
                >
                  <span style={{ fontSize: '2rem' }}>{registration?.status === 'Approved' ? '🎉' : '⏳'}</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: registration?.status === 'Approved' ? '#065F46' : '#92400E' }}>
                      Application Status: {registration?.status || 'Pending Review'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: registration?.status === 'Approved' ? '#047857' : '#B45309', marginTop: '2px' }}>
                      {registration?.status === 'Approved'
                        ? 'Your intern application has been approved! You have been selected for the ELARIS teaching & mentorship program.'
                        : 'The Academic Review Panel is currently reviewing your college bonafide and credentials. Selection results will be notified shortly.'}
                    </div>
                  </div>
                </div>

                {/* Summary Details */}
                <div className={styles.reviewBox}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#334155', marginBottom: '14px' }}>
                    📋 Application Summary (ID: {registration?.registrationId || 'Pending'})
                  </h3>
                  <div className={styles.reviewGrid}>
                    <div className={styles.reviewItem}>
                      <div className={styles.reviewItemLabel}>Applicant Name</div>
                      <div className={styles.reviewItemValue}>{profile.fullName}</div>
                    </div>
                    <div className={styles.reviewItem}>
                      <div className={styles.reviewItemLabel}>College / Institution</div>
                      <div className={styles.reviewItemValue}>{profile.collegeInstitutionName}</div>
                    </div>
                    <div className={styles.reviewItem}>
                      <div className={styles.reviewItemLabel}>Current Education</div>
                      <div className={styles.reviewItemValue}>{profile.currentEducation}</div>
                    </div>
                    <div className={styles.reviewItem}>
                      <div className={styles.reviewItemLabel}>Year / Semester</div>
                      <div className={styles.reviewItemValue}>{profile.currentYearSemester}</div>
                    </div>
                    <div className={styles.reviewItem}>
                      <div className={styles.reviewItemLabel}>Internship Duration</div>
                      <div className={styles.reviewItemValue}>{profile.preferredInternshipDuration}</div>
                    </div>
                    <div className={styles.reviewItem}>
                      <div className={styles.reviewItemLabel}>Application Type</div>
                      <div className={styles.reviewItemValue}>Intern / Trainee</div>
                    </div>
                  </div>
                </div>

                {/* Documents Audit */}
                <div style={{ marginTop: '20px' }}>
                  <h4 style={{ fontSize: '0.86rem', fontWeight: 700, color: '#475569', marginBottom: '10px' }}>
                    Uploaded Verification Documents:
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {documents.filter((d) => d.fileUrl).map((d) => (
                      <div
                        key={d.docKey}
                        style={{
                          padding: '10px 14px',
                          background: '#F8FAFC',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{d.docTitle}</div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{d.originalFileName} &bull; {formatSize(d.fileSize || 0)}</div>
                        </div>
                        <button
                          type="button"
                          className={styles.replaceBtn}
                          onClick={() => setPreviewDoc({ title: d.docTitle, url: d.fileUrl || '' })}
                        >
                          View Document
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action button if approved */}
                {(registration?.status === 'Approved' || isStep2Done) && (
                  <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => setCurrentStep(3)}
                    >
                      Proceed to Internship Period (Step 3) →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: INTERNSHIP PERIOD (3-6 MONTHS) */}
            {currentStep === 3 && (
              <div className={styles.contentCard}>
                <div className={styles.cardSectionHeader}>
                  <h2 className={styles.cardSectionTitle}>
                    <span>Step 3:</span>
                    <span>Internship Period (3–6 Months)</span>
                  </h2>
                  <p className={styles.cardSectionSubtitle}>
                    Active internship tenure, mentor guidance, and performance tracking.
                  </p>
                </div>

                <div
                  style={{
                    padding: '16px 20px',
                    borderRadius: '12px',
                    background: '#FAF5FF',
                    border: '1px solid #E9D5FF',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#5B21B6' }}>
                        Tenure: {registration?.internshipDetails?.duration || profile.preferredInternshipDuration || '6 Months'} Internship
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#6D28D9', marginTop: '2px' }}>
                        Mentor: {registration?.internshipDetails?.mentorAssigned || 'Dr. M. Sangeetha (Senior Department Faculty)'}
                      </div>
                    </div>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '16px',
                        background: '#7C3AED',
                        color: '#FFFFFF',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                      }}
                    >
                      {registration?.internshipDetails?.internshipStatus || 'In Progress'}
                    </span>
                  </div>
                </div>

                {/* Milestones */}
                <div style={{ marginTop: '16px' }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#334155', marginBottom: '12px' }}>
                    🎯 Internship Milestones &amp; Responsibilities:
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ color: '#10B981', fontWeight: 800 }}>✓</span>
                      <span style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 600 }}>Phase 1: Faculty Orientation &amp; Samacheer / CBSE Curriculum Alignment</span>
                    </div>
                    <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ color: '#10B981', fontWeight: 800 }}>✓</span>
                      <span style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 600 }}>Phase 2: Live Student Doubt Clearing &amp; Teaching Practice Sessions</span>
                    </div>
                    <div style={{ padding: '12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ color: '#7C3AED', fontWeight: 800 }}>⏳</span>
                      <span style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 600 }}>Phase 3: Periodic Assessments, Student Reviews &amp; Final Evaluation</span>
                    </div>
                  </div>
                </div>

                {/* Performance Rating */}
                {registration?.internshipDetails?.performanceScore && (
                  <div style={{ marginTop: '20px', padding: '14px', background: '#ECFDF5', borderRadius: '8px', border: '1px solid #A7F3D0' }}>
                    <div style={{ fontWeight: 700, color: '#065F46', fontSize: '0.85rem' }}>
                      Performance Evaluation Score: {registration.internshipDetails.performanceScore} / 100
                    </div>
                    {registration.internshipDetails.studentFeedback && (
                      <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: '4px' }}>
                        Student Feedback: &ldquo;{registration.internshipDetails.studentFeedback}&rdquo;
                      </div>
                    )}
                  </div>
                )}

                {(isStep3Done || registration?.status === 'Internship Completed' || registration?.status === 'Certificate Issued') && (
                  <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => setCurrentStep(4)}
                    >
                      Proceed to Certificate Issuance (Step 4) →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: CERTIFICATE ISSUANCE */}
            {currentStep === 4 && (
              <div className={styles.contentCard}>
                <div className={styles.cardSectionHeader}>
                  <h2 className={styles.cardSectionTitle}>
                    <span>Step 4:</span>
                    <span>Certificate Issuance</span>
                  </h2>
                  <p className={styles.cardSectionSubtitle}>
                    Official verified ELARIS Internship Completion Certificate.
                  </p>
                </div>

                {/* Certificate Card */}
                <div
                  style={{
                    padding: '30px',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, #FAF5FF 0%, #EDE9FE 100%)',
                    border: '2px solid #C4B5FD',
                    textAlign: 'center',
                    position: 'relative',
                    boxShadow: '0 8px 24px rgba(124, 58, 237, 0.1)',
                  }}
                >
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📜</div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.1em', color: '#7C3AED', textTransform: 'uppercase' }}>
                    ELARIS Academic Foundation
                  </div>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#4C1D95', margin: '8px 0 14px' }}>
                    Certificate of Internship Completion
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#475569', maxWidth: '500px', margin: '0 auto 16px', lineHeight: 1.5 }}>
                    This is to certify that <strong>{profile.fullName}</strong> from <strong>{profile.collegeInstitutionName}</strong> has successfully completed the <strong>{profile.preferredInternshipDuration || '6 Months'}</strong> Teaching &amp; Mentorship Internship with distinction.
                  </p>

                  <div style={{ display: 'inline-flex', gap: '20px', padding: '10px 20px', background: '#FFFFFF', borderRadius: '10px', border: '1px solid #DDD6FE', fontSize: '0.78rem', color: '#4C1D95', fontWeight: 700, marginBottom: '20px' }}>
                    <span>Certificate ID: {registration?.internshipDetails?.certificateId || 'CERT-INT-ELARIS-2026'}</span>
                    <span>&bull;</span>
                    <span>Status: Verified &amp; Accredited ✓</span>
                  </div>

                  <div>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => alert(`Certificate ${registration?.internshipDetails?.certificateId || 'CERT-INT-ELARIS-2026'} downloaded successfully!`)}
                    >
                      📥 Download Internship Certificate (PDF)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR COLUMN */}
          <aside className={styles.internSideCol}>
            {/* Panel 1: Registration Type */}
            <div className={styles.sidePanel}>
              <div className={styles.sidePanelHeader}>
                <h3 className={styles.sidePanelTitle}>
                  <span>📌</span> Registration Type
                </h3>
              </div>
              <div className={styles.radioList}>
                <div
                  className={`${styles.radioItem} ${(templateType as string) === 'teaching_professional' ? styles.radioItemActive : ''}`}
                  onClick={() => handleTemplateSwitch('teaching_professional')}
                >
                  <input
                    type="radio"
                    name="registrationTypeSide"
                    checked={(templateType as string) === 'teaching_professional'}
                    readOnly
                  />
                  <span>B.Ed Qualified Teacher</span>
                </div>
                <div
                  className={`${styles.radioItem} ${(templateType as string) === 'other_degree_professional' ? styles.radioItemActive : ''}`}
                  onClick={() => handleTemplateSwitch('other_degree_professional')}
                >
                  <input
                    type="radio"
                    name="registrationTypeSide"
                    checked={(templateType as string) === 'other_degree_professional'}
                    readOnly
                  />
                  <span>Other Degree Teacher</span>
                </div>
                <div
                  className={`${styles.radioItem} ${(templateType as string) === 'intern_trainee' ? styles.radioItemActive : ''}`}
                  onClick={() => handleTemplateSwitch('intern_trainee')}
                >
                  <input
                    type="radio"
                    name="registrationTypeSide"
                    checked={(templateType as string) === 'intern_trainee'}
                    readOnly
                  />
                  <span>Intern / Trainee</span>
                </div>
              </div>
            </div>

            {/* Panel 2: Internship Process */}
            <div className={styles.sidePanel}>
              <div className={styles.sidePanelHeader}>
                <h3 className={styles.sidePanelTitle}>
                  <span>🚀</span> Internship Process
                </h3>
              </div>
              <div className={styles.processList}>
                <div
                  className={styles.processItem}
                  onClick={() => setCurrentStep(1)}
                  style={{ cursor: 'pointer' }}
                >
                  <div
                    className={`${styles.processNum} ${
                      isStep1Done ? styles.processNumDone : currentStep === 1 ? styles.processNumActive : ''
                    }`}
                  >
                    {isStep1Done ? '✓' : '1'}
                  </div>
                  <div className={styles.processText}>
                    <div style={{ fontWeight: currentStep === 1 ? 800 : 600 }}>1. Submit Profile &amp; Documents</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Personal info &amp; 3 credentials</div>
                  </div>
                </div>

                <div
                  className={styles.processItem}
                  onClick={() => (isStep1Done ? setCurrentStep(2) : null)}
                  style={{ cursor: isStep1Done ? 'pointer' : 'default' }}
                >
                  <div
                    className={`${styles.processNum} ${
                      isStep2Done ? styles.processNumDone : currentStep === 2 ? styles.processNumActive : ''
                    }`}
                  >
                    {isStep2Done ? '✓' : '2'}
                  </div>
                  <div className={styles.processText}>
                    <div style={{ fontWeight: currentStep === 2 ? 800 : 600 }}>2. Review &amp; Selection</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Academic evaluation &amp; candidate selection</div>
                  </div>
                </div>

                <div
                  className={styles.processItem}
                  onClick={() => (isStep2Done ? setCurrentStep(3) : null)}
                  style={{ cursor: isStep2Done ? 'pointer' : 'default' }}
                >
                  <div
                    className={`${styles.processNum} ${
                      isStep3Done ? styles.processNumDone : currentStep === 3 ? styles.processNumActive : ''
                    }`}
                  >
                    {isStep3Done ? '✓' : '3'}
                  </div>
                  <div className={styles.processText}>
                    <div style={{ fontWeight: currentStep === 3 ? 800 : 600 }}>3. Internship Period (3–6 Months)</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Mentorship, live classes &amp; tasks</div>
                  </div>
                </div>

                <div
                  className={styles.processItem}
                  onClick={() => (isStep3Done ? setCurrentStep(4) : null)}
                  style={{ cursor: isStep3Done ? 'pointer' : 'default' }}
                >
                  <div
                    className={`${styles.processNum} ${
                      isStep4Done ? styles.processNumDone : currentStep === 4 ? styles.processNumActive : ''
                    }`}
                  >
                    {isStep4Done ? '✓' : '4'}
                  </div>
                  <div className={styles.processText}>
                    <div style={{ fontWeight: currentStep === 4 ? 800 : 600 }}>4. Certificate Issuance</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Verified ELARIS completion certificate</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 3: Verification Status */}
            <div className={styles.sidePanel}>
              <div className={styles.sidePanelHeader}>
                <h3 className={styles.sidePanelTitle}>
                  <span>🛡️</span> Verification Status
                </h3>
              </div>
              <div className={styles.statusCard}>
                <div
                  className={styles.statusCardBadge}
                  style={{
                    background:
                      registration?.status === 'Approved' || registration?.status === 'Verified' || registration?.status === 'Certificate Issued'
                        ? '#D1FAE5'
                        : registration?.status === 'Pending Review' || registration?.status === 'Under Review'
                        ? '#FEF3C7'
                        : registration?.status === 'Internship In Progress'
                        ? '#EDE9FE'
                        : registration?.status === 'Rejected'
                        ? '#FEE2E2'
                        : '#F1F5F9',
                    color:
                      registration?.status === 'Approved' || registration?.status === 'Verified' || registration?.status === 'Certificate Issued'
                        ? '#065F46'
                        : registration?.status === 'Pending Review' || registration?.status === 'Under Review'
                        ? '#92400E'
                        : registration?.status === 'Internship In Progress'
                        ? '#5B21B6'
                        : registration?.status === 'Rejected'
                        ? '#991B1B'
                        : '#475569',
                  }}
                >
                  {registration?.status || 'Draft'}
                </div>
                <div className={styles.statusCardDesc}>
                  {registration?.status === 'Pending Review'
                    ? 'Your application is awaiting central review by ELARIS academic administration.'
                    : registration?.status === 'Under Review'
                    ? 'Application credentials and college bonafide are currently being scrutinized.'
                    : registration?.status === 'Approved'
                    ? 'Your internship application has been approved! Onboarding details assigned.'
                    : registration?.status === 'Internship In Progress'
                    ? 'Internship is active. Complete assigned teaching and mentorship milestones.'
                    : registration?.status === 'Internship Completed'
                    ? 'Internship completed with student reviews. Certificate queued for issuance.'
                    : registration?.status === 'Certificate Issued'
                    ? 'Your official ELARIS Internship Certificate is issued and ready for download.'
                    : registration?.status === 'Additional Documents Required'
                    ? 'Additional verification documents requested by reviewer.'
                    : registration?.status === 'Rejected'
                    ? 'Application could not be approved based on submitted credentials.'
                    : 'Complete the form and submit your profile & documents for verification review.'}
                </div>
                {registration?.registrationId && (
                  <div style={{ marginTop: '10px', fontSize: '0.72rem', color: '#64748B' }}>
                    Ref ID: <code>{registration.registrationId}</code>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    )}

    {/* DOCUMENT PREVIEW MODAL */}
    {previewDoc && (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
        }}
        onClick={() => setPreviewDoc(null)}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '16px',
            maxWidth: '800px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#FAF5FF',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1rem', color: '#4C1D95', fontWeight: 700 }}>
              📄 {previewDoc.title}
            </h3>
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              style={{
                border: 'none',
                background: 'none',
                fontSize: '1.25rem',
                cursor: 'pointer',
                color: '#64748B',
              }}
            >
              ✕
            </button>
          </div>
          <div style={{ padding: '20px', flex: 1, overflow: 'auto', textAlign: 'center', minHeight: '300px' }}>
            {previewDoc.url.toLowerCase().endsWith('.pdf') ? (
              <iframe
                src={resolveBackendUrl(previewDoc.url)}
                title={previewDoc.title}
                style={{ width: '100%', height: '500px', border: 'none', borderRadius: '8px' }}
              />
            ) : (
              <img
                src={resolveBackendUrl(previewDoc.url)}
                alt={previewDoc.title}
                style={{ maxWidth: '100%', maxHeight: '500px', objectFit: 'contain', borderRadius: '8px' }}
              />
            )}
          </div>
          <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <a
              href={resolveBackendUrl(previewDoc.url)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: '#7C3AED',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              Open in New Tab ↗
            </a>
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: '#F1F5F9',
                color: '#475569',
                border: 'none',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    )}
  </main>
</div>
);
};
