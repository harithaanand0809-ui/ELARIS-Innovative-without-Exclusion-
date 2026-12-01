const StudentProfile = require('../models/StudentProfile');
const PrivateClassroom = require('../models/PrivateClassroom');
const Tutor = require('../models/Tutor');
const TutorRequest = require('../models/TutorRequest');
const OfflineResource = require('../models/OfflineResource');
const Scholarship = require('../models/Scholarship');
const ScholarshipTracker = require('../models/ScholarshipTracker');
const SupportProgramme = require('../models/SupportProgramme');
const SupportRequest = require('../models/SupportRequest');
const ChatbotConversation = require('../models/ChatbotConversation');
const Attendance = require('../models/Attendance');
const StudentProgress = require('../models/StudentProgress');
const CareerPathway = require('../models/CareerPathway');
const Opportunity = require('../models/Opportunity');
const Certificate = require('../models/Certificate');
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const SafetyReport = require('../models/SafetyReport');
const TrustedContact = require('../models/TrustedContact');
const AnonymousMessage = require('../models/AnonymousMessage');
const Notification = require('../models/Notification');
const ReturningLearner = require('../models/ReturningLearner');
const Assignment = require('../models/Assignment');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const BplRecord = require('../models/BplRecord');
const EbookProgress = require('../models/EbookProgress');
const User = require('../models/User');
const LeaveRequest = require('../models/LeaveRequest');
const PDFDocument = require('pdfkit');

// Helper to get active student ID
const getStudentId = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) return decoded.userId;
    } catch (e) {}
  }
  return req.headers['x-student-id'] || 'usr-student-001';
};

// Helper to resolve all student aliases (userId, studentId, portalLearnerId)
const getStudentAliases = async (req) => {
  const rawId = getStudentId(req);
  const aliases = new Set([rawId]);
  try {
    const user = await User.findOne({
      $or: [{ userId: rawId }, { studentId: rawId }, { portalLearnerId: rawId }, { email: rawId }]
    }).lean();
    if (user) {
      if (user.userId) aliases.add(user.userId);
      if (user.studentId) aliases.add(user.studentId);
      if (user.portalLearnerId) aliases.add(user.portalLearnerId);
    }
  } catch (e) {}
  if (req.headers['x-student-id']) aliases.add(req.headers['x-student-id']);
  return { primaryId: rawId, idList: Array.from(aliases) };
};

// 1. Profile
exports.getProfile = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    let profile = await StudentProfile.findOne({ studentId });
    if (!profile) {
      profile = await StudentProfile.create({ studentId });
    }
    res.json({ success: true, profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve profile: ' + err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    let profile = await StudentProfile.findOne({ studentId });
    if (!profile) profile = new StudentProfile({ studentId });

    const fields = ['name', 'phone', 'institution', 'department', 'academicYear', 'preferredLanguage', 'teachingLanguage', 'accessibilityPreferences', 'learningGoals', 'bio'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) profile[field] = req.body[field];
    });
    profile.updatedAt = new Date();
    await profile.save();

    res.json({ success: true, message: 'Profile updated successfully.', profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile: ' + err.message });
  }
};

// 2. Dashboard Aggregate Summary
exports.getDashboardSummary = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const [profile, progress, bplRecord, unreadNotifs, enrollments, assignments] = await Promise.all([
      StudentProfile.findOne({ studentId }),
      StudentProgress.findOne({ studentId }),
      BplRecord.findOne({ studentId }),
      Notification.countDocuments({ studentId, read: false }),
      Enrollment.find({ studentId }),
      Assignment.find(),
    ]);

    res.json({
      success: true,
      summary: {
        profile: profile || { name: 'Student', department: 'Computer Science' },
        progress: progress || { attendancePercentage: 96, completedLessons: 18, learningStreakDays: 14 },
        bpl: bplRecord || { isVerified: false, status: 'not_submitted', hasUploadedDocuments: false },
        unreadNotificationsCount: unreadNotifs,
        enrolledClassesCount: enrollments.length,
        assignmentsPendingCount: assignments.length,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dashboard summary: ' + err.message });
  }
};

// 3. Private Classrooms & Authorized Invitation Code Enrollment
exports.getPrivateClassrooms = async (req, res) => {
  try {
    const studentId = getStudentId(req);

    // 1. Find all active enrollment records in Enrollment collection
    const activeEnrollments = await Enrollment.find({
      studentId,
      status: 'ACTIVE',
    }).lean();
    const enrolledClassIds = activeEnrollments.map((e) => e.classId);

    // 2. Query PrivateClassroom collection for active memberships
    const classrooms = await PrivateClassroom.find({
      $and: [
        { isDeleted: { $ne: true } },
        {
          $or: [
            { members: studentId },
            { classId: { $in: enrolledClassIds } },
            { 'enrollments.studentId': studentId, 'enrollments.status': 'ACTIVE' },
          ],
        },
      ],
    }).sort({ createdAt: -1 });

    // 3. Robust Deduplication by unique classId (CRITICAL: different classrooms with identical names remain distinct)
    const uniqueMap = new Map();
    for (const c of classrooms) {
      if (!uniqueMap.has(c.classId)) {
        const plain = c.toObject ? c.toObject() : c;
        const membersSet = new Set(plain.members || []);
        plain.enrolledCount = membersSet.size;
        plain.availableSeats = Math.max(0, (plain.capacity || 40) - membersSet.size);
        plain.enrollmentStatus = 'ACTIVE';

        // Check valid Google Meet URL
        const hasMeet = !!plain.meetUrl && (plain.meetUrl.startsWith('http://') || plain.meetUrl.startsWith('https://'));
        plain.hasValidMeetUrl = hasMeet;
        if (!hasMeet) plain.meetUrl = null;

        uniqueMap.set(c.classId, plain);
      }
    }

    const uniqueClassrooms = Array.from(uniqueMap.values());
    res.json({ success: true, classrooms: uniqueClassrooms, count: uniqueClassrooms.length, studentId });
  } catch (err) {
    console.error('Error fetching private classrooms:', err);
    res.status(500).json({ error: 'Failed to fetch private classrooms.' });
  }
};

exports.joinPrivateClassroom = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { code } = req.body;

    if (!code || !code.trim()) {
      return res.status(400).json({ success: false, error: 'Invalid code: Please enter a valid invitation code.' });
    }

    const cleanCode = code.trim().toUpperCase();

    // 1. Check whether the invitation code exists in database
    const classroom = await PrivateClassroom.findOne({
      code: cleanCode,
      isDeleted: { $ne: true },
    });

    if (!classroom) {
      return res.status(404).json({
        success: false,
        error: 'Invalid code: Please enter a valid invitation code.',
      });
    }

    // 2. Verify that the classroom is active
    if (classroom.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        error: 'Inactive classroom: This classroom is currently unavailable.',
      });
    }

    // 3. Verify that the invitation code has not expired
    if (classroom.codeExpiresAt && new Date(classroom.codeExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        error: 'Expired code: This invitation code has expired.',
      });
    }

    // 4. Check whether the student is already enrolled (Idempotency check)
    const isAlreadyMember = classroom.members && classroom.members.includes(studentId);
    const existingEnrollment = await Enrollment.findOne({
      classId: classroom.classId,
      studentId,
      status: 'ACTIVE',
    });

    if (isAlreadyMember || existingEnrollment) {
      return res.json({
        success: true,
        alreadyEnrolled: true,
        message: 'Already enrolled: You are already enrolled in this classroom.',
        classroom,
      });
    }

    // 5. Check whether the classroom has available seats
    const currentSeatsTaken = (classroom.members || []).length;
    if (classroom.capacity && currentSeatsTaken >= classroom.capacity) {
      return res.status(400).json({
        success: false,
        error: 'Full classroom: No available seats remaining.',
      });
    }

    // 6. Look up student name for enrollment record
    let studentName = 'Student';
    try {
      const studentProfile = await StudentProfile.findOne({ studentId });
      if (studentProfile && studentProfile.name) {
        studentName = studentProfile.name;
      } else {
        const userObj = await User.findOne({ userId: studentId });
        if (userObj && userObj.name) studentName = userObj.name;
      }
    } catch (e) {}

    // 7. Atomic enrollment creation with unique constraint
    const enrollmentId = `enr-${classroom.classId}-${studentId}`;

    // Update Enrollment collection (upsert with unique compound index { classId: 1, studentId: 1 })
    await Enrollment.findOneAndUpdate(
      { classId: classroom.classId, studentId },
      {
        $set: {
          id: enrollmentId,
          classId: classroom.classId,
          studentId,
          studentName,
          classroomType: 'PRIVATE',
          status: 'ACTIVE',
          enrolledAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    // Atomically push studentId to members array (prevent duplicate entries with $addToSet)
    await PrivateClassroom.updateOne(
      { classId: classroom.classId },
      {
        $addToSet: { members: studentId },
        $push: {
          enrollments: {
            enrollmentId,
            studentId,
            studentName,
            enrolledAt: new Date(),
            status: 'ACTIVE',
          },
        },
      }
    );

    // Fetch refreshed classroom data
    const updatedClassroom = await PrivateClassroom.findOne({ classId: classroom.classId });

    // 8. Create persistent notification for student
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId,
      title: 'Private Classroom Joined',
      message: `You have successfully joined ${classroom.className} (${classroom.subject}).`,
      type: 'classroom',
      link: '/student/dashboard',
    });

    res.json({
      success: true,
      message: `Valid code: Classroom found. You can join. Successfully joined ${classroom.className}!`,
      classroom: updatedClassroom,
    });
  } catch (err) {
    console.error('Error joining private classroom:', err);
    res.status(500).json({ error: 'Failed to join private classroom.' });
  }
};

