const crypto = require('crypto');
const SkillCourse = require('../models/SkillCourse');
const SkillEnrollment = require('../models/SkillEnrollment');
const SkillLearnerProfile = require('../models/SkillLearnerProfile');
const SkillTutorRequest = require('../models/SkillTutorRequest');
const Tutor = require('../models/Tutor');
const User = require('../models/User');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const PrivateClassroom = require('../models/PrivateClassroom');
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Certificate = require('../models/Certificate');
const GovernmentEducationScheme = require('../models/GovernmentEducationScheme');
const Opportunity = require('../models/Opportunity');
const OpportunityApplication = require('../models/OpportunityApplication');
const CareerPathway = require('../models/CareerPathway');
const Book = require('../models/Book');
const Bookmark = require('../models/Bookmark');
const EbookProgress = require('../models/EbookProgress');
const StudyMaterial = require('../models/StudyMaterial');
const Notification = require('../models/Notification');
const PaymentTransaction = require('../models/PaymentTransaction');
const paymentGatewayService = require('../services/paymentGatewayService');
const { ensureSkillDataSeeded } = require('../utils/skillSeed');
const {
  SKILL_BOOK_CATEGORIES,
  deriveSkillCategory,
  syncOpenAccessSkillLibrary,
} = require('../services/skillLibrarySyncService');

const TECHNICAL_CATEGORIES = [
  'Web Development',
  'Programming Languages',
  'Artificial Intelligence & Machine Learning',
  'Database Management',
  'Cybersecurity',
  'Cloud Computing',
  'Networking & System Administration',
  'Mobile App Development',
  'Data Science & Analytics',
  'Software Development & Testing',
  'IoT & Embedded Systems',
  'Robotics & Automation',
];

const OFFICIAL_NSDC_SCHEMES = [
  {
    schemeId: 'SK-GOV-NSDC-01',
    schemeName: 'NSDC Training & Skill India Digital Hub Programmes',
    schemeCategory: 'NSDC Training Programmes',
    description:
      'Industry-aligned National Skill Qualification Framework (NSQF) short-term and upskilling programmes delivered via accredited NSDC training partners.',
    provider: 'National Skill Development Corporation (NSDC) / Ministry of Skill Development & Entrepreneurship (MSDE)',
    eligibility: 'Indian youth & working learners meeting NSQF course-specific entry qualifications (typically Class 8/10/12 or Graduate).',
    benefits: 'NSQF-aligned training, accredited practical assessment, and verified Skill India Digital certification upon assessment clearance.',
    trainingOptions: 'Classroom Centre Practicals, Blended Courses & Skill India Digital Online Modules',
    location: 'Pan-India accredited training centres & Online',
    applicationProcess: 'Register on Skill India Digital Hub with e-KYC, choose an accredited course/centre, and complete enrolment verification.',
    officialInformationLink: 'https://www.nsdcindia.org/',
    officialApplicationLink: 'https://www.skillindiadigital.gov.in/',
    lastVerifiedDate: '2026-11-25',
  },
  {
    schemeId: 'SK-GOV-PMKVY-01',
    schemeName: 'PMKVY 4.0 (Pradhan Mantri Kaushal Vikas Yojana)',
    schemeCategory: 'PMKVY / Skill India',
    description:
      'Flagship central skill certification scheme offering free Short-Term Training (STT), Recognition of Prior Learning (RPL), and Special Projects across emerging & traditional job roles.',
    provider: 'Ministry of Skill Development and Entrepreneurship (MSDE), Government of India',
    eligibility: 'Indian citizens (15–45 years) including school/college dropouts, unemployed youth, and existing workers under RPL.',
    benefits: 'Government-sponsored training at accredited centres, NSQF skill assessment & Skill India certificate (no trainee fee under eligible batches).',
    trainingOptions: 'Short-Term Training (150–600 hrs), Recognition of Prior Learning (RPL)',
    location: 'All States & UTs (PMKK / accredited centres)',
    applicationProcess: 'Browse active PMKVY 4.0 job roles via Skill India Digital Hub, select a nearby centre, and apply with Aadhaar e-KYC.',
    officialInformationLink: 'https://www.msde.gov.in/',
    officialApplicationLink: 'https://www.skillindiadigital.gov.in/',
    lastVerifiedDate: '2026-11-25',
  },
  {
    schemeId: 'SK-GOV-DDUGKY-01',
    schemeName: 'DDU-GKY (Deen Dayal Upadhyaya Grameen Kaushalya Yojana)',
    schemeCategory: 'DDU-GKY',
    description:
      'Placement-linked residential and non-residential skill training initiative focused on rural youth from poor and marginalised households.',
    provider: 'Ministry of Rural Development (MoRD), Government of India',
    eligibility: 'Rural youth aged 15–35 years from BPL / Antyodaya / SECC / SHG / MGNREGA worker households.',
    benefits: 'Free industry-linked residential/non-residential training, uniform, study materials, and post-placement tracking support.',
    trainingOptions: 'Residential & Non-Residential Placement-Linked Courses (3–12 months)',
    location: 'Rural districts across India (State Rural Livelihood Missions)',
    applicationProcess: 'Apply via Kaushal Panjee / DDU-GKY state mission portal or local Gram Panchayat / Block mobilisation camps.',
    officialInformationLink: 'https://ddugky.gov.in/',
    officialApplicationLink: 'https://ddugky.gov.in/',
    lastVerifiedDate: '2026-11-25',
  },
  {
    schemeId: 'SK-GOV-NAPS-01',
    schemeName: 'NAPS (National Apprenticeship Promotion Scheme)',
    schemeCategory: 'NAPS Apprenticeship',
    description:
      'On-the-job industrial apprenticeship combining basic theoretical instruction with real workplace shop-floor/office training and statutory stipend support.',
    provider: 'Ministry of Skill Development & Entrepreneurship (MSDE) / DGT / NSDC',
    eligibility: 'Youth aged 14+ (18+ for hazardous industries) meeting educational/ITI/skill criteria of the designated trade or optional trade.',
    benefits: 'Monthly apprenticeship stipend, hands-on industry exposure, and National Apprenticeship Certificate (NAC) / Skill Assessment.',
    trainingOptions: 'On-the-Job Industrial Apprenticeship (6–36 months)',
    location: 'Registered industrial & service establishments across India',
    applicationProcess: 'Register as Candidate on apprenticeshipindia.gov.in, complete Aadhaar e-KYC, and apply to active establishment contracts.',
    officialInformationLink: 'https://www.apprenticeshipindia.gov.in/',
    officialApplicationLink: 'https://www.apprenticeshipindia.gov.in/',
    lastVerifiedDate: '2026-11-25',
  },
];

function getLearnerIds(user) {
  if (!user) return [];
  return Array.from(
    new Set(
      [user.userId, user.id, user.portalLearnerId, user.studentId]
        .filter((v) => typeof v === 'string' && v.trim().length > 0)
    )
  );
}

function getPrimaryLearnerId(user) {
  return user?.userId || user?.id || user?.portalLearnerId || user?.studentId || '';
}

function getTimeCutoff(period) {
  const now = Date.now();
  switch ((period || 'all').toLowerCase()) {
    case 'month':
    case 'this month':
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    case '3months':
    case 'last 3 months':
      return new Date(now - 90 * 24 * 60 * 60 * 1000);
    case 'year':
    case 'this year':
      return new Date(new Date().getFullYear(), 0, 1);
    default:
      return null;
  }
}

async function getOrCreateLearnerProfile(user) {
  const primaryId = getPrimaryLearnerId(user);
  const ids = getLearnerIds(user);
  let profile = await SkillLearnerProfile.findOne({ userId: { $in: ids } });
  if (!profile && primaryId) {
    profile = await SkillLearnerProfile.create({
      userId: primaryId,
      portalLearnerId: user.portalLearnerId || user.studentId || '',
      fullName: user.name || 'Skill Learner',
      email: user.email || '',
      phone: user.phone || '',
      state: user.state || '',
      district: user.district || '',
      preferredLearningLanguage: user.preferredLanguage || 'en',
    });
  }
  return profile;
}

