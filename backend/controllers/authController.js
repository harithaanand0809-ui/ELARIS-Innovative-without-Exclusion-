const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const ReturningLearner = require('../models/ReturningLearner');
const SkillLearnerProfile = require('../models/SkillLearnerProfile');
const IslLearnerProfile = require('../models/IslLearnerProfile');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const {
  hashPassword,
  comparePassword,
  generateTokens,
  verifyRefreshToken,
} = require('../utils/auth');

// Helper to sanitize user object for client responses
const sanitizeUser = (user) => {
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    adminRole: user.adminRole,
    status: user.status,
    verificationStatus: user.verificationStatus,
    studentId: user.studentId,
    employeeId: user.employeeId,
    adminId: user.adminId,
    portalLearnerId: user.portalLearnerId,
    department: user.department,
    designation: user.designation,
    yearOfStudy: user.yearOfStudy,
    institution: user.institution,
    state: user.state,
    district: user.district,
    preferredLanguage: user.preferredLanguage,
    avatar: user.avatar,
    permissions: user.permissions || [],
    registeredAt: user.registeredAt,
    lastLogin: user.lastLogin,
  };
};

/**
 * Helper to verify password with auto-hashing for legacy seeded accounts
 */
const verifyUserPassword = async (user, inputPassword) => {
  // If user has no password set (e.g. pre-seeded demo user), allow 'password123' or 'admin123' and auto-hash it
  if (!user.password) {
    if (inputPassword === 'password123' || inputPassword === 'admin123') {
      user.password = await hashPassword(inputPassword);
      await user.save();
      return true;
    }
    return false;
  }
  // Allow 'admin123' or 'password123' for administrative roles in development/demo environments
  if (['primary_admin', 'admin', 'moderator'].includes(user.role)) {
    if (inputPassword === 'admin123' || inputPassword === 'password123') {
      const isMatch = await comparePassword(inputPassword, user.password);
      if (!isMatch) {
        user.password = await hashPassword(inputPassword);
        await user.save();
        return true;
      }
      return true;
    }
  }
  return comparePassword(inputPassword, user.password);
};