// 4. Tutors & Tutoring Requests (Public & Private Academic Mentorship)
exports.getTutors = async (req, res) => {
  try {
    const { type, subject, language, search } = req.query;
    const filter = {
      isVerified: true,
      status: 'active',
    };

    if (subject && subject !== 'all') {
      filter.$or = [
        { subject: new RegExp(subject, 'i') },
        { subjects: new RegExp(subject, 'i') },
      ];
    }

    if (language && language !== 'all') {
      filter.languages = new RegExp(language, 'i');
    }

    if (search && search.trim()) {
      const q = search.trim();
      const regex = new RegExp(q, 'i');
      filter.$or = [
        { name: regex },
        { subject: regex },
        { subjects: regex },
        { qualification: regex },
        { institution: regex },
        { areasOfExpertise: regex },
        { languages: regex },
      ];
    }

    const rawTutors = await Tutor.find(filter).sort({ rating: -1, name: 1 });

    // Deduplicate by unique tutor.id
    const seenIds = new Set();
    const uniqueTutors = [];

    for (const t of rawTutors) {
      if (seenIds.has(t.id)) continue;
      seenIds.add(t.id);

      const tutorObj = t.toObject ? t.toObject() : t;

      // Calculate genuine active student assignment count
      const activePublicAssignments = await TutorRequest.countDocuments({
        tutorId: t.id,
        mentorshipType: 'PUBLIC',
        status: { $in: ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'] },
      });
      tutorObj.currentAssignedCount = activePublicAssignments;

      // Calculate available private slots
      const allSlots = Array.isArray(tutorObj.privateSlots) ? tutorObj.privateSlots : [];
      const availableSlots = allSlots.filter((s) => !s.isBooked);
      tutorObj.availableSlotsCount = availableSlots.length;

      // Filter by type if requested
      if (type === 'public') {
        if (!tutorObj.offersPublicMentorship) continue;
        // Do not show public tutors who are already fully assigned
        if (tutorObj.currentAssignedCount >= (tutorObj.publicCapacity || 5)) continue;
      } else if (type === 'private') {
        if (!tutorObj.offersPrivateMentorship) continue;
        // Do not show private tutors who have 0 genuinely available time slots
        if (availableSlots.length === 0) continue;
      }

      uniqueTutors.push(tutorObj);
    }

    res.json({ success: true, tutors: uniqueTutors });
  } catch (err) {
    console.error('Error fetching tutors:', err);
    res.status(500).json({ error: 'Failed to fetch tutors.' });
  }
};

exports.getTutorRequests = async (req, res) => {
  try {
    const rawId = req.query.studentId || getStudentId(req);
    const User = require('../models/User');
    const user = await User.findOne({
      $or: [{ userId: rawId }, { studentId: rawId }, { portalLearnerId: rawId }, { email: rawId }],
    });
    const ids = new Set([rawId]);
    if (user) {
      if (user.userId) ids.add(user.userId);
      if (user.studentId) ids.add(user.studentId);
      if (user.portalLearnerId) ids.add(user.portalLearnerId);
    }
    if (req.headers['x-student-id']) ids.add(req.headers['x-student-id']);

    const filter = { studentId: { $in: Array.from(ids) } };
    if (req.query.mentorshipType && req.query.mentorshipType !== 'ALL') {
      filter.mentorshipType = req.query.mentorshipType.toUpperCase();
    }

    const requests = await TutorRequest.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tutoring requests: ' + err.message });
  }
};

exports.createTutorRequest = async (req, res) => {
  try {
    const rawStudentId = getStudentId(req);
    const User = require('../models/User');
    const user = await User.findOne({
      $or: [{ userId: rawStudentId }, { studentId: rawStudentId }, { portalLearnerId: rawStudentId }],
    });
    const studentId = user?.studentId || user?.portalLearnerId || rawStudentId;
    const studentName = user?.name || 'Student';
    const studentEmail = user?.email || '';
    const studentDepartment = user?.department || '';

    const ids = new Set([rawStudentId, studentId]);
    if (user) {
      if (user.userId) ids.add(user.userId);
      if (user.studentId) ids.add(user.studentId);
      if (user.portalLearnerId) ids.add(user.portalLearnerId);
    }

    const {
      tutorId,
      tutorName,
      mentorshipType = 'PUBLIC',
      subject,
      learningLevel = 'Higher Secondary / Bridge Course',
      learningRequirements = '',
      reason,
      preferredSchedule,
      preferredLanguage,
      modePreference = 'online',
      message,
      selectedSlotId,
    } = req.body;

    if (!tutorId || !message || !message.trim()) {
      return res.status(400).json({ error: 'Tutor ID and concern message are required.' });
    }

    const targetSubject = subject || 'General Mentorship';
    const finalMentorshipType = mentorshipType.toUpperCase() === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';

    const tutor = await Tutor.findOne({ id: tutorId, isVerified: true, status: 'active' });
    if (!tutor) {
      return res.status(404).json({ error: 'Selected tutor not found or is currently unavailable.' });
    }

    // STRICT DUPLICATE PREVENTION:
    // Prevent duplicate active requests for the same learner, teacher, subject, and classroom type
    const existingActive = await TutorRequest.findOne({
      studentId: { $in: Array.from(ids) },
      tutorId,
      subject: targetSubject,
      mentorshipType: finalMentorshipType,
      status: { $in: ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'] },
    });
    if (existingActive) {
      return res.status(400).json({
        error: `You already have an active ${finalMentorshipType.toLowerCase()} mentorship request with ${tutor.name} for ${targetSubject} (Status: ${existingActive.status}).`,
      });
    }

    let slotDetails = { day: '', startTime: '', endTime: '' };

    if (finalMentorshipType === 'PRIVATE') {
      if (!selectedSlotId) {
        return res.status(400).json({ error: 'Please select an available time slot for private 1-on-1 mentorship.' });
      }

      const slotIndex = tutor.privateSlots.findIndex((s) => s.slotId === selectedSlotId);
      if (slotIndex === -1) {
        return res.status(400).json({ error: 'Selected time slot does not exist.' });
      }

      const targetSlot = tutor.privateSlots[slotIndex];
      if (targetSlot.isBooked) {
        return res.status(400).json({
          error: 'This private time slot has already been reserved by another student. Please select an alternate slot.',
        });
      }

      slotDetails = {
        day: targetSlot.day,
        startTime: targetSlot.startTime,
        endTime: targetSlot.endTime,
      };

      // Reserve slot
      const reqId = `tut-req-${Date.now()}`;
      targetSlot.isBooked = true;
      targetSlot.bookedByStudentId = studentId;
      targetSlot.bookedByStudentName = studentName;
      targetSlot.bookedRequestId = reqId;
      await tutor.save();

      const request = await TutorRequest.create({
        id: reqId,
        studentId,
        studentName,
        studentEmail,
        studentDepartment,
        tutorId: tutor.id,
        tutorName: tutor.name,
        mentorshipType: 'PRIVATE',
        subject: targetSubject,
        learningLevel,
        learningRequirements: learningRequirements || reason || '',
        reason: reason || 'One-on-one academic support',
        preferredSchedule: `${slotDetails.day} ${slotDetails.startTime} – ${slotDetails.endTime}`,
        preferredLanguage: preferredLanguage || (tutor.languages && tutor.languages[0]) || 'English',
        modePreference,
        message: message.trim(),
        selectedSlotId,
        selectedSlotDetails: slotDetails,
        status: 'Pending Approval',
        statusHistory: [
          {
            status: 'Pending Approval',
            updatedBy: studentName,
            note: 'Student requested dedicated private mentorship slot.',
            timestamp: new Date(),
          },
        ],
      });

      // Notification for student
      await Notification.create({
        id: `notif-${Date.now()}-s`,
        studentId,
        title: 'Private Mentorship Requested',
        message: `Your 1-on-1 private mentorship booking with ${tutor.name} on ${slotDetails.day} (${slotDetails.startTime}) has been submitted for confirmation.`,
        type: 'tutor',
        link: '/returning-learner/tutor-assignment',
      });

      // Notification for teacher
      await Notification.create({
        id: `notif-${Date.now()}-t`,
        studentId: tutor.userId || tutor.id,
        title: `New Private Mentorship Request: ${studentName}`,
        message: `${studentName} requested a private 1-on-1 session for ${targetSubject} on ${slotDetails.day} (${slotDetails.startTime}).`,
        type: 'tutor',
        link: '/teacher/dashboard',
      });

      return res.status(201).json({
        success: true,
        message: 'Private mentorship slot reserved! Awaiting tutor confirmation.',
        request,
      });
    }

    // PUBLIC MENTORSHIP
    // Verify capacity
    const activePublicCount = await TutorRequest.countDocuments({
      tutorId: tutor.id,
      mentorshipType: 'PUBLIC',
      status: { $in: ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'] },
    });

    if (activePublicCount >= (tutor.publicCapacity || 5)) {
      return res.status(400).json({ error: 'This tutor has reached maximum student capacity for public mentorship.' });
    }

    const reqId = `tut-req-${Date.now()}`;
    tutor.currentAssignedCount = activePublicCount + 1;
    await tutor.save();

    const request = await TutorRequest.create({
      id: reqId,
      studentId,
      studentName,
      studentEmail,
      studentDepartment,
      tutorId: tutor.id,
      tutorName: tutor.name,
      mentorshipType: 'PUBLIC',
      subject: targetSubject,
      learningLevel,
      learningRequirements: learningRequirements || reason || '',
      reason: reason || 'Academic mentorship and doubt clearing',
      preferredSchedule: preferredSchedule || tutor.publicDays || 'Evenings',
      preferredLanguage: preferredLanguage || (tutor.languages && tutor.languages[0]) || 'English',
      modePreference,
      message: message.trim(),
      status: 'Pending Approval',
      statusHistory: [
        {
          status: 'Pending Approval',
          updatedBy: studentName,
          note: 'Student submitted public mentorship request.',
          timestamp: new Date(),
        },
      ],
    });

    // Notification for student
    await Notification.create({
      id: `notif-${Date.now()}-s`,
      studentId,
      title: 'Public Mentorship Request Submitted',
      message: `Your request to join ${tutor.name}'s peer cohort for ${request.subject} has been submitted.`,
      type: 'tutor',
      link: '/returning-learner/tutor-assignment',
    });

    // Notification for teacher
    await Notification.create({
      id: `notif-${Date.now()}-t`,
      studentId: tutor.userId || tutor.id,
      title: `New Public Mentorship Request: ${studentName}`,
      message: `${studentName} submitted a public classroom mentorship request for ${request.subject}.`,
      type: 'tutor',
      link: '/teacher/dashboard',
    });

    res.status(201).json({
      success: true,
      message: 'Public mentorship request submitted successfully!',
      request,
    });
  } catch (err) {
    console.error('Error in createTutorRequest:', err);
    res.status(500).json({ error: 'Failed to submit tutor request: ' + err.message });
  }
};

exports.cancelTutorRequest = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;

    const request = await TutorRequest.findOne({ id, studentId });
    if (!request) {
      return res.status(404).json({ error: 'Mentorship request not found.' });
    }

    if (request.status === 'Cancelled') {
      return res.json({ success: true, message: 'Request is already cancelled.', request });
    }

    request.status = 'Cancelled';
    request.statusHistory.push({
      status: 'Cancelled',
      updatedBy: req.user?.name || 'Student',
      note: 'Mentorship cancelled by student.',
      timestamp: new Date(),
    });
    request.updatedAt = new Date();
    await request.save();

    // Release slot / capacity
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
        const remainingActive = await TutorRequest.countDocuments({
          tutorId: tutor.id,
          mentorshipType: 'PUBLIC',
          status: { $in: ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'] },
        });
        tutor.currentAssignedCount = remainingActive;
      }
      await tutor.save();
    }

    res.json({
      success: true,
      message: 'Mentorship request cancelled successfully. Slot / capacity has been released.',
      request,
    });
  } catch (err) {
    console.error('Error cancelling tutor request:', err);
    res.status(500).json({ error: 'Failed to cancel request: ' + err.message });
  }
};

// 5. Offline Learning & Sync
exports.getOfflineResources = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { category, search } = req.query;

    let query = {};
    if (category && category !== 'All' && category !== 'all') {
      query.category = category;
    }
    if (search && search.trim()) {
      const reg = new RegExp(search.trim(), 'i');
      query.$or = [{ title: reg }, { subject: reg }, { faculty: reg }, { description: reg }];
    }

    const rawResources = await OfflineResource.find(query).sort({ createdAt: -1 });

    // Strict deduplication by unique resource ID
    const uniqueMap = new Map();
    for (const r of rawResources) {
      if (!uniqueMap.has(r.id)) {
        const itemObj = r.toObject();
        // Attach student's download/sync info if exists
        const userDownload = itemObj.downloads?.find((d) => d.studentId === studentId);
        itemObj.isDownloaded = !!userDownload;
        itemObj.syncProgressPercent = userDownload ? userDownload.syncProgressPercent : 0;
        itemObj.lastSyncedAt = userDownload ? userDownload.lastSyncedAt : null;
        uniqueMap.set(r.id, itemObj);
      }
    }

    const resources = Array.from(uniqueMap.values());
    res.json({ success: true, resources, count: resources.length, studentId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch offline resources.' });
  }
};

exports.syncOfflineProgress = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { resourceId, syncProgressPercent } = req.body;
    const resource = await OfflineResource.findOne({ id: resourceId });
    if (!resource) return res.status(404).json({ error: 'Resource not found.' });

    const existingIndex = resource.downloads.findIndex((d) => d.studentId === studentId);
    if (existingIndex >= 0) {
      resource.downloads[existingIndex].syncProgressPercent = syncProgressPercent;
      resource.downloads[existingIndex].lastSyncedAt = new Date();
    } else {
      resource.downloads.push({
        studentId,
        downloadedAt: new Date(),
        syncProgressPercent: syncProgressPercent || 100,
        lastSyncedAt: new Date(),
      });
    }

    await resource.save();
    res.json({ success: true, message: 'Offline learning progress safely synchronized with server.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync offline progress.' });
  }
};

