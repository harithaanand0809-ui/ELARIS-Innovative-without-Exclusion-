const ClassroomEnrollmentRequest = require('../models/ClassroomEnrollmentRequest');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Notification = require('../models/Notification');
const PrivateClassroomStudentPayment = require('../models/PrivateClassroomStudentPayment');

// Helper to resolve current teacher context
const resolveTeacher = async (req) => {
  let teacherId = req.headers['x-teacher-id'] || req.headers['x-user-id'];
  let teacherName = req.headers['x-teacher-name'];
  let teacherEmail = '';

  if (req.user) {
    teacherId = req.user.userId || String(req.user._id);
    teacherName = req.user.name || teacherName;
    teacherEmail = req.user.email || '';
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) {
        teacherId = decoded.userId;
      }
    } catch (e) {}
  }

  if (!teacherId) {
    teacherId = 'usr-teacher-001';
  }

  const user = await User.findOne({
    $or: [{ userId: teacherId }, { email: 'anitha.cse@elaris.edu' }],
  });

  if (user) {
    teacherId = user.userId || teacherId;
    teacherName = user.name || teacherName || 'Ms. Anitha R';
    teacherEmail = user.email || 'anitha.cse@elaris.edu';
  }

  return {
    teacherId: teacherId || 'usr-teacher-001',
    teacherName: teacherName || 'Ms. Anitha R',
    teacherEmail: teacherEmail || 'anitha.cse@elaris.edu',
  };
};

// Helper to fetch teacher's classrooms and calculate dynamic student counts
const getTeacherClassroomData = async (teacher) => {
  // 1. Public classrooms owned by or assigned to teacher
  const publicClasses = await Class.find({
    isDeleted: { $ne: true },
    $or: [
      { teacherId: teacher.teacherId },
      { teacher: new RegExp(teacher.teacherName, 'i') },
      { teacherId: 'usr-teacher-001' },
      { teacher: 'Ms. Anitha R' },
    ],
  });
  const publicClassroomIds = publicClasses.map((c) => c.id || String(c._id));

  // 2. Private classrooms owned by or assigned to teacher
  const privateClasses = await PrivateClassroom.find({
    isDeleted: { $ne: true },
    $or: [
      { teacherId: teacher.teacherId },
      { teacherName: new RegExp(teacher.teacherName, 'i') },
      { teacherId: 'usr-teacher-001' },
      { teacherName: 'Ms. Anitha R' },
    ],
  });
  const privateClassroomIds = privateClasses.map((p) => p.classId || p.id);

  // 3. Dynamic Student Counts from authoritative MongoDB active enrollment records
  // Card 1: Total Public Classroom Students (unique active students enrolled in all public classrooms belonging to teacher)
  const publicEnrollments = await Enrollment.find({
    classId: { $in: publicClassroomIds },
    status: 'ACTIVE',
  });
  const uniquePublicStudents = new Set(publicEnrollments.map((e) => e.studentId));
  const totalPublicStudents = uniquePublicStudents.size;

  // Card 2: Total Private Classroom Students (unique active students enrolled in all private classrooms belonging to teacher)
  const privateEnrollments = await Enrollment.find({
    classId: { $in: privateClassroomIds },
    status: 'ACTIVE',
  });
  const uniquePrivateStudents = new Set(privateEnrollments.map((e) => e.studentId));
  privateClasses.forEach((pcls) => {
    (pcls.members || []).forEach((m) => uniquePrivateStudents.add(m));
    (pcls.enrollments || []).forEach((e) => {
      if (!e.status || e.status === 'ACTIVE') uniquePrivateStudents.add(e.studentId);
    });
  });
  const totalPrivateStudents = uniquePrivateStudents.size;

  // Card 3: Total Enrolled Students (combined total of the teacher's active public and private classroom enrollments)
  const totalEnrolledStudents = publicEnrollments.length + privateEnrollments.length;

  return {
    publicClasses,
    publicClassroomIds,
    privateClasses,
    privateClassroomIds,
    summary: {
      totalPublicStudents,
      totalPrivateStudents,
      totalEnrolledStudents,
    },
  };
};

/**
 * 1. GET /api/teacher/student-requests/overview
 * Returns 3 teacher-wise student count cards, and all incoming requests separated into Public & Private tabs.
 */
