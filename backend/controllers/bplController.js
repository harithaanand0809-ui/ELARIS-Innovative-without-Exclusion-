const fs = require('fs');
const path = require('path');
const BplRecord = require('../models/BplRecord');
const User = require('../models/User');

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads/bpl');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Helper to determine student identifier from request
const resolveStudentId = (req) => {
  if (req.user) {
    return req.user.studentId || req.user.userId || req.user.id || req.user._id?.toString();
  }
  return req.headers['x-user-id'] || req.headers['x-student-id'] || 'usr-student-001';
};

// GET /api/bpl/my-application
exports.getMyApplication = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    let record = await BplRecord.findOne({ studentId });

    if (!record && req.user?.email) {
      record = await BplRecord.findOne({ studentEmail: req.user.email });
    }

    if (!record) {
      return res.json({
        success: true,
        hasApplication: false,
        status: 'not_submitted',
        completedSteps: [],
        draftStep: 1,
        record: null,
      });
    }

    res.json({
      success: true,
      hasApplication: record.status !== 'not_submitted',
      status: record.status,
      completedSteps: record.completedSteps || [],
      draftStep: record.draftStep || 1,
      record,
    });
  } catch (err) {
    console.error('[BPL Controller] getMyApplication error:', err);
    res.status(500).json({ error: 'Database error fetching BPL application.' });
  }
};

// GET /api/bpl/status
exports.getBplStatus = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    let record = await BplRecord.findOne({ studentId });

    if (!record && req.user?.email) {
      record = await BplRecord.findOne({ studentEmail: req.user.email });
    }

    if (!record || record.status === 'not_submitted') {
      return res.json({
        studentId,
        studentName: req.user?.name || '',
        isVerified: false,
        hasUploadedDocuments: false,
        status: 'not_submitted',
        completedSteps: [],
        draftStep: 1,
      });
    }

    res.json({
      applicationId: record.applicationId,
      studentId: record.studentId,
      studentName: record.studentName,
      status: record.status,
      isVerified: record.isVerified,
      hasUploadedDocuments: record.hasUploadedDocuments,
      annualFamilyIncome: record.annualFamilyIncome,
      completedSteps: record.completedSteps || [],
      draftStep: record.draftStep || 1,
      submittedAt: record.submittedAt,
      verifiedAt: record.verifiedAt,
      rejectionReason: record.rejectionReason,
      requestedDocuments: record.requestedDocuments,
      record,
    });
  } catch (err) {
    console.error('[BPL Controller] getBplStatus error:', err);
    res.status(500).json({ error: 'Database error fetching BPL status.' });
  }
};

