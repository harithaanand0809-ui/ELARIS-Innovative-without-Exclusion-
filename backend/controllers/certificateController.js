const crypto = require('crypto');
const Certificate = require('../models/Certificate');
const CertificateEligibility = require('../models/CertificateEligibility');
const CertificateRequest = require('../models/CertificateRequest');
const User = require('../models/User');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Assessment = require('../models/Assessment');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const { generateCertificatePdf } = require('../services/certificatePdfGenerator');

// Safe notification helper
async function sendNotification(studentId, title, message, link) {
  try {
    await Notification.create({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId,
      title,
      message,
      type: 'certificate',
      link: link || '/student/certificates',
      read: false,
    });
  } catch (err) {
    console.error('Safe notification error:', err.message);
  }
}

// Safe audit log helper
async function recordAudit(actor, action, resourceId, details) {
  try {
    await AuditLog.create({
      logId: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: actor?.userId || 'usr-system',
      actorName: actor?.name || 'Academic Authority',
      actorRole: actor?.role || 'teacher',
      action: action || 'CERTIFICATE_ISSUED',
      resourceType: 'Certificate',
      resourceId: resourceId || 'CERT',
      reason: details || 'Certificate lifecycle operation',
      timestamp: new Date()
    });
  } catch (err) {
    console.error('Safe AuditLog notice:', err.message);
  }
}

// Helper to get active student ID
const getStudentId = (req) => {
  if (req.studentUser?.userId) return req.studentUser.userId;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) return decoded.userId;
    } catch (e) {}
  }
  return req.headers['x-student-id'] || req.headers['x-user-id'] || req.query.studentId || 'usr-student-001';
};

// Helper to get active teacher user
const resolveTeacher = async (req) => {
  let userId = null;
  if (req.user?.userId) userId = req.user.userId;
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) userId = decoded.userId;
    } catch (e) {}
  }
  if (!userId) {
    userId = req.headers['x-teacher-id'] || req.headers['x-user-id'] || 'usr-teacher-001';
  }

  const teacher = await User.findOne({ userId });
  if (teacher) return teacher;

  return {
    userId: 'usr-teacher-001',
    name: 'Ms. Anitha R',
    email: 'anitha.cse@elaris.edu',
    department: 'B.E. Computer Science and Engineering'
  };
};

// Generate unique certificate ID
function generateCertificateNumber(category) {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const prefixMap = {
    PUBLIC_CLASSROOM: 'PUB',
    PRIVATE_CLASSROOM: 'PVT',
    COURSE_COMPLETION: 'CRS',
    ASSESSMENT_ACHIEVEMENT: 'ASM',
    WORKSHOP_TRAINING: 'WKS',
    SPECIAL_ACHIEVEMENT: 'EXC',
    MERIT: 'MRT'
  };
  const prefix = prefixMap[category] || 'ELR';
  return `ELARIS-${prefix}-${year}-${rand}`;
}

// -------------------------------------------------------------
// 1. STUDENT APIS
// -------------------------------------------------------------

// GET /api/student/certificates
exports.getStudentCertificates = async (req, res) => {
  try {
    const rawId = getStudentId(req);
    if (!rawId) {
      return res.status(400).json({ error: 'Student ID not resolved.' });
    }

    const User = require('../models/User');
    const user = await User.findOne({
      $or: [{ userId: rawId }, { studentId: rawId }, { portalLearnerId: rawId }, { email: rawId }]
    });

    const ids = new Set([rawId]);
    if (user) {
      if (user.userId) ids.add(user.userId);
      if (user.studentId) ids.add(user.studentId);
      if (user.portalLearnerId) ids.add(user.portalLearnerId);
    }
    if (req.headers['x-student-id']) ids.add(req.headers['x-student-id']);
    if (req.query.studentId) ids.add(req.query.studentId);

    const { category, search, sort } = req.query;
    const filter = { studentId: { $in: Array.from(ids) } };

    if (category && category !== 'ALL') {
      if (category === 'MERIT') {
        filter.$or = [
          { rank: { $in: [1, 2, 3, 4, 5] } },
          { templateId: { $in: ['gold_honors', 'silver_honors', 'bronze_honors', 'merit_distinction'] } },
          { certificateType: { $regex: 'Merit|Top|Honors', $options: 'i' } }
        ];
      } else if (category === 'ACADEMIC_EXCELLENCE') {
        filter.$or = [
          { certificateCategory: { $in: ['ASSESSMENT_ACHIEVEMENT', 'SPECIAL_ACHIEVEMENT'] } },
          { category: { $in: ['ASSESSMENT_ACHIEVEMENT', 'SPECIAL_ACHIEVEMENT'] } },
          { certificateType: { $regex: 'Excellence|Distinction', $options: 'i' } }
        ];
      } else if (category === 'PARTICIPATION') {
        filter.$or = [
          { certificateType: { $regex: 'Participation', $options: 'i' } },
          { templateId: 'inclusive_pathway' }
        ];
      } else {
        filter.$or = [
          { certificateCategory: category },
          { category: category }
        ];
      }
    }

    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      const searchCond = [
        { title: searchRegex },
        { certificateNumber: searchRegex },
        { certificateId: searchRegex },
        { certificateType: searchRegex },
        { skillsAcquired: searchRegex },
        { skillsVerified: searchRegex },
        { achievementTitle: searchRegex }
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    let query = Certificate.find(filter);

    if (sort === 'oldest') {
      query = query.sort({ issuedAt: 1 });
    } else if (sort === 'rank') {
      query = query.sort({ rank: 1, issuedAt: -1 });
    } else {
      query = query.sort({ issuedAt: -1 });
    }

    const certificates = await query.exec();

    // Calculate dynamic stats for authenticated student
    const allStudentCerts = await Certificate.find({ studentId: { $in: Array.from(ids) } });
    const allSkills = new Set();
    let totalScore = 0;
    let scoredCount = 0;
    let goldCount = 0;
    let silverCount = 0;
    let bronzeCount = 0;
    let meritCount = 0;

    allStudentCerts.forEach(c => {
      (c.skillsAcquired || c.skillsVerified || []).forEach(s => allSkills.add(s));
      if (c.percentage !== null && c.percentage !== undefined) {
        totalScore += c.percentage;
        scoredCount++;
      } else if (c.score !== null && c.totalMarks) {
        totalScore += (c.score / c.totalMarks) * 100;
        scoredCount++;
      }
      if (c.rank === 1 || c.templateId === 'gold_honors') goldCount++;
      else if (c.rank === 2 || c.templateId === 'silver_honors') silverCount++;
      else if (c.rank === 3 || c.templateId === 'bronze_honors') bronzeCount++;
      else if (c.rank === 4 || c.rank === 5 || c.templateId === 'merit_distinction') meritCount++;
    });

    const stats = {
      totalCertificates: allStudentCerts.length,
      validCertificates: allStudentCerts.filter(c => c.verificationStatus === 'Valid' && c.status !== 'REVOKED' && c.status !== 'Revoked').length,
      goldCount,
      silverCount,
      bronzeCount,
      meritCount,
      verifiedSkillsCount: allSkills.size,
      verifiedSkills: Array.from(allSkills),
      averageScore: scoredCount > 0 ? Math.round(totalScore / scoredCount) : 0,
    };

    res.json({
      success: true,
      certificates,
      stats,
      count: certificates.length,
    });
  } catch (err) {
    console.error('getStudentCertificates error:', err);
    res.status(500).json({ error: 'Failed to fetch certificates.' });
  }
};

// GET /api/student/certificates/:certificateId/download
exports.downloadCertificatePdf = async (req, res) => {
  try {
    const certId = req.params.certificateId || req.params.id;
    const cert = await Certificate.findOne({
      $or: [{ certificateId: certId }, { id: certId }, { certificateNumber: certId }]
    });

    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found in registry.' });
    }

    if (cert.verificationStatus === 'Revoked') {
      return res.status(403).json({ error: 'This certificate has been revoked and cannot be downloaded.' });
    }

    // Ownership check: learners can download only their own certificates
    let requestingUser = req.user;
    if (!requestingUser && req.headers.authorization) {
      try {
        const { verifyAccessToken } = require('../utils/auth');
        const token = req.headers.authorization.split(' ')[1];
        requestingUser = verifyAccessToken(token);
      } catch (e) {}
    }
    if (requestingUser && ['student', 'returning_learner', 'skill_learner', 'isl_student'].includes(requestingUser.role)) {
      const allowedIds = new Set([
        requestingUser.userId,
        requestingUser.studentId,
        requestingUser.portalLearnerId,
        req.headers['x-student-id']
      ].filter(Boolean));
      const emailMatches =
        requestingUser.email &&
        cert.studentEmail &&
        requestingUser.email.toLowerCase() === cert.studentEmail.toLowerCase();
      if (!allowedIds.has(cert.studentId) && !emailMatches) {
        return res.status(403).json({ error: 'Unauthorized: You may only download certificates issued directly to your account.' });
      }
    }

    const pdfRes = await generateCertificatePdf(cert);
    res.download(pdfRes.filePath, `${cert.certificateNumber || cert.certificateId || 'certificate'}.pdf`);
  } catch (err) {
    console.error('downloadCertificatePdf error:', err);
    res.status(500).json({ error: 'Failed to generate PDF download.' });
  }
};

