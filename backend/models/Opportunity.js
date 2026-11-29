const mongoose = require('mongoose');

const OpportunitySchema = new mongoose.Schema(
  {
    opportunityId: { type: String, required: true, unique: true, index: true },
    id: { type: String }, // compatibility alias
    title: { type: String, required: true, index: true },
    role: { type: String }, // compatibility alias
    opportunityType: {
      type: String,
      enum: [
        'Internship',
        'Full-Time Job',
        'Part-Time Job',
        'Apprenticeship',
        'Government / PSU',
        'Remote / WFH',
      ],
      default: 'Internship',
      index: true,
    },
    companyId: { type: String, default: '' },
    companyName: { type: String, required: true, index: true },
    company: { type: String }, // compatibility alias
    companyLogo: { type: String, default: '' },
    industry: { type: String, default: 'Information Technology' },
    opportunityCategory: { type: String, required: true, index: true },
    shortDescription: { type: String, required: true },
    detailedDescription: { type: String, default: '' },
    responsibilities: [{ type: String }],
    requiredDepartments: [{ type: String, index: true }],
    eligibleDegrees: [{ type: String }], // 'B.E. / B.Tech', 'Diploma', 'M.E. / M.Tech', 'MCA', etc.
    eligibleAcademicYears: [{ type: String }], // '1st Year', '2nd Year', '3rd Year', 'Final Year', 'Recent Graduates'
    requiredSkills: [{ type: String, index: true }],
    skills: [{ type: String }], // compatibility alias
    preferredSkills: [{ type: String }],
    qualification: { type: String, default: 'Any Bachelor Degree / Engineering / Diploma' },
    location: { type: String, required: true, index: true },
    state: { type: String, required: true, index: true },
    district: { type: String, default: '' },
    workMode: {
      type: String,
      enum: ['On-Site', 'Hybrid', 'Remote'],
      default: 'On-Site',
      index: true,
    },
    experienceLevel: {
      type: String,
      default: 'Fresher / Entry-Level',
      index: true,
    },
    isFresherFriendly: { type: Boolean, default: true, index: true },
    internshipDuration: { type: String, default: '3 to 6 Months' },
    workingHours: { type: String, default: 'Full-Time (40 hrs/week)' },
    stipend: { type: String, default: '' },
    salaryRange: { type: String, default: '' },
    stipendOrSalary: { type: String, default: '₹15,000 / month' },
    compensationType: {
      type: String,
      enum: ['Paid', 'Unpaid', 'Performance-Based', 'Stipend Available', 'Salary Available'],
      default: 'Paid',
    },
    benefits: [{ type: String }],
    vacanciesCount: { type: Number, default: 5 },
    selectionProcess: { type: String, default: 'Online Assessment followed by Technical & HR Interview' },
    requiredDocuments: [{ type: String }],
    applicationInstructions: { type: String, default: 'Apply directly through the official organization application portal.' },
    applicationOpenDate: { type: String, default: '' },
    applicationDeadline: { type: String, required: true, index: true },
    deadline: { type: String }, // compatibility alias
    officialApplicationUrl: { type: String, required: true },
    officialUrl: { type: String }, // compatibility alias
    officialSourceUrl: { type: String, default: '' },
    sourceWebsite: { type: String, default: 'Company Career Portal' },
    sourceType: {
      type: String,
      enum: ['Company Career Portal', 'AICTE Portal', 'NATS/NAPS', 'National Career Service', 'Government Portal'],
      default: 'Company Career Portal',
    },
    verificationStatus: {
      type: String,
      enum: ['Verified', 'Under Review', 'Official Partner'],
      default: 'Verified',
      index: true,
    },
    isVerified: { type: Boolean, default: true, index: true },
    publicationStatus: {
      type: String,
      enum: ['Published', 'Draft', 'Archived', 'Expired'],
      default: 'Published',
      index: true,
    },
    isTamilNaduPriority: { type: Boolean, default: false, index: true },
    savedStudents: [{ type: String }],
    appliedStudents: [
      {
        studentId: String,
        appliedAt: { type: Date, default: Date.now },
        status: { type: String, default: 'Applied' },
        resumeId: String,
        notes: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Backward compatibility pre-save hook
OpportunitySchema.pre('save', function (next) {
  if (!this.id) this.id = this.opportunityId;
  if (!this.role) this.role = this.title;
  if (!this.company) this.company = this.companyName;
  if (!this.deadline) this.deadline = this.applicationDeadline;
  if (!this.officialUrl) this.officialUrl = this.officialApplicationUrl;
  if (!this.skills || this.skills.length === 0) this.skills = this.requiredSkills;
  if (!this.stipendOrSalary) this.stipendOrSalary = this.stipend || this.salaryRange || '₹15,000 / month';
  next();
});

// Compound text index for search
OpportunitySchema.index({
  title: 'text',
  role: 'text',
  companyName: 'text',
  company: 'text',
  shortDescription: 'text',
  requiredSkills: 'text',
  skills: 'text',
  location: 'text',
  district: 'text',
  state: 'text',
  opportunityCategory: 'text',
  industry: 'text',
});

module.exports = mongoose.model('Opportunity', OpportunitySchema);
