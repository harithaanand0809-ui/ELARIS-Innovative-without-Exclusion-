const Tutor = require('../models/Tutor');
const TutorRequest = require('../models/TutorRequest');
const User = require('../models/User');
const Notification = require('../models/Notification');

// GET /api/teacher/tutor-requests
// Returns mentorship requests for the teacher/tutor portal
exports.getTeacherTutorRequests = async (req, res) => {
  try {
    const { status, mentorshipType, tutorId } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (mentorshipType && mentorshipType !== 'ALL') {
      filter.mentorshipType = mentorshipType.toUpperCase();
    }
    if (tutorId) {
      filter.tutorId = tutorId;
    }

    const requests = await TutorRequest.find(filter).sort({ createdAt: -1 });

    // Summary statistics
    const allReqs = await TutorRequest.find();
    const stats = {
      total: allReqs.length,
      pending: allReqs.filter((r) => r.status === 'Pending Approval').length,
      active: allReqs.filter((r) =>
        ['Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'].includes(r.status)
      ).length,
      completed: allReqs.filter((r) => r.status === 'Completed').length,
      cancelled: allReqs.filter((r) => r.status === 'Cancelled' || r.status === 'Rejected').length,
    };

    res.json({ success: true, requests, stats });
  } catch (err) {
    console.error('Error in getTeacherTutorRequests:', err);
    res.status(500).json({ error: 'Failed to fetch mentorship requests: ' + err.message });
  }
};

// PATCH /api/teacher/tutor-requests/:id/status
// Tutors/Teachers accept, reject, schedule, or complete mentorship requests
exports.updateTutorRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, meetUrl, sessionNotes, scheduledDate, reason } = req.body;
    const updaterName = req.user ? req.user.name : (req.headers['x-teacher-name'] || 'Assigned Tutor');

    const request = await TutorRequest.findOne({ id });
    if (!request) {
      return res.status(404).json({ error: 'Mentorship request not found.' });
    }

    const previousStatus = request.status;
    request.status = status;

    if (meetUrl !== undefined) request.meetUrl = meetUrl.trim();
    if (sessionNotes !== undefined) request.sessionNotes = sessionNotes.trim();
    if (scheduledDate !== undefined) request.scheduledDate = scheduledDate.trim();

    request.statusHistory.push({
      status,
      updatedBy: updaterName,
      note: reason || sessionNotes || `Status updated from ${previousStatus} to ${status}.`,
      timestamp: new Date(),
    });
    request.updatedAt = new Date();
    await request.save();

    // Release or lock slots / capacity accordingly
    const tutor = await Tutor.findOne({ id: request.tutorId });
    if (tutor) {
      if (['Rejected', 'Cancelled'].includes(status)) {
        if (request.mentorshipType === 'PRIVATE' && request.selectedSlotId) {
          const slot = tutor.privateSlots.find((s) => s.slotId === request.selectedSlotId);
          if (slot) {
            slot.isBooked = false;
            slot.bookedByStudentId = null;
            slot.bookedByStudentName = null;
            slot.bookedRequestId = null;
          }
        } else if (request.mentorshipType === 'PUBLIC') {
          const remaining = await TutorRequest.countDocuments({
            tutorId: tutor.id,
            mentorshipType: 'PUBLIC',
            status: { $in: ['Pending Approval', 'Accepted', 'Tutor Assigned', 'Active Mentorship', 'Session Scheduled'] },
          });
          tutor.currentAssignedCount = remaining;
        }
        await tutor.save();
      } else if (status === 'Accepted' || status === 'Active Mentorship' || status === 'Session Scheduled') {
        if (request.mentorshipType === 'PRIVATE' && request.selectedSlotId) {
          const slot = tutor.privateSlots.find((s) => s.slotId === request.selectedSlotId);
          if (slot) {
            slot.isBooked = true;
            slot.bookedByStudentId = request.studentId;
            slot.bookedByStudentName = request.studentName;
            slot.bookedRequestId = request.id;
          }
          await tutor.save();
        }
      }
    }

    // Send notification to the student
    const isPublic = request.mentorshipType === 'PUBLIC';
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: request.studentId,
      title: `${isPublic ? 'Public' : 'Private'} Mentorship ${status}: ${request.tutorName}`,
      message: status === 'Accepted'
        ? `Your ${isPublic ? 'free public' : 'private'} mentorship request has been accepted by ${request.tutorName}! ${isPublic ? 'Check your Public Classroom for scheduled sessions.' : (meetUrl ? `Meeting URL: ${meetUrl}` : 'Check your Private Classroom for scheduled sessions.')}`
        : `Your ${isPublic ? 'public' : 'private'} mentorship request for ${request.subject} was ${status.toLowerCase()}${reason ? `: ${reason}` : '.'}`,
      type: 'tutor',
      link: isPublic ? '/returning-learner/public-classroom' : '/returning-learner/private-classroom',
    });

    res.json({
      success: true,
      message: `Mentorship request updated to ${status}.`,
      request,
    });
  } catch (err) {
    console.error('Error updating tutor request status:', err);
    res.status(500).json({ error: 'Failed to update request status: ' + err.message });
  }
};

