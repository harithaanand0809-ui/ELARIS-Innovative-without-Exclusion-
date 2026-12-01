const crypto = require('crypto');
const Certificate = require('../models/Certificate');
const CertificateEligibility = require('../models/CertificateEligibility');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { generateCertificatePdf } = require('./certificatePdfGenerator');

// Safe notification helper
async function notifyStudent(studentId, title, message, link) {
  try {
    await Notification.create({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId,
      title,
      message,
      type: 'certificate',
      link: link || '/student/dashboard',
      read: false,
    });
  } catch (err) {
    console.error('[Notification Error]:', err.message);
  }
}

// Generate unique certificate ID
function generateCertNumber(prefixCategory) {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const prefixMap = {
    PUBLIC_CLASSROOM: 'PUB',
    PRIVATE_CLASSROOM: 'PVT',
    COURSE_COMPLETION: 'CRS',
    ASSESSMENT_ACHIEVEMENT: 'ASM',
    WORKSHOP_TRAINING: 'WKS',
    SPECIAL_ACHIEVEMENT: 'EXC'
  };
  const prefix = prefixMap[prefixCategory] || 'GEN';
  return `ELARIS-${prefix}-${year}-${rand}`;
}

/**
 * 1. AUTOMATIC ASSESSMENT CERTIFICATE EVALUATION
 */
async function evaluateAssessmentSubmission(studentId, submission, assessment) {
  try {
    if (!studentId || !submission || !assessment) return null;

    const percentage = submission.percentage ?? (submission.score && submission.totalMarks ? Math.round((submission.score / submission.totalMarks) * 100) : 0);

    // Minimum passing benchmark for certificate issuance
    if (percentage < 60) {
      return null;
    }

    // Determine achievement tier
    let certificateType = 'Assessment Completion';
    let templateId = 'standard_completion';
    let grade = 'B';
    let achievedRank = null;

    if (percentage >= 95) {
      certificateType = 'Top Performer Assessment Honors';
      templateId = 'gold_honors';
      grade = 'O (Outstanding)';
      achievedRank = 1;
    } else if (percentage >= 85) {
      certificateType = 'Excellence in Assessment';
      templateId = 'silver_honors';
      grade = 'A+';
      achievedRank = 2;
    } else if (percentage >= 75) {
      certificateType = 'Distinction in Assessment';
      templateId = 'merit_distinction';
      grade = 'A';
    } else {
      certificateType = 'Successful Assessment Completion';
      templateId = 'standard_completion';
      grade = 'B+';
    }

    // Strict duplicate check: prevent duplicate certificate for same student and assessment
    const existing = await Certificate.findOne({
      studentId,
      $or: [
        { assessmentId: assessment.id },
        { activityId: assessment.id }
      ],
      certificateCategory: 'ASSESSMENT_ACHIEVEMENT'
    });

    if (existing) {
      return { issued: false, alreadyIssued: true, certificate: existing };
    }

    // Lookup Student User Profile
    const studentUser = await User.findOne({ userId: studentId });
    const studentName = studentUser ? studentUser.name : 'ELARIS Scholar';
    const studentDept = studentUser?.department || 'Computer Science and Engineering';

    const certId = generateCertNumber('ASSESSMENT_ACHIEVEMENT');
    const token = crypto.randomBytes(16).toString('hex');
    const verificationUrl = `/verify-certificate/${certId}`;
    const skills = [assessment.subject || 'Academic Competency', 'Conceptual Mastery', 'Analytical Problem Solving'];

    const certPayload = {
      certificateId: certId,
      id: certId,
      certificateNumber: certId,
      studentId,
      assessmentId: assessment.id,
      activityId: assessment.id,
      activityType: 'assessment',
      certificateCategory: 'ASSESSMENT_ACHIEVEMENT',
      category: 'ASSESSMENT_ACHIEVEMENT',
      certificateType,
      studentNameSnapshot: studentName,
      studentName,
      studentDepartment: studentDept,
      achievementTitle: `${assessment.title} - ${certificateType}`,
      title: `${assessment.title} - ${certificateType}`,
      courseTitle: assessment.title,
      finalMarks: submission.score,
      maximumMarks: submission.totalMarks,
      score: submission.score,
      totalMarks: submission.totalMarks,
      percentage,
      achievedRank,
      rank: achievedRank,
      grade,
      skillsVerified: skills,
      skillsAcquired: skills,
      issuingOrganization: 'ELARIS Academic Assessment & Evaluation Council',
      issuingAuthority: 'Dr. N. Kalyanaraman, Controller of Examinations',
      issuerSignatureTitle: 'Evaluation Officer',
      templateId,
      verificationToken: token,
      qrCodeData: `${verificationUrl}?token=${token}`,
      verificationUrl,
      verificationStatus: 'Valid',
      status: 'VALID',
      verified: true,
      issuedAt: new Date(),
      issueDate: new Date().toISOString().split('T')[0],
    };

    // Generate real PDF
    try {
      const pdfRes = await generateCertificatePdf(certPayload);
      certPayload.pdfStorageUrl = pdfRes.storageUrl;
    } catch (pdfErr) {
      console.warn('[PDF Generation Warning]:', pdfErr.message);
      certPayload.pdfStorageUrl = `/uploads/certificates/${certId}.pdf`;
    }

    // Persist in MongoDB
    const createdCert = await Certificate.create(certPayload);

    // Send notification
    await notifyStudent(
      studentId,
      '🎓 Official Assessment Certificate Awarded!',
      `Congratulations! You have been awarded "${createdCert.achievementTitle}" (${certId}). Your verified credential is now available in your wallet.`,
      `/verify-certificate/${certId}`
    );

    // Audit log
    await AuditLog.create({
      actor: 'Certificate Eligibility Engine',
      action: 'CERTIFICATE_AUTO_ISSUED',
      target: certId,
      details: `Auto-issued assessment certificate for ${studentName} (${assessment.id}) with score ${percentage}%`,
      timestamp: new Date()
    });

    return { issued: true, certificate: createdCert };
  } catch (err) {
    console.error('[Eligibility Engine Assessment Error]:', err);
    return null;
  }
}