// GET /api/certificates/:certificateId
exports.getCertificateDetails = async (req, res) => {
  try {
    const certId = req.params.certificateId || req.params.id;
    const cert = await Certificate.findOne({
      $or: [{ id: certId }, { certificateNumber: certId }, { certificateId: certId }]
    });

    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }

    res.json({ success: true, certificate: cert });
  } catch (err) {
    console.error('getCertificateDetails error:', err);
    res.status(500).json({ error: 'Failed to retrieve certificate details.' });
  }
};

// -------------------------------------------------------------
// 2. PUBLIC QR VERIFICATION APIS
// -------------------------------------------------------------

// GET /api/certificates/verify/:certificateId
exports.verifyCertificatePublic = async (req, res) => {
  try {
    const certId = req.params.certificateId || req.params.id;
    const cert = await Certificate.findOne({
      $or: [
        { id: certId },
        { certificateNumber: certId },
        { certificateId: certId },
        { verificationToken: certId }
      ]
    });

    if (!cert) {
      return res.status(404).json({
        success: false,
        status: 'NOT_FOUND',
        message: 'The specified credential could not be found in the ELARIS National Registry.'
      });
    }

    res.json({
      success: true,
      status: cert.status || 'VALID',
      isAuthentic: (cert.status === 'VALID' || cert.verificationStatus === 'Valid') && cert.verified,
      certificate: {
        certificateNumber: cert.certificateNumber || cert.certificateId,
        certificateId: cert.certificateId || cert.certificateNumber,
        title: cert.title || cert.achievementTitle,
        category: cert.category || cert.certificateCategory,
        certificateType: cert.certificateType,
        recipientName: cert.studentName || cert.studentNameSnapshot,
        recipientDepartment: cert.studentDepartment,
        issuingOrganization: cert.issuingOrganization,
        issuingAuthority: cert.issuingAuthority,
        issuerSignatureTitle: cert.issuerSignatureTitle,
        issueDate: cert.issueDate,
        issuedAt: cert.issuedAt,
        skillsAcquired: cert.skillsAcquired || cert.skillsVerified,
        rank: cert.rank || cert.achievedRank,
        grade: cert.grade,
        percentage: cert.percentage,
        verificationToken: cert.verificationToken,
        verificationUrl: cert.verificationUrl,
        templateId: cert.templateId,
        revokedAt: cert.revokedAt,
        revocationReason: cert.revocationReason,
      }
    });
  } catch (err) {
    console.error('verifyCertificatePublic error:', err);
    res.status(500).json({ error: 'Verification failed.' });
  }
};

// -------------------------------------------------------------
// 3. TEACHER APIS
// -------------------------------------------------------------

// GET /api/teacher/certificates/classrooms
exports.getTeacherClassrooms = async (req, res) => {
  try {
    const teacherUser = await resolveTeacher(req);

    // 1. Query Public Classrooms belonging to this teacher
    const publicClasses = await Class.find({
      $or: [
        { teacherId: teacherUser.userId },
        { teacher: teacherUser.name },
        { teacherEmail: teacherUser.email }
      ],
      isDeleted: { $ne: true }
    }).sort({ createdAt: -1 });

    // 2. Query Private Classrooms belonging to this teacher
    const privateClasses = await PrivateClassroom.find({
      $or: [
        { teacherId: teacherUser.userId },
        { teacherName: teacherUser.name }
      ],
      isDeleted: { $ne: true }
    }).sort({ createdAt: -1 });

    const combined = [];

    // Map Public Classes
    for (const cls of publicClasses) {
      let rule = await CertificateEligibility.findOne({ classroomId: cls.id });
      if (!rule) {
        rule = {
          classroomId: cls.id,
          classroomType: 'PUBLIC',
          className: cls.className || cls.subject,
          minimumAttendance: 75,
          minimumAssessmentScore: 60,
          minimumCompletionRate: 80,
          enableTop5Ranks: true,
          autoIssue: false,
        };
      }
      combined.push({
        classId: cls.id,
        className: cls.className || cls.subject,
        subject: cls.subject,
        department: cls.department || teacherUser.department || 'Computer Science and Engineering',
        isPublic: true,
        rule,
      });
    }

    // Map Private Classes
    for (const pvt of privateClasses) {
      const pvtId = pvt.classId || String(pvt._id);
      let rule = await CertificateEligibility.findOne({ classroomId: pvtId });
      if (!rule) {
        rule = {
          classroomId: pvtId,
          classroomType: 'PRIVATE',
          className: pvt.className || pvt.subject,
          minimumAttendance: 80,
          minimumAssessmentScore: 65,
          minimumCompletionRate: 85,
          enableTop5Ranks: false,
          autoIssue: false,
        };
      }
      combined.push({
        classId: pvtId,
        className: pvt.className || pvt.subject,
        subject: pvt.subject,
        department: pvt.department || teacherUser.department || 'Computer Science and Engineering',
        isPublic: false,
        rule,
      });
    }

    res.json({ success: true, classrooms: combined });
  } catch (err) {
    console.error('getTeacherClassrooms error:', err);
    res.status(500).json({ error: 'Failed to fetch classrooms for certificates.' });
  }
};

