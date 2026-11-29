import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { bplService } from '../../services/bplService';
import { BplStatusRecord, BplDocMeta } from '../../types';
import styles from './BplVerificationModal.module.css';

interface BplVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRecord?: BplStatusRecord | null;
  onApplicationUpdated?: (updatedRecord: BplStatusRecord) => void;
}

const TN_DISTRICTS = [
  'Coimbatore', 'Chennai', 'Madurai', 'Salem', 'Tiruchirappalli',
  'Tiruppur', 'Erode', 'Vellore', 'Thanjavur', 'Dindigul',
  'Kanchipuram', 'Cuddalore', 'Tirunelveli', 'Thoothukudi', 'Sivaganga'
];

const STATES = [
  'Tamil Nadu', 'Karnataka', 'Kerala', 'Andhra Pradesh', 'Telangana',
  'Maharashtra', 'Delhi', 'Uttar Pradesh', 'West Bengal', 'Rajasthan'
];

const maskCardNumber = (cardNum: string): string => {
  if (!cardNum) return '••••••••••••';
  const trimmed = cardNum.trim();
  const parts = trimmed.split('-');
  if (parts.length >= 2) {
    const prefix = parts.slice(0, -1).join('-');
    const last = parts[parts.length - 1];
    return `${prefix}-••••••-${last.slice(-3)}`;
  }
  if (trimmed.length <= 6) return '••••' + trimmed.slice(-3);
  return `${trimmed.slice(0, 6)}-••••••-${trimmed.slice(-3)}`;
};

