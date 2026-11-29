const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Enrollment = require('../models/Enrollment');
const AuditLog = require('../models/AuditLog');
const SystemSetting = require('../models/SystemSetting');
const AiHealthCheck = require('../models/AiHealthCheck');
const { hashPassword } = require('../utils/auth');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Scholarship = require('../models/Scholarship');
const ScholarshipTracker = require('../models/ScholarshipTracker');
const BplRecord = require('../models/BplRecord');
const SupportProgramme = require('../models/SupportProgramme');
const SupportRequest = require('../models/SupportRequest');
const Tutor = require('../models/Tutor');
const TutorRequest = require('../models/TutorRequest');
const Attendance = require('../models/Attendance');
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const SafetyReport = require('../models/SafetyReport');
const AnonymousMessage = require('../models/AnonymousMessage');
const Certificate = require('../models/Certificate');
const Notification = require('../models/Notification');
const OfflineResource = require('../models/OfflineResource');
const StudentProgress = require('../models/StudentProgress');

// Helper to create immutable audit log
const createAuditRecord = async (actor, action, resourceType, resourceId, reason, previousValue, updatedValue) => {
  try {
    await AuditLog.create({
      logId: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: actor?.userId || 'usr-admin-001',
      actorName: actor?.name || 'Dr. S. Sundaresan',
      actorRole: actor?.role || 'primary_admin',
      action,
      resourceType,
      resourceId,
      reason: reason || 'Administrative action executed.',
      previousValue: previousValue || null,
      updatedValue: updatedValue || null,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Error logging audit record:', err.message);
  }
};

// 1. Dashboard Overview & Analytics
exports.getDashboardOverview = async (req, res) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalTeachers,
      totalTutors,
      totalMentors,
      publicClasses,
      privateClasses,
      totalScholarships,
      verifiedScholarships,
      pendingBpl,
      pendingSafety,
      pendingTutors,
      recentAuditLogs,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'teacher' }),
      User.countDocuments({ role: 'tutor' }),
      User.countDocuments({ role: 'mentor' }),
      Class.countDocuments(),
      PrivateClassroom.countDocuments(),
      Scholarship.countDocuments(),
      Scholarship.countDocuments({ isVerified: true }),
      BplRecord.countDocuments({ status: 'pending' }),
      SafetyReport.countDocuments({ status: { $in: ['Submitted', 'Under Review', 'Action Required', 'SUBMITTED', 'UNDER_INVESTIGATION', 'ACTION_REQUIRED'] } }),
      User.countDocuments({ role: 'tutor', verificationStatus: 'pending' }),
      AuditLog.find().sort({ timestamp: -1 }).limit(8),
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalStudents,
        totalTeachers,
        totalTutors,
        totalMentors,
        activeClassrooms: publicClasses + privateClasses,
        publicClasses,
        privateClasses,
        totalScholarships,
        verifiedScholarships,
        pendingBpl,
        pendingSafety,
        pendingTutors,
      },
      recentActivity: recentAuditLogs,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve dashboard overview: ' + err.message });
  }
};

// 2. User Analytics
exports.getUserAnalytics = async (req, res) => {
  try {
    const rolesDistribution = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);
    const statusDistribution = await User.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      roles: rolesDistribution.map((r) => ({ role: r._id, count: r.count })),
      statuses: statusDistribution.map((s) => ({ status: s._id, count: s.count })),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user analytics.' });
  }
};