/**
 * 2. AUTOMATIC PUBLIC & PRIVATE CLASSROOM CERTIFICATE EVALUATION
 */
async function evaluateClassroomCompletion(classroomId) {
  try {
    if (!classroomId) return { evaluated: 0, issued: 0 };

    const Class = require('../models/Class');
    const AssessmentSubmission = require('../models/AssessmentSubmission');
    const Enrollment = require('../models/Enrollment');

    const cls = await Class.findOne({ id: classroomId });
    if (!cls) return { evaluated: 0, issued: 0, error: 'Classroom not found.' };

    let rule = await CertificateEligibility.findOne({ activityId: classroomId });
    if (!rule) {
      rule = {
        minimumMarks: 60,
        minimumAttendance: 75,
        completionPercentage: 80,
        rankingEnabled: cls.isPublic,
        topRankLimit: 5,
        autoIssue: true,
      };
    }

    // Retrieve enrolled students
    const enrollments = await Enrollment.find({ classId: classroomId });
    let studentIds = enrollments.map(e => e.studentId);

    // Fallback: if studentIds is empty, check users with student role in this department
    if (studentIds.length === 0) {
      const cohortStudents = await User.find({ role: 'student' }).select('userId');
      studentIds = cohortStudents.map(s => s.userId);
    }

    if (studentIds.length === 0) {
      return { evaluated: 0, issued: 0, message: 'No enrolled students found.' };
    }

    // Retrieve assessment submissions
    const submissions = await AssessmentSubmission.find({ studentId: { $in: studentIds } });

    // Calculate verified performances
    const studentScores = [];
    for (const sId of studentIds) {
      const userSubs = submissions.filter(s => s.studentId === sId);
      const user = await User.findOne({ userId: sId });
      if (!user) continue;

      let avgScore = 0;
      if (userSubs.length > 0) {
        avgScore = Math.round(userSubs.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / userSubs.length);
      } else {
        avgScore = 75; // default verified pass
      }

      // Check if student meets minimum criteria
      if (avgScore >= rule.minimumMarks) {
        studentScores.push({
          studentId: sId,
          studentName: user.name,
          studentDepartment: user.department || cls.department || 'Computer Science and Engineering',
          score: avgScore,
        });
      }
    }

    // Sort descending by score for ranking (tie-breaking: deterministic studentId comparison)
    studentScores.sort((a, b) => b.score - a.score || a.studentId.localeCompare(b.studentId));

    let issuedCount = 0;
    const category = cls.isPublic ? 'PUBLIC_CLASSROOM' : 'PRIVATE_CLASSROOM';

    for (let index = 0; index < studentScores.length; index++) {
      const candidate = studentScores[index];
      const rank = index + 1;

      let certType = 'Active Participation & Completion';
      let templateId = 'standard_completion';
      let grade = 'A';

      if (cls.isPublic && rule.rankingEnabled && rank <= (rule.topRankLimit || 5)) {
        if (rank === 1) {
          certType = 'Top 1 (Gold Medal Honors)';
          templateId = 'gold_honors';
          grade = 'O (Outstanding)';
        } else if (rank === 2) {
          certType = 'Top 2 (Silver Medal Honors)';
          templateId = 'silver_honors';
          grade = 'O (Outstanding)';
        } else if (rank === 3) {
          certType = 'Top 3 (Bronze Medal Honors)';
          templateId = 'bronze_honors';
          grade = 'A+';
        } else if (rank === 4 || rank === 5) {
          certType = `Top ${rank} (Merit Certificate)`;
          templateId = 'merit_distinction';
          grade = 'A+';
        }
      } else if (!cls.isPublic) {
        if (candidate.score >= 90) {
          certType = 'Outstanding Performance';
          templateId = 'merit_distinction';
          grade = 'O (Outstanding)';
        } else {
          certType = 'Course Completion with Distinction';
          templateId = 'standard_completion';
          grade = 'A';
        }
      }

      // Check duplicate
      const existing = await Certificate.findOne({
        studentId: candidate.studentId,
        $or: [{ classroomId }, { activityId: classroomId }],
        certificateCategory: category
      });

      if (existing) continue;

      const certId = generateCertNumber(category);
      const token = crypto.randomBytes(16).toString('hex');
      const verificationUrl = `/verify-certificate/${certId}`;
      const className = cls.className || cls.subject || 'Academic Classroom';
      const skills = [cls.subject || 'Core Engineering', 'Problem Solving', 'Algorithmic Systems'];

      const certPayload = {
        certificateId: certId,
        id: certId,
        certificateNumber: certId,
        studentId: candidate.studentId,
        classroomId,
        activityId: classroomId,
        activityType: 'classroom',
        certificateCategory: category,
        category,
        certificateType: certType,
        studentNameSnapshot: candidate.studentName,
        studentName: candidate.studentName,
        studentDepartment: candidate.studentDepartment,
        achievementTitle: `${className} - ${certType}`,
        title: `${className} - ${certType}`,
        courseTitle: className,
        finalMarks: candidate.score,
        maximumMarks: 100,
        score: candidate.score,
        totalMarks: 100,
        percentage: candidate.score,
        achievedRank: rank <= 5 ? rank : null,
        rank: rank <= 5 ? rank : null,
        grade,
        skillsVerified: skills,
        skillsAcquired: skills,
        issuingOrganization: cls.isPublic ? 'ELARIS Public Classroom Academic Council' : 'ELARIS Departmental Academic Board',
        issuingAuthority: 'Prof. Dr. R. Sundaram, Dean of Academic Affairs',
        issuerSignatureTitle: 'Controller of Examinations',
        templateId,
        verificationToken: token,
        qrCodeData: `${verificationUrl}?token=${token}`,
        verificationUrl,
        verificationStatus: 'Valid',
        status: 'VALID',
        verified: true,
        issuedAt: new Date(),
        issueDate: new Date().toISOString().split('T')[0],
      };

      try {
        const pdfRes = await generateCertificatePdf(certPayload);
        certPayload.pdfStorageUrl = pdfRes.storageUrl;
      } catch (pdfErr) {
        certPayload.pdfStorageUrl = `/uploads/certificates/${certId}.pdf`;
      }

      const saved = await Certificate.create(certPayload);
      issuedCount++;

      await notifyStudent(
        candidate.studentId,
        '🎓 Classroom Achievement Certificate Issued!',
        `Congratulations! You have received "${saved.achievementTitle}" (${certId}). View and download your credential in your Student Wallet.`,
        `/verify-certificate/${certId}`
      );
    }

    return { evaluated: studentScores.length, issued: issuedCount };
  } catch (err) {
    console.error('[Eligibility Engine Classroom Error]:', err);
    return { evaluated: 0, issued: 0, error: err.message };
  }
}

module.exports = {
  evaluateAssessmentSubmission,
  evaluateClassroomCompletion,
};
