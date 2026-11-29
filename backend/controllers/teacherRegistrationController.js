const TeacherRegistration = require('../models/TeacherRegistration');
const User = require('../models/User');

// Helper to determine required documents for Template 1
function getTemplate1DocRequirements(category) {
  const reqDocs = [
    {
      docKey: 'teaching_qualification_cert',
      docTitle: `${category} Certificate / Relevant Teaching Credential`,
      category: 'required_qualification',
      isRequired: true,
    },
    {
      docKey: 'degree_certificate',
      docTitle: 'Undergraduate / Basic Degree Certificate',
      category: 'required_qualification',
      isRequired: true,
    },
    {
      docKey: 'academic_marksheets',
      docTitle: 'Consolidated / Semester Academic Mark Sheets',
      category: 'required_qualification',
      isRequired: true,
    },
  ];

  if (['B.Ed Qualified Teacher', 'D.El.Ed / D.T.Ed Qualified Teacher', 'Special Education Teacher'].includes(category)) {
    reqDocs.push({
      docKey: 'teacher_training_cert',
      docTitle: 'Teacher Training / Practicum Completion Certificate',
      category: 'required_qualification',
      isRequired: true,
    });
  }

  // Additional optional professional certificates
  const addDocs = [
    {
      docKey: 'ctet_certificate',
      docTitle: 'Central Teacher Eligibility Test (CTET) Certificate',
      category: 'additional_professional',
      isRequired: false,
    },
    {
      docKey: 'state_tet_certificate',
      docTitle: 'State TET Certificate (TNTET / Equivalent)',
      category: 'additional_professional',
      isRequired: false,
    },
    {
      docKey: 'special_ed_rci_registration',
      docTitle: 'Rehabilitation Council of India (RCI) Registration Proof',
      category: 'additional_professional',
      isRequired: category === 'Special Education Teacher',
    },
    {
      docKey: 'subject_specific_cert',
      docTitle: 'Subject-Specific Teaching / Olympiad Certifications',
      category: 'additional_professional',
      isRequired: false,
    },
    {
      docKey: 'professional_dev_cert',
      docTitle: 'Continuous Professional Development (CPD) / Workshop Certificates',
      category: 'additional_professional',
      isRequired: false,
    },
    {
      docKey: 'teaching_experience_cert',
      docTitle: 'Previous School / Institutional Teaching Experience Certificate',
      category: 'employment_experience',
      isRequired: false,
    },
    {
      docKey: 'current_employment_proof',
      docTitle: 'Current Employment Offer Letter / Service Proof',
      category: 'employment_experience',
      isRequired: false,
    },
    {
      docKey: 'institution_id_card',
      docTitle: 'School / Institution Faculty ID Card',
      category: 'employment_experience',
      isRequired: false,
    },
  ];

  return [...reqDocs, ...addDocs];
}