// GET /api/teacher/tutor-profile
exports.getTutorProfile = async (req, res) => {
  try {
    const { tutorId } = req.query;
    let tutor = null;
    if (tutorId) {
      tutor = await Tutor.findOne({ id: tutorId });
    } else {
      tutor = await Tutor.findOne();
    }
    if (!tutor) return res.status(404).json({ error: 'Tutor profile not found.' });
    res.json({ success: true, tutor });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tutor profile.' });
  }
};

// PUT /api/teacher/tutor-profile
exports.updateTutorProfile = async (req, res) => {
  try {
    const { id } = req.body;
    const updateData = { ...req.body, updatedAt: new Date() };

    const updated = await Tutor.findOneAndUpdate({ id }, { $set: updateData }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Tutor not found.' });

    res.json({ success: true, message: 'Tutor profile updated successfully.', tutor: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tutor profile: ' + err.message });
  }
};

// =========================================================================
// RETURNING LEARNER PORTAL - PRIVATE CLASSROOM SCHEDULING & JOINING
// =========================================================================

const resolveStudentIdentifiers = async (req) => {
  let studentId = req.query.studentId || req.headers['x-student-id'] || req.headers['x-user-id'];
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) {
        studentId = decoded.userId;
      }
    } catch (e) {}
  }
  if (!studentId && req.user) {
    studentId = req.user.userId || String(req.user._id);
  }

  const ids = new Set();
  if (studentId) ids.add(studentId);
  if (req.headers['x-student-id']) ids.add(req.headers['x-student-id']);

  if (studentId) {
    const user = await User.findOne({
      $or: [{ userId: studentId }, { studentId: studentId }, { portalLearnerId: studentId }, { email: studentId }],
    });
    if (user) {
      if (user.userId) ids.add(user.userId);
      if (user.studentId) ids.add(user.studentId);
      if (user.portalLearnerId) ids.add(user.portalLearnerId);
    }
  }
  return Array.from(ids).filter(Boolean);
};

