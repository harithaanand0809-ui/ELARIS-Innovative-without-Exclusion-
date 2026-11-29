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
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId: request.studentId,
      title: `Mentorship ${status}: ${request.tutorName}`,
      message: status === 'Accepted'
        ? `Your mentorship request has been accepted by ${request.tutorName}! ${meetUrl ? `Meeting URL: ${meetUrl}` : ''}`
        : `Your mentorship request status was updated to ${status}.`,
      type: 'tutor',
      link: '/student/dashboard',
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