// GET /api/bpl/benefits
exports.getBenefits = async (req, res) => {
  try {
    const benefits = [
      {
        id: 'benefit-books',
        icon: '📚',
        title: 'Full Curriculum E-Books Access',
        description: 'Complete zero-cost access to all departmental engineering and science textbooks.',
        active: true,
      },
      {
        id: 'benefit-offline',
        icon: '📲',
        title: 'Offline Learning Mode Enabled',
        description: 'Download lectures, notes, and curriculum materials for offline revision without data.',
        active: true,
      },
      {
        id: 'benefit-classroom',
        icon: '🏫',
        title: 'Free Public & Peer Classrooms',
        description: 'Unrestricted entry into live study rooms, problem-solving workshops, and lab sessions.',
        active: true,
      },
      {
        id: 'benefit-scholarship',
        icon: '🎓',
        title: 'Priority Scheme & Scholarship Assistance',
        description: 'Automatic institutional endorsement for Pragati, Saksham, and welfare grants.',
        active: true,
      },
      {
        id: 'benefit-tutors',
        icon: '🤝',
        title: 'Direct Peer Tutor Mentorship',
        description: 'One-on-one academic tutoring sessions with senior student mentors at zero charge.',
        active: true,
      },
    ];

    res.json({
      success: true,
      benefits,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve benefits.' });
  }
};

// POST /api/bpl/upload-single
exports.uploadSingleDoc = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const fileUrl = `/uploads/bpl/${req.file.filename}`;
    const fileSize = `${(req.file.size / (1024 * 1024)).toFixed(2)} MB`;

    // Also replicate into frontend/public/uploads/bpl if running dev server
    const publicBpl = path.resolve(__dirname, '../../frontend/public/uploads/bpl');
    if (fs.existsSync(publicBpl)) {
      try {
        fs.copyFileSync(req.file.path, path.join(publicBpl, req.file.filename));
      } catch (e) {
        // non-blocking
      }
    }

    res.json({
      success: true,
      file: {
        name: req.file.originalname,
        fileUrl,
        fileSize,
        mimeType: req.file.mimetype,
        uploadedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('[BPL Controller] uploadSingleDoc error:', err);
    res.status(500).json({ error: 'Failed to process document upload.' });
  }
};

// POST /api/bpl/save-step (Strict sequential validation and persistence for Steps 1-5)
exports.saveStep = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    const { step, data } = req.body || {};
    const stepNum = Number(step);

    if (!stepNum || stepNum < 1 || stepNum > 5) {
      return res.status(400).json({ error: 'Invalid step number. Step must be between 1 and 5.' });
    }

    let record = await BplRecord.findOne({ studentId });
    if (!record && req.user?.email) {
      record = await BplRecord.findOne({ studentEmail: req.user.email });
    }

    if (!record) {
      record = new BplRecord({
        studentId,
        studentName: req.user?.name || data?.studentName || '',
        studentEmail: req.user?.email || data?.studentEmail || '',
        studentPhone: data?.studentPhone || '',
        status: 'draft',
        draftStep: 1,
        completedSteps: [],
        isVerified: false,
      });
    }

    record.completedSteps = Array.isArray(record.completedSteps) ? record.completedSteps : [];

    const parseSafe = (v) => {
      if (!v) return null;
      if (typeof v === 'object') return v;
      try { return JSON.parse(v); } catch { return null; }
    };

    // STEP 1: UPLOAD BPL ELIGIBILITY PROOF & STUDENT DETAILS (3-Step Wizard)
    if (stepNum === 1) {
      const front = parseSafe(data?.rationCardFront) || parseSafe(data?.rationCard);
      const back = parseSafe(data?.rationCardBack);
      const alternativeProofRequested = !!data?.alternativeProofRequested;

      const studentName = (data?.studentName || req.user?.name || '').trim();
      const cardholderName = (data?.cardholderName || '').trim();
      const bplCardNumber = (data?.bplCardNumber || '').trim();
      const rationState = (data?.rationState || '').trim();
      const rationDistrict = (data?.rationDistrict || '').trim();
      const relationshipWithCardholder = (data?.relationshipWithCardholder || '').trim();

      if (!front && !alternativeProofRequested) {
        return res.status(400).json({
          error: 'Please upload a clear photograph or scan of your family Ration Card / BPL Card (JPG, PNG, PDF <= 5MB).',
          failedStep: 1,
        });
      }
      if (!studentName) {
        return res.status(400).json({ error: "Student's full name is required.", failedStep: 1 });
      }
      if (!cardholderName) {
        return res.status(400).json({ error: "Ration card holder's name is required.", failedStep: 1 });
      }
      if (!bplCardNumber) {
        return res.status(400).json({ error: "Ration card number is required.", failedStep: 1 });
      }
      if (!rationState) {
        return res.status(400).json({ error: "State is required.", failedStep: 1 });
      }
      if (!rationDistrict) {
        return res.status(400).json({ error: "District is required.", failedStep: 1 });
      }
      if (!relationshipWithCardholder) {
        return res.status(400).json({ error: "Relationship with ration card holder is required.", failedStep: 1 });
      }

      record.studentName = studentName;
      record.cardholderName = cardholderName;
      record.bplCardNumber = bplCardNumber;
      record.rationState = rationState;
      record.rationDistrict = rationDistrict;
      record.relationshipWithCardholder = relationshipWithCardholder;

      if (data?.cardCategory) record.cardCategory = data.cardCategory;
      if (data?.rationTaluk) record.rationTaluk = data.rationTaluk;
      if (data?.annualFamilyIncome) {
        record.annualFamilyIncome = Number(data.annualFamilyIncome);
        record.annualIncome = Number(data.annualFamilyIncome);
      }
      if (data?.familySize) record.familySize = Number(data.familySize);
      if (data?.residentialAddress) record.residentialAddress = data.residentialAddress;
      if (data?.guardianName) record.guardianName = data.guardianName;
      if (data?.studentPhone) record.studentPhone = data.studentPhone;
      if (alternativeProofRequested) {
        record.alternativeProofRequested = true;
        record.alternativeProofReason = data.alternativeProofReason || 'Alternative proof assistance requested.';
      }

      if (front) {
        record.files = record.files || {};
        record.files.rationCardFront = front;
        record.files.rationCard = front;
        if (back) record.files.rationCardBack = back;
        record.hasUploadedDocuments = true;

        record.uploadedDocuments = (record.uploadedDocuments || []).filter(
          d => d.documentType !== 'ration_card'
        );
        record.uploadedDocuments.push({
          documentId: `doc-rcf-${Date.now()}`,
          name: front.name || 'Ration_Card_BPL.jpg',
          documentType: 'ration_card',
          fileUrl: front.fileUrl || '/uploads/bpl/placeholder.jpg',
          fileSize: front.fileSize || front.size || '1.4 MB',
          mimeType: front.mimeType || 'image/jpeg',
          uploadedAt: new Date(),
          verificationStatus: 'pending',
        });
      }

      record.completedSteps = [1];
      record.draftStep = 2;
      record.status = record.status === 'not_submitted' ? 'draft' : record.status;
      await record.save();

      return res.json({
        success: true,
        message: 'Step 1 saved successfully. Step 1 is now completed.',
        step: 1,
        nextStep: 2,
        completedSteps: record.completedSteps,
        draftStep: record.draftStep,
        record,
      });
    }

    // STEP 2: RATION CARD DETAILS
    else if (stepNum === 2) {
      const bplCardNumber = (data?.bplCardNumber || '').trim();
      const cardholderName = (data?.cardholderName || '').trim();
      const cardCategory = (data?.cardCategory || '').trim();
      const rationState = (data?.rationState || '').trim();
      const rationDistrict = (data?.rationDistrict || '').trim();
      const rationTaluk = (data?.rationTaluk || '').trim();

      if (!bplCardNumber) return res.status(400).json({ error: 'Please enter your Ration Card Number.', failedStep: 2 });
      if (!cardholderName) return res.status(400).json({ error: 'Please enter the Cardholder Full Name.', failedStep: 2 });
      if (!cardCategory) return res.status(400).json({ error: 'Please select a Ration Card Category.', failedStep: 2 });
      if (!rationState) return res.status(400).json({ error: 'Please select your State.', failedStep: 2 });
      if (!rationDistrict) return res.status(400).json({ error: 'Please select your District.', failedStep: 2 });
      if (!rationTaluk) return res.status(400).json({ error: 'Please enter your administrative Taluk.', failedStep: 2 });

      record.bplCardNumber = bplCardNumber;
      record.cardholderName = cardholderName;
      record.cardCategory = cardCategory;
      record.rationState = rationState;
      record.rationDistrict = rationDistrict;
      record.rationTaluk = rationTaluk;

      if (!record.completedSteps.includes(2)) {
        record.completedSteps.push(2);
      }
      record.draftStep = Math.max(record.draftStep || 1, 3);
    }

    // STEP 3: APPLICANT DETAILS
    else if (stepNum === 3) {
      const studentName = (data?.studentName || '').trim();
      const guardianName = (data?.guardianName || '').trim();
      const relationshipWithCardholder = (data?.relationshipWithCardholder || '').trim();
      const studentPhone = (data?.studentPhone || '').trim();
      const residentialAddress = (data?.residentialAddress || '').trim();
      const state = (data?.state || '').trim();
      const district = (data?.district || '').trim();
      const pincode = (data?.pincode || '').trim();

      if (!studentName) return res.status(400).json({ error: 'Please enter student full name.', failedStep: 3 });
      if (!guardianName) return res.status(400).json({ error: 'Please enter parent or guardian full name.', failedStep: 3 });
      if (!relationshipWithCardholder) return res.status(400).json({ error: 'Please select your relationship with cardholder.', failedStep: 3 });
      if (!studentPhone || studentPhone.replace(/\D/g, '').length < 10) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.', failedStep: 3 });
      }
      if (!residentialAddress) return res.status(400).json({ error: 'Please enter your residential address.', failedStep: 3 });
      if (!state) return res.status(400).json({ error: 'Please select your State.', failedStep: 3 });
      if (!district) return res.status(400).json({ error: 'Please select your District.', failedStep: 3 });
      if (!pincode || pincode.replace(/\D/g, '').length !== 6) {
        return res.status(400).json({ error: 'Please enter a valid 6-digit PIN code.', failedStep: 3 });
      }

      record.studentName = studentName;
      record.guardianName = guardianName;
      record.relationshipWithCardholder = relationshipWithCardholder;
      record.studentPhone = studentPhone;
      record.residentialAddress = residentialAddress;
      record.address = record.address || {};
      record.address.street = residentialAddress;
      record.address.state = state;
      record.address.district = district;
      record.address.city = district;
      record.address.pincode = pincode;

      if (!record.completedSteps.includes(3)) {
        record.completedSteps.push(3);
      }
      record.draftStep = Math.max(record.draftStep || 1, 4);
    }

    // STEP 4: ELIGIBILITY DETAILS
    else if (stepNum === 4) {
      const annualFamilyIncome = Number(data?.annualFamilyIncome);
      const familySize = Number(data?.familySize);
      const guardianOccupation = (data?.guardianOccupation || '').trim();
      const eligibilityCategory = (data?.eligibilityCategory || '').trim();
      const houseType = (data?.houseType || '').trim();

      if (!data?.annualFamilyIncome || isNaN(annualFamilyIncome) || annualFamilyIncome <= 0) {
        return res.status(400).json({ error: 'Please enter a valid annual family income.', failedStep: 4 });
      }
      if (!data?.familySize || isNaN(familySize) || familySize < 1) {
        return res.status(400).json({ error: 'Please enter your total family members count (minimum 1).', failedStep: 4 });
      }
      if (!guardianOccupation) {
        return res.status(400).json({ error: 'Please select or enter primary guardian occupation.', failedStep: 4 });
      }
      if (!eligibilityCategory) {
        return res.status(400).json({ error: 'Please select your BPL Scheme eligibility category.', failedStep: 4 });
      }

      record.annualFamilyIncome = annualFamilyIncome;
      record.annualIncome = annualFamilyIncome;
      record.familySize = familySize;
      record.guardianOccupation = guardianOccupation;
      record.eligibilityCategory = eligibilityCategory;
      record.houseType = houseType;

      if (!record.completedSteps.includes(4)) {
        record.completedSteps.push(4);
      }
      record.draftStep = Math.max(record.draftStep || 1, 5);
    }

    // STEP 5: SUPPORTING DOCUMENTS
    else if (stepNum === 5) {
      const incomeCert = parseSafe(data?.incomeCertificate);
      const supportingDoc = parseSafe(data?.supportingDoc);

      if (!incomeCert || (!incomeCert.fileUrl && !incomeCert.name)) {
        return res.status(400).json({
          error: 'Please upload your Tahsildar / Revenue Income Certificate.',
          failedStep: 5,
        });
      }

      record.files = record.files || {};
      record.files.incomeCert = incomeCert;
      if (supportingDoc) {
        record.files.supportingDocs = [supportingDoc];
      }

      record.uploadedDocuments = (record.uploadedDocuments || []).filter(
        d => d.documentType !== 'income_certificate'
      );
      record.uploadedDocuments.push({
        documentId: `doc-inc-${Date.now()}`,
        name: incomeCert.name || 'Income_Certificate.pdf',
        documentType: 'income_certificate',
        fileUrl: incomeCert.fileUrl || '/uploads/bpl/placeholder.jpg',
        fileSize: incomeCert.fileSize || incomeCert.size || '1.1 MB',
        mimeType: incomeCert.mimeType || 'application/pdf',
        uploadedAt: new Date(),
        verificationStatus: 'pending',
      });

      if (!record.completedSteps.includes(5)) {
        record.completedSteps.push(5);
      }
      record.draftStep = Math.max(record.draftStep || 1, 6);
    }

    record.completedSteps = [...new Set(record.completedSteps)].sort((a, b) => a - b);
    record.status = record.status === 'not_submitted' ? 'draft' : record.status;
    await record.save();

    res.json({
      success: true,
      message: `Step ${stepNum} validated and saved successfully.`,
      step: stepNum,
      nextStep: stepNum + 1,
      completedSteps: record.completedSteps,
      draftStep: record.draftStep,
      record,
    });
  } catch (err) {
    console.error('[BPL Controller] saveStep error:', err);
    res.status(500).json({ error: 'Unable to save your information. This step has not been completed.' });
  }
};