exports.getTeacherClassroomsOverview = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    const { publicClassroomIds, privateClassroomIds, summary } = await getTeacherClassroomData(teacher);

    // Fetch incoming Public requests
    const rawPublicRequests = await ClassroomEnrollmentRequest.find({
      classroomType: 'PUBLIC',
      $or: [
        { teacherId: teacher.teacherId },
        { classroomId: { $in: publicClassroomIds } },
      ],
    }).sort({ requestDate: -1 });

    // Fetch incoming Private requests
    const rawPrivateRequests = await ClassroomEnrollmentRequest.find({
      classroomType: 'PRIVATE',
      $or: [
        { teacherId: teacher.teacherId },
        { classroomId: { $in: privateClassroomIds } },
      ],
    }).sort({ requestDate: -1 });

    const formatRequest = (r) => {
      let status = r.requestStatus || 'Pending';
      if (status === 'Rejected') status = 'Denied';
      return {
        requestId: r.requestId,
        studentId: r.studentId,
        studentName: r.studentName,
        studentEmail: r.studentEmail || '',
        classroomName: r.classroomName,
        classroomId: r.classroomId,
        classroomType: r.classroomType,
        subject: r.subject,
        requestDate: r.requestDate ? new Date(r.requestDate).toISOString().split('T')[0] : 'Recent',
        requestMessage: r.notes || r.rejectionReason || '',
        requestStatus: status,
        decisionDate: r.decisionDate,
        decisionBy: r.decisionBy,
      };
    };

    const publicRequests = rawPublicRequests.map(formatRequest);
    const privateRequests = rawPrivateRequests.map(formatRequest);

    return res.json({
      success: true,
      teacher,
      summary,
      publicRequests,
      privateRequests,
      // Backwards compatibility for existing listeners
      publicSummary: {
        totalActiveEnrolledStudents: summary.totalPublicStudents,
      },
      privateSummary: {
        totalActiveEnrolledStudents: summary.totalPrivateStudents,
      },
    });
  } catch (err) {
    console.error('getTeacherClassroomsOverview error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 2. POST /api/teacher/student-requests/:requestId/approve
 * Approves a student request, creates or activates enrollment, increments student count, and notifies student.
 */
exports.approveStudentRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const teacher = await resolveTeacher(req);
    const { publicClassroomIds, privateClassroomIds } = await getTeacherClassroomData(teacher);

    const request = await ClassroomEnrollmentRequest.findOne({ requestId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Enrollment request not found.' });
    }

    // Validate teacher ownership
    const allowedClassrooms = [...publicClassroomIds, ...privateClassroomIds];
    const isOwner = request.teacherId === teacher.teacherId || allowedClassrooms.includes(request.classroomId);
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only approve requests for your assigned classrooms.',
      });
    }

    if (request.requestStatus === 'Approved') {
      return res.status(400).json({ success: false, error: 'This request has already been approved.' });
    }

    // 1. Update Request Decision Status
    request.requestStatus = 'Approved';
    request.decisionDate = new Date();
    request.decisionBy = teacher.teacherName;
    request.updatedAt = new Date();
    await request.save();

    // 2. Perform Authoritative Enrollment (Duplicate-Safe)
    const existingEnrollment = await Enrollment.findOne({
      classId: request.classroomId,
      studentId: request.studentId,
    });

    if (!existingEnrollment) {
      await Enrollment.create({
        id: `enr-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        classId: request.classroomId,
        studentId: request.studentId,
        studentName: request.studentName,
        classroomType: request.classroomType,
        status: 'ACTIVE',
        enrolledAt: new Date(),
      });
    } else {
      existingEnrollment.status = 'ACTIVE';
      await existingEnrollment.save();
    }

    // 3. Update Classroom Enrolled Count in corresponding collection
    if (request.classroomType === 'PUBLIC') {
      const cls = await Class.findOne({ id: request.classroomId });
      if (cls) {
        cls.enrolled = await Enrollment.countDocuments({ classId: cls.id, status: 'ACTIVE' });
        await cls.save();
      }
    } else {
      const pcls = await PrivateClassroom.findOne({ classId: request.classroomId });
      if (pcls) {
        if (!pcls.members.includes(request.studentId)) {
          pcls.members.push(request.studentId);
        }
        const existingSub = pcls.enrollments.find((e) => e.studentId === request.studentId);
        if (!existingSub) {
          pcls.enrollments.push({
            enrollmentId: `enr-${Date.now()}`,
            studentId: request.studentId,
            studentName: request.studentName,
            enrolledAt: new Date(),
            status: 'ACTIVE',
          });
        } else {
          existingSub.status = 'ACTIVE';
        }
        await pcls.save();

        // Also ensure PrivateClassroomStudentPayment record exists
        let paymentRec = await PrivateClassroomStudentPayment.findOne({
          classroomId: request.classroomId,
          studentId: request.studentId,
        });
        if (!paymentRec) {
          await PrivateClassroomStudentPayment.create({
            classroomId: request.classroomId,
            className: request.classroomName,
            subject: request.subject,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
            configuredFee: 1500,
            studentId: request.studentId,
            studentName: request.studentName,
            studentEmail: request.studentEmail,
            amountPaid: 0,
            outstandingBalance: 1500,
            paymentStatus: 'Pending',
            paymentHistory: [],
          });
        }
      }
    }

    // 4. Send Notification to Student
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: request.studentId,
        title: 'Classroom Enrollment Approved',
        message: `Your enrollment request for "${request.classroomName}" has been approved by ${teacher.teacherName}. You now have full active access.`,
        type: 'classroom',
        link: request.classroomType === 'PUBLIC' ? '/student/public-classroom' : '/student/explore-classes',
      });
    } catch (e) {
      console.warn('Student notification skipped:', e.message);
    }

    const { summary } = await getTeacherClassroomData(teacher);

    return res.json({
      success: true,
      message: `Enrollment request for ${request.studentName} approved successfully. Student is now actively enrolled.`,
      request,
      summary,
    });
  } catch (err) {
    console.error('approveStudentRequest error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 3. POST /api/teacher/student-requests/:requestId/deny (and /reject)
 * Denies a student request, does not create enrollment, does not increment student count, notifies student.
 */
exports.rejectStudentRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason = 'Request denied by teacher.' } = req.body;
    const teacher = await resolveTeacher(req);
    const { publicClassroomIds, privateClassroomIds } = await getTeacherClassroomData(teacher);

    const request = await ClassroomEnrollmentRequest.findOne({ requestId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Enrollment request not found.' });
    }

    // Validate teacher ownership
    const allowedClassrooms = [...publicClassroomIds, ...privateClassroomIds];
    const isOwner = request.teacherId === teacher.teacherId || allowedClassrooms.includes(request.classroomId);
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only deny requests for your assigned classrooms.',
      });
    }

    if (request.requestStatus === 'Denied' || request.requestStatus === 'Rejected') {
      return res.status(400).json({ success: false, error: 'This request has already been denied.' });
    }

    request.requestStatus = 'Denied';
    request.decisionDate = new Date();
    request.decisionBy = teacher.teacherName;
    request.rejectionReason = reason;
    request.updatedAt = new Date();
    await request.save();

    // Notify Student
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: request.studentId,
        title: 'Classroom Enrollment Denied',
        message: `Your enrollment request for "${request.classroomName}" was denied by ${teacher.teacherName}.`,
        type: 'classroom',
        link: '/student/explore-classes',
      });
    } catch (e) {
      console.warn('Student notification skipped:', e.message);
    }

    const { summary } = await getTeacherClassroomData(teacher);

    return res.json({
      success: true,
      message: `Enrollment request for ${request.studentName} was denied.`,
      request,
      summary,
    });
  } catch (err) {
    console.error('rejectStudentRequest error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Alias for deny
exports.denyStudentRequest = exports.rejectStudentRequest;

/**
 * 4. Submit a Student Enrollment Request
 */
exports.submitStudentEnrollmentRequest = async (req, res) => {
  try {
    const {
      studentId,
      studentName,
      studentEmail,
      classroomId,
      classroomType = 'PUBLIC',
      notes = '',
    } = req.body;

    if (!classroomId || !studentId || !studentName) {
      return res.status(400).json({ success: false, error: 'Missing mandatory request fields.' });
    }

    // 1. Fetch Classroom
    let classroomName = '';
    let subject = '';
    let teacherId = '';
    let teacherName = '';

    if (classroomType === 'PUBLIC') {
      const cls = await Class.findOne({ id: classroomId });
      if (!cls) return res.status(404).json({ success: false, error: 'Public classroom not found.' });
      classroomName = cls.className || cls.subject;
      subject = cls.subject;
      teacherId = cls.teacherId || 'usr-teacher-001';
      teacherName = cls.teacher || 'Ms. Anitha R';
    } else {
      const pcls = await PrivateClassroom.findOne({ classId: classroomId });
      if (!pcls) return res.status(404).json({ success: false, error: 'Private classroom not found.' });
      classroomName = pcls.className;
      subject = pcls.subject;
      teacherId = pcls.teacherId || 'usr-teacher-001';
      teacherName = pcls.teacherName || 'Ms. Anitha R';
    }

    // 2. DUPLICATE CHECK: Verify if already enrolled
    const alreadyEnrolled = await Enrollment.findOne({
      classId: classroomId,
      studentId,
      status: 'ACTIVE',
    });
    if (alreadyEnrolled) {
      return res.status(400).json({
        success: false,
        error: 'Student is already actively enrolled in this classroom.',
      });
    }

    // 3. DUPLICATE CHECK: Verify if a pending request already exists
    const existingPending = await ClassroomEnrollmentRequest.findOne({
      classroomId,
      studentId,
      requestStatus: 'Pending',
    });
    if (existingPending) {
      return res.status(400).json({
        success: false,
        error: 'A pending enrollment request is already submitted for this student.',
        request: existingPending,
      });
    }

    // 4. Create New Request
    const requestId = `REQ-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const newRequest = await ClassroomEnrollmentRequest.create({
      requestId,
      studentId,
      studentName,
      studentEmail: studentEmail || '',
      classroomId,
      classroomName,
      classroomType,
      subject,
      teacherId,
      teacherName,
      paymentStatus: classroomType === 'PUBLIC' ? 'Free Access' : 'Pending',
      requestStatus: 'Pending',
      requestDate: new Date(),
      notes,
    });

    // 5. Notify Teacher
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: teacherId,
        title: 'New Student Enrollment Request',
        message: `${studentName} requested to join "${classroomName}". Please review and approve.`,
        type: 'classroom',
        link: '/teacher/student-requests',
      });
    } catch (e) {
      console.warn('Teacher notification skipped:', e.message);
    }

    // 6. Notify Student for confirmation
    try {
      await Notification.create({
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: studentId,
        title: 'Enrolment Request Submitted',
        message: `Your request to join "${classroomName}" has been submitted and is pending teacher review.`,
        type: 'classroom',
        link: '/returning-learner/public-classroom',
      });
    } catch (e) {
      console.warn('Student submission notification skipped:', e.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Student enrollment request submitted successfully.',
      data: newRequest,
    });
  } catch (err) {
    console.error('submitStudentEnrollmentRequest error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 4b. GET /api/teacher/student-requests/my-requests
 * Returns all enrollment requests submitted by the authenticated student / returning learner
 */
exports.getMyEnrollmentRequests = async (req, res) => {
  try {
    let studentId = req.query.studentId || req.headers['x-student-id'];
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

    if (!studentId) {
      return res.status(400).json({ success: false, error: 'Student identifier required.' });
    }

    // Look for requests by studentId (or user ID / portalLearnerId)
    const user = await User.findOne({
      $or: [{ userId: studentId }, { studentId }, { portalLearnerId: studentId }, { email: studentId }],
    });
    const idSet = new Set([studentId]);
    if (user) {
      if (user.userId) idSet.add(user.userId);
      if (user.studentId) idSet.add(user.studentId);
      if (user.portalLearnerId) idSet.add(user.portalLearnerId);
    }
    if (req.query.studentId) idSet.add(req.query.studentId);

    const requests = await ClassroomEnrollmentRequest.find({
      studentId: { $in: Array.from(idSet) },
    }).sort({ requestDate: -1, createdAt: -1 });

    return res.json({
      success: true,
      requests,
    });
  } catch (err) {
    console.error('getMyEnrollmentRequests error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 4c. DELETE /api/teacher/student-requests/:requestId/cancel
 * Allows a student to cancel their own pending request
 */
exports.cancelStudentEnrollmentRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    let studentId = req.query.studentId || req.headers['x-student-id'];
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

    const request = await ClassroomEnrollmentRequest.findOne({ requestId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Request not found.' });
    }

    if (request.studentId !== studentId && studentId !== 'usr-admin-001') {
      return res.status(403).json({ success: false, error: 'Unauthorized to cancel this request.' });
    }

    if (request.requestStatus !== 'Pending') {
      return res.status(400).json({ success: false, error: 'Only pending requests can be cancelled.' });
    }

    await ClassroomEnrollmentRequest.deleteOne({ requestId });
    return res.json({ success: true, message: 'Enrollment request cancelled successfully.' });
  } catch (err) {
    console.error('cancelStudentEnrollmentRequest error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * 5. View Student Profile (kept for auxiliary lookups if ever requested)
 */
exports.getStudentProfileDetails = async (req, res) => {
  try {
    const { studentId } = req.params;
    const user = await User.findOne({ userId: studentId });
    const profile = await StudentProfile.findOne({ studentId });

    if (!user) {
      return res.status(404).json({ success: false, error: 'Student not found.' });
    }

    return res.json({
      success: true,
      data: {
        studentId: user.userId,
        name: user.name,
        email: user.email,
        phone: user.phone || 'Protected / Contact via Registry',
        department: user.department || profile?.department || 'Computer Science and Engineering',
        institution: user.institution || profile?.institution || 'Government College of Technology',
        academicYear: user.yearOfStudy || profile?.academicYear || '1st Year',
        avatar: user.avatar || '/assets/student -icons.png.jpeg',
        bio: profile?.bio || 'Dedicated engineering scholar pursuing academic excellence.',
        learningGoals: profile?.learningGoals || 'Mastering core competencies and technical problem solving.',
      },
    });
  } catch (err) {
    console.error('getStudentProfileDetails error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