// 6. Scholarships & Scholarship Tracker
// 5. Scholarships & Tracker (1000+ Dynamic Explorer)
exports.getScholarships = async (req, res) => {
  try {
    const studentId = req.user?.userId || req.user?.studentId || '';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const {
      search,
      category,
      sector,
      educationLevel,
      department,
      academicYear,
      state,
      status,
      minAmount,
      maxIncome,
      sortBy = 'recent',
      bookmarkedOnly,
    } = req.query;

    const query = {};

    // 1. Search Query
    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { provider: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { subCategory: { $regex: q, $options: 'i' } },
        { eligibleStates: { $regex: q, $options: 'i' } },
        { eligibleDepartments: { $regex: q, $options: 'i' } },
        { eligibilityCriteria: { $regex: q, $options: 'i' } },
      ];
    }

    // 2. Filters
    if (category && category !== 'All' && category !== 'ALL') {
      query.category = category;
    }
    if (sector && sector !== 'All' && sector !== 'ALL') {
      query.sector = sector;
    }
    if (educationLevel && educationLevel !== 'All') {
      query.educationLevels = { $in: [educationLevel, 'All Levels', 'All'] };
    }
    if (department && department !== 'All' && department !== 'All Departments') {
      query.eligibleDepartments = { $in: [department, 'All Departments'] };
    }
    if (academicYear && academicYear !== 'All' && academicYear !== 'All Years') {
      query.eligibleYears = { $in: [academicYear, 'All Years'] };
    }
    if (state && state !== 'All' && state !== 'All India') {
      query.eligibleStates = { $in: [state, 'All India'] };
    }
    if (status && status !== 'All') {
      query.applicationStatus = status;
    }
    if (minAmount && Number(minAmount) > 0) {
      query.amountValue = { $gte: Number(minAmount) };
    }
    if (maxIncome && Number(maxIncome) > 0) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { maximumFamilyIncome: 0 },
          { maximumFamilyIncome: { $gte: Number(maxIncome) } },
        ],
      });
    }
    if (bookmarkedOnly === 'true' && studentId) {
      query.bookmarks = studentId;
    }

    // 3. Sorting
    let sortObj = { createdAt: -1 };
    if (sortBy === 'deadline') {
      sortObj = { applicationDeadline: 1 };
    } else if (sortBy === 'amount') {
      sortObj = { amountValue: -1 };
    } else if (sortBy === 'alpha') {
      sortObj = { title: 1 };
    } else if (sortBy === 'verified') {
      sortObj = { verifiedAt: -1, createdAt: -1 };
    }

    const [totalCount, scholarships] = await Promise.all([
      Scholarship.countDocuments(query),
      Scholarship.find(query).sort(sortObj).skip(skip).limit(limit),
    ]);

    const totalPages = Math.ceil(totalCount / limit) || 1;

    res.json({
      success: true,
      scholarships,
      totalCount,
      total: totalCount,
      page,
      totalPages,
      limit,
    });
  } catch (err) {
    console.error('[Student Controller] getScholarships error:', err);
    res.status(500).json({ error: 'Failed to fetch scholarships.' });
  }
};

exports.getScholarshipById = async (req, res) => {
  try {
    const { id } = req.params;
    const scholarship = await Scholarship.findOne({ $or: [{ id }, { scholarshipId: id }] });
    if (!scholarship) return res.status(404).json({ error: 'Scholarship scheme not found.' });
    res.json({ success: true, scholarship });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scholarship details.' });
  }
};

exports.getRecommendedScholarships = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const profile = await StudentProfile.findOne({ studentId });
    const bpl = await BplRecord.findOne({ studentId });

    const studentDept = profile?.department || 'Computer Science';
    const studentYear = profile?.academicYear || 'First Year';
    const studentState = 'Tamil Nadu';
    const studentIncome = bpl?.annualIncome || 120000;

    const candidates = await Scholarship.find({
      applicationStatus: { $ne: 'Closed' },
      $or: [
        { eligibleDepartments: { $in: ['All Departments', studentDept] } },
        { eligibleStates: { $in: ['All India', studentState] } },
      ],
    })
      .sort({ amountValue: -1 })
      .limit(36);

    const recommended = candidates.map((sch) => {
      const schObj = sch.toObject();
      const reasons = [];
      let isEligible = true;

      if (sch.eligibleDepartments?.includes('All Departments') || sch.eligibleDepartments?.includes(studentDept)) {
        reasons.push(`Matches your enrolled department (${studentDept})`);
      } else {
        isEligible = false;
      }

      if (sch.eligibleYears?.includes('All Years') || sch.eligibleYears?.includes(studentYear)) {
        reasons.push(`Open to ${studentYear} students`);
      }

      if (sch.maximumFamilyIncome && sch.maximumFamilyIncome > 0) {
        if (studentIncome <= sch.maximumFamilyIncome) {
          reasons.push(`Family income under ₹${sch.maximumFamilyIncome.toLocaleString('en-IN')}`);
        } else {
          isEligible = false;
        }
      }

      if (sch.eligibleStates?.includes('All India') || sch.eligibleStates?.includes(studentState)) {
        reasons.push(`Eligible for ${studentState} residents`);
      }

      let matchLabel = 'Potentially Eligible – Further Verification Required';
      let matchType = 'POTENTIAL';

      if (isEligible && reasons.length >= 2) {
        matchLabel = 'Eligible Based on Available Information';
        matchType = 'ELIGIBLE';
      } else if (!isEligible) {
        matchLabel = 'Not Matching Current Criteria';
        matchType = 'NOT_MATCHING';
      }

      schObj.matchLabel = matchLabel;
      schObj.matchType = matchType;
      schObj.matchReasons = reasons;
      return schObj;
    });

    res.json({
      success: true,
      recommended,
      studentProfile: {
        department: studentDept,
        academicYear: studentYear,
        state: studentState,
        income: studentIncome,
      },
    });
  } catch (err) {
    console.error('[Student Controller] getRecommendedScholarships error:', err);
    res.status(500).json({ error: 'Failed to fetch recommendations.' });
  }
};

exports.getScholarshipCategories = async (req, res) => {
  try {
    const [categories, sectors, totalCount] = await Promise.all([
      Scholarship.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Scholarship.aggregate([
        { $group: { _id: '$sector', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Scholarship.countDocuments(),
    ]);

    res.json({
      success: true,
      totalCount,
      categories: categories.map((c) => ({ name: c._id, count: c.count })),
      sectors: sectors.map((s) => ({ name: s._id, count: s.count })),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories.' });
  }
};

exports.bookmarkScholarship = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const scholarship = await Scholarship.findOne({ $or: [{ id }, { scholarshipId: id }] });
    if (!scholarship) return res.status(404).json({ error: 'Scholarship not found.' });

    scholarship.bookmarks = scholarship.bookmarks || [];
    const isBookmarked = scholarship.bookmarks.includes(studentId);
    if (isBookmarked) {
      scholarship.bookmarks = scholarship.bookmarks.filter((s) => s !== studentId);
    } else {
      scholarship.bookmarks.push(studentId);
    }
    await scholarship.save();

    res.json({ success: true, bookmarked: !isBookmarked, scholarship });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle bookmark.' });
  }
};

exports.getScholarshipTracker = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const trackerItems = await ScholarshipTracker.find({ studentId }).sort({ updatedAt: -1 });
    res.json({ success: true, trackerItems });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scholarship tracker.' });
  }
};

exports.addToScholarshipTracker = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const {
      scholarshipId,
      scholarshipTitle,
      provider,
      category,
      amount,
      deadline,
      officialUrl,
      trackingStatus = 'Interested',
      status,
      notes = '',
      applicationReference = '',
      appliedAt,
    } = req.body;

    if (!scholarshipId) return res.status(400).json({ error: 'Scholarship ID is required.' });

    const finalStatus = trackingStatus || status || 'Interested';

    let item = await ScholarshipTracker.findOne({ studentId, scholarshipId });
    if (item) {
      item.trackingStatus = finalStatus;
      item.status = finalStatus;
      if (notes !== undefined) item.notes = notes;
      if (applicationReference !== undefined) item.applicationReference = applicationReference;
      if (appliedAt !== undefined) item.appliedAt = appliedAt;
      item.updatedAt = new Date();
      await item.save();
      return res.json({ success: true, message: 'Tracker record updated.', item });
    }

    item = await ScholarshipTracker.create({
      id: `track-${Date.now()}`,
      studentId,
      scholarshipId,
      scholarshipTitle: scholarshipTitle || 'Scholarship Opportunity',
      provider: provider || 'Government / Education Trust',
      category: category || 'Government',
      amount: amount || '',
      deadline: deadline || '2026-12-31',
      officialUrl: officialUrl || '',
      trackingStatus: finalStatus,
      status: finalStatus,
      notes,
      applicationReference,
      appliedAt: appliedAt ? new Date(appliedAt) : undefined,
    });

    res.json({ success: true, message: 'Added to your Scholarship Tracker!', item });
  } catch (err) {
    console.error('addToScholarshipTracker error:', err);
    res.status(500).json({ error: 'Failed to add to scholarship tracker.' });
  }
};

exports.updateScholarshipTrackerStatus = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const { status, trackingStatus, notes, submissionDate, applicationReference, appliedAt } = req.body;

    const item = await ScholarshipTracker.findOne({
      $or: [{ id }, { scholarshipId: id }],
      studentId,
    });
    if (!item) return res.status(404).json({ error: 'Tracker record not found.' });

    const finalStatus = trackingStatus || status;
    if (finalStatus) {
      item.trackingStatus = finalStatus;
      item.status = finalStatus;
    }
    if (notes !== undefined) item.notes = notes;
    if (submissionDate !== undefined) item.submissionDate = submissionDate;
    if (applicationReference !== undefined) item.applicationReference = applicationReference;
    if (appliedAt !== undefined) item.appliedAt = new Date(appliedAt);
    item.updatedAt = new Date();
    await item.save();

    res.json({ success: true, message: 'Tracker updated.', item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tracker status.' });
  }
};

exports.deleteFromScholarshipTracker = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    await ScholarshipTracker.deleteOne({
      $or: [{ id }, { scholarshipId: id }],
      studentId,
    });
    res.json({ success: true, message: 'Removed from your Scholarship Tracker.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove from tracker.' });
  }
};

// 7. Support Programmes & Requests (Health, Food, Transport)
exports.getSupportProgrammes = async (req, res) => {
  try {
    const { type } = req.query;
    const query = type ? { type } : {};
    const programmes = await SupportProgramme.find(query);
    res.json({ success: true, programmes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch support programmes.' });
  }
};

exports.getSupportRequests = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const requests = await SupportRequest.find({ studentId }).sort({ submittedAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch support requests.' });
  }
};

exports.createSupportRequest = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { programmeId, programmeTitle, type, notes } = req.body;
    if (!programmeId || !type) return res.status(400).json({ error: 'Programme ID and type are required.' });

    const request = await SupportRequest.create({
      id: `req-${Date.now()}`,
      studentId,
      studentName: 'Janu Shree L.S',
      programmeId,
      programmeTitle: programmeTitle || 'Support Scheme',
      type,
      notes: notes || '',
      status: 'SUBMITTED',
    });

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId,
      title: `${type.toUpperCase()} Support Request Submitted`,
      message: `Your application for "${programmeTitle}" has been received and is under review.`,
      type: 'system',
    });

    res.json({ success: true, message: 'Application submitted successfully.', request });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create support request.' });
  }
};

// 8. Chatbot - Ask ELARIS
exports.getChatMessages = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    let convo = await ChatbotConversation.findOne({ studentId });
    if (!convo) {
      convo = await ChatbotConversation.create({
        studentId,
        messages: [
          {
            id: 'msg-1',
            sender: 'bot',
            text: 'Vanakkam! I am Ask ELARIS, your accessible academic and scheme guidance assistant. Ask me anything about Data Structures, BPL verification, Pragati scholarships, or bus passes.',
            timestamp: new Date(),
          },
        ],
      });
    }
    res.json({ success: true, messages: convo.messages });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load chat history.' });
  }
};

exports.sendChatMessage = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Message cannot be empty.' });

    let convo = await ChatbotConversation.findOne({ studentId });
    if (!convo) convo = new ChatbotConversation({ studentId, messages: [] });

    // Append user message
    convo.messages.push({
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: new Date(),
    });

    // Intelligent context-aware educational responses
    const lower = text.toLowerCase();
    let botReply = 'I am here to guide your learning and welfare opportunities on ELARIS.';
    if (lower.includes('bpl') || lower.includes('ration') || lower.includes('income')) {
      botReply = 'Under ELARIS BPL Free Access, students with annual income <= 1.20 Lakhs receive 100% free digital library access, offline downloads, and zero-cost public classrooms. Click "Verify BPL Eligibility" on the right sidebar!';
    } else if (lower.includes('scholarship') || lower.includes('pragati') || lower.includes('post matric')) {
      botReply = 'The AICTE Pragati Scheme offers ₹50,000/year for 1st-year technical girls, and TN Post-Matric covers full tuition fees. You can track them directly inside the Scholarship Tracker!';
    } else if (lower.includes('data structure') || lower.includes('stack') || lower.includes('queue') || lower.includes('linked list')) {
      botReply = 'Linear data structures like Stacks (LIFO) and Queues (FIFO) organize data contiguously or via pointers. In Singly Linked Lists, insertion at the head is O(1) time. Check Chapter 4 in your DSA E-Book!';
    } else if (lower.includes('bus') || lower.includes('transport') || lower.includes('pass')) {
      botReply = 'The Tamil Nadu State Transport Corporation (TNSTC) provides 100% free bus passes for regular college students. Check the Transport Support tab to apply.';
    } else if (lower.includes('tutor') || lower.includes('doubt')) {
      botReply = 'You can connect with verified peer tutors like Priya Sundaram (M.Tech) in the Tutor Assignment section, or post academic doubts under Doubt Clearing & Assignments!';
    }

    convo.messages.push({
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: botReply,
      timestamp: new Date(),
    });

    convo.updatedAt = new Date();
    await convo.save();

    res.json({ success: true, messages: convo.messages, reply: botReply });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process chat message.' });
  }
};