// Helper to determine required documents for Template 2 (Other Degree Professionals)
function getTemplate2DocRequirements(category) {
  const isDiploma = category === 'Polytechnic / Diploma Holder';
  const isPostgraduate = category === 'Postgraduate Professional';
  const isStudent = category === 'Currently Studying / Student';

  const docs = [];

  if (isDiploma) {
    docs.push(
      {
        docKey: 'diploma_certificate',
        docTitle: 'State Board Polytechnic / Diploma Certificate',
        category: 'diploma_specific',
        isRequired: true,
      },
      {
        docKey: 'diploma_marksheets',
        docTitle: 'All Semester Mark Sheets (Diploma)',
        category: 'diploma_specific',
        isRequired: true,
      },
      {
        docKey: 'institution_registration_proof',
        docTitle: 'Institution / Directorate Registration Proof',
        category: 'diploma_specific',
        isRequired: false,
      }
    );
  } else if (isPostgraduate) {
    docs.push(
      {
        docKey: 'ug_degree_certificate',
        docTitle: 'Undergraduate (UG) Degree Certificate',
        category: 'postgraduate_specific',
        isRequired: true,
      },
      {
        docKey: 'pg_degree_certificate',
        docTitle: 'Postgraduate (PG) Degree Certificate',
        category: 'postgraduate_specific',
        isRequired: true,
      },
      {
        docKey: 'academic_marksheets',
        docTitle: 'Consolidated Academic Mark Sheets',
        category: 'postgraduate_specific',
        isRequired: true,
      }
    );
  } else if (isStudent) {
    docs.push(
      {
        docKey: 'prev_qualification_cert',
        docTitle: 'Previous Completed Qualification Certificate',
        category: 'student_specific',
        isRequired: true,
      },
      {
        docKey: 'current_bonafide_student_id',
        docTitle: 'Current College Bonafide Certificate / Student ID',
        category: 'student_specific',
        isRequired: true,
      },
      {
        docKey: 'current_enrollment_proof',
        docTitle: 'Current Academic Year Enrollment Proof',
        category: 'student_specific',
        isRequired: true,
      }
    );
  } else {
    // Normal Graduate / Professional / Industry Expert
    docs.push(
      {
        docKey: 'highest_degree_certificate',
        docTitle: 'Highest Completed Degree Certificate (B.E., B.Tech, B.Sc, M.B.B.S, LL.B, etc.)',
        category: 'mandatory_academic',
        isRequired: true,
      },
      {
        docKey: 'academic_marksheets',
        docTitle: 'Consolidated Mark Sheet or Final Semester Mark Sheets',
        category: 'mandatory_academic',
        isRequired: true,
      },
      {
        docKey: 'college_id_proof',
        docTitle: 'University / College Identification or Registration Proof',
        category: 'mandatory_academic',
        isRequired: false,
      }
    );
  }

  // Additional professional documents
  docs.push(
    {
      docKey: 'industry_certification',
      docTitle: 'Industry / Professional Certifications (AWS, Cisco, Bar Council, Medical Council, etc.)',
      category: 'professional_additional',
      isRequired: false,
    },
    {
      docKey: 'technical_certification',
      docTitle: 'Technical Skill Certifications / Badges',
      category: 'professional_additional',
      isRequired: false,
    },
    {
      docKey: 'work_experience_certificate',
      docTitle: 'Company / Corporate Work Experience Certificate',
      category: 'professional_additional',
      isRequired: false,
    },
    {
      docKey: 'internship_certificate',
      docTitle: 'Internship Completion Certificate',
      category: 'professional_additional',
      isRequired: false,
    },
    {
      docKey: 'portfolio_project_proof',
      docTitle: 'Portfolio / GitHub / Research Publications / Patent Proof',
      category: 'professional_additional',
      isRequired: false,
    },
    {
      docKey: 'skill_development_cert',
      docTitle: 'Skill Development & Training Certificates',
      category: 'professional_additional',
      isRequired: false,
    }
  );

  return docs;
}

// Helper to determine required documents for Template 3 (Intern Trainee Verification)
function getTemplate3DocRequirements() {
  return [
    {
      docKey: 'college_id_card',
      docTitle: 'College ID Card',
      category: 'student_specific',
      isRequired: true,
      description: 'Front side, valid and clear copy of college student ID card (PDF, JPG, PNG <= 5MB)',
    },
    {
      docKey: 'bonafide_certificate',
      docTitle: 'Bonafide / Study Certificate',
      category: 'student_specific',
      isRequired: true,
      description: 'Issued by college or institution relating to current academic year (PDF, JPG, PNG <= 5MB)',
    },
    {
      docKey: 'supporting_document',
      docTitle: 'Other Supporting Document',
      category: 'professional_additional',
      isRequired: false,
      description: 'Registration proof, recommendation letter, academic transcript, or other relevant proof (PDF, JPG, PNG <= 5MB)',
    },
  ];
}

// ─────────────────────────────────────────────────────────────
// CONTROLLER ACTIONS
// ─────────────────────────────────────────────────────────────

/**
 * Get registration for logged-in user or by registrationId / email
 */