// POST /api/teacher/certificates/rules
exports.saveClassroomRules = async (req, res) => {
  try {
    const { classroomId, className, classroomType, minimumAttendance, minimumAssessmentScore, minimumCompletionRate, enableTop5Ranks, autoIssue } = req.body;

    if (!classroomId) {
      return res.status(400).json({ error: 'classroomId is required.' });
    }

    // Validate percentage values between 0 and 100
    const minAtt = Math.min(100, Math.max(0, Number(minimumAttendance) || 0));
    const minScore = Math.min(100, Math.max(0, Number(minimumAssessmentScore) || 0));
    const minComp = Math.min(100, Math.max(0, Number(minimumCompletionRate) || 0));

    const teacher = await resolveTeacher(req);

    const rule = await CertificateEligibility.findOneAndUpdate(
      { $or: [{ classroomId }, { activityId: classroomId }] },
      {
        classroomId,
        activityId: classroomId,
        className: className || 'Academic Classroom',
        classroomType: classroomType || 'PUBLIC',
        teacherId: teacher.userId,
        teacherName: teacher.name,
        minimumAttendance: minAtt,
        minimumAssessmentScore: minScore,
        minimumMarks: minScore,
        minimumCompletionRate: minComp,
        completionPercentage: minComp,
        enableTop5Ranks: Boolean(enableTop5Ranks),
        rankingEnabled: Boolean(enableTop5Ranks),
        autoIssue: Boolean(autoIssue),
        updatedAt: new Date()
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, message: 'Classroom certificate rules saved successfully.', rule });
  } catch (err) {
    console.error('saveClassroomRules error:', err);
    res.status(500).json({ error: 'Failed to update certificate rules.' });
  }
};