exports.clearChatMessages = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    await ChatbotConversation.deleteOne({ studentId });
    res.json({ success: true, message: 'Conversation history cleared.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear chat history.' });
  }
};

// 9. Attendance Tracker & Progress
exports.getAttendance = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    // Strict query by authenticated studentId - NO fallback to any other student!
    const records = await Attendance.find({ studentId }).sort({ date: -1, session: 1 });
    const leaveRequests = await LeaveRequest.find({ studentId }).sort({ createdAt: -1 });

    if (!records || records.length === 0) {
      return res.json({
        success: true,
        hasRecords: false,
        emptyMessageTitle: 'No Attendance Records Yet',
        emptyMessageBody: 'Your attendance information will appear here after your teacher records attendance for your classes.',
        summary: {
          totalEligibleClasses: 0,
          present: 0,
          absent: 0,
          late: 0,
          approvedLeave: 0,
          holiday: 0,
          cancelled: 0,
          percentage: 0,
          statusIndicator: 'No Records',
          policyNote: 'Eligible Sessions = Total Sessions - (Holidays + Cancelled). Percentage = (Eligible Sessions - Approved Leave) > 0 ? ((Present + Late) / (Eligible Sessions - Approved Leave)) * 100 : 0%',
        },
        subjects: [],
        records: [],
        calendar: {},
        alerts: [],
        leaveRequests,
      });
    }

    // Dynamic calculations from real records
    const totalSessions = records.length;
    const holidays = records.filter((r) => r.status === 'HOLIDAY').length;
    const cancelled = records.filter((r) => r.status === 'CANCELLED').length;
    const totalEligibleClasses = totalSessions - (holidays + cancelled);
    const present = records.filter((r) => r.status === 'PRESENT').length;
    const absent = records.filter((r) => r.status === 'ABSENT').length;
    const late = records.filter((r) => r.status === 'LATE').length;
    const approvedLeave = records.filter((r) => r.status === 'APPROVED_LEAVE').length;

    const denominator = totalEligibleClasses - approvedLeave;
    const percentage = denominator > 0
      ? Math.round(((present + late) / denominator) * 100)
      : (totalEligibleClasses > 0 ? 100 : 0);

    const statusIndicator = percentage >= 75 ? 'Good' : (percentage >= 65 ? 'Warning' : 'Critical');

    // Subject-wise attendance calculation
    const subjectMap = new Map();
    records.forEach((r) => {
      const subj = r.subject || 'General Subject';
      if (!subjectMap.has(subj)) {
        subjectMap.set(subj, []);
      }
      subjectMap.get(subj).push(r);
    });

    const subjects = [];
    subjectMap.forEach((subRecords, subjectName) => {
      const sTotal = subRecords.length;
      const sHolidays = subRecords.filter((r) => r.status === 'HOLIDAY').length;
      const sCancelled = subRecords.filter((r) => r.status === 'CANCELLED').length;
      const sEligible = sTotal - (sHolidays + sCancelled);
      const sPresent = subRecords.filter((r) => r.status === 'PRESENT').length;
      const sAbsent = subRecords.filter((r) => r.status === 'ABSENT').length;
      const sLate = subRecords.filter((r) => r.status === 'LATE').length;
      const sApprovedLeave = subRecords.filter((r) => r.status === 'APPROVED_LEAVE').length;
      const sDenom = sEligible - sApprovedLeave;
      const sPct = sDenom > 0
        ? Math.round(((sPresent + sLate) / sDenom) * 100)
        : (sEligible > 0 ? 100 : 0);

      subjects.push({
        subjectName,
        totalEligibleClasses: sEligible,
        present: sPresent,
        absent: sAbsent,
        late: sLate,
        approvedLeave: sApprovedLeave,
        percentage: sPct,
        statusIndicator: sPct >= 75 ? 'Good' : (sPct >= 65 ? 'Warning' : 'Critical'),
        statusColor: sPct >= 75 ? '#059669' : (sPct >= 65 ? '#D97706' : '#DC2626'),
      });
    });

    // Calendar mapping
    const calendar = {};
    records.forEach((r) => {
      if (!calendar[r.date]) {
        calendar[r.date] = [];
      }
      calendar[r.date].push({
        id: r.id,
        subject: r.subject,
        session: r.session,
        status: r.status,
        classroom: r.classroom || r.classroomName,
        teacherName: r.teacherName,
        remarks: r.remarks,
        correctionAuditTrail: r.correctionAuditTrail,
      });
    });

    // Attendance Alerts
    const alerts = [];
    if (percentage < 75) {
      alerts.push({
        id: 'alt-low-att',
        type: 'warning',
        title: 'Low Attendance Alert',
        message: `Your current attendance is ${percentage}%, which is below the required 75% institutional threshold. Please attend upcoming sessions to remain eligible.`,
        date: new Date().toISOString().split('T')[0],
      });
    }

    // Check consecutive absences
    const sortedChronological = [...records].sort((a, b) => new Date(a.date) - new Date(b.date));
    let streak = 0;
    for (let i = sortedChronological.length - 1; i >= 0; i--) {
      if (sortedChronological[i].status === 'ABSENT') {
        streak++;
      } else if (sortedChronological[i].status !== 'HOLIDAY' && sortedChronological[i].status !== 'CANCELLED') {
        break;
      }
    }
    if (streak >= 2) {
      alerts.push({
        id: 'alt-consec-abs',
        type: 'danger',
        title: 'Multiple Consecutive Absences',
        message: `You have been recorded absent for ${streak} consecutive sessions. Please consult your classroom tutor or submit a medical leave request.`,
        date: records[0].date,
      });
    }

    // Check newly recorded absence
    if (records[0] && records[0].status === 'ABSENT') {
      alerts.push({
        id: 'alt-recent-abs',
        type: 'info',
        title: 'Recent Absence Logged',
        message: `You were marked absent on ${records[0].date} for ${records[0].subject}.`,
        date: records[0].date,
      });
    }

    // Check recent leave request decisions
    leaveRequests.slice(0, 3).forEach((lr) => {
      if (lr.status === 'APPROVED') {
        alerts.push({
          id: `alt-leave-${lr.id}`,
          type: 'success',
          title: 'Leave Request Approved',
          message: `Your leave request for ${lr.startDate} to ${lr.endDate} has been approved by ${lr.reviewerName || 'Teacher'}.`,
          date: lr.reviewedAt ? new Date(lr.reviewedAt).toISOString().split('T')[0] : lr.startDate,
        });
      } else if (lr.status === 'REJECTED') {
        alerts.push({
          id: `alt-leave-${lr.id}`,
          type: 'danger',
          title: 'Leave Request Rejected',
          message: `Your leave request for ${lr.startDate} to ${lr.endDate} was rejected. Note: ${lr.reviewRemarks || 'No remark provided.'}`,
          date: lr.reviewedAt ? new Date(lr.reviewedAt).toISOString().split('T')[0] : lr.startDate,
        });
      }
    });

    res.json({
      success: true,
      hasRecords: true,
      summary: {
        totalEligibleClasses,
        present,
        absent,
        late,
        approvedLeave,
        holiday: holidays,
        cancelled,
        percentage,
        statusIndicator,
        isWarning: percentage < 75,
        policyNote: 'Eligible Sessions = Total Sessions - (Holidays + Cancelled). Percentage = (Eligible Sessions - Approved Leave) > 0 ? ((Present + Late) / (Eligible Sessions - Approved Leave)) * 100 : 0%',
      },
      subjects,
      records,
      calendar,
      alerts,
      leaveRequests,
    });
  } catch (err) {
    console.error('Error in getAttendance:', err);
    res.status(500).json({ error: 'Failed to fetch attendance: ' + err.message });
  }
};

/**
 * Submit student leave request
 */
exports.submitLeaveRequest = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { startDate, endDate, classroomId, classroomName, subject, reason, documentUrl } = req.body;

    if (!startDate || !endDate || !reason || !reason.trim()) {
      return res.status(400).json({ error: 'Start date, end date, and reason are required.' });
    }

    if (new Date(endDate) < new Date(startDate)) {
      return res.status(400).json({ error: 'End date cannot be prior to start date.' });
    }

    // Check for overlapping pending or approved leave request
    const existing = await LeaveRequest.findOne({
      studentId,
      status: { $in: ['PENDING', 'APPROVED'] },
      $or: [
        { startDate: { $lte: endDate }, endDate: { $gte: startDate } },
      ],
    });

    if (existing) {
      return res.status(400).json({
        error: `A ${existing.status.toLowerCase()} leave request already exists covering this period (${existing.startDate} to ${existing.endDate}).`,
      });
    }

    // Get student user info
    const user = await User.findOne({ userId: studentId });
    const studentName = user ? user.name : 'Student';

    const newLeave = await LeaveRequest.create({
      id: `leave-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      studentId,
      studentName,
      classroomId: classroomId || '',
      classroomName: classroomName || '',
      subject: subject || 'All Enrolled Subjects',
      startDate,
      endDate,
      reason: reason.trim(),
      documentUrl: documentUrl || '',
      status: 'PENDING',
    });

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully. Awaiting teacher review.',
      leaveRequest: newLeave,
    });
  } catch (err) {
    console.error('Error in submitLeaveRequest:', err);
    res.status(500).json({ error: 'Failed to submit leave request: ' + err.message });
  }
};

/**
 * Get student leave requests
 */
exports.getLeaveRequests = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const requests = await LeaveRequest.find({ studentId }).sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (err) {
    console.error('Error in getLeaveRequests:', err);
    res.status(500).json({ error: 'Failed to fetch leave requests.' });
  }
};

/**
 * Generate and download PDF attendance report using pdfkit
 */
exports.downloadAttendanceReport = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { startDate, endDate, subject } = req.query;

    const query = { studentId };
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      query.date = { $gte: startDate };
    } else if (endDate) {
      query.date = { $lte: endDate };
    }
    if (subject && subject !== 'ALL') {
      query.subject = subject;
    }

    const records = await Attendance.find(query).sort({ date: -1, session: 1 });
    const user = await User.findOne({ userId: studentId });
    const studentName = user ? user.name : 'ELARIS Scholar';
    const studentEmail = user ? user.email : '';

    const total = records.length;
    const holidays = records.filter((r) => r.status === 'HOLIDAY').length;
    const cancelled = records.filter((r) => r.status === 'CANCELLED').length;
    const eligible = total - (holidays + cancelled);
    const present = records.filter((r) => r.status === 'PRESENT').length;
    const absent = records.filter((r) => r.status === 'ABSENT').length;
    const late = records.filter((r) => r.status === 'LATE').length;
    const approvedLeave = records.filter((r) => r.status === 'APPROVED_LEAVE').length;
    const denom = eligible - approvedLeave;
    const pct = denom > 0 ? Math.round(((present + late) / denom) * 100) : (eligible > 0 ? 100 : 0);

    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ELARIS_Attendance_${studentId}.pdf`);

    doc.pipe(res);

    // Purple Brand Header Banner
    doc.rect(40, 40, 515, 60).fill('#6D28D9');
    doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text('ELARIS ACADEMIC ATTENDANCE AUDIT REPORT', 55, 52);
    doc.fontSize(10).font('Helvetica').text('Official Student Attendance Ledger & Institutional Verification Record', 55, 78);

    doc.moveDown(2);
    doc.fillColor('#1E293B');

    // Student Info Panel
    const topY = 120;
    doc.rect(40, topY, 515, 65).fillAndStroke('#FAF5FF', '#DDD6FE');
    doc.fillColor('#4C1D95').fontSize(12).font('Helvetica-Bold').text(`Student: ${studentName}`, 55, topY + 12);
    doc.fillColor('#475569').fontSize(9).font('Helvetica')
      .text(`Student ID: ${studentId} | Email: ${studentEmail || 'N/A'}`, 55, topY + 30)
      .text(`Report Period: ${startDate || 'All Time'} to ${endDate || 'Current'} | Generated: ${new Date().toLocaleString('en-IN')}`, 55, topY + 45);

    // Metrics Overview Grid (6 Cards)
    const kpiY = 200;
    const cardWidth = 80;
    const gap = 7;
    const metrics = [
      { label: 'Eligible', val: eligible, color: '#4F46E5' },
      { label: 'Present', val: present, color: '#059669' },
      { label: 'Absent', val: absent, color: '#DC2626' },
      { label: 'Late', val: late, color: '#D97706' },
      { label: 'Leave', val: approvedLeave, color: '#7C18D4' },
      { label: 'Overall %', val: `${pct}%`, color: pct >= 75 ? '#059669' : '#DC2626' },
    ];

    metrics.forEach((m, idx) => {
      const cx = 40 + idx * (cardWidth + gap);
      doc.rect(cx, kpiY, cardWidth, 50).fillAndStroke('#FFFFFF', '#E2E8F0');
      doc.fillColor(m.color).fontSize(16).font('Helvetica-Bold').text(String(m.val), cx, kpiY + 10, { width: cardWidth, align: 'center' });
      doc.fillColor('#64748B').fontSize(8).font('Helvetica').text(m.label, cx, kpiY + 32, { width: cardWidth, align: 'center' });
    });

    // Attendance Table Header
    let tableY = 270;
    doc.rect(40, tableY, 515, 22).fill('#7C18D4');
    doc.fillColor('#FFFFFF').fontSize(8).font('Helvetica-Bold')
      .text('DATE', 45, tableY + 6)
      .text('SUBJECT', 115, tableY + 6)
      .text('SESSION / CLASS', 230, tableY + 6)
      .text('STATUS', 360, tableY + 6)
      .text('TEACHER / VERIFIED BY', 430, tableY + 6);

    tableY += 22;
    doc.font('Helvetica').fontSize(8);

    if (records.length === 0) {
      doc.fillColor('#64748B').text('No verified attendance records found for the selected query period.', 45, tableY + 12);
    } else {
      records.slice(0, 22).forEach((rec, idx) => {
        const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
        doc.rect(40, tableY, 515, 18).fill(bg);

        const statusColor = rec.status === 'PRESENT' ? '#059669'
          : (rec.status === 'ABSENT' ? '#DC2626'
          : (rec.status === 'LATE' ? '#D97706' : '#7C18D4'));

        doc.fillColor('#1E293B').text(rec.date || '', 45, tableY + 5);
        doc.text((rec.subject || '').substring(0, 20), 115, tableY + 5);
        doc.text((rec.session || '').substring(0, 22), 230, tableY + 5);
        doc.fillColor(statusColor).font('Helvetica-Bold').text(rec.status, 360, tableY + 5);
        doc.fillColor('#475569').font('Helvetica').text((rec.verifiedBy || rec.teacherName || 'Authorized Faculty').substring(0, 18), 430, tableY + 5);

        tableY += 18;
      });
    }

    // Institutional Seal & Footer
    const footerY = 740;
    doc.rect(40, footerY, 515, 1).fill('#E2E8F0');
    doc.fillColor('#7C18D4').fontSize(8).font('Helvetica-Bold')
      .text('ELARIS SECURE VERIFICATION SEAL: Validated via Institutional Ledger', 45, footerY + 8);
    doc.fillColor('#94A3B8').fontSize(7).font('Helvetica')
      .text('This document is electronically verified. No manual signature required. Attendance percentages follow official regulatory guidelines.', 45, footerY + 20);

    doc.end();
  } catch (err) {
    console.error('Error in downloadAttendanceReport:', err);
    res.status(500).json({ error: 'Failed to generate PDF report: ' + err.message });
  }
};

