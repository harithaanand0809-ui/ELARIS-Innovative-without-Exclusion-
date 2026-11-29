const Attendance = require('../models/Attendance');
const LeaveRequest = require('../models/LeaveRequest');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');

/**
 * Get assigned classrooms for the teacher
 */
exports.getTeacherClassrooms = async (req, res) => {
  try {
    const teacherId = req.user ? req.user.userId : req.headers['x-user-id'] || req.headers['x-teacher-id'];
    const teacherName = req.user ? req.user.name : '';

    // If teacher, find classes taught by them or all classes if admin
    let query = { isDeleted: { $ne: true } };
    if (req.user && req.user.role === 'teacher') {
      query.$or = [
        { teacherId },
        { teacher: new RegExp(teacherName || 'Teacher', 'i') }
      ];
    }

    let classes = await Class.find(query).sort({ className: 1, subject: 1 });
    
    // If no classes match specific teacher ID, return active public classes for selection
    if (classes.length === 0) {
      classes = await Class.find({ isDeleted: { $ne: true } }).limit(20);
    }

    res.json({
      success: true,
      classes: classes.map((c) => ({
        id: c.id,
        className: c.className || c.subject,
        subject: c.subject,
        teacher: c.teacher,
        teacherId: c.teacherId,
        department: c.department,
        grade: c.grade,
        day: c.day,
        startTime: c.startTime,
        endTime: c.endTime,
        enrolled: c.enrolled,
      })),
    });
  } catch (err) {
    console.error('Error in getTeacherClassrooms:', err);
    res.status(500).json({ error: 'Failed to fetch classrooms: ' + err.message });
  }
};

/**
 * Get enrolled students and existing attendance for a class session on a given date
 */
exports.getSessionRoster = async (req, res) => {
  try {
    const { classroomId, date, session } = req.query;
    if (!classroomId || !date) {
      return res.status(400).json({ error: 'classroomId and date are required parameters.' });
    }

    const sessionName = session || 'Period 1 (10:00 AM - 11:00 AM)';

    // Verify class exists
    const classDoc = await Class.findOne({ id: classroomId });
    if (!classDoc) {
      return res.status(404).json({ error: 'Classroom not found.' });
    }

    // Find enrolled students
    const enrollments = await Enrollment.find({ classId: classroomId });
    let enrolledStudentIds = enrollments.map((e) => e.studentId);

    // If no enrollments exist in this class yet, fetch real registered students from User collection
    let students = [];
    if (enrolledStudentIds.length > 0) {
      const users = await User.find({ userId: { $in: enrolledStudentIds } }, 'userId name email');
      students = users.map((u) => ({
        studentId: u.userId,
        studentName: u.name,
        email: u.email,
      }));
      // If some enrolled student IDs weren't found in User, preserve enrollment records
      enrollments.forEach((e) => {
        if (!students.find((s) => s.studentId === e.studentId)) {
          students.push({
            studentId: e.studentId,
            studentName: e.studentName || 'Student',
            email: '',
          });
        }
      });
    } else {
      // Fallback: list registered students so teacher can take attendance
      const registeredStudents = await User.find({ role: 'student' }).limit(10);
      students = registeredStudents.map((u) => ({
        studentId: u.userId,
        studentName: u.name,
        email: u.email,
      }));
    }

    // Fetch existing attendance records for this session
    const existingRecords = await Attendance.find({
      classroomId,
      date,
      session: sessionName,
    });

    const recordMap = new Map();
    existingRecords.forEach((r) => {
      recordMap.set(r.studentId, r);
    });

    // Check if any student has an approved leave covering this date
    const leaves = await LeaveRequest.find({
      studentId: { $in: students.map((s) => s.studentId) },
      status: 'APPROVED',
      startDate: { $lte: date },
      endDate: { $gte: date },
    });
    const approvedLeaveMap = new Map();
    leaves.forEach((l) => approvedLeaveMap.set(l.studentId, l));

    const roster = students.map((s) => {
      const rec = recordMap.get(s.studentId);
      const leave = approvedLeaveMap.get(s.studentId);
      return {
        studentId: s.studentId,
        studentName: s.studentName,
        email: s.email,
        attendanceId: rec ? rec.id : null,
        status: rec ? rec.status : (leave ? 'APPROVED_LEAVE' : null),
        remarks: rec ? rec.remarks : (leave ? `Approved Leave: ${leave.reason}` : ''),
        hasApprovedLeave: !!leave,
        leaveDetails: leave ? { reason: leave.reason, startDate: leave.startDate, endDate: leave.endDate } : null,
        correctionAuditTrail: rec ? rec.correctionAuditTrail : [],
        lastUpdated: rec ? rec.updatedAt : null,
      };
    });

    res.json({
      success: true,
      classroomId,
      classroomName: classDoc.className || classDoc.subject,
      subject: classDoc.subject,
      date,
      session: sessionName,
      isAlreadyRecorded: existingRecords.length > 0,
      roster,
    });
  } catch (err) {
    console.error('Error in getSessionRoster:', err);
    res.status(500).json({ error: 'Failed to fetch session roster: ' + err.message });
  }
};

