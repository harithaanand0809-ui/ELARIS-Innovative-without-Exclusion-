const mongoose = require('mongoose');

const PrivateSlotSchema = new mongoose.Schema({
  slotId: { type: String, required: true },
  day: { type: String, required: true }, // e.g. 'Monday', 'Tuesday'
  startTime: { type: String, required: true }, // e.g. '04:00 PM'
  endTime: { type: String, required: true }, // e.g. '05:00 PM'
  isBooked: { type: Boolean, default: false },
  bookedByStudentId: { type: String, default: null },
  bookedByStudentName: { type: String, default: null },
  bookedRequestId: { type: String, default: null },
}, { _id: false });

const TutorSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, default: '' },
  name: { type: String, required: true },
  subject: { type: String, required: true },
  subjects: [{ type: String }],
  areasOfExpertise: [{ type: String }],
  languages: [{ type: String }],
  qualification: { type: String, required: true },
  institution: { type: String, default: 'Anna University, Chennai' },
  experience: { type: String, required: true },
  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: true },
  status: { type: String, enum: ['active', 'suspended', 'inactive'], default: 'active' },
  freeOrPaid: { type: String, enum: ['free', 'subsidized', 'paid'], default: 'free' },
  mode: { type: String, enum: ['online', 'offline', 'both'], default: 'both' },
  avatar: { type: String, default: '/assets/student -icons.png.jpeg' },

  // Technical Skill Teaching Preferences (Skill Development Portal Paid Instruction)
  offersPublicSkillTutor: { type: Boolean, default: false },
  offersPrivateSkillTutor: { type: Boolean, default: false },
  technicalSkillCategories: [{ type: String }],
  technicalCoursesOffered: [{ type: String }], // stores SkillCourse IDs or course titles
  publicTeachingFee: { type: Number, default: 0, min: 0 },
  privateTeachingFee: { type: Number, default: 0, min: 0 },
  privateSessionDuration: { type: String, default: '60 mins' },
  publicAvailability: { type: String, default: 'Weekdays 06:00 PM – 08:00 PM' },
  privateAvailability: { type: String, default: 'Weekends & Evenings by Appointment' },

  // Public Tutoring
  offersPublicMentorship: { type: Boolean, default: true },
  publicCapacity: { type: Number, default: 5 },
  currentAssignedCount: { type: Number, default: 0 },
  publicDays: { type: String, default: 'Mon, Wed, Fri' },
  publicTiming: { type: String, default: '06:00 PM – 08:00 PM' },

  // Private Tutoring
  offersPrivateMentorship: { type: Boolean, default: true },
  privateSlots: [PrivateSlotSchema],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

TutorSchema.index({ isVerified: 1, status: 1 });
TutorSchema.index({ offersPublicMentorship: 1 });
TutorSchema.index({ offersPrivateMentorship: 1 });

module.exports = mongoose.model('Tutor', TutorSchema);