const formatYMD = (d) => {
  const date = new Date(d);
  if (isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/**
 * GET /api/student/private-classroom/schedules
 * Returns scheduled private classes belonging ONLY to accepted tutor requests for the authenticated learner.
 */
exports.getStudentPrivateClassSchedules = async (req, res) => {
  try {
    const studentIds = await resolveStudentIdentifiers(req);
    if (!studentIds.length) {
      return res.status(400).json({ success: false, error: 'Student identifier required.' });
    }

    // STRICT ACCESS CONTROL:
    // Only tutor requests that have been accepted by tutors provide private classroom access.
    // Exclude 'Pending Approval' and 'Rejected'. Strictly filter for mentorshipType: 'PRIVATE'.
    const acceptedRequests = await TutorRequest.find({
      studentId: { $in: studentIds },
      mentorshipType: 'PRIVATE',
      status: {
        $in: [
          'Accepted',
          'Tutor Assigned',
          'Session Scheduled',
          'Active Mentorship',
          'Completed',
          'Cancelled',
          'Rescheduled',
        ],
      },
    }).sort({ updatedAt: -1, createdAt: -1 });

    const todayStr = formatYMD(new Date());
    const seenClassIds = new Set();
    const scheduledClasses = [];

    for (const reqItem of acceptedRequests) {
      // 1. Check if tutor scheduled explicit multiple or single sessions in scheduledClasses
      if (Array.isArray(reqItem.scheduledClasses) && reqItem.scheduledClasses.length > 0) {
        for (const cls of reqItem.scheduledClasses) {
          const classType = cls.classroomType || reqItem.mentorshipType || 'PRIVATE';
          if (classType !== 'PRIVATE') continue;
          const cid = cls.classId || `${reqItem.id}-${cls.classDate}`;
          if (seenClassIds.has(cid)) continue;
          seenClassIds.add(cid);

          scheduledClasses.push({
            ...cls.toObject ? cls.toObject() : cls,
            classId: cid,
            classroomType: 'PRIVATE',
            tutorRequestId: reqItem.id,
            tutorId: reqItem.tutorId,
            tutorName: reqItem.tutorName,
            studentId: reqItem.studentId,
            studentName: reqItem.studentName,
            subject: cls.subject || reqItem.subject,
            meetUrl: cls.meetUrl || reqItem.meetUrl || '',
          });
        }
      } else {
        // 2. Synthesize authoritative single schedule from accepted tutor request
        const cid = `cls-${reqItem.id}`;
        if (!seenClassIds.has(cid)) {
          seenClassIds.add(cid);
          const rawDate = reqItem.scheduledDate || todayStr;
          scheduledClasses.push({
            classId: cid,
            className: `${reqItem.subject} - 1-on-1 Tutoring Session`,
            subject: reqItem.subject,
            classroomType: 'PRIVATE',
            tutorId: reqItem.tutorId,
            tutorName: reqItem.tutorName,
            studentId: reqItem.studentId,
            studentName: reqItem.studentName,
            tutorRequestId: reqItem.id,
            classDate: rawDate,
            startTime: reqItem.selectedSlotDetails?.startTime || '05:00 PM',
            endTime: reqItem.selectedSlotDetails?.endTime || '06:00 PM',
            mode: reqItem.modePreference === 'offline' ? 'offline' : 'online',
            status: reqItem.status === 'Cancelled' ? 'Cancelled' : (reqItem.status === 'Completed' ? 'Completed' : 'Upcoming'),
            meetUrl: reqItem.meetUrl || '',
            description: reqItem.sessionNotes || reqItem.message || 'Personalized one-on-one academic tutoring session.',
            studyMaterials: [],
            createdAt: reqItem.createdAt,
            updatedAt: reqItem.updatedAt,
          });
        }
      }
    }

    // Dynamic Join Window & Categorization
    const todayClasses = [];
    const upcomingClasses = [];
    const completedClasses = [];
    const cancelledRescheduledClasses = [];

    const now = new Date();

    for (const cls of scheduledClasses) {
      const clsDateStr = cls.classDate && cls.classDate.includes('-')
        ? cls.classDate
        : formatYMD(cls.classDate) || todayStr;

      const isToday = clsDateStr === todayStr;
      const isPast = clsDateStr < todayStr;
      const isFuture = clsDateStr > todayStr;

      const isExplicitCancelled = cls.status === 'Cancelled';
      const isExplicitRescheduled = cls.status === 'Rescheduled';
      const isExplicitCompleted = cls.status === 'Completed';

      let effectiveStatus = cls.status;
      let canJoin = false;
      let joinReason = '';

      if (isExplicitCancelled) {
        effectiveStatus = 'Cancelled';
        canJoin = false;
        joinReason = 'This private tutoring class has been cancelled.';
        cancelledRescheduledClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isExplicitRescheduled) {
        effectiveStatus = 'Rescheduled';
        canJoin = false;
        joinReason = 'This class has been rescheduled to an updated date/time.';
        cancelledRescheduledClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isExplicitCompleted || isPast) {
        effectiveStatus = 'Completed';
        canJoin = false;
        joinReason = 'This class has concluded.';
        completedClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isToday) {
        // Evaluate today's joining eligibility window (permitted joining time)
        const hasMeetUrl = Boolean(cls.meetUrl && (cls.meetUrl.startsWith('http://') || cls.meetUrl.startsWith('https://')));

        // Check time if available
        let inWindow = true; // default open on class day if live
        if (cls.status === 'Live' || cls.status === 'Join Now') {
          inWindow = true;
          effectiveStatus = cls.status;
        } else {
          // Permitted joining window: accessible during today's session window
          effectiveStatus = 'Join Now';
        }

        if (cls.mode === 'online' && hasMeetUrl) {
          canJoin = true;
          joinReason = 'Class is open for live joining.';
        } else if (cls.mode === 'offline') {
          canJoin = false;
          effectiveStatus = 'Upcoming';
          joinReason = 'In-person classroom session.';
        } else {
          canJoin = false;
          joinReason = 'Tutor has not yet linked Google Meet meeting room.';
        }

        todayClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isFuture) {
        effectiveStatus = 'Upcoming';
        canJoin = false;
        joinReason = `Class scheduled for ${cls.classDate}. Joining opens on class day.`;
        upcomingClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      }
    }

    return res.json({
      success: true,
      todayClasses,
      upcomingClasses,
      completedClasses,
      cancelledRescheduledClasses,
      totalScheduledCount: scheduledClasses.length,
    });
  } catch (err) {
    console.error('getStudentPrivateClassSchedules error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * GET /api/student/public-classroom/schedules
 * Returns free scheduled public classes belonging ONLY to accepted tutor requests for the authenticated learner.
 */
exports.getStudentPublicClassSchedules = async (req, res) => {
  try {
    const studentIds = await resolveStudentIdentifiers(req);
    if (!studentIds.length) {
      return res.status(400).json({ success: false, error: 'Student identifier required.' });
    }

    // STRICT ACCESS CONTROL:
    // Only tutor requests that have been accepted by teachers/tutors provide public classroom access.
    // Exclude 'Pending Approval' and 'Rejected'. Strictly filter for mentorshipType: 'PUBLIC'.
    const acceptedRequests = await TutorRequest.find({
      studentId: { $in: studentIds },
      mentorshipType: 'PUBLIC',
      status: {
        $in: [
          'Accepted',
          'Tutor Assigned',
          'Session Scheduled',
          'Active Mentorship',
          'Completed',
          'Cancelled',
          'Rescheduled',
        ],
      },
    }).sort({ updatedAt: -1, createdAt: -1 });

    const todayStr = formatYMD(new Date());
    const seenClassIds = new Set();
    const scheduledClasses = [];

    for (const reqItem of acceptedRequests) {
      if (Array.isArray(reqItem.scheduledClasses) && reqItem.scheduledClasses.length > 0) {
        for (const cls of reqItem.scheduledClasses) {
          const classType = cls.classroomType || reqItem.mentorshipType || 'PUBLIC';
          if (classType !== 'PUBLIC') continue;
          const cid = cls.classId || `${reqItem.id}-${cls.classDate}`;
          if (seenClassIds.has(cid)) continue;
          seenClassIds.add(cid);

          scheduledClasses.push({
            ...(cls.toObject ? cls.toObject() : cls),
            classId: cid,
            classroomType: 'PUBLIC',
            tutorRequestId: reqItem.id,
            tutorId: reqItem.tutorId,
            tutorName: reqItem.tutorName,
            studentId: reqItem.studentId,
            studentName: reqItem.studentName,
            subject: cls.subject || reqItem.subject,
            meetUrl: cls.meetUrl || reqItem.meetUrl || '',
          });
        }
      } else {
        // Synthesize authoritative single schedule from accepted tutor request
        const cid = `cls-pub-${reqItem.id}`;
        if (!seenClassIds.has(cid)) {
          seenClassIds.add(cid);
          const rawDate = reqItem.scheduledDate || todayStr;
          scheduledClasses.push({
            classId: cid,
            className: `${reqItem.subject} - Free Public Cohort Session`,
            subject: reqItem.subject,
            classroomType: 'PUBLIC',
            tutorId: reqItem.tutorId,
            tutorName: reqItem.tutorName,
            studentId: reqItem.studentId,
            studentName: reqItem.studentName,
            tutorRequestId: reqItem.id,
            classDate: rawDate,
            startTime: reqItem.selectedSlotDetails?.startTime || '06:00 PM',
            endTime: reqItem.selectedSlotDetails?.endTime || '07:30 PM',
            mode: reqItem.modePreference === 'offline' ? 'offline' : 'online',
            status: reqItem.status === 'Cancelled' ? 'Cancelled' : (reqItem.status === 'Completed' ? 'Completed' : 'Upcoming'),
            meetUrl: reqItem.meetUrl || '',
            description: reqItem.sessionNotes || reqItem.message || 'Free public educational session supported by ELARIS mentorship.',
            studyMaterials: [],
            createdAt: reqItem.createdAt,
            updatedAt: reqItem.updatedAt,
          });
        }
      }
    }

    // Dynamic Join Window & 3 Section Categorization:
    // A. availableClasses: active scheduled classes (today's live sessions + future scheduled sessions)
    // B. myAssignedClasses: confirmed assignments portfolio for this learner
    // C. historyClasses: completed, cancelled, rescheduled sessions
    const availableClasses = [];
    const myAssignedClasses = [];
    const historyClasses = [];

    for (const cls of scheduledClasses) {
      const clsDateStr = cls.classDate && cls.classDate.includes('-')
        ? cls.classDate
        : formatYMD(cls.classDate) || todayStr;

      const isToday = clsDateStr === todayStr;
      const isPast = clsDateStr < todayStr;
      const isFuture = clsDateStr > todayStr;

      const isExplicitCancelled = cls.status === 'Cancelled';
      const isExplicitRescheduled = cls.status === 'Rescheduled';
      const isExplicitCompleted = cls.status === 'Completed';

      let effectiveStatus = cls.status;
      let canJoin = false;
      let joinReason = '';

      if (isExplicitCancelled) {
        effectiveStatus = 'Cancelled';
        canJoin = false;
        joinReason = 'This public class session has been cancelled.';
        historyClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isExplicitRescheduled) {
        effectiveStatus = 'Rescheduled';
        canJoin = false;
        joinReason = 'This class has been rescheduled to an updated date/time.';
        historyClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isExplicitCompleted || isPast) {
        effectiveStatus = 'Completed';
        canJoin = false;
        joinReason = 'This class has concluded.';
        historyClasses.push({ ...cls, effectiveStatus, canJoin, joinReason });
      } else if (isToday) {
        const hasMeetUrl = Boolean(cls.meetUrl && (cls.meetUrl.startsWith('http://') || cls.meetUrl.startsWith('https://')));
        effectiveStatus = (cls.status === 'Live' || cls.status === 'Join Now') ? cls.status : 'Join Now';

        if (cls.mode === 'online' && hasMeetUrl) {
          canJoin = true;
          joinReason = 'Class is open for live joining.';
        } else if (cls.mode === 'offline') {
          canJoin = false;
          effectiveStatus = 'Upcoming';
          joinReason = 'In-person classroom session.';
        } else {
          canJoin = false;
          effectiveStatus = 'Upcoming';
          joinReason = 'Faculty has not yet linked Google Meet meeting room.';
        }

        const classRecord = { ...cls, effectiveStatus, canJoin, joinReason };
        availableClasses.push(classRecord);
        myAssignedClasses.push(classRecord);
      } else if (isFuture) {
        effectiveStatus = 'Upcoming';
        canJoin = false;
        joinReason = `Class scheduled for ${cls.classDate}. Joining opens on class day.`;

        const classRecord = { ...cls, effectiveStatus, canJoin, joinReason };
        availableClasses.push(classRecord);
        myAssignedClasses.push(classRecord);
      }
    }

    // Fetch classroom notifications relevant to public classrooms & tutor requests
    const Notification = require('../models/Notification');
    const notifications = await Notification.find({
      studentId: { $in: studentIds },
      $or: [
        { type: { $in: ['classroom', 'tutor'] } },
        { title: { $regex: /public|tutor|class|mentorship/i } },
        { message: { $regex: /public|tutor|class|mentorship/i } },
      ],
    }).sort({ createdAt: -1 }).limit(20);

    return res.json({
      success: true,
      availableClasses,
      myAssignedClasses,
      historyClasses,
      notifications,
      totalCount: scheduledClasses.length,
    });
  } catch (err) {
    console.error('getStudentPublicClassSchedules error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * POST /api/student/public-classroom/join/:classId
 * Validates joining eligibility and returns verified meeting URL
 */
exports.validateAndJoinPublicClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const studentIds = await resolveStudentIdentifiers(req);
    if (!studentIds.length) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Student identifier required.' });
    }

    // Find the request containing this class
    const request = await TutorRequest.findOne({
      studentId: { $in: studentIds },
      mentorshipType: 'PUBLIC',
      status: {
        $in: [
          'Accepted',
          'Tutor Assigned',
          'Session Scheduled',
          'Active Mentorship',
        ],
      },
      $or: [
        { 'scheduledClasses.classId': classId },
        { id: classId.replace('cls-pub-', '') },
      ],
    });

    if (!request) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: You can only join public classes assigned to you through an accepted tutor request.',
      });
    }

    let targetClass = request.scheduledClasses?.find((c) => c.classId === classId);
    if (!targetClass && classId === `cls-pub-${request.id}`) {
      targetClass = {
        classId,
        className: `${request.subject} - Free Public Cohort Session`,
        classDate: request.scheduledDate,
        mode: request.modePreference === 'offline' ? 'offline' : 'online',
        status: request.status,
        meetUrl: request.meetUrl,
      };
    }

    if (!targetClass) {
      return res.status(404).json({ success: false, error: 'Assigned class not found.' });
    }

    if (targetClass.status === 'Cancelled') {
      return res.status(400).json({ success: false, error: 'Cannot join: This class has been cancelled.' });
    }
    if (targetClass.status === 'Completed') {
      return res.status(400).json({ success: false, error: 'Cannot join: This class has already concluded.' });
    }

    const todayStr = formatYMD(new Date());
    const isToday = targetClass.classDate === todayStr;
    const isLive = targetClass.status === 'Live' || targetClass.status === 'Join Now';

    if (!isToday && !isLive) {
      return res.status(400).json({
        success: false,
        error: `Joining is not yet permitted. This class is scheduled for ${targetClass.classDate}.`,
      });
    }

    const meetUrl = targetClass.meetUrl || request.meetUrl;
    if (!meetUrl) {
      return res.status(400).json({
        success: false,
        error: 'Meeting link has not yet been attached by the assigned teacher.',
      });
    }

    return res.json({
      success: true,
      message: 'Join validation successful.',
      meetUrl,
      className: targetClass.className,
      tutorName: request.tutorName,
    });
  } catch (err) {
    console.error('validateAndJoinPublicClass error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * POST /api/teacher/tutors/requests/:id/schedule-public-class
 * Teacher assigns a scheduled public classroom session to an accepted learner.
 */
exports.schedulePublicClass = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      className,
      classDate,
      startTime = '06:00 PM',
      endTime = '07:30 PM',
      mode = 'online',
      meetUrl = '',
      description = '',
      studyMaterials = [],
      status = 'Upcoming',
    } = req.body;

    const request = await TutorRequest.findOne({ id });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Tutor request not found.' });
    }

    if (request.status === 'Pending Approval' || request.status === 'Rejected') {
      return res.status(400).json({
        success: false,
        error: 'Cannot assign public class until tutor request is accepted.',
      });
    }

    const classId = `pubcls-${id}-${Date.now().toString().slice(-4)}`;
    const finalClassName = className || `${request.subject} - Free Public Cohort`;

    const newClass = {
      classId,
      className: finalClassName,
      subject: request.subject,
      classroomType: 'PUBLIC',
      tutorId: request.tutorId,
      tutorName: request.tutorName,
      studentId: request.studentId,
      studentName: request.studentName,
      tutorRequestId: request.id,
      classDate: classDate || request.scheduledDate || formatYMD(new Date()),
      startTime,
      endTime,
      mode,
      status,
      meetUrl: meetUrl || request.meetUrl || '',
      description: description || 'Free public educational session supported by ELARIS mentorship.',
      studyMaterials,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (!Array.isArray(request.scheduledClasses)) {
      request.scheduledClasses = [];
    }
    request.scheduledClasses.push(newClass);
    request.status = 'Session Scheduled';
    if (meetUrl) request.meetUrl = meetUrl;
    if (classDate) request.scheduledDate = classDate;
    request.updatedAt = new Date();
    await request.save();

    // Automatically notify student of newly assigned public class
    try {
      const Notification = require('../models/Notification');
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: request.studentId,
        title: `New Public Class Assigned: ${finalClassName}`,
        message: `${request.tutorName} has assigned a free public classroom session on ${newClass.classDate} (${startTime} - ${endTime}).`,
        type: 'classroom',
        link: '/returning-learner/public-classroom',
      });
    } catch (e) {
      console.warn('Student notification skipped:', e.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Public class assigned successfully.',
      scheduledClass: newClass,
    });
  } catch (err) {
    console.error('schedulePublicClass error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * POST /api/teacher/tutors/requests/:id/schedule-class
 * Tutor creates or updates a scheduled private class for an accepted learner.
 */
exports.schedulePrivateClass = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      className,
      classDate,
      startTime = '05:00 PM',
      endTime = '06:00 PM',
      mode = 'online',
      meetUrl = '',
      description = '',
      studyMaterials = [],
      status = 'Upcoming',
    } = req.body;

    const request = await TutorRequest.findOne({ id });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Tutor request not found.' });
    }

    if (request.status === 'Pending Approval' || request.status === 'Rejected') {
      return res.status(400).json({
        success: false,
        error: 'Cannot schedule private class until tutor request is accepted.',
      });
    }

    const classId = `pcls-${id}-${Date.now().toString().slice(-4)}`;
    const finalClassName = className || `${request.subject} - 1-on-1 Session`;

    const newClass = {
      classId,
      className: finalClassName,
      subject: request.subject,
      tutorId: request.tutorId,
      tutorName: request.tutorName,
      studentId: request.studentId,
      studentName: request.studentName,
      tutorRequestId: request.id,
      classDate: classDate || request.scheduledDate || formatYMD(new Date()),
      startTime,
      endTime,
      mode,
      status,
      meetUrl: meetUrl || request.meetUrl || '',
      description: description || 'Scheduled private tutoring session.',
      studyMaterials,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (!Array.isArray(request.scheduledClasses)) {
      request.scheduledClasses = [];
    }
    request.scheduledClasses.push(newClass);
    request.status = 'Session Scheduled';
    if (meetUrl) request.meetUrl = meetUrl;
    if (classDate) request.scheduledDate = classDate;
    request.updatedAt = new Date();
    await request.save();

    // Automatically notify the student of newly scheduled class
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: request.studentId,
        title: `New Private Class Scheduled: ${finalClassName}`,
        message: `${request.tutorName} has scheduled a private session on ${newClass.classDate} (${startTime} - ${endTime}).`,
        type: 'classroom',
        link: '/returning-learner/private-classroom',
      });
    } catch (e) {
      console.warn('Student notification skipped:', e.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Private class scheduled successfully.',
      scheduledClass: newClass,
    });
  } catch (err) {
    console.error('schedulePrivateClass error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * PATCH /api/teacher/tutors/requests/:id/classes/:classId
 * Tutor reschedules, cancels, or updates an existing scheduled class.
 */
exports.updatePrivateClassSchedule = async (req, res) => {
  try {
    const { id, classId } = req.params;
    const { classDate, startTime, endTime, mode, meetUrl, description, status } = req.body;

    const request = await TutorRequest.findOne({ id });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Tutor request not found.' });
    }

    let targetClass = null;
    if (Array.isArray(request.scheduledClasses)) {
      targetClass = request.scheduledClasses.find((c) => c.classId === classId || c.classId === `cls-${id}`);
    }

    if (!targetClass) {
      // If updating the primary request-level session
      if (classId === `cls-${id}` || classId === id) {
        if (classDate) request.scheduledDate = classDate;
        if (meetUrl !== undefined) request.meetUrl = meetUrl;
        if (status) request.status = status;
        request.updatedAt = new Date();
        await request.save();
        targetClass = {
          classId,
          className: `${request.subject} - 1-on-1 Session`,
          classDate: request.scheduledDate,
          status: request.status,
          meetUrl: request.meetUrl,
        };
      } else {
        return res.status(404).json({ success: false, error: 'Scheduled class not found.' });
      }
    } else {
      if (classDate) targetClass.classDate = classDate;
      if (startTime) targetClass.startTime = startTime;
      if (endTime) targetClass.endTime = endTime;
      if (mode) targetClass.mode = mode;
      if (meetUrl !== undefined) targetClass.meetUrl = meetUrl;
      if (description) targetClass.description = description;
      if (status) targetClass.status = status;
      targetClass.updatedAt = new Date();
      request.updatedAt = new Date();
      await request.save();
    }

    // Automatically notify student of schedule modification or cancellation
    try {
      const isPublic = request.mentorshipType === 'PUBLIC' || targetClass.classroomType === 'PUBLIC';
      const isCancel = status === 'Cancelled';
      const isResched = status === 'Rescheduled' || Boolean(classDate || startTime);
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: request.studentId,
        title: isCancel
          ? (isPublic ? `Public Class Cancelled: ${targetClass.className || request.subject}` : `Private Class Cancelled: ${targetClass.className || request.subject}`)
          : (isPublic ? `Public Class Updated: ${targetClass.className || request.subject}` : `Private Class Updated: ${targetClass.className || request.subject}`),
        message: isCancel
          ? `Your ${isPublic ? 'public class' : 'private session'} with ${request.tutorName} on ${targetClass.classDate} has been cancelled.`
          : `Your ${isPublic ? 'public class' : 'private session'} with ${request.tutorName} has been updated to ${targetClass.classDate} (${targetClass.startTime} - ${targetClass.endTime}).`,
        type: 'classroom',
        link: isPublic ? '/returning-learner/public-classroom' : '/returning-learner/private-classroom',
      });
    } catch (e) {
      console.warn('Student update notification skipped:', e.message);
    }

    return res.json({
      success: true,
      message: 'Private class schedule updated successfully.',
      scheduledClass: targetClass,
    });
  } catch (err) {
    console.error('updatePrivateClassSchedule error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