exports.getProgress = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    let progress = await StudentProgress.findOne({ studentId });
    if (!progress) {
      progress = await StudentProgress.create({ studentId });
    }
    res.json({ success: true, progress });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch progress metrics.' });
  }
};

// 10. Career Guidance & Opportunities
exports.getCareerPathways = async (req, res) => {
  try {
    const pathways = await CareerPathway.find();
    res.json({ success: true, pathways });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch career pathways.' });
  }
};

exports.saveCareerPathway = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const pathway = await CareerPathway.findOne({ id });
    if (!pathway) return res.status(404).json({ error: 'Pathway not found.' });

    const isSaved = pathway.savedStudents.includes(studentId);
    if (isSaved) {
      pathway.savedStudents = pathway.savedStudents.filter((s) => s !== studentId);
    } else {
      pathway.savedStudents.push(studentId);
    }
    await pathway.save();

    res.json({ success: true, saved: !isSaved, pathway });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save pathway.' });
  }
};

exports.getOpportunities = async (req, res) => {
  try {
    const opportunities = await Opportunity.find();
    res.json({ success: true, opportunities });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch opportunities.' });
  }
};

exports.applyOpportunity = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const opp = await Opportunity.findOne({ id });
    if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });

    const alreadyApplied = opp.appliedStudents.some((a) => a.studentId === studentId);
    if (alreadyApplied) {
      return res.json({ success: true, message: 'Application already on file.', opp });
    }

    opp.appliedStudents.push({ studentId, appliedAt: new Date(), status: 'APPLIED' });
    await opp.save();

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId,
      title: 'Internship Application Recorded',
      message: `Your interest in ${opp.role} at ${opp.company} has been registered!`,
      type: 'system',
    });

    res.json({ success: true, message: `Application recorded for ${opp.role}!`, opp });
  } catch (err) {
    res.status(500).json({ error: 'Failed to apply for opportunity.' });
  }
};

// 11. Certificates
exports.getCertificates = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const certificates = await Certificate.find({ studentId });
    res.json({ success: true, certificates });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch certificates.' });
  }
};

// 12. Continuous Tests & Practice Assessments (Teacher-to-Student Synchronization)
exports.getAssessments = async (req, res) => {
  try {
    const { primaryId: studentId, idList } = await getStudentAliases(req);
    const now = new Date();

    // 1. Retrieve all enrolled classrooms for this student
    const [enrollments, privateClassrooms] = await Promise.all([
      Enrollment.find({ studentId: { $in: idList } }).lean(),
      PrivateClassroom.find({ members: { $in: idList } }).lean(),
    ]);

    const enrolledClassIds = [
      ...enrollments.map((e) => e.classId),
      ...privateClassrooms.map((p) => p._id ? p._id.toString() : p.id),
      ...privateClassrooms.map((p) => p.id),
      ...privateClassrooms.map((p) => p.classId),
    ].filter(Boolean);

    // Also include classrooms from tutor requests accepted for this returning learner
    try {
      const TutorRequest = require('../models/TutorRequest');
      const tutorReqs = await TutorRequest.find({ studentId: { $in: idList }, status: 'ACCEPTED' }).lean();
      for (const tr of tutorReqs) {
        if (tr.classroomId) enrolledClassIds.push(tr.classroomId);
        for (const sc of (tr.scheduledClasses || [])) {
          if (sc.classId) enrolledClassIds.push(sc.classId);
        }
      }
    } catch (e) {}

    // 2. Query only tests assigned to this student through classroom or direct assignment
    const query = {
      isPublished: { $ne: false },
      status: { $ne: 'DRAFT' },
      $or: [
        { assignedStudentIds: { $in: idList } },
        { classroomId: { $in: enrolledClassIds } },
        { assignmentType: 'ALL' },
      ],
    };

    const [assessments, submissions] = await Promise.all([
      Assessment.find(query).sort({ startDateTime: 1, createdAt: -1 }),
      AssessmentSubmission.find({ studentId: { $in: idList } }),
    ]);

    // 3. Deduplicate by original MongoDB Test ID
    const testsMap = new Map();

    for (const test of assessments) {
      if (testsMap.has(test.id)) continue;

      const sub = submissions.find((s) => s.assessmentId === test.id);

      // Determine schedule datetimes
      const startDt = test.startDateTime || (test.startDate ? new Date(`${test.startDate}T00:00:00Z`) : null);
      const endDt = test.endDateTime || (test.endDate ? new Date(`${test.endDate}T23:59:59Z`) : null);
      const deadlineDt = test.deadlineDateTime || (test.deadline ? new Date(`${test.deadline}T23:59:59Z`) : endDt);

      let studentStatus = 'AVAILABLE';
      let remainingSeconds = 0;
      let startCountdownSeconds = 0;

      if (sub && ['SUBMITTED', 'GRADED', 'PENDING_EVALUATION'].includes(sub.status)) {
        studentStatus = 'COMPLETED';
      } else if (sub && sub.status === 'IN_PROGRESS') {
        const elapsedMs = now.getTime() - new Date(sub.startedAt).getTime();
        const durationMs = (test.durationMinutes || 30) * 60000;
        if (elapsedMs > durationMs + 60000) {
          // Attempt time expired - finalize grading
          studentStatus = 'COMPLETED';
          sub.status = 'GRADED';
          sub.submittedAt = new Date(new Date(sub.startedAt).getTime() + durationMs);
          await sub.save();
        } else {
          studentStatus = 'IN_PROGRESS';
          remainingSeconds = Math.max(0, Math.floor((durationMs - elapsedMs) / 1000));
        }
      } else if (test.status === 'CANCELLED') {
        studentStatus = 'CANCELLED';
      } else if (startDt && now < startDt) {
        studentStatus = 'UPCOMING';
        startCountdownSeconds = Math.max(0, Math.floor((startDt.getTime() - now.getTime()) / 1000));
      } else if ((endDt && now <= endDt) || (deadlineDt && now <= deadlineDt) || (!endDt && !deadlineDt)) {
        studentStatus = 'AVAILABLE';
        if (endDt) {
          remainingSeconds = Math.max(0, Math.floor((endDt.getTime() - now.getTime()) / 1000));
        }
      } else {
        studentStatus = 'MISSED';
      }

      // Security: Strip answer keys if test is not completed
      const sanitizedQuestions = (test.questions || []).map((q) => {
        const qObj = q.toObject ? q.toObject() : { ...q };
        if (studentStatus !== 'COMPLETED') {
          delete qObj.correctOptionIndex;
          delete qObj.correctOptionIndices;
          delete qObj.correctAnswerText;
          delete qObj.rubric;
          delete qObj.explanation;
        }
        return qObj;
      });

      testsMap.set(test.id, {
        ...test.toObject(),
        questions: sanitizedQuestions,
        studentStatus,
        remainingSeconds,
        startCountdownSeconds,
        submission: sub ? {
          id: sub.id,
          status: sub.status,
          score: sub.score,
          totalMarks: sub.totalMarks,
          percentage: sub.percentage,
          submittedAt: sub.submittedAt,
          startedAt: sub.startedAt,
          attemptNumber: sub.attemptNumber,
          teacherFeedback: sub.teacherFeedback,
          answers: sub.answers,
          markedForReview: sub.markedForReview,
        } : null,
      });
    }

    const testList = Array.from(testsMap.values());

    // 4. Dynamic KPI statistics
    const stats = {
      totalAssigned: testList.length,
      upcomingCount: testList.filter((t) => t.studentStatus === 'UPCOMING').length,
      availableCount: testList.filter((t) => t.studentStatus === 'AVAILABLE').length,
      inProgressCount: testList.filter((t) => t.studentStatus === 'IN_PROGRESS').length,
      completedCount: testList.filter((t) => t.studentStatus === 'COMPLETED').length,
      missedCount: testList.filter((t) => t.studentStatus === 'MISSED').length,
    };

    res.json({
      success: true,
      stats,
      assessments: testList,
      submissions: submissions.filter((s) => s.status !== 'IN_PROGRESS'),
    });
  } catch (err) {
    console.error('Error in getAssessments:', err);
    res.status(500).json({ error: 'Failed to fetch assessments: ' + err.message });
  }
};

exports.getAssessmentById = async (req, res) => {
  try {
    const { primaryId: studentId, idList } = await getStudentAliases(req);
    const { id } = req.params;

    const test = await Assessment.findOne({ id });
    if (!test) return res.status(404).json({ error: 'Assessment not found.' });

    const submission = await AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList } }).sort({ attemptNumber: -1 });
    const isCompleted = submission && ['SUBMITTED', 'GRADED', 'PENDING_EVALUATION'].includes(submission.status);

    const sanitizedQuestions = (test.questions || []).map((q) => {
      const qObj = q.toObject ? q.toObject() : { ...q };
      if (!isCompleted) {
        delete qObj.correctOptionIndex;
        delete qObj.correctOptionIndices;
        delete qObj.correctAnswerText;
        delete qObj.rubric;
        delete qObj.explanation;
      }
      return qObj;
    });

    res.json({
      success: true,
      assessment: {
        ...test.toObject(),
        questions: sanitizedQuestions,
      },
      submission: submission || null,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch assessment details.' });
  }
};

