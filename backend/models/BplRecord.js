const mongoose = require('mongoose');

const UploadedDocSchema = new mongoose.Schema({
  documentId: { type: String, default: () => `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}` },
  name: { type: String, required: true },
  documentType: {
    type: String,
    enum: ['aadhaar_card', 'ration_card', 'income_certificate', 'identity_proof', 'other'],
    default: 'ration_card',
  },
  fileUrl: { type: String, required: true },
  fileSize: { type: String, default: '1.5 MB' },
  mimeType: { type: String, default: 'application/pdf' },
  uploadedAt: { type: Date, default: Date.now },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
});

const BplRecordSchema = new mongoose.Schema({
  applicationId: { type: String, unique: true, sparse: true },
  studentId: { type: String, required: true, index: true },
  studentName: { type: String, required: true },
  studentEmail: { type: String, default: '' },
  studentPhone: { type: String, default: '' },
  department: { type: String, default: 'Computer Science and Engineering' },
  academicYear: { type: String, default: '1st Year' },
  semester: { type: Number, default: 1 },
  institution: { type: String, default: 'Government College of Technology (GCT)' },

  // Financial & Family information
  annualFamilyIncome: { type: Number, default: null },
  annualIncome: { type: Number, default: null }, // Backwards compatibility
  familySize: { type: Number, default: null },
  guardianName: { type: String, default: '' },
  guardianOccupation: { type: String, default: '' },
  bplCardNumber: { type: String, default: '' },
  incomeCertificateNumber: { type: String, default: '' },
  eligibilityCategory: { type: String, default: '' },
  houseType: { type: String, default: '' },
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    district: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
  },

  // Detailed Ration Card Information
  cardholderName: { type: String, default: '' },
  cardCategory: { type: String, default: '' },
  rationState: { type: String, default: '' },
  rationDistrict: { type: String, default: '' },
  rationTaluk: { type: String, default: '' },

  // Applicant & Relationship Details
  relationshipWithCardholder: { type: String, default: '' },
  residentialAddress: { type: String, default: '' },
  declarationAccepted: { type: Boolean, default: false },
  declarationDate: { type: Date, default: null },
  draftStep: { type: Number, default: 1 },
  completedSteps: { type: [Number], default: [] },

  // Document metadata
  uploadedDocuments: [UploadedDocSchema],
  files: {
    aadhaarCard: { type: mongoose.Schema.Types.Mixed, default: null },
    rationCard: { type: mongoose.Schema.Types.Mixed, default: null },
    rationCardFront: { type: mongoose.Schema.Types.Mixed, default: null },
    rationCardBack: { type: mongoose.Schema.Types.Mixed, default: null },
    incomeCert: { type: mongoose.Schema.Types.Mixed, default: null },
    supportingDocs: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  hasUploadedDocuments: { type: Boolean, default: false },

  // Status & Verification Workflow
  status: {
    type: String,
    enum: ['draft', 'pending', 'under_review', 'verified', 'approved', 'rejected', 'more_information_required', 'not_submitted'],
    default: 'not_submitted',
  },
  isVerified: { type: Boolean, default: false },
  rationCardVerified: { type: Boolean, default: false },
  incomeVerified: { type: Boolean, default: false },

  // Review Details
  verificationNotes: { type: String, default: '' },
  rejectionReason: { type: String, default: '' },
  requestedDocuments: { type: mongoose.Schema.Types.Mixed, default: '' },
  verifiedBy: { type: String, default: null },
  verifiedByName: { type: String, default: null },
  verifiedAt: { type: Date, default: null },
  submittedAt: { type: Date, default: Date.now },
  uploadedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Middleware to sync annualIncome with annualFamilyIncome
BplRecordSchema.pre('save', function (next) {
  if (this.annualFamilyIncome !== undefined && this.annualIncome === undefined) {
    this.annualIncome = this.annualFamilyIncome;
  } else if (this.annualIncome !== undefined && this.annualFamilyIncome === undefined) {
    this.annualFamilyIncome = this.annualIncome;
  }
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('BplRecord', BplRecordSchema);
