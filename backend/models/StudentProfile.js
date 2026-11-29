const mongoose = require('mongoose');

const StudentProfileSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  name: { type: String, default: 'Janu Shree L.S' },
  email: { type: String, default: 'janushree.cs@elaris.edu' },
  phone: { type: String, default: '+91 98765 43210' },
  avatar: { type: String, default: '/assets/student -icons.png.jpeg' },
  institution: { type: String, default: 'Government College of Technology' },
  department: { type: String, default: 'B.E. Computer Science and Engineering' },
  academicYear: { type: String, default: '1st Year' },
  preferredLanguage: { type: String, default: 'ta' }, // Tamil default
  teachingLanguage: { type: String, default: 'en' },
  accessibilityPreferences: {
    highContrast: { type: Boolean, default: false },
    screenReader: { type: Boolean, default: false },
    captionsEnabled: { type: Boolean, default: true },
    fontSize: { type: String, default: 'normal' },
  },
  learningGoals: [{ type: String }],
  bio: { type: String, default: 'Aspiring software engineer passionate about machine learning and accessible computing.' },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('StudentProfile', StudentProfileSchema);