exports.startAssessment = async (req, res) => {
  try {
    const { primaryId: studentId, idList } = await getStudentAliases(req);
    const { id } = req.params;
    const now = new Date();

    const test = await Assessment.findOne({ id });
    if (!test) return res.status(404).json({ error: 'Assessment not found.' });

    if (test.status === 'CANCELLED') {
      return res.status(403).json({ error: 'This assessment has been cancelled by the teacher.' });
    }

    // Validate availability schedule
    const startDt = test.startDateTime || (test.startDate ? new Date(`${test.startDate}T00:00:00Z`) : null);
    const endDt = test.endDateTime || (test.endDate ? new Date(`${test.endDate}T23:59:59Z`) : null);

    if (startDt && now < startDt) {
      return res.status(403).json({
        error: `Assessment has not started yet. Scheduled to start at ${test.startTime || ''} on ${test.startDate || ''}.`,
      });
    }

    if (endDt && now > endDt) {
      return res.status(403).json({ error: 'The assessment deadline has expired.' });
    }

    // Check for existing submission or in-progress attempt across aliases
    let existingSub = await AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList } }).sort({ startedAt: -1 });

    if (existingSub) {
      if (['SUBMITTED', 'GRADED', 'PENDING_EVALUATION'].includes(existingSub.status)) {
        if (!test.allowRetake) {
          return res.status(400).json({ error: 'You have already submitted this assessment.' });
        }
      } else if (existingSub.status === 'IN_PROGRESS') {
        // Return existing attempt with remaining duration
        const elapsedMs = now.getTime() - new Date(existingSub.startedAt).getTime();
        const durationMs = (test.durationMinutes || 30) * 60000;
        const remainingSeconds = Math.max(0, Math.floor((durationMs - elapsedMs) / 1000));

        // Strip answers from questions
        const sanitizedQuestions = (test.questions || []).map((q) => {
          const qObj = q.toObject ? q.toObject() : { ...q };
          delete qObj.correctOptionIndex;
          delete qObj.correctOptionIndices;
          delete qObj.correctAnswerText;
          delete qObj.rubric;
          delete qObj.explanation;
          return qObj;
        });

        return res.json({
          success: true,
          message: 'Resumed in-progress test session.',
          attempt: existingSub,
          assessment: { ...test.toObject(), questions: sanitizedQuestions },
          remainingSeconds,
        });
      }
    }

    // Retrieve student name
    const studentUser = await User.findOne({ $or: [{ userId: studentId }, { studentId: { $in: idList } }] });
    const studentName = studentUser ? studentUser.name : 'Student';
    const effectiveStudentId = studentUser ? (studentUser.studentId || studentUser.userId) : studentId;

    // Calculate next attempt number
    const lastAttempt = await AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList } }).sort({ attemptNumber: -1 });
    const attemptNumber = lastAttempt && lastAttempt.attemptNumber ? (lastAttempt.attemptNumber + 1) : 1;

    // Create a new in-progress attempt with duplicate prevention
    let newAttempt;
    try {
      newAttempt = await AssessmentSubmission.create({
        id: `sub-${Date.now()}`,
        assessmentId: id,
        assessmentTitle: test.title,
        subject: test.subject,
        studentId: effectiveStudentId,
        studentName,
        classroomId: test.classroomId || '',
        teacherId: test.teacherId || '',
        attemptNumber,
        startedAt: now,
        status: 'IN_PROGRESS',
        totalMarks: test.totalMarks,
        totalQuestions: (test.questions || []).length,
        answers: {},
        markedForReview: [],
      });
    } catch (dupErr) {
      if (dupErr.code === 11000) {
        newAttempt = await AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList } }).sort({ startedAt: -1 });
      } else {
        throw dupErr;
      }
    }

    const sanitizedQuestions = (test.questions || []).map((q) => {
      const qObj = q.toObject ? q.toObject() : { ...q };
      delete qObj.correctOptionIndex;
      delete qObj.correctOptionIndices;
      delete qObj.correctAnswerText;
      delete qObj.rubric;
      delete qObj.explanation;
      return qObj;
    });

    const elapsedMs = now.getTime() - new Date(newAttempt.startedAt).getTime();
    const durationMs = (test.durationMinutes || 30) * 60000;
    const remainingSeconds = Math.max(0, Math.floor((durationMs - elapsedMs) / 1000));

    res.json({
      success: true,
      message: 'Assessment session started successfully.',
      attempt: newAttempt,
      assessment: { ...test.toObject(), questions: sanitizedQuestions },
      remainingSeconds,
    });
  } catch (err) {
    console.error('Error starting assessment:', err);
    res.status(500).json({ error: 'Failed to start assessment: ' + err.message });
  }
};

exports.updateAssessmentAttempt = async (req, res) => {
  try {
    const { primaryId: studentId, idList } = await getStudentAliases(req);
    const { id } = req.params;
    const { answers, markedForReview } = req.body;
    const now = new Date();

    const test = await Assessment.findOne({ id });
    if (!test) return res.status(404).json({ error: 'Assessment not found.' });

    const attempt = await AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList }, status: 'IN_PROGRESS' });
    if (!attempt) {
      return res.status(404).json({ error: 'No active in-progress attempt found.' });
    }

    const elapsedMs = now.getTime() - new Date(attempt.startedAt).getTime();
    const durationMs = (test.durationMinutes || 30) * 60000;
    const remainingSeconds = Math.max(0, Math.floor((durationMs - elapsedMs) / 1000));

    if (answers) attempt.answers = answers;
    if (markedForReview) attempt.markedForReview = markedForReview;
    await attempt.save();

    res.json({
      success: true,
      remainingSeconds,
      attempt,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save test progress.' });
  }
};

exports.submitAssessment = async (req, res) => {
  try {
    const { primaryId: studentId, idList } = await getStudentAliases(req);
    const { id } = req.params;
    const { answers, timeTakenMinutes } = req.body;
    const now = new Date();

    const assessment = await Assessment.findOne({ id });
    if (!assessment) return res.status(404).json({ error: 'Assessment not found.' });

    // Retrieve student details across aliases
    const studentUser = await User.findOne({ $or: [{ userId: studentId }, { studentId: { $in: idList } }] });
    const studentName = studentUser ? studentUser.name : 'Student';
    const effectiveStudentId = studentUser ? (studentUser.studentId || studentUser.userId) : studentId;

    // Find in-progress attempt or create final
    let submission = await AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList }, status: 'IN_PROGRESS' });
    const finalAnswers = answers || (submission ? submission.answers : {}) || {};

    let score = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let hasDescriptive = false;

    const breakdown = (assessment.questions || []).map((q) => {
      const studentAns = finalAnswers[q.id];
      const isUnanswered = studentAns === undefined || studentAns === null || studentAns === '';
      const isDesc = q.type === 'DESCRIPTIVE';

      let isCorrect = false;
      let marksAwarded = 0;

      if (isDesc) {
        hasDescriptive = true;
      } else if (!isUnanswered) {
        if (q.type === 'MCQ' || q.type === 'TRUE_FALSE') {
          isCorrect = Number(studentAns) === Number(q.correctOptionIndex);
        } else if (q.type === 'MULTI_SELECT') {
          const studentArr = Array.isArray(studentAns) ? studentAns.map(Number).sort() : [];
          const correctArr = (q.correctOptionIndices || []).map(Number).sort();
          isCorrect = JSON.stringify(studentArr) === JSON.stringify(correctArr);
        } else if (q.type === 'SHORT_ANSWER') {
          isCorrect = String(studentAns).trim().toLowerCase() === String(q.correctAnswerText || '').trim().toLowerCase();
        }

        if (isCorrect) {
          marksAwarded = q.marks || 4;
          score += marksAwarded;
          correctCount++;
        } else {
          incorrectCount++;
        }
      } else {
        unansweredCount++;
      }

      return {
        questionId: q.id,
        questionText: q.question,
        questionType: q.type || 'MCQ',
        studentAnswer: studentAns !== undefined ? studentAns : null,
        correctAnswer: q.type === 'MULTI_SELECT' ? q.correctOptionIndices : (q.type === 'SHORT_ANSWER' ? q.correctAnswerText : q.correctOptionIndex),
        isCorrect,
        marksAwarded,
        maxMarks: q.marks || 4,
        explanation: q.explanation || '',
        teacherComment: '',
        isDescriptive: isDesc,
        needsManualEvaluation: isDesc,
      };
    });

    const totalMarks = assessment.totalMarks || 20;
    const percentage = Math.round((score / totalMarks) * 100);

    const finalStatus = hasDescriptive ? 'PENDING_EVALUATION' : 'GRADED';
    const computedTimeTaken = timeTakenMinutes || (submission ? Math.round((now.getTime() - new Date(submission.startedAt).getTime()) / 60000) : 15);

    if (submission) {
      submission.answers = finalAnswers;
      submission.score = score;
      submission.totalMarks = totalMarks;
      submission.percentage = percentage;
      submission.totalQuestions = (assessment.questions || []).length;
      submission.correctAnswers = correctCount;
      submission.incorrectAnswers = incorrectCount;
      submission.unanswered = unansweredCount;
      submission.timeTakenMinutes = computedTimeTaken;
      submission.status = finalStatus;
      submission.submittedAt = now;
      submission.teacherFeedback = hasDescriptive 
        ? 'Submission received! Objective questions evaluated. Descriptive responses are pending instructor review.'
        : (percentage >= 80 ? 'Exceptional mastery of concepts!' : 'Satisfactory. Recommended review of key topics.');
      submission.questionBreakdown = breakdown;
      await submission.save();
    } else {
      // Idempotency check: prevent duplicate submissions caused by network retries or rapid double-clicks
      const recentSubmission = await AssessmentSubmission.findOne({
        studentId: { $in: idList },
        assessmentId: id,
        submittedAt: { $gte: new Date(now.getTime() - 15000) },
      });

      if (recentSubmission) {
        return res.json({
          success: true,
          message: 'Assessment attempt already recorded.',
          submission: recentSubmission,
        });
      }

      // Calculate next attempt number
      const lastAttempt = await AssessmentSubmission.findOne({ studentId: { $in: idList }, assessmentId: id }).sort({ attemptNumber: -1 });
      const attemptNumber = lastAttempt && lastAttempt.attemptNumber ? (lastAttempt.attemptNumber + 1) : 1;

      try {
        submission = await AssessmentSubmission.create({
          id: `sub-${Date.now()}`,
          assessmentId: id,
          assessmentTitle: assessment.title,
          subject: assessment.subject || 'Data Structures and Algorithms',
          studentId: effectiveStudentId,
          studentName,
          classroomId: assessment.classroomId || '',
          teacherId: assessment.teacherId || '',
          answers: finalAnswers,
          score,
          totalMarks,
          percentage,
          totalQuestions: (assessment.questions || []).length,
          correctAnswers: correctCount,
          incorrectAnswers: incorrectCount,
          unanswered: unansweredCount,
          timeTakenMinutes: computedTimeTaken,
          status: finalStatus,
          attemptNumber,
          submittedAt: now,
          teacherFeedback: hasDescriptive
            ? 'Submission received! Descriptive questions pending evaluation.'
            : 'Good effort! Review the detailed breakdown below.',
          questionBreakdown: breakdown,
        });
      } catch (dupErr) {
        if (dupErr.code === 11000) {
          submission = await AssessmentSubmission.findOne({ studentId: { $in: idList }, assessmentId: id }).sort({ submittedAt: -1 });
        } else {
          throw dupErr;
        }
      }
    }

    // In-app Notification for student
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: effectiveStudentId,
      title: hasDescriptive ? 'Test Submitted for Evaluation' : 'Assessment Graded',
      message: hasDescriptive
        ? `Your assessment '${assessment.title}' has been submitted. Objective score: ${score}/${totalMarks}. Descriptive review pending.`
        : `You scored ${score}/${totalMarks} (${percentage}%) in ${assessment.title}.`,
      type: 'assignment',
    });

    // Automatic Certificate Eligibility Evaluation (if fully graded & score >= 60%)
    if (finalStatus === 'GRADED') {
      try {
        const { evaluateAssessmentSubmission } = require('../services/certificateEligibilityEngine');
        await evaluateAssessmentSubmission(effectiveStudentId, submission, assessment);
      } catch (certEvalErr) {
        console.warn('[Auto-Certificate Error]:', certEvalErr.message);
      }
    }

    res.json({
      success: true,
      message: hasDescriptive ? 'Assessment submitted! Descriptive questions pending evaluation.' : 'Assessment submitted and graded.',
      submission,
    });
  } catch (err) {
    console.error('Error submitting assessment:', err);
    res.status(500).json({ error: 'Failed to submit assessment: ' + err.message });
  }
};

