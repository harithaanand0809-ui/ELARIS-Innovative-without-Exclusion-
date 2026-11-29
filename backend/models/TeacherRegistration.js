const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  docKey: { type: String, required: true },
  docTitle: { type: String, required: true },
  category: {
    type: String,
    default: 'required_qualification',
  },
  isRequired: { type: Boolean, default: false },
  fileUrl: { type: String, default: '' },
  originalFileName: { type: String, default: '' },
  fileSize: { type: Number, default: 0 },
  mimeType: { type: String, default: '' },
  uploadedAt: { type: Date, default: Date.now },
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  rejectionReason: { type: String, default: '' },
  verifiedAt: { type: Date },
  verifiedBy: { type: String, default: '' },
});

const TeacherRegistrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    userId: { type: String, default: '' },
    templateType: {
      type: String,
      enum: ['teaching_professional', 'other_degree_professional', 'intern_trainee'],
      required: true,
    },
    registrationCategory: {
      type: String,
      required: true,
      // Template 1: 'B.Ed Qualified Teacher', 'D.El.Ed / D.T.Ed Qualified Teacher', 'M.Ed Qualified Teacher', 'B.P.Ed / Physical Education Teacher', 'Special Education Teacher', 'Early Childhood Education Professional', 'Other Teaching Qualification'
      // Template 2: 'Arts and Humanities Graduate', 'Science Graduate', 'Engineering Graduate', 'Computer Science / IT Professional', 'Commerce and Management Graduate', 'Medical and Healthcare Professional', 'Law Graduate', 'Polytechnic / Diploma Holder', 'Postgraduate Professional', 'Industry Expert', 'Other Degree Professional'
      // Template 3: 'Intern / Trainee'
    },
    status: {
      type: String,
      enum: [
        'Draft',
        'Pending Submission',
        'Pending Review',
        'Under Verification',
        'Under Review',
        'Additional Documents Required',
        'Approved',
        'Verified',
        'Rejected',
        'Internship In Progress',
        'Internship Completed',
        'Certificate Issued',
      ],
      default: 'Draft',
    },
    currentStep: { type: Number, default: 1, min: 1, max: 4 },
    stepsCompleted: {
      step1: { type: Boolean, default: false },
      step2: { type: Boolean, default: false },
      step3: { type: Boolean, default: false },
      step4: { type: Boolean, default: false },
    },

    // Step 1: Profile Details
    teacherProfile: {
      fullName: { type: String, required: true },
      profilePhoto: { type: String, default: '/assets/student -icons.png.jpeg' },
      email: { type: String, required: true, lowercase: true, trim: true },
      mobileNumber: { type: String, required: true },
      dateOfBirth: { type: String, default: '' },
      gender: { type: String, default: 'Prefer not to say' },
      residentialAddress: { type: String, default: '' },
      state: { type: String, default: 'Tamil Nadu' },
      district: { type: String, default: '' },
      pincode: { type: String, default: '' },

      // Template 1 Specific Fields
      teachingSubject: { type: String, default: '' },
      teachingExperience: { type: String, default: '' },
      currentEmploymentStatus: { type: String, default: '' },
      preferredTeachingMode: { type: String, enum: ['Online', 'Offline', 'Both', ''], default: 'Both' },

      // Template 2 Specific Fields
      highestQualification: { type: String, default: '' },
      degreeSpecialization: { type: String, default: '' },
      collegeUniversity: { type: String, default: '' },
      yearOfGraduation: { type: String, default: '' },
      currentProfessionalStatus: { type: String, default: '' },
      yearsOfWorkExperience: { type: String, default: '' },

      // Template 3: Intern / Trainee Specific Fields
      currentEducation: { type: String, default: '' },
      currentYearSemester: { type: String, default: '' },
      collegeInstitutionName: { type: String, default: '' },
      preferredInternshipDuration: { type: String, enum: ['3 Months', '6 Months', ''], default: '3 Months' },
    },

    // Step 2 & 4: Teaching Information & Expertise
    teachingInfo: {
      // Template 1 Fields
      subjectsCanTeach: [{ type: String }],
      gradeLevelsCanTeach: [{ type: String }],
      curriculumPreference: [{ type: String }],
      preferredTeachingMode: { type: String, default: 'Both' },
      languagesKnown: [{ type: String }],
      availableTeachingHours: { type: String, default: '' },

      // Template 2 Fields
      mainAreaOfExpertise: { type: String, default: '' },
      practicalSkills: [{ type: String }],
      industryExperience: { type: String, default: '' },
      learnerLevelsCanTeach: [{ type: String }],
    },

    // Step 2: Uploaded Documents
    documents: [DocumentSchema],

    // Step 3: Declaration
    declaration: {
      accepted: { type: Boolean, default: false },
      declarationText: { type: String, default: '' },
      acceptedAt: { type: Date },
    },

    // Step 4: Admin Verification & Decision
    adminVerification: {
      reviewedBy: { type: String, default: '' },
      reviewedAt: { type: Date },
      adminNotes: { type: String, default: '' },
      rejectionReason: { type: String, default: '' },
      additionalDocsRequested: [{ type: String }],
      authorizedPermissions: [{ type: String }],
    },

    // Internship Management Lifecycle (Template 3: Intern Trainee)
    internshipDetails: {
      internshipStatus: {
        type: String,
        enum: ['Not Started', 'In Progress', 'Completed', 'Terminated'],
        default: 'Not Started',
      },
      duration: { type: String, default: '3 Months' },
      startDate: { type: Date },
      expectedEndDate: { type: Date },
      actualEndDate: { type: Date },
      mentorAssigned: { type: String, default: '' },
      performanceScore: { type: Number, default: 0 },
      studentFeedback: { type: String, default: '' },
      adminRemarks: { type: String, default: '' },
      certificateIssued: { type: Boolean, default: false },
      certificateId: { type: String, default: '' },
      certificateIssuedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('TeacherRegistration', TeacherRegistrationSchema);