export const BplVerificationModal: React.FC<BplVerificationModalProps> = ({
  isOpen,
  onClose,
  currentRecord,
  onApplicationUpdated,
}) => {
  // Modal active step: 1 (Upload/Form), 2 (Verify BPL Status / Submission), 3 (Free Access Activated)
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [bplRecord, setBplRecord] = useState<BplStatusRecord | null>(currentRecord || null);

  // Form State
  const [studentName, setStudentName] = useState<string>('Janu Shree L.S');
  const [cardholderName, setCardholderName] = useState<string>('');
  const [bplCardNumber, setBplCardNumber] = useState<string>('');
  const [rationState, setRationState] = useState<string>('Tamil Nadu');
  const [rationDistrict, setRationDistrict] = useState<string>('Coimbatore');
  const [relationshipWithCardholder, setRelationshipWithCardholder] = useState<string>('Daughter');
  const [uploadedDoc, setUploadedDoc] = useState<BplDocMeta | null>(null);

  // Alternative Proof / Assistance Option
  const [alternativeProofRequested, setAlternativeProofRequested] = useState<boolean>(false);
  const [alternativeProofReason, setAlternativeProofReason] = useState<string>('');

  // UI States
  const [loading, setLoading] = useState<boolean>(true);
  const [savingStep, setSavingStep] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadingDoc, setUploadingDoc] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  // Automatically scroll modal body to top when step changes
  useEffect(() => {
    if (modalBodyRef.current) {
      modalBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeStep]);

  // Load existing application from MongoDB on open
  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    setErrorMessage(null);
    setSuccessBanner(null);

    bplService
      .getMyApplication()
      .then((res) => {
        const rec = res?.record || currentRecord;
        if (rec) {
          setBplRecord(rec);
          hydrateFromRecord(rec);
        } else {
          // Clean initial state: Step 1 Active, Steps 2 & 3 Locked
          setActiveStep(1);
          setCompletedSteps([]);
          setUploadedDoc(null);
          setCardholderName('');
          setBplCardNumber('');
        }
      })
      .catch(() => {
        if (currentRecord) {
          setBplRecord(currentRecord);
          hydrateFromRecord(currentRecord);
        } else {
          setActiveStep(1);
          setCompletedSteps([]);
        }
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  const hydrateFromRecord = (rec: BplStatusRecord) => {
    if (rec.studentName) setStudentName(rec.studentName);
    if (rec.cardholderName) setCardholderName(rec.cardholderName);
    if (rec.bplCardNumber) setBplCardNumber(rec.bplCardNumber);
    if (rec.rationState) setRationState(rec.rationState);
    if (rec.rationDistrict) setRationDistrict(rec.rationDistrict);
    if (rec.relationshipWithCardholder) setRelationshipWithCardholder(rec.relationshipWithCardholder);

    // Document hydration
    if (rec.files?.rationCardFront) {
      setUploadedDoc(rec.files.rationCardFront);
    } else if (rec.files?.rationCard) {
      setUploadedDoc({
        name: rec.files.rationCard.name || 'Ration_Card_BPL.jpg',
        fileUrl: rec.files.rationCard.fileUrl || '/uploads/bpl/placeholder.jpg',
        fileSize: rec.files.rationCard.fileSize || '1.4 MB',
        type: rec.files.rationCard.type || 'image/jpeg',
      });
    }

    // Step state calculation strictly based on real MongoDB status
    const isApproved = rec.isVerified || rec.status === 'verified' || rec.status === 'approved';
    const isPending = rec.status === 'pending' || rec.status === 'under_review';
    const isRejected = rec.status === 'rejected';
    const isMoreInfo = rec.status === 'more_information_required';

    if (isApproved) {
      setActiveStep(3);
      setCompletedSteps([1, 2, 3]);
    } else if (isPending) {
      setActiveStep(2);
      setCompletedSteps([1, 2]); // Step 1 and Step 2 submission completed
    } else if (isRejected || isMoreInfo) {
      setActiveStep(2);
      setCompletedSteps([1]);
    } else if (rec.completedSteps?.includes(1)) {
      setActiveStep(2);
      setCompletedSteps([1]);
    } else {
      setActiveStep(1);
      setCompletedSteps([]);
    }
  };

  if (!isOpen) return null;

  // File validation helper (Supported: JPG, JPEG, PNG, PDF <= 5MB)
  const validateFile = (file: File): string | null => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    const validExts = ['.jpg', '.jpeg', '.png', '.pdf'];
    const hasValidExt = validExts.some((ext) => file.name.toLowerCase().endsWith(ext));

    if (!validTypes.includes(file.type) && !hasValidExt) {
      return `Invalid file format for "${file.name}". Only JPG, PNG, and PDF files are supported.`;
    }
    if (file.size > 5 * 1024 * 1024) {
      return `File "${file.name}" exceeds 5 MB size limit. Please select a smaller document.`;
    }
    return null;
  };

  // Upload document handler
  const handleDocUpload = async (file: File) => {
    const err = validateFile(file);
    if (err) {
      setErrorMessage(err);
      return;
    }

    try {
      setUploadingDoc(true);
      setErrorMessage(null);

      const res = await bplService.uploadSingle(file);
      if (res?.success && res?.file) {
        setUploadedDoc(res.file);
        setSuccessBanner(`Document "${file.name}" uploaded successfully.`);
        setTimeout(() => setSuccessBanner(null), 3000);
      } else {
        throw new Error('Upload response unconfirmed');
      }
    } catch {
      // Fallback local preview
      const localDoc: BplDocMeta = {
        name: file.name,
        fileUrl: URL.createObjectURL(file),
        fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        type: file.type || 'image/jpeg',
        uploadedAt: new Date().toISOString(),
      };
      setUploadedDoc(localDoc);
      setSuccessBanner(`Document "${file.name}" staged successfully.`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleDocUpload(e.dataTransfer.files[0]);
    }
  };

  // STEP 1 VALIDATION & ADVANCEMENT
  const handleCompleteStep1 = async () => {
    setErrorMessage(null);

    // Mandatory document check (unless alternative assistance requested)
    if (!uploadedDoc && !alternativeProofRequested) {
      setErrorMessage('Please upload a valid photo or scan of your family Ration Card / BPL Card (JPG, PNG, PDF <= 5MB).');
      return;
    }
    if (!studentName.trim()) {
      setErrorMessage("Student's full name is required.");
      return;
    }
    if (!cardholderName.trim()) {
      setErrorMessage("Ration card holder's name is required.");
      return;
    }
    if (!bplCardNumber.trim()) {
      setErrorMessage("Ration card number is required.");
      return;
    }
    if (!rationState.trim()) {
      setErrorMessage("State is required.");
      return;
    }
    if (!rationDistrict.trim()) {
      setErrorMessage("District is required.");
      return;
    }
    if (!relationshipWithCardholder.trim()) {
      setErrorMessage("Relationship with ration card holder is required.");
      return;
    }

    try {
      setSavingStep(true);

      const payload = {
        rationCardFront: uploadedDoc,
        studentName: studentName.trim(),
        cardholderName: cardholderName.trim(),
        bplCardNumber: bplCardNumber.trim(),
        rationState: rationState.trim(),
        rationDistrict: rationDistrict.trim(),
        relationshipWithCardholder: relationshipWithCardholder.trim(),
        alternativeProofRequested,
        alternativeProofReason: alternativeProofRequested ? alternativeProofReason.trim() : '',
      };

      const res = await bplService.saveStep(1, payload);
      if (res?.success) {
        setBplRecord(res.record);
        setCompletedSteps([1]);
        setActiveStep(2);
        if (onApplicationUpdated && res.record) {
          onApplicationUpdated(res.record);
        }
      } else {
        setErrorMessage(res?.message || 'Failed to save Step 1 details.');
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.error || 'Validation failed. Please verify all required fields.');
    } finally {
      setSavingStep(false);
    }
  };

  // STEP 2 SUBMISSION
  const handleSubmitForVerification = async () => {
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const payload = {
        studentName: studentName.trim(),
        cardholderName: cardholderName.trim(),
        bplCardNumber: bplCardNumber.trim(),
        rationState: rationState.trim(),
        rationDistrict: rationDistrict.trim(),
        relationshipWithCardholder: relationshipWithCardholder.trim(),
        rationCardFront: uploadedDoc,
        alternativeProofRequested,
        alternativeProofReason: alternativeProofRequested ? alternativeProofReason.trim() : '',
      };

      const res = await bplService.submitApplication(payload);
      if (res?.success && res?.record) {
        setBplRecord(res.record);
        setCompletedSteps([1, 2]);
        setSuccessBanner('Application submitted successfully! Your application reference ID is ' + res.record.applicationId);
        if (onApplicationUpdated) {
          onApplicationUpdated(res.record);
        }
      } else {
        setErrorMessage(res?.message || 'Failed to submit application.');
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.error || 'Failed to submit application. Please check your connectivity.');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset to fresh application
  const handleStartFresh = async () => {
    setLoading(true);
    try {
      await bplService.resetApplication();
      setActiveStep(1);
      setCompletedSteps([]);
      setBplRecord(null);
      setUploadedDoc(null);
      setCardholderName('');
      setBplCardNumber('');
      setSuccessBanner('Application reset. All fields are ready for manual entry.');
      setTimeout(() => setSuccessBanner(null), 3000);
      if (onApplicationUpdated) {
        onApplicationUpdated({
          studentId: 'usr-student-001',
          studentName: 'Janu Shree L.S',
          isVerified: false,
          hasUploadedDocuments: false,
          status: 'not_submitted',
          rationCardVerified: false,
          incomeVerified: false,
          annualIncome: null,
          uploadedAt: null,
        });
      }
    } catch {
      setActiveStep(1);
    } finally {
      setLoading(false);
    }
  };

  // Status definitions
  const isApproved = bplRecord?.isVerified || bplRecord?.status === 'verified' || bplRecord?.status === 'approved';
  const isPending = bplRecord?.status === 'pending' || bplRecord?.status === 'under_review';
  const isRejected = bplRecord?.status === 'rejected';
  const isMoreInfo = bplRecord?.status === 'more_information_required';
  const isSubmitted = isPending || isApproved || isRejected || isMoreInfo || (bplRecord?.applicationId && bplRecord?.status !== 'draft');

  const getHeaderStatusBadge = () => {
    if (isApproved) {
      return <span className={`${styles.headerStatusBadge} ${styles.badgeVerified}`}>Verified ✓</span>;
    }
    if (isPending) {
      return <span className={`${styles.headerStatusBadge} ${styles.badgePending}`}>Pending Verification</span>;
    }
    if (isRejected) {
      return <span className={`${styles.headerStatusBadge} ${styles.badgeRejected}`}>Rejected ✕</span>;
    }
    if (isMoreInfo) {
      return <span className={`${styles.headerStatusBadge} ${styles.badgeResubmit}`}>Additional Info Required</span>;
    }
    if (completedSteps.includes(1)) {
      return <span className={`${styles.headerStatusBadge} ${styles.badgeInProgress}`}>Step 1 Completed</span>;
    }
    if (uploadedDoc) {
      return <span className={`${styles.headerStatusBadge} ${styles.badgeDocUploaded}`}>Document Uploaded</span>;
    }
    return <span className={`${styles.headerStatusBadge} ${styles.badgeNotStarted}`}>Not Started</span>;
  };

  const modalContent = (
    <div className={styles.portalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Sticky Gradient Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIconBox}>🪪</div>
            <div>
              <h3 className={styles.headerTitle}>BPL Free Access Verification</h3>
              <p className={styles.headerSubtitle}>
                Verify your Below Poverty Line (BPL) status to unlock 100% free educational resources, live classes, and continuous assessments.
              </p>
            </div>
          </div>
          <div className={styles.headerRight}>
            {getHeaderStatusBadge()}
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              title="Close Verification"
              aria-label="Close"
            >
              &times;
            </button>
          </div>
        </div>

        {/* 3-Step Horizontal Stepper Bar */}
        <div className={styles.stepperBar}>
          {/* STEP 1 */}
          <div
            className={`${styles.stepItem} ${
              activeStep === 1
                ? styles.stepActive
                : completedSteps.includes(1)
                ? styles.stepCompleted
                : ''
            }`}
            onClick={() => {
              // Allow navigating back to Step 1 to edit
              if (!isApproved) {
                setActiveStep(1);
                setErrorMessage(null);
              }
            }}
          >
            <div className={styles.stepCircle}>
              {completedSteps.includes(1) ? '✓' : '1'}
            </div>
            <span className={styles.stepLabel}>Upload Documents</span>
          </div>

          <div
            className={`${styles.stepConnectingLine} ${
              completedSteps.includes(1) ? styles.lineActive : ''
            }`}
          />

          {/* STEP 2 */}
          <div
            className={`${styles.stepItem} ${
              activeStep === 2
                ? styles.stepActive
                : completedSteps.includes(2)
                ? styles.stepCompleted
                : ''
            }`}
            onClick={() => {
              if (completedSteps.includes(1) && !isApproved) {
                setActiveStep(2);
                setErrorMessage(null);
              }
            }}
          >
            <div className={styles.stepCircle}>
              {completedSteps.includes(2) ? '✓' : '2'}
            </div>
            <span className={styles.stepLabel}>Verify Eligibility</span>
          </div>

          <div
            className={`${styles.stepConnectingLine} ${
              completedSteps.includes(2) ? styles.lineActive : ''
            }`}
          />

          {/* STEP 3 */}
          <div
            className={`${styles.stepItem} ${
              activeStep === 3
                ? styles.stepActive
                : isApproved
                ? styles.stepCompleted
                : ''
            }`}
            onClick={() => {
              if (isApproved) {
                setActiveStep(3);
                setErrorMessage(null);
              }
            }}
          >
            <div className={styles.stepCircle}>
              {isApproved ? '✓' : '3'}
            </div>
            <span className={styles.stepLabel}>Access Activated</span>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div ref={modalBodyRef} className={styles.modalBody}>
          {/* Global Alert Banners */}
          {errorMessage && (
            <div className={styles.errorBanner}>
              <span>⚠️</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {successBanner && (
            <div className={styles.successBanner}>
              <span>✓</span>
              <span>{successBanner}</span>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              STEP 1: UPLOAD BPL ELIGIBILITY PROOF & STUDENT DETAILS
              ───────────────────────────────────────────────────────────── */}
          {activeStep === 1 && (
            <div>
              <div className={styles.stepIntro}>
                <h4 className={styles.stepHeading}>
                  <span>Step 1:</span> Upload Required Documents
                </h4>
                <p className={styles.stepDescription}>
                  Upload clear photos or scans of your family Ration Card / BPL Card and enter the required details.
                </p>
              </div>

              {/* Upload Card */}
              <div className={styles.docUploadCard}>
                <div className={styles.cardHeader}>
                  <span className={styles.cardIcon}>🪪</span>
                  <div>
                    <h5 className={styles.cardTitle}>
                      Ration Card / BPL Card Document <span style={{ color: '#DC2626' }}>*</span>
                    </h5>
                    <p className={styles.cardSub}>Supported formats: JPG, PNG, PDF (Max 5 MB)</p>
                  </div>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".jpg,.jpeg,.png,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleDocUpload(e.target.files[0]);
                    }
                  }}
                />

                {uploadedDoc ? (
                  <div className={styles.filePreviewBlock}>
                    <div className={styles.previewLeft}>
                      <span className={styles.previewFileIcon}>
                        {uploadedDoc.name?.endsWith('.pdf') ? '📑' : '🖼️'}
                      </span>
                      <div className={styles.previewInfo}>
                        <div className={styles.previewName}>{uploadedDoc.name}</div>
                        <div className={styles.previewMeta}>
                          <span>{uploadedDoc.fileSize || '1.4 MB'}</span>
                          <span>&bull;</span>
                          <span className={styles.uploadSuccessPill}>
                            ✓ Selected
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className={styles.previewActions}>
                      <button
                        type="button"
                        className={styles.replaceBtn}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingDoc}
                      >
                        🔄 Replace
                      </button>
                      <button
                        type="button"
                        className={styles.removeBtn}
                        onClick={() => setUploadedDoc(null)}
                      >
                        🗑 Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={styles.dropArea}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span className={styles.cloudIcon}>☁️</span>
                    <div className={styles.dropPrompt}>
                      <span>Click to Upload</span> or Drag & Drop Ration Card
                    </div>
                    <div className={styles.dropFormats}>
                      Supported: JPG, PNG, PDF (Max 5 MB)
                    </div>
                    {uploadingDoc && (
                      <div style={{ marginTop: '8px', color: '#7C18D4', fontWeight: 700, fontSize: '0.82rem' }}>
                        Uploading and validating document...
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Form Fields Grid */}
              <div className={styles.formGrid2}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Student's Full Name <span className={styles.formLabelRequired}>*</span>
                  </label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Janu Shree L.S"
                  />
                  <span className={styles.formHelper}>Prefilled from your authenticated profile</span>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Ration Card Holder's Name <span className={styles.formLabelRequired}>*</span>
                  </label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="e.g. Shanmugam L"
                  />
                  <span className={styles.formHelper}>Primary cardholder name printed on ration card</span>
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Ration Card Number <span className={styles.formLabelRequired}>*</span>
                  </label>
                  <input
                    type="text"
                    className={styles.formInput}
                    value={bplCardNumber}
                    onChange={(e) => setBplCardNumber(e.target.value)}
                    placeholder="e.g. TN-AAY-3382910"
                  />
                  <span className={styles.formHelper}>Official state card number</span>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Relationship with Card Holder <span className={styles.formLabelRequired}>*</span>
                  </label>
                  <select
                    className={styles.formSelect}
                    value={relationshipWithCardholder}
                    onChange={(e) => setRelationshipWithCardholder(e.target.value)}
                  >
                    <option value="Daughter">Daughter</option>
                    <option value="Son">Son</option>
                    <option value="Self">Self (Student is Cardholder)</option>
                    <option value="Dependent">Dependent Family Member</option>
                    <option value="Grandchild">Grandchild</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    State <span className={styles.formLabelRequired}>*</span>
                  </label>
                  <select
                    className={styles.formSelect}
                    value={rationState}
                    onChange={(e) => setRationState(e.target.value)}
                  >
                    {STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    District <span className={styles.formLabelRequired}>*</span>
                  </label>
                  <select
                    className={styles.formSelect}
                    value={rationDistrict}
                    onChange={(e) => setRationDistrict(e.target.value)}
                  >
                    {TN_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Alternative Proof / Assistance Option */}
              <div className={styles.alternativeAssistCard}>
                <div
                  className={styles.alternativeAssistHeader}
                  onClick={() => setAlternativeProofRequested(!alternativeProofRequested)}
                >
                  <input
                    type="checkbox"
                    className={styles.alternativeCheckbox}
                    checked={alternativeProofRequested}
                    onChange={(e) => setAlternativeProofRequested(e.target.checked)}
                  />
                  <span className={styles.alternativeAssistText}>
                    Cannot provide a standard Ration Card? Request alternative proof or assistance.
                  </span>
                </div>
                {alternativeProofRequested && (
                  <textarea
                    className={styles.formTextarea}
                    rows={2}
                    placeholder="Describe your situation or alternative document (e.g., Village Revenue Officer certificate, BPL register entry)..."
                    value={alternativeProofReason}
                    onChange={(e) => setAlternativeProofReason(e.target.value)}
                  />
                )}
              </div>

              {/* Action Footer */}
              <div className={styles.actionFooter}>
                <button type="button" className={styles.cancelBtn} onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.submitBtn}
                  onClick={handleCompleteStep1}
                  disabled={savingStep || (!uploadedDoc && !alternativeProofRequested)}
                >
                  {savingStep ? 'Validating & Saving...' : 'Continue to Step 2 →'}
                </button>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              STEP 2: VERIFY BPL STATUS (REVIEW & SUBMISSION)
              ───────────────────────────────────────────────────────────── */}
          {activeStep === 2 && (
            <div>
              <div className={styles.stepIntro}>
                <h4 className={styles.stepHeading}>
                  <span>Step 2:</span> Verify Eligibility
                </h4>
                <p className={styles.stepDescription}>
                  {isSubmitted
                    ? 'Your application has been received and is waiting for administrator verification.'
                    : 'Please review your details before submitting your BPL eligibility application.'}
                </p>
              </div>

              {/* Review Card */}
              <div className={styles.reviewBox}>
                <div className={styles.reviewBoxHeader}>
                  <div>
                    <span className={styles.reviewAppIdLabel}>Application Reference:</span>
                    <span className={styles.reviewAppIdValue}>
                      {bplRecord?.applicationId || 'DRAFT-REVIEW'}
                    </span>
                  </div>
                  <div>
                    {isPending ? (
                      <span className={`${styles.headerStatusBadge} ${styles.badgePending}`}>
                        ⏳ Pending Verification
                      </span>
                    ) : isRejected ? (
                      <span className={`${styles.headerStatusBadge} ${styles.badgeRejected}`}>
                        ❌ Rejected
                      </span>
                    ) : isMoreInfo ? (
                      <span className={`${styles.headerStatusBadge} ${styles.badgeResubmit}`}>
                        ⚠️ Additional Info Required
                      </span>
                    ) : (
                      <span className={`${styles.headerStatusBadge} ${styles.badgeInProgress}`}>
                        Ready for Submission
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Grid */}
                <div className={styles.reviewGrid}>
                  <div className={styles.reviewItem}>
                    <div className={styles.reviewLabel}>Student Full Name</div>
                    <div className={styles.reviewValue}>{studentName}</div>
                  </div>
                  <div className={styles.reviewItem}>
                    <div className={styles.reviewLabel}>Ration Card Number</div>
                    <div className={`${styles.reviewValue} ${styles.maskedNumber}`}>
                      {maskCardNumber(bplCardNumber)}
                    </div>
                  </div>
                  <div className={styles.reviewItem}>
                    <div className={styles.reviewLabel}>Cardholder Name</div>
                    <div className={styles.reviewValue}>{cardholderName}</div>
                  </div>
                  <div className={styles.reviewItem}>
                    <div className={styles.reviewLabel}>State & District</div>
                    <div className={styles.reviewValue}>{rationDistrict}, {rationState}</div>
                  </div>
                  <div className={styles.reviewItem}>
                    <div className={styles.reviewLabel}>Relationship with Cardholder</div>
                    <div className={styles.reviewValue}>{relationshipWithCardholder}</div>
                  </div>
                  <div className={styles.reviewItem}>
                    <div className={styles.reviewLabel}>Uploaded Document Proof</div>
                    <div className={styles.reviewValue}>
                      📎 {uploadedDoc?.name || 'Ration_Card_BPL.jpg'}
                    </div>
                  </div>
                </div>

                {/* If submitted: show institutional review checklist */}
                {isSubmitted && (
                  <div className={styles.checklistSection}>
                    <div className={styles.checklistHeading}>
                      <span>📋</span>
                      <span>Institutional Verification Checklist</span>
                    </div>
                    <ul className={styles.checkList}>
                      <li className={styles.checkRow}>
                        <div className={styles.checkRowLeft}>
                          <span className={bplRecord?.rationCardVerified ? styles.checkDotVerified : styles.checkDotPending}>
                            {bplRecord?.rationCardVerified ? '✓' : '⏱'}
                          </span>
                          <span>Ration Card Document Review</span>
                        </div>
                        <span className={styles.checkStatusText} style={{ color: bplRecord?.rationCardVerified ? '#059669' : '#D97706' }}>
                          {bplRecord?.rationCardVerified ? 'Verified' : 'In Admin Review Queue'}
                        </span>
                      </li>
                      <li className={styles.checkRow}>
                        <div className={styles.checkRowLeft}>
                          <span className={styles.checkDotPending}>⏱</span>
                          <span>Identity & Eligibility Verification</span>
                        </div>
                        <span className={styles.checkStatusText} style={{ color: '#D97706' }}>
                          In Admin Review Queue
                        </span>
                      </li>
                      <li className={styles.checkRow}>
                        <div className={styles.checkRowLeft}>
                          <span className={styles.checkDotPending}>⏱</span>
                          <span>Admin Approval Decision</span>
                        </div>
                        <span className={styles.checkStatusText} style={{ color: '#7C18D4' }}>
                          Awaiting Admin Action
                        </span>
                      </li>
                    </ul>
                  </div>
                )}

                {/* Notice Banner */}
                {isPending && (
                  <div className={styles.infoBanner}>
                    <span style={{ fontSize: '1.2rem' }}>ℹ️</span>
                    <div>
                      <strong>Submission Completed:</strong> Your BPL application has been submitted successfully and is waiting for administrator verification. You will receive an in-app notification once an administrator reviews and approves your application.
                    </div>
                  </div>
                )}

                {isRejected && (
                  <div className={styles.rejectedNoticeBox}>
                    <div className={styles.rejectedHeader}>Application Not Approved</div>
                    <p className={styles.rejectedReasonText}>
                      <strong>Reason:</strong> {bplRecord?.rejectionReason || 'Submitted document scan was illegible or did not match government records.'}
                    </p>
                    <button
                      type="button"
                      className={styles.backBtn}
                      onClick={() => setActiveStep(1)}
                      style={{ color: '#DC2626', borderColor: '#FECACA' }}
                    >
                      🔄 Update & Resubmit Application
                    </button>
                  </div>
                )}

                {isMoreInfo && (
                  <div className={styles.rejectedNoticeBox} style={{ background: '#FFF7ED', borderColor: '#FED7AA' }}>
                    <div className={styles.rejectedHeader} style={{ color: '#C2410C' }}>
                      Additional Information Requested
                    </div>
                    <p className={styles.rejectedReasonText} style={{ color: '#9A3412' }}>
                      <strong>Admin Note:</strong> {bplRecord?.requestedDocuments || 'Please upload a clearer scan of the ration card.'}
                    </p>
                    <button
                      type="button"
                      className={styles.backBtn}
                      onClick={() => setActiveStep(1)}
                      style={{ color: '#EA580C', borderColor: '#FED7AA' }}
                    >
                      📤 Update & Re-upload Document
                    </button>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className={styles.actionFooter}>
                {!isSubmitted ? (
                  <>
                    <button
                      type="button"
                      className={styles.backBtn}
                      onClick={() => setActiveStep(1)}
                    >
                      &larr; Back to Edit Details
                    </button>
                    <button
                      type="button"
                      className={styles.submitBtn}
                      onClick={handleSubmitForVerification}
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting Application...' : 'Submit for Verification →'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={styles.cancelBtn}
                      onClick={handleStartFresh}
                    >
                      Start Fresh Application
                    </button>
                    <button
                      type="button"
                      className={styles.submitBtn}
                      onClick={onClose}
                    >
                      Close (Return to Dashboard)
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              STEP 3: ACCESS ACTIVATED (SUCCESS - APPROVED BY ADMIN)
              ───────────────────────────────────────────────────────────── */}
          {activeStep === 3 && (
            <div className={styles.successCard}>
              <div className={styles.successBadgeWrap}>✓</div>
              <h4 className={styles.successTitle}>BPL Verified Successfully!</h4>
              <p className={styles.successSubtitle}>
                Your BPL eligibility application has been approved by the Administration. Your eligible free educational benefits are now active.
              </p>

              {/* Metadata Card */}
              <div className={styles.verifiedDetailsRow}>
                <div className={styles.verifiedDetailItem}>
                  <strong>Ref ID:</strong> {bplRecord?.applicationId || 'BPL-APP-2026-19008'}
                </div>
                <div className={styles.verifiedDetailItem}>
                  <strong>Status:</strong> Verified ✓
                </div>
                <div className={styles.verifiedDetailItem}>
                  <strong>Ration Card:</strong> {maskCardNumber(bplCardNumber || bplRecord?.bplCardNumber || 'TN-AAY-3382910')}
                </div>
                <div className={styles.verifiedDetailItem}>
                  <strong>Verified Date:</strong>{' '}
                  {bplRecord?.verifiedAt
                    ? new Date(bplRecord.verifiedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '26 Nov 2026'}
                </div>
                <div className={styles.verifiedDetailItem}>
                  <strong>Verified By:</strong> {bplRecord?.verifiedByName || 'Dr. S. Sundaresan (Admin)'}
                </div>
              </div>

              {/* 5 Genuine Eligible Benefits */}
              <div className={styles.benefitsGrid}>
                <div className={styles.benefitCard}>
                  <span className={styles.benefitIcon}>📚</span>
                  <div>
                    <h5 className={styles.benefitTitle}>Full Curriculum E-Books Access</h5>
                    <p className={styles.benefitDesc}>
                      Zero-cost access to all engineering textbooks, question banks, and lab manuals.
                    </p>
                  </div>
                </div>

                <div className={styles.benefitCard}>
                  <span className={styles.benefitIcon}>📲</span>
                  <div>
                    <h5 className={styles.benefitTitle}>Offline Learning Mode Enabled</h5>
                    <p className={styles.benefitDesc}>
                      Download course syllabi, laboratory guides, and notes for offline revision.
                    </p>
                  </div>
                </div>

                <div className={styles.benefitCard}>
                  <span className={styles.benefitIcon}>🏫</span>
                  <div>
                    <h5 className={styles.benefitTitle}>Free Public & Peer Classrooms</h5>
                    <p className={styles.benefitDesc}>
                      Unrestricted access to live study rooms, doubt clarification, and peer labs.
                    </p>
                  </div>
                </div>

                <div className={styles.benefitCard}>
                  <span className={styles.benefitIcon}>🎓</span>
                  <div>
                    <h5 className={styles.benefitTitle}>Priority Scheme & Scholarship Aid</h5>
                    <p className={styles.benefitDesc}>
                      Direct endorsement for Pragati, Saksham, and government welfare programs.
                    </p>
                  </div>
                </div>

                <div className={styles.benefitCard}>
                  <span className={styles.benefitIcon}>🤝</span>
                  <div>
                    <h5 className={styles.benefitTitle}>Direct Peer Tutor Mentorship</h5>
                    <p className={styles.benefitDesc}>
                      1-on-1 academic mentoring from senior peer tutors at zero cost.
                    </p>
                  </div>
                </div>
              </div>

              {/* Continue Button */}
              <div className={styles.actionFooter} style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className={styles.submitBtn}
                  onClick={onClose}
                  style={{ padding: '12px 36px', fontSize: '1rem' }}
                >
                  Continue to Student Dashboard &rarr;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? ReactDOM.createPortal(modalContent, document.body)
    : modalContent;
};

export default BplVerificationModal;