async function createNotificationSafe({ recipientId, title, message, type = 'system', link = '' }) {
  if (!recipientId) return null;
  try {
    const recentDup = await Notification.findOne({
      studentId: recipientId,
      title,
      link,
      createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
    }).lean();
    if (recentDup) return recentDup;
    return await Notification.create({
      id: `notif-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      studentId: recipientId,
      title,
      message,
      type,
      link,
      read: false,
    });
  } catch (err) {
    console.warn('[SkillNotification] Warning:', err.message);
    return null;
  }
}

function mapJobStatusLabel(status) {
  const map = {
    Saved: 'Saved',
    Interested: 'Saved',
    'Preparing Application': 'Application Started',
    'Ready to Apply': 'Application Started',
    'Application Started': 'Application Started',
    Applied: 'Applied',
    'Application Under Review': 'Under Review',
    'Under Review': 'Under Review',
    Shortlisted: 'Under Review',
    'Interview Scheduled': 'Interview Scheduled',
    Selected: 'Selected',
    Rejected: 'Rejected',
    Withdrawn: 'Closed',
    Closed: 'Closed',
  };
  return map[status] || status || 'Saved';
}

function mapUiStatusToDb(status) {
  const map = {
    Saved: 'Saved',
    Interested: 'Saved',
    'Application Started': 'Ready to Apply',
    'Preparing Application': 'Ready to Apply',
    Applied: 'Applied',
    'Under Review': 'Application Under Review',
    'Interview Scheduled': 'Interview Scheduled',
    Selected: 'Selected',
    Rejected: 'Rejected',
    Closed: 'Closed',
  };
  return map[status] || status || 'Saved';
}

function validateMeetUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/.+/i.test(trimmed)) return null;
  if (/example\.com|placeholder|fake|dummy/i.test(trimmed)) return null;
  return trimmed;
}

function parseMinutesOfDay(timeStr) {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(String(timeStr || ''));
  if (!m) return null;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const mer = (m[3] || '').toUpperCase();
  if (mer === 'PM' && hh < 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

function deriveSessionStatus({ dbStatus, startTime, endTime, createdAt, updatedAt }) {
  const s = String(dbStatus || '').toLowerCase();
  if (['inactive', 'suspended', 'unpublished', 'draft', 'cancelled'].includes(s)) return 'Cancelled';
  if (['archived', 'completed'].includes(s)) return 'Completed';

  // Check if current server clock falls inside scheduled time window
  const sMin = parseMinutesOfDay(startTime);
  const eMin = parseMinutesOfDay(endTime);
  if (sMin !== null && eMin !== null) {
    const now = new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    if (curMin >= sMin && curMin <= eMin) return 'Live';
  }

  if (createdAt && updatedAt && new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 120000) {
    return 'Rescheduled';
  }
  return 'Upcoming';
}

// 1. DASHBOARD SUMMARY + TIME FILTER + GOAL
exports.getDashboardSummary = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const ids = getLearnerIds(req.user);
    const cutoff = getTimeCutoff(req.query.period);
    const profile = await getOrCreateLearnerProfile(req.user);

    const dateQuery = cutoff ? { createdAt: { $gte: cutoff } } : {};
    const enrollQuery = { learnerId: { $in: ids }, ...(cutoff ? { enrolledAt: { $gte: cutoff } } : {}) };

    const [enrollments, submissions, certificates, applications, notifications] = await Promise.all([
      SkillEnrollment.find(enrollQuery).sort({ updatedAt: -1 }).lean(),
      AssessmentSubmission.find({ studentId: { $in: ids }, ...dateQuery }).lean(),
      Certificate.find({ studentId: { $in: ids }, ...(cutoff ? { issuedAt: { $gte: cutoff } } : {}) }).lean(),
      OpportunityApplication.find({ studentId: { $in: ids }, ...dateQuery }).lean(),
      Notification.find({ studentId: { $in: ids } }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const completedCourses = enrollments.filter((e) => e.status === 'COMPLETED').length;
    const coursesInProgress = enrollments.filter((e) => e.status !== 'COMPLETED').length;
    const overallProgress =
      enrollments.length > 0
        ? Math.round(enrollments.reduce((sum, e) => sum + (e.progressPercent || 0), 0) / enrollments.length)
        : 0;

    return res.json({
      success: true,
      period: req.query.period || 'all',
      selectedSkillGoal: profile?.selectedSkillGoal || '',
      progress: {
        overallProgress,
        completedCourses,
        earnedCertifications: certificates.length,
        coursesInProgress,
        enrolledCourses: enrollments.length,
        assessmentsCompleted: submissions.length,
        jobApplications: applications.length,
      },
      unreadNotifications: notifications.filter((n) => !n.read).length,
      recentEnrollments: enrollments.slice(0, 4),
    });
  } catch (err) {
    console.error('Skill getDashboardSummary error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load dashboard summary.' });
  }
};

exports.updateSkillGoal = async (req, res) => {
  try {
    const { goal } = req.body;
    const allowed = ['Learn Skills', 'Get Certified', 'Find a Job', 'Upgrade Skills', ''];
    if (!allowed.includes(goal)) {
      return res.status(400).json({ success: false, error: 'Invalid skill goal selection.' });
    }
    const profile = await getOrCreateLearnerProfile(req.user);
    profile.selectedSkillGoal = goal;
    await profile.save();
    return res.json({ success: true, selectedSkillGoal: profile.selectedSkillGoal });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 2. COURSES & ENROLMENT & MY LEARNING
exports.getCourses = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const { category = '', subCategory = '', search = '' } = req.query;
    const ids = getLearnerIds(req.user);

    const filter = { isActive: true };
    if (category && category !== 'ALL') filter.category = category;
    if (subCategory && subCategory !== 'ALL') filter.subCategory = subCategory;
    if (search && search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { subCategory: rx }, { description: rx }, { skillsGained: rx }];
    }

    const [courses, enrollments] = await Promise.all([
      SkillCourse.find(filter).sort({ category: 1, subCategory: 1, title: 1 }).lean(),
      SkillEnrollment.find({ learnerId: { $in: ids } }).lean(),
    ]);

    const enrolledMap = new Map(enrollments.map((e) => [e.courseId, e]));
    const enriched = courses.map((c) => {
      const en = enrolledMap.get(c.courseId);
      return {
        ...c,
        isEnrolled: Boolean(en),
        enrollment: en || null,
      };
    });

    return res.json({
      success: true,
      technicalCategories: TECHNICAL_CATEGORIES,
      courses: enriched,
    });
  } catch (err) {
    console.error('Skill getCourses error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load skill courses.' });
  }
};

exports.enrollInCourse = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const { courseId } = req.params;
    const learnerId = getPrimaryLearnerId(req.user);
    const ids = getLearnerIds(req.user);

    const course = await SkillCourse.findOne({ courseId, isActive: true }).lean();
    if (!course) {
      return res.status(404).json({ success: false, error: 'Skill course not found.' });
    }
    if (!course.enrolmentAvailable) {
      return res.status(400).json({ success: false, error: 'Enrolment is not currently open for this course.' });
    }

    const existing = await SkillEnrollment.findOne({ learnerId: { $in: ids }, courseId });
    if (existing) {
      return res.json({ success: true, alreadyEnrolled: true, enrollment: existing });
    }

    const enrollment = await SkillEnrollment.create({
      enrollmentId: `SKENR-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      learnerId,
      courseId: course.courseId,
      courseTitle: course.title,
      category: course.category,
      subCategory: course.subCategory,
      completedLessonIds: [],
      totalLessons: Math.max(1, course.lessons?.length || course.syllabus?.length || 1),
      progressPercent: 0,
      status: 'ENROLLED',
    });

    await createNotificationSafe({
      recipientId: learnerId,
      title: 'Course Enrolment Confirmed',
      message: `You enrolled in "${course.title}" (${course.category}).`,
      type: 'classroom',
      link: '/skill-development/my-learning',
    });

    return res.status(201).json({ success: true, enrollment });
  } catch (err) {
    if (err.code === 11000) {
      const existing = await SkillEnrollment.findOne({ learnerId: { $in: getLearnerIds(req.user) }, courseId: req.params.courseId });
      return res.json({ success: true, alreadyEnrolled: true, enrollment: existing });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getMyLearning = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const ids = getLearnerIds(req.user);
    const enrollments = await SkillEnrollment.find({ learnerId: { $in: ids } }).sort({ lastAccessedAt: -1 }).lean();
    const courseIds = enrollments.map((e) => e.courseId);
    const courses = await SkillCourse.find({ courseId: { $in: courseIds } }).lean();
    const courseMap = new Map(courses.map((c) => [c.courseId, c]));

    const items = enrollments
      .filter((e) => courseMap.has(e.courseId))
      .map((e) => ({
        enrollment: e,
        course: courseMap.get(e.courseId),
      }));

    return res.json({ success: true, items });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.toggleLessonProgress = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params;
    const ids = getLearnerIds(req.user);

    const enrollment = await SkillEnrollment.findOne({ learnerId: { $in: ids }, courseId });
    if (!enrollment) {
      return res.status(404).json({ success: false, error: 'You are not enrolled in this course.' });
    }

    const course = await SkillCourse.findOne({ courseId }).lean();
    const totalLessons = Math.max(1, course?.lessons?.length || enrollment.totalLessons || 1);
    const completedSet = new Set(enrollment.completedLessonIds || []);

    if (completedSet.has(lessonId)) {
      completedSet.delete(lessonId);
    } else {
      completedSet.add(lessonId);
    }

    const completedArr = Array.from(completedSet);
    const pct = Math.min(100, Math.round((completedArr.length / totalLessons) * 100));

    enrollment.completedLessonIds = completedArr;
    enrollment.totalLessons = totalLessons;
    enrollment.progressPercent = pct;
    enrollment.status = pct === 100 ? 'COMPLETED' : completedArr.length > 0 ? 'IN_PROGRESS' : 'ENROLLED';
    enrollment.completedAt = pct === 100 ? new Date() : null;
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();

    return res.json({ success: true, enrollment });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 3. TECHNICAL PAID TUTORS & REQUEST / PAYMENT / CLASSROOM WORKFLOW
exports.getTechnicalTutors = async (req, res) => {
  try {
    const { courseId = '', subCategory = '', teachingType = 'PUBLIC' } = req.query;
    const typeUpper = String(teachingType || 'PUBLIC').toUpperCase();
    const isPublic = typeUpper === 'PUBLIC';

    const query = {
      status: 'active',
      isVerified: true,
      ...(isPublic
        ? { offersPublicSkillTutor: true, publicTeachingFee: { $gt: 0 } }
        : { offersPrivateSkillTutor: true, privateTeachingFee: { $gt: 0 } }),
    };

    const tutors = await Tutor.find(query).lean();
    const filtered = tutors.filter((t) => {
      const courses = (t.technicalCoursesOffered || []).map((v) => String(v).toLowerCase());
      const cats = (t.technicalSkillCategories || []).map((v) => String(v).toLowerCase());
      const courseMatch = courseId
        ? courses.includes(String(courseId).toLowerCase()) ||
          (subCategory && cats.includes(String(subCategory).toLowerCase()))
        : subCategory
        ? cats.includes(String(subCategory).toLowerCase())
        : courses.length > 0 || cats.length > 0;
      return courseMatch;
    });

    return res.json({ success: true, teachingType: typeUpper, tutors: filtered });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.createSkillTutorRequest = async (req, res) => {
  try {
    const { tutorId, courseId, classroomType, preferredSchedule = '', learningMessage = '', teachingLanguages = [] } = req.body;
    const typeUpper = String(classroomType || '').toUpperCase();
    if (!['PUBLIC', 'PRIVATE'].includes(typeUpper)) {
      return res.status(400).json({ success: false, error: 'Teaching type must be PUBLIC or PRIVATE.' });
    }
    if (!tutorId || !courseId) {
      return res.status(400).json({ success: false, error: 'Course and teacher selection are required.' });
    }

    const [tutor, course] = await Promise.all([
      Tutor.findOne({ id: tutorId, status: 'active' }).lean(),
      SkillCourse.findOne({ courseId }).lean(),
    ]);
    if (!tutor || !course) {
      return res.status(404).json({ success: false, error: 'Selected teacher or technical course not found.' });
    }

    const fee = typeUpper === 'PUBLIC' ? Number(tutor.publicTeachingFee || 0) : Number(tutor.privateTeachingFee || 0);
    const enabled = typeUpper === 'PUBLIC' ? tutor.offersPublicSkillTutor : tutor.offersPrivateSkillTutor;
    if (!enabled || fee <= 0) {
      return res.status(400).json({
        success: false,
        error: `This teacher has not enabled paid ${typeUpper.toLowerCase()} instruction with a valid fee for this course.`,
      });
    }

    const ids = getLearnerIds(req.user);
    const learnerId = getPrimaryLearnerId(req.user);
    const duplicate = await SkillTutorRequest.findOne({
      learnerId: { $in: ids },
      tutorId: tutor.id,
      courseId: course.courseId,
      classroomType: typeUpper,
      status: { $in: ['Pending Approval', 'Accepted'] },
    }).lean();

    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: `You already have an active ${typeUpper.toLowerCase()} tutor request with ${tutor.name} for "${course.title}".`,
      });
    }

    const teacherUserId = tutor.userId || tutor.id;
    const request = await SkillTutorRequest.create({
      requestId: `SKREQ-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      classroomType: typeUpper,
      courseId: course.courseId,
      courseTitle: course.title,
      subCategory: course.subCategory,
      learnerId,
      learnerName: req.user.name || 'Skill Learner',
      learnerEmail: req.user.email || '',
      tutorId: tutor.id,
      teacherUserId,
      teacherName: tutor.name,
      teachingLanguages: Array.isArray(teachingLanguages) && teachingLanguages.length > 0 ? teachingLanguages : tutor.languages || ['English'],
      preferredSchedule: preferredSchedule.trim() || (typeUpper === 'PUBLIC' ? tutor.publicAvailability : tutor.privateAvailability),
      learningMessage: learningMessage.trim(),
      sessionDuration: tutor.privateSessionDuration || '60 mins',
      configuredFee: fee,
      confirmedFee: fee,
      status: 'Pending Approval',
      paymentStatus: 'Awaiting Acceptance',
    });

    await createNotificationSafe({
      recipientId: teacherUserId,
      title: `New Paid ${typeUpper === 'PUBLIC' ? 'Public' : 'Private'} Skill Tutor Request`,
      message: `${request.learnerName} requested ${typeUpper.toLowerCase()} instruction for "${course.title}" (Configured Fee: ₹${fee}).`,
      type: 'tutor',
      link: '/teacher/student-requests',
    });

    return res.status(201).json({ success: true, request });
  } catch (err) {
    console.error('createSkillTutorRequest error:', err);
    return res.status(500).json({ success: false, error: 'Failed to submit tutor request.' });
  }
};

exports.getMySkillTutorRequests = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    const requests = await SkillTutorRequest.find({ learnerId: { $in: ids } }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, requests });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.submitSkillPaymentReference = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { paymentMethod = 'UPI', paymentReference = '' } = req.body;
    const ids = getLearnerIds(req.user);

    if (!paymentReference.trim() || paymentReference.trim().length < 4) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid payment / UPI / bank transaction reference (at least 4 characters) after paying.',
      });
    }

    const request = await SkillTutorRequest.findOne({ requestId, learnerId: { $in: ids } });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Tutor request not found.' });
    }
    if (request.status !== 'Accepted') {
      return res.status(400).json({ success: false, error: 'Teacher must accept the request before payment submission.' });
    }
    if (request.paymentStatus === 'Paid') {
      return res.json({ success: true, request });
    }

    request.paymentMethod = paymentMethod;
    request.paymentReference = paymentReference.trim();
    request.paymentStatus = 'Payment Submitted - Pending Teacher Verification';
    request.paymentSubmittedAt = new Date();
    await request.save();

    await createNotificationSafe({
      recipientId: request.teacherUserId,
      title: 'Payment Proof Submitted for Verification',
      message: `${request.learnerName} submitted ${paymentMethod} reference "${request.paymentReference}" (₹${request.confirmedFee}) for "${request.courseTitle}". Please verify receipt in Student Requests.`,
      type: 'payment',
      link: '/teacher/student-requests',
    });

    return res.json({
      success: true,
      message: 'Payment reference submitted and awaiting teacher verification (no instant payment simulation used).',
      request,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 4. TEACHER SKILL TEACHING PREFERENCES & PAID REQUEST MANAGEMENT
exports.getTeacherSkillPreferences = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const teacherIds = getLearnerIds(req.user);
    const teacherUser = await User.findOne({ userId: { $in: teacherIds } }).lean();
    let tutor = await Tutor.findOne({
      $or: [{ userId: { $in: teacherIds } }, ...(req.user.email ? [{ name: teacherUser?.name }] : [])],
    }).lean();

    const courses = await SkillCourse.find({ category: 'Technical Skills', isActive: true })
      .select('courseId title subCategory difficultyLevel duration')
      .sort({ subCategory: 1, title: 1 })
      .lean();

    return res.json({
      success: true,
      technicalCategories: TECHNICAL_CATEGORIES,
      availableTechnicalCourses: courses,
      preferences: tutor
        ? {
            tutorId: tutor.id,
            offersPublicSkillTutor: Boolean(tutor.offersPublicSkillTutor),
            offersPrivateSkillTutor: Boolean(tutor.offersPrivateSkillTutor),
            technicalSkillCategories: tutor.technicalSkillCategories || [],
            technicalCoursesOffered: tutor.technicalCoursesOffered || [],
            publicTeachingFee: Number(tutor.publicTeachingFee || 0),
            privateTeachingFee: Number(tutor.privateTeachingFee || 0),
            privateSessionDuration: tutor.privateSessionDuration || '60 mins',
            publicAvailability: tutor.publicAvailability || 'Weekdays 06:00 PM – 08:00 PM',
            privateAvailability: tutor.privateAvailability || 'Weekends & Evenings by Appointment',
            languages: tutor.languages || ['English'],
            mode: tutor.mode || 'online',
          }
        : null,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateTeacherSkillPreferences = async (req, res) => {
  try {
    const teacherIds = getLearnerIds(req.user);
    const primaryTeacherId = getPrimaryLearnerId(req.user);
    const {
      offersPublicSkillTutor = false,
      offersPrivateSkillTutor = false,
      technicalSkillCategories = [],
      technicalCoursesOffered = [],
      publicTeachingFee = 0,
      privateTeachingFee = 0,
      privateSessionDuration = '60 mins',
      publicAvailability = '',
      privateAvailability = '',
      languages = ['English'],
      mode = 'online',
    } = req.body;

    if (offersPublicSkillTutor && Number(publicTeachingFee) <= 0) {
      return res.status(400).json({ success: false, error: 'Public Teaching Fee must be greater than ₹0 when Public Tutor is enabled.' });
    }
    if (offersPrivateSkillTutor && Number(privateTeachingFee) <= 0) {
      return res.status(400).json({ success: false, error: 'Private Teaching Fee must be greater than ₹0 when Private Tutor is enabled.' });
    }

    const teacherUser = await User.findOne({ userId: { $in: teacherIds } }).lean();
    let tutor = await Tutor.findOne({
      $or: [{ userId: { $in: teacherIds } }, ...(teacherUser?.name ? [{ name: teacherUser.name }] : [])],
    });

    if (!tutor) {
      tutor = new Tutor({
        id: `tut-${Date.now().toString().slice(-6)}`,
        userId: primaryTeacherId,
        name: teacherUser?.name || req.user.name || 'ELARIS Educator',
        subject: technicalSkillCategories[0] || 'Technical Skills',
        qualification: teacherUser?.qualifications || 'Verified Faculty Educator',
        experience: teacherUser?.teachingExperience || '3+ years teaching',
        isVerified: true,
        status: 'active',
        freeOrPaid: 'paid',
      });
    }

    tutor.userId = tutor.userId || primaryTeacherId;
    tutor.offersPublicSkillTutor = Boolean(offersPublicSkillTutor);
    tutor.offersPrivateSkillTutor = Boolean(offersPrivateSkillTutor);
    tutor.technicalSkillCategories = Array.isArray(technicalSkillCategories) ? technicalSkillCategories : [];
    tutor.technicalCoursesOffered = Array.isArray(technicalCoursesOffered) ? technicalCoursesOffered : [];
    tutor.publicTeachingFee = Number(publicTeachingFee || 0);
    tutor.privateTeachingFee = Number(privateTeachingFee || 0);
    tutor.privateSessionDuration = String(privateSessionDuration || '60 mins');
    if (publicAvailability) tutor.publicAvailability = String(publicAvailability);
    if (privateAvailability) tutor.privateAvailability = String(privateAvailability);
    if (Array.isArray(languages) && languages.length > 0) tutor.languages = languages;
    if (['online', 'offline', 'both'].includes(mode)) tutor.mode = mode;
    if (offersPublicSkillTutor || offersPrivateSkillTutor) tutor.freeOrPaid = 'paid';
    tutor.updatedAt = new Date();
    await tutor.save();

    return res.json({ success: true, preferences: tutor });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getTeacherSkillRequests = async (req, res) => {
  try {
    const teacherIds = getLearnerIds(req.user);
    const tutor = await Tutor.findOne({ userId: { $in: teacherIds } }).lean();
    const query = tutor
      ? { $or: [{ teacherUserId: { $in: teacherIds } }, { tutorId: tutor.id }] }
      : { teacherUserId: { $in: teacherIds } };

    const requests = await SkillTutorRequest.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, requests });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.decideSkillTutorRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { decision, note = '' } = req.body;
    if (!['Accepted', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, error: 'Decision must be Accepted or Rejected.' });
    }

    const request = await SkillTutorRequest.findOne({ requestId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Skill tutor request not found.' });
    }

    request.status = decision;
    request.teacherDecisionNote = String(note || '');

    if (decision === 'Accepted') {
      if (!request.orderId) {
        const order = await paymentGatewayService.createOrder({
          studentId: request.learnerId,
          studentName: request.learnerName,
          studentEmail: request.learnerEmail,
          teacherId: request.teacherUserId,
          teacherName: request.teacherName,
          classroomId: request.courseId,
          classroomName: `${request.courseTitle} (${request.classroomType} Skill Instruction)`,
          classroomType: request.classroomType,
          grossAmount: request.confirmedFee || request.configuredFee,
          paymentMethod: 'UPI',
          notes: `Paid technical teaching (${request.classroomType}) for ${request.courseTitle}`,
        });
        request.orderId = order.orderId;
        request.transactionId = order.transactionId;
      }
      request.paymentStatus = 'Awaiting Payment';

      await createNotificationSafe({
        recipientId: request.learnerId,
        title: `${request.classroomType === 'PUBLIC' ? 'Public' : 'Private'} Tutor Request Accepted`,
        message: `${request.teacherName} accepted your "${request.courseTitle}" request. Confirmed Fee: ₹${request.confirmedFee}. Open Skill Courses to view payment instructions.`,
        type: 'tutor',
        link: '/skill-development/skill-courses',
      });
    } else {
      request.paymentStatus = 'Rejected';
      await createNotificationSafe({
        recipientId: request.learnerId,
        title: 'Tutor Request Declined',
        message: `${request.teacherName} declined your request for "${request.courseTitle}". ${note || ''}`,
        type: 'tutor',
        link: '/skill-development/skill-courses',
      });
    }

    await request.save();
    return res.json({ success: true, request });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.verifySkillTutorPayment = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await SkillTutorRequest.findOne({ requestId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Skill tutor request not found.' });
    }
    if (!request.paymentReference && !req.body.overrideReference) {
      return res.status(400).json({
        success: false,
        error: 'Learner has not submitted a payment transaction reference yet.',
      });
    }

    if (request.orderId) {
      await paymentGatewayService.verifyAndCompletePayment({
        orderId: request.orderId,
        paymentGatewayReference: request.paymentReference || req.body.overrideReference,
        paymentMethod: request.paymentMethod || 'UPI',
      });
    }

    request.paymentStatus = 'Paid';
    request.paymentVerifiedAt = new Date();
    await request.save();

    await createNotificationSafe({
      recipientId: request.learnerId,
      title: 'Teaching Fee Payment Verified',
      message: `Your payment of ₹${request.confirmedFee} for "${request.courseTitle}" was verified by ${request.teacherName}. Classroom scheduling is unlocked.`,
      type: 'payment',
      link: '/skill-development/skill-courses',
    });

    return res.json({ success: true, request });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.scheduleSkillClassroom = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { className = '', scheduleDay = 'Sat–Sun', startTime = '06:00 PM', endTime = '07:00 PM', meetUrl = '', description = '' } = req.body;

    const request = await SkillTutorRequest.findOne({ requestId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Tutor request not found.' });
    }
    if (request.paymentStatus !== 'Paid') {
      return res.status(400).json({
        success: false,
        error: 'Verified fee payment (Paid status) is required before scheduling the classroom.',
      });
    }
    if (request.scheduledClassroomId) {
      return res.json({ success: true, alreadyScheduled: true, request });
    }

    const cleanMeet = String(meetUrl || '').trim();
    const resolvedTitle = String(className || '').trim() || `${request.courseTitle} (${request.classroomType === 'PUBLIC' ? 'Public Cohort' : '1-on-1 Private'})`;

    if (request.classroomType === 'PUBLIC') {
      // Strictly Public Class + Enrollment (NEVER creates PrivateClassroom)
      const classId = `cls-sk-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const newPublicClass = await Class.create({
        id: classId,
        className: resolvedTitle,
        teacher: request.teacherName,
        teacherId: request.teacherUserId,
        subject: request.courseTitle,
        department: `Skill Development – ${request.subCategory || 'Technical'}`,
        grade: 'Skill Learner',
        description: description || `Teacher-led paid public skill cohort for ${request.courseTitle}.`,
        targetAudience: 'Skill Development Learners',
        day: scheduleDay,
        startTime,
        endTime,
        capacity: 50,
        enrolled: 1,
        mode: 'online',
        meetUrl: cleanMeet || null,
        hasValidMeetUrl: Boolean(cleanMeet && cleanMeet.startsWith('http')),
        status: 'published',
        isPublic: true,
      });

      await Enrollment.findOneAndUpdate(
        { classId: newPublicClass.id, studentId: request.learnerId },
        {
          id: `enr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          classId: newPublicClass.id,
          studentId: request.learnerId,
          studentName: request.learnerName,
          classroomType: 'PUBLIC',
          status: 'ACTIVE',
        },
        { upsert: true }
      );

      request.scheduledClassroomId = newPublicClass.id;
      request.scheduledClassName = resolvedTitle;
      request.meetUrl = cleanMeet;
      request.classCode = newPublicClass.id.toUpperCase();
      request.classSchedule = `${scheduleDay} (${startTime} – ${endTime})`;
      request.status = 'Scheduled';
    } else {
      // Strictly PrivateClassroom linked ONLY to this learnerId (NEVER creates Public Class)
      const pvtId = `pvt-sk-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const code = `ELARIS-SK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const pvtClass = await PrivateClassroom.create({
        classId: pvtId,
        code,
        className: resolvedTitle,
        subject: request.courseTitle,
        teacherName: request.teacherName,
        teacherId: request.teacherUserId,
        department: `Skill Development – ${request.subCategory || 'Technical'}`,
        description: description || `Private technical mentorship session for ${request.courseTitle}.`,
        schedule: `${scheduleDay} (${startTime} – ${endTime})`,
        status: 'ACTIVE',
        members: [request.learnerId],
        enrollments: [
          {
            enrollmentId: `PVT-ENR-${Date.now()}`,
            studentId: request.learnerId,
            studentName: request.learnerName,
            status: 'ACTIVE',
          },
        ],
        meetUrl: cleanMeet || null,
        hasValidMeetUrl: Boolean(cleanMeet && cleanMeet.startsWith('http')),
      });

      request.scheduledClassroomId = pvtClass.classId;
      request.scheduledClassName = resolvedTitle;
      request.meetUrl = cleanMeet;
      request.classCode = pvtClass.code;
      request.classSchedule = pvtClass.schedule;
      request.status = 'Scheduled';
    }

    await request.save();

    await createNotificationSafe({
      recipientId: request.learnerId,
      title: `${request.classroomType === 'PUBLIC' ? 'Public' : 'Private'} Skill Classroom Scheduled`,
      message: `${request.teacherName} scheduled "${resolvedTitle}" (${request.classSchedule}). Open ${request.classroomType === 'PUBLIC' ? 'Public Classroom' : 'Private Classroom'} to view details.`,
      type: 'classroom',
      link: request.classroomType === 'PUBLIC' ? '/skill-development/public-classroom' : '/skill-development/private-classroom',
    });

    return res.json({ success: true, request });
  } catch (err) {
    console.error('scheduleSkillClassroom error:', err);
    return res.status(500).json({ success: false, error: 'Failed to schedule classroom.' });
  }
};

// 5. PUBLIC & PRIVATE CLASSROOMS (STRICTLY SEPARATED + ACTUAL GOOGLE MEET INTEGRATION)
exports.getPublicClassrooms = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    const [enrollments, profile] = await Promise.all([
      Enrollment.find({ studentId: { $in: ids }, classroomType: 'PUBLIC', status: 'ACTIVE' }).lean(),
      getOrCreateLearnerProfile(req.user),
    ]);
    const enrolledClassIds = Array.from(new Set(enrollments.map((e) => e.classId)));

    // Include published public classrooms PLUS any previously enrolled classes so cancellations/updates remain visible
    const classes = await Class.find({
      isPublic: true,
      isDeleted: { $ne: true },
      $or: [{ status: 'published' }, ...(enrolledClassIds.length > 0 ? [{ id: { $in: enrolledClassIds } }] : [])],
    })
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    const statusMap = new Map(
      (profile?.classroomStatuses || [])
        .filter((s) => s.classroomType === 'PUBLIC')
        .map((s) => [s.classroomId, s.status])
    );
    const enrolledSet = new Set(enrolledClassIds);

    const classrooms = classes.map((c) => {
      const explicitStatus = statusMap.get(c.id);
      const isJoined = explicitStatus === 'Joined' || enrolledSet.has(c.id);
      const meetUrl = validateMeetUrl(c.meetUrl);
      const sessionStatus = deriveSessionStatus({
        dbStatus: c.status,
        startTime: c.startTime,
        endTime: c.endTime,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      });
      const canJoin = Boolean(meetUrl && !['Cancelled', 'Completed'].includes(sessionStatus));
      return {
        classroomId: c.id,
        className: c.className || `${c.subject} Public Classroom`,
        courseName: c.subject,
        teacherName: c.teacher,
        teacherId: c.teacherId || '',
        description: c.description || 'Teacher-led live public skill instruction.',
        learningLevel: c.grade || 'All Skill Levels',
        teachingLanguage: 'English',
        schedule: `${c.day} (${c.startTime} – ${c.endTime})`,
        sessionStatus,
        status: sessionStatus === 'Cancelled' ? 'Cancelled' : sessionStatus === 'Completed' ? 'Completed' : 'Available',
        meetUrl,
        hasValidMeetUrl: Boolean(meetUrl),
        googleClassroomLink: meetUrl,
        canJoin,
        classCode: c.id,
        learnerJoinState:
          sessionStatus === 'Cancelled' || sessionStatus === 'Completed'
            ? 'Closed'
            : explicitStatus || (isJoined ? 'Awaiting Confirmation' : 'Available'),
        updatedAt: c.updatedAt || c.createdAt,
      };
    });

    return res.json({ success: true, classrooms });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getPrivateClassrooms = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    // Strict authorization: ONLY private classrooms explicitly assigned to this learner's IDs
    const [pvtList, profile] = await Promise.all([
      PrivateClassroom.find({ isDeleted: { $ne: true }, members: { $in: ids } }).sort({ updatedAt: -1, createdAt: -1 }).lean(),
      getOrCreateLearnerProfile(req.user),
    ]);

    const statusMap = new Map(
      (profile?.classroomStatuses || [])
        .filter((s) => s.classroomType === 'PRIVATE')
        .map((s) => [s.classroomId, s.status])
    );

    const classrooms = pvtList.map((c) => {
      const meetUrl = validateMeetUrl(c.meetUrl);
      const timeRange = String(c.schedule || '').split('(')[1]?.replace(')', '') || '';
      const [startPart, endPart] = timeRange.split(/–|-/);
      const sessionStatus = deriveSessionStatus({
        dbStatus: c.status,
        startTime: startPart?.trim(),
        endTime: endPart?.trim(),
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      });
      const canJoin = Boolean(meetUrl && !['Cancelled', 'Completed'].includes(sessionStatus));
      return {
        classroomId: c.classId,
        className: c.className,
        courseName: c.subject,
        teacherName: c.teacherName,
        teacherId: c.teacherId || '',
        description: c.description || 'Assigned private classroom cohort.',
        learningLevel: c.department || 'Skill Learner',
        teachingLanguage: 'English',
        scheduledSessions: c.schedule || 'By Teacher Schedule',
        sessionStatus,
        invitationStatus:
          sessionStatus === 'Cancelled' || sessionStatus === 'Completed'
            ? 'Closed'
            : statusMap.get(c.classId) || 'Available',
        meetUrl,
        hasValidMeetUrl: Boolean(meetUrl),
        googleClassroomLink: meetUrl,
        canJoin,
        classCode: c.code,
        learningMaterials: c.learningMaterials || [],
        assignments: c.assignments || [],
        announcements: c.announcements || [],
        updatedAt: c.updatedAt || c.createdAt,
      };
    });

    return res.json({ success: true, classrooms });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateGoogleClassroomState = async (req, res) => {
  try {
    const { classroomId, classroomType, nextState } = req.body;
    const allowedStates = ['Available', 'Invitation Opened', 'Awaiting Confirmation', 'Joined', 'Closed'];
    if (!classroomId || !['PUBLIC', 'PRIVATE'].includes(classroomType) || !allowedStates.includes(nextState)) {
      return res.status(400).json({ success: false, error: 'Invalid classroom state update payload.' });
    }

    // Do not allow marking Joined without verified backend membership/invitation link or code match
    if (classroomType === 'PRIVATE') {
      const hasAccess = await PrivateClassroom.exists({
        classId: classroomId,
        members: { $in: getLearnerIds(req.user) },
        isDeleted: { $ne: true },
      });
      if (!hasAccess) {
        return res.status(403).json({ success: false, error: 'You are not authorized for this private classroom.' });
      }
    }

    const profile = await getOrCreateLearnerProfile(req.user);
    const list = profile.classroomStatuses || [];
    const idx = list.findIndex((s) => s.classroomId === classroomId && s.classroomType === classroomType);
    if (idx >= 0) {
      list[idx].status = nextState;
      list[idx].updatedAt = new Date();
    } else {
      list.push({ classroomId, classroomType, status: nextState, updatedAt: new Date() });
    }
    profile.classroomStatuses = list;
    await profile.save();

    return res.json({ success: true, state: nextState });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 6. PRACTICE & ASSESSMENTS + CERTIFICATIONS
exports.getPracticeAndAssessments = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const ids = getLearnerIds(req.user);
    const [assessments, submissions, enrollments] = await Promise.all([
      Assessment.find({ isPublished: true, department: { $in: ['Skill Development', 'General', 'B.E. Computer Science and Engineering'] } })
        .sort({ createdAt: -1 })
        .lean(),
      AssessmentSubmission.find({ studentId: { $in: ids } }).sort({ submittedAt: -1 }).lean(),
      SkillEnrollment.find({ learnerId: { $in: ids } }).lean(),
    ]);

    return res.json({ success: true, assessments, submissions, enrollments });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.submitSkillAssessment = async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { answers = {} } = req.body;
    const learnerId = getPrimaryLearnerId(req.user);
    const ids = getLearnerIds(req.user);

    const assessment = await Assessment.findOne({ id: assessmentId }).lean();
    if (!assessment) {
      return res.status(404).json({ success: false, error: 'Assessment not found.' });
    }

    const priorCount = await AssessmentSubmission.countDocuments({ assessmentId, studentId: { $in: ids } });
    if (assessment.maxAttempts && priorCount >= assessment.maxAttempts && !assessment.allowRetake) {
      return res.status(400).json({ success: false, error: 'Maximum attempt limit reached for this assessment.' });
    }

    let totalScore = 0;
    let totalMax = 0;
    let correctCount = 0;
    const questionBreakdown = [];
    const gradedAnswers = (assessment.questions || []).map((q) => {
      const chosen = answers[q.id];
      const marks = q.marks || 5;
      totalMax += marks;
      const isCorrect = Number(chosen) === Number(q.correctOptionIndex);
      if (isCorrect) {
        totalScore += marks;
        correctCount++;
      }
      const selectedIdx = typeof chosen === 'number' ? chosen : Number(chosen ?? -1);
      questionBreakdown.push({
        questionId: q.id,
        questionText: q.question,
        questionType: q.type || 'MCQ',
        studentAnswer: selectedIdx >= 0 && q.options ? q.options[selectedIdx] : '',
        correctAnswer: q.options ? q.options[q.correctOptionIndex] : '',
        isCorrect,
        marksAwarded: isCorrect ? marks : 0,
        maxMarks: marks,
        explanation: q.explanation || '',
      });
      return {
        questionId: q.id,
        selectedOptionIndex: selectedIdx,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        marksAwarded: isCorrect ? marks : 0,
        explanation: q.explanation || '',
      };
    });

    const totalQuestions = (assessment.questions || []).length;
    const percentageScore = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
    const passed = percentageScore >= 60;

    const submission = await AssessmentSubmission.create({
      id: `sub-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      assessmentId,
      assessmentTitle: assessment.title,
      subject: assessment.subject || 'Skill Development',
      studentId: learnerId,
      studentName: req.user.name || 'Skill Learner',
      teacherId: assessment.teacherId || '',
      answers,
      score: totalScore,
      totalMarks: totalMax,
      percentage: percentageScore,
      totalQuestions,
      correctAnswers: correctCount,
      incorrectAnswers: Math.max(0, totalQuestions - correctCount),
      unanswered: 0,
      status: 'GRADED',
      questionBreakdown,
      attemptNumber: priorCount + 1,
      submittedAt: new Date(),
    });

    await createNotificationSafe({
      recipientId: learnerId,
      title: `Assessment Completed: ${assessment.title}`,
      message: `You scored ${totalScore}/${totalMax} (${percentageScore}%). ${passed ? 'Passing benchmark met.' : 'Review explanations and try again.'}`,
      type: 'assignment',
      link: '/skill-development/practice',
    });

    return res.json({
      success: true,
      submission: { ...submission.toObject(), passed },
      gradedAnswers,
    });
  } catch (err) {
    console.error('submitSkillAssessment error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getCertifications = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const ids = getLearnerIds(req.user);
    const emailFilter = req.user?.email ? [{ studentEmail: String(req.user.email).toLowerCase() }] : [];
    const certFilter = { $or: [{ studentId: { $in: ids } }, ...emailFilter] };

    const [rawCertificates, skillAssessments, submissions, enrollments] = await Promise.all([
      Certificate.find(certFilter).sort({ issuedAt: -1 }).lean(),
      Assessment.find({ department: 'Skill Development', isPublished: true }).lean(),
      AssessmentSubmission.find({ studentId: { $in: ids }, percentage: { $gte: 60 } }).lean(),
      SkillEnrollment.find({ learnerId: { $in: ids } }).lean(),
    ]);

    const earnedCertificates = rawCertificates.map((c) => {
      const resolvedStatus =
        c.verificationStatus ||
        (String(c.status || '').toUpperCase() === 'REVOKED' ? 'Revoked' : 'Valid');
      return {
        ...c,
        certificateName: c.achievementTitle || c.title,
        issuingTeacher: c.metadata?.teacherName || c.issuedBy || c.issuingAuthority || 'ELARIS Faculty',
        issuingOrganization: c.issuingOrganization || 'ELARIS Inclusive Education & Academic Council',
        verificationStatus: resolvedStatus,
        downloadEndpoint: `/api/certificates/download/${encodeURIComponent(c.certificateId || c.certificateNumber)}`,
      };
    });

    const passedIds = new Set(submissions.map((s) => s.assessmentId));
    const eligibleAssessments = skillAssessments.map((a) => ({
      assessmentId: a.id,
      title: a.title,
      subject: a.subject,
      totalMarks: a.totalMarks,
      durationMinutes: a.durationMinutes,
      passedByLearner: passedIds.has(a.id),
      requirementNote: 'Requires >= 60% assessment score plus authorized Teacher Portal issuance.',
    }));

    return res.json({
      success: true,
      earnedCertificates,
      eligibleAssessments,
      completedCoursesCount: enrollments.filter((e) => e.status === 'COMPLETED').length,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 6B. UPGRADE SKILLS WORKBENCH (Recommends Intermediate/Advanced improvements without duplicating catalog)
exports.getUpgradeSkillsData = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const ids = getLearnerIds(req.user);
    const [profile, enrollments, submissions, allCourses, assessments] = await Promise.all([
      getOrCreateLearnerProfile(req.user),
      SkillEnrollment.find({ learnerId: { $in: ids } }).lean(),
      AssessmentSubmission.find({ studentId: { $in: ids } }).sort({ submittedAt: -1 }).lean(),
      SkillCourse.find({ isActive: true }).lean(),
      Assessment.find({ department: 'Skill Development', isPublished: true }).lean(),
    ]);

    const enrolledCourseMap = new Map(enrollments.map((e) => [e.courseId, e]));
    const courseById = new Map(allCourses.map((c) => [c.courseId, c]));

    const currentSkillsSet = new Set(profile?.interestedSkillAreas || []);
    for (const en of enrollments) {
      if (en.subCategory) currentSkillsSet.add(en.subCategory);
      const c = courseById.get(en.courseId);
      for (const sk of c?.skillsGained || []) currentSkillsSet.add(sk);
    }

    const availableSkillAreas = Array.from(
      new Set(allCourses.map((c) => c.subCategory).filter(Boolean))
    ).sort();

    const selectedSkillsToImprove =
      Array.isArray(profile?.skillsToImprove) && profile.skillsToImprove.length > 0
        ? profile.skillsToImprove
        : Array.isArray(profile?.interestedSkillAreas) && profile.interestedSkillAreas.length > 0
        ? profile.interestedSkillAreas
        : [];

    const activeFocusSkills =
      selectedSkillsToImprove.length > 0
        ? selectedSkillsToImprove
        : enrollments.length > 0
        ? Array.from(new Set(enrollments.map((e) => e.subCategory).filter(Boolean)))
        : ['Web Development', 'Programming Languages'];

    const matchesSkillFocus = (targetText, skillsList) => {
      const hay = String(targetText || '').toLowerCase();
      if (!hay) return false;
      const stopWords = new Set(['and', 'the', 'for', 'with', 'skills', 'skill', 'development', 'engineering', 'foundations']);
      return skillsList.some((sk) => {
        const s = String(sk || '').toLowerCase().trim();
        if (!s) return false;
        if (hay.includes(s)) return true;
        const tokens = s.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !stopWords.has(w));
        return tokens.some((tok) => hay.includes(tok));
      });
    };

    // Recommend ONLY Intermediate / Advanced tracks aligned with learner focus (never auto-assign!)
    const recommendedCourses = allCourses
      .filter((c) => {
        const en = enrolledCourseMap.get(c.courseId);
        if (en && en.status === 'COMPLETED') return false;
        const isUpgradable = c.difficultyLevel === 'Intermediate' || c.difficultyLevel === 'Advanced';
        const matchesFocus = matchesSkillFocus(
          `${c.subCategory || ''} ${c.category || ''} ${(c.skillsGained || []).join(' ')}`,
          activeFocusSkills
        );
        return isUpgradable && matchesFocus;
      })
      .slice(0, 8)
      .map((c) => ({
        ...c,
        isEnrolled: enrolledCourseMap.has(c.courseId),
        enrollment: enrolledCourseMap.get(c.courseId) || null,
      }));

    // Progress per selected skill (derived from real enrollments + assessment scores)
    const skillProgress = activeFocusSkills.map((skillName) => {
      const matchingEnrollments = enrollments.filter(
        (e) =>
          String(e.subCategory || '').toLowerCase().includes(skillName.toLowerCase()) ||
          String(e.courseTitle || '').toLowerCase().includes(skillName.toLowerCase())
      );
      const matchingSubs = submissions.filter((s) =>
        String(s.subject || s.assessmentTitle || '').toLowerCase().includes(skillName.toLowerCase())
      );
      const avgPct =
        matchingEnrollments.length > 0
          ? Math.round(matchingEnrollments.reduce((s, e) => s + (e.progressPercent || 0), 0) / matchingEnrollments.length)
          : 0;
      const bestScore =
        matchingSubs.length > 0 ? Math.max(...matchingSubs.map((s) => Number(s.percentage || 0))) : null;
      return {
        skill: skillName,
        enrolledCourses: matchingEnrollments.length,
        completedCourses: matchingEnrollments.filter((e) => e.status === 'COMPLETED').length,
        progressPercent: avgPct,
        bestAssessmentScore: bestScore,
      };
    });

    const practicalProjects = Array.from(
      new Set(recommendedCourses.flatMap((c) => c.practicalProjects || []))
    ).slice(0, 8);

    const bestSubByAsmt = new Map();
    for (const s of submissions) {
      if (!bestSubByAsmt.has(s.assessmentId) || (s.percentage || 0) > bestSubByAsmt.get(s.assessmentId).percentage) {
        bestSubByAsmt.set(s.assessmentId, s);
      }
    }
    let relevantAssessments = assessments
      .filter((a) => matchesSkillFocus(`${a.subject || ''} ${a.title || ''}`, activeFocusSkills))
      .slice(0, 6);
    if (relevantAssessments.length === 0) {
      relevantAssessments = assessments.slice(0, 4);
    }
    relevantAssessments = relevantAssessments.map((a) => ({
        assessmentId: a.id,
        title: a.title,
        subject: a.subject,
        totalMarks: a.totalMarks,
        durationMinutes: a.durationMinutes,
        bestScore: bestSubByAsmt.get(a.id)?.percentage ?? null,
      }));

    const suggestedNextSteps = [];
    if (selectedSkillsToImprove.length === 0) {
      suggestedNextSteps.push('Select 1–3 target skills above to personalize your upgrade track.');
    }
    const incompleteEnrolled = enrollments.find((e) => e.status !== 'COMPLETED');
    if (incompleteEnrolled) {
      suggestedNextSteps.push(
        `Complete your active course "${incompleteEnrolled.courseTitle}" (${incompleteEnrolled.progressPercent}% finished) in My Learning.`
      );
    } else if (recommendedCourses[0]) {
      suggestedNextSteps.push(
        `Review prerequisite topics and consider enrolling in "${recommendedCourses[0].title}" (${recommendedCourses[0].difficultyLevel}).`
      );
    }
    if (relevantAssessments.some((a) => a.bestScore === null || a.bestScore < 60)) {
      suggestedNextSteps.push('Attempt an intermediate assessment in Practice & Assessment to benchmark your skill readiness.');
    }
    if (practicalProjects.length > 0) {
      suggestedNextSteps.push(`Build the practical project: "${practicalProjects[0]}".`);
    }

    return res.json({
      success: true,
      currentSkillLevel: profile?.currentSkillLevel || 'Beginner',
      currentSkills: Array.from(currentSkillsSet),
      selectedSkillsToImprove,
      availableSkillAreas,
      skillProgress,
      recommendedCourses,
      practicalProjects,
      relevantAssessments,
      suggestedNextSteps,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateUpgradeSkillsSelection = async (req, res) => {
  try {
    const { skillsToImprove, currentSkillLevel } = req.body || {};
    const profile = await getOrCreateLearnerProfile(req.user);
    if (Array.isArray(skillsToImprove)) {
      profile.skillsToImprove = skillsToImprove.map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
    }
    if (currentSkillLevel && ['Beginner', 'Intermediate', 'Advanced', 'Professional Transition'].includes(currentSkillLevel)) {
      profile.currentSkillLevel = currentSkillLevel;
    }
    await profile.save();
    return res.json({
      success: true,
      skillsToImprove: profile.skillsToImprove,
      currentSkillLevel: profile.currentSkillLevel,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 7. GOVERNMENT & NSDC SCHEMES + JOBS & INTERNSHIPS + CAREER GUIDANCE + RESOURCES
exports.getSchemes = async (req, res) => {
  try {
    const { search = '', category = 'ALL' } = req.query;
    const dbSchemes = await GovernmentEducationScheme.find({
      $or: [{ schemeName: /Skill|NSDC|Apprenticeship|Vocational|Employment|Startup/i }, { schemeCategory: 'Grants and Assistance' }],
    })
      .limit(20)
      .lean();

    const mappedDb = dbSchemes.map((s) => ({
      schemeId: s.schemeId,
      schemeName: s.schemeName,
      schemeCategory: s.schemeCategory || 'State Skill Development Schemes',
      description: s.schemeDescription,
      provider: s.ministryOrDepartment,
      eligibility: (s.eligibilityRequirements || []).join(', ') || 'See official portal eligibility rules',
      benefits: s.benefitsProvided,
      trainingOptions: (s.eligibleEducationLevel || []).join(', ') || 'Multiple training tracks',
      location: s.stateOrUt || 'India',
      applicationProcess: s.applicationProcess,
      officialInformationLink: s.officialInformationLink,
      officialApplicationLink: s.officialApplicationLink || s.officialInformationLink,
      lastVerifiedDate: s.lastVerifiedDate || '2026-11-20',
    }));

    let combined = [...OFFICIAL_NSDC_SCHEMES, ...mappedDb];
    if (category && category !== 'ALL') {
      combined = combined.filter((s) =>
        s.schemeCategory.toLowerCase().includes(String(category).toLowerCase()) ||
        s.schemeName.toLowerCase().includes(String(category).toLowerCase())
      );
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      combined = combined.filter(
        (s) =>
          s.schemeName.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.provider.toLowerCase().includes(q) ||
          s.schemeCategory.toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, schemes: combined });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getJobsAndApplications = async (req, res) => {
  try {
    const {
      type = 'ALL',
      workMode = 'ALL',
      location = '',
      search = '',
      page = '1',
      limit = '24',
    } = req.query;
    const ids = getLearnerIds(req.user);

    const oppQuery = { publicationStatus: 'Published' };
    if (type === 'Regular Jobs' || type === 'Jobs') {
      oppQuery.opportunityType = { $in: ['Full-Time Job', 'Part-Time Job', 'Remote / WFH', 'Government / PSU'] };
    } else if (type && type !== 'ALL' && type !== 'Placement Support') {
      oppQuery.opportunityType = type;
    }
    if (workMode && workMode !== 'ALL') {
      oppQuery.workMode = workMode;
    }
    if (location && location.trim()) {
      const locRx = new RegExp(String(location).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      oppQuery.$and = [...(oppQuery.$and || []), { $or: [{ location: locRx }, { state: locRx }] }];
    }
    if (search && search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      oppQuery.$and = [
        ...(oppQuery.$and || []),
        { $or: [{ title: rx }, { companyName: rx }, { location: rx }, { requiredSkills: rx }, { shortDescription: rx }] },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(48, Math.max(6, parseInt(limit, 10) || 24));
    const skip = (pageNum - 1) * pageLimit;

    const [opportunities, totalMatching, typeCountsAgg, apps] = await Promise.all([
      Opportunity.find(oppQuery).sort({ createdAt: -1 }).skip(skip).limit(pageLimit).lean(),
      Opportunity.countDocuments(oppQuery),
      Opportunity.aggregate([
        { $match: { publicationStatus: 'Published' } },
        { $group: { _id: '$opportunityType', count: { $sum: 1 } } },
      ]),
      OpportunityApplication.find({ studentId: { $in: ids } }).sort({ updatedAt: -1 }).lean(),
    ]);

    const categoryCounts = {};
    for (const row of typeCountsAgg) categoryCounts[row._id] = row.count;

    const applications = apps.map((a) => ({
      ...a,
      displayStatus: mapJobStatusLabel(a.applicationStatus),
    }));

    return res.json({
      success: true,
      page: pageNum,
      limit: pageLimit,
      totalMatching,
      totalPages: Math.max(1, Math.ceil(totalMatching / pageLimit)),
      categoryCounts,
      opportunities,
      applications,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.trackJobApplication = async (req, res) => {
  try {
    const { opportunityId, status = 'Saved', studentNotes = '', confirmSubmitted = false } = req.body;
    const learnerId = getPrimaryLearnerId(req.user);
    const ids = getLearnerIds(req.user);

    const opp = await Opportunity.findOne({ $or: [{ opportunityId }, { id: opportunityId }] }).lean();
    if (!opp) {
      return res.status(404).json({ success: false, error: 'Opportunity not found.' });
    }

    let app = await OpportunityApplication.findOne({ studentId: { $in: ids }, opportunityId: opp.opportunityId });
    if (status === 'Applied' && !confirmSubmitted && app?.applicationStatus !== 'Applied') {
      return res.status(400).json({
        success: false,
        error: 'Explicit learner confirmation is required before marking an application as Applied.',
      });
    }

    const dbStatus = mapUiStatusToDb(status);
    if (app) {
      app.applicationStatus = dbStatus;
      if (status === 'Applied' && confirmSubmitted) {
        app.appliedExternally = true;
        app.appliedAt = new Date();
      }
      if (studentNotes !== undefined) app.studentNotes = String(studentNotes);
      app.timeline.push({ status, note: studentNotes || `Updated status to ${status}` });
      await app.save();
    } else {
      app = await OpportunityApplication.create({
        applicationId: `APP-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        studentId: learnerId,
        opportunityId: opp.opportunityId,
        opportunityTitle: opp.title,
        companyName: opp.companyName,
        opportunityType: opp.opportunityType,
        location: opp.location,
        stipendOrSalary: opp.stipendOrSalary || '',
        workMode: opp.workMode || 'On-Site',
        applicationStatus: dbStatus,
        appliedExternally: Boolean(status === 'Applied' && confirmSubmitted),
        appliedAt: status === 'Applied' && confirmSubmitted ? new Date() : null,
        applicationDeadline: opp.applicationDeadline || '',
        studentNotes: String(studentNotes || ''),
        timeline: [{ status, note: 'Added to learner application tracker' }],
      });
    }

    if (['Applied', 'Interview Scheduled', 'Selected'].includes(status)) {
      await createNotificationSafe({
        recipientId: learnerId,
        title: `Application Status: ${status}`,
        message: `"${opp.title}" at ${opp.companyName} is marked as "${status}".`,
        type: 'system',
        link: `/skill-development/jobs?q=${encodeURIComponent(opp.title)}`,
      });
    }

    return res.json({
      success: true,
      application: { ...app.toObject(), displayStatus: mapJobStatusLabel(app.applicationStatus) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getCareerGuidanceData = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const ids = getLearnerIds(req.user);
    const [profile, enrollments, submissions, pathways, mentors] = await Promise.all([
      getOrCreateLearnerProfile(req.user),
      SkillEnrollment.find({ learnerId: { $in: ids } }).lean(),
      AssessmentSubmission.find({ studentId: { $in: ids } }).lean(),
      CareerPathway.find({ publicationStatus: 'Published' }).limit(12).lean(),
      User.find({ role: 'mentor', status: 'active' }).select('userId name department institution qualifications teachingExperience').lean(),
    ]);

    const acquiredSkills = Array.from(
      new Set([
        ...(profile?.interestedSkillAreas || []),
        ...enrollments.map((e) => e.subCategory || e.category),
      ])
    );

    return res.json({
      success: true,
      profile,
      acquiredSkills,
      enrolledCount: enrollments.length,
      assessmentsCount: submissions.length,
      careerPathways: pathways,
      mentors,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.saveCareerAssessmentPrefs = async (req, res) => {
  try {
    const { targetRole = '', preferredSector = '', workExperienceYears = '', careerGoals = '', interestedSkillAreas } = req.body;
    const profile = await getOrCreateLearnerProfile(req.user);
    profile.careerPreferences = { targetRole, preferredSector, workExperienceYears, careerGoals };
    if (Array.isArray(interestedSkillAreas)) {
      profile.interestedSkillAreas = interestedSkillAreas;
    }
    await profile.save();
    return res.json({ success: true, profile });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getELibraryBooks = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    const {
      category = 'ALL',
      language = 'ALL',
      search = '',
      view = 'all',
      page = '1',
      limit = '24',
    } = req.query;

    const [bookmarks, recentProgress] = await Promise.all([
      Bookmark.find({ studentId: { $in: ids } }).select('bookId').lean(),
      EbookProgress.find({ studentId: { $in: ids } }).sort({ lastReadAt: -1 }).limit(12).lean(),
    ]);
    const savedIds = Array.from(new Set(bookmarks.map((b) => b.bookId).filter(Boolean)));
    const recentIds = Array.from(new Set(recentProgress.map((r) => r.bookId).filter(Boolean)));

    const filter = { status: 'published' };
    if (view === 'saved') {
      filter.bookId = { $in: savedIds.length ? savedIds : ['__NONE__'] };
    } else if (view === 'recent') {
      filter.bookId = { $in: recentIds.length ? recentIds : ['__NONE__'] };
    }
    if (language && language !== 'ALL') {
      filter.language = language;
    }
    if (category && category !== 'ALL') {
      const catRx = new RegExp(String(category).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ skillCategory: category }, { subjects: catRx }, { category: catRx }] },
      ];
    }
    if (search && search.trim()) {
      const qRx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ title: qRx }, { author: qRx }, { description: qRx }, { publisher: qRx }, { subjects: qRx }] },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(48, Math.max(6, parseInt(limit, 10) || 24));
    const skip = (pageNum - 1) * pageLimit;

    const [rawBooks, totalMatching, totalCatalogBooks, catAgg, langs, recentBooks] = await Promise.all([
      Book.find(filter).sort({ skillCategory: -1, createdAt: -1 }).skip(skip).limit(pageLimit).lean(),
      Book.countDocuments(filter),
      Book.countDocuments({ status: 'published' }),
      Book.aggregate([
        { $match: { status: 'published', skillCategory: { $ne: '' } } },
        { $group: { _id: '$skillCategory', count: { $sum: 1 } } },
      ]),
      Book.distinct('language', { status: 'published' }),
      recentIds.length > 0
        ? Book.find({ bookId: { $in: recentIds.slice(0, 6) } }).lean()
        : Promise.resolve([]),
    ]);

    const catCountMap = {};
    for (const c of catAgg) catCountMap[c._id] = c.count;
    const categoryStats = SKILL_BOOK_CATEGORIES.map((c) => ({
      name: c.name,
      count: catCountMap[c.name] || 0,
    }));

    const books = rawBooks.map((b) => ({
      ...b,
      skillCategory: deriveSkillCategory(b),
      readingFormat: b.availabilityType === 'HOSTED_PDF' ? 'Hosted PDF' : 'Open Web / Repository Reader',
      isSaved: savedIds.includes(b.bookId),
    }));

    return res.json({
      success: true,
      page: pageNum,
      limit: pageLimit,
      totalMatching,
      totalPages: Math.max(1, Math.ceil(totalMatching / pageLimit)),
      totalCatalogBooks,
      targetBooksCount: 1000,
      categories: categoryStats,
      languages: (langs || []).filter(Boolean).sort(),
      savedBookIds: savedIds,
      recentlyRead: recentBooks,
      books,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.toggleELibraryBookmark = async (req, res) => {
  try {
    const { bookId } = req.params;
    const learnerId = getPrimaryLearnerId(req.user);
    const ids = getLearnerIds(req.user);
    const book = await Book.findOne({ bookId }).lean();
    if (!book) return res.status(404).json({ success: false, error: 'Book not found.' });

    const existing = await Bookmark.findOne({ studentId: { $in: ids }, bookId, pageNumber: 0 });
    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return res.json({ success: true, saved: false });
    }
    await Bookmark.create({
      studentId: learnerId,
      bookId,
      pageNumber: 0,
      label: book.title,
    });
    return res.json({ success: true, saved: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.recordELibraryRead = async (req, res) => {
  try {
    const { bookId } = req.params;
    const learnerId = getPrimaryLearnerId(req.user);
    const ids = getLearnerIds(req.user);
    const book = await Book.findOne({ bookId }).lean();
    if (!book) return res.status(404).json({ success: false, error: 'Book not found.' });

    await EbookProgress.findOneAndUpdate(
      { studentId: { $in: ids }, bookId },
      {
        $set: {
          studentId: learnerId,
          bookId,
          totalPages: book.totalPages || 100,
          lastReadAt: new Date(),
        },
      },
      { upsert: true }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.syncELibraryCatalog = async (req, res) => {
  try {
    const result = await syncOpenAccessSkillLibrary({ perSubjectLimit: 65 });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getResourcesAndTools = async (req, res) => {
  try {
    const [totalBooksCount, materials] = await Promise.all([
      Book.countDocuments({ status: 'published' }),
      StudyMaterial.find({}).sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    const officialSkillGuides = [
      {
        id: 'guide-mdn',
        category: 'Web Development',
        title: 'MDN Web Docs: HTML, CSS, JavaScript & Accessibility Guides',
        resourceType: 'Technical Reference Guide',
        description: 'Canonical open reference documentation and practical tutorials maintained by Mozilla & web standards contributors.',
        url: 'https://developer.mozilla.org/en-US/docs/Learn',
      },
      {
        id: 'guide-python',
        category: 'Programming',
        title: 'Official Python 3 Documentation & Standard Library Tutorial',
        resourceType: 'Technical Documentation',
        description: 'Official Python language tutorial covering data structures, modules, file I/O, and virtual environments.',
        url: 'https://docs.python.org/3/tutorial/',
      },
      {
        id: 'guide-git',
        category: 'Programming',
        title: 'Pro Git Open Book & Version Control Workflow Reference',
        resourceType: 'Study Guide',
        description: 'Complete guide to Git branching, rebasing, pull requests, and distributed team workflows.',
        url: 'https://git-scm.com/book/en/v2',
      },
      {
        id: 'guide-scikit',
        category: 'Artificial Intelligence & Machine Learning',
        title: 'Scikit-Learn Supervised & Evaluation User Guide',
        resourceType: 'Practical Reference',
        description: 'Official documentation covering cross-validation, preprocessing pipelines, classification, and regression metrics.',
        url: 'https://scikit-learn.org/stable/user_guide.html',
      },
      {
        id: 'guide-sql',
        category: 'Database Management',
        title: 'PostgreSQL & MongoDB Official Developer Documentation',
        resourceType: 'Database Reference',
        description: 'Query syntax, indexing strategies, aggregation stages, and relational normalization guides.',
        url: 'https://www.postgresql.org/docs/current/tutorial.html',
      },
      {
        id: 'guide-owasp',
        category: 'Cybersecurity',
        title: 'OWASP Top 10 Web Application Security Risks',
        resourceType: 'Security Standards Document',
        description: 'Industry-standard vulnerability reference covering broken access control, injection, and authentication safety.',
        url: 'https://owasp.org/www-project-top-ten/',
      },
    ];

    return res.json({
      success: true,
      totalBooksCount,
      materials,
      officialSkillGuides,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

// 8. PROFILE, SETTINGS, NOTIFICATIONS & GLOBAL SEARCH
exports.getProfileAndSettings = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    const [userDoc, profile, enrollments] = await Promise.all([
      User.findOne({ userId: { $in: ids } }).select('-password -refreshToken -resetPasswordToken').lean(),
      getOrCreateLearnerProfile(req.user),
      SkillEnrollment.find({ learnerId: { $in: ids } }).lean(),
    ]);
    return res.json({ success: true, user: userDoc, profile, enrollments });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateProfileAndSettings = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    const profile = await getOrCreateLearnerProfile(req.user);
    const {
      fullName,
      phone,
      educationalQualification,
      currentSkillLevel,
      interestedSkillAreas,
      preferredTrainingMode,
      preferredLearningLanguage,
      state,
      district,
      bio,
      notificationPreferences,
      privacyPreferences,
    } = req.body;

    if (fullName !== undefined) {
      if (!String(fullName).trim()) {
        return res.status(400).json({ success: false, error: 'Full name cannot be empty.' });
      }
      profile.fullName = String(fullName).trim();
    }
    if (phone !== undefined) profile.phone = String(phone);
    if (educationalQualification !== undefined) profile.educationalQualification = String(educationalQualification);
    if (currentSkillLevel) profile.currentSkillLevel = currentSkillLevel;
    if (Array.isArray(interestedSkillAreas)) profile.interestedSkillAreas = interestedSkillAreas;
    if (preferredTrainingMode) profile.preferredTrainingMode = preferredTrainingMode;
    if (preferredLearningLanguage) profile.preferredLearningLanguage = preferredLearningLanguage;
    if (state !== undefined) profile.state = String(state);
    if (district !== undefined) profile.district = String(district);
    if (bio !== undefined) profile.bio = String(bio);
    if (notificationPreferences) profile.notificationPreferences = { ...profile.notificationPreferences, ...notificationPreferences };
    if (privacyPreferences) profile.privacyPreferences = { ...profile.privacyPreferences, ...privacyPreferences };
    await profile.save();

    const userUpdate = {};
    if (fullName) userUpdate.name = profile.fullName;
    if (phone !== undefined) userUpdate.phone = profile.phone;
    if (preferredLearningLanguage) userUpdate.preferredLanguage = preferredLearningLanguage;
    if (state !== undefined) userUpdate.state = profile.state;
    if (district !== undefined) userUpdate.district = profile.district;

    const updatedUser = await User.findOneAndUpdate(
      { userId: { $in: ids } },
      { $set: userUpdate },
      { new: true }
    ).select('-password -refreshToken -resetPasswordToken');

    return res.json({ success: true, profile, user: updatedUser });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    const notifications = await Notification.find({ studentId: { $in: ids } }).sort({ createdAt: -1 }).limit(30).lean();
    return res.json({ success: true, notifications });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const ids = getLearnerIds(req.user);
    await Notification.updateOne({ id: req.params.id, studentId: { $in: ids } }, { $set: { read: true } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

exports.globalSearch = async (req, res) => {
  try {
    await ensureSkillDataSeeded();
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, courses: [], opportunities: [], schemes: [], classrooms: [] });
    }
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [courses, opportunities, classes] = await Promise.all([
      SkillCourse.find({ isActive: true, $or: [{ title: rx }, { subCategory: rx }, { skillsGained: rx }] }).limit(6).lean(),
      Opportunity.find({ publicationStatus: 'Published', $or: [{ title: rx }, { companyName: rx }, { requiredSkills: rx }] }).limit(5).lean(),
      Class.find({ isPublic: true, status: 'published', isDeleted: { $ne: true }, $or: [{ className: rx }, { subject: rx }, { teacher: rx }] }).limit(5).lean(),
    ]);

    const lower = q.toLowerCase();
    const schemes = OFFICIAL_NSDC_SCHEMES.filter(
      (s) => s.schemeName.toLowerCase().includes(lower) || s.schemeCategory.toLowerCase().includes(lower) || s.description.toLowerCase().includes(lower)
    );

    return res.json({ success: true, courses, opportunities, schemes, classrooms: classes });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};