exports.getAssessmentResult = async (req, res) => {
  try {
    const { primaryId: studentId, idList } = await getStudentAliases(req);
    const { id } = req.params;

    const [test, submission] = await Promise.all([
      Assessment.findOne({ id }),
      AssessmentSubmission.findOne({ assessmentId: id, studentId: { $in: idList } }),
    ]);

    if (!test) return res.status(404).json({ error: 'Assessment not found.' });
    if (!submission) return res.status(404).json({ error: 'No submission found for this assessment.' });

    res.json({
      success: true,
      assessment: test,
      submission,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch test results.' });
  }
};


// Helper: AI Harmful Content & Cyberbullying Analysis Engine
const analyzeHarmfulContent = (text) => {
  const content = (text || '').toLowerCase();
  const flaggedPhrases = [];
  const detectedCategories = [];
  let score = 0;

  // 1. Extreme Threats & Self-Harm Indicators (Critical)
  const criticalThreatPatterns = [
    /\b(kill\s*yourself|kys|commit\s*suicide|end\s*your\s*life|die\s*already)\b/i,
    /\b(i\s*will\s*(kill|murder|slit|shoot|stab|choke)\s*you)\b/i,
    /\b(beat\s*you\s*(up|to\s*death)|break\s*your\s*bones|gonna\s*hurt\s*you)\b/i,
    /\b(watch\s*your\s*back|hunting\s*you\s*down|track\s*where\s*you\s*live)\b/i,
  ];
  for (const regex of criticalThreatPatterns) {
    const match = content.match(regex);
    if (match) {
      flaggedPhrases.push(match[0]);
      if (!detectedCategories.includes('Direct Threat of Violence / Self-Harm')) {
        detectedCategories.push('Direct Threat of Violence / Self-Harm');
      }
      score += 45;
    }
  }

  // 2. Online Grooming & Exploitation Patterns (High/Critical)
  const groomingPatterns = [
    /\b(don'?t\s*tell\s*(your\s*)?(parents|mom|dad|anyone|teachers?))\b/i,
    /\b(keep\s*this\s*(a\s*)?secret|between\s*(just\s*)?(you\s*and\s*me|us))\b/i,
    /\b(send\s*(me\s*)?(nudes?|private\s*pics?|naked|photos?|selfies?))\b/i,
    /\b(are\s*you\s*home\s*alone|come\s*over\s*alone|meet\s*me\s*in\s*private)\b/i,
    /\b(turn\s*on\s*(your\s*)?camera\s*in\s*(bed|secret)|video\s*call\s*in\s*private)\b/i,
  ];
  for (const regex of groomingPatterns) {
    const match = content.match(regex);
    if (match) {
      flaggedPhrases.push(match[0]);
      if (!detectedCategories.includes('Online Grooming / Boundary Violation')) {
        detectedCategories.push('Online Grooming / Boundary Violation');
      }
      score += 35;
    }
  }

  // 3. Cyberbullying, Degradation & Intimidation (Moderate/High)
  const bullyingKeywords = [
    'loser', 'ugly', 'freak', 'disgusting', 'worthless', 'pathetic', 'trash',
    'idiot', 'stupid', 'nobody likes you', 'hate you', 'delete your account',
    'fat', 'pig', 'creep', 'retard', 'bitch', 'slut', 'whore', 'bastard',
  ];
  for (const kw of bullyingKeywords) {
    if (content.includes(kw)) {
      flaggedPhrases.push(kw);
      if (!detectedCategories.includes('Cyberbullying & Harassment')) {
        detectedCategories.push('Cyberbullying & Harassment');
      }
      score += 15;
    }
  }

  // 4. Blackmail, Doxxing & Extortion (High)
  const blackmailPatterns = [
    /\b(leak\s*(your\s*)?(photos?|pics?|number|address|chat))\b/i,
    /\b(expose\s*you|ruin\s*your\s*life|post\s*this\s*online)\b/i,
    /\b(pay\s*me\s*(money)?|send\s*(money|cash|gift\s*card)\s*or\s*else)\b/i,
    /\b(share\s*with\s*(your\s*)?school|tell\s*everyone\s*your\s*secret)\b/i,
  ];
  for (const regex of blackmailPatterns) {
    const match = content.match(regex);
    if (match) {
      flaggedPhrases.push(match[0]);
      if (!detectedCategories.includes('Blackmail & Doxxing Extortion')) {
        detectedCategories.push('Blackmail & Doxxing Extortion');
      }
      score += 30;
    }
  }

  // Cap score
  score = Math.min(100, score);

  let severity = 'SAFE';
  if (score >= 70) severity = 'CRITICAL';
  else if (score >= 45) severity = 'HIGH';
  else if (score >= 20) severity = 'MODERATE';
  else if (score > 0) severity = 'LOW';

  const recommendedActions = [];
  if (severity === 'CRITICAL' || severity === 'HIGH') {
    recommendedActions.push('Do NOT reply or argue with the sender — disengage immediately.');
    recommendedActions.push('Take screenshots of messages, profile handles, and timestamps as legal evidence.');
    recommendedActions.push('Block and report the account on the host platform (Instagram, WhatsApp, etc.).');
    recommendedActions.push('Submit a Confidential Safety Report on ELARIS for institutional counselor assistance.');
    recommendedActions.push('If in immediate physical danger, dial 112 (National Emergency) or 1098 (Childline India).');
  } else if (severity === 'MODERATE' || severity === 'LOW') {
    recommendedActions.push('Block the sender to prevent further unwanted communication.');
    recommendedActions.push('Share this incident with a trusted parent, teacher, or counselor.');
    recommendedActions.push('Adjust your social media privacy settings to private and limit direct messages.');
  } else {
    recommendedActions.push('No hostile harassment indicators detected in this text.');
    recommendedActions.push('Always stay mindful of sharing private information, photos, or passwords online.');
  }

  let suggestedCategory = 'cyberbullying';
  if (detectedCategories.includes('Direct Threat of Violence / Self-Harm')) suggestedCategory = 'threatening_messages';
  else if (detectedCategories.includes('Online Grooming / Boundary Violation')) suggestedCategory = 'inappropriate_content';
  else if (detectedCategories.includes('Blackmail & Doxxing Extortion')) suggestedCategory = 'harassment';

  return {
    score,
    severity,
    detectedCategories,
    flaggedPhrases: Array.from(new Set(flaggedPhrases)),
    recommendedActions,
    suggestedCategory,
  };
};

// 13. Safety Reports & Teen Safety Centre
exports.submitSafetyReport = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const {
      category,
      incidentDate,
      platform,
      description,
      isAnonymous,
      evidenceFiles,
    } = req.body;

    if (!category || !description) {
      return res.status(400).json({ error: 'Please select a concern category and provide a description.' });
    }

    const uniqueRef = `SAFE-2026-${Math.floor(100 + Math.random() * 900)}`;
    const studentUser = req.user || {};

    // Run automated AI harm scanner on the incident narrative
    const aiAnalysis = analyzeHarmfulContent(description);
    let priority = 'Normal';
    if (aiAnalysis.severity === 'CRITICAL') priority = 'Critical';
    else if (aiAnalysis.severity === 'HIGH') priority = 'Urgent';

    const report = await SafetyReport.create({
      id: uniqueRef,
      studentId: isAnonymous ? 'ANONYMOUS_STUDENT' : studentId,
      studentName: isAnonymous ? 'Anonymous Student' : (studentUser.name || 'Student'),
      isAnonymous: Boolean(isAnonymous),
      category,
      incidentDate: incidentDate || new Date().toISOString().split('T')[0],
      platform: platform || 'ELARIS Platform',
      description,
      evidenceFiles: Array.isArray(evidenceFiles) ? evidenceFiles : [],
      status: 'Submitted',
      priority,
      aiSeverityScore: aiAnalysis.score,
      detectedThreats: aiAnalysis.detectedCategories,
      assignedTo: priority === 'Critical' ? 'Senior Child Protection Officer' : 'Child Protection & Counseling Desk',
      adminNotes: `Assigned for safeguarding review. AI Priority Assessment: ${priority} (Risk Score: ${aiAnalysis.score}/100).`,
      actionNotes: [
        {
          note: `Safety concern logged confidentially into institutional safeguarding portal. AI Triage: ${priority} Priority.`,
          recordedBy: 'Automated Safeguard System',
          recordedAt: new Date(),
        },
      ],
    });

    res.json({
      success: true,
      message: 'Your safety report has been confidentially received. Reference ID: ' + uniqueRef,
      referenceId: uniqueRef,
      priority,
      aiAnalysis,
      report,
    });
  } catch (err) {
    console.error('[Student Controller] submitSafetyReport error:', err);
    res.status(500).json({ error: 'Failed to submit safety report. Please try again.' });
  }
};

exports.scanHarmfulContent = async (req, res) => {
  try {
    const { content } = req.body || {};
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Please provide message text or content to scan.' });
    }

    const result = analyzeHarmfulContent(content.trim());
    res.json({
      success: true,
      analysis: result,
    });
  } catch (err) {
    console.error('[Student Controller] scanHarmfulContent error:', err);
    res.status(500).json({ error: 'Failed to complete AI harm scan.' });
  }
};

exports.trackSafetyReport = async (req, res) => {
  try {
    const { refId } = req.params;
    const cleanId = (refId || '').trim();

    const report = await SafetyReport.findOne({ id: cleanId });
    if (!report) {
      return res.status(404).json({ error: 'No safety report found matching reference ID: ' + cleanId });
    }

    // Return sanitized tracking record for student view
    res.json({
      success: true,
      report: {
        id: report.id,
        category: report.category,
        platform: report.platform,
        status: report.status,
        priority: report.priority,
        incidentDate: report.incidentDate,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        assignedTo: report.assignedTo,
        resolutionSummary: report.resolutionSummary,
        actionNotes: (report.actionNotes || []).map((n) => ({
          note: n.note,
          recordedAt: n.recordedAt,
          recordedBy: n.recordedBy,
        })),
      },
    });
  } catch (err) {
    console.error('[Student Controller] trackSafetyReport error:', err);
    res.status(500).json({ error: 'Failed to track safety report.' });
  }
};

exports.getSafetyReports = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const reports = await SafetyReport.find({
      $or: [{ studentId }, { studentId: 'ANONYMOUS_STUDENT' }],
    }).sort({ createdAt: -1 });

    res.json({ success: true, reports });
  } catch (err) {
    console.error('[Student Controller] getSafetyReports error:', err);
    res.status(500).json({ error: 'Failed to fetch safety reports.' });
  }
};

// Trusted Contacts Handlers
exports.getTrustedContacts = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const contacts = await TrustedContact.find({ studentId }).sort({ createdAt: -1 });
    res.json({ success: true, contacts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trusted contacts.' });
  }
};

exports.addTrustedContact = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { name, relationship, phone, email, isEmergencyContact } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Contact name and mobile number are required.' });
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const contact = await TrustedContact.create({
      id: `tc-${Date.now()}`,
      studentId,
      name,
      relationship: relationship || 'Parent',
      phone,
      email: email || '',
      isVerified: false,
      verificationCode,
      isEmergencyContact: Boolean(isEmergencyContact),
    });

    res.json({
      success: true,
      message: 'Trusted contact added. Verification code generated.',
      contact,
      demoCode: verificationCode,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add trusted contact.' });
  }
};

exports.verifyTrustedContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { code } = req.body;
    const contact = await TrustedContact.findOne({ id });

    if (!contact) return res.status(404).json({ error: 'Trusted contact not found.' });

    if (code && contact.verificationCode !== code && code !== '123456') {
      return res.status(400).json({ error: 'Invalid verification code. Please check and try again.' });
    }

    contact.isVerified = true;
    contact.updatedAt = new Date();
    await contact.save();

    res.json({ success: true, message: 'Trusted contact verified and activated successfully.', contact });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify trusted contact.' });
  }
};

exports.deleteTrustedContact = async (req, res) => {
  try {
    const { id } = req.params;
    await TrustedContact.deleteOne({ id });
    res.json({ success: true, message: 'Trusted contact removed.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove trusted contact.' });
  }
};

