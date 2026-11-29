const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, default: '' },
  phone: { type: String, default: '' },
  role: {
    type: String,
    enum: ['primary_admin', 'admin', 'moderator', 'teacher', 'tutor', 'mentor', 'student', 'parent'],
    default: 'student',
  },
  adminRole: {
    type: String,
    enum: ['Primary Admin', 'Admin', 'Moderator', 'None'],
    default: 'None',
  },
  status: {
    type: String,
    enum: ['active', 'pending', 'suspended', 'rejected', 'deactivated'],
    default: 'active',
  },
  verificationStatus: {
    type: String,
    enum: ['verified', 'pending', 'rejected', 'more_information_required'],
    default: 'verified',
  },
  studentId: { type: String, default: '' },
  employeeId: { type: String, default: '' },
  adminId: { type: String, default: '' },
  department: { type: String, default: '' },
  designation: { type: String, default: '' },
  yearOfStudy: { type: String, default: '' },
  institution: { type: String, default: '' },
  avatar: { type: String, default: '/assets/student -icons.png.jpeg' },
  qualifications: { type: String, default: '' },
  teachingExperience: { type: String, default: '' },
  suspensionReason: { type: String, default: '' },
  registeredAt: { type: Date, default: Date.now },
  lastLogin: { type: Date, default: Date.now },
  passwordChangedAt: { type: Date, default: Date.now },
  permissions: [{ type: String }],
  refreshToken: { type: String, default: '' },
  resetPasswordToken: { type: String, default: '' },
  resetPasswordExpires: { type: Date },
});

module.exports = mongoose.model('User', UserSchema);
