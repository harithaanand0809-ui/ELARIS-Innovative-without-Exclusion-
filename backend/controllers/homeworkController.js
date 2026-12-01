const path = require('path');
const fs = require('fs');
const Assignment = require('../models/Assignment');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Fallback classrooms if DB query fails or empty
const FALLBACK_CLASSROOMS = [
  {
    classroomId: 'cls-1795565498631',
    classroomName: 'Data Structures and Algorithms',
    subject: 'Data Structures and Algorithms',
    department: 'B.E. Computer Science and Engineering',
    classroomType: 'PUBLIC',
    enrolledStudents: [
      { studentId: 'usr-student-001', name: 'Janu Shree L.S', email: 'janushree.cs@elaris.edu' },
      { studentId: 'usr-student-002', name: 'V. Senthilkumar', email: 'senthil.cs@elaris.edu' },
      { studentId: 'usr-student-003', name: 'Karthik Raja S', email: 'karthik.cs@elaris.edu' },
    ],
  },
  {
    classroomId: 'cls-1795673423645',
    classroomName: 'Database Management Systems',
    subject: 'Database Management Systems',
    department: 'B.E. Computer Science and Engineering',
    classroomType: 'PUBLIC',
    enrolledStudents: [
      { studentId: 'usr-student-001', name: 'Janu Shree L.S', email: 'janushree.cs@elaris.edu' },
    ],
  },
  {
    classroomId: 'pvt-cse-101',
    classroomName: 'Advanced Data Structures & Algorithms Lab',
    subject: 'Data Structures & Algorithms',
    department: 'B.E. Computer Science and Engineering',
    classroomType: 'PRIVATE',
    enrolledStudents: [
      { studentId: 'usr-student-001', name: 'Janu Shree L.S', email: 'janushree.cs@elaris.edu' },
      { studentId: 'usr-student-002', name: 'V. Senthilkumar', email: 'senthil.cs@elaris.edu' },
    ],
  },
];

// Helper to resolve authenticated teacher
const resolveTeacher = async (req) => {
  let teacherId = req.headers['x-user-id'] || 'usr-teacher-001';
  let teacherName = 'Ms. Anitha R';

  if (req.user) {
    teacherId = req.user.userId || String(req.user._id) || teacherId;
    teacherName = req.user.name || teacherName;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) {
        teacherId = decoded.userId;
        const u = await User.findOne({ userId: decoded.userId }).lean();
        if (u && u.name) teacherName = u.name;
      }
    } catch (e) {}
  }

  return { teacherId, teacherName };
};

// Helper to resolve authenticated student
const resolveStudent = async (req) => {
  let studentId = req.headers['x-user-id'] || req.headers['x-student-id'] || 'usr-student-001';
  let studentName = 'Janu Shree L.S';
  let studentEmail = 'janushree.cs@elaris.edu';
  let userDoc = null;

  if (req.user) {
    studentId = req.user.userId || String(req.user._id) || studentId;
    studentName = req.user.name || studentName;
    studentEmail = req.user.email || studentEmail;
    userDoc = req.user;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && (decoded.userId || decoded.id)) {
        studentId = decoded.userId || decoded.id;
        userDoc = await User.findOne({ $or: [{ userId: studentId }, { _id: studentId }] }).lean();
        if (userDoc) {
          if (userDoc.name) studentName = userDoc.name;
          if (userDoc.email) studentEmail = userDoc.email;
        }
      }
    } catch (e) {}
  }

  let idList = [studentId];
  if (userDoc) {
    idList = [
      studentId,
      userDoc.userId,
      userDoc.studentId,
      userDoc.portalLearnerId,
      req.headers['x-student-id'],
      req.headers['x-user-id'],
    ].filter(Boolean);
  } else {
    try {
      const foundUser = await User.findOne({ $or: [{ userId: studentId }, { studentId }] }).lean();
      if (foundUser) {
        if (foundUser.name) studentName = foundUser.name;
        if (foundUser.email) studentEmail = foundUser.email;
        idList = [
          studentId,
          foundUser.userId,
          foundUser.studentId,
          foundUser.portalLearnerId,
        ].filter(Boolean);
      }
    } catch (e) {}
  }

  idList = Array.from(new Set(idList));
  const effectiveStudentId = (userDoc && (userDoc.studentId || userDoc.userId)) || studentId;

  return { studentId: effectiveStudentId, studentName, studentEmail, idList, rawStudentId: studentId };
};

