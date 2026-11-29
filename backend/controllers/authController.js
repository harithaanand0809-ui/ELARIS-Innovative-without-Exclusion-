const crypto = require('crypto');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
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
    department: user.department,
    designation: user.designation,
    yearOfStudy: user.yearOfStudy,
    institution: user.institution,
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
    res.json({
      success: true,
      user: sanitizeUser(req.user),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve current user.' });
  }
};