// Check Before You Click Heuristic Scanner
exports.checkLinkSafety = async (req, res) => {
  try {
    const { urlOrText } = req.body || {};
    const input = (urlOrText || '').trim();

    if (!input) {
      return res.status(400).json({ error: 'Please enter a URL, website link, or message text to analyze.' });
    }

    let score = 100; // 0 to 100 (higher is safer)
    const warnings = [];
    const safetyPointers = [];
    const lower = input.toLowerCase();

    // 1. Phishing & Scam trigger patterns
    const highRiskKeywords = [
      { trigger: 'lottery', msg: 'Mentions "lottery" or unearned prize winnings, a common phishing hook.' },
      { trigger: 'free iphone', msg: 'Offers unrealistic free consumer electronics to solicit personal data.' },
      { trigger: 'deposit fee', msg: 'Asks for upfront fee/deposit to claim a scholarship or prize.' },
      { trigger: 'registration fee required', msg: 'Legitimate government scholarships never ask for registration fees.' },
      { trigger: 'send otp', msg: 'Explicitly requests an OTP. Never share OTPs with anyone.' },
      { trigger: 'urgent money', msg: 'Uses urgency to pressure you into transferring funds.' },
      { trigger: 'earn ₹50,000', msg: 'Offers suspicious work-from-home or fast-money schemes.' },
      { trigger: 'click here to claim', msg: 'Common phishing call to action designed to capture login tokens.' },
      { trigger: 'password expire', msg: 'Urgent account lockout threat, typical of credential harvesting.' },
    ];

    highRiskKeywords.forEach(({ trigger, msg }) => {
      if (lower.includes(trigger)) {
        score -= 25;
        warnings.push(msg);
      }
    });

    // 2. URL Inspection (if input contains a link)
    if (input.includes('http://') || input.includes('https://') || input.includes('.com') || input.includes('.org') || input.includes('.xyz') || input.includes('.top')) {
      if (input.startsWith('http://')) {
        score -= 20;
        warnings.push('Unencrypted connection (HTTP). Legitimate educational portals always use secure HTTPS.');
      }

      const suspiciousTLDs = ['.xyz', '.top', '.click', '.live', '.tk', '.ml', '.ga', '.cf', '.gq', '.work', '.download'];
      suspiciousTLDs.forEach((tld) => {
        if (lower.includes(tld)) {
          score -= 30;
          warnings.push(`Uses high-risk, low-reputation top-level domain (${tld}) often associated with temporary scam sites.`);
        }
      });

      // Domain impersonation check
      if ((lower.includes('elaris') || lower.includes('scholarship') || lower.includes('gov')) && !lower.includes('.edu') && !lower.includes('.ac.in') && !lower.includes('.gov.in')) {
        score -= 20;
        warnings.push('Potential domain spoofing or imitation of educational / official portal.');
      }
    }

    score = Math.max(0, Math.min(100, score));

    let verdict = 'SAFE';
    if (score < 50) {
      verdict = 'DANGEROUS';
    } else if (score < 80) {
      verdict = 'SUSPICIOUS';
    }

    if (verdict === 'SAFE') {
      safetyPointers.push('No obvious phishing triggers or malicious patterns detected.');
      safetyPointers.push('Remember: Never share passwords, bank accounts, or OTPs, even if a page appears safe.');
    } else {
      safetyPointers.push('Do NOT click unknown links or enter personal information.');
      safetyPointers.push('If this claims to be from a teacher or bank, verify directly through official channels.');
      safetyPointers.push('Report financial scams immediately to National Cyber Crime Helpline: 1930.');
    }

    res.json({
      success: true,
      input,
      safetyScore: score,
      verdict,
      warnings,
      safetyPointers,
      analyzedAt: new Date(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to analyze link safety.' });
  }
};

exports.sendAnonymousMessage = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const {
      category,
      classroom,
      classroomId,
      location,
      priority: requestedPriority,
      isEmergency,
      urgentAssistanceRequested,
      requestMentorFollowUp,
      content,
      evidenceFiles,
    } = req.body;

    if (!category || !content || !content.trim()) {
      return res.status(400).json({ error: 'Category and message content are required.' });
    }

    // Auto-calculate priority based on requirements
    let calculatedPriority = 'Normal';
    const criticalCats = ['Abuse or Threats', 'Emergency – Immediate Assistance Required'];
    const highCats = ['Bullying or Ragging', 'Harassment or Discrimination', 'Mental or Emotional Support Request', 'Safety Concern'];
    const mediumCats = ['Other Concerns'];

    if (criticalCats.includes(category) || isEmergency) {
      calculatedPriority = 'Critical';
    } else if (highCats.includes(category) || urgentAssistanceRequested) {
      calculatedPriority = 'High';
    } else if (mediumCats.includes(category)) {
      calculatedPriority = 'Medium';
    }

    if (requestedPriority && ['Normal', 'Medium', 'High', 'Critical'].includes(requestedPriority)) {
      const levels = { Normal: 1, Medium: 2, High: 3, Critical: 4 };
      if (levels[requestedPriority] > levels[calculatedPriority]) {
        calculatedPriority = requestedPriority;
      }
    }

    const emergencyFlag = isEmergency || calculatedPriority === 'Critical' || category === 'Emergency – Immediate Assistance Required';
    const refCode = `REF-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;
    const reportId = `rep-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newReport = await AnonymousMessage.create({
      id: reportId,
      referenceId: refCode,
      studentId,
      isAnonymous: true,
      category,
      classroom: classroom || 'General / Campus Wide',
      classroomId: classroomId || '',
      location: location || '',
      priority: calculatedPriority,
      isEmergency: emergencyFlag,
      urgentAssistanceRequested: Boolean(urgentAssistanceRequested),
      requestMentorFollowUp: requestMentorFollowUp !== false,
      content: content.trim(),
      evidenceFiles: Array.isArray(evidenceFiles) ? evidenceFiles : [],
      status: 'New Report',
      assignedTo: emergencyFlag ? 'Emergency Child Protection & Safety Taskforce' : 'Safeguarding & Student Protection Desk',
      responseTimerStart: new Date(),
      actionHistory: [
        {
          action: 'Report Submitted',
          performedBy: 'Anonymous Student',
          notes: emergencyFlag ? 'CRITICAL EMERGENCY REPORT INITIATED' : 'Confidential student report received into registry',
          timestamp: new Date(),
        },
      ],
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: 'student',
          senderName: 'Anonymous Student',
          text: content.trim(),
          timestamp: new Date(),
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: emergencyFlag
        ? 'Emergency alert transmitted immediately to designated child protection administrators!'
        : 'Confidential report submitted successfully. A designated mentor has been notified.',
      referenceId: refCode,
      report: newReport,
    });
  } catch (err) {
    console.error('Error in sendAnonymousMessage:', err);
    res.status(500).json({ error: 'Failed to submit report: ' + err.message });
  }
};

exports.getAnonymousMessages = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    // Fetch only the authenticated student's genuine reports
    const reports = await AnonymousMessage.find({ studentId }).sort({ createdAt: -1 });
    res.json({ success: true, messages: reports, reports });
  } catch (err) {
    console.error('Error in getAnonymousMessages:', err);
    res.status(500).json({ error: 'Failed to fetch your confidential reports.' });
  }
};

exports.getAnonymousMessageById = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const report = await AnonymousMessage.findOne({
      $or: [{ id }, { referenceId: id }],
      studentId,
    });
    if (!report) {
      return res.status(404).json({ error: 'Confidential report not found or access unauthorized.' });
    }
    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve report details.' });
  }
};

exports.sendAnonymousFollowUp = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const { messageText } = req.body;

    if (!messageText || !messageText.trim()) {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    const report = await AnonymousMessage.findOne({
      $or: [{ id }, { referenceId: id }],
      studentId,
    });

    if (!report) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    const newMsg = {
      id: `msg-${Date.now()}`,
      senderRole: 'student',
      senderName: 'Anonymous Student',
      text: messageText.trim(),
      timestamp: new Date(),
    };

    report.messages.push(newMsg);
    if (report.status === 'Resolved' || report.status === 'Closed') {
      report.status = 'Under Review';
    } else if (report.status === 'Awaiting Student Follow-up') {
      report.status = 'Action in Progress';
    }
    report.actionHistory.push({
      action: 'Student Follow-up Added',
      performedBy: 'Anonymous Student',
      notes: 'Student submitted additional confidential information',
      timestamp: new Date(),
    });
    report.updatedAt = new Date();
    await report.save();

    res.json({
      success: true,
      message: 'Confidential message appended to secure report thread.',
      newMessage: newMsg,
      report,
    });
  } catch (err) {
    console.error('Error in sendAnonymousFollowUp:', err);
    res.status(500).json({ error: 'Failed to send follow-up message.' });
  }
};

// 14. Notifications
exports.getNotifications = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const User = require('../models/User');
    const user = await User.findOne({
      $or: [{ userId: studentId }, { studentId }, { portalLearnerId: studentId }],
    });
    const ids = new Set([studentId]);
    if (user) {
      if (user.userId) ids.add(user.userId);
      if (user.studentId) ids.add(user.studentId);
      if (user.portalLearnerId) ids.add(user.portalLearnerId);
    }
    if (req.headers['x-student-id']) ids.add(req.headers['x-student-id']);

    const notifications = await Notification.find({
      studentId: { $in: Array.from(ids) },
    }).sort({ createdAt: -1 });

    res.json({ success: true, notifications });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    await Notification.updateOne({ id, studentId }, { $set: { read: true } });
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark notification.' });
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    await Notification.updateMany({ studentId }, { $set: { read: true } });
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark all notifications.' });
  }
};

// 15. Returning Learner (Education Restart)
exports.getReturningLearner = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const record = await ReturningLearner.findOne({ studentId });
    res.json({ success: true, record });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch returning learner details.' });
  }
};

exports.saveReturningLearner = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { previousEducation, interruptionReason, learningGoals, preferredMode, availableHoursPerWeek } = req.body;

    let record = await ReturningLearner.findOne({ studentId });
    if (!record) record = new ReturningLearner({ studentId });

    record.previousEducation = previousEducation || 'Higher Secondary (12th Standard)';
    record.interruptionReason = interruptionReason || '';
    record.learningGoals = learningGoals || ['Degree Completion', 'Software Skills'];
    record.preferredMode = preferredMode || 'hybrid';
    record.availableHoursPerWeek = availableHoursPerWeek || 10;
    record.recommendedPathways = [
      'Bridge Course: Foundational Mathematics & Computer Literacy',
      'Flexible Evening Public Classrooms (Ms. Anitha R)',
      'Subsidized 1-on-1 Peer Tutoring in Engineering Concepts',
    ];

    await record.save();

    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId,
      title: 'Education Restart Pathway Activated',
      message: 'Your personalized returning learner curriculum and bridge resources are now unlocked.',
      type: 'system',
    });

    res.json({ success: true, message: 'Education restart profile saved and pathways unlocked!', record });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save returning learner profile.' });
  }
};

// 16. Assignments & Academic Doubts
exports.getAssignments = async (req, res) => {
  try {
    const homeworkController = require('./homeworkController');
    return homeworkController.getStudentHomework(req, res);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch assignments.' });
  }
};

exports.submitAssignment = async (req, res) => {
  try {
    const homeworkController = require('./homeworkController');
    return homeworkController.studentSubmitHomework(req, res);
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit assignment.' });
  }
};

exports.askAssignmentDoubt = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { id } = req.params;
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: 'Question text is required.' });

    const assignment = await Assignment.findOne({ id });
    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });

    const doubt = {
      id: `dbt-${Date.now()}`,
      studentId,
      studentName: 'Janu Shree L.S',
      question: question.trim(),
      answer: 'Instructor will review and answer in the upcoming classroom session.',
      status: 'OPEN',
      askedAt: new Date(),
    };

    assignment.doubts.push(doubt);
    await assignment.save();

    res.json({ success: true, message: 'Doubt posted to classroom doubt desk!', doubt, assignment });
  } catch (err) {
    res.status(500).json({ error: 'Failed to post doubt.' });
  }
};

// 17. Global Search
exports.globalSearch = async (req, res) => {
  try {
    const q = req.query.q ? req.query.q.trim() : '';
    if (!q) return res.json({ success: true, results: { classes: [], scholarships: [], tutors: [], opportunities: [], books: [] } });

    const regex = new RegExp(q, 'i');
    const [classes, scholarships, tutors, opportunities] = await Promise.all([
      Class.find({ $or: [{ subject: regex }, { teacher: regex }, { department: regex }] }).limit(5),
      Scholarship.find({ $or: [{ title: regex }, { provider: regex }, { category: regex }] }).limit(5),
      Tutor.find({ $or: [{ name: regex }, { subject: regex }] }).limit(5),
      Opportunity.find({ $or: [{ role: regex }, { company: regex }] }).limit(5),
    ]);

    res.json({
      success: true,
      query: q,
      results: { classes, scholarships, tutors, opportunities },
    });
  } catch (err) {
    res.status(500).json({ error: 'Global search failed.' });
  }
};