/**
 * Submit attendance for a classroom session (Upsert / duplicate-safe)
 */
exports.submitAttendance = async (req, res) => {
  try {
    const { classroomId, date, session, subject, attendanceList } = req.body;

    if (!classroomId || !date || !attendanceList || !Array.isArray(attendanceList)) {
      return res.status(400).json({ error: 'classroomId, date, and attendanceList are required.' });
    }

    const sessionName = session || 'Period 1 (10:00 AM - 11:00 AM)';
    const teacherId = req.user ? req.user.userId : req.headers['x-user-id'] || 'usr-teacher-001';
    const teacherName = req.user ? req.user.name : 'Authorized Teacher';

    const classDoc = await Class.findOne({ id: classroomId });
    const resolvedSubject = subject || (classDoc ? classDoc.subject : 'General Classroom');
    const resolvedClassName = classDoc ? (classDoc.className || classDoc.subject) : classroomId;

    const savedRecords = [];
    const validStatuses = ['PRESENT', 'ABSENT', 'LATE', 'APPROVED_LEAVE', 'HOLIDAY', 'CANCELLED'];

    for (const item of attendanceList) {
      if (!item.studentId || !item.status) continue;
      if (!validStatuses.includes(item.status)) continue;

      const recordId = `att-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
      const sessionIdStr = `${classroomId}_${date}_${sessionName}`.replace(/\s+/g, '_');

      // Strict upsert using compound index { studentId, classroomId, date, session }
      const updated = await Attendance.findOneAndUpdate(
        {
          studentId: item.studentId,
          classroomId,
          date,
          session: sessionName,
        },
        {
          $set: {
            studentName: item.studentName || 'Student',
            teacherId,
            teacherName,
            classroomId,
            classroomName: resolvedClassName,
            classroom: resolvedClassName,
            subjectId: classDoc ? classDoc.id : classroomId,
            subject: resolvedSubject,
            sessionId: sessionIdStr,
            session: sessionName,
            date,
            status: item.status,
            remarks: item.remarks || '',
            recordedBy: teacherName,
            verifiedBy: `Verified by ${teacherName}`,
            updatedAt: new Date(),
          },
          $setOnInsert: {
            id: recordId,
            createdAt: new Date(),
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        }
      );
      savedRecords.push(updated);
    }

    res.json({
      success: true,
      message: `Successfully recorded attendance for ${savedRecords.length} scholars.`,
      recordsCount: savedRecords.length,
      session: sessionName,
      date,
    });
  } catch (err) {
    console.error('Error in submitAttendance:', err);
    res.status(500).json({ error: 'Failed to record attendance: ' + err.message });
  }
};

/**
 * Correct an attendance record with a mandatory correction reason and audit trail
 */
exports.correctAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const { newStatus, correctionReason, remarks } = req.body;

    if (!id) {
      return res.status(400).json({ error: 'Attendance record ID is required.' });
    }
    if (!newStatus) {
      return res.status(400).json({ error: 'New status is required.' });
    }
    // MANDATORY correction reason check
    if (!correctionReason || !correctionReason.trim()) {
      return res.status(400).json({
        error: 'Mandatory correction reason is required to modify an official attendance record.',
        field: 'correctionReason',
      });
    }

    const validStatuses = ['PRESENT', 'ABSENT', 'LATE', 'APPROVED_LEAVE', 'HOLIDAY', 'CANCELLED'];
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const record = await Attendance.findOne({ id });
    if (!record) {
      return res.status(404).json({ error: 'Attendance record not found.' });
    }

    const correctorId = req.user ? req.user.userId : req.headers['x-user-id'] || 'usr-teacher-001';
    const correctorName = req.user ? req.user.name : 'Authorized Teacher';

    const auditEntry = {
      correctedBy: correctorId,
      correctorName,
      previousStatus: record.status,
      newStatus,
      reason: correctionReason.trim(),
      correctedAt: new Date(),
    };

    record.correctionAuditTrail.push(auditEntry);
    record.status = newStatus;
    record.updatedBy = correctorName;
    record.correctionReason = correctionReason.trim();
    if (remarks !== undefined) record.remarks = remarks;
    record.updatedAt = new Date();

    await record.save();

    res.json({
      success: true,
      message: 'Attendance record corrected successfully.',
      record,
      auditEntry,
    });
  } catch (err) {
    console.error('Error in correctAttendance:', err);
    res.status(500).json({ error: 'Failed to correct attendance: ' + err.message });
  }
};

/**
 * Get student leave requests for teacher's review
 */
exports.getTeacherLeaveRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'ALL') {
      filter.status = status;
    }

    const requests = await LeaveRequest.find(filter).sort({ createdAt: -1 });

    res.json({
      success: true,
      requests,
    });
  } catch (err) {
    console.error('Error in getTeacherLeaveRequests:', err);
    res.status(500).json({ error: 'Failed to fetch leave requests: ' + err.message });
  }
};

/**
 * Review (Approve / Reject) student leave request
 */
exports.reviewLeaveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, remarks } = req.body;

    if (!id) return res.status(400).json({ error: 'Leave request ID is required.' });
    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ error: 'Action must be APPROVE or REJECT.' });
    }

    const leave = await LeaveRequest.findOne({ id });
    if (!leave) return res.status(404).json({ error: 'Leave request not found.' });

    const reviewerId = req.user ? req.user.userId : req.headers['x-user-id'] || 'usr-teacher-001';
    const reviewerName = req.user ? req.user.name : 'Authorized Teacher';

    leave.status = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    leave.reviewedBy = reviewerId;
    leave.reviewerName = reviewerName;
    leave.reviewedAt = new Date();
    leave.reviewRemarks = remarks || '';
    leave.updatedAt = new Date();
    await leave.save();

    // If approved, automatically synchronize existing attendance records within the date range
    let updatedAttendanceCount = 0;
    if (action === 'APPROVE') {
      const matchingRecords = await Attendance.find({
        studentId: leave.studentId,
        date: { $gte: leave.startDate, $lte: leave.endDate },
      });

      for (const rec of matchingRecords) {
        if (rec.status !== 'APPROVED_LEAVE') {
          rec.correctionAuditTrail.push({
            correctedBy: reviewerId,
            correctorName: reviewerName,
            previousStatus: rec.status,
            newStatus: 'APPROVED_LEAVE',
            reason: `Leave Request Approved: ${leave.reason}`,
            correctedAt: new Date(),
          });
          rec.status = 'APPROVED_LEAVE';
          rec.remarks = `Leave Approved: ${leave.reason}`;
          rec.updatedBy = reviewerName;
          rec.updatedAt = new Date();
          await rec.save();
          updatedAttendanceCount++;
        }
      }
    }

    res.json({
      success: true,
      message: `Leave request ${action === 'APPROVE' ? 'approved' : 'rejected'} successfully.`,
      leave,
      updatedAttendanceRecords: updatedAttendanceCount,
    });
  } catch (err) {
    console.error('Error in reviewLeaveRequest:', err);
    res.status(500).json({ error: 'Failed to process leave request: ' + err.message });
  }
};