// POST /api/bpl/save-draft
exports.saveDraftApplication = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    let record = await BplRecord.findOne({ studentId });

    const draftData = req.body || {};
    const draftStep = Number(draftData.draftStep || 1);

    if (!record) {
      record = new BplRecord({
        studentId,
        studentName: req.user?.name || draftData.studentName || 'Student',
        studentEmail: req.user?.email || draftData.studentEmail || '',
        studentPhone: draftData.studentPhone || '',
        status: 'draft',
        draftStep,
        isVerified: false,
      });
    } else {
      record.draftStep = draftStep;
      if (record.status === 'not_submitted') {
        record.status = 'draft';
      }
    }

    // Update draft fields if provided
    if (draftData.bplCardNumber) record.bplCardNumber = draftData.bplCardNumber;
    if (draftData.cardholderName) record.cardholderName = draftData.cardholderName;
    if (draftData.cardCategory) record.cardCategory = draftData.cardCategory;
    if (draftData.rationState) record.rationState = draftData.rationState;
    if (draftData.rationDistrict) record.rationDistrict = draftData.rationDistrict;
    if (draftData.rationTaluk) record.rationTaluk = draftData.rationTaluk;
    if (draftData.guardianName) record.guardianName = draftData.guardianName;
    if (draftData.relationshipWithCardholder) record.relationshipWithCardholder = draftData.relationshipWithCardholder;
    if (draftData.studentPhone) record.studentPhone = draftData.studentPhone;
    if (draftData.residentialAddress) record.residentialAddress = draftData.residentialAddress;
    if (draftData.annualFamilyIncome) {
      record.annualFamilyIncome = Number(draftData.annualFamilyIncome);
      record.annualIncome = Number(draftData.annualFamilyIncome);
    }

    // Process files if passed in draft
    if (draftData.aadhaarCard) {
      record.files = record.files || {};
      record.files.aadhaarCard = typeof draftData.aadhaarCard === 'string' ? JSON.parse(draftData.aadhaarCard) : draftData.aadhaarCard;
    }
    if (draftData.rationCardFront) {
      record.files = record.files || {};
      record.files.rationCardFront = typeof draftData.rationCardFront === 'string' ? JSON.parse(draftData.rationCardFront) : draftData.rationCardFront;
      record.files.rationCard = record.files.rationCardFront;
    }
    if (draftData.rationCardBack) {
      record.files = record.files || {};
      record.files.rationCardBack = typeof draftData.rationCardBack === 'string' ? JSON.parse(draftData.rationCardBack) : draftData.rationCardBack;
    }
    if (draftData.incomeCertificate) {
      record.files = record.files || {};
      record.files.incomeCert = typeof draftData.incomeCertificate === 'string' ? JSON.parse(draftData.incomeCertificate) : draftData.incomeCertificate;
    }

    await record.save();

    res.json({
      success: true,
      message: 'Draft application saved successfully.',
      draftStep: record.draftStep,
      record,
    });
  } catch (err) {
    console.error('[BPL Controller] saveDraftApplication error:', err);
    res.status(500).json({ error: 'Failed to save draft application.' });
  }
};