// Helper to fetch teacher's classrooms with enrolled students
const fetchTeacherClassroomsWithStudents = async (teacher) => {
  try {
    const [publicClasses, privateClasses, allEnrollments, allStudents] = await Promise.race([
      Promise.all([
        Class.find({
          isDeleted: { $ne: true },
          $or: [
            { teacherId: teacher.teacherId },
            { teacher: new RegExp(teacher.teacherName, 'i') },
            { teacherId: 'usr-teacher-001' },
            { teacher: 'Ms. Anitha R' },
          ],
        }).lean(),
        PrivateClassroom.find({
          isDeleted: { $ne: true },
          $or: [
            { teacherId: teacher.teacherId },
            { teacherName: new RegExp(teacher.teacherName, 'i') },
            { teacherId: 'usr-teacher-001' },
            { teacherName: 'Ms. Anitha R' },
          ],
        }).lean(),
        Enrollment.find({ status: 'ACTIVE' }).lean(),
        User.find({ role: 'student' }).select('userId name email').lean(),
      ]),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500)),
    ]);

    const studentMap = new Map();
    (allStudents || []).forEach((s) => {
      studentMap.set(s.userId, { studentId: s.userId, name: s.name, email: s.email });
    });

    // Add fallback student if not in DB
    if (!studentMap.has('usr-student-001')) {
      studentMap.set('usr-student-001', {
        studentId: 'usr-student-001',
        name: 'Janu Shree L.S',
        email: 'janushree.cs@elaris.edu',
      });
    }

    const classroomOptions = [];

    (publicClasses || []).forEach((c) => {
      const classId = c.id || String(c._id);
      const enrolled = (allEnrollments || [])
        .filter((e) => e.classId === classId)
        .map((e) => studentMap.get(e.studentId))
        .filter(Boolean);

      // ensure Janu Shree is in default classroom if list empty
      if (enrolled.length === 0 && studentMap.has('usr-student-001')) {
        enrolled.push(studentMap.get('usr-student-001'));
      }

      classroomOptions.push({
        classroomId: classId,
        classroomName: c.className || c.subject || 'Data Structures and Algorithms',
        subject: c.subject || 'Data Structures and Algorithms',
        department: c.department || 'B.E. Computer Science and Engineering',
        classroomType: 'PUBLIC',
        enrolledStudents: enrolled,
        enrolledCount: enrolled.length,
      });
    });

    (privateClasses || []).forEach((p) => {
      const classId = p.classId || p.id || String(p._id);
      const memberIds = new Set([
        ...(p.members || []),
        ...(p.enrollments || []).map((e) => e.studentId),
        ...(allEnrollments || []).filter((e) => e.classId === classId).map((e) => e.studentId),
      ]);

      const enrolled = Array.from(memberIds)
        .map((id) => studentMap.get(id))
        .filter(Boolean);

      if (enrolled.length === 0 && studentMap.has('usr-student-001')) {
        enrolled.push(studentMap.get('usr-student-001'));
      }

      classroomOptions.push({
        classroomId: classId,
        classroomName: p.className || p.subject || 'Advanced Data Structures & Algorithms Lab',
        subject: p.subject || 'Data Structures & Algorithms',
        department: p.department || 'B.E. Computer Science and Engineering',
        classroomType: 'PRIVATE',
        enrolledStudents: enrolled,
        enrolledCount: enrolled.length,
      });
    });

    return classroomOptions.length > 0 ? classroomOptions : FALLBACK_CLASSROOMS;
  } catch (err) {
    console.warn('fetchTeacherClassroomsWithStudents fallback:', err.message);
    return FALLBACK_CLASSROOMS;
  }
};

/**
 * 1. GET /api/teacher/homework/classrooms
 * Returns teacher's classrooms and available enrolled students for assignment selection
 */
exports.getTeacherClassrooms = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const classrooms = await fetchTeacherClassroomsWithStudents(teacher);
    return res.json({ success: true, classrooms });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 2. GET /api/teacher/homework
 * Returns all homework created by teacher with calculated counts and status
 */