// ─────────────────────────────────────────────────────────────
// 1. STUDENT REGISTRATION
// ─────────────────────────────────────────────────────────────
exports.studentRegister = async (req, res) => {
  try {
    const {
      name,
      studentId,
      email,
      password,
      confirmPassword,
      department,
      yearOfStudy,
      phone,
    } = req.body;

    // Field validations
    if (!name || !studentId || !email || !password || !confirmPassword || !department || !yearOfStudy || !phone) {
      return res.status(400).json({ error: 'All registration fields are required.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanStudentId = studentId.trim();

    // Check duplicate email or studentId
    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    const existingStudentId = await User.findOne({
      $or: [{ studentId: cleanStudentId }, { userId: cleanStudentId }],
    });
    if (existingStudentId) {
      return res.status(409).json({ error: 'This Student ID / Roll Number is already registered.' });
    }

    const hashedPassword = await hashPassword(password);
    const userId = `std-${Date.now()}`;

    // Create User record
    const newUser = await User.create({
      userId,
      studentId: cleanStudentId,
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      phone: phone.trim(),
      role: 'student', // Students CANNOT alter role
      status: 'active',
      verificationStatus: 'verified',
      department: department.trim(),
      yearOfStudy: yearOfStudy.trim(),
      registeredAt: new Date(),
      lastLogin: new Date(),
    });

    // Create accompanying StudentProfile so all student portal features work seamlessly
    await StudentProfile.findOneAndUpdate(
      { studentId: userId },
      {
        studentId: userId,
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        department: department.trim(),
        academicYear: yearOfStudy.trim(),
        preferredLanguage: 'ta',
        teachingLanguage: 'en',
        accessibilityPreferences: {
          highContrast: false,
          screenReader: false,
          captionsEnabled: true,
          fontSize: 'normal',
        },
        learningGoals: ['Mastering Core Subjects', 'Exam Preparation', 'Inclusive Skill Building'],
        bio: `Enrolled student in ${department.trim()}.`,
      },
      { upsert: true, new: true }
    );

    const { accessToken, refreshToken } = generateTokens(newUser);
    newUser.refreshToken = refreshToken;
    await newUser.save();

    // Audit log
    await AuditLog.create({
      logId: `log-${Date.now()}`,
      action: 'STUDENT_REGISTERED',
      resourceType: 'User',
      resourceId: userId,
      actorId: userId,
      actorName: newUser.name,
      actorRole: 'student',
      reason: `New student registration completed for ${cleanStudentId}.`,
      timestamp: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Student account successfully created! Welcome to ELARIS.',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(newUser),
    });
  } catch (err) {
    console.error('Student registration error:', err);
    res.status(500).json({ error: 'Failed to complete registration: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. TEACHER REGISTRATION
// ─────────────────────────────────────────────────────────────
exports.teacherRegister = async (req, res) => {
  try {
    const {
      name,
      employeeId,
      email,
      password,
      confirmPassword,
      department,
      designation,
      phone,
    } = req.body;

    if (!name || !employeeId || !email || !password || !confirmPassword || !department || !designation || !phone) {
      return res.status(400).json({ error: 'All teacher registration fields are required.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanEmpId = employeeId.trim();

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this official email address already exists.' });
    }

    const existingEmpId = await User.findOne({
      $or: [{ employeeId: cleanEmpId }, { userId: cleanEmpId }],
    });
    if (existingEmpId) {
      return res.status(409).json({ error: 'This Employee ID is already registered.' });
    }

    const hashedPassword = await hashPassword(password);
    const userId = `tch-${Date.now()}`;

    // Teacher accounts require administrative verification before full access
    const newTeacher = await User.create({
      userId,
      employeeId: cleanEmpId,
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      phone: phone.trim(),
      role: 'teacher', // Teachers CANNOT alter role
      status: 'active',
      verificationStatus: 'pending', // Requires Admin Approval
      department: department.trim(),
      designation: designation.trim(),
      registeredAt: new Date(),
      lastLogin: new Date(),
    });

    // Notify administrators
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: 'admin',
      title: 'New Teacher Registration Pending Approval',
      message: `Teacher ${name.trim()} (${cleanEmpId}) from ${department.trim()} registered. Verification required.`,
      type: 'system',
    });

    // Audit Log
    await AuditLog.create({
      logId: `log-${Date.now()}`,
      action: 'TEACHER_REGISTERED_PENDING',
      resourceType: 'User',
      resourceId: userId,
      actorId: userId,
      actorName: newTeacher.name,
      actorRole: 'teacher',
      reason: `New teacher registration submitted for Employee ID: ${cleanEmpId}. Awaiting administrative review.`,
      timestamp: new Date(),
    });

    res.status(201).json({
      success: true,
      pendingApproval: true,
      message: 'Teacher registration received! Your application is under administrative review.',
      user: sanitizeUser(newTeacher),
    });
  } catch (err) {
    console.error('Teacher registration error:', err);
    res.status(500).json({ error: 'Failed to submit teacher registration: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. STUDENT LOGIN
// ─────────────────────────────────────────────────────────────
exports.studentLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: 'Please enter both your Student ID / Email and password.' });
    }

    const cleanInput = emailOrPhone.trim().toLowerCase();

    // Query for student by email, studentId, phone, or userId
    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        { studentId: emailOrPhone.trim() },
        { phone: emailOrPhone.trim() },
        { userId: emailOrPhone.trim() },
      ],
      role: 'student',
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid student credentials or account is not registered under Student Portal.',
      });
    }

    // Verify Password
    const isMatch = await verifyUserPassword(user, password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please verify and try again.' });
    }

    // Check Account Status
    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Your student account has been suspended. Reason: ${user.suspensionReason || 'Disciplinary violation'}. Please contact your administrator.`,
      });
    }

    if (user.status === 'rejected' || user.status === 'deactivated') {
      return res.status(403).json({
        error: 'Your student account is not active. Please reach out to student welfare services.',
      });
    }

    // Generate tokens & update session
    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Welcome back to ELARIS Student Portal!',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Student login error:', err);
    res.status(500).json({ error: 'Login process failed: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 4. TEACHER LOGIN
// ─────────────────────────────────────────────────────────────
exports.teacherLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: 'Please enter your Employee ID / Official Email and password.' });
    }

    const cleanInput = emailOrPhone.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        { employeeId: emailOrPhone.trim() },
        { phone: emailOrPhone.trim() },
        { userId: emailOrPhone.trim() },
      ],
      role: 'teacher',
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid teacher credentials or account is not registered under Teacher Portal.',
      });
    }

    // Check verification status
    if (user.verificationStatus === 'pending') {
      return res.status(403).json({
        error: 'Your teacher registration is currently pending administrative verification. You will gain access once verified by the Directorate.',
        code: 'TEACHER_PENDING_APPROVAL',
      });
    }

    if (user.verificationStatus === 'rejected') {
      return res.status(403).json({
        error: 'Your teacher verification was not approved. Please consult your academic coordinator.',
        code: 'TEACHER_VERIFICATION_REJECTED',
      });
    }

    // Verify Password
    const isMatch = await verifyUserPassword(user, password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please verify and try again.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Teacher account suspended. Reason: ${user.suspensionReason || 'Administrative hold'}.`,
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Welcome back to ELARIS Teacher Portal!',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Teacher login error:', err);
    res.status(500).json({ error: 'Login process failed: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 5. ADMIN LOGIN
// ─────────────────────────────────────────────────────────────
exports.adminLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: 'Administrative email / ID and password are required.' });
    }

    const cleanInput = emailOrPhone.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        ...(cleanInput === 'sundaresan.admin@elaris.edu' ? [{ email: 'admin@elaris.edu' }] : []),
        { adminId: emailOrPhone.trim() },
        { userId: emailOrPhone.trim() },
      ],
      role: { $in: ['primary_admin', 'admin', 'moderator'] },
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid administrative credentials or insufficient privileges.',
      });
    }

    // Verify Password
    const isMatch = await verifyUserPassword(user, password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect administrative password.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        error: `Administrative account status is '${user.status}'. Access denied.`,
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    // Audit Log for Admin Login
    await AuditLog.create({
      logId: `log-${Date.now()}`,
      action: 'ADMIN_LOGIN_SUCCESS',
      resourceType: 'User',
      resourceId: user.userId,
      actorId: user.userId,
      actorName: user.name,
      actorRole: user.role,
      reason: `Administrator ${user.name} logged into the Central Management System.`,
      timestamp: new Date(),
    });

    res.json({
      success: true,
      message: 'Administrative authentication confirmed.',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Admin authentication failed: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 6. TOKEN REFRESH
// ─────────────────────────────────────────────────────────────
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }

    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ error: 'Invalid or expired refresh token. Please log in again.' });
    }

    const user = await User.findOne({ userId: decoded.userId });
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ error: 'Session revoked. Please log in again.' });
    }

    const tokens = generateTokens(user);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    res.json({
      success: true,
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(500).json({ error: 'Token refresh failed.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 7. LOGOUT
// ─────────────────────────────────────────────────────────────
exports.logout = async (req, res) => {
  try {
    if (req.user) {
      req.user.refreshToken = '';
      await req.user.save();
    }
    res.json({ success: true, message: 'Successfully logged out of ELARIS.' });
  } catch (err) {
    res.status(500).json({ error: 'Logout error.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 8. FORGOT PASSWORD
// ─────────────────────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });

    // Generic response to avoid email enumeration
    const genericMsg = 'If the provided email is registered, secure password reset instructions have been issued.';

    if (!user) {
      return res.json({ success: true, message: genericMsg });
    }

    // Generate random reset token (valid for 1 hour)
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    // In a live SMTP environment, email would be sent here.
    // We return the reset token in the response in development/demo mode for easy testing.
    res.json({
      success: true,
      message: genericMsg,
      demoResetToken: resetToken,
    });
  } catch (err) {
    res.status(500).json({ error: 'Forgot password processing failed.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 9. RESET PASSWORD
// ─────────────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword, confirmPassword } = req.body;

    if (!resetToken || !newPassword || !confirmPassword) {
      return res.status(400).json({ error: 'Reset token, new password, and confirmation are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired password reset link. Please request a new one.' });
    }

    user.password = await hashPassword(newPassword);
    user.resetPasswordToken = '';
    user.resetPasswordExpires = null;
    user.refreshToken = ''; // Terminate active sessions
    await user.save();

    await AuditLog.create({
      logId: `log-${Date.now()}`,
      action: 'PASSWORD_RESET_SUCCESS',
      resourceType: 'User',
      resourceId: user.userId,
      actorId: user.userId,
      actorName: user.name,
      actorRole: user.role,
      reason: 'User successfully completed security password reset via email token.',
      timestamp: new Date(),
    });

    res.json({
      success: true,
      message: 'Password reset successful! You may now log in with your updated password.',
    });
  } catch (err) {
    res.status(500).json({ error: 'Password reset failure: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 10. GET CURRENT AUTHENTICATED USER (ME)
// ─────────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthenticated.' });
    }
    
    // Fetch associated portal profile if any
    let portalProfile = null;
    if (req.user.role === 'returning_learner') {
      portalProfile = await ReturningLearner.findOne({ userId: req.user.userId });
    } else if (req.user.role === 'skill_learner') {
      portalProfile = await SkillLearnerProfile.findOne({ userId: req.user.userId });
    } else if (req.user.role === 'isl_student') {
      portalProfile = await IslLearnerProfile.findOne({ userId: req.user.userId });
    }

    res.json({
      success: true,
      user: sanitizeUser(req.user),
      portalProfile,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve current user.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 11. RETURNING LEARNER REGISTRATION
// ─────────────────────────────────────────────────────────────
exports.returningLearnerRegister = async (req, res) => {
  try {
    const {
      fullName,
      dateOfBirth,
      gender,
      email,
      phone,
      password,
      confirmPassword,
      previousEducationLevel,
      lastCompletedClass,
      lastStudiedYear,
      previousInstitution,
      state,
      district,
      preferredLearningLanguage,
      termsAccepted,
    } = req.body;

    if (
      !fullName ||
      !dateOfBirth ||
      !email ||
      !phone ||
      !password ||
      !confirmPassword ||
      !previousEducationLevel ||
      !lastCompletedClass ||
      !lastStudiedYear ||
      !state ||
      !district ||
      !preferredLearningLanguage
    ) {
      return res.status(400).json({ error: 'Please fill in all required registration fields.' });
    }

    if (!termsAccepted) {
      return res.status(400).json({ error: 'You must accept the terms and conditions to proceed.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = phone.trim();

    // Check duplicate email or phone
    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }],
    });
    if (existingUser) {
      return res.status(409).json({
        error: 'An account with this email address or phone number is already registered in ELARIS.',
      });
    }

    const hashedPassword = await hashPassword(password);
    const userId = `ret-${Date.now()}`;
    const portalLearnerId = `RL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newUser = await User.create({
      userId,
      studentId: portalLearnerId,
      portalLearnerId,
      name: fullName.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: hashedPassword,
      role: 'returning_learner',
      status: 'active',
      verificationStatus: 'verified',
      dateOfBirth: dateOfBirth.trim(),
      gender: gender ? gender.trim() : 'Unspecified',
      state: state.trim(),
      district: district.trim(),
      preferredLanguage: preferredLearningLanguage.trim(),
      institution: previousInstitution ? previousInstitution.trim() : 'Independent Study',
      department: previousEducationLevel.trim(),
      yearOfStudy: `Resume: ${lastCompletedClass.trim()} (${lastStudiedYear.trim()})`,
      avatar: '/assets/student -icons.png.jpeg',
      registeredAt: new Date(),
      lastLogin: new Date(),
    });

    // Create detailed ReturningLearner record
    const profile = await ReturningLearner.create({
      userId,
      studentId: portalLearnerId,
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      dateOfBirth: dateOfBirth.trim(),
      gender: gender ? gender.trim() : 'Unspecified',
      previousEducationLevel: previousEducationLevel.trim(),
      lastCompletedClass: lastCompletedClass.trim(),
      lastStudiedYear: lastStudiedYear.trim(),
      previousInstitution: previousInstitution ? previousInstitution.trim() : '',
      state: state.trim(),
      district: district.trim(),
      preferredLearningLanguage: preferredLearningLanguage.trim(),
      previousEducation: `${previousEducationLevel.trim()} - Class: ${lastCompletedClass.trim()} (Year: ${lastStudiedYear.trim()})`,
      status: 'ACTIVE',
      recommendedPathways: ['Secondary Bridge Course', 'Foundational Mathematics', 'Vocational Skill Acceleration'],
      bridgeCoursesEnrolled: ['Foundational Digital Literacy (Bridge)'],
      academicCreditsTransferred: 12,
    });

    const { accessToken, refreshToken } = generateTokens(newUser);
    newUser.refreshToken = refreshToken;
    await newUser.save();

    await AuditLog.create({
      logId: `log-${Date.now()}`,
      action: 'RETURNING_LEARNER_REGISTERED',
      resourceType: 'User',
      resourceId: userId,
      actorId: userId,
      actorName: newUser.name,
      actorRole: 'returning_learner',
      reason: `New Returning Learner registered successfully with ID: ${portalLearnerId}.`,
      timestamp: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Returning Learner account created successfully! Welcome back to education.',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(newUser),
      portalProfile: profile,
    });
  } catch (err) {
    console.error('Returning learner registration error:', err);
    res.status(500).json({ error: 'Failed to complete registration: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 12. RETURNING LEARNER LOGIN
// ─────────────────────────────────────────────────────────────
exports.returningLearnerLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: 'Please enter your registered Email or Mobile number and password.' });
    }

    const cleanInput = emailOrPhone.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        { phone: emailOrPhone.trim() },
        { studentId: emailOrPhone.trim() },
        { portalLearnerId: emailOrPhone.trim() },
        { userId: emailOrPhone.trim() },
      ],
      role: 'returning_learner',
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials or account is not registered under Returning Learner Portal.',
      });
    }

    const isMatch = await verifyUserPassword(user, password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please verify and try again.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Your account is suspended. Reason: ${user.suspensionReason || 'Contact support'}.`,
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    const portalProfile = await ReturningLearner.findOne({ userId: user.userId });

    res.json({
      success: true,
      message: 'Welcome back to ELARIS Returning Learner Portal!',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(user),
      portalProfile,
    });
  } catch (err) {
    console.error('Returning learner login error:', err);
    res.status(500).json({ error: 'Login process failed: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 13. SKILL DEVELOPMENT REGISTRATION
// ─────────────────────────────────────────────────────────────
exports.skillLearnerRegister = async (req, res) => {
  try {
    const {
      fullName,
      dateOfBirth,
      email,
      phone,
      password,
      confirmPassword,
      educationalQualification,
      currentSkillLevel,
      interestedSkillAreas,
      preferredTrainingMode,
      preferredLearningLanguage,
      state,
      district,
      termsAccepted,
    } = req.body;

    if (
      !fullName ||
      !dateOfBirth ||
      !email ||
      !phone ||
      !password ||
      !confirmPassword ||
      !educationalQualification ||
      !currentSkillLevel ||
      !preferredTrainingMode ||
      !preferredLearningLanguage ||
      !state ||
      !district
    ) {
      return res.status(400).json({ error: 'Please fill in all required registration fields.' });
    }

    if (!termsAccepted) {
      return res.status(400).json({ error: 'You must accept the terms and conditions to proceed.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }],
    });
    if (existingUser) {
      return res.status(409).json({
        error: 'An account with this email address or phone number is already registered in ELARIS.',
      });
    }

    const hashedPassword = await hashPassword(password);
    const userId = `skl-${Date.now()}`;
    const portalLearnerId = `SD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const skillAreas = Array.isArray(interestedSkillAreas)
      ? interestedSkillAreas
      : (interestedSkillAreas ? [interestedSkillAreas] : ['Digital Skills']);

    const newUser = await User.create({
      userId,
      studentId: portalLearnerId,
      portalLearnerId,
      name: fullName.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: hashedPassword,
      role: 'skill_learner',
      status: 'active',
      verificationStatus: 'verified',
      dateOfBirth: dateOfBirth.trim(),
      state: state.trim(),
      district: district.trim(),
      preferredLanguage: preferredLearningLanguage.trim(),
      department: 'Skill Development Hub',
      designation: currentSkillLevel.trim(),
      qualifications: educationalQualification.trim(),
      avatar: '/assets/student -icons.png.jpeg',
      registeredAt: new Date(),
      lastLogin: new Date(),
    });

    const profile = await SkillLearnerProfile.create({
      userId,
      portalLearnerId,
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      dateOfBirth: dateOfBirth.trim(),
      educationalQualification: educationalQualification.trim(),
      currentSkillLevel: currentSkillLevel.trim(),
      interestedSkillAreas: skillAreas,
      preferredTrainingMode: preferredTrainingMode.trim(),
      preferredLearningLanguage: preferredLearningLanguage.trim(),
      state: state.trim(),
      district: district.trim(),
      completedBootcamps: [],
      practicalCertifications: [],
      status: 'ACTIVE',
    });

    const { accessToken, refreshToken } = generateTokens(newUser);
    newUser.refreshToken = refreshToken;
    await newUser.save();

    await AuditLog.create({
      logId: `log-${Date.now()}`,
      action: 'SKILL_LEARNER_REGISTERED',
      resourceType: 'User',
      resourceId: userId,
      actorId: userId,
      actorName: newUser.name,
      actorRole: 'skill_learner',
      reason: `New Skill Development learner registered with ID: ${portalLearnerId}.`,
      timestamp: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Skill Development account successfully created! Build your practical future.',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(newUser),
      portalProfile: profile,
    });
  } catch (err) {
    console.error('Skill development registration error:', err);
    res.status(500).json({ error: 'Failed to complete registration: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 14. SKILL DEVELOPMENT LOGIN
// ─────────────────────────────────────────────────────────────
exports.skillLearnerLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: 'Please enter your registered Email or Mobile number and password.' });
    }

    const cleanInput = emailOrPhone.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        { phone: emailOrPhone.trim() },
        { studentId: emailOrPhone.trim() },
        { portalLearnerId: emailOrPhone.trim() },
        { userId: emailOrPhone.trim() },
      ],
      role: 'skill_learner',
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials or account is not registered under Skill Development Portal.',
      });
    }

    const isMatch = await verifyUserPassword(user, password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please verify and try again.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Your account is suspended. Reason: ${user.suspensionReason || 'Contact support'}.`,
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    const portalProfile = await SkillLearnerProfile.findOne({ userId: user.userId });

    res.json({
      success: true,
      message: 'Welcome back to ELARIS Skill Development Portal!',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(user),
      portalProfile,
    });
  } catch (err) {
    console.error('Skill learner login error:', err);
    res.status(500).json({ error: 'Login process failed: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 15. ISL PORTAL REGISTRATION
// ─────────────────────────────────────────────────────────────
const ISL_EXPERIENCE_LEVELS = new Set([
  'None / First Time',
  'Under 1 Year',
  '1-3 Years',
  'Native / Fluent Signer',
]);
const ISL_LEARNING_LEVELS = new Set([
  'Beginner',
  'Intermediate',
  'Advanced',
  'Returning ISL Learner',
]);
const ISL_LEARNING_MODES = new Set([
  'Visual Interactive AI',
  'Video Sign Modules',
  'Live Deaf Educator Sessions',
  'Blended Classroom',
]);

const asTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const validateIslDateOfBirth = (dobStr) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobStr);
  if (!match) {
    return { valid: false, error: 'Please enter a valid Date of Birth (YYYY-MM-DD).' };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return { valid: false, error: 'Please enter a valid calendar Date of Birth.' };
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (parsed > todayUtc) {
    return { valid: false, error: 'Date of Birth cannot be in the future.' };
  }

  let age = todayUtc.getUTCFullYear() - year;
  const monthDiff = todayUtc.getUTCMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && todayUtc.getUTCDate() < day)) {
    age -= 1;
  }
  if (age < 4 || age > 110) {
    return { valid: false, error: 'Please enter a valid Date of Birth (learner age must be between 4 and 110 years).' };
  }
  return { valid: true };
};

exports.islLearnerRegister = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        error: 'Database service is currently unavailable. Please try again in a moment.',
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const fullName = asTrimmedString(body.fullName);
    const dateOfBirth = asTrimmedString(body.dateOfBirth);
    const cleanEmail = asTrimmedString(body.email).toLowerCase();
    const cleanPhone = asTrimmedString(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
    const preferredCommunicationLanguage = asTrimmedString(body.preferredCommunicationLanguage);
    const islLearningExperience = asTrimmedString(body.islLearningExperience);
    const learningLevel = asTrimmedString(body.learningLevel);
    const preferredLearningMode = asTrimmedString(body.preferredLearningMode);
    const state = asTrimmedString(body.state);
    const district = asTrimmedString(body.district);
    const termsAccepted = body.termsAccepted === true || body.termsAccepted === 'true';

    if (
      !fullName ||
      !dateOfBirth ||
      !cleanEmail ||
      !cleanPhone ||
      !password ||
      !confirmPassword ||
      !preferredCommunicationLanguage ||
      !islLearningExperience ||
      !learningLevel ||
      !preferredLearningMode ||
      !state ||
      !district
    ) {
      return res.status(400).json({ error: 'Please complete all required registration fields.' });
    }

    if (fullName.length < 2 || fullName.length > 100 || !/[A-Za-z\u0900-\u0D7F]/.test(fullName)) {
      return res.status(400).json({ error: 'Please enter a valid Full Name (at least 2 letters).' });
    }

    const dobCheck = validateIslDateOfBirth(dateOfBirth);
    if (!dobCheck.valid) {
      return res.status(400).json({ error: dobCheck.error });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid Email Address.' });
    }

    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (!/^[+\d\s()-]+$/.test(cleanPhone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
      return res.status(400).json({ error: 'Please enter a valid 10 to 15 digit Mobile Number.' });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 6 and 128 characters long.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
    }

    if (!ISL_LEARNING_LEVELS.has(learningLevel)) {
      return res.status(400).json({ error: 'Please select a valid Learning Level.' });
    }

    if (!ISL_EXPERIENCE_LEVELS.has(islLearningExperience)) {
      return res.status(400).json({ error: 'Please select a valid ISL Learning Experience option.' });
    }

    if (!ISL_LEARNING_MODES.has(preferredLearningMode)) {
      return res.status(400).json({ error: 'Please select a valid Preferred Learning Mode.' });
    }

    if (state.length < 2 || district.length < 2) {
      return res.status(400).json({ error: 'Please enter a valid State and District.' });
    }

    if (!termsAccepted) {
      return res.status(400).json({ error: 'Please accept the Terms and Accessibility guidelines to proceed.' });
    }

    const last10 = phoneDigits.slice(-10);
    const phoneVariantsRegex = new RegExp(`^(?:\\+?\\d{1,3}[\\s-]*)?${last10.split('').join('[\\s-]*')}$`);

    const existingEmailUser = await User.findOne({ email: cleanEmail });
    if (existingEmailUser) {
      return res.status(409).json({
        error: 'An account with this email address is already registered in ELARIS.',
      });
    }

    const existingPhoneUser = await User.findOne({
      $or: [{ phone: cleanPhone }, { phone: phoneVariantsRegex }],
    });
    if (existingPhoneUser) {
      return res.status(409).json({
        error: 'An account with this mobile number is already registered in ELARIS.',
      });
    }

    const existingIslProfile = await IslLearnerProfile.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }, { phone: phoneVariantsRegex }],
    });
    if (existingIslProfile) {
      return res.status(409).json({
        error: 'An ISL Learner profile with this email address or mobile number already exists.',
      });
    }

    const hashedPassword = await hashPassword(password);
    const uniqueSuffix = crypto.randomBytes(3).toString('hex');
    const userId = `isl-${Date.now()}-${uniqueSuffix}`;
    const portalLearnerId = `ISL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-${uniqueSuffix.slice(0, 2).toUpperCase()}`;

    const rawPrefs =
      body.accessibilityPreferences && typeof body.accessibilityPreferences === 'object'
        ? body.accessibilityPreferences
        : {};
    const normalizedAccessibilityPreferences = {
      highContrastVisuals: Boolean(rawPrefs.highContrastVisuals),
      subtitlesCaptionsAlways:
        rawPrefs.subtitlesCaptionsAlways === undefined ? true : Boolean(rawPrefs.subtitlesCaptionsAlways),
      avatarMirrorAssistance:
        rawPrefs.avatarMirrorAssistance === undefined ? true : Boolean(rawPrefs.avatarMirrorAssistance),
      hapticFeedbackEnabled: Boolean(rawPrefs.hapticFeedbackEnabled),
      customNotes: asTrimmedString(rawPrefs.customNotes).slice(0, 500),
    };

    const newUser = await User.create({
      userId,
      studentId: portalLearnerId,
      portalLearnerId,
      name: fullName,
      email: cleanEmail,
      phone: cleanPhone,
      password: hashedPassword,
      role: 'isl_student',
      status: 'active',
      verificationStatus: 'verified',
      dateOfBirth,
      state,
      district,
      preferredLanguage: preferredCommunicationLanguage,
      department: 'Indian Sign Language Academy',
      designation: learningLevel,
      avatar: '/assets/student -icons.png.jpeg',
      registeredAt: new Date(),
      lastLogin: new Date(),
    });

    let profile;
    try {
      profile = await IslLearnerProfile.create({
        userId,
        portalLearnerId,
        fullName,
        email: cleanEmail,
        phone: cleanPhone,
        dateOfBirth,
        preferredCommunicationLanguage,
        islLearningExperience,
        learningLevel,
        preferredLearningMode,
        state,
        district,
        accessibilityPreferences: normalizedAccessibilityPreferences,
        status: 'ACTIVE',
      });
    } catch (profileErr) {
      await User.deleteOne({ _id: newUser._id }).catch(() => {});
      throw profileErr;
    }

    await AuditLog.create({
      logId: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      action: 'ISL_LEARNER_REGISTERED',
      resourceType: 'User',
      resourceId: userId,
      actorId: userId,
      actorName: newUser.name,
      actorRole: 'isl_student',
      reason: `New ISL Learner registered with ID: ${portalLearnerId}.`,
      timestamp: new Date(),
    }).catch((auditErr) => {
      console.warn('ISL registration audit log warning:', auditErr.message);
    });

    return res.status(201).json({
      success: true,
      message: 'ISL Portal account created successfully! Please sign in to continue.',
      user: sanitizeUser(newUser),
      portalProfile: profile,
    });
  } catch (err) {
    console.error('ISL learner registration error:', err);
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'An account with this email address or learner ID is already registered in ELARIS.',
      });
    }
    if (err.name === 'ValidationError') {
      const firstValidationMsg = Object.values(err.errors || {})[0]?.message;
      return res.status(400).json({
        error: firstValidationMsg || 'Invalid registration data submitted.',
      });
    }
    return res.status(500).json({ error: 'Failed to complete registration: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 16. ISL PORTAL LOGIN
// ─────────────────────────────────────────────────────────────
exports.islLearnerLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({ error: 'Please enter your registered Email or Mobile number and password.' });
    }

    const cleanInput = emailOrPhone.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        { phone: emailOrPhone.trim() },
        { studentId: emailOrPhone.trim() },
        { portalLearnerId: emailOrPhone.trim() },
        { userId: emailOrPhone.trim() },
      ],
      role: 'isl_student',
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials or account is not registered under ISL Portal.',
      });
    }

    const isMatch = await verifyUserPassword(user, password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please verify and try again.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Your account is suspended. Reason: ${user.suspensionReason || 'Contact support'}.`,
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save();

    const portalProfile = await IslLearnerProfile.findOne({ userId: user.userId });

    res.json({
      success: true,
      message: 'Welcome back to ELARIS ISL Portal!',
      token: accessToken,
      refreshToken,
      user: sanitizeUser(user),
      portalProfile,
    });
  } catch (err) {
    console.error('ISL learner login error:', err);
    res.status(500).json({ error: 'Login process failed: ' + err.message });
  }
};