// POST /api/bpl/applications (Final Submission of 6-Step Application)
exports.submitApplication = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    const body = req.body || {};

    const studentName = body.studentName || req.user?.name || 'Janu Shree L.S';
    const studentEmail = body.studentEmail || req.user?.email || 'janushree.cs@elaris.edu';
    const studentPhone = body.studentPhone || req.user?.phone || '+91 98765 43210';
    const department = body.department || req.user?.department || 'B.E. Computer Science and Engineering';
    const academicYear = body.academicYear || req.user?.academicYear || '1st Year';

    // Ration Card details from Step 2
    const bplCardNumber = body.bplCardNumber || body.cardNumber || '';
    const cardholderName = body.cardholderName || '';
    const cardCategory = body.cardCategory || 'AAY';
    const rationState = body.rationState || 'Tamil Nadu';
    const rationDistrict = body.rationDistrict || 'Coimbatore';
    const rationTaluk = body.rationTaluk || '';

    // Applicant & Family details from Step 3
    const guardianName = body.guardianName || '';
    const relationshipWithCardholder = body.relationshipWithCardholder || 'Son';
    const residentialAddress = body.residentialAddress || body.address || '';
    const addressDistrict = body.addressDistrict || rationDistrict;
    const addressState = body.addressState || rationState;
    const pincode = body.pincode || '641013';

    // Financial details
    const annualFamilyIncome = Number(body.annualFamilyIncome || body.annualIncome || 95000);

    // Declaration from Step 5
    const declarationAccepted = body.declarationAccepted === true || body.declarationAccepted === 'true';

    // File objects extraction from multer or JSON payload
    let aadhaarObj = null;
    let rationFrontObj = null;
    let rationBackObj = null;
    let incomeCertObj = null;
    let supportingDocObj = null;

    if (req.files) {
      if (req.files.aadhaarCard && req.files.aadhaarCard[0]) {
        const f = req.files.aadhaarCard[0];
        aadhaarObj = {
          name: f.originalname,
          fileUrl: `/uploads/bpl/${f.filename}`,
          fileSize: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
          mimeType: f.mimetype,
          uploadedAt: new Date(),
        };
      }
      if (req.files.rationCardFront && req.files.rationCardFront[0]) {
        const f = req.files.rationCardFront[0];
        rationFrontObj = {
          name: f.originalname,
          fileUrl: `/uploads/bpl/${f.filename}`,
          fileSize: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
          mimeType: f.mimetype,
          uploadedAt: new Date(),
        };
      }
      if (req.files.rationCardBack && req.files.rationCardBack[0]) {
        const f = req.files.rationCardBack[0];
        rationBackObj = {
          name: f.originalname,
          fileUrl: `/uploads/bpl/${f.filename}`,
          fileSize: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
          mimeType: f.mimetype,
          uploadedAt: new Date(),
        };
      }
      if (req.files.incomeCertificate && req.files.incomeCertificate[0]) {
        const f = req.files.incomeCertificate[0];
        incomeCertObj = {
          name: f.originalname,
          fileUrl: `/uploads/bpl/${f.filename}`,
          fileSize: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
          mimeType: f.mimetype,
          uploadedAt: new Date(),
        };
      }
      if (req.files.supportingDocument && req.files.supportingDocument[0]) {
        const f = req.files.supportingDocument[0];
        supportingDocObj = {
          name: f.originalname,
          fileUrl: `/uploads/bpl/${f.filename}`,
          fileSize: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
          mimeType: f.mimetype,
          description: body.supportingDocDescription || 'Student Institutional ID Card',
          uploadedAt: new Date(),
        };
      }
      // Backward compatibility generic names
      if (!rationFrontObj && req.files.rationCard && req.files.rationCard[0]) {
        const f = req.files.rationCard[0];
        rationFrontObj = {
          name: f.originalname,
          fileUrl: `/uploads/bpl/${f.filename}`,
          fileSize: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
          mimeType: f.mimetype,
          uploadedAt: new Date(),
        };
      }
    }

    // Fallback JSON payload if pre-uploaded via upload-single
    const parseJsonSafely = (val) => {
      if (!val) return null;
      if (typeof val === 'object') return val;
      try { return JSON.parse(val); } catch { return null; }
    };

    if (!aadhaarObj && body.aadhaarCard) aadhaarObj = parseJsonSafely(body.aadhaarCard);
    if (!rationFrontObj && body.rationCardFront) rationFrontObj = parseJsonSafely(body.rationCardFront);
    if (!rationFrontObj && body.rationCard) rationFrontObj = parseJsonSafely(body.rationCard);
    if (!rationBackObj && body.rationCardBack) rationBackObj = parseJsonSafely(body.rationCardBack);
    if (!incomeCertObj && body.incomeCertificate) incomeCertObj = parseJsonSafely(body.incomeCertificate);
    if (!incomeCertObj && body.incomeCert) incomeCertObj = parseJsonSafely(body.incomeCert);
    if (!supportingDocObj && body.supportingDocument) supportingDocObj = parseJsonSafely(body.supportingDocument);

    // Find or create record
    let record = await BplRecord.findOne({ studentId });
    if (!record && req.user?.email) {
      record = await BplRecord.findOne({ studentEmail: req.user.email });
    }

    const genAppId = record?.applicationId || `BPL-APP-2026-${Math.floor(10000 + Math.random() * 90000)}`;

    const uploadedDocuments = [];
    if (aadhaarObj) {
      uploadedDocuments.push({
        documentId: `doc-aadhaar-${Date.now()}`,
        name: aadhaarObj.name || aadhaarObj.originalName || 'Aadhaar_Card.jpg',
        documentType: 'aadhaar_card',
        fileUrl: aadhaarObj.fileUrl || aadhaarObj.url || '/uploads/bpl/placeholder.jpg',
        fileSize: aadhaarObj.fileSize || aadhaarObj.size || '1.2 MB',
        mimeType: aadhaarObj.mimeType || 'image/jpeg',
        uploadedAt: new Date(),
        verificationStatus: 'pending',
      });
    }
    if (rationFrontObj) {
      uploadedDocuments.push({
        documentId: `doc-rcf-${Date.now()}`,
        name: rationFrontObj.name || rationFrontObj.originalName || 'Ration_Card_Front.jpg',
        documentType: 'ration_card',
        fileUrl: rationFrontObj.fileUrl || rationFrontObj.url || '/uploads/bpl/placeholder.jpg',
        fileSize: rationFrontObj.fileSize || rationFrontObj.size || '1.4 MB',
        mimeType: rationFrontObj.mimeType || 'image/jpeg',
        uploadedAt: new Date(),
        verificationStatus: 'pending',
      });
    }
    if (rationBackObj) {
      uploadedDocuments.push({
        documentId: `doc-rcb-${Date.now()}`,
        name: rationBackObj.name || rationBackObj.originalName || 'Ration_Card_Back.jpg',
        documentType: 'ration_card',
        fileUrl: rationBackObj.fileUrl || rationBackObj.url || '/uploads/bpl/placeholder.jpg',
        fileSize: rationBackObj.fileSize || rationBackObj.size || '1.1 MB',
        mimeType: rationBackObj.mimeType || 'image/jpeg',
        uploadedAt: new Date(),
        verificationStatus: 'pending',
      });
    }
    if (incomeCertObj) {
      uploadedDocuments.push({
        documentId: `doc-inc-${Date.now()}`,
        name: incomeCertObj.name || incomeCertObj.originalName || 'Income_Certificate.pdf',
        documentType: 'income_certificate',
        fileUrl: incomeCertObj.fileUrl || incomeCertObj.url || '/uploads/bpl/placeholder.jpg',
        fileSize: incomeCertObj.fileSize || incomeCertObj.size || '1.2 MB',
        mimeType: incomeCertObj.mimeType || 'application/pdf',
        uploadedAt: new Date(),
        verificationStatus: 'pending',
      });
    }
    if (supportingDocObj) {
      uploadedDocuments.push({
        documentId: `doc-sup-${Date.now()}`,
        name: supportingDocObj.name || supportingDocObj.originalName || 'Supporting_Doc.pdf',
        documentType: 'identity_proof',
        fileUrl: supportingDocObj.fileUrl || supportingDocObj.url || '/uploads/bpl/placeholder.jpg',
        fileSize: supportingDocObj.fileSize || supportingDocObj.size || '0.9 MB',
        mimeType: supportingDocObj.mimeType || 'application/pdf',
        uploadedAt: new Date(),
        verificationStatus: 'pending',
      });
    }

    const recordPayload = {
      applicationId: genAppId,
      studentId,
      studentName,
      studentEmail,
      studentPhone: studentPhone || record?.studentPhone || '',
      department,
      academicYear,
      bplCardNumber: bplCardNumber || record?.bplCardNumber || '',
      cardholderName: cardholderName || record?.cardholderName || '',
      cardCategory: cardCategory || record?.cardCategory || '',
      rationState: rationState || record?.rationState || '',
      rationDistrict: rationDistrict || record?.rationDistrict || '',
      rationTaluk: rationTaluk || record?.rationTaluk || '',
      guardianName: guardianName || record?.guardianName || '',
      relationshipWithCardholder: relationshipWithCardholder || record?.relationshipWithCardholder || '',
      residentialAddress: residentialAddress || record?.residentialAddress || '',
      address: {
        street: residentialAddress || record?.address?.street || '',
        city: rationDistrict || record?.address?.city || '',
        district: addressDistrict || record?.address?.district || '',
        state: addressState || record?.address?.state || '',
        pincode: pincode || record?.address?.pincode || '',
      },
      annualFamilyIncome: annualFamilyIncome || record?.annualFamilyIncome || 0,
      annualIncome: annualFamilyIncome || record?.annualIncome || 0,
      familySize: Number(body.familySize || record?.familySize || 4),
      guardianOccupation: body.guardianOccupation || record?.guardianOccupation || '',
      eligibilityCategory: body.eligibilityCategory || record?.eligibilityCategory || '',
      houseType: body.houseType || record?.houseType || '',
      declarationAccepted,
      declarationDate: new Date(),
      draftStep: 2,
      completedSteps: [1, 2],
      files: {
        aadhaarCard: aadhaarObj || record?.files?.aadhaarCard,
        rationCard: rationFrontObj || record?.files?.rationCard,
        rationCardFront: rationFrontObj || record?.files?.rationCardFront || record?.files?.rationCard,
        rationCardBack: rationBackObj || record?.files?.rationCardBack,
        incomeCert: incomeCertObj || record?.files?.incomeCert,
        supportingDocs: supportingDocObj ? [supportingDocObj] : record?.files?.supportingDocs || [],
      },
      hasUploadedDocuments: true,
      status: 'pending',
      isVerified: false,
      rationCardVerified: false,
      incomeVerified: false,
      rejectionReason: '',
      submittedAt: new Date(),
      uploadedAt: new Date(),
      updatedAt: new Date(),
    };

    if (uploadedDocuments.length > 0) {
      recordPayload.uploadedDocuments = uploadedDocuments;
    }

    if (!record) {
      record = new BplRecord(recordPayload);
    } else {
      Object.assign(record, recordPayload);
    }

    await record.save();

    res.json({
      success: true,
      message: 'BPL Verification Application submitted successfully. Status: Pending Admin Review.',
      applicationId: record.applicationId,
      status: record.status,
      record,
    });
  } catch (err) {
    console.error('[BPL Controller] submitApplication error:', err);
    res.status(500).json({ error: 'Failed to submit BPL application.' });
  }
};

// Legacy handlers for backward compatibility
exports.uploadBplDocs = exports.submitApplication;

exports.verifyBplEligibility = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    let record = await BplRecord.findOne({ studentId });
    if (!record) return res.status(404).json({ error: 'No record found.' });

    record.status = 'pending';
    record.submittedAt = new Date();
    await record.save();

    res.json({
      success: true,
      verified: false,
      status: 'pending',
      message: 'Your documents have been submitted successfully. Our administration team will review your application.',
      record,
    });
  } catch (err) {
    res.status(500).json({ error: 'Database verification error.' });
  }
};

// POST /api/bpl/reset (Reset/delete application so student starts a fresh blank application)
exports.resetApplication = async (req, res) => {
  try {
    const studentId = resolveStudentId(req);
    await BplRecord.deleteMany({
      $or: [
        { studentId },
        { studentEmail: req.user?.email || '___none___' },
      ],
    });
    res.json({
      success: true,
      message: 'BPL application reset successfully.',
      hasApplication: false,
      status: 'not_submitted',
      record: null,
    });
  } catch (err) {
    console.error('[BPL Controller] resetApplication error:', err);
    res.status(500).json({ error: 'Failed to reset BPL application.' });
  }
};