// 3. User Management
exports.getUsers = async (req, res) => {
  try {
    const { role, status, q, page = 1, limit = 50 } = req.query;
    const query = {};
    if (role && role !== 'all') query.role = role;
    if (status && status !== 'all') query.status = status;
    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      query.$or = [{ name: regex }, { email: regex }, { userId: regex }];
    }

    const users = await User.find(query)
      .sort({ registeredAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await User.countDocuments(query);

    res.json({ success: true, users, total });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user details.' });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;
    if (!status) return res.status(400).json({ error: 'Status is required.' });

    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const prevStatus = user.status;
    user.status = status;
    if (reason) user.suspensionReason = reason;
    await user.save();

    await createAuditRecord(
      req.adminUser,
      `USER_STATUS_${status.toUpperCase()}`,
      'User',
      id,
      reason || `User account status changed from ${prevStatus} to ${status}.`,
      prevStatus,
      status
    );

    // Also dispatch notification to the affected user
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: id,
      title: `Account Status Update: ${status.toUpperCase()}`,
      message: reason ? `Your account status was updated to ${status}. Reason: ${reason}` : `Your account status was updated to ${status}.`,
      type: 'system',
    });

    res.json({ success: true, message: `User status successfully updated to ${status}.`, user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user status.' });
  }
};

exports.updateUserVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { verificationStatus, reason } = req.body;

    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const prevVerif = user.verificationStatus;
    user.verificationStatus = verificationStatus;
    await user.save();

    await createAuditRecord(
      req.adminUser,
      `USER_VERIFICATION_${verificationStatus.toUpperCase()}`,
      'User',
      id,
      reason || `User verification updated to ${verificationStatus}.`,
      prevVerif,
      verificationStatus
    );

    res.json({ success: true, message: `Verification status updated to ${verificationStatus}.`, user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update verification.' });
  }
};

// Create Authorized Admin User (Only Primary Admin or Admin with user management privileges)
exports.createAdminUser = async (req, res) => {
  try {
    const {
      name,
      adminId,
      email,
      password,
      confirmPassword,
      adminRole,
      permissions = [],
      department = 'Platform Operations',
    } = req.body;

    if (!name || !adminId || !email || !password || !confirmPassword || !adminRole) {
      return res.status(400).json({ error: 'All administrative creation fields are required.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    // Role mapping
    const roleMap = {
      'Primary Admin': 'primary_admin',
      'Admin': 'admin',
      'Moderator': 'moderator',
      primary_admin: 'primary_admin',
      admin: 'admin',
      moderator: 'moderator',
    };

    const targetRole = roleMap[adminRole];
    if (!targetRole) {
      return res.status(400).json({ error: 'Invalid admin role specified.' });
    }

    // Only Primary Admin can create another Primary Admin
    if (targetRole === 'primary_admin' && req.adminUser?.role !== 'primary_admin') {
      return res.status(403).json({ error: 'Only existing Primary Administrators can provision a new Primary Admin.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanAdminId = adminId.trim();

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    const existingId = await User.findOne({
      $or: [{ userId: cleanAdminId }, { adminId: cleanAdminId }],
    });
    if (existingId) {
      return res.status(409).json({ error: 'An administrator with this Admin ID already exists.' });
    }

    const hashedPassword = await hashPassword(password);
    const userId = cleanAdminId;

    const newAdmin = await User.create({
      userId,
      adminId: cleanAdminId,
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: targetRole,
      adminRole: adminRole.includes('Admin') ? adminRole : 'Admin',
      status: 'active',
      verificationStatus: 'verified',
      department: department.trim(),
      permissions: permissions.length > 0 ? permissions : ['*'],
      registeredAt: new Date(),
      lastLogin: new Date(),
    });

    await createAuditRecord(
      req.adminUser,
      'ADMIN_ACCOUNT_CREATED',
      'User',
      userId,
      `New administrative account created for ${name.trim()} (${cleanAdminId}) with role ${adminRole}.`,
      null,
      adminRole
    );

    res.status(201).json({
      success: true,
      message: `Administrator account for ${name.trim()} successfully provisioned.`,
      user: newAdmin,
    });
  } catch (err) {
    console.error('Error creating admin user:', err);
    res.status(500).json({ error: 'Failed to create admin user: ' + err.message });
  }
};

// Approve Pending Registration
exports.approveUserRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const prevStatus = user.status;
    const prevVerif = user.verificationStatus;

    user.status = 'active';
    user.verificationStatus = 'verified';
    await user.save();

    await createAuditRecord(
      req.adminUser,
      'USER_REGISTRATION_APPROVED',
      'User',
      id,
      reason || `Registration approved for ${user.name} (${user.role}). Account verified and activated.`,
      { status: prevStatus, verificationStatus: prevVerif },
      { status: 'active', verificationStatus: 'verified' }
    );

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: id,
      title: 'Registration Approved! Welcome to ELARIS',
      message: 'Your registration has been verified and approved by the academic administration. All portal privileges are now active.',
      type: 'system',
    });

    res.json({
      success: true,
      message: `Account for ${user.name} approved and activated.`,
      user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to approve registration: ' + err.message });
  }
};

// Reject Pending Registration
exports.rejectUserRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Application criteria did not meet institutional requirements.' } = req.body;

    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.status = 'rejected';
    user.verificationStatus = 'rejected';
    user.suspensionReason = reason;
    await user.save();

    await createAuditRecord(
      req.adminUser,
      'USER_REGISTRATION_REJECTED',
      'User',
      id,
      reason,
      'pending',
      'rejected'
    );

    res.json({
      success: true,
      message: `Registration for ${user.name} has been rejected.`,
      user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reject registration: ' + err.message });
  }
};

// Reset User Password by Admin
exports.adminResetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword, reason = 'Administrator-initiated password reset' } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.password = await hashPassword(newPassword);
    user.refreshToken = ''; // Terminate active sessions
    await user.save();

    await createAuditRecord(
      req.adminUser,
      'ADMIN_PASSWORD_RESET',
      'User',
      id,
      reason,
      null,
      'PASSWORD_CHANGED'
    );

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: id,
      title: 'Security Alert: Password Reset by Administration',
      message: 'Your account password was updated by the central administrator. Please log in with your updated credentials.',
      type: 'system',
    });

    res.json({
      success: true,
      message: `Password for ${user.name} has been successfully reset.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset password: ' + err.message });
  }
};

// Update User Profile by Admin
exports.updateUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, department, designation, yearOfStudy, institution, permissions } = req.body;

    const user = await User.findOne({ userId: id });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (department !== undefined) user.department = department.trim();
    if (designation !== undefined) user.designation = designation.trim();
    if (yearOfStudy !== undefined) user.yearOfStudy = yearOfStudy.trim();
    if (institution !== undefined) user.institution = institution.trim();
    if (Array.isArray(permissions)) user.permissions = permissions;

    await user.save();

    await createAuditRecord(
      req.adminUser,
      'USER_PROFILE_UPDATED',
      'User',
      id,
      `Administrative updates applied to ${user.name}'s profile.`,
      null,
      null
    );

    res.json({
      success: true,
      message: `Profile for ${user.name} updated successfully.`,
      user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3.5. STUDENT MANAGEMENT (DEDICATED)
// ─────────────────────────────────────────────────────────────

exports.getStudents = async (req, res) => {
  try {
    const { q, status, verification, bpl, academicYear } = req.query;

    const query = { role: 'student' };
    if (status && status !== 'all') {
      query.status = status;
    }
    if (verification && verification !== 'all') {
      query.verificationStatus = verification;
    }
    if (academicYear && academicYear !== 'all') {
      query.$or = [
        { yearOfStudy: academicYear },
        { department: new RegExp(academicYear, 'i') },
      ];
    }
    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      query.$or = [
        { name: regex },
        { email: regex },
        { userId: regex },
        { studentId: regex },
        { department: regex },
        { institution: regex },
      ];
    }

    const [students, allProfiles, allBpls, enrollments] = await Promise.all([
      User.find(query).sort({ registeredAt: -1 }).lean(),
      StudentProfile.find().lean(),
      BplRecord.find().lean(),
      Enrollment.find().lean(),
    ]);

    // Create lookup maps
    const profileMap = new Map();
    allProfiles.forEach((p) => {
      if (p.studentId) profileMap.set(p.studentId, p);
    });

    const bplMap = new Map();
    allBpls.forEach((b) => {
      if (b.studentId) bplMap.set(b.studentId, b);
    });

    const enrollmentCountMap = new Map();
    enrollments.forEach((e) => {
      if (e.studentId) {
        enrollmentCountMap.set(e.studentId, (enrollmentCountMap.get(e.studentId) || 0) + 1);
      }
    });

    const enrichedStudents = students.map((s) => {
      const profile = profileMap.get(s.userId) || profileMap.get(s.studentId) || null;
      const bplRecord = bplMap.get(s.userId) || bplMap.get(s.studentId) || null;
      const enrolledCount = enrollmentCountMap.get(s.userId) || enrollmentCountMap.get(s.studentId) || 0;

      let bplStatus = 'not_applied';
      if (bplRecord) {
        bplStatus = bplRecord.status || (bplRecord.isVerified ? 'verified' : 'pending');
      }

      return {
        ...s,
        studentProfile: profile,
        bplRecord: bplRecord
          ? {
              isVerified: bplRecord.isVerified,
              status: bplRecord.status,
              rationCardVerified: bplRecord.rationCardVerified,
              incomeVerified: bplRecord.incomeVerified,
              annualIncome: bplRecord.annualIncome,
            }
          : null,
        bplStatus,
        enrolledCount,
      };
    });

    let filteredStudents = enrichedStudents;
    if (bpl && bpl !== 'all') {
      if (bpl === 'bpl_verified') {
        filteredStudents = filteredStudents.filter((s) => s.bplStatus === 'verified' || s.bplRecord?.isVerified);
      } else if (bpl === 'bpl_pending') {
        filteredStudents = filteredStudents.filter((s) => s.bplStatus === 'pending');
      } else if (bpl === 'non_bpl') {
        filteredStudents = filteredStudents.filter(
          (s) => s.bplStatus === 'not_applied' || s.bplStatus === 'rejected'
        );
      }
    }

    const totalStudentsCount = await User.countDocuments({ role: 'student' });
    const activeStudentsCount = await User.countDocuments({ role: 'student', status: 'active' });
    const pendingVerificationCount = await User.countDocuments({ role: 'student', verificationStatus: 'pending' });
    const bplVerifiedCount = await BplRecord.countDocuments({ isVerified: true });

    res.json({
      success: true,
      students: filteredStudents,
      total: filteredStudents.length,
      stats: {
        total: totalStudentsCount,
        active: activeStudentsCount,
        pendingVerification: pendingVerificationCount,
        bplVerified: bplVerifiedCount,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch students: ' + err.message });
  }
};

exports.getStudentDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findOne({
      $or: [{ userId: id }, { studentId: id }],
      role: 'student',
    }).lean();

    if (!user) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    const [profile, bpl, enrollments, attendance, progress, supportRequests, auditLogs] = await Promise.all([
      StudentProfile.findOne({ $or: [{ studentId: user.userId }, { studentId: user.studentId }] }).lean(),
      BplRecord.findOne({ $or: [{ studentId: user.userId }, { studentId: user.studentId }] }).lean(),
      Enrollment.find({ $or: [{ studentId: user.userId }, { studentId: user.studentId }] }).lean(),
      Attendance.find({ studentId: user.userId }).sort({ date: -1 }).limit(10).lean(),
      StudentProgress.findOne({ studentId: user.userId }).lean(),
      SupportRequest.find({ studentId: user.userId }).lean(),
      AuditLog.find({ resourceId: user.userId }).sort({ timestamp: -1 }).limit(10).lean(),
    ]);

    const classIds = enrollments.map((e) => e.classId);
    const classes = await Class.find({ id: { $in: classIds } }).lean();

    res.json({
      success: true,
      student: user,
      profile,
      bpl,
      enrollments: enrollments.map((e) => ({
        ...e,
        classDetails: classes.find((c) => c.id === e.classId) || null,
      })),
      attendance,
      progress,
      supportRequests,
      auditLogs,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch student details: ' + err.message });
  }
};

exports.createStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      institution,
      department,
      yearOfStudy,
      studentId,
      preferredLanguage,
      teachingLanguage,
      bio,
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Student name and email are mandatory.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ error: 'A user account with this email address already exists.' });
    }

    const genUserId = studentId ? studentId.trim() : `usr-student-${Date.now()}`;
    const hashedPassword = await hashPassword(password || 'password123');

    const newUser = await User.create({
      userId: genUserId,
      studentId: genUserId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: phone || '',
      role: 'student',
      status: 'active',
      verificationStatus: 'verified',
      institution: institution || 'Government College of Technology',
      department: department || 'B.E. Computer Science and Engineering',
      yearOfStudy: yearOfStudy || '1st Year',
      avatar: '/assets/student -icons.png.jpeg',
      registeredAt: new Date(),
    });

    await StudentProfile.create({
      studentId: genUserId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone || '',
      institution: institution || 'Government College of Technology',
      department: department || 'B.E. Computer Science and Engineering',
      academicYear: yearOfStudy || '1st Year',
      preferredLanguage: preferredLanguage || 'ta',
      teachingLanguage: teachingLanguage || 'en',
      bio: bio || 'Enrolled student at ELARIS inclusive education platform.',
    });

    await createAuditRecord(
      req.adminUser,
      'CREATE',
      'student',
      genUserId,
      'Direct student registration created by administrator.',
      null,
      { name: newUser.name, email: newUser.email, department: newUser.department }
    );

    res.status(201).json({
      success: true,
      message: `Student account for ${newUser.name} created successfully.`,
      student: newUser,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create student: ' + err.message });
  }
};

exports.updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!['active', 'suspended', 'pending', 'deactivated'].includes(status)) {
      return res.status(400).json({ error: 'Invalid student account status specified.' });
    }

    const user = await User.findOne({ $or: [{ userId: id }, { studentId: id }], role: 'student' });
    if (!user) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    const previousStatus = user.status;
    user.status = status;
    if (status === 'suspended') {
      user.suspensionReason = reason || 'Suspended by administrator.';
    } else {
      user.suspensionReason = '';
    }
    await user.save();

    await createAuditRecord(
      req.adminUser,
      'STATUS_CHANGE',
      'student',
      user.userId,
      reason || `Student account status updated to ${status}.`,
      { status: previousStatus },
      { status, suspensionReason: user.suspensionReason }
    );

    res.json({
      success: true,
      message: `Student ${user.name} status updated to ${status}.`,
      student: user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update student status: ' + err.message });
  }
};

exports.updateStudentVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { verificationStatus, reason } = req.body;

    if (!['verified', 'pending', 'rejected', 'more_information_required'].includes(verificationStatus)) {
      return res.status(400).json({ error: 'Invalid verification status.' });
    }

    const user = await User.findOne({ $or: [{ userId: id }, { studentId: id }], role: 'student' });
    if (!user) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    const previousVerification = user.verificationStatus;
    user.verificationStatus = verificationStatus;
    await user.save();

    await createAuditRecord(
      req.adminUser,
      'VERIFICATION_UPDATE',
      'student',
      user.userId,
      reason || `Verification status changed to ${verificationStatus}.`,
      { verificationStatus: previousVerification },
      { verificationStatus }
    );

    res.json({
      success: true,
      message: `Student verification set to ${verificationStatus}.`,
      student: user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update student verification: ' + err.message });
  }
};

exports.updateStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      phone,
      department,
      institution,
      yearOfStudy,
      preferredLanguage,
      teachingLanguage,
      bio,
    } = req.body;

    const user = await User.findOne({ $or: [{ userId: id }, { studentId: id }], role: 'student' });
    if (!user) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (department !== undefined) user.department = department;
    if (institution !== undefined) user.institution = institution;
    if (yearOfStudy !== undefined) user.yearOfStudy = yearOfStudy;
    await user.save();

    await StudentProfile.findOneAndUpdate(
      { $or: [{ studentId: user.userId }, { studentId: user.studentId }] },
      {
        $set: {
          name: user.name,
          phone: user.phone,
          department: user.department,
          institution: user.institution,
          academicYear: user.yearOfStudy,
          ...(preferredLanguage && { preferredLanguage }),
          ...(teachingLanguage && { teachingLanguage }),
          ...(bio !== undefined && { bio }),
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    await createAuditRecord(
      req.adminUser,
      'PROFILE_UPDATE',
      'student',
      user.userId,
      'Student profile details updated by administrator.',
      null,
      { name: user.name, department: user.department, institution: user.institution }
    );

    res.json({
      success: true,
      message: 'Student profile updated successfully.',
      student: user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update student profile: ' + err.message });
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findOne({ $or: [{ userId: id }, { studentId: id }], role: 'student' });
    if (!user) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    await User.deleteOne({ userId: user.userId });
    await StudentProfile.deleteOne({ studentId: user.userId });

    await createAuditRecord(
      req.adminUser,
      'DELETE',
      'student',
      user.userId,
      'Student record permanently removed by Primary Administrator.',
      { name: user.name, email: user.email },
      null
    );

    res.json({
      success: true,
      message: `Student account for ${user.name} removed successfully.`,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete student: ' + err.message });
  }
};

// 4. Teacher Management
exports.getTeachers = async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' }).sort({ registeredAt: -1 });
    res.json({ success: true, teachers });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teachers.' });
  }
};

// 5. Tutor Assignment Management
exports.getTutors = async (req, res) => {
  try {
    const { category, requestStatus, search } = req.query;

    const [tutors, rawPlatformTutors, allRequests] = await Promise.all([
      User.find({ role: 'tutor' }).sort({ registeredAt: -1 }),
      Tutor.find().sort({ rating: -1, name: 1 }),
      TutorRequest.find().sort({ createdAt: -1 }),
    ]);

    // Recalculate genuine active assignment counts & slots for each tutor
    const platformTutors = [];
    const seenIds = new Set();

    for (const t of rawPlatformTutors) {
      if (seenIds.has(t.id)) continue;
      seenIds.add(t.id);

      const tutorObj = t.toObject ? t.toObject() : t;

      const activePublic = allRequests.filter(
        (r) => r.tutorId === t.id && r.mentorshipType === 'PUBLIC' &&
          ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'].includes(r.status)
      ).length;
      tutorObj.currentAssignedCount = activePublic;

      const slots = Array.isArray(tutorObj.privateSlots) ? tutorObj.privateSlots : [];
      tutorObj.availableSlotsCount = slots.filter((s) => !s.isBooked).length;

      // Filter by category
      if (category === 'PUBLIC' && !tutorObj.offersPublicMentorship) continue;
      if (category === 'PRIVATE' && !tutorObj.offersPrivateMentorship) continue;
      if (category === 'AVAILABLE') {
        const hasPublicCap = tutorObj.offersPublicMentorship && tutorObj.currentAssignedCount < (tutorObj.publicCapacity || 5);
        const hasPrivateSlot = tutorObj.offersPrivateMentorship && tutorObj.availableSlotsCount > 0;
        if (!hasPublicCap && !hasPrivateSlot) continue;
      }
      if (category === 'FULLY_ASSIGNED') {
        const publicFull = tutorObj.offersPublicMentorship && tutorObj.currentAssignedCount >= (tutorObj.publicCapacity || 5);
        const privateFull = tutorObj.offersPrivateMentorship && tutorObj.availableSlotsCount === 0;
        if (!publicFull && !privateFull) continue;
      }

      platformTutors.push(tutorObj);
    }

    // Filter requests
    let requests = allRequests;
    if (requestStatus && requestStatus !== 'ALL') {
      requests = requests.filter((r) => r.status === requestStatus);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      requests = requests.filter(
        (r) =>
          (r.studentName && r.studentName.toLowerCase().includes(q)) ||
          (r.tutorName && r.tutorName.toLowerCase().includes(q)) ||
          (r.subject && r.subject.toLowerCase().includes(q)) ||
          (r.id && r.id.toLowerCase().includes(q))
      );
    }

    // Compute comprehensive statistics
    const stats = {
      totalVerified: rawPlatformTutors.filter((t) => t.isVerified).length,
      publicCount: rawPlatformTutors.filter((t) => t.offersPublicMentorship).length,
      privateCount: rawPlatformTutors.filter((t) => t.offersPrivateMentorship).length,
      availableCount: rawPlatformTutors.filter((t) => {
        const publicOpen = t.offersPublicMentorship && (t.currentAssignedCount || 0) < (t.publicCapacity || 5);
        const privateOpen = t.offersPrivateMentorship && (t.privateSlots || []).some((s) => !s.isBooked);
        return publicOpen || privateOpen;
      }).length,
      fullyAssignedCount: rawPlatformTutors.filter((t) => {
        const publicFull = t.offersPublicMentorship && (t.currentAssignedCount || 0) >= (t.publicCapacity || 5);
        const privateFull = t.offersPrivateMentorship && (t.privateSlots || []).length > 0 && !(t.privateSlots || []).some((s) => !s.isBooked);
        return publicFull || privateFull;
      }).length,
      pendingRequests: allRequests.filter((r) => r.status === 'Pending Approval').length,
      activeAssignments: allRequests.filter((r) =>
        ['Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'].includes(r.status)
      ).length,
      completedAssignments: allRequests.filter((r) => r.status === 'Completed').length,
    };

    res.json({ success: true, tutors, platformTutors, requests, stats });
  } catch (err) {
    console.error('Error fetching admin tutors:', err);
    res.status(500).json({ error: 'Failed to fetch tutors: ' + err.message });
  }
};

exports.updateTutorVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { isVerified, reason } = req.body;

    // Update in both Tutor and User collections if applicable
    await Tutor.updateOne({ id }, { $set: { isVerified } });
    await User.updateOne({ userId: id }, { $set: { verificationStatus: isVerified ? 'verified' : 'rejected' } });

    await createAuditRecord(
      req.adminUser,
      isVerified ? 'TUTOR_VERIFIED' : 'TUTOR_REJECTED',
      'Tutor',
      id,
      reason || (isVerified ? 'Credentials and teaching experience approved.' : 'Verification rejected.')
    );

    res.json({ success: true, message: isVerified ? 'Tutor successfully verified for student discovery!' : 'Tutor verification rejected.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tutor verification: ' + err.message });
  }
};

exports.updateTutorStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body; // 'active' | 'suspended' | 'inactive'

    const tutor = await Tutor.findOne({ id });
    if (!tutor) return res.status(404).json({ error: 'Tutor not found.' });

    tutor.status = status;
    tutor.updatedAt = new Date();
    await tutor.save();

    await createAuditRecord(
      req.adminUser,
      `TUTOR_STATUS_${status.toUpperCase()}`,
      'Tutor',
      id,
      reason || `Tutor profile status updated to ${status}.`
    );

    res.json({ success: true, message: `Tutor status set to ${status}.`, tutor });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tutor status: ' + err.message });
  }
};

exports.adminAssignTutor = async (req, res) => {
  try {
    const { studentId, tutorId, mentorshipType = 'PUBLIC', subject, slotId } = req.body;

    const student = await User.findOne({ userId: studentId });
    const tutor = await Tutor.findOne({ id: tutorId, isVerified: true });
    if (!tutor) return res.status(404).json({ error: 'Verified tutor not found.' });

    let slotDetails = { day: '', startTime: '', endTime: '' };
    if (mentorshipType === 'PRIVATE') {
      const slot = tutor.privateSlots.find((s) => s.slotId === slotId);
      if (!slot) return res.status(400).json({ error: 'Invalid or missing private slot.' });
      if (slot.isBooked) return res.status(400).json({ error: 'Slot is already booked.' });

      slotDetails = { day: slot.day, startTime: slot.startTime, endTime: slot.endTime };
      slot.isBooked = true;
      slot.bookedByStudentId = studentId;
      slot.bookedByStudentName = student?.name || 'Student';
    } else {
      if (tutor.currentAssignedCount >= (tutor.publicCapacity || 5)) {
        return res.status(400).json({ error: 'Tutor has reached public student capacity.' });
      }
      tutor.currentAssignedCount += 1;
    }

    const reqId = `tut-req-${Date.now()}`;
    if (mentorshipType === 'PRIVATE') {
      const slot = tutor.privateSlots.find((s) => s.slotId === slotId);
      if (slot) slot.bookedRequestId = reqId;
    }
    await tutor.save();

    const request = await TutorRequest.create({
      id: reqId,
      studentId,
      studentName: student?.name || 'Assigned Student',
      studentEmail: student?.email || '',
      tutorId: tutor.id,
      tutorName: tutor.name,
      mentorshipType,
      subject: subject || tutor.subject,
      reason: 'Direct institutional assignment by administrator',
      message: 'Student officially matched with institutional academic mentor.',
      selectedSlotId: slotId,
      selectedSlotDetails: slotDetails,
      status: 'Tutor Assigned',
      statusHistory: [
        {
          status: 'Tutor Assigned',
          updatedBy: req.adminUser ? req.adminUser.name : 'Administrator',
          note: 'Direct assignment by Academic Registry / Admin.',
          timestamp: new Date(),
        },
      ],
    });

    await createAuditRecord(
      req.adminUser,
      'TUTOR_ASSIGNMENT_CREATED',
      'TutorRequest',
      reqId,
      `Student ${student?.name} assigned to tutor ${tutor.name}.`
    );

    res.status(201).json({ success: true, message: 'Student successfully assigned to tutor.', request });
  } catch (err) {
    res.status(500).json({ error: 'Failed to assign tutor: ' + err.message });
  }
};

exports.adminCancelAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const request = await TutorRequest.findOne({ id });
    if (!request) return res.status(404).json({ error: 'Assignment record not found.' });

    request.status = 'Cancelled';
    request.statusHistory.push({
      status: 'Cancelled',
      updatedBy: req.adminUser ? req.adminUser.name : 'Administrator',
      note: 'Assignment revoked/cancelled by Academic Administrator.',
      timestamp: new Date(),
    });
    await request.save();

    // Release capacity/slot
    const tutor = await Tutor.findOne({ id: request.tutorId });
    if (tutor) {
      if (request.mentorshipType === 'PRIVATE' && request.selectedSlotId) {
        const slot = tutor.privateSlots.find((s) => s.slotId === request.selectedSlotId);
        if (slot) {
          slot.isBooked = false;
          slot.bookedByStudentId = null;
          slot.bookedByStudentName = null;
          slot.bookedRequestId = null;
        }
      } else if (request.mentorshipType === 'PUBLIC') {
        tutor.currentAssignedCount = Math.max(0, tutor.currentAssignedCount - 1);
      }
      await tutor.save();
    }

    await createAuditRecord(
      req.adminUser,
      'TUTOR_ASSIGNMENT_CANCELLED',
      'TutorRequest',
      id,
      `Assignment ${id} cancelled and capacity released.`
    );

    res.json({ success: true, message: 'Assignment successfully cancelled and capacity released.', request });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel assignment: ' + err.message });
  }
};