exports.getTeacherHomework = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const classrooms = await fetchTeacherClassroomsWithStudents(teacher);
    const classroomIds = classrooms.map((c) => c.classroomId);

    const assignments = await Assignment.find({
      $or: [
        { teacherId: teacher.teacherId },
        { classroomId: { $in: classroomIds } },
        { teacherId: 'usr-teacher-001' },
      ],
    }).sort({ createdAt: -1 }).lean();

    const homeworkList = assignments.map((hwk) => {
      const cls = classrooms.find((c) => c.classroomId === hwk.classroomId);
      const classroomEnrolledCount = cls ? cls.enrolledStudents.length : 3;
      const assignedCount =
        hwk.visibility === 'selected_students' && hwk.assignedStudents && hwk.assignedStudents.length > 0
          ? hwk.assignedStudents.length
          : classroomEnrolledCount;

      const submissions = hwk.submissions || [];
      const submittedCount = submissions.filter((s) => s.status !== 'NOT_SUBMITTED').length;
      const pendingSubmissionCount = Math.max(0, assignedCount - submittedCount);
      const reviewedCount = submissions.filter((s) => s.reviewStatus === 'Reviewed').length;
      const pendingReviewCount = submissions.filter(
        (s) => s.reviewStatus === 'Pending Review' || s.reviewStatus === 'Resubmitted'
      ).length;
      const returnedForCorrectionCount = submissions.filter(
        (s) => s.reviewStatus === 'Returned for Correction'
      ).length;

      return {
        id: hwk.id,
        homeworkId: hwk.id,
        title: hwk.title,
        subject: hwk.subject,
        classroomId: hwk.classroomId,
        classroomName: hwk.classroomName || cls?.classroomName || 'Classroom',
        classroomType: hwk.classroomType || cls?.classroomType || 'PUBLIC',
        description: hwk.description,
        instructions: hwk.instructions || '',
        tasks: hwk.tasks || '',
        assignedDate: hwk.assignedDate || (hwk.createdAt ? new Date(hwk.createdAt).toISOString().split('T')[0] : '2026-11-28'),
        dueDate: hwk.dueDate,
        submissionDeadline: hwk.submissionDeadline || hwk.dueDate,
        submissionType: hwk.submissionType || 'both',
        visibility: hwk.visibility || 'classroom',
        assignedStudents: hwk.assignedStudents || [],
        attachments: hwk.attachments || [],
        status: hwk.status || 'PUBLISHED',
        allowResubmission: hwk.allowResubmission !== false,
        // Computed metrics (NO marks / NO grades)
        assignedStudentCount: assignedCount,
        submittedCount,
        pendingSubmissionCount,
        reviewedCount,
        pendingReviewCount,
        returnedForCorrectionCount,
        createdAt: hwk.createdAt,
        updatedAt: hwk.updatedAt,
      };
    });

    return res.json({
      success: true,
      classrooms,
      homework: homeworkList,
    });
  } catch (err) {
    console.error('getTeacherHomework error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 3. POST /api/teacher/homework
 * Create new homework (draft or published) with reference attachments
 */
exports.createHomework = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const {
      title,
      subject,
      classroomId,
      classroomName,
      classroomType,
      description,
      instructions,
      tasks,
      assignedDate,
      dueDate,
      submissionType,
      visibility,
      assignedStudents,
      status, // 'DRAFT' | 'PUBLISHED'
      allowResubmission,
    } = req.body;

    if (!title || !subject || !classroomId || !description || !dueDate) {
      return res.status(400).json({
        success: false,
        error: 'Title, Subject, Classroom, Description, and Due Date are mandatory fields.',
      });
    }

    // Process attachments from uploaded files or passed JSON
    const attachments = [];
    if (req.files && Array.isArray(req.files)) {
      req.files.forEach((f) => {
        attachments.push({
          name: f.originalname,
          url: `/uploads/homework/${f.filename}`,
          fileType: path.extname(f.originalname).replace('.', '').toUpperCase(),
          fileSize: f.size,
        });
      });
    } else if (req.file) {
      attachments.push({
        name: req.file.originalname,
        url: `/uploads/homework/${req.file.filename}`,
        fileType: path.extname(req.file.originalname).replace('.', '').toUpperCase(),
        fileSize: req.file.size,
      });
    }

    let parsedAssignedStudents = [];
    if (assignedStudents) {
      if (typeof assignedStudents === 'string') {
        try {
          parsedAssignedStudents = JSON.parse(assignedStudents);
        } catch (e) {
          parsedAssignedStudents = [];
        }
      } else if (Array.isArray(assignedStudents)) {
        parsedAssignedStudents = assignedStudents;
      }
    }

    const homeworkId = `hwk-${Date.now()}`;
    const newHomework = new Assignment({
      id: homeworkId,
      title: title.trim(),
      subject: subject.trim(),
      classroomId,
      classroomName: classroomName || 'Data Structures and Algorithms',
      classroomType: classroomType || 'PUBLIC',
      teacherId: teacher.teacherId,
      teacherName: teacher.teacherName,
      description: description.trim(),
      instructions: instructions ? instructions.trim() : 'Please complete all tasks and submit on time.',
      tasks: tasks ? tasks.trim() : '',
      assignedDate: assignedDate || new Date().toISOString().split('T')[0],
      dueDate: dueDate.trim(),
      submissionDeadline: dueDate.trim(),
      submissionType: submissionType || 'both',
      visibility: visibility || 'classroom',
      assignedStudents: parsedAssignedStudents,
      attachments,
      status: status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
      allowResubmission: allowResubmission !== false,
      submissions: [],
      doubts: [],
    });

    await newHomework.save();

    // If published, notify assigned students
    if (newHomework.status === 'PUBLISHED') {
      const classrooms = await fetchTeacherClassroomsWithStudents(teacher);
      const cls = classrooms.find((c) => c.classroomId === classroomId);
      const recipientStudents =
        newHomework.visibility === 'selected_students' && parsedAssignedStudents.length > 0
          ? parsedAssignedStudents
          : (cls?.enrolledStudents || [{ studentId: 'usr-student-001', name: 'Janu Shree L.S' }]);

      for (const st of recipientStudents) {
        Notification.create({
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          userId: st.studentId,
          recipientId: st.studentId,
          recipientRole: 'student',
          title: 'New Homework Assigned',
          message: `Teacher ${teacher.teacherName} assigned: "${newHomework.title}" in ${newHomework.classroomName}. Due: ${newHomework.dueDate}.`,
          type: 'ASSIGNMENT_ASSIGNED',
          read: false,
          createdAt: new Date(),
        }).catch(() => {});
      }
    }

    return res.status(201).json({
      success: true,
      message: newHomework.status === 'DRAFT' ? 'Homework saved as draft successfully' : 'Homework published and assigned to students successfully',
      homework: newHomework,
    });
  } catch (err) {
    console.error('createHomework error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 4. PUT /api/teacher/homework/:id
 * Edit homework details, publish draft, or close submissions
 */
exports.updateHomework = async (req, res) => {
  try {
    const { id } = req.params;
    const teacher = await resolveTeacher(req);
    const homework = await Assignment.findOne({ id });

    if (!homework) {
      return res.status(404).json({ success: false, error: 'Homework not found.' });
    }

    const {
      title,
      subject,
      description,
      instructions,
      tasks,
      dueDate,
      submissionType,
      visibility,
      status, // 'DRAFT' | 'PUBLISHED' | 'CLOSED'
      allowResubmission,
    } = req.body;

    const wasDraft = homework.status === 'DRAFT';

    if (title) homework.title = title.trim();
    if (subject) homework.subject = subject.trim();
    if (description) homework.description = description.trim();
    if (instructions !== undefined) homework.instructions = instructions.trim();
    if (tasks !== undefined) homework.tasks = tasks.trim();
    if (dueDate) homework.dueDate = dueDate.trim();
    if (submissionType) homework.submissionType = submissionType;
    if (visibility) homework.visibility = visibility;
    if (status) homework.status = status;
    if (allowResubmission !== undefined) homework.allowResubmission = allowResubmission;

    await homework.save();

    // If transitioned from DRAFT to PUBLISHED, send notifications
    if (wasDraft && homework.status === 'PUBLISHED') {
      const classrooms = await fetchTeacherClassroomsWithStudents(teacher);
      const cls = classrooms.find((c) => c.classroomId === homework.classroomId);
      const recipientStudents =
        homework.visibility === 'selected_students' && homework.assignedStudents.length > 0
          ? homework.assignedStudents
          : (cls?.enrolledStudents || [{ studentId: 'usr-student-001', name: 'Janu Shree L.S' }]);

      for (const st of recipientStudents) {
        Notification.create({
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          userId: st.studentId,
          recipientId: st.studentId,
          recipientRole: 'student',
          title: 'New Homework Assigned',
          message: `Teacher ${teacher.teacherName} assigned: "${homework.title}" in ${homework.classroomName}. Due: ${homework.dueDate}.`,
          type: 'ASSIGNMENT_ASSIGNED',
          read: false,
          createdAt: new Date(),
        }).catch(() => {});
      }
    }

    return res.json({
      success: true,
      message: 'Homework updated successfully',
      homework,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 5. DELETE /api/teacher/homework/:id
 * Delete homework draft. Rejects deletion if student submissions already exist.
 */
exports.deleteHomework = async (req, res) => {
  try {
    const { id } = req.params;
    const homework = await Assignment.findOne({ id });

    if (!homework) {
      return res.status(404).json({ success: false, error: 'Homework not found.' });
    }

    const hasSubmissions = (homework.submissions || []).filter((s) => s.status !== 'NOT_SUBMITTED').length > 0;
    if (hasSubmissions) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete published homework with existing student submissions. Please close submissions instead.',
      });
    }

    await Assignment.deleteOne({ id });
    return res.json({ success: true, message: 'Homework deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 6. GET /api/teacher/homework/submissions
 * Returns unified student submissions table with summary KPI counters & filters
 * STRICTLY NO MARKS OR GRADES
 */
exports.getTeacherSubmissions = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const classrooms = await fetchTeacherClassroomsWithStudents(teacher);
    const classroomIds = classrooms.map((c) => c.classroomId);

    const { classroomId, subject, homeworkId, submissionStatus, reviewStatus, search } = req.query;

    const assignments = await Assignment.find({
      $or: [
        { teacherId: teacher.teacherId },
        { classroomId: { $in: classroomIds } },
        { teacherId: 'usr-teacher-001' },
      ],
    }).sort({ createdAt: -1 }).lean();

    const allSubmissions = [];

    for (const hwk of assignments) {
      const cls = classrooms.find((c) => c.classroomId === hwk.classroomId);
      const classroomName = hwk.classroomName || cls?.classroomName || 'Data Structures and Algorithms';
      const classroomType = hwk.classroomType || cls?.classroomType || 'PUBLIC';

      for (const s of (hwk.submissions || [])) {
        // Derive clean submission status
        let subStatus = s.isLate || s.status === 'LATE_SUBMITTED' ? 'Late Submitted' : 'Submitted';
        if (s.status === 'RETURNED_FOR_CORRECTION') subStatus = 'Returned for Correction';
        if (s.status === 'RESUBMITTED') subStatus = 'Resubmitted';

        // Derive review status
        let rStatus = s.reviewStatus;
        if (!rStatus) {
          if (s.status === 'RETURNED_FOR_CORRECTION') rStatus = 'Returned for Correction';
          else if (s.status === 'RESUBMITTED') rStatus = 'Resubmitted';
          else if (s.status === 'GRADED' || s.evaluationStatus === 'Evaluated' || s.teacherFeedback) rStatus = 'Reviewed';
          else rStatus = 'Pending Review';
        }

        allSubmissions.push({
          submissionId: s.submissionId || `${hwk.id}_${s.studentId}`,
          homeworkId: hwk.id,
          homeworkTitle: hwk.title,
          subject: hwk.subject,
          classroomId: hwk.classroomId,
          classroomName,
          classroomType,
          description: hwk.description,
          instructions: hwk.instructions || '',
          tasks: hwk.tasks || '',
          studentId: s.studentId,
          studentName: s.studentName,
          studentEmail: s.studentEmail || '',
          submissionDate: s.submittedAt ? new Date(s.submittedAt).toISOString() : new Date().toISOString(),
          submissionType: s.submissionType || (s.fileUrl ? (s.answerText ? 'both' : 'file') : 'text'),
          submissionStatus: subStatus,
          reviewStatus: rStatus,
          isLate: s.isLate || subStatus === 'Late Submitted',
          answerText: s.answerText || '',
          submittedFile: s.fileName || s.fileAttachment || (s.fileUrl ? s.fileUrl.split('/').pop() : ''),
          fileUrl: s.fileUrl || '',
          fileSize: s.fileSize || 0,
          fileType: s.fileType || '',
          teacherFeedback: s.teacherFeedback || s.feedback || '',
          correctionNotes: s.correctionNotes || '',
          reviewedAt: s.reviewedAt || null,
          reviewedBy: s.reviewedBy || '',
          history: s.history || [],
        });
      }
    }

    // Apply filters
    let filtered = allSubmissions;
    if (classroomId && classroomId !== 'ALL') {
      filtered = filtered.filter((s) => s.classroomId === classroomId);
    }
    if (subject && subject !== 'ALL') {
      filtered = filtered.filter((s) => s.subject.toLowerCase() === subject.toLowerCase());
    }
    if (homeworkId && homeworkId !== 'ALL') {
      filtered = filtered.filter((s) => s.homeworkId === homeworkId);
    }
    if (submissionStatus && submissionStatus !== 'ALL') {
      filtered = filtered.filter((s) => s.submissionStatus === submissionStatus);
    }
    if (reviewStatus && reviewStatus !== 'ALL') {
      filtered = filtered.filter((s) => s.reviewStatus === reviewStatus);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.studentName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.homeworkTitle.toLowerCase().includes(q)
      );
    }

    const totalSubmissions = allSubmissions.length;
    const pendingReview = allSubmissions.filter(
      (s) => s.reviewStatus === 'Pending Review' || s.reviewStatus === 'Resubmitted'
    ).length;
    const reviewed = allSubmissions.filter((s) => s.reviewStatus === 'Reviewed').length;
    const returnedForCorrection = allSubmissions.filter(
      (s) => s.reviewStatus === 'Returned for Correction'
    ).length;

    return res.json({
      success: true,
      summary: {
        totalSubmissions,
        pendingReview,
        pendingEvaluations: pendingReview, // for backward compatibility
        reviewed,
        evaluated: reviewed,
        returnedForCorrection,
      },
      classrooms,
      submissions: filtered,
    });
  } catch (err) {
    console.error('getTeacherSubmissions error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 7. POST /api/teacher/homework/submissions/review
 * Review submission or return for correction
 * STRICTLY NO MARKS OR GRADES
 */
exports.reviewSubmission = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const {
      homeworkId,
      assignmentId,
      submissionId,
      studentId,
      action, // 'REVIEW' | 'RETURN_FOR_CORRECTION' (also handles legacy 'EVALUATE' without marks)
      feedback,
      correctionNotes,
    } = req.body;

    const hwId = homeworkId || assignmentId;
    if (!hwId || !studentId) {
      return res.status(400).json({
        success: false,
        error: 'homeworkId and studentId are required for review',
      });
    }

    const isReturnForCorrection = action === 'RETURN_FOR_CORRECTION';
    const explanation = (correctionNotes || feedback || '').trim();

    if (isReturnForCorrection && !explanation) {
      return res.status(400).json({
        success: false,
        error: 'A clear correction explanation or feedback is required when returning homework for correction.',
      });
    }

    const homework = await Assignment.findOne({ id: hwId });
    if (!homework) {
      return res.status(404).json({ success: false, error: 'Homework not found.' });
    }

    const sub = (homework.submissions || []).find((s) => s.studentId === studentId);
    if (!sub) {
      return res.status(404).json({ success: false, error: 'Submission not found for this student.' });
    }

    // Archive current submission to history before updating
    if (!sub.history) sub.history = [];
    sub.history.push({
      version: sub.history.length + 1,
      submittedAt: sub.submittedAt || new Date(),
      answerText: sub.answerText || '',
      fileName: sub.fileName || sub.fileAttachment || '',
      fileUrl: sub.fileUrl || '',
      fileSize: sub.fileSize || 0,
      fileType: sub.fileType || '',
      submissionType: sub.submissionType || 'both',
      teacherFeedback: sub.teacherFeedback || sub.feedback || '',
      correctionNotes: sub.correctionNotes || '',
      reviewStatus: sub.reviewStatus || 'Pending Review',
      reviewedAt: sub.reviewedAt,
      reviewedBy: sub.reviewedBy,
    });

    const newReviewStatus = isReturnForCorrection ? 'Returned for Correction' : 'Reviewed';
    const newStatus = isReturnForCorrection ? 'RETURNED_FOR_CORRECTION' : 'SUBMITTED';

    sub.reviewStatus = newReviewStatus;
    sub.status = newStatus;
    sub.evaluationStatus = newReviewStatus; // legacy alias
    sub.teacherFeedback = feedback ? feedback.trim() : (isReturnForCorrection ? explanation : 'Good effort!');
    sub.feedback = sub.teacherFeedback;
    sub.correctionNotes = isReturnForCorrection ? explanation : '';
    sub.reviewedAt = new Date();
    sub.reviewedBy = teacher.teacherName;
    sub.evaluatedAt = new Date();
    sub.evaluatedBy = teacher.teacherName;

    await homework.save();

    // Create Notification for student
    Notification.create({
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId: studentId,
      recipientId: studentId,
      recipientRole: 'student',
      title: isReturnForCorrection ? 'Homework Returned for Correction' : 'Homework Reviewed by Instructor',
      message: isReturnForCorrection
        ? `Your homework "${homework.title}" was returned for correction. Instructions: "${explanation}"`
        : `Your teacher ${teacher.teacherName} reviewed your homework "${homework.title}". Feedback: "${sub.teacherFeedback}"`,
      type: isReturnForCorrection ? 'ASSIGNMENT_CORRECTION' : 'ASSIGNMENT_REVIEWED',
      read: false,
      createdAt: new Date(),
    }).catch(() => {});

    return res.json({
      success: true,
      message: isReturnForCorrection
        ? 'Homework returned for correction with teacher instructions'
        : 'Homework reviewed and feedback saved successfully',
      submission: {
        homeworkId: hwId,
        studentId,
        reviewStatus: newReviewStatus,
        teacherFeedback: sub.teacherFeedback,
        correctionNotes: sub.correctionNotes,
        reviewedAt: sub.reviewedAt,
      },
    });
  } catch (err) {
    console.error('reviewSubmission error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 8. GET /api/student/homework
 * Returns published and closed homework assigned to the student
 * Includes student's own submission status and teacher feedback
 * STRICTLY NO MARKS OR GRADES
 */
exports.getStudentHomework = async (req, res) => {
  try {
    const student = await resolveStudent(req);

    // Get classrooms student is enrolled in
    const [enrollments, publicClasses, privateClasses] = await Promise.all([
      Enrollment.find({ studentId: { $in: student.idList }, status: 'ACTIVE' }).lean(),
      Class.find({ isDeleted: { $ne: true } }).lean(),
      PrivateClassroom.find({ isDeleted: { $ne: true } }).lean(),
    ]);

    const enrolledClassIds = new Set(enrollments.map((e) => e.classId));
    // Check private classrooms where student is in members list
    privateClasses.forEach((p) => {
      const pId = p.classId || p.id || String(p._id);
      if ((p.members || []).some((m) => student.idList.includes(m))) {
        enrolledClassIds.add(pId);
      }
    });

    // Also include classrooms from tutor requests accepted for this returning learner
    try {
      const TutorRequest = require('../models/TutorRequest');
      const tutorReqs = await TutorRequest.find({ studentId: { $in: student.idList }, status: 'ACCEPTED' }).lean();
      for (const tr of tutorReqs) {
        if (tr.classroomId) enrolledClassIds.add(tr.classroomId);
        for (const sc of (tr.scheduledClasses || [])) {
          if (sc.classId) enrolledClassIds.add(sc.classId);
        }
      }
    } catch (e) {}

    // Default fallback classroom if user has no enrollments yet
    if (enrolledClassIds.size === 0) {
      enrolledClassIds.add('cls-1795565498631');
    }

    const homeworkList = await Assignment.find({
      status: { $in: ['PUBLISHED', 'CLOSED'] },
      $or: [
        { classroomId: { $in: Array.from(enrolledClassIds) } },
        { 'assignedStudents.studentId': { $in: student.idList } },
      ],
    }).sort({ createdAt: -1 }).lean();

    const result = homeworkList.map((hwk) => {
      const sub = (hwk.submissions || []).find((s) => student.idList.includes(s.studentId));
      let mySubmission = null;

      if (sub) {
        let subStatus = sub.isLate || sub.status === 'LATE_SUBMITTED' ? 'Late Submitted' : 'Submitted';
        if (sub.status === 'RETURNED_FOR_CORRECTION') subStatus = 'Returned for Correction';
        if (sub.status === 'RESUBMITTED') subStatus = 'Resubmitted';

        let rStatus = sub.reviewStatus;
        if (!rStatus) {
          if (sub.status === 'RETURNED_FOR_CORRECTION') rStatus = 'Returned for Correction';
          else if (sub.status === 'RESUBMITTED') rStatus = 'Resubmitted';
          else if (sub.teacherFeedback) rStatus = 'Reviewed';
          else rStatus = 'Pending Review';
        }

        mySubmission = {
          submissionId: sub.submissionId || `${hwk.id}_${student.studentId}`,
          submittedAt: sub.submittedAt,
          submissionStatus: subStatus,
          reviewStatus: rStatus,
          answerText: sub.answerText || '',
          fileName: sub.fileName || sub.fileAttachment || '',
          fileUrl: sub.fileUrl || '',
          fileSize: sub.fileSize || 0,
          fileType: sub.fileType || '',
          teacherFeedback: sub.teacherFeedback || sub.feedback || '',
          correctionNotes: sub.correctionNotes || '',
          reviewedAt: sub.reviewedAt,
          reviewedBy: sub.reviewedBy || hwk.teacherName,
          history: sub.history || [],
        };
      }

      return {
        id: hwk.id,
        homeworkId: hwk.id,
        title: hwk.title,
        subject: hwk.subject,
        classroomId: hwk.classroomId,
        classroomName: hwk.classroomName,
        classroomType: hwk.classroomType,
        teacherName: hwk.teacherName,
        description: hwk.description,
        instructions: hwk.instructions || '',
        tasks: hwk.tasks || '',
        assignedDate: hwk.assignedDate,
        dueDate: hwk.dueDate,
        submissionDeadline: hwk.submissionDeadline || hwk.dueDate,
        submissionType: hwk.submissionType || 'both',
        attachments: hwk.attachments || [],
        status: hwk.status,
        allowResubmission: hwk.allowResubmission !== false,
        doubts: (hwk.doubts || []).filter((d) => d.studentId === student.studentId),
        mySubmission,
        isSubmitted: !!sub,
        canResubmit: !sub || sub.reviewStatus === 'Returned for Correction' || hwk.allowResubmission !== false,
      };
    });

    return res.json({
      success: true,
      student,
      homework: result,
    });
  } catch (err) {
    console.error('getStudentHomework error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 9. POST /api/student/homework/:id/submit
 * Student submit or resubmit homework (text answers + file attachment)
 * STRICTLY NO MARKS OR GRADES
 */
exports.studentSubmitHomework = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { id } = req.params;
    const { answerText } = req.body;

    const homework = await Assignment.findOne({ id });
    if (!homework) {
      return res.status(404).json({ success: false, error: 'Homework not found.' });
    }

    if (homework.status === 'CLOSED') {
      return res.status(400).json({ success: false, error: 'This homework is closed for submissions.' });
    }

    // Process file attachment if present
    let fileName = '';
    let fileUrl = '';
    let fileSize = 0;
    let fileType = '';

    if (req.file) {
      fileName = req.file.originalname;
      fileUrl = `/uploads/homework/${req.file.filename}`;
      fileSize = req.file.size;
      fileType = path.extname(req.file.originalname).replace('.', '').toUpperCase();
    } else if (req.body.fileAttachment || req.body.fileName) {
      fileName = req.body.fileName || req.body.fileAttachment;
      fileUrl = req.body.fileUrl || `/uploads/homework/${fileName}`;
      fileType = path.extname(fileName).replace('.', '').toUpperCase();
    }

    // Check submission type requirements
    const subType = homework.submissionType || 'both';
    if (subType === 'text' && !answerText?.trim()) {
      return res.status(400).json({ success: false, error: 'Please enter your text solution before submitting.' });
    }
    if (subType === 'file' && !fileName && !fileUrl) {
      return res.status(400).json({ success: false, error: 'Please upload your homework file before submitting.' });
    }
    if (subType === 'both' && !answerText?.trim() && !fileName && !fileUrl) {
      return res.status(400).json({ success: false, error: 'Please enter text answers or upload a file.' });
    }

    const isLate = new Date() > new Date(homework.dueDate);
    const existingIndex = (homework.submissions || []).findIndex((s) => student.idList.includes(s.studentId));

    if (existingIndex >= 0) {
      const existing = homework.submissions[existingIndex];
      // Archive existing submission version into history
      if (!existing.history) existing.history = [];
      existing.history.push({
        version: existing.history.length + 1,
        submittedAt: existing.submittedAt || new Date(),
        answerText: existing.answerText || '',
        fileName: existing.fileName || existing.fileAttachment || '',
        fileUrl: existing.fileUrl || '',
        fileSize: existing.fileSize || 0,
        fileType: existing.fileType || '',
        submissionType: existing.submissionType || 'both',
        teacherFeedback: existing.teacherFeedback || existing.feedback || '',
        correctionNotes: existing.correctionNotes || '',
        reviewStatus: existing.reviewStatus || 'Pending Review',
        reviewedAt: existing.reviewedAt,
        reviewedBy: existing.reviewedBy,
      });

      existing.answerText = answerText ? answerText.trim() : existing.answerText;
      if (fileName) existing.fileName = fileName;
      if (fileUrl) existing.fileUrl = fileUrl;
      if (fileSize) existing.fileSize = fileSize;
      if (fileType) existing.fileType = fileType;
      existing.submissionType = subType;
      existing.status = 'RESUBMITTED';
      existing.reviewStatus = 'Resubmitted';
      existing.evaluationStatus = 'Pending Evaluation';
      existing.submittedAt = new Date();
      existing.isLate = isLate;
    } else {
      homework.submissions.push({
        submissionId: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        studentId: student.studentId,
        studentName: student.studentName,
        studentEmail: student.studentEmail,
        answerText: answerText ? answerText.trim() : '',
        fileName,
        fileAttachment: fileName,
        fileUrl,
        fileSize,
        fileType,
        submissionType: subType,
        status: isLate ? 'LATE_SUBMITTED' : 'SUBMITTED',
        reviewStatus: 'Pending Review',
        evaluationStatus: 'Pending Evaluation',
        submittedAt: new Date(),
        isLate,
        history: [],
      });
    }

    await homework.save();

    // Create notification for teacher
    Notification.create({
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId: homework.teacherId,
      recipientId: homework.teacherId,
      recipientRole: 'teacher',
      title: 'New Student Homework Submission',
      message: `${student.studentName} has submitted coursework for "${homework.title}" in ${homework.classroomName}.`,
      type: 'HOMEWORK_SUBMITTED',
      read: false,
      createdAt: new Date(),
    }).catch(() => {});

    // Create notification for student confirmation
    Notification.create({
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId: student.studentId,
      recipientId: student.studentId,
      recipientRole: 'student',
      title: 'Homework Submitted Successfully',
      message: `Your coursework for "${homework.title}" has been received by instructor ${homework.teacherName}.`,
      type: 'HOMEWORK_SUBMITTED',
      read: false,
      createdAt: new Date(),
    }).catch(() => {});

    return res.json({
      success: true,
      message: 'Homework solution submitted successfully! Your teacher will review your work.',
      homeworkId: homework.id,
    });
  } catch (err) {
    console.error('studentSubmitHomework error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};