exports.getMyRegistration = async (req, res) => {
  try {
    const userId = req.user?.userId || req.headers['x-user-id'];
    const email = req.user?.email || req.query.email;
    const registrationId = req.query.registrationId;

    let registration = null;

    if (registrationId) {
      registration = await TeacherRegistration.findOne({ registrationId });
    } else if (userId) {
      registration = await TeacherRegistration.findOne({ userId }).sort({ updatedAt: -1 });
    }

    if (!registration && email) {
      registration = await TeacherRegistration.findOne({ 'teacherProfile.email': email.toLowerCase() }).sort({ updatedAt: -1 });
    }

    if (!registration) {
      return res.json({
        success: true,
        exists: false,
        registration: null,
      });
    }

    res.json({
      success: true,
      exists: true,
      registration,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch registration: ' + err.message });
  }
};

/**
 * Save Step Progress (Step 1, Step 2, Step 3)
 */
exports.saveStep = async (req, res) => {
  try {
    const {
      registrationId,
      templateType,
      registrationCategory,
      step,
      teacherProfile,
      teachingInfo,
      documents,
      declaration,
    } = req.body;

    const userId = req.user?.userId || req.headers['x-user-id'] || '';
    const email = teacherProfile?.email || req.user?.email || '';

    let reg = null;
    if (registrationId) {
      reg = await TeacherRegistration.findOne({ registrationId });
    }

    if (!reg && email) {
      reg = await TeacherRegistration.findOne({ 'teacherProfile.email': email.toLowerCase() });
    }

    const newId = registrationId || `TR-${Date.now()}`;

    if (!reg) {
      reg = new TeacherRegistration({
        registrationId: newId,
        userId: userId || `tch-pending-${Date.now()}`,
        templateType: templateType || 'teaching_professional',
        registrationCategory: registrationCategory || 'B.Ed Qualified Teacher',
        status: 'Draft',
        currentStep: step || 1,
        stepsCompleted: { step1: false, step2: false, step3: false, step4: false },
        teacherProfile: teacherProfile || {},
        teachingInfo: teachingInfo || {},
        documents: documents || [],
      });
    }

    // Update according to step
    const stepNum = Number(step) || 1;

    if (templateType) reg.templateType = templateType;
    if (registrationCategory) reg.registrationCategory = registrationCategory;

    if (stepNum === 1) {
      reg.teacherProfile = {
        ...reg.teacherProfile.toObject(),
        ...teacherProfile,
      };
      if (teachingInfo) {
        reg.teachingInfo = {
          ...reg.teachingInfo.toObject(),
          ...teachingInfo,
        };
      }
      if (Array.isArray(documents) && documents.length > 0) {
        reg.documents = documents;
      }
      if (declaration) {
        reg.declaration = {
          accepted: Boolean(declaration.accepted),
          declarationText: declaration.declarationText || reg.declaration.declarationText,
          acceptedAt: declaration.accepted ? new Date() : null,
        };
        if (declaration.accepted) {
          reg.stepsCompleted.step3 = true;
        }
      }
      reg.stepsCompleted.step1 = true;
      if (reg.templateType !== 'intern_trainee') {
        reg.currentStep = Math.max(reg.currentStep, 2);
      }
    } else if (stepNum === 2) {
      if (Array.isArray(documents)) {
        reg.documents = documents;
      }
      if (teachingInfo) {
        reg.teachingInfo = {
          ...reg.teachingInfo.toObject(),
          ...teachingInfo,
        };
      }
      reg.stepsCompleted.step2 = true;
      reg.currentStep = Math.max(reg.currentStep, 3);
    } else if (stepNum === 3) {
      if (declaration) {
        reg.declaration = {
          accepted: Boolean(declaration.accepted),
          declarationText: declaration.declarationText || reg.declaration.declarationText,
          acceptedAt: declaration.accepted ? new Date() : null,
        };
        if (declaration.accepted) {
          reg.stepsCompleted.step3 = true;
        }
      }
    }

    if (reg.status === 'Draft' && reg.stepsCompleted.step1) {
      reg.status = 'Draft';
    }

    await reg.save();

    res.json({
      success: true,
      message: `Step ${stepNum} saved successfully.`,
      registration: reg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save step: ' + err.message });
  }
};

/**
 * Submit Registration for Admin Review (Transitions to 'Pending Review')
 */
exports.submitRegistration = async (req, res) => {
  try {
    const { registrationId } = req.body;
    const reg = await TeacherRegistration.findOne({ registrationId });

    if (!reg) {
      return res.status(404).json({ error: 'Registration application not found.' });
    }

    if (!reg.declaration?.accepted) {
      return res.status(400).json({ error: 'You must accept the mandatory verification declaration before submitting.' });
    }

    // Verify required profile fields
    const p = reg.teacherProfile;
    if (!p.fullName || !p.email || !p.mobileNumber) {
      return res.status(400).json({ error: 'Please complete all required profile fields in Step 1.' });
    }

    // Check mandatory documents
    let expectedDocs = [];
    if (reg.templateType === 'intern_trainee') {
      expectedDocs = getTemplate3DocRequirements();
    } else if (reg.templateType === 'teaching_professional') {
      expectedDocs = getTemplate1DocRequirements(reg.registrationCategory);
    } else {
      expectedDocs = getTemplate2DocRequirements(reg.registrationCategory);
    }

    const requiredKeys = expectedDocs.filter((d) => d.isRequired).map((d) => d.docKey);
    const uploadedKeys = (reg.documents || []).filter((d) => Boolean(d.fileUrl)).map((d) => d.docKey);

    const missingRequired = requiredKeys.filter((k) => !uploadedKeys.includes(k));
    if (missingRequired.length > 0) {
      return res.status(400).json({
        error: `Please upload all mandatory documents before submission: ${missingRequired.join(', ')}`,
      });
    }

    if (reg.templateType === 'intern_trainee') {
      // Step 1 complete, advances to Step 2 (Review & Selection)
      reg.stepsCompleted.step1 = true;
      reg.stepsCompleted.step2 = false;
      reg.stepsCompleted.step3 = false;
      reg.stepsCompleted.step4 = false;
      reg.status = 'Pending Review';
      reg.currentStep = 2;
    } else {
      // Mark steps 1, 2, 3 as complete and transition status
      reg.stepsCompleted.step1 = true;
      reg.stepsCompleted.step2 = true;
      reg.stepsCompleted.step3 = true;
      reg.stepsCompleted.step4 = false; // Step 4 is Admin Approval
      reg.status = 'Pending Review';
      reg.currentStep = 4;
    }

    await reg.save();

    // Check or update associated User record status to pending verification
    if (reg.teacherProfile.email) {
      const user = await User.findOne({ email: reg.teacherProfile.email.toLowerCase() });
      if (user) {
        user.verificationStatus = 'pending';
        await user.save();
      }
    }

    res.json({
      success: true,
      message: 'Application successfully submitted for administrative verification and review.',
      registration: reg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit application: ' + err.message });
  }
};

/**
 * Admin: Get All Teacher Registrations
 */
exports.getRegistrations = async (req, res) => {
  try {
    const { templateType, status, search } = req.query;
    const query = {};

    if (templateType && templateType !== 'ALL') {
      query.templateType = templateType;
    }

    if (status && status !== 'ALL') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { 'teacherProfile.fullName': { $regex: search, $options: 'i' } },
        { 'teacherProfile.email': { $regex: search, $options: 'i' } },
        { registrationId: { $regex: search, $options: 'i' } },
        { registrationCategory: { $regex: search, $options: 'i' } },
      ];
    }

    const registrations = await TeacherRegistration.find(query).sort({ updatedAt: -1 });

    const stats = {
      total: registrations.length,
      teachingProfessionalCount: registrations.filter((r) => r.templateType === 'teaching_professional').length,
      otherDegreeCount: registrations.filter((r) => r.templateType === 'other_degree_professional').length,
      internTraineeCount: registrations.filter((r) => r.templateType === 'intern_trainee').length,
      pendingReview: registrations.filter((r) => r.status === 'Pending Review' || r.status === 'Under Review').length,
      underVerification: registrations.filter((r) => r.status === 'Under Verification').length,
      additionalDocsRequired: registrations.filter((r) => r.status === 'Additional Documents Required').length,
      verified: registrations.filter((r) => r.status === 'Verified' || r.status === 'Approved').length,
      rejected: registrations.filter((r) => r.status === 'Rejected').length,
      internshipInProgress: registrations.filter((r) => r.status === 'Internship In Progress').length,
      internshipCompleted: registrations.filter((r) => r.status === 'Internship Completed').length,
      certificateIssued: registrations.filter((r) => r.status === 'Certificate Issued').length,
    };

    res.json({
      success: true,
      stats,
      registrations,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve registrations: ' + err.message });
  }
};

/**
 * Admin: Get Single Registration Details
 */
exports.getRegistrationById = async (req, res) => {
  try {
    const { id } = req.params;
    const reg = await TeacherRegistration.findOne({ registrationId: id });

    if (!reg) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    res.json({
      success: true,
      registration: reg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get registration details: ' + err.message });
  }
};

/**
 * Admin: Update Individual Document Status (Approve / Reject single doc)
 */
exports.adminUpdateDocStatus = async (req, res) => {
  try {
    const { id, docKey } = req.params;
    const { status, rejectionReason } = req.body;

    const reg = await TeacherRegistration.findOne({ registrationId: id });
    if (!reg) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    const doc = reg.documents.find((d) => d.docKey === docKey);
    if (!doc) {
      return res.status(404).json({ error: `Document with key '${docKey}' not found.` });
    }

    doc.verificationStatus = status; // 'approved' | 'rejected' | 'pending'
    doc.rejectionReason = rejectionReason || '';
    doc.verifiedAt = new Date();
    doc.verifiedBy = req.user?.name || 'Administrator';

    await reg.save();

    res.json({
      success: true,
      message: `Document '${doc.docTitle}' marked as ${status}.`,
      registration: reg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update document status: ' + err.message });
  }
};

/**
 * Admin: Request Additional Documents
 */
exports.adminRequestAdditionalDocs = async (req, res) => {
  try {
    const { id } = req.params;
    const { requestedDocs, adminNotes } = req.body;

    const reg = await TeacherRegistration.findOne({ registrationId: id });
    if (!reg) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    reg.status = 'Additional Documents Required';
    reg.stepsCompleted.step4 = false;
    reg.adminVerification.reviewedBy = req.user?.name || 'Administrator';
    reg.adminVerification.reviewedAt = new Date();
    reg.adminVerification.adminNotes = adminNotes || '';

    if (Array.isArray(requestedDocs)) {
      reg.adminVerification.additionalDocsRequested = requestedDocs;
    }

    await reg.save();

    res.json({
      success: true,
      message: 'Additional documents requested from applicant.',
      registration: reg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to request additional documents: ' + err.message });
  }
};

/**
 * Admin: Final Verification Decision (Approve / Reject / Under Verification)
 */
exports.adminSetStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason, adminNotes, authorizedPermissions } = req.body;

    const validStatuses = [
      'Under Verification',
      'Under Review',
      'Verified',
      'Approved',
      'Rejected',
      'Additional Documents Required',
      'Internship In Progress',
      'Internship Completed',
      'Certificate Issued',
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const reg = await TeacherRegistration.findOne({ registrationId: id });
    if (!reg) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    reg.status = status;
    reg.adminVerification.reviewedBy = req.user?.name || 'Administrator';
    reg.adminVerification.reviewedAt = new Date();
    if (adminNotes) reg.adminVerification.adminNotes = adminNotes;

    // Intern Trainee Lifecycle handling
    if (reg.templateType === 'intern_trainee') {
      if (status === 'Approved') {
        reg.stepsCompleted.step2 = true;
        reg.currentStep = 3;
        reg.internshipDetails.internshipStatus = 'In Progress';
        reg.internshipDetails.startDate = req.body.startDate || new Date();
        const start = new Date(reg.internshipDetails.startDate);
        const months = reg.teacherProfile.preferredInternshipDuration === '6 Months' ? 6 : 3;
        reg.internshipDetails.expectedEndDate = new Date(start.setMonth(start.getMonth() + months));
        if (req.body.mentorAssigned) reg.internshipDetails.mentorAssigned = req.body.mentorAssigned;
        reg.adminVerification.authorizedPermissions = authorizedPermissions || [
          'Intern Trainee',
          'Doubt Clearing Assistant',
          'Study Material Preparation',
        ];
      } else if (status === 'Internship In Progress') {
        reg.stepsCompleted.step2 = true;
        reg.currentStep = 3;
        reg.internshipDetails.internshipStatus = 'In Progress';
      } else if (status === 'Internship Completed') {
        reg.stepsCompleted.step2 = true;
        reg.stepsCompleted.step3 = true;
        reg.currentStep = 4;
        reg.internshipDetails.internshipStatus = 'Completed';
        reg.internshipDetails.actualEndDate = new Date();
        if (req.body.performanceScore) reg.internshipDetails.performanceScore = req.body.performanceScore;
        if (req.body.studentFeedback) reg.internshipDetails.studentFeedback = req.body.studentFeedback;
      } else if (status === 'Certificate Issued') {
        reg.stepsCompleted.step2 = true;
        reg.stepsCompleted.step3 = true;
        reg.stepsCompleted.step4 = true;
        reg.currentStep = 4;
        reg.internshipDetails.internshipStatus = 'Completed';
        reg.internshipDetails.certificateIssued = true;
        reg.internshipDetails.certificateId = req.body.certificateId || ('CERT-INT-' + Date.now().toString(36).toUpperCase());
        reg.internshipDetails.certificateIssuedAt = new Date();
      }
    }

    if (status === 'Verified') {
      reg.stepsCompleted.step4 = true;
      reg.adminVerification.rejectionReason = '';

      // Default permissions based on template if none passed
      let permissions = authorizedPermissions;
      if (!permissions || !permissions.length) {
        if (reg.templateType === 'teaching_professional') {
          permissions = [
            'Classroom Instructor',
            'Curriculum Creator',
            'Assessment Evaluator',
            'Tutor Mentor',
            'Full Public Classroom Access',
          ];
        } else {
          permissions = [
            'Subject Mentor',
            'Guest Lecturer',
            'Practical Lab Guide',
            'Specialized Electives',
            'Industry Insights Host',
          ];
        }
      }
      reg.adminVerification.authorizedPermissions = permissions;

      // Update or create linked user
      const email = reg.teacherProfile.email.toLowerCase();
      let user = await User.findOne({ email });

      if (user) {
        user.role = 'teacher';
        user.status = 'active';
        user.verificationStatus = 'verified';
        user.qualifications = reg.registrationCategory;
        user.teachingExperience = reg.teacherProfile.teachingExperience || reg.teacherProfile.yearsOfWorkExperience || 'Verified Professional';
        user.department = reg.teacherProfile.teachingSubject || reg.teacherProfile.degreeSpecialization || 'Education';
        user.permissions = permissions;
        await user.save();
        reg.userId = user.userId;
      }
    } else if (status === 'Rejected') {
      reg.stepsCompleted.step4 = false;
      reg.adminVerification.rejectionReason = rejectionReason || 'Qualifications or documentation did not meet institutional standards.';

      const email = reg.teacherProfile.email.toLowerCase();
      const user = await User.findOne({ email });
      if (user) {
        user.verificationStatus = 'rejected';
        await user.save();
      }
    } else {
      reg.stepsCompleted.step4 = false;
    }

    await reg.save();

    res.json({
      success: true,
      message: `Registration status updated to '${status}'.`,
      registration: reg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update registration status: ' + err.message });
  }
};

/**
 * Get Dynamic Requirements Schema for a selected category
 */
exports.getCategoryRequirements = (req, res) => {
  const { templateType, category } = req.query;

  let docs = [];
  let defaultCat = category;

  if (templateType === 'intern_trainee') {
    defaultCat = 'Intern / Trainee';
    docs = getTemplate3DocRequirements();
  } else if (templateType === 'teaching_professional') {
    defaultCat = category || 'B.Ed Qualified Teacher';
    docs = getTemplate1DocRequirements(defaultCat);
  } else {
    defaultCat = category || 'Engineering Graduate';
    docs = getTemplate2DocRequirements(defaultCat);
  }

  res.json({
    success: true,
    templateType: templateType || 'teaching_professional',
    category: defaultCat,
    documents: docs,
  });
};