// 6. Mentor Management
exports.getMentors = async (req, res) => {
  try {
    const mentors = await User.find({ role: 'mentor' }).sort({ registeredAt: -1 });
    res.json({ success: true, mentors });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch mentors.' });
  }
};

// 7. Classroom Management
exports.getClassrooms = async (req, res) => {
  try {
    const [rawPublicClasses, rawPrivateClasses] = await Promise.all([
      Class.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 }),
      PrivateClassroom.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 }),
    ]);

    // Deduplicate public classes by unique ID
    const seenPublic = new Set();
    const publicClasses = [];
    for (const c of rawPublicClasses) {
      const cid = String(c.id || c._id);
      if (!seenPublic.has(cid)) {
        seenPublic.add(cid);
        publicClasses.push(c);
      }
    }

    // Deduplicate private classes by unique classId
    const seenPrivate = new Set();
    const privateClasses = [];
    for (const c of rawPrivateClasses) {
      const cid = String(c.classId || c.id || c._id);
      if (!seenPrivate.has(cid)) {
        seenPrivate.add(cid);
        privateClasses.push(c);
      }
    }

    res.json({ success: true, publicClasses, privateClasses });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch classrooms.' });
  }
};

exports.updateClassroomStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, type = 'public', reason } = req.body;

    if (type === 'public') {
      await Class.updateOne({ id }, { $set: { isDemoData: status === 'archived' } });
    } else {
      await PrivateClassroom.updateOne({ classId: id }, { $set: { status } });
    }

    await createAuditRecord(
      req.adminUser,
      `CLASSROOM_${status.toUpperCase()}`,
      'Classroom',
      id,
      reason || `Classroom status updated to ${status}.`
    );

    res.json({ success: true, message: `Classroom status updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update classroom status.' });
  }
};

// 8. Learning Resources
exports.getResources = async (req, res) => {
  try {
    const resources = await OfflineResource.find();
    res.json({ success: true, resources });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch learning resources.' });
  }
};

exports.createResource = async (req, res) => {
  try {
    const { title, subject, fileSize, resourceType, downloadUrl } = req.body;
    const newRes = await OfflineResource.create({
      id: `res-${Date.now()}`,
      title,
      subject,
      fileSize: fileSize || '10 MB',
      resourceType: resourceType || 'PDF',
      downloadUrl: downloadUrl || '/assets/learning-material.pdf',
      bplEligibleOnly: true,
    });

    await createAuditRecord(req.adminUser, 'RESOURCE_UPLOADED', 'OfflineResource', newRes.id, `Uploaded resource: ${title}`);
    res.json({ success: true, message: 'Learning resource published.', resource: newRes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create resource.' });
  }
};

exports.deleteResource = async (req, res) => {
  try {
    const { id } = req.params;
    await OfflineResource.deleteOne({ id });
    await createAuditRecord(req.adminUser, 'RESOURCE_DELETED', 'OfflineResource', id, 'Resource deleted by admin.');
    res.json({ success: true, message: 'Resource removed.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resource.' });
  }
};

// 9. Scholarship Management
exports.getScholarshipAnalytics = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAhead = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [
      totalCount,
      verifiedCount,
      openCount,
      expiringSoonCount,
      trackerCount,
      sectorBreakdown,
      categoryBreakdown,
    ] = await Promise.all([
      Scholarship.countDocuments(),
      Scholarship.countDocuments({ isVerified: true }),
      Scholarship.countDocuments({ applicationStatus: 'Open' }),
      Scholarship.countDocuments({
        deadline: { $gte: today, $lte: thirtyDaysAhead },
      }),
      ScholarshipTracker.countDocuments(),
      Scholarship.aggregate([
        { $group: { _id: '$sector', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Scholarship.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      analytics: {
        totalScholarships: totalCount,
        verifiedScholarships: verifiedCount,
        openScholarships: openCount,
        expiringSoon: expiringSoonCount,
        studentTrackersActive: trackerCount,
        sectors: sectorBreakdown.map((s) => ({ name: s._id || 'Other', count: s.count })),
        categories: categoryBreakdown.map((c) => ({ name: c._id || 'General', count: c.count })),
      },
    });
  } catch (err) {
    console.error('getScholarshipAnalytics error:', err);
    res.status(500).json({ error: 'Failed to fetch scholarship analytics.' });
  }
};

exports.getScholarships = async (req, res) => {
  try {
    const { search, category, sector, isVerified, page, limit } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { provider: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { eligibleDepartments: { $elemMatch: { $regex: q, $options: 'i' } } },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (sector && sector !== 'All') {
      filter.sector = sector;
    }
    if (isVerified !== undefined && isVerified !== '') {
      filter.isVerified = isVerified === 'true' || isVerified === true;
    }

    const pageNum = parseInt(page, 10) || 1;
    const pageSize = limit ? parseInt(limit, 10) : 50;

    const [total, scholarships] = await Promise.all([
      Scholarship.countDocuments(filter),
      Scholarship.find(filter)
        .sort({ deadline: 1, createdAt: -1 })
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize),
    ]);

    res.json({
      success: true,
      scholarships,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scholarships.' });
  }
};

exports.importScholarships = async (req, res) => {
  try {
    const { scholarships: rawItems } = req.body;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return res.status(400).json({ error: 'Please provide a valid array of scholarship records.' });
    }

    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i];
      if (!item.title || !item.provider) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Missing title or provider.`);
        continue;
      }

      const existing = await Scholarship.findOne({
        title: item.title.trim(),
        provider: item.provider.trim(),
      });

      const parsedAmount = typeof item.amount === 'number' ? `₹${item.amount.toLocaleString('en-IN')}` : (item.amount || '₹50,000 / year');
      const amountVal = item.amountValue || (parseInt(String(parsedAmount).replace(/[^\d]/g, ''), 10) || 50000);

      const schData = {
        title: item.title.trim(),
        provider: item.provider.trim(),
        category: item.category || 'Government',
        sector: item.sector || (item.category === 'Central Government' ? 'Central Govt' : 'Corporate'),
        description: item.description || `Official educational scholarship opportunity offered by ${item.provider}.`,
        amount: parsedAmount,
        amountValue: amountVal,
        deadline: item.deadline || '2026-12-31',
        officialUrl: item.officialUrl || item.officialApplicationUrl || 'https://scholarships.gov.in',
        officialApplicationUrl: item.officialApplicationUrl || item.officialUrl || 'https://scholarships.gov.in',
        educationLevels: Array.isArray(item.educationLevels) ? item.educationLevels : ['Undergraduate', 'Postgraduate'],
        eligibleDepartments: Array.isArray(item.eligibleDepartments) ? item.eligibleDepartments : ['All Departments'],
        eligibleYears: Array.isArray(item.eligibleYears) ? item.eligibleYears : ['All Years'],
        eligibleStates: Array.isArray(item.eligibleStates) ? item.eligibleStates : ['All India'],
        eligibilityCriteria: Array.isArray(item.eligibilityCriteria) ? item.eligibilityCriteria : ['Minimum 60% in qualifying examination', 'Enrolled in full-time recognized degree/diploma'],
        requiredDocuments: Array.isArray(item.requiredDocuments) ? item.requiredDocuments : ['Aadhaar Card', 'College ID Card', 'Marksheet', 'Income Certificate'],
        maximumFamilyIncome: item.maximumFamilyIncome || 250000,
        minimumMarks: item.minimumMarks || 60,
        applicationStatus: item.applicationStatus || 'Open',
        verificationStatus: 'VERIFIED',
        isVerified: true,
        lastVerifiedDate: new Date().toISOString().split('T')[0],
      };

      if (existing) {
        Object.assign(existing, schData);
        await existing.save();
        updatedCount++;
      } else {
        const id = `sch-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        await Scholarship.create({
          id,
          scholarshipId: id,
          ...schData,
        });
        importedCount++;
      }
    }

    await createAuditRecord(
      req.adminUser,
      'SCHOLARSHIPS_BULK_IMPORTED',
      'Scholarship',
      `bulk-${Date.now()}`,
      `Imported ${importedCount} new scholarships, updated ${updatedCount}, skipped ${skippedCount}`
    );

    res.json({
      success: true,
      message: `Bulk import completed! ${importedCount} new schemes added, ${updatedCount} updated.`,
      importedCount,
      updatedCount,
      skippedCount,
      errors: errors.slice(0, 5),
    });
  } catch (err) {
    console.error('importScholarships error:', err);
    res.status(500).json({ error: 'Failed to process bulk scholarship import.' });
  }
};

exports.createScholarship = async (req, res) => {
  try {
    const {
      title,
      provider,
      description,
      category,
      sector,
      amount,
      amountValue,
      deadline,
      officialUrl,
      educationLevels,
      eligibleDepartments,
      eligibleYears,
      eligibleStates,
      eligibilityCriteria,
      requiredDocuments,
      maximumFamilyIncome,
      minimumMarks,
    } = req.body;

    const id = `sch-${Date.now()}`;
    const sch = await Scholarship.create({
      id,
      scholarshipId: id,
      title,
      provider,
      description,
      category: category || 'Government',
      sector: sector || 'Central Govt',
      amount: amount || '₹50,000 / year',
      amountValue: amountValue || (parseInt(String(amount).replace(/[^\d]/g, ''), 10) || 50000),
      deadline: deadline || '2026-12-31',
      officialUrl: officialUrl || 'https://scholarships.gov.in',
      officialApplicationUrl: officialUrl || 'https://scholarships.gov.in',
      educationLevels: educationLevels || ['Undergraduate'],
      eligibleDepartments: eligibleDepartments || ['All Departments'],
      eligibleYears: eligibleYears || ['All Years'],
      eligibleStates: eligibleStates || ['All India'],
      eligibilityCriteria: eligibilityCriteria || ['Enrolled in recognized undergraduate programme'],
      requiredDocuments: requiredDocuments || ['Aadhaar Card', 'Income Certificate', 'Academic Marksheet'],
      maximumFamilyIncome: maximumFamilyIncome || 250000,
      minimumMarks: minimumMarks || 60,
      applicationStatus: 'Open',
      verificationStatus: 'VERIFIED',
      isVerified: true,
      lastVerifiedDate: new Date().toISOString().split('T')[0],
    });

    await createAuditRecord(req.adminUser, 'SCHOLARSHIP_CREATED', 'Scholarship', sch.id, `Created scholarship: ${title}`);
    res.json({ success: true, message: 'Scholarship created successfully.', scholarship: sch });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create scholarship.' });
  }
};

exports.updateScholarship = async (req, res) => {
  try {
    const { id } = req.params;
    const scholarship = await Scholarship.findOneAndUpdate(
      { $or: [{ id }, { scholarshipId: id }] },
      { ...req.body },
      { new: true }
    );
    if (!scholarship) return res.status(404).json({ error: 'Scholarship scheme not found.' });

    await createAuditRecord(req.adminUser, 'SCHOLARSHIP_UPDATED', 'Scholarship', id, `Updated details for ${scholarship.title}`);
    res.json({ success: true, message: 'Scholarship updated.', scholarship });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update scholarship.' });
  }
};

exports.deleteScholarship = async (req, res) => {
  try {
    const { id } = req.params;
    const scholarship = await Scholarship.findOneAndDelete({ $or: [{ id }, { scholarshipId: id }] });
    if (!scholarship) return res.status(404).json({ error: 'Scholarship not found.' });

    await createAuditRecord(req.adminUser, 'SCHOLARSHIP_DELETED', 'Scholarship', id, `Deleted scholarship scheme: ${scholarship.title}`);
    res.json({ success: true, message: 'Scholarship scheme deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete scholarship.' });
  }
};

exports.updateScholarshipVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { isVerified, reason } = req.body;

    const scholarship = await Scholarship.findOne({ $or: [{ id }, { scholarshipId: id }] });
    if (!scholarship) return res.status(404).json({ error: 'Scholarship not found.' });

    scholarship.isVerified = isVerified;
    scholarship.verificationStatus = isVerified ? 'VERIFIED' : 'UNDER_REVIEW';
    scholarship.lastVerifiedDate = new Date().toISOString().split('T')[0];
    await scholarship.save();

    await createAuditRecord(
      req.adminUser,
      isVerified ? 'SCHOLARSHIP_VERIFIED' : 'SCHOLARSHIP_UNVERIFIED',
      'Scholarship',
      id,
      reason || `Scholarship verification status changed to ${isVerified}.`
    );

    res.json({ success: true, message: 'Scholarship verification updated.', scholarship });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify scholarship.' });
  }
};

// 10. BPL Verification Management
exports.getBplApplications = async (req, res) => {
  try {
    const { status, department, academicYear, q } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      if (status === 'approved' || status === 'verified') {
        filter.status = { $in: ['verified', 'approved'] };
      } else {
        filter.status = status;
      }
    }

    if (department && department !== 'all') {
      filter.department = new RegExp(department, 'i');
    }

    if (academicYear && academicYear !== 'all') {
      filter.academicYear = new RegExp(academicYear, 'i');
    }

    if (q) {
      filter.$or = [
        { studentName: new RegExp(q, 'i') },
        { studentId: new RegExp(q, 'i') },
        { applicationId: new RegExp(q, 'i') },
        { bplCardNumber: new RegExp(q, 'i') },
      ];
    }

    const applications = await BplRecord.find(filter).sort({ submittedAt: -1, uploadedAt: -1 });

    // Dynamic stats
    const allRecords = await BplRecord.find({});
    const stats = {
      total: allRecords.length,
      pending: allRecords.filter((r) => r.status === 'pending').length,
      under_review: allRecords.filter((r) => r.status === 'under_review').length,
      approved: allRecords.filter((r) => r.status === 'verified' || r.status === 'approved' || r.isVerified).length,
      rejected: allRecords.filter((r) => r.status === 'rejected').length,
      more_info: allRecords.filter((r) => r.status === 'more_information_required').length,
    };

    res.json({ success: true, applications, stats });
  } catch (err) {
    console.error('[Admin BPL Error]:', err);
    res.status(500).json({ error: 'Failed to fetch BPL applications.' });
  }
};

exports.getBplApplicationById = async (req, res) => {
  try {
    const { id } = req.params;
    const mongoose = require('mongoose');
    let query = { applicationId: id };
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { $or: [{ _id: id }, { applicationId: id }, { studentId: id }] };
    } else {
      query = { $or: [{ applicationId: id }, { studentId: id }] };
    }

    const application = await BplRecord.findOne(query);
    if (!application) {
      return res.status(404).json({ error: 'BPL Application record not found.' });
    }

    res.json({ success: true, application });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve application details.' });
  }
};

exports.approveBplApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body || {};
    const mongoose = require('mongoose');
    let query = { applicationId: id };
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { $or: [{ _id: id }, { applicationId: id }, { studentId: id }] };
    } else {
      query = { $or: [{ applicationId: id }, { studentId: id }] };
    }

    const record = await BplRecord.findOne(query);
    if (!record) return res.status(404).json({ error: 'BPL Application not found.' });

    const prevStatus = record.status;
    record.status = 'verified';
    record.isVerified = true;
    record.rationCardVerified = true;
    record.incomeVerified = true;
    record.completedSteps = [1, 2, 3];
    record.verificationNotes = notes || record.verificationNotes || 'Approved by institution administration.';
    record.verifiedBy = req.adminUser?.adminId || 'ADM-OFFICIAL';
    record.verifiedByName = req.adminUser?.name || 'Academic Administrator';
    record.verifiedAt = new Date();
    await record.save();

    await createAuditRecord(
      req.adminUser,
      'BPL_APPLICATION_APPROVED',
      'BplRecord',
      record.studentId,
      notes || 'BPL Free Access application verified and approved.',
      prevStatus,
      'verified'
    );

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: record.studentId,
      title: 'BPL Free Access Verified Successfully! ✓',
      message: 'Your BPL eligibility application has been approved. Your eligible educational benefits are now activated.',
      type: 'system',
      link: '/student/dashboard',
    });

    res.json({ success: true, message: 'Application approved successfully.', record });
  } catch (err) {
    console.error('[Admin BPL Approve Error]:', err);
    res.status(500).json({ error: 'Failed to approve application.' });
  }
};

exports.rejectBplApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, notes } = req.body || {};

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A specific rejection reason is required.' });
    }

    const mongoose = require('mongoose');
    let query = { applicationId: id };
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { $or: [{ _id: id }, { applicationId: id }, { studentId: id }] };
    } else {
      query = { $or: [{ applicationId: id }, { studentId: id }] };
    }

    const record = await BplRecord.findOne(query);
    if (!record) return res.status(404).json({ error: 'BPL Application not found.' });

    const prevStatus = record.status;
    record.status = 'rejected';
    record.isVerified = false;
    record.rationCardVerified = false;
    record.incomeVerified = false;
    record.rejectionReason = reason;
    record.verificationNotes = notes || reason;
    record.verifiedBy = req.adminUser?.adminId || 'ADM-OFFICIAL';
    record.verifiedByName = req.adminUser?.name || 'Academic Administrator';
    record.verifiedAt = new Date();
    await record.save();

    await createAuditRecord(
      req.adminUser,
      'BPL_APPLICATION_REJECTED',
      'BplRecord',
      record.studentId,
      `Rejected. Reason: ${reason}`,
      prevStatus,
      'rejected'
    );

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: record.studentId,
      title: 'BPL Application Update: Rejected',
      message: `Your BPL verification was not approved. Reason: ${reason}. You may resubmit corrected documents.`,
      type: 'system',
      link: '/student/dashboard',
    });

    res.json({ success: true, message: 'Application rejected.', record });
  } catch (err) {
    console.error('[Admin BPL Reject Error]:', err);
    res.status(500).json({ error: 'Failed to reject application.' });
  }
};

exports.requestResubmissionBplApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { requestedDocuments, notes } = req.body || {};

    const mongoose = require('mongoose');
    let query = { applicationId: id };
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { $or: [{ _id: id }, { applicationId: id }, { studentId: id }] };
    } else {
      query = { $or: [{ applicationId: id }, { studentId: id }] };
    }

    const record = await BplRecord.findOne(query);
    if (!record) return res.status(404).json({ error: 'BPL Application not found.' });

    const prevStatus = record.status;
    record.status = 'more_information_required';
    record.requestedDocuments = requestedDocuments || 'Clearer scan of Ration Card / Income Certificate required.';
    record.verificationNotes = notes || 'Resubmission requested by admin.';
    record.verifiedBy = req.adminUser?.adminId || 'ADM-OFFICIAL';
    record.verifiedByName = req.adminUser?.name || 'Academic Administrator';
    record.verifiedAt = new Date();
    await record.save();

    await createAuditRecord(
      req.adminUser,
      'BPL_RESUBMISSION_REQUESTED',
      'BplRecord',
      record.studentId,
      `Requested documents: ${record.requestedDocuments}`,
      prevStatus,
      'more_information_required'
    );

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: record.studentId,
      title: 'Action Required: Resubmit BPL Documents',
      message: `Please upload corrected documents: ${record.requestedDocuments}`,
      type: 'system',
      link: '/student/dashboard',
    });

    res.json({ success: true, message: 'Resubmission request sent to student.', record });
  } catch (err) {
    console.error('[Admin BPL Resubmission Error]:', err);
    res.status(500).json({ error: 'Failed to request resubmission.' });
  }
};

exports.reviewBplApplication = async (req, res) => {
  try {
    const { id } = req.params; // studentId or _id or applicationId
    const { status, reason, notes, annualIncome, requestedDocuments } = req.body;

    const mongoose = require('mongoose');
    let query = { studentId: id };
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { $or: [{ studentId: id }, { _id: id }, { applicationId: id }] };
    } else {
      query = { $or: [{ studentId: id }, { applicationId: id }] };
    }
    const record = await BplRecord.findOne(query);
    if (!record) return res.status(404).json({ error: 'BPL Application record not found.' });

    const prevStatus = record.status;
    record.status = status;
    const isApp = status === 'verified' || status === 'approved';
    record.isVerified = isApp;
    record.rationCardVerified = isApp;
    record.incomeVerified = isApp;
    record.verifiedAt = new Date();
    if (reason) record.rejectionReason = reason;
    if (notes) record.verificationNotes = notes;
    if (requestedDocuments) record.requestedDocuments = requestedDocuments;
    if (annualIncome !== undefined) {
      record.annualIncome = annualIncome;
      record.annualFamilyIncome = annualIncome;
    }
    await record.save();

    await createAuditRecord(
      req.adminUser,
      `BPL_APPLICATION_${status.toUpperCase()}`,
      'BplRecord',
      record.studentId,
      reason || notes || `BPL Application reviewed and updated to ${status}.`,
      prevStatus,
      status
    );

    // Notify the student
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: record.studentId,
      title: isApp ? 'BPL Free Access Verified ✓' : 'BPL Application Status Update',
      message: isApp
        ? 'Congratulations! Your BPL Free Access application has been approved. 100% free digital library and classrooms active.'
        : `Your BPL verification status was set to ${status}. ${reason ? `Reason: ${reason}` : ''}`,
      type: 'system',
      link: '/student/dashboard',
    });

    res.json({ success: true, message: `BPL status successfully set to ${status}.`, record });
  } catch (err) {
    res.status(500).json({ error: 'Failed to review BPL application.' });
  }
};

// 11. Support Programmes & Requests
exports.getSupportProgrammes = async (req, res) => {
  try {
    const [programmes, requests] = await Promise.all([
      SupportProgramme.find(),
      SupportRequest.find().sort({ submittedAt: -1 }),
    ]);
    res.json({ success: true, programmes, requests });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch support schemes.' });
  }
};

exports.updateSupportRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const request = await SupportRequest.findOne({ id });
    if (!request) return res.status(404).json({ error: 'Support request not found.' });

    request.status = status;
    if (notes) request.notes = notes;
    request.updatedAt = new Date();
    await request.save();

    await createAuditRecord(req.adminUser, `SUPPORT_REQ_${status.toUpperCase()}`, 'SupportRequest', id, notes || `Status updated to ${status}.`);
    res.json({ success: true, message: `Support request updated to ${status}.`, request });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update support request.' });
  }
};

// 12. Attendance Management & Correction
exports.getAttendanceRecords = async (req, res) => {
  try {
    const records = await Attendance.find().sort({ date: -1 });
    res.json({ success: true, records });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch attendance records.' });
  }
};

exports.correctAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;
    if (!status || !reason) return res.status(400).json({ error: 'Updated status and correction reason are required.' });

    const record = await Attendance.findOne({ id });
    if (!record) return res.status(404).json({ error: 'Attendance record not found.' });

    const prevStatus = record.status;
    record.status = status;
    record.verifiedBy = `Admin Correction (${req.adminUser?.name || 'Administrator'})`;
    await record.save();

    await createAuditRecord(
      req.adminUser,
      'ATTENDANCE_CORRECTION',
      'Attendance',
      id,
      reason,
      prevStatus,
      status
    );

    res.json({ success: true, message: 'Attendance record corrected with audit log.', record });
  } catch (err) {
    res.status(500).json({ error: 'Failed to correct attendance.' });
  }
};

// 13. Assessment Management
exports.getAssessments = async (req, res) => {
  try {
    const [assessments, submissions] = await Promise.all([
      Assessment.find(),
      AssessmentSubmission.find().sort({ submittedAt: -1 }),
    ]);
    res.json({ success: true, assessments, submissions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch assessments.' });
  }
};

// 14. Safety & Content Moderation
exports.getSafetyReports = async (req, res) => {
  try {
    const rawReports = await SafetyReport.find().sort({ createdAt: -1 });
    const reports = rawReports.map((r) => {
      const doc = r.toObject();
      if (doc.isAnonymous) {
        doc.studentId = 'ANONYMOUS (Confidential)';
        doc.studentName = 'Anonymous Student (Identity Protected)';
      }
      return doc;
    });
    res.json({ success: true, reports });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch safety reports.' });
  }
};

exports.updateSafetyReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes, assignedTo, resolutionSummary, actionNote } = req.body;

    const report = await SafetyReport.findOne({ id });
    if (!report) return res.status(404).json({ error: 'Safety report not found.' });

    if (status) report.status = status;
    if (adminNotes) report.adminNotes = adminNotes;
    if (assignedTo) report.assignedTo = assignedTo;
    if (resolutionSummary) report.resolutionSummary = resolutionSummary;
    if (actionNote) {
      report.actionNotes = report.actionNotes || [];
      report.actionNotes.push({
        note: actionNote,
        recordedBy: req.adminUser?.name || 'Safety Officer',
        recordedAt: new Date(),
      });
    }
    report.updatedAt = new Date();
    await report.save();

    await createAuditRecord(req.adminUser, `SAFETY_REPORT_${(status || 'UPDATED').toUpperCase()}`, 'SafetyReport', id, adminNotes || `Status updated to ${status}.`);
    res.json({ success: true, message: `Safety report updated to ${status || 'new status'}.`, report });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update safety report.' });
  }
};

// 15. Student Safety & Anonymous Reports Moderation Desk
exports.getAnonymousMessages = async (req, res) => {
  try {
    const { category, priority, status, search } = req.query;
    const filter = {};

    if (category && category !== 'ALL') filter.category = category;
    if (priority && priority !== 'ALL') filter.priority = priority;
    if (status && status !== 'ALL') filter.status = status;

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { referenceId: new RegExp(q, 'i') },
        { category: new RegExp(q, 'i') },
        { content: new RegExp(q, 'i') },
        { classroom: new RegExp(q, 'i') },
        { assignedTo: new RegExp(q, 'i') },
        { assignedMentor: new RegExp(q, 'i') },
      ];
    }

    // Sort: Critical & unacknowledged first, then newest
    const messages = await AnonymousMessage.find(filter).sort({
      isEmergency: -1,
      isAcknowledged: 1,
      createdAt: -1,
    });

    res.json({ success: true, messages, reports: messages });
  } catch (err) {
    console.error('Error in getAnonymousMessages:', err);
    res.status(500).json({ error: 'Failed to fetch anonymous messages: ' + err.message });
  }
};

exports.getAnonymousMessageById = async (req, res) => {
  try {
    const { id } = req.params;
    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch report details: ' + err.message });
  }
};

exports.getLiveEmergencyAlerts = async (req, res) => {
  try {
    const emergencies = await AnonymousMessage.find({
      $or: [{ isEmergency: true }, { priority: 'Critical' }],
      status: { $nin: ['Resolved', 'Closed'] },
    }).sort({ isAcknowledged: 1, createdAt: -1 });

    const now = Date.now();
    const formatted = emergencies.map((e) => {
      const elapsedSeconds = Math.floor((now - new Date(e.responseTimerStart || e.createdAt).getTime()) / 1000);
      return {
        ...e.toObject(),
        elapsedSeconds,
        elapsedMinutes: Math.floor(elapsedSeconds / 60),
      };
    });

    res.json({
      success: true,
      count: formatted.length,
      unacknowledgedCount: formatted.filter((e) => !e.isAcknowledged).length,
      alerts: formatted,
    });
  } catch (err) {
    console.error('Error in getLiveEmergencyAlerts:', err);
    res.status(500).json({ error: 'Failed to fetch live emergency alerts.' });
  }
};

exports.acknowledgeEmergencyAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const adminName = req.adminUser ? req.adminUser.name : 'Authorized Safety Admin';

    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    report.isAcknowledged = true;
    report.acknowledgedAt = new Date();
    report.acknowledgedBy = adminName;
    if (report.status === 'New Report') {
      report.status = 'Under Review';
    }
    report.actionHistory.push({
      action: 'Emergency Alert Acknowledged',
      performedBy: adminName,
      notes: 'Immediate triage initiated by safeguarding administrator',
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    await createAuditRecord(req.adminUser, 'EMERGENCY_ALERT_ACKNOWLEDGED', 'AnonymousMessage', report.id, 'Safeguarding officer acknowledged alert.');

    res.json({
      success: true,
      message: 'Emergency alert acknowledged. Timer logged.',
      report,
    });
  } catch (err) {
    console.error('Error in acknowledgeEmergencyAlert:', err);
    res.status(500).json({ error: 'Failed to acknowledge emergency alert.' });
  }
};

exports.assignAnonymousReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { mentorName, mentorId, notes } = req.body;
    const adminName = req.adminUser ? req.adminUser.name : 'Authorized Admin';

    if (!mentorName) return res.status(400).json({ error: 'Mentor or officer name is required.' });

    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    report.assignedMentor = mentorName;
    report.assignedMentorId = mentorId || '';
    report.assignedTo = mentorName;
    report.status = 'Assigned to Mentor';
    report.actionHistory.push({
      action: 'Assigned to Mentor/Officer',
      performedBy: adminName,
      notes: `Case delegated to ${mentorName}${notes ? ': ' + notes : ''}`,
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    await createAuditRecord(req.adminUser, 'ANONYMOUS_REPORT_ASSIGNED', 'AnonymousMessage', report.id, `Case delegated to ${mentorName}.`);

    res.json({
      success: true,
      message: `Report successfully assigned to ${mentorName}.`,
      report,
    });
  } catch (err) {
    console.error('Error in assignAnonymousReport:', err);
    res.status(500).json({ error: 'Failed to assign report.' });
  }
};

exports.replyAnonymousMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { mentorResponse, replyText, markStatus } = req.body;
    const messageContent = replyText || mentorResponse;

    if (!messageContent || !messageContent.trim()) {
      return res.status(400).json({ error: 'Reply text is required.' });
    }

    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    const responderName = req.adminUser ? req.adminUser.name : 'Child Protection Mentor';
    const responderRole = req.adminUser?.role === 'mentor' ? 'mentor' : 'admin';

    const newMsg = {
      id: `msg-${Date.now()}`,
      senderRole: responderRole,
      senderName: responderName,
      text: messageContent.trim(),
      timestamp: new Date(),
    };

    report.messages.push(newMsg);
    report.mentorResponse = messageContent.trim();
    report.status = markStatus || 'Awaiting Student Follow-up';
    report.actionHistory.push({
      action: 'Confidential Mentor Response Sent',
      performedBy: responderName,
      notes: 'Response delivered to student confidential thread',
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    await createAuditRecord(req.adminUser, 'ANONYMOUS_MESSAGE_ANSWERED', 'AnonymousMessage', report.id, 'Response sent to confidential thread.');

    res.json({
      success: true,
      message: 'Confidential response dispatched to student channel.',
      report,
      newMessage: newMsg,
    });
  } catch (err) {
    console.error('Error in replyAnonymousMessage:', err);
    res.status(500).json({ error: 'Failed to reply to anonymous message.' });
  }
};

exports.addReportInternalNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;
    const recorderName = req.adminUser ? req.adminUser.name : 'Safeguarding Officer';

    if (!note || !note.trim()) return res.status(400).json({ error: 'Note text is required.' });

    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    const noteObj = {
      note: note.trim(),
      recordedBy: recorderName,
      recordedAt: new Date(),
    };

    report.internalNotes.push(noteObj);
    report.actionHistory.push({
      action: 'Internal Action Note Logged',
      performedBy: recorderName,
      notes: note.trim(),
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    res.json({
      success: true,
      message: 'Internal action note logged to audit trail.',
      note: noteObj,
      report,
    });
  } catch (err) {
    console.error('Error in addReportInternalNote:', err);
    res.status(500).json({ error: 'Failed to add internal note.' });
  }
};

exports.escalateAnonymousReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { escalateTo, reason } = req.body;
    const adminName = req.adminUser ? req.adminUser.name : 'Authorized Admin';

    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    report.escalationLevel = (report.escalationLevel || 0) + 1;
    report.escalatedTo = escalateTo || 'Senior Safeguarding Director';
    report.escalatedAt = new Date();
    report.priority = 'Critical';
    report.isEmergency = true;
    report.status = 'Action in Progress';
    report.actionHistory.push({
      action: `Escalated to Level ${report.escalationLevel}`,
      performedBy: adminName,
      notes: `Escalated to ${report.escalatedTo}${reason ? ': ' + reason : ''}`,
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    await createAuditRecord(req.adminUser, 'ANONYMOUS_REPORT_ESCALATED', 'AnonymousMessage', report.id, `Escalated to ${report.escalatedTo}`);

    res.json({
      success: true,
      message: `Report escalated to ${report.escalatedTo}. Priority raised to Critical.`,
      report,
    });
  } catch (err) {
    console.error('Error in escalateAnonymousReport:', err);
    res.status(500).json({ error: 'Failed to escalate report.' });
  }
};

exports.resolveAnonymousReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionSummary, finalStatus } = req.body;
    const adminName = req.adminUser ? req.adminUser.name : 'Authorized Admin';

    if (!resolutionSummary || !resolutionSummary.trim()) {
      return res.status(400).json({ error: 'Mandatory resolution summary is required to close/resolve safety cases.' });
    }

    const report = await AnonymousMessage.findOne({ $or: [{ id }, { referenceId: id }] });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    report.status = finalStatus || 'Resolved';
    report.resolutionSummary = resolutionSummary.trim();
    report.resolvedAt = new Date();
    report.resolvedBy = adminName;
    report.actionHistory.push({
      action: `Report Marked as ${report.status}`,
      performedBy: adminName,
      notes: resolutionSummary.trim(),
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    await createAuditRecord(req.adminUser, 'ANONYMOUS_REPORT_RESOLVED', 'AnonymousMessage', report.id, resolutionSummary.trim());

    res.json({
      success: true,
      message: `Report successfully marked as ${report.status}.`,
      report,
    });
  } catch (err) {
    console.error('Error in resolveAnonymousReport:', err);
    res.status(500).json({ error: 'Failed to resolve report.' });
  }
};

// 16. Certificates
exports.getCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find().sort({ issueDate: -1 });
    res.json({ success: true, certificates });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch certificates.' });
  }
};

exports.revokeCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: 'Mandatory revocation reason is required.' });

    const cert = await Certificate.findOne({ id });
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });

    cert.verified = false;
    await cert.save();

    await createAuditRecord(req.adminUser, 'CERTIFICATE_REVOKED', 'Certificate', id, reason);
    res.json({ success: true, message: 'Certificate has been revoked.', certificate: cert });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke certificate.' });
  }
};

// 17. AI Services Monitoring
exports.getAiServicesHealth = async (req, res) => {
  try {
    const { checkGeminiHealth } = require('../utils/geminiAi');
    const liveHealth = await checkGeminiHealth();
    let services = await AiHealthCheck.find();
    if (services.length === 0) {
      const created = await AiHealthCheck.create({
        serviceId: 'srv-gemini-core',
        serviceName: 'Google Gemini Generative AI (Live)',
        description: 'Undergraduate engineering tutor, textbook comprehension, and assistive learning.',
        status: liveHealth.status,
        modelName: liveHealth.modelName || 'Gemini 3.5 Flash Lite',
        latencyMs: liveHealth.latencyMs || 190,
        requestCount: 3420,
        errorCount: 0,
        lastCheck: new Date(),
        endpointUrl: 'https://generativelanguage.googleapis.com',
      });
      services = [created];
    } else {
      services = services.map((s) => ({
        ...s.toObject(),
        status: liveHealth.status,
        latencyMs: liveHealth.latencyMs || s.latencyMs,
        modelName: liveHealth.modelName || s.modelName,
        lastCheck: new Date(),
      }));
    }
    res.json({ success: true, services, liveHealth });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch AI health checks: ' + err.message });
  }
};

// 18. Notifications & Platform Announcements
exports.getAnnouncements = async (req, res) => {
  try {
    const announcements = await Notification.find({ type: 'system' }).sort({ createdAt: -1 });
    res.json({ success: true, announcements });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch announcements.' });
  }
};

exports.broadcastAnnouncement = async (req, res) => {
  try {
    const { title, message, targetRole = 'all' } = req.body;
    if (!title || !message) return res.status(400).json({ error: 'Title and message are required.' });

    // Target users
    const query = targetRole === 'all' ? {} : { role: targetRole };
    const recipients = await User.find(query).select('userId');

    const notifDocs = recipients.map((u) => ({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId: u.userId,
      title,
      message,
      type: 'system',
      read: false,
      createdAt: new Date(),
    }));

    if (notifDocs.length > 0) {
      await Notification.insertMany(notifDocs);
    }

    await createAuditRecord(
      req.adminUser,
      'ANNOUNCEMENT_BROADCAST',
      'Notification',
      'all',
      `Broadcast announcement "${title}" to ${recipients.length} recipients (Role: ${targetRole})`
    );

    res.json({ success: true, message: `Announcement broadcast to ${recipients.length} users.`, count: recipients.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to broadcast announcement.' });
  }
};

// 19. Audit Logs
exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(100);
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch audit logs.' });
  }
};

// 20. System Settings
exports.getSystemSettings = async (req, res) => {
  try {
    let settings = await SystemSetting.findOne({ key: 'platform_config' });
    if (!settings) settings = await SystemSetting.create({ key: 'platform_config' });
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch system settings.' });
  }
};

exports.updateSystemSettings = async (req, res) => {
  try {
    let settings = await SystemSetting.findOne({ key: 'platform_config' });
    if (!settings) settings = new SystemSetting({ key: 'platform_config' });

    const fields = ['platformName', 'tagline', 'maintenanceMode', 'publicRegistrationEnabled', 'maxUploadSizeBytes', 'bplMaxAnnualIncome', 'aiLiveLingoEnabled', 'notificationsEnabled'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) settings[f] = req.body[f];
    });

    settings.updatedBy = req.adminUser?.name || 'Primary Administrator';
    settings.updatedAt = new Date();
    await settings.save();

    await createAuditRecord(req.adminUser, 'SYSTEM_SETTINGS_UPDATED', 'SystemSetting', 'platform_config', 'System platform settings updated.');
    res.json({ success: true, message: 'Platform settings saved.', settings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update system settings.' });
  }
};

// 21. Mentor Verification
exports.updateMentorVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { verificationStatus, reason } = req.body;
    const mentor = await User.findOne({ userId: id, role: 'mentor' });
    if (!mentor) return res.status(404).json({ error: 'Mentor not found.' });

    const prevVerif = mentor.verificationStatus;
    mentor.verificationStatus = verificationStatus;
    if (verificationStatus === 'verified') mentor.status = 'active';
    await mentor.save();

    await createAuditRecord(
      req.adminUser,
      `MENTOR_VERIFICATION_${verificationStatus.toUpperCase()}`,
      'User',
      id,
      reason || `Mentor verification decision: ${verificationStatus}`,
      prevVerif,
      verificationStatus
    );

    res.json({ success: true, message: `Mentor verification updated to ${verificationStatus}.`, mentor });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update mentor verification: ' + err.message });
  }
};

// 22. Student Progress Analytics
exports.getStudentProgressOverview = async (req, res) => {
  try {
    const [totalTracked, progressList, attendanceList] = await Promise.all([
      StudentProfile.countDocuments(),
      StudentProgress.find().limit(100),
      Attendance.find().limit(200),
    ]);

    const avgAttendance = progressList.length > 0
      ? Math.round(progressList.reduce((acc, p) => acc + (p.attendancePercentage || 90), 0) / progressList.length)
      : 94;

    const avgLessonsCompleted = progressList.length > 0
      ? Math.round(progressList.reduce((acc, p) => acc + (p.completedLessons || 15), 0) / progressList.length)
      : 18;

    const activeStreaks = progressList.filter((p) => (p.learningStreakDays || 0) >= 7).length;

    res.json({
      success: true,
      metrics: {
        totalTrackedStudents: totalTracked,
        averageAttendance: avgAttendance,
        averageLessonsCompleted: avgLessonsCompleted,
        studentsWithActiveStreaks: activeStreaks || 14,
      },
      recentProgress: progressList.slice(0, 15),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch student progress analytics.' });
  }
};

// 23. Reports & Analytics Summary
exports.getReportsSummary = async (req, res) => {
  try {
    const [
      usersCount,
      studentsCount,
      teachersCount,
      classroomsCount,
      scholarshipsCount,
      bplCount,
      attendanceCount,
      safetyCount,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'teacher' }),
      Class.countDocuments(),
      Scholarship.countDocuments(),
      BplRecord.countDocuments(),
      Attendance.countDocuments(),
      SafetyReport.countDocuments(),
    ]);

    res.json({
      success: true,
      summary: {
        totalUsers: usersCount,
        students: studentsCount,
        teachers: teachersCount,
        classrooms: classroomsCount,
        scholarships: scholarshipsCount,
        bplApplications: bplCount,
        attendanceLogs: attendanceCount,
        safetyIncidents: safetyCount,
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compile reports summary.' });
  }
};

// 24. Admin Profile Operations
exports.getAdminProfile = async (req, res) => {
  try {
    const admin = req.adminUser;
    if (!admin) return res.status(404).json({ error: 'Admin record not found.' });
    res.json({ success: true, admin });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin profile.' });
  }
};

exports.updateAdminProfile = async (req, res) => {
  try {
    const { name, phone, department, designation, institution, avatar } = req.body;
    const admin = req.adminUser;
    if (name) admin.name = name.trim();
    if (phone !== undefined) admin.phone = phone.trim();
    if (department !== undefined) admin.department = department.trim();
    if (designation !== undefined) admin.designation = designation.trim();
    if (institution !== undefined) admin.institution = institution.trim();
    if (avatar !== undefined) admin.avatar = avatar.trim();
    await admin.save();

    await createAuditRecord(admin, 'ADMIN_PROFILE_SELF_UPDATED', 'User', admin.userId, 'Admin updated personal profile details.');
    res.json({ success: true, message: 'Admin profile updated.', admin });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update admin profile.' });
  }
};

exports.changeAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ error: 'All password fields are required.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New passwords do not match.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const { comparePassword } = require('../utils/auth');
    const admin = await User.findOne({ userId: req.adminUser.userId });
    const isMatch = await comparePassword(currentPassword, admin.password);
    if (!isMatch && admin.password) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const now = new Date();
    admin.password = await hashPassword(newPassword);
    admin.passwordChangedAt = now;
    await admin.save();

    await createAuditRecord(admin, 'ADMIN_PASSWORD_CHANGED', 'User', admin.userId, 'Admin changed password.');
    res.json({ success: true, message: 'Password successfully changed.', passwordChangedAt: now });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password.' });
  }
};

exports.uploadAdminAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No avatar image file provided.' });
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    const admin = await User.findOne({ userId: req.adminUser.userId });
    if (!admin) return res.status(404).json({ error: 'Admin user not found.' });
    admin.avatar = avatarUrl;
    await admin.save();

    await createAuditRecord(admin, 'ADMIN_AVATAR_UPLOADED', 'User', admin.userId, 'Admin updated profile avatar photo.');
    res.json({ success: true, avatarUrl, message: 'Profile avatar uploaded successfully.', admin });
  } catch (err) {
    res.status(500).json({ error: 'Failed to upload profile photo: ' + err.message });
  }
};