// GET /api/teacher/certificates/eligible-students
exports.getEligibleStudentsForClassroom = async (req, res) => {
  try {
    const { classroomId } = req.query;
    if (!classroomId) {
      return res.status(400).json({ error: 'classroomId query parameter is required.' });
    }

    // 1. Locate Classroom
    let classroom = await Class.findOne({ id: classroomId });
    let isPublic = true;
    if (!classroom) {
      classroom = await PrivateClassroom.findOne({ $or: [{ classId: classroomId }, { _id: classroomId.match(/^[0-9a-fA-F]{24}$/) ? classroomId : null }] });
      isPublic = false;
    }

    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found.' });
    }

    // 2. Load Saved Rules (or defaults)
    let rawRule = await CertificateEligibility.findOne({ $or: [{ classroomId }, { activityId: classroomId }] });
    const rule = {
      minimumAttendance: rawRule?.minimumAttendance ?? 75,
      minimumAssessmentScore: rawRule?.minimumAssessmentScore ?? rawRule?.minimumMarks ?? 60,
      minimumCompletionRate: rawRule?.minimumCompletionRate ?? rawRule?.completionPercentage ?? 80,
      enableTop5Ranks: rawRule?.enableTop5Ranks ?? rawRule?.rankingEnabled ?? isPublic,
      autoIssue: Boolean(rawRule?.autoIssue)
    };

    // 3. Find Enrolled Students
    let enrolledStudentIds = [];
    if (isPublic) {
      const enrolls = await Enrollment.find({
        $or: [{ classId: classroomId }, { classroomId: classroomId }]
      });
      enrolledStudentIds = enrolls.map(e => e.studentId);
      if (Array.isArray(classroom.enrolledStudents)) {
        classroom.enrolledStudents.forEach(sid => {
          if (!enrolledStudentIds.includes(sid)) enrolledStudentIds.push(sid);
        });
      }
    } else {
      if (Array.isArray(classroom.members)) {
        classroom.members.forEach(sid => enrolledStudentIds.push(sid));
      }
      if (Array.isArray(classroom.enrollments)) {
        classroom.enrollments.forEach(e => {
          if (!enrolledStudentIds.includes(e.studentId)) enrolledStudentIds.push(e.studentId);
        });
      }
    }

    // Deduplicate student IDs
    enrolledStudentIds = Array.from(new Set(enrolledStudentIds));

    // If still empty, find all student users enrolled in assessments or attendances of this classroom
    if (enrolledStudentIds.length === 0) {
      const attUsers = await Attendance.distinct('studentId', { $or: [{ classroomId }, { subject: classroom.subject }] });
      const testIds = await Assessment.find({ $or: [{ classroomId }, { subject: classroom.subject }] }).distinct('id');
      const subUsers = await AssessmentSubmission.distinct('studentId', { assessmentId: { $in: testIds } });
      enrolledStudentIds = Array.from(new Set([...attUsers, ...subUsers]));
    }

    // 4. Load Classroom Attendance Records
    const attendanceRecords = await Attendance.find({
      $or: [
        { classroomId },
        { classId: classroomId },
        { subject: classroom.subject }
      ]
    });
    const uniqueSessionDates = Array.from(new Set(attendanceRecords.map(a => a.date || a.sessionId || a.createdAt?.toISOString().split('T')[0]))).filter(Boolean);
    const totalSessions = Math.max(1, uniqueSessionDates.length);

    // 5. Load Classroom Assessments & Submissions
    const classroomTests = await Assessment.find({
      $or: [
        { classroomId },
        { subject: classroom.subject }
      ]
    });
    const classroomTestIds = classroomTests.map(t => t.id);
    const allSubmissions = await AssessmentSubmission.find({
      $or: [
        { assessmentId: { $in: classroomTestIds } },
        { classroomId }
      ]
    });

    // 6. Load Existing Certificates for this Classroom
    const existingCerts = await Certificate.find({
      $or: [{ classroomId }, { courseId: classroomId }]
    });

    // 7. Evaluate Each Enrolled Student
    const evaluatedStudents = [];

    for (const sid of enrolledStudentIds) {
      const user = await User.findOne({ $or: [{ userId: sid }, { _id: sid.match(/^[0-9a-fA-F]{24}$/) ? sid : null }] });
      const studentName = user?.name || `Student (${sid})`;
      const studentEmail = user?.email || '';
      const studentDept = user?.department || classroom.department || 'Computer Science and Engineering';

      // Attendance Calculation
      const studentAtts = attendanceRecords.filter(a => a.studentId === sid);
      const hasAttendanceData = studentAtts.length > 0;
      const presentCount = studentAtts.filter(a => a.status === 'PRESENT' || a.status === 'LATE').length;
      const attendancePercentage = hasAttendanceData ? Math.round((presentCount / totalSessions) * 100) : 0;

      // Assessment Score Calculation
      const studentSubs = allSubmissions.filter(s => s.studentId === sid);
      const hasAssessmentData = studentSubs.length > 0;
      let averageScore = 0;
      if (hasAssessmentData) {
        const totalPct = studentSubs.reduce((acc, curr) => {
          const pct = curr.percentage !== null && curr.percentage !== undefined
            ? curr.percentage
            : (curr.score && curr.totalMarks ? (curr.score / curr.totalMarks) * 100 : 0);
          return acc + pct;
        }, 0);
        averageScore = Math.round(totalPct / studentSubs.length);
      }

      // Course / Learning Completion Calculation
      let completionPercentage = 0;
      if (classroomTests.length > 0) {
        completionPercentage = Math.min(100, Math.round((studentSubs.length / classroomTests.length) * 100));
      } else if (hasAttendanceData) {
        completionPercentage = attendancePercentage;
      }

      // Evaluate Eligibility with concrete reasons
      const reasons = [];
      let status = 'Eligible';

      if (!hasAttendanceData) {
        reasons.push('Attendance records not recorded');
        status = 'Pending';
      } else if (attendancePercentage < rule.minimumAttendance) {
        reasons.push(`Attendance ${attendancePercentage}% is below required ${rule.minimumAttendance}%`);
        status = 'Ineligible';
      }

      if (!hasAssessmentData) {
        reasons.push('Assessment submissions not available');
        status = 'Pending';
      } else if (averageScore < rule.minimumAssessmentScore) {
        reasons.push(`Assessment score ${averageScore}% is below required ${rule.minimumAssessmentScore}%`);
        status = 'Ineligible';
      }

      if (completionPercentage < rule.minimumCompletionRate) {
        reasons.push(`Completion rate ${completionPercentage}% is below required ${rule.minimumCompletionRate}%`);
        status = 'Ineligible';
      }

      const isEligible = reasons.length === 0;
      if (isEligible) {
        reasons.push('All configured requirements satisfied');
        status = 'Eligible';
      }

      // Check existing certificate
      const issuedCert = existingCerts.find(c => c.studentId === sid);

      evaluatedStudents.push({
        studentId: sid,
        studentName,
        email: studentEmail,
        department: studentDept,
        attendancePercentage,
        averageScore,
        completionPercentage,
        hasAttendanceData,
        hasAssessmentData,
        isEligible,
        status,
        reasons,
        alreadyIssued: Boolean(issuedCert),
        issuedCertificateId: issuedCert ? (issuedCert.certificateNumber || issuedCert.certificateId) : null,
        rank: null,
        proposedAward: isEligible ? 'Course Completion Certificate' : 'Ineligible',
      });
    }

    // 8. Rank Top 1–5 Merits if Enabled
    const topRankedStudents = [];
    if (rule.enableTop5Ranks) {
      // Eligible candidates with verified score records sorted by:
      // 1) averageScore desc, 2) attendancePercentage desc, 3) completionPercentage desc
      const eligibleForRanking = evaluatedStudents
        .filter(s => s.hasAssessmentData && s.averageScore >= rule.minimumAssessmentScore)
        .sort((a, b) => {
          if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
          if (b.attendancePercentage !== a.attendancePercentage) return b.attendancePercentage - a.attendancePercentage;
          return b.completionPercentage - a.completionPercentage;
        });

      eligibleForRanking.slice(0, 5).forEach((cand, idx) => {
        const rank = idx + 1;
        cand.rank = rank;
        if (rank === 1) cand.proposedAward = 'Top 1 (Gold Medal Honors)';
        else if (rank === 2) cand.proposedAward = 'Top 2 (Silver Medal Honors)';
        else if (rank === 3) cand.proposedAward = 'Top 3 (Bronze Medal Honors)';
        else if (rank === 4) cand.proposedAward = 'Top 4 (Merit Distinction)';
        else if (rank === 5) cand.proposedAward = 'Top 5 (Merit Distinction)';

        topRankedStudents.push({ ...cand });
      });
    }

    // 9. Automatic Issuance if Auto-Issue is enabled
    if (rule.autoIssue) {
      for (const student of evaluatedStudents.filter(s => s.isEligible && !s.alreadyIssued)) {
        try {
          const certNum = generateCertificateNumber(isPublic ? 'PUBLIC_CLASSROOM' : 'PRIVATE_CLASSROOM');
          const token = crypto.randomBytes(16).toString('hex');
          const verificationUrl = `/verify-certificate/${certNum}`;
          const templateId = student.rank === 1 ? 'gold_honors'
            : student.rank === 2 ? 'silver_honors'
            : student.rank === 3 ? 'bronze_honors'
            : (student.rank === 4 || student.rank === 5) ? 'merit_distinction'
            : 'standard_completion';

          const newCert = await Certificate.create({
            id: `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            certificateId: certNum,
            certificateNumber: certNum,
            studentId: student.studentId,
            classroomId,
            courseId: classroomId,
            certificateType: student.proposedAward || 'Course Completion Certificate',
            certificateCategory: isPublic ? 'PUBLIC_CLASSROOM' : 'PRIVATE_CLASSROOM',
            category: isPublic ? 'PUBLIC_CLASSROOM' : 'PRIVATE_CLASSROOM',
            studentNameSnapshot: student.studentName,
            studentName: student.studentName,
            studentDepartment: student.department,
            achievementTitle: `${classroom.className || classroom.subject} - ${student.proposedAward}`,
            title: `${classroom.className || classroom.subject} - ${student.proposedAward}`,
            courseTitle: classroom.className || classroom.subject,
            percentage: student.averageScore,
            score: student.averageScore,
            totalMarks: 100,
            rank: student.rank,
            grade: student.averageScore >= 90 ? 'O' : student.averageScore >= 80 ? 'A+' : student.averageScore >= 70 ? 'A' : 'B+',
            skillsAcquired: [classroom.subject, 'Algorithmic Problem Solving', 'Theoretical Computer Science'],
            skillsVerified: [classroom.subject, 'Algorithmic Problem Solving', 'Theoretical Computer Science'],
            issuingOrganization: 'ELARIS National Academic & Inclusive Education Council',
            issuingAuthority: 'Ms. Anitha R, Faculty Course Lead',
            issuerSignatureTitle: 'Head of Department',
            templateId,
            verificationToken: token,
            qrCodeData: `${verificationUrl}?token=${token}`,
            verificationUrl,
            status: 'VALID',
            verificationStatus: 'Valid',
            verified: true,
            issueDate: new Date().toISOString().split('T')[0],
            issuedAt: new Date(),
          });

          // Generate PDF
          try {
            const pdfRes = await generateCertificatePdf(newCert);
            newCert.pdfStorageUrl = pdfRes.storageUrl;
            await newCert.save();
          } catch (e) {}

          // Notify student
          await sendNotification(
            student.studentId,
            '🎓 Official Digital Certificate Awarded!',
            `Congratulations! You have earned "${newCert.achievementTitle}" (${certNum}). View and download it in your E-Certificates Wallet.`,
            `/verify-certificate/${certNum}`
          );

          student.alreadyIssued = true;
          student.issuedCertificateId = certNum;
        } catch (autoErr) {
          console.error('Auto-issue error for student:', student.studentId, autoErr.message);
        }
      }
    }

    res.json({
      success: true,
      classroom: {
        classId: classroomId,
        className: classroom.className || classroom.subject,
        subject: classroom.subject,
        isPublic,
      },
      rule,
      students: evaluatedStudents,
      topMerits: topRankedStudents,
    });
  } catch (err) {
    console.error('getEligibleStudentsForClassroom error:', err);
    res.status(500).json({ error: 'Failed to calculate candidate eligibility.' });
  }
};

// GET /api/teacher/certificates/students
exports.getClassroomStudents = async (req, res) => {
  try {
    const { classroomId } = req.query;
    if (!classroomId) {
      return res.status(400).json({ error: 'classroomId query parameter is required.' });
    }

    let classroom = await Class.findOne({ id: classroomId });
    let isPublic = true;
    if (!classroom) {
      classroom = await PrivateClassroom.findOne({
        $or: [
          { classId: classroomId },
          { _id: classroomId.match(/^[0-9a-fA-F]{24}$/) ? classroomId : null }
        ]
      });
      isPublic = false;
    }

    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found.' });
    }

    let enrolledStudentIds = [];
    if (isPublic) {
      const enrolls = await Enrollment.find({
        $or: [{ classId: classroomId }, { classroomId: classroomId }]
      });
      enrolledStudentIds = enrolls.map(e => e.studentId);
      if (Array.isArray(classroom.enrolledStudents)) {
        classroom.enrolledStudents.forEach(sid => {
          if (!enrolledStudentIds.includes(sid)) enrolledStudentIds.push(sid);
        });
      }
    } else {
      if (Array.isArray(classroom.members)) {
        classroom.members.forEach(sid => enrolledStudentIds.push(sid));
      }
      if (Array.isArray(classroom.enrollments)) {
        classroom.enrollments.forEach(e => {
          if (!enrolledStudentIds.includes(e.studentId)) enrolledStudentIds.push(e.studentId);
        });
      }
    }

    enrolledStudentIds = Array.from(new Set(enrolledStudentIds.filter(Boolean)));

    if (enrolledStudentIds.length === 0) {
      const attUsers = await Attendance.distinct('studentId', { $or: [{ classroomId }, { subject: classroom.subject }] });
      const testIds = await Assessment.find({ $or: [{ classroomId }, { subject: classroom.subject }] }).distinct('id');
      const subUsers = await AssessmentSubmission.distinct('studentId', { assessmentId: { $in: testIds } });
      enrolledStudentIds = Array.from(new Set([...attUsers, ...subUsers].filter(Boolean)));
    }

    // Load actual student User documents
    const students = await User.find({
      $or: [
        { userId: { $in: enrolledStudentIds } },
        { id: { $in: enrolledStudentIds } },
        { studentId: { $in: enrolledStudentIds } }
      ]
    }).select('userId id name email studentId department avatar');

    const mapped = students.map(s => ({
      studentId: s.userId || s.id || s.studentId,
      name: s.name,
      email: s.email,
      department: s.department,
      avatar: s.avatar || '/assets/student -icons.png.jpeg',
      displayId: s.studentId || s.userId || s.id,
    }));

    res.json({
      success: true,
      classroom: {
        id: classroom.id || classroom.classId || classroomId,
        className: classroom.className || classroom.subject,
        subject: classroom.subject,
        isPublic
      },
      students: mapped
    });
  } catch (err) {
    console.error('getClassroomStudents error:', err);
    res.status(500).json({ error: 'Failed to fetch enrolled students: ' + err.message });
  }
};

// GET /api/teacher/certificates/issued
exports.getTeacherIssuedCertificates = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const { search, classroomId, certificateType, status, issueDate } = req.query;

    const publicClasses = await Class.find({
      $or: [
        { teacherId: teacher.userId },
        { teacher: teacher.name },
        { teacherEmail: teacher.email }
      ]
    }).distinct('id');

    const privateClasses = await PrivateClassroom.find({
      $or: [
        { teacherId: teacher.userId },
        { teacherName: teacher.name }
      ]
    }).distinct('classId');

    const teacherClassIds = [...publicClasses, ...privateClasses];

    const filter = {
      $or: [
        { teacherId: teacher.userId },
        { 'metadata.teacherId': teacher.userId },
        { classroomId: { $in: teacherClassIds } },
        { courseId: { $in: teacherClassIds } },
        { issuingAuthority: { $regex: teacher.name, $options: 'i' } }
      ]
    };

    if (classroomId && classroomId !== 'ALL') {
      filter.classroomId = classroomId;
    }

    if (certificateType && certificateType !== 'ALL') {
      filter.certificateType = certificateType;
    }

    if (status && status !== 'ALL') {
      filter.verificationStatus = status === 'Revoked' ? 'Revoked' : 'Valid';
    }

    if (issueDate) {
      filter.issueDate = issueDate;
    }

    let certs = await Certificate.find(filter).sort({ issuedAt: -1, createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      certs = certs.filter(c =>
        (c.studentNameSnapshot || c.studentName || '').toLowerCase().includes(q) ||
        (c.studentId || '').toLowerCase().includes(q) ||
        (c.certificateId || c.certificateNumber || '').toLowerCase().includes(q) ||
        (c.achievementTitle || c.title || '').toLowerCase().includes(q)
      );
    }

    res.json({
      success: true,
      count: certs.length,
      certificates: certs
    });
  } catch (err) {
    console.error('getTeacherIssuedCertificates error:', err);
    res.status(500).json({ error: 'Failed to retrieve issued certificates: ' + err.message });
  }
};

// POST /api/teacher/certificates/:id/revoke
exports.teacherRevokeCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'Revocation reason is required.' });
    }

    const teacher = await resolveTeacher(req);

    const cert = await Certificate.findOne({
      $or: [
        { certificateId: id },
        { certificateNumber: id },
        { id: id },
        { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }
      ]
    });

    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }

    if (cert.verificationStatus === 'Revoked') {
      return res.status(400).json({ error: 'Certificate is already marked as Revoked.' });
    }

    cert.verificationStatus = 'Revoked';
    cert.status = 'REVOKED';
    cert.verified = false;
    cert.revokedAt = new Date();
    cert.revocationReason = reason.trim();
    await cert.save();

    await sendNotification(
      cert.studentId,
      '⚠️ Certificate Revoked Notice',
      `Certificate ${cert.certificateId || cert.certificateNumber} ("${cert.achievementTitle || cert.title}") has been marked as revoked by ${teacher.name}. Reason: ${reason.trim()}`,
      '/student/certificates'
    );

    await recordAudit(
      teacher,
      'CERTIFICATE_REVOKED',
      cert.certificateId || cert.certificateNumber,
      `Revocation reason: ${reason.trim()}`
    );

    res.json({
      success: true,
      message: 'Certificate successfully revoked.',
      certificate: cert
    });
  } catch (err) {
    console.error('teacherRevokeCertificate error:', err);
    res.status(500).json({ error: 'Failed to revoke certificate: ' + err.message });
  }
};

// POST /api/teacher/certificates/issue (Direct Teacher Issuance)
exports.teacherIssueCertificate = async (req, res) => {
  try {
    const {
      studentId,
      classroomId,
      certificateType,
      certificateTitle,
      achievementTitle,
      achievementDescription,
      issueDate,
      issuingTeacher,
      issuingAuthority,
      remarks,
    } = req.body;

    const certTitle = certificateTitle || achievementTitle;
    const certDesc = achievementDescription || remarks || 'For commendable academic performance, commitment to studies, and successful course participation.';

    // 1. Validate required form fields
    if (!classroomId || !studentId || !certificateType || !certTitle) {
      return res.status(400).json({
        error: 'Classroom, Student, Certificate Type, and Certificate Title are required fields.'
      });
    }

    // 2. Locate Student (supports userId, id, studentId, portalLearnerId, or email)
    const studentUser = await User.findOne({
      $or: [
        { userId: studentId },
        { id: studentId },
        { studentId: studentId },
        { portalLearnerId: studentId },
        { email: String(studentId).toLowerCase() }
      ]
    });

    if (!studentUser) {
      return res.status(404).json({ error: 'Student record not found in system.' });
    }

    const actualStudentId = studentUser.userId || studentUser.id || studentId;

    // 3. Locate Classroom
    let classroom = await Class.findOne({ id: classroomId });
    let isPublic = true;
    if (!classroom) {
      classroom = await PrivateClassroom.findOne({
        $or: [
          { classId: classroomId },
          { _id: classroomId.match(/^[0-9a-fA-F]{24}$/) ? classroomId : null }
        ]
      });
      isPublic = false;
    }

    if (!classroom) {
      return res.status(404).json({ error: 'Classroom not found.' });
    }

    // 4. Resolve Teacher
    const teacher = await resolveTeacher(req);

    // 5. Prevent duplicate issuance: check if this student already has a valid certificate of this title/type for this classroom
    const existing = await Certificate.findOne({
      studentId: actualStudentId,
      classroomId,
      $or: [
        { certificateTitle: certTitle },
        { achievementTitle: certTitle },
        { certificateType }
      ],
      verificationStatus: { $ne: 'Revoked' }
    });

    if (existing) {
      return res.status(400).json({
        error: `A certificate (${existing.certificateId || existing.certificateNumber}) has already been issued to ${studentUser.name} for this achievement in this classroom.`
      });
    }

    // 6. Generate Certificate identifiers
    const category = isPublic ? 'PUBLIC_CLASSROOM' : 'PRIVATE_CLASSROOM';
    const certNum = generateCertificateNumber(category);
    const token = crypto.randomBytes(16).toString('hex');
    const verificationUrl = `/verify-certificate/${certNum}`;

    let templateId = 'standard_completion';
    const lowerType = (certificateType || '').toLowerCase();
    if (lowerType.includes('excellence')) templateId = 'gold_honors';
    else if (lowerType.includes('merit')) templateId = 'merit_distinction';
    else if (lowerType.includes('participation')) templateId = 'inclusive_pathway';
    else if (lowerType.includes('attendance')) templateId = 'bronze_honors';
    else if (lowerType.includes('special')) templateId = 'workshop_specialist';

    const effIssueDate = issueDate || new Date().toISOString().split('T')[0];
    const effAuthority = issuingAuthority || issuingTeacher || `${teacher.name}, Faculty Lead & Academic Mentor`;

    const certData = {
      id: `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      certificateId: certNum,
      certificateNumber: certNum,
      studentId: actualStudentId,
      teacherId: teacher.userId,
      classroomId: classroomId,
      courseId: classroomId,
      certificateType: certificateType || 'Course Completion Certificate',
      certificateCategory: category,
      category,
      studentNameSnapshot: studentUser.name,
      studentName: studentUser.name,
      studentEmail: studentUser.email,
      studentDepartment: studentUser.department || classroom.department || 'Computer Science and Engineering',
      studentAcademicYear: '2026',
      achievementTitle: certTitle,
      title: certTitle,
      achievementDescription: certDesc,
      courseTitle: classroom.className || classroom.subject,
      issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
      issuingAuthority: effAuthority,
      issuedBy: effAuthority,
      issuerSignatureTitle: 'Head of Academic Affairs',
      templateId,
      verificationToken: token,
      verificationCode: token,
      qrCodeData: `${verificationUrl}?token=${token}`,
      verificationUrl,
      verificationStatus: 'Valid',
      status: 'VALID',
      verified: true,
      issueDate: effIssueDate,
      issuedAt: new Date(),
      remarks: remarks || '',
      metadata: {
        remarks: remarks || '',
        classroomName: classroom.className || classroom.subject,
        teacherId: teacher.userId,
        teacherName: teacher.name,
        teacherEmail: teacher.email
      }
    };

    // 7. Generate PDF
    try {
      const pdfRes = await generateCertificatePdf(certData);
      certData.pdfStorageUrl = pdfRes.storageUrl;
      certData.pdfStorageLocation = pdfRes.storageUrl;
    } catch (pdfErr) {
      console.warn('PDF generation notice:', pdfErr.message);
      certData.pdfStorageUrl = `/uploads/certificates/${certNum}.pdf`;
      certData.pdfStorageLocation = `/uploads/certificates/${certNum}.pdf`;
    }

    // 8. Save authoritative MongoDB record
    const createdCert = await Certificate.create(certData);

    // 9. Send portal-appropriate notification to learner
    const certRouteByRole =
      studentUser.role === 'skill_learner'
        ? '/skill-development/certifications'
        : studentUser.role === 'returning_learner'
        ? '/returning-learner/certificates'
        : studentUser.role === 'isl_student'
        ? '/isl/dashboard'
        : '/student/certificates';
    await sendNotification(
      actualStudentId,
      '🎓 Official Digital Certificate Awarded!',
      `Congratulations! You have been awarded "${certTitle}" (${certNum}) by ${teacher.name}. Your verifiable credential is now active in your Certifications wallet.`,
      certRouteByRole
    );

    // 10. Audit Log
    await recordAudit(
      teacher,
      'CERTIFICATE_ISSUED',
      certNum,
      `Teacher issued ${certificateType} to ${studentUser.name} (${actualStudentId}) for ${classroom.className || classroom.subject}`
    );

    res.json({
      success: true,
      message: 'Certificate successfully generated, published to student wallet, and saved.',
      certificate: createdCert,
    });
  } catch (err) {
    console.error('teacherIssueCertificate error:', err);
    res.status(500).json({ error: 'Failed to issue certificate: ' + err.message });
  }
};

// POST /api/teacher/certificates/request (Teacher Recommendation)
exports.teacherRequestCertificate = async (req, res) => {
  try {
    const {
      studentId,
      studentName,
      classroomId,
      className,
      category,
      certificateType,
      achievementTitle,
      skillsAcquired,
      score,
      grade,
      recommendationReason
    } = req.body;

    if (!studentId || !achievementTitle || !recommendationReason) {
      return res.status(400).json({ error: 'studentId, achievementTitle, and recommendationReason are required.' });
    }

    const teacher = await resolveTeacher(req);

    const reqId = `creq-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newRequest = await CertificateRequest.create({
      id: reqId,
      teacherId: teacher.userId,
      teacherName: teacher.name,
      studentId,
      studentName: studentName || 'Student Scholar',
      classroomId: classroomId || '',
      className: className || 'Academic Programme',
      category: category || 'PUBLIC_CLASSROOM',
      certificateType: certificateType || 'Course Completion',
      achievementTitle,
      skillsAcquired: Array.isArray(skillsAcquired) ? skillsAcquired : (skillsAcquired ? skillsAcquired.split(',').map(s => s.trim()) : ['Academic Excellence']),
      score: score ? Number(score) : null,
      grade: grade || 'A+',
      recommendationReason,
      status: 'APPROVED' // Faculty direct recommendation is pre-approved for teacher workflow
    });

    // Auto-generate certificate upon teacher recommendation
    const certNum = generateCertificateNumber(category || 'PUBLIC_CLASSROOM');
    const token = crypto.randomBytes(16).toString('hex');
    const verificationUrl = `/verify-certificate/${certNum}`;

    const certData = {
      id: `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      certificateId: certNum,
      certificateNumber: certNum,
      studentId,
      classroomId: classroomId || '',
      courseId: classroomId || '',
      certificateType: certificateType || 'Special Achievement Certificate',
      certificateCategory: category || 'SPECIAL_ACHIEVEMENT',
      category: category || 'SPECIAL_ACHIEVEMENT',
      studentNameSnapshot: studentName || 'Student Scholar',
      studentName: studentName || 'Student Scholar',
      studentDepartment: 'Computer Science and Engineering',
      studentAcademicYear: '2026',
      achievementTitle,
      title: achievementTitle,
      courseTitle: className || 'Academic Programme',
      score: score ? Number(score) : 90,
      totalMarks: 100,
      percentage: score ? Number(score) : 90,
      grade: grade || 'A+',
      skillsVerified: ['Special Achievement', 'Dedication', 'Academic Excellence'],
      skillsAcquired: ['Special Achievement', 'Dedication', 'Academic Excellence'],
      issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
      issuingAuthority: `${teacher.name}, Recommending Faculty`,
      issuerSignatureTitle: 'Academic Mentor',
      templateId: 'leadership_excellence',
      verificationToken: token,
      qrCodeData: `${verificationUrl}?token=${token}`,
      verificationUrl,
      verificationStatus: 'Valid',
      status: 'VALID',
      verified: true,
      issueDate: new Date().toISOString().split('T')[0],
      issuedAt: new Date(),
    };

    try {
      const pdfRes = await generateCertificatePdf(certData);
      certData.pdfStorageUrl = pdfRes.storageUrl;
    } catch (e) {}

    const cert = await Certificate.create(certData);

    // Notify student
    await sendNotification(
      studentId,
      '🏆 Faculty Certificate Recommendation Approved & Awarded!',
      `Prof. ${teacher.name} has recommended and awarded you "${achievementTitle}" (${certNum}). Your credential is now live in your E-Certificates Wallet.`,
      `/verify-certificate/${certNum}`
    );

    res.json({
      success: true,
      message: 'Certificate recommendation recorded and credential generated successfully.',
      request: newRequest,
      certificate: cert
    });
  } catch (err) {
    console.error('teacherRequestCertificate error:', err);
    res.status(500).json({ error: 'Failed to submit recommendation request.' });
  }
};

// GET /api/teacher/certificates/requests
exports.getTeacherRequests = async (req, res) => {
  try {
    const requests = await CertificateRequest.find().sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    console.error('getTeacherRequests error:', err);
    res.status(500).json({ error: 'Failed to fetch certificate requests.' });
  }
};

// POST /api/teacher/certificates/evaluate-classroom
exports.triggerClassroomEvaluation = async (req, res) => {
  try {
    const { classroomId } = req.body;
    const { evaluateClassroomCompletion } = require('../services/certificateEligibilityEngine');
    const result = await evaluateClassroomCompletion(classroomId);
    res.json({ success: true, message: 'Classroom evaluation completed.', ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -------------------------------------------------------------
// 4. ADMIN APIS
// -------------------------------------------------------------

// GET /api/admin/certificates/analytics
exports.getAdminAnalytics = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalTeachers = await User.countDocuments({ role: 'teacher' });
    const allCerts = await Certificate.find();
    const pendingRequests = await CertificateRequest.countDocuments({ status: 'PENDING' });

    const analytics = {
      totalStudents,
      totalTeachers,
      totalCertificatesIssued: allCerts.length,
      publicClassroomCertificates: allCerts.filter(c => c.certificateCategory === 'PUBLIC_CLASSROOM' || c.category === 'PUBLIC_CLASSROOM').length,
      privateClassroomCertificates: allCerts.filter(c => c.certificateCategory === 'PRIVATE_CLASSROOM' || c.category === 'PRIVATE_CLASSROOM').length,
      courseCompletionCertificates: allCerts.filter(c => c.certificateCategory === 'COURSE_COMPLETION' || c.category === 'COURSE_COMPLETION').length,
      achievementCertificates: allCerts.filter(c => c.certificateCategory === 'ASSESSMENT_ACHIEVEMENT' || c.certificateCategory === 'SPECIAL_ACHIEVEMENT' || c.category === 'ASSESSMENT_ACHIEVEMENT' || c.category === 'SPECIAL_ACHIEVEMENT').length,
      participationCertificates: allCerts.filter(c => (c.certificateType || '').toLowerCase().includes('participation')).length,
      revokedCertificates: allCerts.filter(c => c.verificationStatus === 'Revoked' || c.status === 'REVOKED').length,
      pendingCertificateRequests: pendingRequests,
    };

    res.json({ success: true, analytics });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
};

// GET /api/admin/certificates
exports.getAdminCertificates = async (req, res) => {
  try {
    const { category, status, search, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (category && category !== 'ALL') {
      filter.category = category;
    }
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { certificateNumber: { $regex: search, $options: 'i' } },
        { certificateId: { $regex: search, $options: 'i' } },
        { studentName: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { studentDepartment: { $regex: search, $options: 'i' } }
      ];
    }

    const certificates = await Certificate.find(filter)
      .sort({ issuedAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Certificate.countDocuments(filter);

    res.json({
      success: true,
      certificates,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      }
    });
  } catch (err) {
    console.error('getAdminCertificates error:', err);
    res.status(500).json({ error: 'Failed to fetch certificates.' });
  }
};

// POST /api/admin/certificates/issue
exports.adminIssueCertificate = async (req, res) => {
  try {
    const {
      studentId,
      studentName,
      studentDepartment,
      category,
      certificateType,
      title,
      courseTitle,
      rank,
      score,
      totalMarks,
      percentage,
      grade,
      skillsAcquired,
      templateId,
      issuingOrganization,
      issuingAuthority,
    } = req.body;

    if (!studentId || !studentName || !title || !category) {
      return res.status(400).json({ error: 'studentId, studentName, title, and category are mandatory.' });
    }

    const certNum = generateCertificateNumber(category);
    const id = `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const token = crypto.randomBytes(16).toString('hex');
    const verificationUrl = `/verify-certificate/${certNum}`;

    let resolvedTemplate = templateId;
    if (!resolvedTemplate) {
      if (rank === 1) resolvedTemplate = 'gold_honors';
      else if (rank === 2) resolvedTemplate = 'silver_honors';
      else if (rank === 3) resolvedTemplate = 'bronze_honors';
      else if (rank === 4 || rank === 5) resolvedTemplate = 'merit_distinction';
      else if (category === 'WORKSHOP_TRAINING') resolvedTemplate = 'workshop_specialist';
      else if (category === 'SPECIAL_ACHIEVEMENT') resolvedTemplate = 'leadership_excellence';
      else resolvedTemplate = 'standard_completion';
    }

    const newCert = await Certificate.create({
      id,
      certificateId: certNum,
      certificateNumber: certNum,
      studentId,
      studentName,
      studentNameSnapshot: studentName,
      studentDepartment: studentDepartment || 'Computer Science and Engineering',
      certificateCategory: category,
      category,
      certificateType: certificateType || 'Course Completion',
      achievementTitle: title,
      title,
      courseTitle: courseTitle || title,
      rank: rank ? Number(rank) : null,
      score: score ? Number(score) : null,
      totalMarks: totalMarks ? Number(totalMarks) : null,
      percentage: percentage ? Number(percentage) : (score && totalMarks ? Math.round((score / totalMarks) * 100) : null),
      grade: grade || 'A+',
      skillsAcquired: Array.isArray(skillsAcquired) ? skillsAcquired : (typeof skillsAcquired === 'string' ? skillsAcquired.split(',').map(s => s.trim()) : ['Core Competencies']),
      skillsVerified: Array.isArray(skillsAcquired) ? skillsAcquired : (typeof skillsAcquired === 'string' ? skillsAcquired.split(',').map(s => s.trim()) : ['Core Competencies']),
      templateId: resolvedTemplate,
      issuingOrganization: issuingOrganization || 'ELARIS Inclusive Education & Academic Council',
      issuingAuthority: issuingAuthority || 'Dr. R. Sundaram, Academic Dean & Controller of Examinations',
      issuerSignatureTitle: 'Director of Academic Affairs',
      issueDate: new Date().toISOString().split('T')[0],
      issuedAt: new Date(),
      verificationUrl,
      verificationToken: token,
      verified: true,
      status: 'VALID',
      verificationStatus: 'Valid',
    });

    try {
      const pdfRes = await generateCertificatePdf(newCert);
      newCert.pdfStorageUrl = pdfRes.storageUrl;
      await newCert.save();
    } catch (e) {}

    // Notify student
    await sendNotification(
      studentId,
      '🎓 Official Digital Certificate Awarded!',
      `Congratulations! You have been awarded "${title}" (${certNum}). Your verified credential is now available in your Certificate Wallet.`,
      `/verify-certificate/${certNum}`
    );

    // Audit log
    await recordAudit(req.adminUser || { userId: 'admin', name: 'Admin System', role: 'admin' }, 'CERTIFICATE_ISSUED', certNum, `Issued ${category} certificate to ${studentName} (${studentId})`);

    res.json({
      success: true,
      message: 'Certificate successfully generated and issued.',
      certificate: newCert,
    });
  } catch (err) {
    console.error('adminIssueCertificate error:', err);
    res.status(500).json({ error: 'Failed to issue certificate: ' + err.message });
  }
};

// PATCH /api/admin/certificates/:id/revoke
exports.adminRevokeCertificate = async (req, res) => {
  try {
    const certId = req.params.id || req.params.certificateId;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A mandatory revocation reason is required.' });
    }

    const cert = await Certificate.findOne({
      $or: [{ id: certId }, { certificateNumber: certId }, { certificateId: certId }]
    });

    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }

    cert.status = 'REVOKED';
    cert.verificationStatus = 'Revoked';
    cert.verified = false;
    cert.revokedAt = new Date();
    cert.revocationReason = reason.trim();
    await cert.save();

    await sendNotification(
      cert.studentId,
      '⚠️ Credential Revocation Notice',
      `Certificate ${cert.certificateNumber || cert.certificateId} (${cert.title || cert.achievementTitle}) has been revoked. Reason: ${reason.trim()}`,
      `/verify-certificate/${cert.certificateNumber || cert.certificateId}`
    );

    res.json({ success: true, message: 'Certificate successfully revoked.', certificate: cert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/admin/certificates/:id/reissue
exports.adminReissueCertificate = async (req, res) => {
  try {
    const certId = req.params.id || req.params.certificateId;
    const { corrections } = req.body;

    const oldCert = await Certificate.findOne({
      $or: [{ id: certId }, { certificateNumber: certId }, { certificateId: certId }]
    });

    if (!oldCert) {
      return res.status(404).json({ error: 'Original certificate not found.' });
    }

    const newCertNum = generateCertificateNumber(oldCert.category || 'COURSE_COMPLETION');
    const token = crypto.randomBytes(16).toString('hex');
    const verificationUrl = `/verify-certificate/${newCertNum}`;

    const newCert = await Certificate.create({
      ...oldCert.toObject(),
      _id: undefined,
      id: `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      certificateId: newCertNum,
      certificateNumber: newCertNum,
      status: 'VALID',
      verificationStatus: 'Valid',
      verified: true,
      issuedAt: new Date(),
      issueDate: new Date().toISOString().split('T')[0],
      reissuedAt: new Date(),
      reissuedFromCertificateId: oldCert.certificateNumber || oldCert.certificateId,
      verificationToken: token,
      verificationUrl,
      ...corrections
    });

    oldCert.status = 'REVOKED';
    oldCert.verificationStatus = 'Revoked';
    oldCert.revocationReason = `Superseded by re-issued certificate ${newCertNum}`;
    await oldCert.save();

    res.json({ success: true, message: 'Certificate successfully reissued.', certificate: newCert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/admin/certificates/requests/:requestId/review
exports.adminReviewRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { decision, rejectionReason } = req.body;

    const request = await CertificateRequest.findOne({ id: requestId });
    if (!request) {
      return res.status(404).json({ error: 'Certificate request not found.' });
    }

    if (decision === 'REJECT') {
      request.status = 'REJECTED';
      request.rejectionReason = rejectionReason || 'Administrative rejection';
      await request.save();
      return res.json({ success: true, message: 'Request rejected.', request });
    }

    request.status = 'APPROVED';
    await request.save();

    res.json({ success: true, message: 'Request approved.', request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
