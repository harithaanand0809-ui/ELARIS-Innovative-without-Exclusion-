const mongoose = require('mongoose');

const ChapterSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  startPage: { type: Number, required: true },
  endPage: { type: Number, required: true },
  summary: { type: String, default: '' },
  content: { type: String, default: '' },
}, { _id: false });

const BookSchema = new mongoose.Schema({
  bookId: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  isbn: { type: String, default: '' },
  publisher: { type: String, default: 'ELARIS Academic Press' },
  publicationYear: { type: Number, default: 2026 },
  edition: { type: String, default: '2026 Revised Edition' },
  language: { type: String, default: 'English' }, // English, Tamil, Hindi, Telugu, Malayalam, Kannada
  coverImage: { type: String, default: '/assets/book-cover-dsa-large.png' },
  pdfStorageKey: { type: String, default: '' }, // path in uploads/ebooks/pdfs/
  pdfOriginalName: { type: String, default: '' },
  fileSize: { type: String, default: '14.5 MB' },
  totalPages: { type: Number, required: true, min: 1, default: 100 },

  // Education Level / Academic Category
  educationLevel: {
    type: String,
    enum: ['school', 'undergraduate', 'postgraduate', 'professional', 'competitive_exams', 'other'],
    default: 'undergraduate',
  },

  // School Education Specific Fields (Class 1 to 12)
  board: {
    type: String,
    default: '', // CBSE, ICSE, Tamil Nadu State Board, Kerala State Board, Karnataka State Board, etc.
  },
  schoolClass: {
    type: String,
    default: '', // Class 1 to Class 12
  },
  medium: {
    type: String,
    default: 'English', // English, Tamil, Hindi, etc.
  },

  // Higher Education Specific Fields (UG, PG, Professional)
  degree: {
    type: String,
    default: '', // B.E., B.Tech., B.Sc., B.Com., B.A., BCA, BBA, M.E., M.Tech., M.Sc., MBA, MCA, MBBS, BDS, LLB, etc.
  },
  university: {
    type: String,
    default: 'Anna University', // Anna University, Madras University, Delhi University, VTU, etc.
  },
  departments: [{ type: String }], // e.g. ["Computer Science", "Information Technology", "Mechatronics", "All"]
  specialisation: { type: String, default: '' },
  academicYears: [{ type: String }], // e.g. ["1st Year", "2nd Year", "3rd Year", "4th Year", "All"]
  semesters: [{ type: Number }], // e.g. [1, 2, 3, 4, 5, 6, 7, 8]
  subjects: [{ type: String }], // e.g. ["Mathematics", "Physics", "Data Structures"]
  sections: [{ type: String }], // e.g. ["Section A", "Section B"]

  distributionType: {
    type: String,
    enum: ['ALL_DEPARTMENTS', 'SELECTED_DEPARTMENTS'],
    default: 'SELECTED_DEPARTMENTS',
  },

  // Official Book Source / External Integration
  sourceType: {
    type: String,
    enum: ['uploaded_pdf', 'official_repository', 'external_link', 'file_upload'],
    default: 'uploaded_pdf',
  },
  availabilityType: {
    type: String,
    enum: ['HOSTED_PDF', 'EXTERNAL_READING'],
    default: 'HOSTED_PDF',
  },
  sourcePortal: {
    type: String,
    default: 'ELARIS Digital Repository', // NCERT, ePathshala, DIKSHA, TN_TEXTBOOK_CORP, NDLI, eGyanKosh, e_PG_Pathshala, NPTEL, OpenStax, SWAYAM, Shodhganga
  },
  sourceIdentifier: { type: String, default: '' }, // Unique ID within the source portal (e.g., NCERT textbook code, NDLI handle)
  normalizedTitle: { type: String, default: '' }, // For title deduplication
  sourceName: {
    type: String,
    default: 'ELARIS Digital Repository', // NCERT ePathshala, DIKSHA, Tamil Nadu Textbook Corporation, e-Adhyayan, e-PG Pathshala, SWAYAM, NDLI
  },
  sourceUrl: { type: String, default: '' }, // Official source URL
  externalReadingUrl: { type: String, default: '' }, // Direct URL for reading in external official portal
  downloadUrl: { type: String, default: '' }, // Download URL if available
  isExternalResource: { type: Boolean, default: false },
  lastVerifiedAt: { type: Date, default: Date.now },
  licenseInfo: { type: String, default: 'Educational Public Domain / Open Educational Resource (OER)' },

  category: {
    type: String,
    enum: ['Core Engineering', 'Textbook', 'Reference', 'Lab Manual', 'Lecture Notes', 'Competitive Exam', 'General', 'Ethics', 'School Education', 'Professional'],
    default: 'Core Engineering',
  },
  skillCategory: { type: String, default: '', index: true },

  accessType: {
    type: String,
    enum: ['common', 'department_restricted', 'bpl_free', 'external_open'],
    default: 'department_restricted',
  },
  status: {
    type: String,
    enum: ['published', 'draft', 'archived'],
    default: 'published',
  },
  chapters: [ChapterSchema],
  isRecommended: { type: Boolean, default: false },
  downloadsCount: { type: Number, default: 0 },
  viewsCount: { type: Number, default: 0 },

  // Teacher submissions & reviews
  uploadedBy: { type: String, default: 'System Admin' },
  uploaderId: { type: String, default: 'usr-admin-001' },
  uploaderRole: {
    type: String,
    enum: ['teacher', 'admin', 'primary_admin'],
    default: 'admin',
  },
  approvalStatus: {
    type: String,
    enum: ['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'DRAFT'],
    default: 'APPROVED',
  },
  approvedBy: { type: String, default: '' },
  approvedAt: { type: Date, default: null },
  rejectionReason: { type: String, default: '' },
  publishedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

BookSchema.index({ educationLevel: 1 });
BookSchema.index({ board: 1, schoolClass: 1 });
BookSchema.index({ degree: 1, department: 1 });
BookSchema.index({ availabilityType: 1 });
BookSchema.index({ sourcePortal: 1, sourceIdentifier: 1 });
BookSchema.index({ normalizedTitle: 1, author: 1 });
BookSchema.index({ status: 1 });
BookSchema.index({ approvalStatus: 1 });
BookSchema.index(
  { title: 'text', author: 'text', subjects: 'text' },
  { default_language: 'none', language_override: 'text_index_lang' }
);

module.exports = mongoose.model('Book', BookSchema);
